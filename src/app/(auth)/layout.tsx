import Link from "next/link";
import { Link as LinkIcon } from "lucide-react";

import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-1 items-center justify-center px-6 py-12">
      <Link
        href="/"
        className="absolute left-6 top-6 flex items-center gap-2 text-sm font-medium"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white shadow-[0_4px_16px_rgba(14,165,255,0.35)]">
          <LinkIcon className="size-4" />
        </span>
        <span>ChainWork</span>
      </Link>
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      {children}
    </div>
  );
}
