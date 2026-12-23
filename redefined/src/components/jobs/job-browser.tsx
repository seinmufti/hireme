"use client"

import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { BanknoteIcon, BellPlusIcon, BellRingIcon, BriefcaseIcon, CheckIcon, HeartIcon, PartyPopperIcon, PlusIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from "lucide-react"
import { Sheet } from "@/components/ui/sheet"
import { CompanyLogo } from "@/components/company-logo"
import { FilterDropdown } from "@/components/pool/filter-dropdown"
import { useT } from "@/i18n/provider"
import type { Translate } from "@/i18n/translate"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { JOB_CITIES, jobMatchesQuery, locationValue, takesApplications } from "@/lib/jobs"
import { matchingJobs, matchPercent, type MatchableTalent } from "@/lib/matching"
import { CONTRACT_TYPES, JOB_CATEGORIES, postsJobs, type Role } from "@/lib/options"
import { useStore } from "@/lib/store"
import type { Job } from "@/lib/types"
import { cn } from "@/lib/utils"
import { JobCard } from "./job-card"

type Key = "category" | "location" | "contract"
type Def = {
  key: Key
  label: string
  mode: "any"
  options: { value: string; label: string }[]
  pinned?: { title: string; values: string[] }
  value: (j: Job) => string
}
type State = Partial<Record<Key, string[]>>

const plain = (list: string[]) => list.map((v) => ({ value: v, label: v }))
// The standard list, plus anything jobs use that isn't on it
const withExtras = (base: string[], values: string[]) => [...base, ...[...new Set(values)].filter((v) => !base.includes(v)).sort()]

function buildDefs(jobs: Job[], t: Translate): Def[] {
  const cities = jobs.map((j) => j.location.iraqCity).filter(Boolean)
  return [
    {
      key: "category",
      label: t("jobs.filterCategory"),
      mode: "any",
      options: plain(withExtras(JOB_CATEGORIES, jobs.map((j) => j.category))),
      value: (j) => j.category,
    },
    {
      key: "location",
      label: t("jobs.filterLocation"),
      mode: "any",
      pinned: { title: t("jobs.remoteAbroad"), values: [ON_SITE, "Remote", "International"] },
      options: [
        { value: ON_SITE, label: t("jobs.form.onSite") },
        { value: "Remote", label: t("jobs.remote") },
        { value: "International", label: t("jobs.international") },
        ...plain(withExtras(JOB_CITIES, cities)),
      ],
      value: (j) => locationValue(j.location),
    },
    { key: "contract", label: t("jobs.filterContract"), mode: "any", options: CONTRACT_TYPES.map((v) => ({ value: v, label: t.dynamic(`jobs.values.${v}`, v) })), value: (j) => j.contractType },
  ]
}

// "On site in Iraq" in the location filter: any job in a city (not remote, not abroad)
const ON_SITE = "OnSite"
/** Whether a job counts for one option of a filter */
const hits = (d: Def, j: Job, option: string) => {
  const v = d.value(j)
  return v === option || (d.key === "location" && option === ON_SITE && v !== "Remote" && v !== "International")
}
const passes = (j: Job, defs: Def[], state: State) => defs.every((d) => !state[d.key]?.length || state[d.key]!.some((o) => hits(d, j, o)))


/**
 * Job search: keyword search ("sales" finds every sales job), filters and, for job seekers,
 * the jobs that match their profile. `initialQuery` comes from the address (?q=).
 */
export function JobBrowser({
  jobs,
  role,
  talent,
  initialQuery,
  initialFilters,
  initialCompany,
  aside,
  welcome,
  title,
  renderResults,
  filterExtra,
}: {
  jobs: Job[]
  role: Role
  talent: MatchableTalent | null
  initialQuery: string
  /** Filters already on (?location= and ?contract= from Home's search) */
  initialFilters?: { location?: string[]; contract?: string[] }
  /** Only this company's jobs (a company opened from anywhere opens Jobs like this) */
  initialCompany?: string
  /** Shown beside the results (the job seeker's work preference) */
  aside?: ReactNode
  /** A job seeker who just finished their CV: how many jobs match it, and where to say what work they want */
  welcome?: boolean
  /** The page's heading (default: Jobs) */
  title?: string
  /** Shows the results its own way (Jobs 2: a list with the job beside it) instead of the cards */
  renderResults?: (results: Job[], extras: { countLabel: string; savedFilter: ReactNode; sort: ReactNode; clearFilters: (() => void) | null }) => ReactNode
  /** After the filters, in the same row (Jobs 2: the work they want). Also makes the top compact: one bar with the
   * search, filters, how many jobs and the sort. */
  filterExtra?: ReactNode
}) {
  const compact = filterExtra !== undefined
  // Compact: how tall the pinned bar is (--bar-h), so what's pinned under it starts right below it
  const [barHeight, setBarHeight] = useState(0)
  // A callback ref: measures whenever the bar is there (and again when its height changes)
  const barRef = useCallback(
    (bar: HTMLDivElement | null) => {
      if (!compact || !bar) return
      const observer = new ResizeObserver(() => setBarHeight(bar.offsetHeight))
      observer.observe(bar)
      return () => observer.disconnect()
    },
    [compact]
  )
  const t = useT()
  const isSeeker = role === "SEEKER"
  const SORTS = [
    { value: "match", label: t("jobs.sortBest") },
    { value: "recent", label: t("jobs.sortNewest") },
  ]
  const open = useMemo(() => jobs.filter(takesApplications), [jobs])
  const defs = useMemo(() => buildDefs(open, t), [open, t])
  const [state, setState] = useState<State>(() => ({ ...initialFilters }))
  const [query, setQuery] = useState(initialQuery)
  // One company's jobs only (the employer's id), with Follow for job seekers
  const [companyId, setCompanyId] = useState(initialCompany ?? null)
  const company = useStore((s) => (companyId ? s.users.find((u) => u.id === companyId && u.role === "EMPLOYER") : undefined))
  const following = useStore((s) => !!companyId && s.follows.some((f) => f.userId === s.currentUserId && f.employerId === companyId))
  const toggleFollow = useStore((s) => s.toggleFollow)
  // Only jobs that show a salary
  const [withSalary, setWithSalary] = useState(false)
  // Job seekers: only the jobs they saved
  const [onlySaved, setOnlySaved] = useState(false)
  const [showWelcome, setShowWelcome] = useState(!!welcome)
  // Redefined: the filters in a panel, behind one button
  const [filtersOpen, setFiltersOpen] = useState(false)
  const savedIds = useStore((s) => s.savedJobs.filter((x) => x.userId === s.currentUserId).map((x) => x.id).join(" "))
  const [sort, setSort] = useState(isSeeker ? "match" : "recent")

  const matches = useMemo(() => (talent ? matchingJobs(talent, open) : []), [talent, open])
  const score = useMemo(() => new Map(matches.map((m) => [m.job.id, m.score])), [matches])
  // The signed-in job seeker's applications, by job
  const userId = useStore((s) => s.currentUserId)
  const allApplications = useStore((s) => s.applications)
  const applied = useMemo(
    () => new Map(allApplications.filter((a) => a.seekerId === userId && !a.withdrawnAt).map((a) => [a.jobId, a.status])),
    [allApplications, userId]
  )

  const setSearch = (q: string) => {
    setQuery(q)
    // Keep the address in step, so the search can be shared or reloaded
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
    window.history.replaceState(null, "", q.trim() ? `${base}/jobs?q=${encodeURIComponent(q.trim())}` : `${base}/jobs`)
  }

  const base = useMemo(
    () =>
      open.filter(
        (j) =>
          (!companyId || j.employerId === companyId) &&
          jobMatchesQuery(j, query) &&
          (!withSalary || !!j.salary) &&
          (!onlySaved || savedIds.split(" ").includes(j.id))
      ),
    [open, companyId, query, withSalary, onlySaved, savedIds]
  )
  const results = useMemo(() => {
    const list = base.filter((j) => passes(j, defs, state))
    const recent = (a: Job, b: Job) => b.createdAt.localeCompare(a.createdAt)
    return [...list].sort(sort === "match" ? (a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0) || recent(a, b) : recent)
  }, [base, defs, state, sort, score])

  // For each option: how many jobs would show if it were picked, given the other filters
  const countsFor = (def: Def) => {
    const others = base.filter((j) => passes(j, defs, { ...state, [def.key]: undefined }))
    const counts = new Map<string, number>()
    for (const o of def.options) counts.set(o.value, others.filter((j) => hits(def, j, o.value)).length)
    return counts
  }

  const active = defs.flatMap((d) => (state[d.key] ?? []).map((v) => ({ def: d, value: v })))
  const clearAll = () => {
    setState({})
    setCompanyId(null)
    setSearch("")
    setWithSalary(false)
    setOnlySaved(false)
  }
  const hasFilters = !!companyId || active.length > 0 || query.trim() !== "" || withSalary || onlySaved

  const sortSelect = (
    <Select items={isSeeker ? SORTS : SORTS.slice(1)} value={sort} onValueChange={(v) => v && setSort(v)}>
      <SelectTrigger size="sm" className="w-auto shrink-0 sm:w-36" aria-label={t("common.sort")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(isSeeker ? SORTS : SORTS.slice(1)).map((s) => (
          <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  if (compact) {
    const filterCount = active.length + (onlySaved ? 1 : 0)
    const chips = (
      <>
        {companyId && (
          <>
            <button type="button" onClick={() => setCompanyId(null)} className="flex items-center gap-1.5 rounded-full bg-card py-1 ps-1 pe-2 text-sm shadow-sm ring-1 ring-border/70 hover:bg-muted">
              {company && <CompanyLogo employer={company} size={20} />}
              {company?.company || company?.name || companyId}
              <XIcon className="size-3.5 text-muted-foreground" />
            </button>
            {isSeeker && company && (
              <Button variant={following ? "outline" : "default"} size="sm" className="rounded-full" onClick={() => toggleFollow(company.id)} aria-pressed={following}>
                {following ? <BellRingIcon /> : <BellPlusIcon />} {following ? t("companies.following") : t("companies.follow")}
              </Button>
            )}
          </>
        )}
        {active.map(({ def, value }) => (
          <button
            key={def.key + value}
            type="button"
            onClick={() => setState((s) => ({ ...s, [def.key]: (s[def.key] ?? []).filter((v) => v !== value) }))}
            className="flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm text-primary hover:bg-brand-soft/70"
          >
            {def.options.find((o) => o.value === value)?.label ?? value}
            <XIcon className="size-3.5" />
          </button>
        ))}
        {onlySaved && (
          <button type="button" onClick={() => setOnlySaved(false)} className="flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm text-primary">
            <HeartIcon className="size-3.5 fill-current" /> {t("common.savedForLater")} <XIcon className="size-3.5" />
          </button>
        )}
        {hasFilters && (
          <button type="button" onClick={clearAll} className="px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {t("common.clearAll")}
          </button>
        )}
      </>
    )
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">{title ?? t("jobs.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("jobs.resultCount", { shown: results.length, total: open.length })}
            {query.trim() && <> {t("jobs.resultFor", { q: query.trim() })}</>}
          </p>
        </div>

        {/* One search; the filters under it on wide screens, behind one button on smaller ones */}
        <div className="flex gap-2">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-card px-4 shadow-sm ring-1 ring-border/70 focus-within:ring-primary/40">
            <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("jobs.searchPlaceholder")}
              aria-label={t("jobs.searchLabel")}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button type="button" onClick={() => setSearch("")} aria-label={t("search.clear")} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                <XIcon className="size-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="relative flex h-12 shrink-0 items-center gap-2 rounded-full bg-card px-5 text-sm font-medium shadow-sm ring-1 ring-border/70 hover:bg-muted lg:hidden"
          >
            <SlidersHorizontalIcon className="size-4" /> <span className="hidden sm:inline">{t("jobs.filters")}</span>
            {filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] leading-5 font-semibold text-primary-foreground tabular-nums">{filterCount}</span>}
          </button>
        </div>
        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          {defs.map((def) => (
            <FilterDropdown
              key={def.key}
              def={def}
              countLabel={t("jobs.countLabel")}
              selected={state[def.key] ?? []}
              counts={countsFor(def)}
              onChange={(values) => setState((s) => ({ ...s, [def.key]: values }))}
            />
          ))}
          {isSeeker && (
            <Button variant="outline" size="sm" aria-pressed={onlySaved} onClick={() => setOnlySaved((v) => !v)} className={cn("h-8", onlySaved && "border-primary/50 bg-brand-soft text-primary hover:bg-brand-soft")}>
              <HeartIcon className={cn(onlySaved && "fill-current")} /> {t("common.savedForLater")}
            </Button>
          )}
          <div className="ms-auto">{sortSelect}</div>
        </div>
        {hasFilters && <div className="flex flex-wrap items-center gap-2">{chips}</div>}

        {showWelcome && (
          <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-950 ring-1 ring-emerald-200">
            <PartyPopperIcon className="mt-0.5 size-5 shrink-0" />
            <p className="min-w-0 flex-1 font-medium">{matches.length ? t("jobs.welcome", { count: matches.length }) : t("jobs.welcomeNone")}</p>
            <button type="button" onClick={() => setShowWelcome(false)} aria-label={t("common.close")} className="rounded-md p-1 hover:bg-emerald-100">
              <XIcon className="size-4" />
            </button>
          </div>
        )}

        {renderResults?.(results, { countLabel: "", savedFilter: null, sort: null, clearFilters: hasFilters ? clearAll : null })}

        {/* The filters: the order, Saved (job seekers), then each kind as a list with how many jobs each would show */}
        <Sheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title={t("jobs.filters")}
          footer={
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={clearAll} disabled={!hasFilters} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-40">
                {t("common.clearAll")}
              </button>
              <Button className="h-11 rounded-full px-6" onClick={() => setFiltersOpen(false)}>
                {t("jobs.showJobs", { count: results.length })}
              </Button>
            </div>
          }
        >
          <div className="space-y-8 p-5">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">{t("common.sort")}</h3>
              <div className="flex flex-wrap gap-2">
                {(isSeeker ? SORTS : SORTS.slice(1)).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setSort(o.value)}
                    className={cn("rounded-full px-4 py-2 text-sm ring-1", sort === o.value ? "bg-primary text-primary-foreground ring-primary" : "ring-border hover:bg-muted")}
                  >
                    {o.label}
                  </button>
                ))}
                {isSeeker && (
                  <button
                    type="button"
                    aria-pressed={onlySaved}
                    onClick={() => setOnlySaved((v) => !v)}
                    className={cn("flex items-center gap-1.5 rounded-full px-4 py-2 text-sm ring-1", onlySaved ? "bg-brand-soft text-primary ring-primary/30" : "ring-border hover:bg-muted")}
                  >
                    <HeartIcon className={cn("size-4", onlySaved && "fill-current")} /> {t("common.savedForLater")}
                  </button>
                )}
              </div>
            </section>
            {defs.map((def) => {
              const counts = countsFor(def)
              const picked = state[def.key] ?? []
              return (
                <section key={def.key} className="space-y-2">
                  <h3 className="text-sm font-semibold">{def.label}</h3>
                  <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {def.options
                      .filter((o) => (counts.get(o.value) ?? 0) > 0 || picked.includes(o.value))
                      .map((o) => {
                        const on = picked.includes(o.value)
                        return (
                          <li key={o.value}>
                            <button
                              type="button"
                              aria-pressed={on}
                              onClick={() => setState((s) => ({ ...s, [def.key]: on ? picked.filter((v) => v !== o.value) : [...picked, o.value] }))}
                              className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm", on ? "bg-brand-soft text-primary" : "hover:bg-muted")}
                            >
                              <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                                {on && <CheckIcon className="size-3" />}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{o.label}</span>
                              <span className="text-xs text-muted-foreground tabular-nums">{counts.get(o.value) ?? 0}</span>
                            </button>
                          </li>
                        )
                      })}
                  </ul>
                </section>
              )
            })}
          </div>
        </Sheet>
      </div>
    )
  }

  return (
    <div className={compact ? "space-y-4" : "space-y-6"} style={compact ? ({ "--bar-h": `${barHeight}px` } as CSSProperties) : undefined}>
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-6">
        <div className={cn(compact && "flex flex-wrap items-baseline gap-x-3")}>
          <h1 className="text-2xl font-semibold tracking-tight">{title ?? t("jobs.title")}</h1>
        </div>
        {postsJobs(role) && (
          <div className="flex gap-2">
            <Link href="/jobs/mine" className={buttonVariants({ variant: "outline" })}>
              <BriefcaseIcon /> {t("jobs.myPosts")}
            </Link>
            <Link href="/jobs/new" className={buttonVariants()}>
              <PlusIcon /> {t("jobs.postJob")}
            </Link>
          </div>
        )}
      </div>

      <div ref={barRef} className="z-30 -mx-4 space-y-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:sticky lg:top-14 lg:-mx-8 lg:px-8">
        <div className={cn("flex flex-wrap items-center gap-3", compact && "lg:hidden")}>
          <div className="relative w-full sm:w-96">
            <SearchIcon className="pointer-events-none absolute top-1/2 start-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("jobs.searchPlaceholder")}
              className="h-8 ps-8"
              aria-label={t("jobs.searchLabel")}
            />
          </div>
          <div className="ms-auto hidden items-center gap-2 text-sm sm:flex">
            <span className="text-muted-foreground">{t("common.sort")}</span>
            {sortSelect}
          </div>
        </div>

        {/* Phones: one row that scrolls sideways (like Indeed or LinkedIn), so the jobs start right below */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          {compact && (
            <div className="relative hidden w-56 lg:block">
              <SearchIcon className="pointer-events-none absolute top-1/2 start-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setSearch(e.target.value)} placeholder={t("jobs.searchPlaceholder")} className="h-8 ps-8" aria-label={t("jobs.searchLabel")} />
            </div>
          )}
          <div className="contents sm:hidden">
            {sortSelect}
          </div>
          {/* Not in Jobs 2 */}
          {!compact && (
            <button
              type="button"
              aria-pressed={withSalary}
              onClick={() => setWithSalary((v) => !v)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition",
                withSalary ? "border-primary/40 bg-brand-soft text-foreground" : "hover:bg-muted"
              )}
            >
              <BanknoteIcon className="size-3.5" /> {t("jobs.salaryShown")}
            </button>
          )}
          {isSeeker && !compact && (
            <button
              type="button"
              aria-pressed={onlySaved}
              onClick={() => setOnlySaved((v) => !v)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition",
                onlySaved ? "border-primary/40 bg-brand-soft text-foreground" : "hover:bg-muted"
              )}
            >
              <HeartIcon className={cn("size-3.5", onlySaved && "fill-current text-primary")} /> {t("common.savedForLater")}
            </button>
          )}
          {defs.map((def) => (
            <FilterDropdown
              key={def.key}
              def={def}
              countLabel={t("jobs.countLabel")}
              selected={state[def.key] ?? []}
              counts={countsFor(def)}
              onChange={(values) => setState((s) => ({ ...s, [def.key]: values }))}
            />
          ))}
          {filterExtra}
        </div>

        {hasFilters && (
          <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
            {/* One company's jobs: its name (tap to see every job again), and Follow for its new jobs */}
            {companyId && (
              <>
                <button
                  type="button"
                  onClick={() => setCompanyId(null)}
                  className="flex items-center gap-1.5 rounded-full border bg-card py-0.5 ps-1 pe-1.5 text-xs hover:bg-muted"
                >
                  {company && <CompanyLogo employer={company} size={18} />}
                  <span className="text-muted-foreground">{t("jobs.filterCompany")}:</span> {company?.company || company?.name || companyId}
                  <XIcon className="size-3 text-muted-foreground" />
                </button>
                {isSeeker && company && (
                  <Button variant={following ? "outline" : "default"} size="xs" onClick={() => toggleFollow(company.id)} aria-pressed={following}>
                    {following ? <BellRingIcon /> : <BellPlusIcon />} {following ? t("companies.following") : t("companies.follow")}
                  </Button>
                )}
              </>
            )}
            {active.map(({ def, value }) => (
              <button
                key={def.key + value}
                type="button"
                onClick={() => setState((s) => ({ ...s, [def.key]: (s[def.key] ?? []).filter((v) => v !== value) }))}
                className="flex items-center gap-1 rounded-full border bg-card py-0.5 ps-2.5 pe-1.5 text-xs hover:bg-muted"
              >
                <span className="text-muted-foreground">{def.label}:</span> {def.options.find((o) => o.value === value)?.label ?? value}
                <XIcon className="size-3 text-muted-foreground" />
              </button>
            ))}
            <Button
              variant="link"
              size="xs"
              onClick={clearAll}
            >
              {t("common.clearAll")}
            </Button>
          </div>
        )}
      </div>

      {showWelcome && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
          <PartyPopperIcon className="mt-0.5 size-5 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium">{matches.length ? t("jobs.welcome", { count: matches.length }) : t("jobs.welcomeNone")}</p>
          </div>
          <button type="button" onClick={() => setShowWelcome(false)} aria-label={t("common.close")} className="rounded-md p-1 hover:bg-emerald-100">
            <XIcon className="size-4" />
          </button>
        </div>
      )}

      {/* Jobs: the count is at the top of the list instead (with Saved and the sort) */}
      <p className={cn("text-sm text-muted-foreground", compact && "hidden")}>
        {t("jobs.resultCount", { shown: results.length, total: open.length })}
        {query.trim() && <> {t("jobs.resultFor", { q: query.trim() })}</>}
      </p>

      {renderResults ? renderResults(results, {
        countLabel: t("jobs.resultCount", { shown: results.length, total: open.length }) + (query.trim() ? " " + t("jobs.resultFor", { q: query.trim() }) : ""),
        // Jobs 2: "Saved" goes at the top of the list
        savedFilter: isSeeker ? (
          <button
            type="button"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((v) => !v)}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-full border bg-card px-2.5 text-xs transition",
              onlySaved ? "border-primary/40 bg-brand-soft text-foreground" : "hover:bg-muted"
            )}
          >
            <HeartIcon className={cn("size-3.5", onlySaved && "fill-current text-primary")} /> {t("common.savedForLater")}
          </button>
        ) : null,
        // Jobs 2: the sort goes at the top of the list too (wide screens; phones keep it in the bar)
        sort: <div className="hidden lg:block [&_[data-slot=select-trigger]]:w-32!">{sortSelect}</div>,
        clearFilters: hasFilters ? clearAll : null,
      }) : (
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {results.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card py-16 text-center">
              <p className="font-medium">{t("jobs.noResults")}</p>
              {hasFilters && (
                <Button variant="outline" size="sm" className="mt-4" onClick={clearAll}>
                  {t("common.clearFilters")}
                </Button>
              )}
            </div>
          ) : (
            <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", !aside && "xl:grid-cols-3")}>
              {results.map((j) => (
                <JobCard key={j.id} job={j} percent={isSeeker && talent ? matchPercent(talent, j) : undefined}
                  applied={applied.get(j.id)} canApply={isSeeker || role === "GUEST"} canSave={isSeeker} />
              ))}
            </div>
          )}
        </div>
        {aside && <aside className="w-full lg:w-72 lg:shrink-0">{aside}</aside>}
      </div>
      )}
    </div>
  )
}
