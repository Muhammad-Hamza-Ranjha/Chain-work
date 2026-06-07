import { GlassCard } from "@/components/ui/glass-card";

interface ComingSoonProps {
  title: string;
  description?: string;
}

export function ComingSoon({
  title,
  description = "Coming soon",
}: ComingSoonProps) {
  return (
    <GlassCard className="p-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-foreground/60">{description}</p>
    </GlassCard>
  );
}
