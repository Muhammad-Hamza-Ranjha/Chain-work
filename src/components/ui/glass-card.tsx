import * as React from "react";

import { cn } from "@/lib/utils";

type GlassCardVariant = "default" | "elevated";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GlassCardVariant;
  asChild?: never;
}

const variantClasses: Record<GlassCardVariant, string> = {
  default:
    "bg-[var(--glass-bg)] border-[var(--glass-border)] shadow-[var(--glass-shadow)]",
  elevated:
    "bg-[var(--glass-bg)] border-[var(--glass-border)] ring-1 ring-[color:var(--azure-500)]/30 shadow-[0_16px_40px_rgba(14,165,255,0.18)]",
};

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  function GlassCard({ className, variant = "default", ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          "backdrop-blur-xl rounded-xl border transition-all duration-200",
          variantClasses[variant],
          className
        )}
        {...props}
      />
    );
  }
);
