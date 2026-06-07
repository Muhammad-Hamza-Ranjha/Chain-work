"use server";

import { revalidatePath } from "next/cache";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import {
  fundEscrow,
  lockFunds,
  releaseMilestonePayment,
  type EscrowResult,
} from "@/lib/escrow/escrow-service";
import {
  COLLECTIONS,
  type Contract,
  type Gig,
  type Milestone,
  type User,
} from "@/lib/firebase/schema";
import { getCurrentUser } from "@/lib/firebase/server-auth";

const AMOUNT_EPSILON = 0.01;
const MILESTONE_MIN = 1;
const MILESTONE_MAX = 10;

export interface CreateContractInput {
  gigId: string;
  title: string;
  totalAmount: number;
  milestones: Array<{
    description: string;
    amount: number;
    /** ISO date string or millisecond timestamp. Required. */
    deadline: string | number;
  }>;
}

export interface CreateContractResult {
  contractId: string;
}

function asDeadlineTimestamp(value: string | number): Timestamp {
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new Error("Each milestone needs a valid deadline.");
  }
  return Timestamp.fromMillis(ms);
}

function sumMilestoneAmounts(
  milestones: CreateContractInput["milestones"]
): number {
  return milestones.reduce((acc, m) => acc + Number(m.amount || 0), 0);
}

async function readContractOrThrow(contractId: string): Promise<Contract> {
  const snap = await adminDb
    .collection(COLLECTIONS.contracts)
    .doc(contractId)
    .get();
  if (!snap.exists) {
    throw new Error(`Contract ${contractId} not found.`);
  }
  return snap.data() as Contract;
}

async function readMilestoneOrThrow(
  contractId: string,
  milestoneId: string
): Promise<Milestone> {
  const snap = await adminDb
    .collection(COLLECTIONS.contracts)
    .doc(contractId)
    .collection("milestones")
    .doc(milestoneId)
    .get();
  if (!snap.exists) {
    throw new Error(`Milestone ${milestoneId} not found.`);
  }
  return snap.data() as Milestone;
}

function revalidateContractSurfaces(): void {
  revalidatePath("/client/contracts");
  revalidatePath("/freelancer/contracts");
}

export async function createContract(
  input: CreateContractInput
): Promise<CreateContractResult> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");
  if (user.role !== "client") {
    throw new Error("Only clients can create contracts.");
  }

  if (!input.title || input.title.trim().length < 3) {
    throw new Error("Contract title is required.");
  }
  if (!Number.isFinite(input.totalAmount) || input.totalAmount <= 0) {
    throw new Error("Total amount must be a positive number.");
  }
  if (
    input.milestones.length < MILESTONE_MIN ||
    input.milestones.length > MILESTONE_MAX
  ) {
    throw new Error(
      `Contracts must have between ${MILESTONE_MIN} and ${MILESTONE_MAX} milestones.`
    );
  }

  const milestoneSum = sumMilestoneAmounts(input.milestones);
  if (Math.abs(milestoneSum - input.totalAmount) > AMOUNT_EPSILON) {
    throw new Error(
      `Sum of milestone amounts (${milestoneSum}) must equal totalAmount (${input.totalAmount}).`
    );
  }

  // Pull denormalized snapshots for both sides.
  const gigSnap = await adminDb
    .collection(COLLECTIONS.gigs)
    .doc(input.gigId)
    .get();
  if (!gigSnap.exists) {
    throw new Error(`Gig ${input.gigId} not found.`);
  }
  const gig = gigSnap.data() as Gig;
  if (gig.status !== "published") {
    throw new Error("Cannot create a contract against an unpublished gig.");
  }

  const freelancerSnap = await adminDb
    .collection(COLLECTIONS.users)
    .doc(gig.freelancerId)
    .get();
  if (!freelancerSnap.exists) {
    throw new Error("Freelancer profile no longer exists.");
  }
  const freelancer = freelancerSnap.data() as User;

  const contractRef = adminDb.collection(COLLECTIONS.contracts).doc();
  const contractId = contractRef.id;
  const now = FieldValue.serverTimestamp();

  const contractDoc = {
    id: contractId,
    clientId: user.uid,
    freelancerId: freelancer.uid,
    clientName: user.name,
    clientAvatar: user.profileImage ?? null,
    freelancerName: freelancer.name,
    freelancerAvatar: freelancer.profileImage ?? null,
    gigId: gig.id,
    gigTitle: gig.title,
    title: input.title.trim(),
    totalAmount: input.totalAmount,
    status: "draft" as const,
    mockTxHash: null,
    escrowFunded: false,
    createdAt: now,
    updatedAt: now,
  };

  const batch = adminDb.batch();
  batch.set(contractRef, contractDoc);

  input.milestones.forEach((m, index) => {
    const mRef = contractRef.collection("milestones").doc();
    batch.set(mRef, {
      id: mRef.id,
      description: m.description,
      amount: Number(m.amount),
      deadline: asDeadlineTimestamp(m.deadline),
      status: "pending" as const,
      deliveryEvidence: null,
      order: index,
      createdAt: now,
      updatedAt: now,
    });
  });

  await batch.commit();
  revalidateContractSurfaces();
  return { contractId };
}

