"use client"

import Link from "next/link"
import { BriefcaseIcon, Building2Icon, HomeIcon, SendIcon, UserIcon, UsersIcon } from "lucide-react"
import { BottomNav } from "@/components/bottom-nav"
import { GlobalSearch } from "@/components/global-search"
import { DevTools } from "@/components/dev-tools"
import { UserMenu } from "@/components/user-menu"
import { IS_DEMO } from "@/lib/mode"
import { homeFor } from "@/lib/options"
import { Logo } from "@/components/logo"
import { NavLinks, type NavLink } from "@/components/nav-links"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { StoreGate } from "@/components/store-gate"
import { useI18n } from "@/i18n/provider"
import { unreadCountFor, useCurrentUser, useStore } from "@/lib/store"
import { BrandName } from "@/components/brand-name"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <StoreGate>
      <Shell>{children}</Shell>
    </StoreGate>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const user = useCurrentUser()
  const unread = useStore((s) => (user && (user.role === "SEEKER" || user.role === "EMPLOYER") ? unreadCountFor(s, user.id) : 0))
  const role = user?.role

  const home = { href: "/home", label: t("nav.home"), icon: HomeIcon }
  // The whole CV (view and edit), with stats, notifications and actions around it
  const overview = { href: "/overview", label: t("nav.profile"), icon: UserIcon }
  const jobs = { href: "/jobs", label: t("nav.jobs"), icon: BriefcaseIcon }
  // Employers don't search jobs; their tab is the jobs they published
  const myJobs = { href: "/jobs/mine", label: t("nav.publishedJobs"), icon: BriefcaseIcon }
  // The list of all companies is for recruiters only; everyone can still open a company from its jobs
  // The jobs a job seeker applied to
  const applications = { href: "/jobs/applied", label: t("nav.applications"), icon: SendIcon }
  const companies = { href: "/companies", label: t("nav.companies"), icon: Building2Icon }
  const pool = { href: "/pool", label: t("nav.pool"), icon: UsersIcon }
  const profile = { href: "/profile", label: t("nav.profile"), icon: UserIcon }
  const links: NavLink[] =
    role === "EMPLOYER"
      ? [pool, myJobs, profile]
      : role === "RECRUITER"
        ? [pool, jobs, companies, profile]
        : role === "SEEKER"
          ? [home, jobs, overview, applications]
          : role === "GUEST"
            ? [jobs]
            : []

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        {/* Follows the language: logo on the left in English, on the right in Arabic and Kurdish. The tabs sit in the middle. */}
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6 lg:px-8">
          <Link href={role ? homeFor(role) : "/login"} title={t("nav.home")} className="flex shrink-0 items-center gap-2.5">
            <Logo size={32} />
            <BrandName className="text-lg font-semibold tracking-tight" />
          </Link>
          {/* Smaller screens: the links are in the bar at the bottom */}
          <div className="hidden items-center justify-center lg:flex">
            <NavLinks links={links} />
          </div>
          {user && (
            <div className="ms-auto flex items-center justify-end gap-1 sm:gap-2">
              <GlobalSearch user={user} />
              {/* New jobs that match, and news about applications */}
              {(role === "SEEKER" || role === "EMPLOYER") && <NotificationBell />}
              {/* Their picture: its menu has Messages (with how many are unread), their Profile, the tabs, the CV
                  builder, the language, Settings and Sign out (guests: Sign in) */}
              <UserMenu user={user} links={links} unread={unread} canMessage={role === "SEEKER" || role === "EMPLOYER"} />
            </div>
          )}
        </div>
      </header>
      {/* Room at the bottom for the Dev tools button (and, on smaller screens, the tab bar) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[calc(10rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pt-10 lg:pb-[calc(6rem+env(safe-area-inset-bottom))]">{children}</main>
      <BottomNav links={links} />
      {/* Demo accounts and the Premium crown */}
      {IS_DEMO && <DevTools user={user} />}
    </>
  )
}

