"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { AzureButton } from "@/components/ui/azure-button";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  listFreelancerContracts,
  listMilestones,
} from "@/lib/firebase/contracts";

interface FreelancerStats {
  totalEarnings: number;
  activeContracts: number;
  pendingProposals: number;
  profileViews: number;
}

// TODO: optimize via collectionGroup query when scale demands. For now,
// N+1 reads acceptable for MVP at expected scale.
async function computeFreelancerStats(uid: string): Promise<FreelancerStats> {
  const contracts = await listFreelancerContracts(uid);
  const milestonesPerContract = await Promise.all(
    contracts.map((c) => listMilestones(c.id))
  );
  const activeContracts = contracts.filter((c) =>
    ["active", "delivered"].includes(c.status)
  ).length;
  const totalEarnings = milestonesPerContract
    .flat()
    .filter((m) => m.status === "completed")
    .reduce((acc, m) => acc + m.amount, 0);
  return {
    totalEarnings,
    activeContracts,
    pendingProposals: 0,
    profileViews: 0,
  };
}

export default function FreelancerHomePage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [stats, setStats] = React.useState<FreelancerStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    computeFreelancerStats(user.uid)
      .then((s) => {
        if (!cancelled) {
          setStats(s);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, userLoading]);

  const name = user?.name ?? "there";

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome back, {name}
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Here&apos;s your week at a glance.
          </p>
        </div>
        <AzureButton asChild size="md">
          <Link href="/freelancer/gigs/new">
            <Plus className="size-4" />
            Create new gig
          </Link>
        </AzureButton>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total earnings"
          value={
            stats ? `$${stats.totalEarnings.toLocaleString()}` : undefined
          }
          loading={loading || userLoading}
        />
        <StatTile
          label="Active contracts"
          value={stats?.activeContracts}
          loading={loading || userLoading}
        />
        <StatTile
          label="Pending proposals"
          value={stats?.pendingProposals}
          loading={loading || userLoading}
        />
        <StatTile
          label="Profile views"
          value={stats?.profileViews}
          loading={loading || userLoading}
        />
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  loading,
}: {
  label: string;
  value: string | number | undefined;
  loading: boolean;
}) {
  return (
    <GlassCard className="p-5">
      <div className="text-xs uppercase tracking-wider text-foreground/60">
        {label}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-9 w-24" />
      ) : (
        <div className="mt-2 text-3xl font-semibold">
          <GradientText>
            {typeof value === "number"
              ? value.toLocaleString()
              : (value ?? "—")}
          </GradientText>
        </div>
      )}
      <div
        aria-hidden
        className="mt-3 h-8 rounded-md bg-[color:var(--azure-500)]/10"
      />
    </GlassCard>
  );
}
