"use client"

import { ON_BANNER, PageHeader } from "@/components/page-header"
import { useMemo } from "react"
import Link from "next/link"
import { BellIcon, CircleXIcon, CopyIcon, PencilIcon, PlusIcon, RotateCcwIcon, SparklesIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { HireMeLogo } from "@/components/jobs/job-company"
import { useDeadlineLabel } from "@/components/jobs/job-meta"
import { useLocationLabel, useT, useTimeAgo } from "@/i18n/provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { listingMissing, useStore } from "@/lib/store"
import { matchPercent } from "@/lib/matching"
import { toPoolTalent } from "@/lib/pool-talent"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CompanyLogo } from "@/components/company-logo"
import { POSTERS } from "@/lib/options"
import { useRoleGuard } from "@/lib/use-role-guard"
import { cn } from "@/lib/utils"

// A job's numbers, and its buttons: each kind looks the same
const STAT = "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
const ACTION = cn(buttonVariants({ variant: "outline" }), "h-9 px-3 sm:min-w-24")

// An employer's (or recruiter's) own job posts: open ones first, then closed ones, newest first.
export function MyJobsView() {
  const viewer = useRoleGuard(POSTERS)
  const t = useT()
  const timeAgo = useTimeAgo()
  const locationLabel = useLocationLabel()
  const deadline = useDeadlineLabel()
  const allJobs = useStore((s) => s.jobs)
  const notifications = useStore((s) => s.notifications)
  const applications = useStore((s) => s.applications)
  const setJobOpen = useStore((s) => s.setJobOpen)
  const users = useStore((s) => s.users)
  const talents = useStore((s) => s.talents)
  // The Pool: job seekers whose CV is complete and shared
  const pool = useMemo(
    () =>
      talents.flatMap((tl) => {
        const u = users.find((x) => x.id === tl.userId)
        return u && !listingMissing(u, tl).length ? [toPoolTalent(u, tl, null)] : []
      }),
    [talents, users]
  )
  const jobs = useMemo(
    () =>
      allJobs
        .filter((j) => j.employerId === viewer?.id)
        .sort((a, b) => Number(b.open) - Number(a.open) || b.createdAt.localeCompare(a.createdAt)),
    [allJobs, viewer]
  )
  if (!viewer) return null

  return (
    <div className="space-y-6">
      <PageHeader
        // The company's logo, set from Profile; HireMe's for recruiters
        leading={
          viewer.role === "RECRUITER" ? (
            <HireMeLogo size={64} className="rounded-xl ring-2 ring-white" />
          ) : (
            <CompanyLogo employerId={viewer.id} size={64} className="rounded-xl ring-2 ring-white" />
          )
        }
        title={t("jobs.myPosts")}
        subtitle={
          <>
            {t("jobs.postsCount", { open: jobs.filter((j) => j.open).length })}
            {/* What this page is for, in a line */}
            <p className="mt-1">{t("jobs.postsIntro")}</p>
          </>
        }
        actions={
          <Link href="/jobs/new" className={cn(buttonVariants(), ON_BANNER)}>
            <PlusIcon /> {t("jobs.postJob")}
          </Link>
        }
      />

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card py-16 text-center">
          <p className="font-medium">{t("jobs.noPosts")}</p>
          <Link href="/jobs/new" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>
            <PlusIcon /> {t("jobs.postJob")}
          </Link>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-white">
          {jobs.map((j) => {
            const notified = notifications.filter((n) => n.jobId === j.id).length
            const applied = applications.filter((a) => a.jobId === j.id && !a.withdrawnAt).length
            // Job seekers in the Pool who match this job by at least 75%
            const estimated = pool.filter((p) => matchPercent(p, j) >= 75).length
            return (
              // The job and its numbers on the left, what to do with it on the right (under it on phones)
              <li key={j.id} className={cn("flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:gap-6", !j.open && "bg-muted/30")}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <Link href={`/jobs/${j.id}`} className="min-w-0 text-base font-semibold break-words hover:underline">
                      {j.title}
                    </Link>
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                        j.open ? "bg-emerald-50 text-emerald-900" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {j.open ? t("jobs.open") : t("jobs.closed")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm">{[j.viaHireMe && j.company, j.category, locationLabel(j.location), j.contractType].filter(Boolean).join(" · ")}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{[t("jobs.postedAgo", { time: timeAgo(j.createdAt) }), deadline(j)].filter(Boolean).join(" · ")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href={`/jobs/${j.id}#applicants`} className={cn(STAT, "font-medium hover:bg-muted")}>
                      <UsersIcon className="size-3.5 text-primary" /> {applied === 1 ? t("jobs.applicantsOne") : t("jobs.applicants", { count: applied })}
                    </Link>
                    <span className={STAT} title={t("jobs.notifiedTitle")}>
                      <BellIcon className="size-3.5 text-primary" /> {t("jobs.notifiedShort", { count: notified })}
                    </span>
                    <Tooltip>
                      <TooltipTrigger className={cn(STAT, "cursor-help")}>
                        <SparklesIcon className="size-3.5 text-primary" /> {estimated === 1 ? t("jobs.estimatedCandidateOne") : t("jobs.estimatedCandidates", { count: estimated })}
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-64">{t("jobs.estimatedHint")}</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <div className="grid shrink-0 grid-cols-3 gap-2 sm:flex">
                  <Link href={`/jobs/${j.id}/edit`} className={ACTION}>
                    <PencilIcon /> {t("common.edit")}
                  </Link>
                  {/* A new post starting from this one */}
                  <Link href={`/jobs/new?from=${j.id}`} className={ACTION}>
                    <CopyIcon /> {t("jobs.duplicate")}
                  </Link>
                  <Button
                    variant="outline"
                    className={ACTION}
                    onClick={() => {
                      setJobOpen(j.id, !j.open)
                      toast.success(j.open ? t("jobs.jobClosed") : t("jobs.jobReopened"))
                    }}
                  >
                    {j.open ? <CircleXIcon /> : <RotateCcwIcon />} {j.open ? t("jobs.close") : t("jobs.reopen")}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
