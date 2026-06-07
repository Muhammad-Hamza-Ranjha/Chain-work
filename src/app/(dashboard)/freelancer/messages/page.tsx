import { MessageSquare } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";

export default function FreelancerMessagesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Messages</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Messages appear inside active contracts.
        </p>
      </div>
      <GlassCard className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <div className="inline-flex size-14 items-center justify-center rounded-full bg-[color:var(--azure-500)]/10 text-[color:var(--azure-500)]">
          <MessageSquare className="size-6" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">No standalone inbox yet</h2>
          <p className="mt-1 text-sm text-foreground/60">
            Open any contract from{" "}
            <span className="font-medium text-foreground">
              My contracts
            </span>{" "}
            to read and reply to its thread.
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
