"use client"

import { useMemo, useState } from "react"
import { LockIcon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { ProfilePhoto } from "@/components/cv/photo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { useT, useTimeAgo } from "@/i18n/provider"
import { firstName } from "@/lib/format"
import { canReview, useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

/** Stars from 1 to 5: filled up to `value`. With `onChange`, each star can be picked. */
export function Stars({ value, onChange, size = 16, className }: { value: number; onChange?: (stars: number) => void; size?: number; className?: string }) {
  const t = useT()
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role={onChange ? "radiogroup" : "img"} aria-label={onChange ? t("reviews.yourRating") : t("reviews.starsOf", { stars: value })}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <StarIcon style={{ width: size, height: size }} className={cn(n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
        return onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={t("reviews.starsOf", { stars: n })}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            className="rounded p-0.5 transition hover:scale-110"
          >
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        )
      })}
    </span>
  )
}

/**
 * For job seekers: "Rate" (or their stars, once rated) for an employer they've applied to or talked with.
 * Opens a window to pick the stars and write a review, which only that employer sees.
 */
export function RateEmployerButton({ employerId, company, className }: { employerId: string; company: string; className?: string }) {
  const t = useT()
  const me = useStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const allowed = useStore((s) => !!me && canReview(s, me.id, employerId))
  const mine = useStore((s) => (s.reviews ?? []).find((r) => r.seekerId === me?.id && r.employerId === employerId))
  const [open, setOpen] = useState(false)
  if (me?.role !== "SEEKER" || !allowed) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("inline-flex items-center gap-1.5 text-blue-700 underline underline-offset-4 hover:text-blue-800", className)}>
        {mine ? (
          <>
            <Stars value={mine.stars} size={13} /> {t("reviews.editRating")}
          </>
        ) : (
          <>
            <StarIcon className="size-3.5" /> {t("reviews.rate", { company })}
          </>
        )}
      </button>
      <RateEmployerDialog key={open ? "open" : "closed"} employerId={employerId} company={company} open={open} onOpenChange={setOpen} />
    </>
  )
}

function RateEmployerDialog({ employerId, company, open, onOpenChange }: { employerId: string; company: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const me = useStore((s) => s.currentUserId)
  const mine = useStore((s) => (s.reviews ?? []).find((r) => r.seekerId === me && r.employerId === employerId))
  const rate = useStore((s) => s.rateEmployer)
  const remove = useStore((s) => s.removeReview)
  const [stars, setStars] = useState(mine?.stars ?? 0)
  const [text, setText] = useState(mine?.text ?? "")

  const save = () => {
    if (!stars) return toast.error(t("reviews.pickStars"))
    const res = rate(employerId, stars, text)
    if (!res.ok) return toast.error(res.error)
    toast.success(t("reviews.saved"))
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("reviews.rateTitle", { company })}</DialogTitle>
        </DialogHeader>
        <Stars value={stars} onChange={setStars} size={30} className="-ms-0.5" />
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} className="min-h-28" placeholder={t("reviews.placeholder")} aria-label={t("reviews.review")} />
        {/* Who sees it */}
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <LockIcon className="mt-0.5 size-3.5 shrink-0" /> {t("reviews.privacy", { company })}
        </p>
        <DialogFooter className="sm:justify-between">
          {mine ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                remove(employerId)
                toast.success(t("reviews.removed"))
                onOpenChange(false)
              }}
            >
              {t("reviews.remove")}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="button" onClick={save}>
              {t("reviews.save")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** For an employer, on their own profile: what job seekers rated them, the average, and each review. Only they see it. */
export function EmployerReviewsCard({ employerId }: { employerId: string }) {
  const t = useT()
  const timeAgo = useTimeAgo()
  const all = useStore((s) => s.reviews)
  const reviews = useMemo(() => (all ?? []).filter((r) => r.employerId === employerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [all, employerId])
  const users = useStore((s) => s.users)
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length : 0

  return (
    <section className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
        <div>
          <h2 className="font-medium">{t("reviews.title")}</h2>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockIcon className="size-3" /> {t("reviews.onlyYou")}
          </p>
        </div>
        {reviews.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-2xl font-semibold tabular-nums">{average.toFixed(1)}</span>
            <div>
              <Stars value={Math.round(average)} size={14} />
              <p className="text-xs text-muted-foreground">{reviews.length === 1 ? t("reviews.countOne") : t("reviews.count", { count: reviews.length })}</p>
            </div>
          </div>
        )}
      </div>
      {reviews.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-muted-foreground">{t("reviews.none")}</p>
      ) : (
        <ul className="divide-y">
          {reviews.map((r) => {
            const seeker = users.find((u) => u.id === r.seekerId)
            return (
              <li key={r.id} className="flex gap-3 px-6 py-4">
                <ProfilePhoto photoId={seeker?.photoId ?? ""} name={seeker?.name ?? "?"} color={seeker?.avatarColor ?? "#64748B"} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="text-sm font-medium">{seeker ? firstName(seeker.name) : t("reviews.formerSeeker")}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(r.updatedAt)}</span>
                  </div>
                  <Stars value={r.stars} size={13} className="mt-0.5" />
                  {r.text && <p className="mt-1.5 text-sm whitespace-pre-line">{r.text}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
