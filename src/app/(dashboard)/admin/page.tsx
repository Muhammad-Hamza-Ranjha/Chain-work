"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertOctagon,
  BadgeCheck,
  FileSearch,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import {
  getAdminDashboardStats,
  type AdminDashboardStats,
} from "@/app/actions/admin-dashboard";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import { Skeleton } from "@/components/ui/skeleton";

function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export default function AdminHomePage() {
  const [stats, setStats] = React.useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAdminDashboardStats()
      .then((s) => {
        if (cancelled) return;
        setStats(s);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        const msg = err instanceof Error ? err.message : "Stats failed.";
        toast.error(msg);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Platform at a glance
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Real-time view of queues, signals, and volume.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PrimaryStat
          icon={<BadgeCheck className="size-5" />}
          label="Pending KYC"
          value={stats?.pendingKyc}
          loading={loading}
          href="/admin/kyc"
        />
        <PrimaryStat
          icon={<AlertOctagon className="size-5" />}
          label="Open fraud alerts"
          value={stats?.openFraudAlerts}
          loading={loading}
          href="/admin/fraud"
        />
        <PrimaryStat
          icon={<FileSearch className="size-5" />}
          label="Active disputes"
          value={stats?.activeDisputes}
          loading={loading}
          href="/admin/disputes"
        />
        <PrimaryStat
          icon={<Users className="size-5" />}
          label="Total users"
          value={stats?.totalUsers}
          loading={loading}
          href="/admin/users"
        />
      </div>

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground/60">
          This week
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SecondaryStat
            icon={<Wallet className="size-4" />}
            label="Total volume processed"
            value={
              stats && stats.totalVolume !== null
                ? formatUsd(stats.totalVolume)
                : "—"
            }
            loading={loading}
          />
          <SecondaryStat
            icon={<Users className="size-4" />}
            label="New users this week"
            value={
              stats && stats.newUsersThisWeek !== null
                ? `+${stats.newUsersThisWeek}`
                : "—"
            }
            loading={loading}
          />
          <SecondaryStat
            icon={<TrendingUp className="size-4" />}
            label="Gigs published this week"
            value={
              stats && stats.gigsPublishedThisWeek !== null
                ? `+${stats.gigsPublishedThisWeek}`
                : "—"
            }
            loading={loading}
          />
          <SecondaryStat
            icon={<FileSearch className="size-4" />}
            label="Contracts created this week"
            value={
              stats && stats.contractsThisWeek !== null
                ? `+${stats.contractsThisWeek}`
                : "—"
            }
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}

function PrimaryStat({
  icon,
  label,
  value,
  loading,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | null | undefined;
  loading: boolean;
  href: string;
}) {
  const display =
    value === null || value === undefined ? "—" : value.toLocaleString();
  return (
    <Link href={href} className="block">
      <GlassCard className="space-y-3 p-5 transition-colors hover:bg-[color:var(--azure-500)]/5">
        <div className="flex items-center justify-between text-foreground/60">
          <span className="text-xs uppercase tracking-wider">{label}</span>
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-[color:var(--azure-500)]/10 text-[var(--azure-500)]">
            {icon}
          </span>
        </div>
        {loading ? (
          <Skeleton className="h-9 w-20" />
        ) : (
          <div className="text-3xl font-semibold tabular-nums">
            <GradientText>{display}</GradientText>
          </div>
        )}
        <div
          aria-hidden
          className="h-1 rounded-md bg-[color:var(--azure-500)]/10"
        />
      </GlassCard>
    </Link>
  );
}

function SecondaryStat({
  icon,
  label,
  value,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  loading: boolean;
}) {
  return (
    <GlassCard className="space-y-2 p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-foreground/60">
        <span className="text-[var(--azure-500)]">{icon}</span>
        {label}
      </div>
      {loading ? (
        <Skeleton className="h-7 w-24" />
      ) : (
        <div className="text-xl font-semibold tabular-nums">{value}</div>
      )}
    </GlassCard>
  );
}
