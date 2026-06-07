"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Briefcase, Loader2, Mail, Users } from "lucide-react";

import { checkEmailAvailable } from "@/app/actions/auth-actions";
import { AzureButton } from "@/components/ui/azure-button";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  sendVerificationLink,
  stashPendingSignup,
} from "@/lib/firebase/email-link";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one digit"),
  role: z.enum(["freelancer", "client"], {
    message: "Pick a role to continue",
  }),
});

type RegisterValues = z.infer<typeof schema>;

interface RoleOption {
  value: "freelancer" | "client";
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const roleOptions: RoleOption[] = [
  {
    value: "freelancer",
    label: "Freelancer",
    desc: "Offer services",
    Icon: Briefcase,
  },
  {
    value: "client",
    label: "Client",
    desc: "Hire talent",
    Icon: Users,
  },
];

export default function RegisterPage() {
  const [step, setStep] = useState<"form" | "check_email">("form");
  const [sentEmail, setSentEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: undefined as unknown as "freelancer",
    },
  });

  const selectedRole = form.watch("role");

  async function onSubmit(values: RegisterValues) {
    setSubmitting(true);
    try {
      const available = await checkEmailAvailable(values.email);
      if (!available) {
        toast.error("An account with this email already exists.");
        return;
      }
      // Stash form data BEFORE sending the link — the user might click
      // the link before this function resolves, and /auth/confirm needs
      // the pending data to write the Firestore doc.
      stashPendingSignup({
        name: values.name,
        role: values.role,
        password: values.password,
      });
      const { ok, error } = await sendVerificationLink(values.email);
      if (!ok) {
        toast.error(error ?? "Could not send verification email.");
        return;
      }
      setSentEmail(values.email);
      setStep("check_email");
      toast.success(`Verification email sent to ${values.email}.`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Sign-up failed. Try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (resending || !sentEmail) return;
    setResending(true);
    try {
      const { ok, error } = await sendVerificationLink(sentEmail);
      if (!ok) {
        toast.error(error ?? "Could not resend email.");
      } else {
        toast.success(`Verification email re-sent to ${sentEmail}.`);
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <GlassCard variant="elevated" className="w-full max-w-lg p-8">
      {step === "form" ? (
        <>
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              <GradientText>Create your account</GradientText>
            </h1>
            <p className="mt-1 text-sm text-foreground/70">
              Two clicks to start working — or hiring — on-chain.
            </p>
          </div>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="name"
                        placeholder="Your full name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder="At least 8 chars, with a capital and a number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>I want to…</FormLabel>
                    <div className="grid grid-cols-2 gap-3">
                      {roleOptions.map(({ value, label, desc, Icon }) => {
                        const checked = selectedRole === value;
                        return (
                          <label
                            key={value}
                            className={cn(
                              "cursor-pointer rounded-xl border p-4 backdrop-blur-xl bg-[var(--glass-bg)]",
                              "transition-all",
                              checked
                                ? "border-transparent ring-1 ring-[color:var(--azure-500)]/60 shadow-[0_16px_40px_rgba(14,165,255,0.18)]"
                                : "border-[var(--glass-border)] hover:ring-1 hover:ring-[color:var(--azure-400)]/30"
                            )}
                          >
                            <input
                              type="radio"
                              name={field.name}
                              value={value}
                              checked={checked}
                              onChange={() => field.onChange(value)}
                              onBlur={field.onBlur}
                              className="sr-only"
                            />
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  "inline-flex size-9 items-center justify-center rounded-lg",
                                  checked
                                    ? "bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white"
                                    : "bg-[color:var(--azure-500)]/10 text-[var(--azure-500)]"
                                )}
                              >
                                <Icon className="size-4" />
                              </span>
                              <div>
                                <div className="font-medium">{label}</div>
                                <div className="text-xs text-foreground/60">
                                  {desc}
                                </div>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                    {fieldState.error ? (
                      <FormMessage>{fieldState.error.message}</FormMessage>
                    ) : (
                      <FormMessage />
                    )}
                  </FormItem>
                )}
              />

              <AzureButton
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Sending verification email…
                  </>
                ) : (
                  "Send verification email"
                )}
              </AzureButton>
            </form>
          </Form>
          <p className="mt-6 text-center text-sm text-foreground/70">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--azure-600)] hover:text-[var(--azure-500)]"
            >
              Sign in
            </Link>
          </p>
        </>
      ) : (
        <div className="space-y-6 text-center">
          <div className="mx-auto inline-flex size-16 items-center justify-center rounded-full border border-[color:var(--azure-500)]/30 bg-[color:var(--azure-500)]/10 text-[color:var(--azure-500)]">
            <Mail className="size-8" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              <GradientText>Check your email</GradientText>
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              We sent a verification link to{" "}
              <span className="font-medium text-foreground">{sentEmail}</span>.
            </p>
            <p className="mt-2 text-xs text-foreground/50">
              Click the link in the email to complete your registration.
              The link expires shortly.
            </p>
          </div>
          <div className="text-sm text-foreground/60">
            Didn&apos;t receive it?{" "}
            <button
              type="button"
              onClick={() => void handleResend()}
              disabled={resending}
              className={cn(
                "text-[var(--azure-500)] hover:underline",
                resending && "opacity-60"
              )}
            >
              {resending ? "Resending…" : "Resend email"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setStep("form")}
            className="inline-flex items-center gap-1 text-sm text-foreground/60 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Use a different email
          </button>
        </div>
      )}
    </GlassCard>
  );
}
