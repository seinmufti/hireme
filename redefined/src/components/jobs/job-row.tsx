"use client"

import { CompanyLogo } from "@/components/company-logo"
import { SaveJobButton } from "@/components/save-button"
import { useLocationLabel, useTimeAgo } from "@/i18n/provider"
import type { Job } from "@/lib/types"
import { cn } from "@/lib/utils"
import { MatchRing } from "./match-ring"

/**
 * One job as a calm list row (Redefined): logo, title, company and where on the left; the match and Save on the
 * right. The whole row opens the job (`onOpen`). `compact`: a card for a horizontal row (Home's "Picked for you").
 */
export function JobRow({
  job,
  percent,
  onOpen,
  canSave,
  active,
  compact,
}: {
  job: Job
  percent?: number
  onOpen: () => void
  canSave?: boolean
  active?: boolean
  compact?: boolean
}) {
  const where = useLocationLabel()
  const timeAgo = useTimeAgo()
  const details = [job.company, where(job.location), job.contractType].filter(Boolean).join(" · ")

  if (compact) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
        className="flex w-64 shrink-0 cursor-pointer flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60 transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-2">
          <CompanyLogo employerId={job.employerId} name={job.company} size={40} />
          {percent !== undefined && <MatchRing percent={percent} size={38} animate />}
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold leading-snug">{job.title}</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">{job.company}</p>
          <p className="truncate text-sm text-muted-foreground">{where(job.location)}</p>
        </div>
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
        "group flex cursor-pointer items-center gap-4 rounded-2xl px-4 py-3.5 transition hover:bg-card hover:shadow-sm",
        active && "bg-card shadow-sm ring-1 ring-primary/25"
      )}
    >
      <CompanyLogo employerId={job.employerId} name={job.company} size={44} />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold", active && "text-primary")}>{job.title}</p>
        <p className="truncate text-sm text-muted-foreground">{details}</p>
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
