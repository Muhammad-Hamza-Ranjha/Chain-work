"use client";

import * as React from "react";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  MailCheck,
  Phone,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { submitKyc } from "@/app/actions/kyc";
import {
  updateContactInfo,
  updateUserProfile,
} from "@/app/actions/profile";
import {
  changeUserPassword,
  resendEmailVerification,
} from "@/lib/firebase/auth-helpers";
import { auth } from "@/lib/firebase/client";
import { AzureButton } from "@/components/ui/azure-button";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import { uploadToCloudinary } from "@/lib/cloudinary/upload-helpers";
import type {
  KycDocumentType,
  KycStatus,
  SerializedUser,
} from "@/lib/firebase/schema";
import {
  KYC_DOC_TYPES,
  KYC_DOC_TYPE_LABELS,
} from "@/lib/schemas/kyc-schema";
import { formatDateShort } from "@/lib/format-time";
import { cn } from "@/lib/utils";

const MAX_KYC_BYTES = 10 * 1024 * 1024;
const KYC_ACCEPT = "image/*,application/pdf";

interface ProfileShellProps {
  role: "client" | "freelancer";
}

export function ProfileShell({ role }: ProfileShellProps) {
  const { user, loading } = useCurrentUser();

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!user) {
    return (
      <GlassCard className="p-8 text-sm">
        You need to be signed in to view your profile.
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Update your details and complete identity verification.
        </p>
      </div>

      <BasicInfoCard user={user} />
      <ContactInfoCard user={user} />
      <ChangePasswordCard />
      {user.role !== "admin" && (
        <EmailVerificationCard userEmail={user.email} />
      )}
      <KycCard user={user} role={role} />
    </div>
  );
}

// ───── Contact info ───────────────────────────────────────────────────────────

