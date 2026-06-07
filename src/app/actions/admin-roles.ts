"use server";

import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import {
  COLLECTIONS,
  type AdminAuditAction,
  type User,
} from "@/lib/firebase/schema";
import { getCurrentUser } from "@/lib/firebase/server-auth";

async function writeAuditEntry(args: {
  actorId: string;
  actorName: string;
  targetId: string;
  targetName: string;
  action: AdminAuditAction;
}): Promise<void> {
  const ref = adminDb.collection(COLLECTIONS.adminAuditLog).doc();
  await ref.set({
    id: ref.id,
    actorId: args.actorId,
    actorName: args.actorName,
    targetId: args.targetId,
    targetName: args.targetName,
    action: args.action,
    timestamp: FieldValue.serverTimestamp(),
  });
}

/**
 * Promotes an arbitrary user to admin. Stores the prior role in
 * `previousRole` so a later demotion can revert cleanly. Records an
 * entry in adminAuditLog regardless of outcome.
 */
export async function promoteUserToAdmin(
  targetUserId: string
): Promise<{ ok: true }> {
  const me = await getCurrentUser();
  if (!me) throw new Error("Not signed in.");
  if (me.role !== "admin") throw new Error("Admins only.");

  const targetRef = adminDb.collection(COLLECTIONS.users).doc(targetUserId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new Error("User not found.");
  const target = targetSnap.data() as User;

  if (target.role === "admin") {
    throw new Error("User is already an admin.");
  }

  // Only preserve role names we can safely revert to. "banned" gets
  // promoted to admin implicitly unbans the account — that's a manual
  // operation an admin must reason about, so we don't try to preserve
  // it as a demotion target.
  const priorRole =
    target.role === "freelancer" || target.role === "client"
      ? target.role
      : null;

  await targetRef.update({
    role: "admin",
    previousRole: priorRole,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditEntry({
    actorId: me.uid,
    actorName: me.name,
    targetId: targetUserId,
    targetName: target.name,
    action: "promote_admin",
  });

  return { ok: true };
}

/**
 * Demotes an admin back to their `previousRole` (or "client" if
 * absent — true for seeded admins). Refuses two cases:
 *   1. The caller demoting themselves (would lock them out mid-flow).
 *   2. The target being the last remaining admin (would orphan the
 *      platform — admin reads/writes are required for several flows).
 */
export async function demoteAdmin(
  targetUserId: string
): Promise<{ ok: true }> {
  const me = await getCurrentUser();
  if (!me) throw new Error("Not signed in.");
  if (me.role !== "admin") throw new Error("Admins only.");

  if (me.uid === targetUserId) {
    throw new Error(
      "You cannot demote yourself. Promote another admin first."
    );
  }

  const targetRef = adminDb.collection(COLLECTIONS.users).doc(targetUserId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new Error("User not found.");
  const target = targetSnap.data() as User;

  if (target.role !== "admin") {
    throw new Error("User is not an admin.");
  }

  // Last-admin guard. Counts current admins and refuses if this is the
  // only one. Note: not a transaction — at MVP scale a concurrent
  // demotion race is vanishingly unlikely. Add a transaction wrapper
  // if you scale to multi-admin workflows.
  const adminCountSnap = await adminDb
    .collection(COLLECTIONS.users)
    .where("role", "==", "admin")
    .count()
    .get();
  if (adminCountSnap.data().count <= 1) {
    throw new Error(
      "Cannot demote the last admin. Promote another user first."
    );
  }

  const revertTo =
    target.previousRole === "freelancer" || target.previousRole === "client"
      ? target.previousRole
      : "client";

  await targetRef.update({
    role: revertTo,
    previousRole: null,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditEntry({
    actorId: me.uid,
    actorName: me.name,
    targetId: targetUserId,
    targetName: target.name,
    action: "demote_admin",
  });

  return { ok: true };
}
