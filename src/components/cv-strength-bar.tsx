"use client"

import { InfoIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/i18n/provider"
import { cvScore } from "@/lib/cv-strength"
import type { TalentInput, User } from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * One bar (on the CV page and the CV form): the CV's strength, counting both how much of it is filled in and how
 * convincing it is (see cvScore).
 */
export function CvStrengthBar({
  user,
  talent,
  className,
}: {
  user: Pick<User, "photoId" | "title" | "phone" | "email" | "city" | "linkedin" | "address">
  talent: TalentInput | null
  className?: string
}) {
  const t = useT()
  const percent = cvScore(user, talent)
  return (
    <div className={className}>
      <Meter label={t("home.cvStrength")} hint={t("home.cvStrengthHint")} value={`${percent}%`} percent={percent} />
    </div>
  )
}

function Meter({
  label,
  hint,
  value,
  percent,
}: {
  label: string
  /** What it measures: on an (i) beside the label, shown on hover or focus */
  hint: string
  value: string
  percent: number
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          {label}
          <Tooltip>
            <TooltipTrigger className="cursor-help rounded-full text-muted-foreground hover:text-foreground" aria-label={hint}>
              <InfoIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-72">{hint}</TooltipContent>
          </Tooltip>
        </span>
        <span className="tabular-nums text-muted-foreground">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div
          className={cn("h-full rounded-full transition-all", percent >= 80 ? "bg-emerald-500" : percent >= 50 ? "bg-amber-400" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
