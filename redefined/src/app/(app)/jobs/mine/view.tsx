"use client"

import { useMemo } from "react"
import Link from "next/link"
import { BellIcon, CopyIcon, PencilIcon, PlusIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { useDeadlineLabel } from "@/components/jobs/job-meta"
import { useLocationLabel, useT, useTimeAgo, useValueLabel } from "@/i18n/provider"
import { Button, buttonVariants, EDIT_LINK } from "@/components/ui/button"
import { POSTERS } from "@/lib/options"
import { notifiedCount, useStore } from "@/lib/store"
import { useRoleGuard } from "@/lib/use-role-guard"
import { cn } from "@/lib/utils"

// An employer's (or recruiter's) own job posts: open ones first, then closed ones, newest first.
export function MyJobsView() {
  const viewer = useRoleGuard(POSTERS)
  const t = useT()
  const timeAgo = useTimeAgo()
  const locationLabel = useLocationLabel()
  const deadline = useDeadlineLabel()
  const label = useValueLabel()
  const allJobs = useStore((s) => s.jobs)
  const notifications = useStore((s) => s.notifications)
  const applications = useStore((s) => s.applications)
  const setJobOpen = useStore((s) => s.setJobOpen)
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
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("jobs.myPosts")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("jobs.postsCount", { open: jobs.filter((j) => j.open).length })}
          </p>
          {/* What this page is for, in a line */}
          <p className="mt-1 text-sm text-muted-foreground">{t("jobs.postsIntro")}</p>
        </div>
        <Link href="/jobs/new" className={buttonVariants()}>
          <PlusIcon /> {t("jobs.postJob")}
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card py-16 text-center">
          <p className="font-medium">{t("jobs.noPosts")}</p>
          <Link href="/jobs/new" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>
            <PlusIcon /> {t("jobs.firstPost")}
          </Link>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {jobs.map((j) => {
            const notified = notifiedCount(notifications, j.id)
            const applied = applications.filter((a) => a.jobId === j.id && !a.withdrawnAt).length
            return (
              // Phones: the job on its own line, its numbers and buttons wrapping underneath
              <li key={j.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5 md:flex-nowrap", !j.open && "bg-muted/30")}>
                <div className="min-w-0 basis-full md:flex-1 md:basis-0">
                  <div className="flex items-center gap-2">
                    <Link href={`/jobs/${j.id}`} className="line-clamp-2 font-medium hover:underline">
                      <bdi>{j.title}</bdi>
                    </Link>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                        j.open ? "bg-emerald-50 text-emerald-900" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {j.open ? t("jobs.open") : t("jobs.closed")}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {[j.viaHireMe && j.company, j.category, locationLabel(j.location), label(j.contractType), t("jobs.postedAgo", { time: timeAgo(j.createdAt) }), deadline(j)].filter(Boolean).join(" · ")}
                  </p>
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
