"use client"

import { CheckIcon, XIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/i18n/provider"
import { matchDetails, matchPercent, type MatchableTalent } from "@/lib/matching"
import { postsJobs } from "@/lib/options"
import { useStore } from "@/lib/store"
import type { Job } from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * Employers, on a job seeker's card in the Pool: how well they match each of the employer's jobs (not closed), best first.
 * Each is a tag with the job's name and a match circle that fills up; hovering it shows why. Two show (one on a narrow
 * card); the rest are behind a "+N" that lists them on hover.
 */
export function JobMatchTags({ talent, className }: { talent: MatchableTalent; className?: string }) {
  const t = useT()
  const me = useStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const allJobs = useStore((s) => s.jobs)
  if (!me || !postsJobs(me.role)) return null
  const mine = allJobs
    // Every job they haven't closed (also ones past their last day, which they may reopen)
    .filter((j) => j.employerId === me.id && j.open)
    .map((job) => ({ job, percent: matchPercent(talent, job) }))
    .sort((a, b) => b.percent - a.percent)
  if (!mine.length) return null

  const rest = mine.slice(2)
  return (
    <div className={cn("space-y-2 rounded-lg bg-muted/50 p-3", className)}>
      {mine.slice(0, 2).map(({ job, percent }) => (
        <Tooltip key={job.id}>
          <TooltipTrigger className="flex w-full items-center gap-3 text-start text-xs">
            <span className="min-w-0 flex-1 truncate font-medium">{job.title}</span>
            <MatchBar percent={percent} />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="flex-col items-stretch gap-1 py-2">
            <WhyItMatches talent={talent} job={job} percent={percent} />
          </TooltipContent>
        </Tooltip>
      ))}
      {rest.length > 0 && (
        <Tooltip>
          <TooltipTrigger className="text-xs font-medium text-muted-foreground hover:text-foreground">
            {t("pool.moreMatches", { count: rest.length })}
          </TooltipTrigger>
          <TooltipContent side="bottom" className="flex-col items-stretch gap-1 py-2">
            {rest.map(({ job, percent }) => (
              <span key={job.id} className="flex items-center justify-between gap-4">
                <span className="truncate">{job.title}</span>
                <span className="font-semibold tabular-nums">{percent}%</span>
              </span>
            ))}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}

/** A match as a short bar that fills up, with the percent beside it; green when strong, amber when partial. */
function MatchBar({ percent }: { percent: number }) {
  const tone = percent >= 70 ? "bg-emerald-500 text-emerald-700" : percent >= 40 ? "bg-amber-500 text-amber-700" : "bg-muted-foreground text-muted-foreground"
  const [bar, text] = tone.split(" ")
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
        <span className={cn("block h-full rounded-full transition-[width] duration-700", bar)} style={{ width: `${percent}%` }} />
      </span>
      <span className={cn("w-9 text-end font-semibold tabular-nums", text)}>{percent}%</span>
    </span>
  )
}

/** Why the job seeker matches the job: its skills they have, its field, a similar job title, its languages. */
function WhyItMatches({ talent, job, percent }: { talent: MatchableTalent; job: Job; percent: number }) {
  const t = useT()
  const { skills, category, title, languages } = matchDetails(talent, job)
  const rows = [
    { ok: skills.length > 0, label: t("jobs.matchSkills", { have: skills.length, total: job.skills.length }) },
    { ok: category, label: t("jobs.matchField") },
    { ok: title, label: t("jobs.matchTitle") },
    ...(job.languages?.length ? [{ ok: languages.length > 0, label: t("jobs.matchLanguages", { have: languages.length, total: job.languages.length }) }] : []),
  ]
  return (
    <>
      <span className="flex items-center justify-between gap-4 font-semibold">
        <span className="truncate">{job.title}</span>
        <span className="tabular-nums">{percent}%</span>
      </span>
      {rows.map((r) => (
        <span key={r.label} className={cn("flex items-center gap-1.5", !r.ok && "opacity-60")}>
          {r.ok ? <CheckIcon className="size-3 text-emerald-400" /> : <XIcon className="size-3" />} {r.label}
        </span>
      ))}
    </>
  )
}
