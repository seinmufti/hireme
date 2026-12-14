"use client"

import { SeekerProfile } from "@/components/profile/seeker-profile"
import { useRoleGuard } from "@/lib/use-role-guard"

// A job seeker's Profile tab (Redefined): their whole CV as one calm card. Its buttons are under the name (the CV,
// Viewers, Settings); Edit on any part opens the form for it in a panel.
export function OverviewView() {
  const account = useRoleGuard(["SEEKER"])
  if (!account) return null
  // Keyed so switching accounts resets the form
  return <SeekerProfile key={account.id} user={account} embedded />
}
