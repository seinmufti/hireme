"use client"

import { CompanyLink } from "@/components/company-link"
import { CompanyLogo } from "@/components/company-logo"
import { Logo } from "@/components/logo"
import { useT } from "@/i18n/provider"
import { HIREME } from "@/lib/jobs"
import type { Job } from "@/lib/types"
import { cn } from "@/lib/utils"

// Who a job is from. Jobs posted by HireMe's recruiters are "HireMe", or "Company (published by HireMe)" when the
// company is named; that company has no account, so there's no page to open and no logo of its own.

type FromJob = Pick<Job, "employerId" | "company" | "viaHireMe">

/** "Company", "HireMe" or "Company (published by HireMe)" */
export function useJobCompany() {
  const t = useT()
  return (job: FromJob) => (job.viaHireMe && job.company !== HIREME ? t("jobs.publishedByHireMe", { company: job.company }) : job.company)
}

/** The company's name; opens its page (unless `link` is false, or HireMe posted the job). */
export function JobCompanyName({ job, className, link = true }: { job: FromJob; className?: string; link?: boolean }) {
  const label = useJobCompany()(job)
  if (!link || job.viaHireMe) return <span className={className}>{label}</span>
  return (
    <CompanyLink employerId={job.employerId} className={className}>
      {label}
    </CompanyLink>
  )
}

/** The company's logo; HireMe's own when no company is named, the initials when one is. */
export function JobCompanyLogo({ job, size, link = true }: { job: FromJob; size: number; link?: boolean }) {
  if (job.viaHireMe) return job.company === HIREME ? <HireMeLogo size={size} /> : <CompanyLogo name={job.company} size={size} />
  const logo = <CompanyLogo employerId={job.employerId} name={job.company} size={size} />
  return link ? (
    <CompanyLink employerId={job.employerId} label={job.company} className="shrink-0">
      {logo}
    </CompanyLink>
  ) : (
    logo
  )
}

/** HireMe's logo in the same box as a company's */
export function HireMeLogo({ size, className }: { size: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg border bg-white p-0.5", className)} style={{ width: size, height: size }}>
      <Logo size={Math.round(size * 0.85)} />
    </span>
  )
}
