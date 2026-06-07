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
  listClientContracts,
  listMilestones,
} from "@/lib/firebase/contracts";

interface ClientStats {
  activeContracts: number;
  totalSpent: number;
  hiredFreelancers: number;
  openProposals: number;
}

// TODO: optimize via collectionGroup query when scale demands. For now,
// N+1 reads acceptable for MVP at expected scale.
async function computeClientStats(uid: string): Promise<ClientStats> {
  const contracts = await listClientContracts(uid);
  const milestonesPerContract = await Promise.all(
    contracts.map((c) => listMilestones(c.id))
  );
  const activeContracts = contracts.filter((c) =>
    ["active", "delivered"].includes(c.status)
  ).length;
  const totalSpent = milestonesPerContract
    .flat()
    .filter((m) => m.status === "completed")
    .reduce((acc, m) => acc + m.amount, 0);
  const hiredFreelancers = new Set(contracts.map((c) => c.freelancerId)).size;
  const openProposals = 0;
  return { activeContracts, totalSpent, hiredFreelancers, openProposals };
}

export default function ClientHomePage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [stats, setStats] = React.useState<ClientStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    computeClientStats(user.uid)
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
          <Link href="/client/browse">
            <Plus className="size-4" />
            Hire talent
          </Link>
        </AzureButton>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Active contracts"
          value={stats?.activeContracts}
          loading={loading || userLoading}
        />
        <StatTile
          label="Total spent"
          value={
            stats ? `$${stats.totalSpent.toLocaleString()}` : undefined
          }
          loading={loading || userLoading}
        />
        <StatTile
          label="Hired freelancers"
          value={stats?.hiredFreelancers}
          loading={loading || userLoading}
        />
        <StatTile
          label="Open proposals"
          value={stats?.openProposals}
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
