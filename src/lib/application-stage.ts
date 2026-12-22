import type { Application, Conversation, Job } from "@/lib/types"

/**
 * Where an application stands, as the job seeker sees it (their Applications board), from what the
 * employer did: set a status, opened the CV (viewedAt) or messaged them about it.
 */
export const SEEKER_STAGES = ["pending", "viewed", "shortlisted", "contacted", "interview", "accepted", "rejected"] as const
export type SeekerStage = (typeof SEEKER_STAGES)[number]

/** Each stage's colour (the summary tiles on My applications and the steps of an application's progress) */
export const STAGE_BG: Record<SeekerStage, string> = {
  pending: "bg-blue-600",
  viewed: "bg-gray-400",
  shortlisted: "bg-orange-500",
  contacted: "bg-blue-950",
  interview: "bg-indigo-600",
  accepted: "bg-emerald-600",
  rejected: "bg-red-600",
}
/** The same colours as a ring (the step an application is at now) */
export const STAGE_BORDER: Record<SeekerStage, string> = {
  pending: "border-blue-600",
  viewed: "border-gray-400",
  shortlisted: "border-orange-500",
  contacted: "border-blue-950",
  interview: "border-indigo-600",
  accepted: "border-emerald-600",
  rejected: "border-red-600",
}

export function seekerStage(application: Application, job: Pick<Job, "id" | "employerId"> | undefined, conversations: Conversation[]): SeekerStage {
  const status = application.status
  if (status === "Not selected") return "rejected"
  if (status === "Accepted") return "accepted"
  if (status === "Interview") return "interview"
  // The employer wrote to them about this job (or, in older conversations without a job, at all)
  const messaged =
    !!job &&
    conversations.some((c) => c.employerId === job.employerId && c.seekerId === application.seekerId && (!c.jobId || c.jobId === job.id))
  if (status === "Contacted" || messaged) return "contacted"
  if (status === "Shortlisted") return "shortlisted"
  if (application.viewedAt) return "viewed"
  return "pending"
}
