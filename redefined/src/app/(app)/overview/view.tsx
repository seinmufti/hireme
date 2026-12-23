"use client"

import type { HomeTalent, HomeUser } from "@/components/home/home-data"
import { OverallPanel } from "@/components/home/overall-panel"
import { CvContents, SeekerProfile } from "@/components/profile/seeker-profile"
import { useI18n } from "@/i18n/provider"
import { useStore } from "@/lib/store"
import { useRoleGuard } from "@/lib/use-role-guard"

// Stays in view beside the CV, and scrolls on its own if it's taller than the window
const SIDE = "no-scrollbar lg:sticky lg:top-[5.5rem] lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-y-contain rounded-3xl"

// A job seeker's Profile tab (Redefined): Overall on the left, their whole CV as one calm card in the middle (its buttons
// under the name; Edit on any part opens the form for it in a panel), the CV's sections on the right.
export function OverviewView() {
  const { dir } = useI18n()
  const account = useRoleGuard(["SEEKER"])
  const user = account as HomeUser | null
  const talent = useStore((s) => (user ? s.talents.find((x) => x.userId === user.id) : undefined)) as HomeTalent | undefined
  if (!account || !user) return null
  return (
    // The cards keep their sides in every language; the text inside follows the language.
    // Phones and tablets: the CV, then Overall. Wide screens: Overall beside it, and with more room the sections too
    <div dir="ltr" className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:-mx-14 xl:grid-cols-[16rem_minmax(0,1fr)_16rem]">
      <div dir={dir} className={`order-2 lg:order-none ${SIDE}`}>
        <OverallPanel user={user} talent={talent ?? null} />
      </div>
      <div dir={dir} className="order-1 min-w-0 lg:order-none">
        {/* Keyed so switching accounts resets the form */}
        <SeekerProfile key={account.id} user={account} />
      </div>
      <div dir={dir} className={`hidden xl:block ${SIDE}`}>
        <CvContents />
      </div>
    </div>
  )
}