const PHONE_RE = /^\+?[0-9]{7,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ContactInfoCard({ user }: { user: SerializedUser }) {
  const [phone, setPhone] = React.useState(user.phoneNumber ?? "");
  const [email, setEmail] = React.useState(user.email);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setPhone(user.phoneNumber ?? "");
    setEmail(user.email);
  }, [user.phoneNumber, user.email]);

  const phoneTrimmed = phone.trim();
  const emailTrimmed = email.trim().toLowerCase();
  const phoneInvalid = phoneTrimmed.length > 0 && !PHONE_RE.test(phoneTrimmed);
  const emailInvalid = !EMAIL_RE.test(emailTrimmed);
  const dirty =
    phoneTrimmed !== (user.phoneNumber ?? "").trim() ||
    emailTrimmed !== user.email.toLowerCase();

  async function save() {
    if (phoneInvalid) {
      toast.error(
        "Please enter a valid phone number (e.g. +92 300 1234567)"
      );
      return;
    }
    if (emailInvalid) {
      toast.error("Enter a valid email.");
      return;
    }
    setSaving(true);
    try {
      const result = await updateContactInfo({
        phoneNumber: phoneTrimmed.length === 0 ? null : phoneTrimmed,
        email: emailTrimmed,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.emailChanged
          ? "Contact updated. Please verify your new email."
          : "Contact updated."
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update contact info.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <GlassCard className="space-y-4 p-6">
      <div>
        <h2 className="inline-flex items-center gap-2 text-base font-semibold">
          <Phone className="size-4 text-[color:var(--azure-500)]" />
          Contact information
        </h2>
        <p className="mt-1 text-xs text-foreground/60">
          Used by ChainWork to reach you. Email also signs you in.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="contact-phone">Phone number</Label>
          <div className="relative mt-1">
            <Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/40" />
            <Input
              id="contact-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 1234567"
              disabled={saving}
              className="pl-9"
            />
          </div>
          {phoneInvalid ? (
            <p className="mt-1 text-xs text-destructive">
              Please enter a valid phone number (e.g. +92 300 1234567)
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="contact-email">Email</Label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/40" />
            <Input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={saving}
              className="pl-9"
            />
          </div>
          <p className="mt-1 text-xs text-foreground/50">
            Changing email requires re-verification.
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <AzureButton
          type="button"
          size="md"
          onClick={() => void save()}
          disabled={saving || !dirty || phoneInvalid || emailInvalid}
        >
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </AzureButton>
      </div>
    </GlassCard>
  );
}

// ───── Change password ────────────────────────────────────────────────────────

function ChangePasswordCard() {
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const validNext =
    next.length >= 8 && /[A-Z]/.test(next) && /[0-9]/.test(next);
  const match = next === confirm;
  const canSubmit =
    current.length > 0 && validNext && match && !busy;

  async function submit() {
    if (!validNext) {
      toast.error(
        "New password must be at least 8 characters with an uppercase letter and a digit."
      );
      return;
    }
    if (!match) {
      toast.error("New password and confirmation must match.");
      return;
    }
    setBusy(true);
    try {
      await changeUserPassword({
        currentPassword: current,
        newPassword: next,
      });
      toast.success("Password updated.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Password change failed.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className="space-y-4 p-6">
      <div>
        <h2 className="inline-flex items-center gap-2 text-base font-semibold">
          <KeyRound className="size-4 text-[color:var(--azure-500)]" />
          Change password
        </h2>
        <p className="mt-1 text-xs text-foreground/60">
          You&apos;ll need to enter your current password before setting a
          new one.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <Label htmlFor="pw-current">Current password</Label>
          <Input
            id="pw-current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            disabled={busy}
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="pw-new">New password</Label>
          <Input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            disabled={busy}
            className="mt-1"
          />
          <p className="mt-1 text-[11px] text-foreground/50">
            Min 8 chars, 1 uppercase, 1 digit.
          </p>
        </div>
        <div>
          <Label htmlFor="pw-confirm">Confirm new password</Label>
          <Input
            id="pw-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            disabled={busy}
            className="mt-1"
          />
          {confirm.length > 0 && !match ? (
            <p className="mt-1 text-[11px] text-destructive">
              Doesn&apos;t match new password.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => void submit()}
          disabled={!canSubmit}
        >
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Updating…
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </div>
    </GlassCard>
  );
}

// ───── Email verification ─────────────────────────────────────────────────────

function EmailVerificationCard({ userEmail }: { userEmail: string }) {
  const [fbUser] = useAuthState(auth);
  const [sending, setSending] = React.useState(false);
  const verified = fbUser?.emailVerified ?? false;

  async function resend() {
    setSending(true);
    try {
      await resendEmailVerification();
      toast.success(`Verification email sent to ${userEmail}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send email.";
      toast.error(msg);
    } finally {
      setSending(false);
    }
  }

  return (
    <GlassCard className="space-y-3 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-base font-semibold">
            <MailCheck className="size-4 text-[color:var(--azure-500)]" />
            Email verification status
          </h2>
          <p className="mt-1 text-xs text-foreground/60">
            Verify your email so we can recover access if you lose your
            password.
          </p>
        </div>
        {verified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" />
            Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            Not verified
          </span>
        )}
      </div>
      {verified ? null : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-3">
          <p className="text-xs text-foreground/60">
            We sent a link to{" "}
            <span className="font-medium text-foreground">{userEmail}</span>
            . Click it to verify. Already clicked? Refresh this page.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void resend()}
            disabled={sending}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Resend verification email
          </Button>
        </div>
      )}
    </GlassCard>
  );
}

// ───── Basic info ─────────────────────────────────────────────────────────────

function BasicInfoCard({ user }: { user: SerializedUser }) {
  const [name, setName] = React.useState(user.name);
  const [bio, setBio] = React.useState(user.bio ?? "");
  const [savingName, setSavingName] = React.useState(false);
  const [savingBio, setSavingBio] = React.useState(false);

  // Keep local state in sync if the hook updates after a fan-out completes.
  React.useEffect(() => {
    setName(user.name);
    setBio(user.bio ?? "");
  }, [user.name, user.bio]);

  async function saveName() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (trimmed === user.name) return;
    setSavingName(true);
    try {
      const result = await updateUserProfile({ name: trimmed });
      const total = sumFanout(result.fanoutCounts);
      toast.success(
        total > 0
          ? `Profile updated. ${total} document${total === 1 ? "" : "s"} refreshed.`
          : "Profile updated."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not update name.";
      toast.error(msg);
    } finally {
      setSavingName(false);
    }
  }

  async function saveBio() {
    if ((bio ?? "") === (user.bio ?? "")) return;
    setSavingBio(true);
    try {
      await updateUserProfile({ bio: bio.trim() || null });
      toast.success("Bio updated.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update bio.";
      toast.error(msg);
    } finally {
      setSavingBio(false);
    }
  }

  return (
    <GlassCard className="p-6 space-y-5">
      <div>
        <h2 className="text-base font-semibold">Basic info</h2>
        <p className="mt-1 text-xs text-foreground/60">
          Updating your name fans out to all gigs, contracts, messages, and
          reviews you appear on.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="profile-name">Name</Label>
          <div className="mt-1 flex gap-2">
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={savingName}
              maxLength={80}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void saveName()}
              disabled={savingName || name.trim() === user.name}
            >
              {savingName ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Updating your data…
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        </div>

        <div>
          <Label>Email</Label>
          <Input
            value={user.email}
            readOnly
            className="mt-1 cursor-not-allowed bg-foreground/5"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="profile-bio">Bio</Label>
        <Textarea
          id="profile-bio"
          rows={4}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell people about your work, experience, or what you're hiring for."
          disabled={savingBio}
          maxLength={1000}
        />
        <div className="mt-2 flex items-center justify-between text-xs text-foreground/50">
          <span>{bio.length} / 1000</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void saveBio()}
            disabled={savingBio || (bio ?? "") === (user.bio ?? "")}
          >
            {savingBio ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Save bio"
            )}
          </Button>
        </div>
      </div>

      <div className="text-xs text-foreground/50">
        Member since {formatDateShort(user.createdAt)}.
      </div>
    </GlassCard>
  );
}

function sumFanout(counts: object): number {
  return Object.values(counts as Record<string, number>).reduce(
    (a, b) => a + b,
    0
  );
}

// ───── KYC ────────────────────────────────────────────────────────────────────

const KYC_STATUS_PILL: Record<
  KycStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Not started",
    className:
      "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  },
  submitted: {
    label: "Under review",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  approved: {
    label: "Verified",
    className:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  rejected: {
    label: "Rejected",
    className:
      "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  },
};

function KycCard({
  user,
  role,
}: {
  user: SerializedUser;
  role: "client" | "freelancer";
}) {
  const [docType, setDocType] = React.useState<KycDocumentType>("passport");
  const [file, setFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    if (!next) {
      setFile(null);
      return;
    }
    if (next.size > MAX_KYC_BYTES) {
      toast.error("File must be 10MB or smaller.");
      e.target.value = "";
      return;
    }
    setFile(next);
  }

  async function submit() {
    if (!file) return;
    setSubmitting(true);
    try {
      const { url, publicId } = await uploadToCloudinary(file, "kyc");
      await submitKyc({
        documentType: docType,
        documentUrl: url,
        documentPublicId: publicId,
      });
      toast.success("Submitted. Admins will review within 48 hours.");
      setFile(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not submit document.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const pill = KYC_STATUS_PILL[user.kycStatus];
  const canSubmit = user.kycStatus !== "approved" && user.kycStatus !== "submitted";

  return (
    <GlassCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="size-4 text-[color:var(--azure-500)]" />
            Identity verification
          </h2>
          <p className="mt-1 text-xs text-foreground/60">
            {role === "client"
              ? "Optional — verified clients get a Trusted Client badge."
              : "Required before clients can hire you on most platforms."}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-xl",
            pill.className
          )}
        >
          {pill.label}
        </span>
      </div>

      {user.kycStatus === "approved" ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
          Verified on {formatDateShort(user.updatedAt)}.
        </div>
      ) : user.kycStatus === "submitted" ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-700 dark:text-amber-300">
          Your submission is in the review queue. We&apos;ll email you when an
          admin has reviewed it.
        </div>
      ) : (
        <>
          {user.kycStatus === "rejected" ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              Your last submission was rejected. Please review the admin&apos;s
              note and submit a new document below.
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_1fr]">
            <div>
              <Label htmlFor="kyc-doc-type">Document type</Label>
              <Select
                value={docType}
                onValueChange={(v) => setDocType(v as KycDocumentType)}
                disabled={submitting}
              >
                <SelectTrigger id="kyc-doc-type" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KYC_DOC_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {KYC_DOC_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="kyc-file">Document file</Label>
              <div className="mt-1 flex flex-col gap-2">
                <label
                  htmlFor="kyc-file"
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl px-4 py-3 text-sm text-foreground/70 transition-colors hover:border-[color:var(--azure-500)]/40",
                    submitting && "pointer-events-none opacity-50"
                  )}
                >
                  <Upload className="size-4 text-[color:var(--azure-500)]" />
                  {file ? file.name : "Click to choose a file (image or PDF, ≤10MB)"}
                </label>
                <input
                  id="kyc-file"
                  type="file"
                  accept={KYC_ACCEPT}
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="sr-only"
                />
                {file ? (
                  <div className="text-xs text-foreground/60">
                    {file.type || "unknown type"} · {formatBytes(file.size)}
                  </div>
                ) : null}
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Document preview"
                    className="mt-2 max-h-40 rounded-lg border border-[var(--glass-border)] object-contain"
                  />
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-foreground/50">
              Your document is encrypted and only visible to platform
              administrators.
            </span>
            <AzureButton
              type="button"
              size="md"
              onClick={() => void submit()}
              disabled={!canSubmit || !file || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit for verification"
              )}
            </AzureButton>
          </div>
        </>
      )}
    </GlassCard>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
