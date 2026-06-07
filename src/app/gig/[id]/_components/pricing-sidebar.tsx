"use client";

import Link from "next/link";
import { Clock, Lock, MessageSquare, Shield } from "lucide-react";
import { toast } from "sonner";

import { AzureButton } from "@/components/ui/azure-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";
import { cn } from "@/lib/utils";

type Tier = "basic" | "standard" | "premium";

interface PricingSidebarProps {
  gigId: string;
  basic: number;
  standard: number;
  premium: number;
  deliveryDays: number;
}

const tierIncludes: Record<Tier, string[]> = {
  basic: ["Core deliverable", "1 revision", "Source files"],
  standard: [
    "Everything in Basic",
    "3 revisions",
    "Priority response",
    "Extended scope",
  ],
  premium: [
    "Everything in Standard",
    "Unlimited revisions",
    "Dedicated support",
    "Commercial license",
  ],
};

const tierLabels: Record<Tier, string> = {
  basic: "Basic",
  standard: "Standard",
  premium: "Premium",
};

function TierCard({
  tier,
  gigId,
  price,
  deliveryDays,
  highlight = false,
}: {
  tier: Tier;
  gigId: string;
  price: number;
  deliveryDays: number;
  highlight?: boolean;
}) {
  const href = `/client/contracts/new?gigId=${encodeURIComponent(gigId)}&tier=${tier}`;
  return (
    <GlassCard
      variant={highlight ? "elevated" : "default"}
      className={cn("relative p-5", highlight && "ring-1")}
    >
      {highlight && (
        <Badge className="absolute -top-2 right-4 bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white border-0">
          Most popular
        </Badge>
      )}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium tracking-wide uppercase text-foreground/60">
          {tierLabels[tier]}
        </span>
      </div>
      <div className="mt-2 text-3xl font-semibold">
        <GradientText>${price.toLocaleString()}</GradientText>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-sm text-foreground/70">
        <Clock className="size-3.5" />
        {deliveryDays === 1 ? "1 day delivery" : `${deliveryDays} days delivery`}
      </div>
      <div className="mt-4">
        <div className="text-xs font-medium uppercase tracking-wider text-foreground/50">
          Includes
        </div>
        <ul className="mt-2 space-y-1 text-sm text-foreground/80">
          {tierIncludes[tier].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 inline-block size-1 rounded-full bg-[var(--azure-500)]" />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <AzureButton asChild size="md" className="mt-5 w-full">
        <Link href={href}>Select {tierLabels[tier]}</Link>
      </AzureButton>
    </GlassCard>
  );
}

export function PricingSidebar({
  gigId,
  basic,
  standard,
  premium,
  deliveryDays,
}: PricingSidebarProps) {
  return (
    <div className="space-y-4">
      <TierCard
        tier="basic"
        gigId={gigId}
        price={basic}
        deliveryDays={deliveryDays}
      />
      <TierCard
        tier="standard"
        gigId={gigId}
        price={standard}
        deliveryDays={deliveryDays}
        highlight
      />
      <TierCard
        tier="premium"
        gigId={gigId}
        price={premium}
        deliveryDays={deliveryDays}
      />

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => toast.info("Messaging coming in Day 4.")}
      >
        <MessageSquare className="size-4" />
        Contact freelancer
      </Button>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-2 rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl px-3 py-2 text-foreground/70">
          <Shield className="size-3.5 text-[var(--azure-500)]" />
          Escrow protected
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl px-3 py-2 text-foreground/70">
          <Lock className="size-3.5 text-[var(--azure-500)]" />
          Smart contract
        </div>
      </div>
    </div>
  );
}
