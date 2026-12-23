"use client"

import { useT } from "@/i18n/provider"
import { cvCompleteness, cvScore, cvStrength, type CvTarget } from "@/lib/cv-strength"
import type { TalentInput, User } from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * One bar (on the CV page and the CV form): the CV's strength, counting both how much is filled in and how convincing it
 * is. With `onTip`, the next thing to add is under it and opens the form there.
 */
export function CvStrengthBar({
  user,
  talent,
  onTip,
  className,
}: {
  user: Pick<User, "photoId" | "title" | "phone" | "email" | "city" | "linkedin" | "address">
  talent: TalentInput | null
  onTip?: (target: CvTarget) => void
  className?: string
}) {
  const t = useT()
  const percent = cvScore(user, talent)
  // The photo has a pencil of its own on the CV page, so it isn't suggested
  const missing = cvCompleteness(user, talent, ["photo"]).next
  const better = cvStrength(user, talent, ["photo"]).next
  const tip = missing ? { target: missing.target, text: t(`home.missing.${missing.key}`) } : better ? { target: better.target, text: t(`home.quality.${better.key}`) } : null
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{t("home.cvStrength")}</span>
        <span className="tabular-nums text-muted-foreground">{percent}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={t("home.cvStrength")}>
        <div
          className={cn("h-full rounded-full transition-all", percent >= 80 ? "bg-emerald-500" : percent >= 50 ? "bg-amber-400" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
      {onTip && tip && (
        <p className="text-sm text-muted-foreground">
          {t("seeker.nextTip")}{" "}
          <button type="button" onClick={() => onTip(tip.target)} className="text-start font-medium text-primary underline-offset-4 hover:underline">
            {tip.text}
          </button>
        </p>
      )}
    </div>
  )
}
