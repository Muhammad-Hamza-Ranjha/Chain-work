"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DocumentSnapshot } from "firebase/firestore";
import {
  ChevronDown,
  Filter,
  Info,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AzureButton } from "@/components/ui/azure-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { GigCard } from "@/components/gig-card";
import { searchGigs } from "@/lib/firebase/gigs";
import type { Gig, SerializedGig } from "@/lib/firebase/schema";
import type { RankedGig } from "@/lib/ai/recommend";
import { CATEGORIES } from "@/lib/schemas/gig-schema";
import { cn } from "@/lib/utils";

type Sort = "newest" | "priceAsc" | "priceDesc" | "ratingDesc";

const SORT_LABELS: Record<Sort, string> = {
  newest: "Newest",
  priceAsc: "Price: low to high",
  priceDesc: "Price: high to low",
  ratingDesc: "Top rated",
};

const COMMON_SKILLS = [
  "React",
  "TypeScript",
  "Next.js",
  "Node.js",
  "Python",
  "Solidity",
  "Smart Contracts",
  "Web3",
  "Tailwind",
  "Figma",
  "UI Design",
  "JavaScript",
  "MongoDB",
  "PostgreSQL",
  "AI/ML",
];

const BUDGET_MIN = 0;
const BUDGET_MAX = 10000;
const BUDGET_STEP = 50;
const PAGE_SIZE = 24;
const ALL_CATEGORIES_VALUE = "__all__";

function priceLabel(n: number): string {
  return `$${n.toLocaleString()}`;
}

interface ParsedFilters {
  query: string;
  category: string;
  skills: string[];
  minBudget: number;
  maxBudget: number;
  sort: Sort;
  aiRanked: boolean;
}

function parseFilters(sp: URLSearchParams): ParsedFilters {
  const sortRaw = sp.get("sort") as Sort | null;
  return {
    query: sp.get("q") ?? "",
    category: sp.get("category") ?? "",
    skills:
      sp
        .get("skills")
        ?.split(",")
        .map((s) => s.trim())
        .filter(Boolean) ?? [],
    minBudget: Number(sp.get("minBudget") ?? BUDGET_MIN),
    maxBudget: Number(sp.get("maxBudget") ?? BUDGET_MAX),
    sort:
      sortRaw && ["newest", "priceAsc", "priceDesc", "ratingDesc"].includes(
        sortRaw
      )
        ? sortRaw
        : "newest",
    // AI ranking is the default experience — only off if URL says ai=0.
    aiRanked: sp.get("ai") !== "0",
  };
}

function hasAnyFilter(f: ParsedFilters): boolean {
  return (
    f.query !== "" ||
    f.category !== "" ||
    f.skills.length > 0 ||
    f.minBudget > BUDGET_MIN ||
    f.maxBudget < BUDGET_MAX ||
    f.sort !== "newest"
  );
}

/**
 * Client-side filter applied on top of AI-ranked results. The AI route
 * already accepts category server-side; everything else (text search,
 * skills, budget) is cheap to check in memory against the 50ish gigs the
 * route returns.
 */
function matchesLocalFilters(
  gig: { title: string; skills: string[]; pricingBasic: number },
  f: ParsedFilters
): boolean {
  if (f.query) {
    const needle = f.query.toLowerCase().trim();
    if (needle && !gig.title.toLowerCase().includes(needle)) return false;
  }
  if (f.skills.length > 0) {
    const have = new Set(gig.skills.map((s) => s.toLowerCase()));
    const any = f.skills.some((s) => have.has(s.toLowerCase()));
    if (!any) return false;
  }
  if (f.minBudget > BUDGET_MIN && gig.pricingBasic < f.minBudget) return false;
  if (f.maxBudget < BUDGET_MAX && gig.pricingBasic > f.maxBudget) return false;
  return true;
}

function CardSkeleton() {
  return (
    <GlassCard className="overflow-hidden p-0">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
    </GlassCard>
  );
}

