"use client"

import { canMatch, type MatchableTalent } from "@/lib/matching"
import { useStore } from "@/lib/store"
import type { Talent } from "@/lib/types"

/** The signed-in job seeker's portfolio, for matching them with jobs. Null for other roles, and while the CV has nothing to match on. */
export function useMyTalent(): (Talent & MatchableTalent) | null {
  return useStore((s) => {
    const me = s.users.find((u) => u.id === s.currentUserId)
    const talent = me?.role === "SEEKER" ? s.talents.find((t) => t.userId === me.id) : undefined
    return talent && canMatch(talent) ? talent : null
  })
}
