"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Copy,
  Loader2,
  Lock,
  Receipt,
  Send,
  Undo,
} from "lucide-react";
import { toast } from "sonner";

import {
  approveMilestone,
  disputeMilestone,
  markMilestoneDelivered,
} from "@/app/actions/contracts";
import { ContractMessages } from "@/components/contract/contract-messages";
import { ContractReviewPanel } from "@/components/contract/contract-review-panel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AzureButton } from "@/components/ui/azure-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  subscribeContract,
  subscribeMilestones,
  subscribeTransactions,
} from "@/lib/firebase/contracts";
import type {
  ContractTransactionType,
  MilestoneStatus,
  SerializedContract,
  SerializedContractTransaction,
  SerializedMilestone,
} from "@/lib/firebase/schema";
import {
  formatDateShort,
  formatDateTime,
  formatRelativeTime,
} from "@/lib/format-time";
import { cn } from "@/lib/utils";

type Role = "client" | "freelancer";

interface ContractDetailProps {
  contractId: string;
  role: Role;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");
}

function truncateHash(hash: string): string {
  if (!hash) return "";
  if (hash.length <= 20) return hash;
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

export function ContractDetail({ contractId, role }: ContractDetailProps) {
  const { user, loading: userLoading } = useCurrentUser();
  const [contract, setContract] = React.useState<SerializedContract | null>(
    null
  );
  const [milestones, setMilestones] = React.useState<SerializedMilestone[]>([]);
  const [transactions, setTransactions] = React.useState<
    SerializedContractTransaction[]
  >([]);
  const [contractReady, setContractReady] = React.useState(false);
  const [milestonesReady, setMilestonesReady] = React.useState(false);
  const [transactionsReady, setTransactionsReady] = React.useState(false);

  React.useEffect(() => {
    const unsubC = subscribeContract(contractId, (c) => {
      setContract(c);
      setContractReady(true);
    });
    const unsubM = subscribeMilestones(contractId, (ms) => {
      setMilestones(ms);
      setMilestonesReady(true);
    });
    const unsubT = subscribeTransactions(contractId, (ts) => {
      setTransactions(ts);
      setTransactionsReady(true);
    });
    return () => {
      unsubC();
      unsubM();
      unsubT();
    };
  }, [contractId]);

  const loading =
    userLoading || !contractReady || !milestonesReady || !transactionsReady;

  if (loading) {
    return <DetailSkeleton />;
  }

  if (
    !contract ||
    !user ||
    (user.uid !== contract.clientId && user.uid !== contract.freelancerId)
  ) {
    return (
      <GlassCard className="p-10 text-center space-y-4">
        <h2 className="text-lg font-semibold">Contract not found</h2>
        <p className="text-sm text-foreground/60">
          It may have been removed, or you don&apos;t have access to it.
        </p>
        <div>
          <Button asChild type="button" variant="outline">
            <Link href={`/${role}/contracts`}>
              <ArrowLeft className="size-4" />
              Back to contracts
            </Link>
          </Button>
        </div>
      </GlassCard>
    );
  }

  const counterpartyName =
    role === "client" ? contract.freelancerName : contract.clientName;
  const counterpartyAvatar =
    role === "client" ? contract.freelancerAvatar : contract.clientAvatar;
  const counterpartyRoleLabel =
    role === "client" ? "Freelancer" : "Client";

  const completedCount = milestones.filter(
    (m) => m.status === "completed"
  ).length;

  function copyTxHash() {
    if (!contract?.mockTxHash) return;
    void navigator.clipboard
      .writeText(contract.mockTxHash)
      .then(() => toast.success("Tx hash copied."))
      .catch(() => toast.error("Could not copy."));
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${role}/contracts`}
          className="inline-flex items-center gap-1 text-sm text-foreground/60 hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to contracts
        </Link>
      </div>

      <GlassCard variant="elevated" className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 lg:max-w-md">
            <StatusPill
              status={contract.status}
              glow={
                contract.status === "active" || contract.status === "disputed"
              }
            />
            <h2 className="line-clamp-2 text-xl font-semibold tracking-tight">
              {contract.title}
            </h2>
            <p className="text-xs text-foreground/60">
              Created {formatRelativeTime(contract.createdAt)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              {counterpartyAvatar ? (
                <AvatarImage
                  src={counterpartyAvatar}
                  alt={counterpartyName}
                />
              ) : null}
              <AvatarFallback className="bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white text-xs">
                {initials(counterpartyName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">{counterpartyName}</div>
              <div className="text-xs text-foreground/50">
                {counterpartyRoleLabel}
              </div>
            </div>
          </div>

          <div className="text-right space-y-1">
            <div className="text-2xl font-semibold">
              <GradientText>
                ${contract.totalAmount.toLocaleString()}
              </GradientText>
            </div>
            {contract.mockTxHash ? (
              <div className="flex items-center justify-end gap-2">
                <code className="font-mono text-[11px] text-foreground/70">
                  {truncateHash(contract.mockTxHash)}
                </code>
                <button
                  type="button"
                  onClick={copyTxHash}
                  aria-label="Copy tx hash"
                  className="inline-flex size-6 items-center justify-center rounded text-foreground/60 hover:text-foreground hover:bg-foreground/5"
                >
                  <Copy className="size-3" />
                </button>
                <a
                  href={`https://sepolia.etherscan.io/tx/${contract.mockTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[color:var(--azure-600)] hover:text-[color:var(--azure-500)]"
                >
                  Etherscan
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4">
          <ContractReviewPanel
            contractId={contractId}
            contractStatus={contract.status}
            reviewerId={user.uid}
            revieweeId={
              role === "client" ? contract.freelancerId : contract.clientId
            }
            revieweeName={counterpartyName}
          />

          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-semibold">Milestones</h3>
            <p className="text-xs text-foreground/60">
              {completedCount} of {milestones.length} completed
            </p>
          </div>

          {milestones.map((m, idx) => (
            <MilestoneCard
              key={m.id}
              milestone={m}
              orderIndex={idx + 1}
              contractId={contractId}
              contractStatus={contract.status}
              role={role}
            />
          ))}
        </section>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <GlassCard className="p-5 space-y-3">
            <h3 className="inline-flex items-center gap-2 text-base font-semibold">
              <Receipt className="size-4 text-[color:var(--azure-500)]" />
              Transaction history
            </h3>
            {transactions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--glass-border)] p-6 text-center text-xs text-foreground/50">
                <Receipt className="mx-auto mb-2 size-5" />
                No transactions yet
              </div>
            ) : (
              <ul className="space-y-2">
                {transactions.map((t) => (
                  <TransactionRow key={t.id} tx={t} />
                ))}
              </ul>
            )}
          </GlassCard>

          <ContractMessages
            contractId={contractId}
            currentUser={user}
            counterparty={{
              id:
                role === "client"
                  ? contract.freelancerId
                  : contract.clientId,
              name: counterpartyName,
              avatar: counterpartyAvatar,
            }}
          />
        </aside>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-28 w-full" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-28" />
        </div>
      </div>
    </div>
  );
}

