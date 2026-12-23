"use client"

import { PageHeader, PAGE_TOOLBAR } from "@/components/page-header"
import { useStore } from "@/lib/store"
import { matchPercent } from "@/lib/matching"
import { cn } from "@/lib/utils"
import { useMemo, useState } from "react"
import { BookmarkIcon, EyeIcon, SearchIcon, SparklesIcon, UsersIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { postsJobs, type Role } from "@/lib/options"
import { useT } from "@/i18n/provider"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { applyFilters, buildFilters, labelFor, optionCounts, type FilterState, type PoolTalent } from "@/lib/filters"
import { FilterDropdown } from "./filter-dropdown"
import { MessageDialog, type Sender } from "./message-dialog"
import { TalentCard } from "./talent-card"
import { TalentProfileDialog } from "./talent-profile-dialog"

const SORTS = [
  { value: "recent", key: "pool.sortRecent" },
  { value: "exp-desc", key: "pool.sortMostExp" },
  { value: "exp-asc", key: "pool.sortLeastExp" },
] as const

export function PoolBrowser({
  talents,
  viewer,
}: {
  talents: PoolTalent[]
  viewer: Sender & { role: Role }
}) {
  const t = useT()
  const sorts = SORTS.map((s) => ({ value: s.value, label: t(s.key) }))
  const canMessage = postsJobs(viewer.role)
  const defs = useMemo(() => buildFilters(talents), [talents])
  const [state, setState] = useState<FilterState>({})
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState("recent")
  const [profileId, setProfileId] = useState<string | null>(null)
  const [messageId, setMessageId] = useState<string | null>(null)
  // Only the job seekers this employer or recruiter saved
  const [onlySaved, setOnlySaved] = useState(false)
  const savedIds = useStore((s) => s.savedTalents.filter((x) => x.userId === s.currentUserId).map((x) => x.id).join(" "))

  const results = useMemo(() => {
    const list = applyFilters(talents, defs, state, query).filter((x) => !onlySaved || savedIds.split(" ").includes(x.id))
    const by: Record<string, (a: PoolTalent, b: PoolTalent) => number> = {
      recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      "exp-desc": (a, b) => b.totalMonths - a.totalMonths,
      "exp-asc": (a, b) => a.totalMonths - b.totalMonths,
    }
    return [...list].sort(by[sort])
  }, [talents, defs, state, query, sort, onlySaved, savedIds])

  const active = defs.flatMap((d) =>
    (state[d.key] ?? []).map((v) => ({ def: d, value: v, label: labelFor(d, v) }))
  )
  const clearAll = () => {
    setState({})
    setQuery("")
    setOnlySaved(false)
  }
  const hasFilters = active.length > 0 || query.trim() !== "" || onlySaved
  // Recommended: the three best matches for the employer's open jobs (by their best match to any of them)
  const me = useStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const allJobs = useStore((s) => s.jobs)
  const recommended = useMemo(() => {
    const open = allJobs.filter((j) => j.employerId === me?.id && j.open)
    if (!postsJobs(me?.role) || !open.length) return []
    return talents
      .map((talent) => ({ talent, best: Math.max(...open.map((j) => matchPercent(talent, j))) }))
      .filter((x) => x.best > 0)
      .sort((a, b) => b.best - a.best)
      .slice(0, 3)
      .map((x) => x.talent)
  }, [allJobs, me, talents])
  const byId = (id: string | null) => talents.find((t) => t.id === id) ?? null

  // In the search row on wide screens, first in the chip row on phones
  const sortSelect = (
    <Select items={sorts} value={sort} onValueChange={(v) => v && setSort(v)}>
      <SelectTrigger size="sm" className="w-auto shrink-0 sm:w-48" aria-label={t("common.sort")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {sorts.map((s) => (
          <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        toolbar
        title={t("pool.title")}
        subtitle={talents.length === 1 ? t("pool.sharedOne") : t("pool.shared", { count: talents.length })}
        actions={
          !canMessage && (
            <div className="flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2 text-sm">
              <EyeIcon className="size-4" /> {t("pool.readOnly", { role: t(`roles.${viewer.role}`) })}
            </div>
          )
        }
      />

      <div className={cn("z-30 space-y-3 lg:sticky lg:top-14", PAGE_TOOLBAR)}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <SearchIcon className="pointer-events-none absolute top-1/2 start-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("pool.searchPlaceholder")}
              className="h-8 ps-8"
            />
          </div>
          <div className="hidden items-center gap-2 text-sm sm:flex">
            <span className="text-muted-foreground">{t("common.sort")}</span>
            {sortSelect}
          </div>
        </div>

        {/* Phones: one row that scrolls sideways, so the job seekers start right below */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          <div className="contents sm:hidden">{sortSelect}</div>
          <button
            type="button"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((v) => !v)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition",
              onlySaved ? "border-primary/40 bg-brand-soft text-foreground" : "bg-white hover:bg-muted"
            )}
          >
            <BookmarkIcon className={cn("size-3.5", onlySaved && "fill-current text-primary")} /> {t("common.savedForLater")}
          </button>
          {defs.map((def) => (
            <FilterDropdown
              key={def.key}
              def={def}
              selected={state[def.key] ?? []}
              counts={optionCounts(talents, defs, def, state, query)}
              onChange={(values) => setState((s) => ({ ...s, [def.key]: values }))}
            />
          ))}
        </div>

        {hasFilters && (
          <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
            {active.map(({ def, value, label }) => (
              <button
                key={def.key + value}
                type="button"
                onClick={() => setState((s) => ({ ...s, [def.key]: (s[def.key] ?? []).filter((v) => v !== value) }))}
                className="flex items-center gap-1 rounded-full border bg-card py-0.5 pe-1.5 ps-2.5 text-xs hover:bg-muted"
              >
                <span className="text-muted-foreground">{t.dynamic(`pool.filters.${def.key}`, def.label)}:</span> {label}
                <XIcon className="size-3 text-muted-foreground" />
              </button>
            ))}
            <Button variant="link" size="xs" onClick={clearAll}>
              {t("common.clearAll")}
            </Button>
          </div>
        )}
      </div>

      {/* Hidden while searching or filtering, so the list below is what they asked for */}
      {recommended.length > 0 && !hasFilters && (
        <section className="space-y-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <SparklesIcon className="size-4 text-primary" /> {t("pool.recommendedTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("pool.recommendedHint")}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recommended.map((x) => (
              <TalentCard key={x.id} talent={x} canMessage={canMessage} onOpen={() => setProfileId(x.id)} onMessage={() => setMessageId(x.id)} />
            ))}
          </div>
        </section>
      )}

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <UsersIcon className="size-4" />
        <span>
          {t("pool.matchCount", { count: results.length, total: talents.length })}
        </span>
      </div>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card py-16 text-center">
          <p className="font-medium">{t("pool.noMatch")}</p>
          {hasFilters && (
            <Button variant="outline" size="sm" className="mt-4" onClick={clearAll}>
              {t("common.clearFilters")}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {results.map((t) => (
            <TalentCard
              key={t.id}
              talent={t}
              canMessage={canMessage}
              onOpen={() => setProfileId(t.id)}
              onMessage={() => setMessageId(t.id)}
            />
          ))}
        </div>
      )}

      <TalentProfileDialog
        talent={byId(profileId)}
        open={profileId !== null}
        onOpenChange={(o) => !o && setProfileId(null)}
        canMessage={canMessage}
        onMessage={() => {
          setMessageId(profileId)
          setProfileId(null)
        }}
      />
      {canMessage && (
        <MessageDialog
          talent={byId(messageId)}
          sender={viewer}
          open={messageId !== null}
          onOpenChange={(o) => !o && setMessageId(null)}
        />
      )}
    </div>
  )
}
