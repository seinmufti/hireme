"use client"

import { ON_BANNER, PageHeader } from "@/components/page-header"
import { useMemo } from "react"
import Link from "next/link"
import { BellIcon, SparklesIcon, CopyIcon, PencilIcon, PlusIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { HireMeLogo } from "@/components/jobs/job-company"
import { useDeadlineLabel } from "@/components/jobs/job-meta"
import { useLocationLabel, useT, useTimeAgo } from "@/i18n/provider"
import { Button, buttonVariants, EDIT_LINK } from "@/components/ui/button"
import { listingMissing, useStore } from "@/lib/store"
import { matchPercent } from "@/lib/matching"
import { toPoolTalent } from "@/lib/pool-talent"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CompanyLogo } from "@/components/company-logo"
import { POSTERS } from "@/lib/options"
import { useRoleGuard } from "@/lib/use-role-guard"
import { cn } from "@/lib/utils"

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
              // Phones: the job on its own line, its numbers and buttons wrapping underneath
              <li key={j.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5 md:flex-nowrap", !j.open && "bg-muted/30")}>
                <div className="min-w-0 basis-full md:flex-1 md:basis-0">
                  <div className="flex items-center gap-2">
                    <Link href={`/jobs/${j.id}`} className="truncate font-medium hover:underline">
                      {j.title}
                    </Link>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        j.open ? "bg-emerald-50 text-emerald-900" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {j.open ? t("jobs.open") : t("jobs.closed")}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                    <p className="truncate">
                      {[j.viaHireMe && j.company, j.category, locationLabel(j.location), j.contractType, t("jobs.postedAgo", { time: timeAgo(j.createdAt) }), deadline(j)].filter(Boolean).join(" · ")}
                    </p>
                    <Tooltip>
                      <TooltipTrigger className="flex shrink-0 cursor-help items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-primary">
                        <SparklesIcon className="size-3" /> {estimated === 1 ? t("jobs.estimatedCandidateOne") : t("jobs.estimatedCandidates", { count: estimated })}
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-64">{t("jobs.estimatedHint")}</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <Link href={`/jobs/${j.id}#applicants`} className="flex shrink-0 items-center gap-1.5 text-sm hover:underline">
                  <UsersIcon className="size-3.5 text-muted-foreground" /> {applied === 1 ? t("jobs.applicantsOne") : t("jobs.applicants", { count: applied })}
                </Link>
                <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground" title={t("jobs.notifiedTitle")}>
                  <BellIcon className="size-3.5" /> {t("jobs.notifiedShort", { count: notified })}
                </span>
                <Link href={`/jobs/${j.id}/edit`} className={buttonVariants({ variant: "ghost", size: "sm", className: EDIT_LINK })}>
                  <PencilIcon /> {t("common.edit")}
                </Link>
                {/* A new post starting from this one */}
                <Link href={`/jobs/new?from=${j.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <CopyIcon /> {t("jobs.duplicate")}
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-20"
                  onClick={() => {
                    setJobOpen(j.id, !j.open)
                    toast.success(j.open ? t("jobs.jobClosed") : t("jobs.jobReopened"))
                  }}
                >
                  {j.open ? t("jobs.close") : t("jobs.reopen")}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