export default function ClientBrowsePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = useMemo(
    () => parseFilters(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  // Unified row type used by the render. `score` and `explanations` only
  // carry meaning when AI ranking is active; in chronological mode they're
  // zero/empty so the GigCard simply doesn't render the AI badge.
  type Row = {
    gig: Gig | SerializedGig;
    score: number;
    explanations: string[];
  };

  const [searchInput, setSearchInput] = useState(filters.query);
  const [rows, setRows] = useState<Row[]>([]);
  const [cursor, setCursor] = useState<DocumentSnapshot | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState<[number, number]>([
    filters.minBudget,
    filters.maxBudget,
  ]);
  const fetchSeq = useRef(0);

  // Keep search input in sync if URL changes externally (e.g. reset).
  useEffect(() => {
    setSearchInput(filters.query);
  }, [filters.query]);

  // Keep budget draft in sync with URL.
  useEffect(() => {
    setBudgetDraft([filters.minBudget, filters.maxBudget]);
  }, [filters.minBudget, filters.maxBudget]);

  const updateUrl = useCallback(
    (patch: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      router.replace(qs ? `?${qs}` : "?", { scroll: false });
    },
    [router, searchParams]
  );

  // Debounce free-text input → URL.
  useEffect(() => {
    if (searchInput === filters.query) return;
    const t = setTimeout(() => {
      updateUrl({ q: searchInput || null });
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, filters.query, updateUrl]);

  // Fetch (reset) whenever filters change.
  useEffect(() => {
    const seq = ++fetchSeq.current;
    setInitialLoading(true);
    setRows([]);
    setCursor(null);

    if (filters.aiRanked) {
      // AI path: server ranks all published gigs for this user. Local
      // filters (search/skills/budget) apply on top of the ranked list.
      const params = new URLSearchParams();
      if (filters.category) params.set("category", filters.category);
      params.set("limit", String(PAGE_SIZE * 2));

      // Falls back to the chronological searchGigs path when AI returns
      // nothing or the route errors out. `notify=true` surfaces a toast;
      // we suppress it for the "empty result" case so an honestly empty
      // marketplace doesn't look like a system fault.
      const fallbackToUnranked = async (notify: boolean) => {
        if (notify) {
          toast.error(
            "AI ranking temporarily unavailable, showing latest gigs"
          );
        }
        try {
          const result = await searchGigs({
            query: filters.query || undefined,
            category: filters.category || undefined,
            skills:
              filters.skills.length > 0 ? filters.skills : undefined,
            minBudget:
              filters.minBudget > BUDGET_MIN ? filters.minBudget : undefined,
            maxBudget:
              filters.maxBudget < BUDGET_MAX ? filters.maxBudget : undefined,
            sort: filters.sort,
            limit: PAGE_SIZE,
          });
          if (fetchSeq.current !== seq) return;
          setRows(
            result.gigs.map((gig) => ({ gig, score: 0, explanations: [] }))
          );
          setCursor(result.nextCursor);
        } catch {
          if (fetchSeq.current !== seq) return;
          setRows([]);
          setCursor(null);
        } finally {
          if (fetchSeq.current === seq) setInitialLoading(false);
        }
      };

      fetch(`/api/recommendations?${params.toString()}`, {
        credentials: "include",
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`status ${res.status}`);
          const data = (await res.json()) as {
            results: RankedGig[];
            fallback?: boolean;
          };
          if (fetchSeq.current !== seq) return;
          console.log(
            `[browse] AI ranking returned ${data.results.length} results`
          );
          const filtered = data.results.filter((r) =>
            matchesLocalFilters(r.gig, filters)
          );
          if (filtered.length === 0) {
            await fallbackToUnranked(false);
            return;
          }
          setRows(filtered.slice(0, PAGE_SIZE));
          setCursor(null); // AI mode has no cursor; we'll page client-side later
          setInitialLoading(false);
        })
        .catch(async (err) => {
          console.error("[browse] AI ranking fetch failed", err);
          await fallbackToUnranked(true);
        });
      return;
    }

    searchGigs({
      query: filters.query || undefined,
      category: filters.category || undefined,
      skills: filters.skills.length > 0 ? filters.skills : undefined,
      minBudget:
        filters.minBudget > BUDGET_MIN ? filters.minBudget : undefined,
      maxBudget:
        filters.maxBudget < BUDGET_MAX ? filters.maxBudget : undefined,
      sort: filters.sort,
      limit: PAGE_SIZE,
    })
      .then((result) => {
        if (fetchSeq.current !== seq) return;
        setRows(
          result.gigs.map((gig) => ({ gig, score: 0, explanations: [] }))
        );
        setCursor(result.nextCursor);
      })
      .catch(() => {
        if (fetchSeq.current !== seq) return;
        setRows([]);
        setCursor(null);
      })
      .finally(() => {
        if (fetchSeq.current !== seq) return;
        setInitialLoading(false);
      });
  }, [
    filters.query,
    filters.category,
    filters.skills,
    filters.minBudget,
    filters.maxBudget,
    filters.sort,
    filters.aiRanked,
  ]);

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await searchGigs({
        query: filters.query || undefined,
        category: filters.category || undefined,
        skills: filters.skills.length > 0 ? filters.skills : undefined,
        minBudget:
          filters.minBudget > BUDGET_MIN ? filters.minBudget : undefined,
        maxBudget:
          filters.maxBudget < BUDGET_MAX ? filters.maxBudget : undefined,
        sort: filters.sort,
        limit: PAGE_SIZE,
        cursor,
      });
      setRows((prev) => [
        ...prev,
        ...result.gigs.map((gig) => ({
          gig,
          score: 0,
          explanations: [] as string[],
        })),
      ]);
      setCursor(result.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }

  function toggleSkill(skill: string) {
    const next = filters.skills.includes(skill)
      ? filters.skills.filter((s) => s !== skill)
      : [...filters.skills, skill];
    updateUrl({ skills: next.length > 0 ? next.join(",") : null });
  }

  function resetFilters() {
    router.replace("?", { scroll: false });
    setSearchInput("");
  }

  const anyFilter = hasAnyFilter(filters);
  const budgetLabel = `${priceLabel(filters.minBudget)} - ${priceLabel(filters.maxBudget)}`;
  const skillsLabel =
    filters.skills.length > 0
      ? `${filters.skills.length} selected`
      : "Skills";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              Find your perfect freelancer
            </h1>
            <Sparkles className="size-6 text-[var(--azure-500)]" />
          </div>
          <p className="mt-1 text-sm text-foreground/60">
            Browse vetted talent. Filter by skill, budget, and category.
          </p>
        </div>
      </div>

      {/* Sticky filter strip */}
      <div className="sticky top-16 z-20 -mx-1">
        <GlassCard className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="relative min-w-[16rem] flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/50" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search gigs..."
              className="pl-9"
            />
          </div>

          <Select
            value={filters.category || ALL_CATEGORIES_VALUE}
            onValueChange={(v) =>
              updateUrl({
                category: v === ALL_CATEGORIES_VALUE ? null : v,
              })
            }
          >
            <SelectTrigger className="min-w-[12rem]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES_VALUE}>
                All categories
              </SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="size-4" />
                {budgetLabel}
                <ChevronDown className="size-4 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72">
              <div className="space-y-4">
                <div className="text-sm font-medium">Budget range</div>
                <Slider
                  min={BUDGET_MIN}
                  max={BUDGET_MAX}
                  step={BUDGET_STEP}
                  value={budgetDraft}
                  onValueChange={(v) =>
                    setBudgetDraft([v[0]!, v[1]!] as [number, number])
                  }
                  onValueCommit={(v) => {
                    const min = v[0]!;
                    const max = v[1]!;
                    updateUrl({
                      minBudget: min > BUDGET_MIN ? String(min) : null,
                      maxBudget: max < BUDGET_MAX ? String(max) : null,
                    });
                  }}
                />
                <div className="flex items-center justify-between text-sm text-foreground/70">
                  <span>{priceLabel(budgetDraft[0])}</span>
                  <span>{priceLabel(budgetDraft[1])}</span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="size-4" />
                {skillsLabel}
                {filters.skills.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-1 bg-[color:var(--azure-500)]/15 text-[color:var(--azure-600)] dark:text-[color:var(--azure-300)]"
                  >
                    {filters.skills.length}
                  </Badge>
                )}
                <ChevronDown className="size-4 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
              <div className="text-sm font-medium">Skills</div>
              <div className="mt-3 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1">
                {COMMON_SKILLS.map((skill) => {
                  const checked = filters.skills.includes(skill);
                  return (
                    <label
                      key={skill}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-[color:var(--azure-500)]/5"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleSkill(skill)}
                      />
                      {skill}
                    </label>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          <Select
            value={filters.sort}
            onValueChange={(v) => updateUrl({ sort: v })}
          >
            <SelectTrigger className="min-w-[10rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SORT_LABELS) as Sort[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {SORT_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {anyFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-foreground/60 hover:text-foreground"
            >
              <X className="size-3" />
              Reset filters
            </button>
          ) : null}
        </GlassCard>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-foreground/60">
          {initialLoading
            ? "Searching…"
            : rows.length === 1
              ? "Showing 1 gig"
              : `Showing ${rows.length} gigs`}
        </span>
        <div className="flex items-center gap-2">
          <span
            title="Personalized matches based on your profile, skills, and activity. Toggle off to see chronological listings."
            className="inline-flex size-6 cursor-help items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] text-foreground/60 hover:text-foreground"
          >
            <Info className="size-3.5" />
          </span>
          <label
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all",
              filters.aiRanked
                ? "border-[color:var(--azure-500)]/50 bg-[color:var(--azure-500)]/15 ring-1 ring-[color:var(--azure-500)]/30 shadow-[0_0_18px_rgba(14,165,255,0.35)]"
                : "border-[var(--glass-border)] bg-[var(--glass-bg)]"
            )}
          >
            <Wand2
              className={cn(
                "size-3.5",
                filters.aiRanked
                  ? "text-[var(--azure-500)] animate-pulse"
                  : "text-foreground/50"
              )}
            />
            <span className="font-medium">AI-ranked</span>
            <Switch
              checked={filters.aiRanked}
              onCheckedChange={(v) => updateUrl({ ai: v ? null : "0" })}
              className="data-[state=checked]:bg-[var(--azure-500)]"
            />
          </label>
        </div>
      </div>

      {initialLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <GlassCard className="flex flex-col items-center justify-center gap-4 p-12 text-center">
          <div className="inline-flex size-16 items-center justify-center rounded-full bg-[color:var(--azure-500)]/10 text-[var(--azure-500)]">
            <Search className="size-7" />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              No matches yet
            </h2>
            <p className="mt-1 text-sm text-foreground/60">
              Try widening your budget, removing a skill filter, or switching
              category.
            </p>
          </div>
          {anyFilter ? (
            <AzureButton type="button" onClick={resetFilters} size="md">
              Reset filters
            </AzureButton>
          ) : null}
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((row) => (
              <GigCard
                key={row.gig.id}
                gig={row.gig}
                variant="marketplace"
                aiMatch={filters.aiRanked ? row.score : undefined}
                aiExplanation={
                  filters.aiRanked ? row.explanations[0] : undefined
                }
              />
            ))}
          </div>
          {cursor ? (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