interface MilestoneCardProps {
  milestone: SerializedMilestone;
  orderIndex: number;
  contractId: string;
  contractStatus: SerializedContract["status"];
  role: Role;
}

function MilestoneCard({
  milestone,
  orderIndex,
  contractId,
  contractStatus,
  role,
}: MilestoneCardProps) {
  const overdue =
    milestone.status !== "completed" &&
    milestone.status !== "disputed" &&
    milestone.deadline > 0 &&
    milestone.deadline < Date.now();

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--azure-500)]/15 text-xs font-semibold text-[color:var(--azure-700)] dark:text-[color:var(--azure-300)]">
          {orderIndex}
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium leading-snug">
            {milestone.description}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-base font-semibold">
              <GradientText>
                ${milestone.amount.toLocaleString()}
              </GradientText>
            </span>
            <span
              className={cn(
                "text-xs",
                overdue ? "text-destructive" : "text-foreground/50"
              )}
            >
              Due {formatDateShort(milestone.deadline)}
              {overdue ? " (overdue)" : ""}
            </span>
          </div>
        </div>
        <StatusPill status={milestone.status} />
      </div>

      {milestone.deliveryEvidence ? (
        <div className="rounded-lg border border-[var(--glass-border)] bg-slate-500/5 p-3">
          <div className="text-xs font-medium uppercase tracking-wider text-foreground/50">
            Delivery evidence
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/80">
            {milestone.deliveryEvidence}
          </p>
        </div>
      ) : null}

      <MilestoneActions
        milestone={milestone}
        contractId={contractId}
        contractStatus={contractStatus}
        role={role}
      />
    </GlassCard>
  );
}

function MilestoneActions({
  milestone,
  contractId,
  contractStatus,
  role,
}: {
  milestone: SerializedMilestone;
  contractId: string;
  contractStatus: SerializedContract["status"];
  role: Role;
}) {
  if (milestone.status === "completed") {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
        <CheckCircle className="size-4" />
        Payment released on {formatDateShort(milestone.updatedAt)}
      </div>
    );
  }

  if (milestone.status === "disputed") {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        Under admin review. An administrator will resolve this dispute.
      </div>
    );
  }

  if (
    role === "freelancer" &&
    milestone.status === "pending" &&
    contractStatus === "active"
  ) {
    return (
      <DeliverAction contractId={contractId} milestoneId={milestone.id} />
    );
  }

  if (role === "client" && milestone.status === "delivered") {
    return (
      <ClientReviewActions
        contractId={contractId}
        milestoneId={milestone.id}
      />
    );
  }

  return null;
}

