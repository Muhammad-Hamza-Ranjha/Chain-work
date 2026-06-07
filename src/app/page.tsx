import Link from "next/link";
import {
  ArrowRight,
  Bolt,
  Brain,
  Briefcase,
  CheckCircle2,
  Coins,
  FileSearch,
  Layers,
  Link as LinkIcon,
  Mail,
  MessageSquare,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";

import { AzureButton } from "@/components/ui/azure-button";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface Step {
  title: string;
  body: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface Feature {
  title: string;
  body: string;
  icon: React.ComponentType<{ className?: string }>;
}

const steps: Step[] = [
  {
    title: "Match",
    body: "AI matches you to the right brief or talent in seconds.",
    icon: Brain,
  },
  {
    title: "Fund escrow",
    body: "Client locks funds in an on-chain escrow before work begins.",
    icon: Wallet,
  },
  {
    title: "Deliver",
    body: "Milestone-based delivery with proof tied to the contract.",
    icon: Sparkles,
  },
  {
    title: "Get paid",
    body: "Smart contract releases funds instantly on approval.",
    icon: CheckCircle2,
  },
];

const features: Feature[] = [
  {
    title: "Smart Contract Escrow",
    body: "Funds are locked on-chain the moment a contract is signed. No third party holds the money.",
    icon: ShieldCheck,
  },
  {
    title: "AI Recommendations",
    body: "TF-IDF similarity blends with skill overlap and ratings to surface the right matches.",
    icon: Brain,
  },
  {
    title: "Fraud Detection",
    body: "Eight weighted signals score every account in real time and flag suspicious patterns.",
    icon: Shield,
  },
  {
    title: "Real-time Messaging",
    body: "Conversation lives inside each contract — context never gets lost across tabs.",
    icon: MessageSquare,
  },
  {
    title: "Milestone Payments",
    body: "Break large jobs into stages. Each stage pays out the second it's approved.",
    icon: Layers,
  },
  {
    title: "Dispute Resolution",
    body: "Human admins review contested milestones with full context and a 5-day SLA.",
    icon: FileSearch,
  },
];

const freelancerBullets = [
  "Set your prices, keep 100%",
  "Get paid the moment work is approved",
  "Build a verified, KYC-backed profile",
  "AI surfaces you to the right clients",
];

const clientBullets = [
  "Funds released only on approval",
  "AI matches you with the right talent",
  "Disputes handled by humans",
  "Zero hidden fees, ever",
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <GlassCard className="flex items-center justify-between px-5 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white shadow-[0_4px_16px_rgba(14,165,255,0.35)]">
                <LinkIcon className="size-4" />
              </span>
              <span className="font-semibold tracking-tight">ChainWork</span>
            </Link>
            <nav className="hidden items-center gap-6 text-sm text-foreground/70 md:flex">
              <Link
                href="#how-it-works"
                className="transition-colors hover:text-foreground"
              >
                How it works
              </Link>
              <Link
                href="#features"
                className="transition-colors hover:text-foreground"
              >
                Explore
              </Link>
              <Link
                href="#for-freelancers"
                className="transition-colors hover:text-foreground"
              >
                For freelancers
              </Link>
            </nav>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link
                href="/login"
                className="px-2 text-sm text-foreground/70 transition-colors hover:text-foreground"
              >
                Sign in
              </Link>
              <AzureButton asChild size="sm">
                <Link href="/register">Get started</Link>
              </AzureButton>
            </div>
          </GlassCard>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto flex w-full max-w-5xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div
            className="absolute -top-24 left-1/4 size-72 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle at center, var(--blob-a), transparent 70%)",
            }}
          />
          <div
            className="absolute right-1/4 top-32 size-80 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle at center, var(--blob-b), transparent 70%)",
            }}
          />
        </div>

        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[color:var(--azure-500)]/30 bg-[color:var(--azure-500)]/10 px-3 py-1 text-xs font-medium text-[color:var(--azure-700)] dark:text-[color:var(--azure-300)]">
          <span className="relative inline-flex">
            <span className="size-2 rounded-full bg-[var(--cyan-accent)]" />
            <span className="absolute inset-0 size-2 animate-ping rounded-full bg-[var(--cyan-accent)] opacity-60" />
          </span>
          Powered by Ethereum and AI
        </div>

        <h1 className="text-5xl font-medium leading-[1.04] tracking-tight md:text-6xl lg:text-7xl">
          Freelancing,
          <br />
          <GradientText>secured by code.</GradientText>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base text-foreground/70 sm:text-lg">
          Smart contracts handle the money. AI handles the matching. You
          handle the work.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <AzureButton asChild size="lg">
            <Link href="/register?role=freelancer">
              Find work
              <ArrowRight className="size-4" />
            </Link>
          </AzureButton>
          <Link
            href="/register?role=client"
            className="rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg)] px-5 py-2.5 text-sm font-medium text-foreground/80 backdrop-blur-xl transition-all hover:text-foreground hover:shadow-[0_4px_16px_rgba(14,165,255,0.15)]"
          >
            Hire talent
          </Link>
        </div>

        <div className="mt-10 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-foreground/60">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="size-3.5 text-[var(--cyan-accent)]" />
            Escrow secured
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bolt className="size-3.5 text-[var(--cyan-accent)]" />
            Instant payments
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Coins className="size-3.5 text-[var(--cyan-accent)]" />
            Zero platform fees
          </span>
        </div>
      </section>

      {/* Stat cards */}
      <section className="mx-auto w-full max-w-3xl px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <GlassCard className="-rotate-1 p-6">
            <div className="text-xs uppercase tracking-wider text-foreground/60">
              Platform fees
            </div>
            <div className="mt-2 text-4xl font-semibold">
              <GradientText>$0</GradientText>
            </div>
            <div className="mt-2 text-sm text-foreground/70">
              Funds go directly to freelancers.
            </div>
          </GlassCard>
          <GlassCard variant="elevated" className="p-6">
            <div className="text-xs uppercase tracking-wider text-foreground/60">
              Payment release
            </div>
            <div className="mt-2 text-4xl font-semibold">
              <GradientText>&lt;30s</GradientText>
            </div>
            <div className="mt-2 text-sm text-foreground/70">
              Milestone approval to on-chain settlement.
            </div>
          </GlassCard>
          <GlassCard className="rotate-1 p-6">
            <div className="text-xs uppercase tracking-wider text-foreground/60">
              AI match accuracy
            </div>
            <div className="mt-2 text-4xl font-semibold">
              <GradientText>94%</GradientText>
            </div>
            <div className="mt-2 text-sm text-foreground/70">
              Briefs paired with the right talent on first try.
            </div>
          </GlassCard>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 py-20"
      >
        <div className="mb-10 flex items-end justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-foreground/60">
              How it works
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Four steps from brief to payout.
            </h2>
          </div>
          <Zap className="hidden size-6 text-[var(--azure-500)] sm:block" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <GlassCard key={step.title} className="p-5">
                <div className="flex items-center justify-between">
                  <div className="inline-flex size-10 items-center justify-center rounded-lg bg-[color:var(--azure-500)]/10 text-[var(--azure-500)]">
                    <Icon className="size-5" />
                  </div>
                  <span className="font-mono text-xs text-foreground/50">
                    0{idx + 1}
                  </span>
                </div>
                <div className="mt-4 font-semibold">{step.title}</div>
                <p className="mt-1 text-sm text-foreground/70">{step.body}</p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Features grid */}
      <section
        id="features"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 py-16"
      >
        <div className="mb-10 text-center">
          <div className="text-xs uppercase tracking-wider text-foreground/60">
            What's inside
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Everything you need, none of the cruft.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <GlassCard key={f.title} className="space-y-3 p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-[color:var(--azure-500)]/10 text-[var(--azure-500)]">
                  <Icon className="size-5" />
                </span>
                <div>
                  <div className="text-base font-semibold">{f.title}</div>
                  <p className="mt-1 text-sm text-foreground/70">{f.body}</p>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* For freelancers vs For clients */}
      <section
        id="for-freelancers"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 py-16"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GlassCard className="space-y-5 p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--azure-500)]/30 bg-[color:var(--azure-500)]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--azure-700)] dark:text-[color:var(--azure-300)]">
              <Briefcase className="size-3.5" />
              For freelancers
            </div>
            <h3 className="text-2xl font-semibold tracking-tight">
              Get hired, get paid, get on with it.
            </h3>
            <ul className="space-y-2 text-sm text-foreground/80">
              {freelancerBullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--cyan-accent)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <AzureButton asChild>
              <Link href="/register?role=freelancer">
                Start earning
                <ArrowRight className="size-4" />
              </Link>
            </AzureButton>
          </GlassCard>

          <GlassCard className="space-y-5 p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--cyan-accent)]/40 bg-[var(--cyan-accent)]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--cyan-accent)]">
              <Search className="size-3.5" />
              For clients
            </div>
            <h3 className="text-2xl font-semibold tracking-tight">
              Ship work, not paperwork.
            </h3>
            <ul className="space-y-2 text-sm text-foreground/80">
              {clientBullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--cyan-accent)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <AzureButton asChild>
              <Link href="/register?role=client">
                Find talent
                <ArrowRight className="size-4" />
              </Link>
            </AzureButton>
          </GlassCard>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-3xl px-6 py-16 text-center">
        <GlassCard variant="elevated" className="space-y-5 p-10">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Ready to ship work, <GradientText>secured by code?</GradientText>
          </h2>
          <p className="mx-auto max-w-md text-sm text-foreground/70">
            Join the freelancing platform that puts you in control of when,
            how, and how much you get paid.
          </p>
          <AzureButton asChild size="lg">
            <Link href="/register">
              Get started free
              <ArrowRight className="size-4" />
            </Link>
          </AzureButton>
        </GlassCard>
      </section>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-7xl px-6 pb-10">
        <GlassCard className="space-y-8 px-6 py-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="space-y-3">
              <Link href="/" className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white">
                  <LinkIcon className="size-4" />
                </span>
                <span className="font-semibold tracking-tight">ChainWork</span>
              </Link>
              <p className="text-xs text-foreground/60">
                Freelancing, secured by code. Built on Ethereum, Firebase,
                and a stubborn belief that platform fees don't have to be a
                tax.
              </p>
            </div>
            <div className="space-y-3 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
                Product
              </div>
              <ul className="space-y-1.5 text-foreground/70">
                <li>
                  <Link
                    href="#how-it-works"
                    className="hover:text-foreground"
                  >
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="#features" className="hover:text-foreground">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-foreground">
                    Sign up
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-foreground">
                    Sign in
                  </Link>
                </li>
              </ul>
            </div>
            <div className="space-y-3 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
                Company
              </div>
              <ul className="space-y-1.5 text-foreground/70">
                <li>About</li>
                <li>Privacy</li>
                <li>Terms</li>
                <li>
                  <a
                    href="mailto:support@chainwork.test"
                    className="hover:text-foreground"
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--glass-border)] pt-4 sm:flex-row sm:items-center">
            <div className="text-xs text-foreground/60">
              © {new Date().getFullYear()} ChainWork. All rights reserved.
            </div>
            <div className="flex items-center gap-3 text-xs text-foreground/60">
              <a
                href="mailto:support@chainwork.test"
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                <Mail className="size-3.5" />
                support@chainwork.test
              </a>
            </div>
          </div>
        </GlassCard>
      </footer>
    </div>
  );
}
