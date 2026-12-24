"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { AboutUs, CompaniesCarousel, ContactUs } from "@/components/home/home-sections"
import { HomeSearch } from "@/components/home/home-search"
import { CompleteCvNudge } from "@/components/jobs/complete-cv-nudge"
import { JobSheet } from "@/components/jobs/job-detail"
import { JobRow } from "@/components/jobs/job-row"
import { BannerLogo } from "@/components/page-banner"
import { useT } from "@/i18n/provider"
import { takesApplications } from "@/lib/jobs"
import { matchingJobs, matchPercent } from "@/lib/matching"
import { useStore } from "@/lib/store"
import { useMyTalent } from "@/lib/use-my-talent"
import { useRoleGuard } from "@/lib/use-role-guard"

// How many of the newest jobs Home lists; the rest are on the Jobs tab
const LATEST = 6
// How many matches "Picked for you" shows in its row
const PICKED = 8

/**
 * A job seeker's Home (Redefined): a greeting and one search, the jobs picked for them in a row, the newest jobs in a
 * grid, our partners, who we are and our social pages. A job opens in a panel over the page.
 */
export function HomeView() {
  const t = useT()
  const user = useRoleGuard(["SEEKER"])
  const talent = useMyTalent()
  const jobs = useStore((s) => s.jobs)
  const [openId, setOpenId] = useState<string | null>(null)
  const picked = useMemo(() => (talent ? matchingJobs(talent, jobs).slice(0, PICKED) : []), [talent, jobs])
  const latest = useMemo(
    () =>
      jobs
        .filter(takesApplications)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, LATEST),
    [jobs]
  )
  const open = jobs.find((j) => j.id === openId) ?? null
  if (!user) return null

  // Good morning / afternoon / evening, by the time here
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "home.goodMorning" : hour < 18 ? "home.goodAfternoon" : "home.goodEvening"
  const firstName = user.name.split(" ")[0]

  return (
    <div className="space-y-10">
      {/* A greeting and one search */}
      <section className="pomegranate relative rounded-2xl px-4 py-5 text-center shadow-sm sm:px-6">
        <BannerLogo />
        <div className="relative mx-auto max-w-2xl space-y-3.5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-balance">{t(greeting, { name: firstName })}</h1>
          <p className="text-sm text-muted-foreground">{t("home.tagline")}</p>
        </div>
        <HomeSearch />
        </div>
      </section>

      {!talent && <CompleteCvNudge />}

      {/* Picked for them: their best matches, in a row */}
      {picked.length > 0 && (
        <section className="space-y-4">
          <SectionHeading title={t("home.pickedTitle")} hint={t("home.pickedHint")} />
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {picked.map(({ job }) => (
              <JobRow key={job.id} job={job} percent={talent ? matchPercent(talent, job) : undefined} onOpen={() => setOpenId(job.id)} compact />
            ))}
          </div>
        </section>
      )}

      {/* The newest jobs, in a grid */}
      {latest.length > 0 && (
        <section className="space-y-3">
          <SectionHeading title={t("home.latestTitle")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((j) => (
              <JobRow key={j.id} job={j} percent={talent ? matchPercent(talent, j) : undefined} onOpen={() => setOpenId(j.id)} canSave tile />
            ))}
          </div>
        </section>
      )}

      <CompaniesCarousel />
      <AboutUs />
      <ContactUs />

      {/* A job, over the page */}
      <JobSheet job={open} viewer={user} talent={talent} onClose={() => setOpenId(null)} />
    </div>
  )
}

/** A section's title, a line under it, and "See all jobs" on the right. */
function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  const t = useT()
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="border-s-4 border-primary ps-3">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Link href="/jobs" className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
        {t("home.seeAll")} <ArrowRightIcon className="size-4 rtl:rotate-180" />
      </Link>
    </div>
  )
}
