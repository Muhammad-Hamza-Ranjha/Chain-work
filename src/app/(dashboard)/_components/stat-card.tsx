import { GlassCard } from "@/components/ui/glass-card";
import { GradientText } from "@/components/ui/gradient-text";

interface StatCardProps {
  label: string;
  value: string;
}

export function StatCard({ label, value }: StatCardProps) {
  return (
    <GlassCard className="p-5">
      <div className="text-xs uppercase tracking-wider text-foreground/60">
        {label}
      </div>
      <div className="mt-2 text-3xl font-semibold">
        <GradientText>{value}</GradientText>
      </div>
      <div
        aria-hidden
        className="mt-3 h-8 rounded-md bg-[color:var(--azure-500)]/10"
      />
    </GlassCard>
  );
}
