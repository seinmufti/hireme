"use client"

import Link from "next/link"
import { SparklesIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { useT } from "@/i18n/provider"

/** Job seekers whose CV has nothing to match on yet: why no match shows on the jobs, and where to fix it. */
export function CompleteCvNudge() {
  const t = useT()
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-soft px-5 py-4">
      <SparklesIcon className="size-5 shrink-0 text-primary" />
      <p className="min-w-48 flex-1 text-sm font-medium">{t("jobs.completeCv")}</p>
      <Link href="/overview?edit=1" className={buttonVariants({ className: "rounded-full px-4" })}>
        {t("jobs.completeCvAction")}
      </Link>
    </div>
  )
}
