"use client"

import { RateEmployerButton } from "@/components/reviews/employer-reviews"
import { PageHeader } from "@/components/page-header"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useI18n, useLocationLabel, useT, useTimeAgo } from "@/i18n/provider"
import { SEEKER_STAGES, STAGE_BG, seekerStage, type SeekerStage } from "@/lib/application-stage"
import { takesApplications } from "@/lib/jobs"
import { useStore } from "@/lib/store"
import { useRoleGuard } from "@/lib/use-role-guard"
import { cn } from "@/lib/utils"

// A job seeker's applications: how many are at each stage (a tile per stage, which also filters the list),
// then each application with its progress, like tracking a parcel. The stage follows what the employer does
// (see seekerStage).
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
  // The tile picked (null: all of them)
  const [only, setOnly] = useState<SeekerStage | null>(null)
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
  const shown = only ? applications.filter((x) => x.stage === only) : applications

  return (
    // The applications, and on wide screens the Actions card on the right (as on the other tabs)
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start lg:gap-6">
    <div className="min-w-0 space-y-5">
      <PageHeader
        title={t("applications.myTitle")}
        actions={
        /* Show one stage: every stage, with how many are at it (the tiles below do the same) */
        (
          <Select value={only ?? "all"} onValueChange={(v) => setOnly(!v || v === "all" ? null : (v as SeekerStage))}>
            <SelectTrigger className="h-9 w-48 border-white text-foreground" aria-label={t("applications.filter")}>
              <SelectValue>
                {(v: string) => (v === "all" ? `${t("applications.allStages")} (${applications.length})` : `${t(`applications.stages.${v as SeekerStage}`)} (${applications.filter((x) => x.stage === v).length})`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("applications.allStages")} ({applications.length})</SelectItem>
              {SEEKER_STAGES.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {t(`applications.stages.${stage}`)} ({applications.filter((x) => x.stage === stage).length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />

      {mine.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card py-16 text-center">
          <p className="font-medium">{t("applications.none")}</p>
          <Link href="/jobs" className={cn(buttonVariants(), "mt-4")}>
            {t("applications.findJobs")}
          </Link>
        </div>
      ) : (
        <>
          {/* The summary: in all, then at each stage. A tile shows just those below; picking it again shows all.
              Each stage in its own colour (see TILE); the picked one has a ring around it, empty ones are paler */}
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-8">
            {[null, ...SEEKER_STAGES].map((stage) => {
              const count = stage ? applications.filter((x) => x.stage === stage).length : applications.length
              const picked = only === stage
              return (
                <button
                  key={stage ?? "total"}
                  type="button"
                  onClick={() => setOnly(picked || !stage ? null : stage)}
                  aria-pressed={picked}
                  className={cn(
                    "rounded-xl px-2 py-2 text-start shadow-sm transition hover:brightness-95 sm:px-3 sm:py-2.5",
                    TILE[stage ?? "total"],
                    picked && "ring-2 ring-foreground/70 ring-offset-2",
                    count === 0 && stage && "opacity-60"
                  )}
                >
                  <span className="block text-[11px] leading-tight break-words opacity-80 sm:text-xs">{stage ? t(`applications.stages.${stage}`) : t("applications.total")}</span>
                  <span className="text-xl font-semibold tabular-nums">
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-xl border bg-card px-5 py-8 text-center text-sm text-muted-foreground">{applications.length ? t("applications.noMatch") : t("applications.noActive")}</p>
          ) : (
            <ul className="space-y-3">
              {shown.map(({ application, job, stage, thread, number }) => (
                <li key={application.id} className="rounded-xl border bg-card p-4 sm:p-5">
                  {/* One row: the job on the left (with Withdraw and the conversation), how far it got on the right
                      (stacked on smaller screens) */}
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
                  <div className="min-w-0 lg:w-80 lg:shrink-0">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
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
                        {/* When they applied, under the company (the same place on every card) */}
                        <p className="text-xs text-muted-foreground">
                          {t("applications.appliedAgo", { time: timeAgo(application.createdAt) })}
                          {!takesApplications(job) && ` · ${t("applications.jobClosed")}`}
                        </p>
                      </div>
                    </div>
                  </div>

                  </div>
                  <div className="min-w-0 flex-1">
                    <ApplicationProgress stage={stage} application={application} thread={thread} className="mt-0" />
                  </div>
                  </div>

                  {/* Not selected: the employer's reason */}
                  {stage === "rejected" && application.rejectionReason && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                      <p className="text-xs font-medium">{t("applications.rejectionReason")}</p>
                      <p className="mt-0.5 whitespace-pre-line">{application.rejectionReason}</p>
                    </div>
                  )}

                  {/* At the bottom, spread out: Withdraw at any point until it's decided against them (asks first, in a
                      window), the conversation once the employer wrote, and rating the employer (only they see it) */}
                  <p className="mt-4 flex flex-wrap items-center justify-evenly gap-x-4 gap-y-2 border-t pt-3 text-sm">
                    {stage !== "rejected" && (
                      <button type="button" className="text-blue-700 underline underline-offset-4 hover:text-blue-800" onClick={() => setWithdrawing(application.id)}>
                        {t("applications.withdrawShort")}
                      </button>
                    )}
                    {thread && (
                      <Link href={`/inbox/${thread.id}`} className="text-blue-700 underline underline-offset-4 hover:text-blue-800">
                        {t("applications.openConversation")}
                      </Link>
                    )}
                    <RateEmployerButton employerId={job.employerId} company={job.company} />
                  </p>
                </li>
              ))}
            </ul>
          )}

          {/* Withdrawn applications, kept for their own record */}
          {archived.length > 0 && (
            <section className="rounded-xl border bg-card">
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
                    <li key={application.id} className="rounded-xl border p-4 sm:p-5">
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
    </div>
    <div className="no-scrollbar hidden lg:sticky lg:top-[calc(5.5rem+1px)] lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
      <div className="space-y-4">
        {/* Open jobs like the ones they applied to, that they haven't applied to yet */}
        <RelatedJobs basis={appliedJobs} exclude={appliedIds} talent={talent} />
      </div>
    </div>
    </div>
  )
}

/** The summary tiles' colours: in all, then each stage */
const TILE: Record<string, string> = {
  total: "bg-gray-700 text-white",
  ...Object.fromEntries(Object.entries(STAGE_BG).map(([stage, bg]) => [stage, `${bg} text-white`])),
}