export async function fundContractEscrow(
  contractId: string
): Promise<EscrowResult> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");

  const contract = await readContractOrThrow(contractId);
  if (contract.clientId !== user.uid) {
    throw new Error("Only the contract's client can fund the escrow.");
  }

  const result = await fundEscrow(contractId, user.uid);
  revalidateContractSurfaces();
  revalidatePath(`/client/contracts/${contractId}`);
  revalidatePath(`/freelancer/contracts/${contractId}`);
  return result;
}

export async function markMilestoneDelivered(
  contractId: string,
  milestoneId: string,
  evidence: string
): Promise<{ success: true }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");

  const contract = await readContractOrThrow(contractId);
  if (contract.freelancerId !== user.uid) {
    throw new Error("Only the contract's freelancer can mark delivery.");
  }
  if (contract.status !== "active") {
    throw new Error("Contract must be active to mark a milestone delivered.");
  }

  const milestone = await readMilestoneOrThrow(contractId, milestoneId);
  if (milestone.status !== "pending") {
    throw new Error(
      `Milestone must be 'pending' to mark delivered. Current: ${milestone.status}.`
    );
  }
  if (!evidence || evidence.trim().length === 0) {
    throw new Error("Delivery evidence is required.");
  }

  const cRef = adminDb.collection(COLLECTIONS.contracts).doc(contractId);
  const mRef = cRef.collection("milestones").doc(milestoneId);

  await adminDb.runTransaction(async (tx) => {
    tx.update(mRef, {
      status: "delivered",
      deliveryEvidence: evidence.trim(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // If this was the last pending milestone, mark contract delivered.
    const allMilestonesSnap = await cRef.collection("milestones").get();
    const stillPending = allMilestonesSnap.docs.some(
      (d) =>
        d.id !== milestoneId && (d.data() as Milestone).status === "pending"
    );
    if (!stillPending) {
      tx.update(cRef, {
        status: "delivered",
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(cRef, {
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });

  revalidateContractSurfaces();
  revalidatePath(`/client/contracts/${contractId}`);
  revalidatePath(`/freelancer/contracts/${contractId}`);
  return { success: true };
}

export async function approveMilestone(
  contractId: string,
  milestoneId: string
): Promise<EscrowResult> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");

  const contract = await readContractOrThrow(contractId);
  if (contract.clientId !== user.uid) {
    throw new Error("Only the contract's client can approve a milestone.");
  }

  const result = await releaseMilestonePayment(
    contractId,
    milestoneId,
    user.uid
  );
  revalidateContractSurfaces();
  revalidatePath(`/client/contracts/${contractId}`);
  revalidatePath(`/freelancer/contracts/${contractId}`);
  return result;
}

export async function disputeMilestone(
  contractId: string,
  milestoneId: string,
  reason: string
): Promise<{ success: true }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");

  const contract = await readContractOrThrow(contractId);
  if (
    contract.clientId !== user.uid &&
    contract.freelancerId !== user.uid
  ) {
    throw new Error("Only contract participants can raise a dispute.");
  }
  if (!reason || reason.trim().length < 8) {
    throw new Error("Provide at least 8 characters describing the dispute.");
  }

  await lockFunds(contractId, milestoneId, user.uid);

  // Capture the moment the dispute first opened so the admin dashboard
  // can measure SLA against a stable anchor (contract.updatedAt drifts
  // every time a new message arrives). Only set if not already
  // populated so re-disputes on the same contract don't reset the clock.
  const contractRef = adminDb
    .collection(COLLECTIONS.contracts)
    .doc(contractId);
  const freshSnap = await contractRef.get();
  const fresh = freshSnap.data() as Contract | undefined;
  if (fresh && !fresh.disputeOpenedAt) {
    await contractRef.update({
      disputeOpenedAt: FieldValue.serverTimestamp(),
    });
  }

  // System message logged in the contract thread.
  const messagesCol = contractRef.collection("messages");
  await messagesCol.add({
    senderId: "system",
    senderName: "System",
    senderAvatar: null,
    content: `${user.name} raised a dispute. Reason: ${reason.trim()}`,
    readAt: null,
    createdAt: FieldValue.serverTimestamp(),
  });

  revalidateContractSurfaces();
  revalidatePath(`/client/contracts/${contractId}`);
  revalidatePath(`/freelancer/contracts/${contractId}`);
  return { success: true };
}
