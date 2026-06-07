"use server";

import { adminDb, checkEmailExists } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/schema";
import { buildNewUserDoc } from "@/lib/firebase/user-doc";

export interface CreateUserDocInput {
  uid: string;
  email: string;
  name: string;
  role: "freelancer" | "client";
}

/**
 * Writes the Firestore user doc immediately after a Firebase email-link
 * signin completes for a new account. Idempotent — uses `.create()` so
 * a second call for the same uid throws instead of overwriting. The
 * client passes its freshly-minted uid; we don't validate the caller's
 * identity here because no session cookie exists yet at this point in
 * the signup flow (it's created right after this returns).
 */
export async function createUserDoc(
  input: CreateUserDocInput
): Promise<{ ok: true }> {
  const { uid } = input;
  const userDoc = buildNewUserDoc(input);

  const ref = adminDb.collection(COLLECTIONS.users).doc(uid);
  const existing = await ref.get();
  if (existing.exists) {
    // Returning user clicked an email link — nothing to do.
    return { ok: true };
  }
  await ref.create(userDoc);
  return { ok: true };
}

/**
 * Returns `true` if no Firebase Auth account exists for this email.
 * Used by /register pre-flight before sending the verification link.
 */
export async function checkEmailAvailable(email: string): Promise<boolean> {
  const exists = await checkEmailExists(email.trim().toLowerCase());
  return !exists;
}

/**
 * Server-side lookup of a user's role by uid. Used by /auth/confirm to
 * route returning email-link signins to their dashboard.
 */
export async function getUserRoleByUid(
  uid: string
): Promise<"freelancer" | "client" | "admin" | "banned" | null> {
  const snap = await adminDb.collection(COLLECTIONS.users).doc(uid).get();
  if (!snap.exists) return null;
  const data = snap.data() as { role?: string } | undefined;
  const role = data?.role;
  if (
    role === "freelancer" ||
    role === "client" ||
    role === "admin" ||
    role === "banned"
  ) {
    return role;
  }
  return null;
}
