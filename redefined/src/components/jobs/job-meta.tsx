"use client"

import { BanknoteIcon, BriefcaseIcon, Building2Icon, CalendarClockIcon, ClockIcon, GlobeIcon, GraduationCapIcon, HistoryIcon, UserIcon, CakeIcon, LaptopIcon, MapPinIcon, TagIcon } from "lucide-react"
import { useJobCompany } from "@/components/jobs/job-company"
import { useExactDate, useI18n, useLocationLabel, useTimeAgo, useValueLabel } from "@/i18n/provider"
import { daysLeft } from "@/lib/jobs"
import { formatMoney, formatRange } from "@/lib/salary"
import type { Job, Salary } from "@/lib/types"

export type JobFact = "company" | "location" | "salary" | "contract" | "category" | "education" | "gender" | "age" | "experience" | "posted" | "deadline"

/** "$1,500–2,200 a month", "From 400,000 IQD a month", "Up to $6,000 a month"; "" when there's no salary. */
export function useSalaryLabel() {
  const { t } = useI18n()
  return (s: Salary | null | undefined) => {
    if (!s || (!s.min && !s.max)) return ""
    const range = formatRange(s)
    if (range) return t("jobs.salaryMonthly", { amount: range })
    return s.min ? t("jobs.salaryFrom", { amount: formatMoney(s.min, s.currency) }) : t("jobs.salaryUpTo", { amount: formatMoney(s.max!, s.currency) })
  }
}

/** Company, location, contract type, category and when it was posted, in the current language. */
/** "Apply by 20 Nov 2026 · 31 days left", "Last day to apply: today" or "Applications closed". */
export function useDeadlineLabel() {
  const { t, locale } = useI18n()
  return (job: Job) => {
    const left = daysLeft(job)
    if (left === null) return ""
    if (left < 0) return t("jobs.deadlinePassed")
    if (left === 0) return t("jobs.lastDay")
    const [y, m, d] = job.deadline.split("-").map(Number)
    const date = new Date(y, m - 1, d).toLocaleDateString(locale === "en" ? "en-GB" : locale, { day: "numeric", month: "short", year: "numeric" })
    return `${t("jobs.applyBy", { date })} · ${left === 1 ? t("jobs.dayLeft") : t("jobs.daysLeft", { count: left })}`
  }
}

export function useJobFacts() {
  const { t } = useI18n()
  const deadline = useDeadlineLabel()
  const timeAgo = useTimeAgo()
  const locationLabel = useLocationLabel()
  const salary = useSalaryLabel()
  const label = useValueLabel()
  const exact = useExactDate()
  const company = useJobCompany()
  // The ages the job is for: a range, a lowest or a highest age ("" when it doesn't matter)
  const ageRange = (job: Job) => {
    const min = job.requirements?.ageMin ?? null
    const max = job.requirements?.ageMax ?? null
    if (min !== null && max !== null) return t("jobs.ageRange", { min, max })
    if (min !== null) return t("jobs.ageAtLeast", { min })
    if (max !== null) return t("jobs.ageUpTo", { max })
    return ""
  }
  return (job: Job): { key: JobFact; icon: typeof ClockIcon; label: string; value: string; hint?: string }[] => [
    { key: "company" as JobFact, icon: Building2Icon, label: t("jobs.factCompany"), value: company(job) },
    {
      key: "location" as JobFact,
      icon: job.location.remote ? LaptopIcon : job.location.international ? GlobeIcon : MapPinIcon,
      label: t("jobs.factLocation"),
      value: locationLabel(job.location),
    },
    { key: "salary" as JobFact, icon: BanknoteIcon, label: t("jobs.factSalary"), value: salary(job.salary) },
    { key: "contract" as JobFact, icon: BriefcaseIcon, label: t("jobs.factContract"), value: label(job.contractType) },
    { key: "category" as JobFact, icon: TagIcon, label: t("jobs.factCategory"), value: job.category },
    {
      key: "education" as JobFact,
      icon: GraduationCapIcon,
      label: t("jobs.factEducation"),
      value: [job.education, ...(job.moreEducation ?? [])]
        .map((e) => [label(e?.level ?? ""), e?.field].filter(Boolean).join(" · "))
        .filter(Boolean)
        .join(" / "),
    },
    { key: "gender" as JobFact, icon: UserIcon, label: t("jobs.factGender"), value: label(job.requirements?.gender ?? "") },
    { key: "age" as JobFact, icon: CakeIcon, label: t("jobs.factAge"), value: ageRange(job) },
    {
      key: "experience" as JobFact,
      icon: HistoryIcon,
      label: t("jobs.factExperience"),
      value: job.requirements?.experienceYears ? t("jobs.experienceAtLeast", { count: job.requirements.experienceYears }) : "",
    },
    { key: "posted" as JobFact, icon: ClockIcon, label: t("jobs.factPosted"), value: t("jobs.posted", { time: timeAgo(job.createdAt) }), hint: exact(job.createdAt) },
    { key: "deadline" as JobFact, icon: CalendarClockIcon, label: t("jobs.factDeadline"), value: deadline(job) },
  ].filter((f) => f.value)
}

/** The description as written: lines starting with "-" or "•" become bullet points, the rest paragraphs. */
export function JobDescription({ text }: { text: string }) {
  const blocks: { bullets: boolean; lines: string[] }[] = []
  for (const raw of text.split("\n")) {
    const line = raw.trim()
    if (!line) {
      blocks.push({ bullets: false, lines: [] })
      continue
    }
    const bullet = /^[-•*]\s+/.test(line)
    const last = blocks[blocks.length - 1]
    const content = line.replace(/^[-•*]\s+/, "")
    if (last && last.bullets === bullet && last.lines.length) last.lines.push(content)
    else blocks.push({ bullets: bullet, lines: [content] })
  }
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {blocks
        .filter((b) => b.lines.length)
        .map((b, i) =>
          b.bullets ? (
            <ul key={i} className="list-disc space-y-1 ps-5">
              {b.lines.map((l, j) => (
                <li key={j}>{l}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.lines.join(" ")}</p>
          )
        )}
    </div>
  )
}
