"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  ChevronDown,
  FileText,
  Gavel,
  LayoutDashboard,
  Link as LinkIcon,
  LogOut,
  MessageSquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Star,
  User as UserIcon,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";
import {
  deleteSessionCookie,
  signOut,
} from "@/lib/firebase/auth-helpers";
import type { SerializedUser } from "@/lib/firebase/schema";

interface NavLink {
  href: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const freelancerNav: NavLink[] = [
  { href: "/freelancer", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/freelancer/gigs", label: "My gigs", Icon: Briefcase },
  { href: "/freelancer/proposals", label: "Proposals", Icon: FileText },
  { href: "/freelancer/contracts", label: "Contracts", Icon: ScrollText },
  { href: "/freelancer/messages", label: "Messages", Icon: MessageSquare },
  { href: "/freelancer/earnings", label: "Earnings", Icon: Wallet },
  { href: "/freelancer/profile", label: "Profile", Icon: UserIcon },
];

const clientNav: NavLink[] = [
  { href: "/client", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/client/browse", label: "Browse talent", Icon: Search },
  { href: "/client/contracts", label: "Contracts", Icon: ScrollText },
  { href: "/client/messages", label: "Messages", Icon: MessageSquare },
  { href: "/client/reviews", label: "Reviews", Icon: Star },
  { href: "/client/profile", label: "Profile", Icon: UserIcon },
];

const adminNav: NavLink[] = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/kyc", label: "KYC review", Icon: ShieldCheck },
  { href: "/admin/fraud", label: "Fraud alerts", Icon: AlertTriangle },
  { href: "/admin/disputes", label: "Disputes", Icon: Gavel },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/reports", label: "Reports", Icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

// Banned users get redirected to /banned by (dashboard)/layout.tsx so the
// sidebar should never actually render for them — but UserRole is now an
// exhaustive union and TypeScript requires this Record to cover every
// case. A one-link "Account" nav is fine: even if the layout's redirect
// somehow loops, the user can still sign out.
const bannedNav: NavLink[] = [
  { href: "/banned", label: "Account", Icon: AlertOctagon },
];

const navByRole: Record<SerializedUser["role"], NavLink[]> = {
  freelancer: freelancerNav,
  client: clientNav,
  admin: adminNav,
  banned: bannedNav,
};

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");
}

export function pageTitleFromPath(pathname: string): string {
  const seg = pathname.split("/").filter(Boolean).pop() ?? "";
  if (!seg) return "Dashboard";
  return seg
    .replace(/-/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function DashboardSidebar({ user }: { user: SerializedUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const links = navByRole[user.role];

  async function handleSignOut() {
    try {
      await signOut();
      await deleteSessionCookie();
      toast.success("Signed out.");
      router.push("/");
    } catch {
      toast.error("Could not sign out.");
    }
  }

  return (
    <aside className="hidden md:flex md:flex-col w-60 shrink-0 sticky top-0 h-screen border-r border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl">
      <div className="px-5 py-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white shadow-[0_4px_16px_rgba(14,165,255,0.35)]">
            <LinkIcon className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">ChainWork</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {links.map(({ href, label, Icon }) => {
          const isActive =
            pathname === href ||
            (href !== `/${user.role}` && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all border-l-2 border-transparent",
                isActive
                  ? "bg-[color:var(--azure-500)]/10 border-l-[var(--azure-500)] text-foreground font-medium"
                  : "text-foreground/70 hover:text-foreground hover:bg-[color:var(--azure-500)]/5"
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--glass-border)] p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[color:var(--azure-500)]/5 transition-colors"
            >
              <Avatar className="size-9">
                <AvatarFallback className="bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white text-xs">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{user.name}</div>
                <div className="truncate text-xs text-foreground/60 capitalize">
                  {user.role}
                </div>
              </div>
              <ChevronDown className="size-4 text-foreground/50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-56">
            <DropdownMenuLabel className="truncate">
              {user.email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/${user.role}/profile`}>
                <UserIcon className="size-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleSignOut} variant="destructive">
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}

export function DashboardTopbar({ user }: { user: SerializedUser }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl">
      <div className="flex h-full items-center justify-between px-6">
        <div>
          <div
            className={cn(
              "text-xs uppercase tracking-wider",
              user.role === "banned"
                ? "text-red-500"
                : "text-foreground/50"
            )}
          >
            {user.role === "admin"
              ? "Admin"
              : user.role === "client"
                ? "Client"
                : user.role === "banned"
                  ? "Restricted account"
                  : "Freelancer"}
          </div>
          <div className="text-base font-semibold">
            {pageTitleFromPath(pathname)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            title="Demo escrow simulates blockchain confirmation. No real wallet required."
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300"
          >
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
            Demo mode
          </span>
          <ThemeToggle />
          <button
            type="button"
            aria-label="Notifications"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg backdrop-blur-xl bg-[var(--glass-bg)] border border-[var(--glass-border)] text-foreground/80 hover:text-foreground transition-all"
          >
            <Bell className="size-4" />
          </button>
          <Avatar className="size-9">
            <AvatarFallback className="bg-gradient-to-br from-[var(--azure-500)] to-[var(--cyan-accent)] text-white text-xs">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
