import {
  collection,
  getDocs,
  limit as fsLimit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase/client";
import {
  COLLECTIONS,
  type Contract,
  type Message,
  type Milestone,
  type SerializedContract,
  type SerializedMessage,
  type SerializedMilestone,
} from "@/lib/firebase/schema";
import {
  serializeContract,
  serializeMessage,
  serializeMilestone,
} from "@/lib/firebase/serialize";

export type DisputeFilter = "active" | "resolved" | "all";

/**
 * "Resolved" covers everything that's no longer disputed but was at some
 * point — completed (release decision) and cancelled (refund decision).
 * We don't store a dispute history doc, so this is the cleanest proxy.
 */
const RESOLVED_STATUSES = ["completed", "cancelled"] as const;

function contractsCollection() {
  return collection(db, COLLECTIONS.contracts);
}

export async function listDisputes(
  filter: DisputeFilter = "active"
): Promise<SerializedContract[]> {
  if (filter === "active") {
    const q = query(
      contractsCollection(),
      where("status", "==", "disputed"),
      orderBy("updatedAt", "desc"),
      fsLimit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => serializeContract(d.data() as Contract));
  }

  // "resolved" / "all": pull recent completed + cancelled and (for "all")
  // active disputes too, then merge. Firestore doesn't allow OR on status
  // without an `in` operator, which works fine for fixed sets like these.
  const statuses =
    filter === "resolved"
      ? RESOLVED_STATUSES
      : (["disputed", ...RESOLVED_STATUSES] as const);
  const q = query(
    contractsCollection(),
    where("status", "in", statuses as unknown as string[]),
    orderBy("updatedAt", "desc"),
    fsLimit(200)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => serializeContract(d.data() as Contract));
}

export function subscribeDisputes(
  filter: DisputeFilter,
  callback: (contracts: SerializedContract[]) => void
): () => void {
  const statuses =
    filter === "active"
      ? (["disputed"] as const)
      : filter === "resolved"
        ? RESOLVED_STATUSES
        : (["disputed", ...RESOLVED_STATUSES] as const);

  const q = query(
    contractsCollection(),
    where("status", "in", statuses as unknown as string[]),
    orderBy("updatedAt", "desc"),
    fsLimit(200)
  );
  return onSnapshot(
    q,
    (snap) =>
      callback(snap.docs.map((d) => serializeContract(d.data() as Contract))),
    () => callback([])
  );
}

export interface DisputeContext {
  contract: SerializedContract | null;
  milestones: SerializedMilestone[];
  systemMessages: SerializedMessage[];
  recentMessages: SerializedMessage[];
}

/**
 * Returns the contract + its milestones + the dispute-related system
 * messages (so the admin can read the reason) + the last 20 messages
 * regardless of sender (so they can see context around the dispute).
 */
export async function getDisputeContext(
  contractId: string
): Promise<DisputeContext> {
  const contractSnap = await getDocs(
    query(
      contractsCollection(),
      where("id", "==", contractId),
      fsLimit(1)
    )
  );
  const contract =
    contractSnap.empty || !contractSnap.docs[0]
      ? null
      : serializeContract(contractSnap.docs[0].data() as Contract);

  const milestonesQ = query(
    collection(db, COLLECTIONS.contracts, contractId, "milestones"),
    orderBy("order", "asc")
  );
  const milestonesSnap = await getDocs(milestonesQ);
  const milestones = milestonesSnap.docs.map((d) =>
    serializeMilestone(d.data() as Milestone)
  );

  const messagesCol = collection(
    db,
    COLLECTIONS.contracts,
    contractId,
    "messages"
  );
  const systemMessagesSnap = await getDocs(
    query(
      messagesCol,
      where("senderId", "==", "system"),
      orderBy("createdAt", "desc"),
      fsLimit(20)
    )
  );
  const systemMessages = systemMessagesSnap.docs.map((d) =>
    serializeMessage({ ...(d.data() as Message), id: d.id })
  );

  const recentSnap = await getDocs(
    query(messagesCol, orderBy("createdAt", "desc"), fsLimit(20))
  );
  // Reverse so the UI gets chronological order (oldest → newest).
  const recentMessages = recentSnap.docs
    .map((d) => serializeMessage({ ...(d.data() as Message), id: d.id }))
    .reverse();

  return { contract, milestones, systemMessages, recentMessages };
}
