"use client"

import { PageBanner } from "@/components/page-banner"
import { JobForm } from "@/components/jobs/job-form"
import { useT } from "@/i18n/provider"
import { useStore } from "@/lib/store"
import { POSTERS } from "@/lib/options"
import { useRoleGuard } from "@/lib/use-role-guard"
import { JobNotFound } from "../view"

// Only the employer or recruiter who posted a job can edit it
export function EditJobView({ id }: { id: string }) {
  const viewer = useRoleGuard(POSTERS)
  const t = useT()
  const job = useStore((s) => s.jobs.find((j) => j.id === id && j.employerId === viewer?.id)) ?? null
  if (!viewer) return null
  if (!job) return <JobNotFound />
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBanner title={t("jobs.editTitle")} subtitle={<bdi>{job.title}</bdi>} />
      <JobForm key={job.id} job={job} />
    </div>
  )
}
