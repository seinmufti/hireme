"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArchiveIcon, ChevronDownIcon } from "lucide-react"
import { toast } from "sonner"
import { CompanyLink } from "@/components/company-link"
import { CompanyLogo } from "@/components/company-logo"
import { ApplicationProgress } from "@/components/jobs/application-progress"
import { WithdrawDialog } from "@/components/jobs/applications"
import { RelatedJobs } from "@/components/jobs/job-detail"
import { useMyTalent } from "@/lib/use-my-talent"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Sheet } from "@/components/ui/sheet"
import { useI18n, useLocationLabel, useT, useTimeAgo } from "@/i18n/provider"
import { seekerStage, type SeekerStage } from "@/lib/application-stage"
import { takesApplications } from "@/lib/jobs"
import { useStore } from "@/lib/store"
import { useRoleGuard } from "@/lib/use-role-guard"
import { cn } from "@/lib/utils"

// A job seeker's applications (Redefined): four groups (All, In progress, Interview, Decided), each application as a
// calm row with how far it got; tapping one opens its whole timeline in a panel. The stage follows what the employer
// does (see seekerStage).
export function MyApplicationsView() {
  const viewer = useRoleGuard(["SEEKER"])
  const t = useT()
  const { locale } = useI18n()
  const timeAgo = useTimeAgo()
  const locationLabel = useLocationLabel()
  const all = useStore((s) => s.applications)
  const talent = useMyTalent()
  const jobs = useStore((s) => s.jobs)
  const conversations = useStore((s) => s.conversations)
  const withdraw = useStore((s) => s.withdrawApplication)
  // The group shown, and the application open in the panel
  const [tab, setTab] = useState("all")
  const [openId, setOpenId] = useState<string | null>(null)
  // The application being withdrawn, waiting for a second click to confirm
  const [withdrawing, setWithdrawing] = useState<string | null>(null)
  // The withdrawn application they're asking to come back to, and their message
  const [askingBack, setAskingBack] = useState<string | null>(null)
  const [backMessage, setBackMessage] = useState("")
  const requestReinstate = useStore((s) => s.requestReinstate)
  const mine = useMemo(
    () =>
      all
        .filter((a) => a.seekerId === viewer?.id)
        .flatMap((a) => {
          const job = jobs.find((j) => j.id === a.jobId)
          if (!job) return []
          // Their conversation with the employer about it, if there is one
          const thread = conversations.find((c) => c.employerId === job.employerId && c.seekerId === a.seekerId && (!c.jobId || c.jobId === job.id))
          return [{ application: a, job, stage: seekerStage(a, job, conversations), thread, number: 0 }]
        })
        .sort((a, b) => a.application.createdAt.localeCompare(b.application.createdAt))
        // Numbered in the order they applied (#1 is the first); shown newest first, so the numbers count down
        .map((x, i) => ({ ...x, number: i + 1 }))
        .reverse(),
    [all, jobs, conversations, viewer]
  )
  // Withdrawn ones go to the archive
  const applications = mine.filter((x) => !x.application.withdrawnAt)
  const archived = mine.filter((x) => x.application.withdrawnAt)
  const [archiveOpen, setArchiveOpen] = useState(false)
  // Related jobs: like the ones still applied to, leaving out every job applied to (withdrawn too)
  const appliedJobs = useMemo(() => mine.filter((x) => !x.application.withdrawnAt).map((x) => x.job), [mine])
  const appliedIds = useMemo(() => mine.map((x) => x.job.id), [mine])
  if (!viewer) return null
  // Redefined: four simple groups instead of a tile per stage
  const GROUPS: { key: string; stages: SeekerStage[] | null; label: string }[] = [
    { key: "all", stages: null, label: t("applications.allStages") },
    { key: "progress", stages: ["pending", "viewed", "shortlisted", "contacted"], label: t("applications.groupProgress") },
    { key: "interview", stages: ["interview"], label: t("applications.stages.interview") },
    { key: "decided", stages: ["accepted", "rejected"], label: t("applications.groupDecided") },
  ]
  const group = GROUPS.find((g) => g.key === tab) ?? GROUPS[0]
  const shown = group.stages ? applications.filter((x) => group.stages!.includes(x.stage)) : applications
  const opened = mine.find((x) => x.application.id === openId) ?? null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("applications.myTitle")}</h1>

      {mine.length === 0 ? (
        <div className="rounded-3xl bg-card px-6 py-16 text-center shadow-sm ring-1 ring-border/60">
          <p className="text-lg font-medium">{t("applications.none")}</p>
          <Link href="/jobs" className={cn(buttonVariants(), "mt-5 h-11 rounded-full px-6")}>
            {t("applications.findJobs")}
          </Link>
        </div>
      ) : (
        <>
          {/* All · In progress · Interview · Decided, each with how many */}
          <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4" role="tablist">
            {GROUPS.map((g) => {
              const count = g.stages ? applications.filter((x) => g.stages!.includes(x.stage)).length : applications.length
              const on = g.key === group.key
              return (
                <button
                  key={g.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(g.key)}
                  className={cn("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition", on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
                >
                  {g.label}
                  <span className={cn("rounded-full px-1.5 text-xs tabular-nums", on ? "bg-background/20" : "bg-muted")}>{count}</span>
                </button>
              )
            })}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-3xl bg-card px-6 py-10 text-center text-sm text-muted-foreground shadow-sm ring-1 ring-border/60">{applications.length ? t("applications.noMatch") : t("applications.noActive")}</p>
          ) : (
            <ul className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border/60">
              {shown.map(({ application, job, stage }, i) => (
                <li key={application.id} className={cn(i > 0 && "border-t border-border/60")}>
                  <button type="button" onClick={() => setOpenId(application.id)} className="flex w-full items-center gap-4 px-5 py-4 text-start transition hover:bg-muted/50">
                    <CompanyLogo employerId={job.employerId} name={job.company} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{job.title}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {job.company}
                        {locationLabel(job.location) && ` · ${locationLabel(job.location)}`}
                      </span>
                      {/* How far it got, as a thin bar */}
                      <span className="mt-2 block h-1 w-full max-w-56 overflow-hidden rounded-full bg-muted">
                        <span className={cn("block h-full rounded-full", stage === "rejected" ? "bg-red-500" : stage === "accepted" ? "bg-emerald-500" : "bg-primary")} style={{ width: `${progressOf(stage)}%` }} />
                      </span>
                    </span>
                    <StagePill stage={stage} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Withdrawn applications, kept for their own record */}
          {archived.length > 0 && (
            <section className="rounded-3xl bg-card shadow-sm ring-1 ring-border/60">
              <button
                type="button"
                onClick={() => setArchiveOpen((o) => !o)}
                aria-expanded={archiveOpen}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start font-medium sm:px-5"
              >
                <span className="flex items-center gap-2">
                  <ArchiveIcon className="size-4 text-muted-foreground" />
                  {t("applications.archive")}
                  <span className="rounded-full bg-muted px-2 text-xs tabular-nums">{archived.length}</span>
                </span>
                <ChevronDownIcon className={cn("size-4 text-muted-foreground transition-transform", archiveOpen && "rotate-180")} />
              </button>
              {archiveOpen && (
                // Laid out like the applications above: how far each had got, then when it was withdrawn
                <ul className="space-y-3 border-t p-3 sm:p-4">
                  {archived.map(({ application, job, stage, thread, number }) => (
                    <li key={application.id} className="rounded-2xl bg-muted/40 p-4 sm:p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
                      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1 lg:w-80 lg:shrink-0">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-8 shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">#{number}</span>
                          <CompanyLink employerId={job.employerId} label={job.company} className="shrink-0">
                        <CompanyLogo employerId={job.employerId} name={job.company} size={40} />
                      </CompanyLink>
                          <div className="min-w-0">
                            <Link href={`/jobs/applied/${application.id}`} className="font-medium hover:underline">
                              {job.title}
                            </Link>
                            <p className="truncate text-sm text-muted-foreground"><CompanyLink employerId={job.employerId}>{job.company}</CompanyLink>
                          {locationLabel(job.location) && ` · ${locationLabel(job.location)}`}
                        </p>
                            <p className="text-xs text-muted-foreground">{t("applications.appliedAgo", { time: timeAgo(application.createdAt) })}</p>
                          </div>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <ApplicationProgress stage={stage} application={application} thread={thread} className="mt-0" />
                      </div>
                      </div>
                      <p className="mt-3 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                        <ArchiveIcon className="size-4 shrink-0" />
                        {t("applications.withdrawnOn", {
                          date: new Date(application.withdrawnAt!).toLocaleDateString(locale === "en" ? "en-GB" : locale, { day: "numeric", month: "short", year: "numeric" }),
                          time: new Date(application.withdrawnAt!).toLocaleTimeString(locale === "en" ? "en-GB" : locale, { hour: "2-digit", minute: "2-digit" }),
                        })}
                      </p>
                      {/* Coming back: ask once (the employer decides), then where the request stands */}
                      {!application.reinstateRequest ? (
                        <button
                          type="button"
                          className="mt-3 text-sm text-blue-700 underline underline-offset-4 hover:text-blue-800"
                          onClick={() => {
                            setBackMessage("")
                            setAskingBack(application.id)
                          }}
                        >
                          {t("applications.askBack")}
                        </button>
                      ) : application.reinstateRequest.status === "pending" ? (
                        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                          {t("applications.requestPending", { time: timeAgo(application.reinstateRequest.at) })}
                          {application.reinstateRequest.message && <span className="mt-0.5 block text-amber-800">“{application.reinstateRequest.message}”</span>}
                        </p>
                      ) : (
                        application.reinstateRequest.status === "declined" && (
                          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                            <p className="text-xs font-medium">{t("applications.requestDeclined")}</p>
                            {application.reinstateRequest.reason && <p className="mt-0.5 whitespace-pre-line">{application.reinstateRequest.reason}</p>}
                          </div>
                        )
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
      <Dialog open={askingBack !== null} onOpenChange={(o) => !o && setAskingBack(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!askingBack) return
              const sent = requestReinstate(askingBack, backMessage)
              if (!sent.ok) return toast.error(sent.error)
              setAskingBack(null)
              toast.success(t("applications.requestSent"))
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>{t("applications.askBackTitle")}</DialogTitle>
            </DialogHeader>
            {(() => {
              const job = mine.find((x) => x.application.id === askingBack)?.job
              return (
                job && (
                  <p className="text-sm">
                    <span className="font-medium">{job.title}</span>
                    <span className="text-muted-foreground"> · {job.company}</span>
                  </p>
                )
              )
            })()}
            <p className="text-sm text-muted-foreground">{t("applications.askBackHint")}</p>
            <Textarea
              value={backMessage}
              onChange={(e) => setBackMessage(e.target.value)}
              placeholder={t("applications.askBackPlaceholder")}
              className="min-h-24 text-sm"
              maxLength={500}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setAskingBack(null)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit">{t("applications.sendRequest")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <WithdrawDialog
        job={mine.find((x) => x.application.id === withdrawing)?.job ?? null}
        open={withdrawing !== null}
        onOpenChange={(o) => !o && setWithdrawing(null)}
        onConfirm={() => {
          if (withdrawing) withdraw(withdrawing)
          setWithdrawing(null)
          toast.success(t("applications.withdrawn"))
        }}
      />
      {/* One application, over the page: its whole timeline, the employer's reason, and what they can do */}
      <Sheet
        open={!!opened}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={opened?.job.title}
        footer={
          opened && (
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/jobs?job=${opened.job.id}`} className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full")}>
                {t("applications.viewJob")}
              </Link>
              {opened.thread && (
                <Link href={`/inbox/${opened.thread.id}`} className={cn(buttonVariants(), "h-10 rounded-full")}>
                  {t("applications.openConversation")}
                </Link>
              )}
              {opened.stage !== "rejected" && !opened.application.withdrawnAt && (
                <button type="button" className="ms-auto text-sm text-muted-foreground underline-offset-4 hover:text-red-600 hover:underline" onClick={() => setWithdrawing(opened.application.id)}>
                  {t("applications.withdrawShort")}
                </button>
              )}
            </div>
          )
        }
      >
        {opened && (
          <div className="space-y-6 p-5">
            <div className="flex items-center gap-3">
              <CompanyLogo employerId={opened.job.employerId} name={opened.job.company} size={48} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{opened.job.company}</p>
                <p className="text-sm text-muted-foreground">
                  {t("applications.appliedAgo", { time: timeAgo(opened.application.createdAt) })}
                  {!takesApplications(opened.job) && ` · ${t("applications.jobClosed")}`}
                </p>
              </div>
              <span className="ms-auto">
                <StagePill stage={opened.stage} />
              </span>
            </div>
            <ApplicationProgress stage={opened.stage} application={opened.application} thread={opened.thread} className="mt-2" />
            {opened.stage === "rejected" && opened.application.rejectionReason && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900">
                <p className="text-xs font-medium">{t("applications.rejectionReason")}</p>
                <p className="mt-0.5 whitespace-pre-line">{opened.application.rejectionReason}</p>
              </div>
            )}
          </div>
        )}
      </Sheet>
      {/* Open jobs like the ones they applied to, that they haven't applied to yet */}
      {appliedJobs.length > 0 && <RelatedJobs basis={appliedJobs} exclude={appliedIds} talent={talent} />}
    </div>
  )
}

/** Where an application is, as a share of the way from applied to accepted (a decision fills the bar) */
function progressOf(stage: SeekerStage) {
  if (stage === "rejected" || stage === "accepted") return 100
  const steps: SeekerStage[] = ["pending", "viewed", "shortlisted", "contacted", "interview", "accepted"]
  return Math.round(((steps.indexOf(stage) + 1) / steps.length) * 100)
}

/** The stage as a small coloured pill */
function StagePill({ stage }: { stage: SeekerStage }) {
  const t = useT()
  const tone =
    stage === "accepted"
      ? "bg-emerald-50 text-emerald-800"
      : stage === "rejected"
        ? "bg-red-50 text-red-700"
        : stage === "interview"
          ? "bg-amber-50 text-amber-800"
          : "bg-muted text-muted-foreground"
  return <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", tone)}>{t(`applications.stages.${stage}`)}</span>
}
