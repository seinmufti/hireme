"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { JobBrowser } from "@/components/jobs/job-browser"
import { JobDetail } from "@/components/jobs/job-detail"
import { JobRow } from "@/components/jobs/job-row"
import { Sheet } from "@/components/ui/sheet"
import { matchPercent } from "@/lib/matching"
import { useT } from "@/i18n/provider"
import { ANYONE } from "@/lib/options"
import { useStore } from "@/lib/store"
import type { Job, User } from "@/lib/types"
import { useMyTalent } from "@/lib/use-my-talent"
import { useRoleGuard } from "@/lib/use-role-guard"

/**
 * Jobs: the heading, one search with the filters behind a button, and the jobs as a calm list; a job opens in a panel.
 * Employers don't search jobs: they're sent to their own posts.
 */
export function JobsView({
  initialQuery,
  initialFilters,
  initialJob,
  initialCompany,
  welcome,
}: {
  initialQuery: string
  initialFilters?: { location?: string[]; contract?: string[] }
  initialJob?: string
  initialCompany?: string
  welcome?: boolean
}) {
  const viewer = useRoleGuard(ANYONE)
  const jobs = useStore((s) => s.jobs)
  const talent = useMyTalent()
  const router = useRouter()
  const isEmployer = viewer?.role === "EMPLOYER"
  useEffect(() => {
    if (isEmployer) router.replace("/jobs/mine")
  }, [isEmployer, router])
  if (!viewer || isEmployer) return null
  return (
    <JobBrowser
      key={viewer.id}
      jobs={jobs}
      role={viewer.role}
      talent={talent}
      initialQuery={initialQuery}
      initialFilters={initialFilters}
      initialCompany={initialCompany}
      welcome={welcome && viewer.role === "SEEKER"}
      renderResults={(results, extras) => <SplitResults results={results} {...extras} viewer={viewer} talent={talent} initialJob={initialJob} />}
      // Nothing extra among the filters; giving it makes the top one compact bar
      filterExtra={null}
    />
  )
}

/**
 * Redefined: the jobs as a calm list; a job opens in a panel over the page (from the side on wider screens, the whole
 * screen on phones), so the list stays where it was. A job opened from elsewhere (?job=) opens straight away.
 */
function SplitResults({
  results,
  clearFilters,
  viewer,
  talent,
  initialJob,
}: {
  results: Job[]
  countLabel: string
  savedFilter: React.ReactNode
  sort: React.ReactNode
  clearFilters: (() => void) | null
  viewer: User
  talent: ReturnType<typeof useMyTalent>
  initialJob?: string
}) {
  const t = useT()
  const jobs = useStore((s) => s.jobs)
  const [openId, setOpenId] = useState<string | null>(initialJob ?? null)
  const isSeeker = viewer.role === "SEEKER"
  const open = jobs.find((j) => j.id === openId) ?? null

  return (
    <>
      {results.length === 0 ? (
        <div className="rounded-3xl bg-card px-6 py-16 text-center shadow-sm ring-1 ring-border/60">
          <p className="text-lg font-medium">{t("jobs.noResults")}</p>
          {clearFilters && (
            <button type="button" onClick={clearFilters} className="mt-3 text-sm font-medium text-primary hover:underline">
              {t("common.clearFilters")}
            </button>
          )}
        </div>
      ) : (
        <div className="-mx-4 space-y-1">
          {results.map((j) => (
            <JobRow key={j.id} job={j} percent={isSeeker && talent ? matchPercent(talent, j) : undefined} onOpen={() => setOpenId(j.id)} canSave={isSeeker} active={j.id === openId} />
          ))}
        </div>
      )}
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)} title={open?.title}>
        {open && <JobDetail key={open.id} job={open} viewer={viewer} talent={talent} pane />}
      </Sheet>
    </>
  )
}
