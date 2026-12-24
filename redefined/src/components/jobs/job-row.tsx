"use client"

import { SaveJobButton } from "@/components/save-button"
import { useLocationLabel, useTimeAgo, useValueLabel } from "@/i18n/provider"
import type { Job } from "@/lib/types"
import { cn } from "@/lib/utils"
import { JobCompanyLogo, useJobCompany } from "./job-company"
import { useSalaryLabel } from "./job-meta"
import { MatchRing } from "./match-ring"

/**
 * One job as a calm list row (Redefined): logo, title, company and where on the left; the match and Save on the
 * right. The whole row opens the job (`onOpen`). `compact`: a card for a horizontal row (Home's "Picked for you").
 * `tile`: a card that fills its place in a grid, with the date and Save at the bottom (Home's "Latest jobs").
 */
export function JobRow({
  job,
  percent,
  onOpen,
  canSave,
  active,
  compact,
  tile,
}: {
  job: Job
  percent?: number
  onOpen: () => void
  canSave?: boolean
  active?: boolean
  compact?: boolean
  tile?: boolean
}) {
  const where = useLocationLabel()
  const timeAgo = useTimeAgo()
  const label = useValueLabel()
  const company = useJobCompany()(job)
  const salary = useSalaryLabel()(job.salary)
  const details = [company, where(job.location), label(job.contractType)].filter(Boolean).join(" · ")

  if (compact || tile) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
        className={cn(
          "flex cursor-pointer flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60 transition hover:-translate-y-0.5 hover:shadow-md",
          tile ? "min-w-0" : "w-64 shrink-0"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <JobCompanyLogo job={job} size={40} link={false} />
          {percent !== undefined && <MatchRing percent={percent} size={38} animate />}
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold leading-snug"><bdi>{job.title}</bdi></p>
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground"><bdi>{company}</bdi></p>
          <p className="line-clamp-1 text-sm text-muted-foreground">
            {tile ? [where(job.location), label(job.contractType)].filter(Boolean).join(" · ") : where(job.location)}
          </p>
          {salary && <p className="mt-1.5 line-clamp-1 text-sm font-medium">{salary}</p>}
        </div>
        {tile && (
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-2">
            <span className="text-xs text-muted-foreground">{timeAgo(job.createdAt)}</span>
            {canSave && (
              <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="shrink-0">
                <SaveJobButton jobId={job.id} />
              </span>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className={cn(
        "group flex cursor-pointer items-center gap-4 rounded-2xl bg-card px-4 py-3.5 shadow-sm ring-1 ring-border/60 transition hover:shadow-md hover:ring-primary/30",
        active && "ring-primary/50"
      )}
    >
      <JobCompanyLogo job={job} size={44} link={false} />
      <div className="min-w-0 flex-1">
        <p className={cn("line-clamp-2 font-semibold", active && "text-primary")}><bdi>{job.title}</bdi></p>
        <p className="line-clamp-2 text-sm text-muted-foreground sm:line-clamp-1">{details}</p>
        {salary && <p className="mt-0.5 line-clamp-1 text-sm font-medium">{salary}</p>}
      </div>
      <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{timeAgo(job.createdAt)}</span>
      {percent !== undefined && <MatchRing percent={percent} size={40} animate />}
      {canSave && (
        <span onClick={(e) => e.stopPropagation()} className="shrink-0">
          <SaveJobButton jobId={job.id} />
        </span>
      )}
    </div>
  )
}
