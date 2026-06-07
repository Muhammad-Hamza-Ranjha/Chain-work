"use client";

import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase/client";
import { COLLECTIONS, type User } from "@/lib/firebase/schema";

type SignUpRole = "freelancer" | "client";

export interface SignUpInput {
  email: string;
  password: string;
  name: string;
  role: SignUpRole;
}

export interface SignInInput {
  email: string;
  password: string;
}

export async function signUp(input: SignUpInput): Promise<User> {
  if (input.role !== "freelancer" && input.role !== "client") {
    throw new Error("Invalid role. Admins cannot be created via public signup.");
  }

  const cred = await createUserWithEmailAndPassword(
    auth,
    input.email,
    input.password
  );
  await updateProfile(cred.user, { displayName: input.name });

  const ref = doc(db, COLLECTIONS.users, cred.user.uid);

  const baseDoc: Record<string, unknown> = {
    uid: cred.user.uid,
    email: input.email,
    name: input.name,
    role: input.role,
    walletAddress: null,
    kycStatus: "pending",
    fraudScore: 0,
    profileImage: null,
    bio: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.role === "freelancer") {
    baseDoc.skills = [];
    baseDoc.rating = 0;
    baseDoc.completionRate = 0;
    baseDoc.portfolioUrls = [];
  } else {
    baseDoc.companyName = null;
    baseDoc.preferredBudget = null;
  }

  await setDoc(ref, baseDoc);

  // Fire-and-forget verification email. Don't block signup if the send
  // fails (rate limits, downed SMTP relay, etc.) — the user can resend
  // from their profile page.
  try {
    await sendEmailVerification(cred.user);
  } catch (err) {
    console.warn("[signUp] verification email failed to send:", err);
  }

  const fresh = await getDoc(ref);
  return fresh.data() as User;
}

export async function signIn(input: SignInInput): Promise<User> {
  const cred = await signInWithEmailAndPassword(
    auth,
    input.email,
    input.password
  );

  const ref = doc(db, COLLECTIONS.users, cred.user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error(
      "Your account exists in Auth but has no profile document. Contact support."
    );
  }
  return snap.data() as User;
}

export async function signOut(): Promise<void> {
  await fbSignOut(auth);
}

export async function postSessionCookie(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("No active Firebase user; cannot create session cookie.");
  }
  const idToken = await currentUser.getIdToken(true);
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Failed to create session cookie: ${detail}`);
  }
}

export async function deleteSessionCookie(): Promise<void> {
  await fetch("/api/session", { method: "DELETE" });
}

/**
 * Reauthenticates the current user with their existing password and
 * sets a new one. Throws specific user-facing errors for the common
 * Firebase auth codes so the UI can surface them without parsing.
 */
export async function changeUserPassword(args: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error("You must be signed in to change your password.");
  }
  try {
    const credential = EmailAuthProvider.credential(
      user.email,
      args.currentPassword
    );
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, args.newPassword);
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (
      code === "auth/wrong-password" ||
      code === "auth/invalid-credential"
    ) {
      throw new Error("Current password is incorrect.");
    }
    if (code === "auth/weak-password") {
      throw new Error(
        "New password must be at least 8 characters with an uppercase letter and a digit."
      );
    }
    if (code === "auth/requires-recent-login") {
      throw new Error("Sign in again, then retry the password change.");
    }
    throw err instanceof Error ? err : new Error("Password change failed.");
  }
}

/**
 * Fires Firebase Auth's built-in verification email to the currently
 * signed-in user. Used by both the profile-page "Resend" button and
 * the verify-email banner.
 */
export async function resendEmailVerification(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in.");
  await sendEmailVerification(user);
}

/**
 * Sends Firebase's hosted password-reset link to `email`. Used by
 * /forgot-password. Caller should NOT differentiate between
 * unknown-email and rate-limited responses (account-enumeration risk)
 * except for the `auth/too-many-requests` case which is worth surfacing.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}
