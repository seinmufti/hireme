import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { WebsiteView } from "@/components/website/website-view"
import { IS_DEMO } from "@/lib/mode"

export const metadata: Metadata = {
  title: "HireMe · Website",
  description: "HireMe connects job seekers and employers in Iraq: build your CV, find the right jobs and talk to employers directly.",
}

// HireMe's public website: what it is, our mission and vision, and how to reach us. No sign-in needed.
// The official app only; the demo has none.
export default function WebsitePage() {
  if (IS_DEMO) notFound()
  return <WebsiteView />
}