function DeliverAction({
  contractId,
  milestoneId,
}: {
  contractId: string;
  milestoneId: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [evidence, setEvidence] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function submit() {
    if (evidence.trim().length === 0) {
      toast.error("Add some delivery evidence.");
      return;
    }
    setSubmitting(true);
    try {
      await markMilestoneDelivered(contractId, milestoneId, evidence.trim());
      toast.success("Milestone delivered.");
      setOpen(false);
      setEvidence("");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not mark delivered.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AzureButton type="button" size="sm" onClick={() => setOpen(true)}>
        Mark as delivered
      </AzureButton>
      <Dialog open={open} onOpenChange={(o) => (!submitting ? setOpen(o) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark milestone as delivered</DialogTitle>
            <DialogDescription>
              Tell the client what was shipped — links, deployed URLs, file
              references.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder="Describe what you delivered. Include links to files, deployed URLs, etc."
            disabled={submitting}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <AzureButton type="button" onClick={submit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit"
              )}
            </AzureButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ClientReviewActions({
  contractId,
  milestoneId,
}: {
  contractId: string;
  milestoneId: string;
}) {
  const router = useRouter();
  const [approving, setApproving] = React.useState(false);
  const [disputeOpen, setDisputeOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [submittingDispute, setSubmittingDispute] = React.useState(false);

  async function approve() {
    setApproving(true);
    try {
      await approveMilestone(contractId, milestoneId);
      toast.success("Payment released to freelancer.");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not release payment.";
      toast.error(msg);
    } finally {
      setApproving(false);
    }
  }

  async function submitDispute() {
    if (reason.trim().length < 10) {
      toast.error("Reason must be at least 10 characters.");
      return;
    }
    setSubmittingDispute(true);
    try {
      await disputeMilestone(contractId, milestoneId, reason.trim());
      toast.success("Dispute submitted. Admin will review.");
      setDisputeOpen(false);
      setReason("");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not submit dispute.";
      toast.error(msg);
    } finally {
      setSubmittingDispute(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <AzureButton
          type="button"
          size="sm"
          onClick={approve}
          disabled={approving}
        >
          {approving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Awaiting blockchain confirmation…
            </>
          ) : (
            <>
              <CheckCircle className="size-4" />
              Approve &amp; release
            </>
          )}
        </AzureButton>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDisputeOpen(true)}
          disabled={approving}
          className="border-amber-500/40 text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400"
        >
          <AlertTriangle className="size-4" />
          Dispute
        </Button>
      </div>

      <Dialog
        open={disputeOpen}
        onOpenChange={(o) => (!submittingDispute ? setDisputeOpen(o) : null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispute milestone</DialogTitle>
            <DialogDescription>
              An admin will review this and decide whether to release or refund.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for dispute (min 10 characters)"
            disabled={submittingDispute}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDisputeOpen(false)}
              disabled={submittingDispute}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={submitDispute}
              disabled={submittingDispute}
            >
              {submittingDispute ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit dispute"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface TransactionRowProps {
  tx: SerializedContractTransaction;
}

const TX_TYPE_VISUAL: Record<
  ContractTransactionType,
  {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }
> = {
  escrow_fund: {
    label: "Escrow funded",
    Icon: Lock,
    iconBg: "bg-[color:var(--azure-500)]/15",
    iconColor: "text-[color:var(--azure-600)] dark:text-[color:var(--azure-300)]",
  },
  milestone_release: {
    label: "Milestone released",
    Icon: Send,
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-700 dark:text-emerald-300",
  },
  refund: {
    label: "Refund",
    Icon: Undo,
    iconBg: "bg-amber-500/15",
    iconColor: "text-amber-700 dark:text-amber-300",
  },
};

function TransactionRow({ tx }: TransactionRowProps) {
  const visual = TX_TYPE_VISUAL[tx.type];
  const { Icon } = visual;
  return (
    <li>
      <a
        href={`https://sepolia.etherscan.io/tx/${tx.mockHash}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-[var(--glass-border)] hover:bg-foreground/5"
        title={formatDateTime(tx.createdAt)}
      >
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-full",
            visual.iconBg,
            visual.iconColor
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium">
              {visual.label}
            </span>
            <span className="font-mono text-xs">
              ${tx.amount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-foreground/50">
            <code className="truncate font-mono">
              {truncateHash(tx.mockHash)}
            </code>
            <span>{formatRelativeTime(tx.createdAt)}</span>
          </div>
        </div>
      </a>
    </li>
  );
}

// Re-export for clarity at call sites.
export type { MilestoneStatus };
