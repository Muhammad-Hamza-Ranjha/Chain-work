import "server-only";

import { cookies } from "next/headers";

import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { COLLECTIONS, type SerializedUser, type User } from "@/lib/firebase/schema";
import { serializeUser } from "@/lib/firebase/serialize";

export const SESSION_COOKIE_NAME = "session";
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

export async function getCurrentUser(): Promise<SerializedUser | null> {
  const store = await cookies();
  const sessionCookie = store.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const snap = await adminDb
      .collection(COLLECTIONS.users)
      .doc(decoded.uid)
      .get();
    if (!snap.exists) return null;
    return serializeUser(snap.data() as User);
  } catch {
    return null;
  }
}
