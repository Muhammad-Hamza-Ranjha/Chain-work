"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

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
  deleteSessionCookie,
  postSessionCookie,
  signIn,
  signOut,
} from "@/lib/firebase/auth-helpers";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitting(true);
    try {
      const user = await signIn(values);
      // Admins use the dedicated /admin/login portal — bounce them
      // before a session cookie is created to keep the two flows
      // cleanly separated.
      if (user.role === "admin") {
        await signOut();
        await deleteSessionCookie();
        toast.error(
          "Admin accounts must use the admin portal. Go to /admin/login."
        );
        return;
      }
      await postSessionCookie();
      toast.success(`Welcome back, ${user.name}.`);
      router.push(`/${user.role}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Sign-in failed. Try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <GlassCard variant="elevated" className="w-full max-w-md p-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          <GradientText>Welcome back</GradientText>
        </h1>
        <p className="mt-1 text-sm text-foreground/70">Sign in to ChainWork</p>
      </div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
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
                <div className="flex items-center justify-between">
                  <FormLabel>Password</FormLabel>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-foreground/60 hover:text-foreground"
                  >
                    Forgot password?
                  </Link>
                </div>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <AzureButton
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </AzureButton>
        </form>
      </Form>
      <p className="mt-6 text-center text-sm text-foreground/70">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-[var(--azure-600)] hover:text-[var(--azure-500)]"
        >
          Sign up
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-foreground/50">
        Admin?{" "}
        <Link
          href="/admin/login"
          className="font-medium text-foreground/70 hover:text-foreground"
        >
          Sign in here →
        </Link>
      </p>
    </GlassCard>
  );
}
