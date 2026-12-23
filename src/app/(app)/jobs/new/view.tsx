"use client"

import { PageHeader } from "@/components/page-header"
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
  const fromId = useSearchParams().get("from")
  const from = useStore((s) => s.jobs.find((j) => j.id === fromId && j.employerId === s.currentUserId))
  if (!viewer) return null
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader title={t("jobs.postJob")} subtitle={viewer.role === "RECRUITER" ? t("jobs.postingAsHireMe") : t("jobs.postingFor", { company: viewer.company })} />
      <JobForm key={from?.id ?? "new"} from={from} />
    </div>
  )
}
