"use client";

import {
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  type ActionCodeSettings,
  type UserCredential,
} from "firebase/auth";

import { auth } from "@/lib/firebase/client";

const EMAIL_STORAGE_KEY = "emailForSignIn";

function getConfirmUrl(): string {
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!base) {
    // Fallback to the current origin if the env var is unset. Works for
    // local dev; production must set NEXT_PUBLIC_APP_URL so the link
    // points at the deployed origin.
    if (typeof window !== "undefined") {
      return `${window.location.origin}/auth/confirm`;
    }
    return "/auth/confirm";
  }
  return `${base}/auth/confirm`;
}

function actionCodeSettings(): ActionCodeSettings {
  return {
    url: getConfirmUrl(),
    handleCodeInApp: true,
  };
}

/**
 * Fires Firebase's hosted email-link signin email to `email`. The email
 * is also stored in localStorage so /auth/confirm can recover it
 * silently when the user clicks the link on the same device. If they
 * click on a different device, /auth/confirm prompts for the email
 * manually.
 */
export async function sendVerificationLink(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const settings = actionCodeSettings();
  console.log("[sendVerificationLink] sending to", email, "with settings", settings);
  try {
    await sendSignInLinkToEmail(auth, email, settings);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(EMAIL_STORAGE_KEY, email);
    }
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "unknown";
    const message =
      err instanceof Error ? err.message : "Failed to send verification email.";
    console.error("[sendVerificationLink] Full error:", code, message, err);
    return { ok: false, error: `${code}: ${message}` };
  }
}

export function checkIsSignInLink(url: string): boolean {
  return isSignInWithEmailLink(auth, url);
}

export async function completeSignInWithLink(
  email: string,
  url: string
): Promise<UserCredential> {
  return signInWithEmailLink(auth, email, url);
}

export function readStoredEmail(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(EMAIL_STORAGE_KEY);
}

export function clearStoredEmail(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(EMAIL_STORAGE_KEY);
}

export interface PendingSignup {
  name: string;
  role: "freelancer" | "client";
  password: string;
}

const PENDING_KEY = "pendingSignup";

export function stashPendingSignup(data: PendingSignup): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PENDING_KEY, JSON.stringify(data));
}

export function readPendingSignup(): PendingSignup | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(PENDING_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingSignup>;
    if (
      typeof parsed.name === "string" &&
      typeof parsed.password === "string" &&
      (parsed.role === "freelancer" || parsed.role === "client")
    ) {
      return parsed as PendingSignup;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function clearPendingSignup(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PENDING_KEY);
}
