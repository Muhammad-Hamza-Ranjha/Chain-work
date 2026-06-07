import * as React from "react";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

interface AzureButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizeClasses: Record<NonNullable<AzureButtonProps["size"]>, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-10 px-5 text-sm",
  lg: "h-11 px-6 text-base",
};

export const AzureButton = React.forwardRef<
  HTMLButtonElement,
  AzureButtonProps
>(function AzureButton(
  { className, size = "md", asChild = false, ...props },
  ref
) {
  const Component = (asChild ? Slot.Root : "button") as React.ElementType;
  return (
    <Component
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium",
        "text-white whitespace-nowrap select-none",
        "bg-gradient-to-br from-[var(--azure-500)] to-[var(--azure-700)]",
        "border-t border-white/20 ring-1 ring-[color:var(--azure-400)]/40",
        "shadow-[0_8px_24px_rgba(14,165,255,0.35)]",
        "transition-all duration-150",
        "hover:shadow-[0_12px_32px_rgba(14,165,255,0.5)] hover:brightness-105",
        "active:translate-y-px",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--azure-400)]",
        "disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
});
