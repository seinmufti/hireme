"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { JobForm } from "@/components/jobs/job-form"
import { useStore } from "@/lib/store"
import { useT } from "@/i18n/provider"
import { POSTERS } from "@/lib/options"
import { useRoleGuard } from "@/lib/use-role-guard"

export function NewJobView() {
  const viewer = useRoleGuard(POSTERS)
  const t = useT()
  // "Duplicate" on My job posts: /jobs/new?from=<job id>, one of this employer's own jobs
  const params = useSearchParams()
  const fromId = params.get("from")
  const from = useStore((s) => s.jobs.find((j) => j.id === fromId && j.employerId === s.currentUserId))
  // "Post for this company" (recruiters, on Companies): /jobs/new?company=<employer id>
  const companyId = params.get("company")
  const company = useStore((s) => s.users.find((u) => u.id === companyId && u.role === "EMPLOYER")?.company)
  const first = useStore((s) => !s.jobs.some((j) => j.employerId === s.currentUserId))
  // Decided when the page opens, so posting the first one doesn't change the heading on the way out
  const [firstPost] = useState(first)
  if (!viewer) return null
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{firstPost ? t("jobs.firstPost") : t("jobs.postJob")}</h1>
        <p className="text-sm text-muted-foreground">
          {viewer.role === "RECRUITER" ? t("jobs.postingAsHireMe") : t("jobs.postingFor", { company: viewer.company })}
        </p>
      </div>
      <JobForm key={from?.id ?? "new"} from={from} forCompany={viewer.role === "RECRUITER" ? company : undefined} />
    </div>
  )
}
