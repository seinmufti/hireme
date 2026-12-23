"use client"

import Link from "next/link"
import { BriefcaseIcon, Building2Icon, HomeIcon, MailIcon, SendIcon, UserIcon, UsersIcon } from "lucide-react"
import { BottomNav } from "@/components/bottom-nav"
import { GlobalSearch } from "@/components/global-search"
import { DevTools } from "@/components/dev-tools"
import { UserMenu } from "@/components/user-menu"
import { confetti } from "@/lib/confetti"
import { IS_DEMO } from "@/lib/mode"
import { homeFor, postsJobs } from "@/lib/options"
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
  const canMessage = !!user && (user.role === "SEEKER" || postsJobs(user.role))
  const unread = useStore((s) => (user && canMessage ? unreadCountFor(s, user.id) : 0))
  const role = user?.role

  const homeHref = role ? homeFor(role) : "/login"

  const home = { href: "/home", label: t("nav.home"), icon: HomeIcon }
  // The whole CV (view and edit), with stats, notifications and actions around it
  const overview = { href: "/overview", label: t("nav.profile"), icon: UserIcon }
  const jobs = { href: "/jobs", label: t("nav.jobs"), icon: BriefcaseIcon }
  // The jobs an employer or recruiter published (employers don't search jobs)
  const myJobs = { href: "/jobs/mine", label: t("jobs.myPosts"), icon: BriefcaseIcon }
  // The list of all companies is for recruiters only; everyone can still open a company from its jobs
  // The jobs a job seeker applied to
  const applications = { href: "/jobs/applied", label: t("nav.applications"), icon: SendIcon }
  const companies = { href: "/companies", label: t("nav.companies"), icon: Building2Icon }
  const pool = { href: "/pool", label: t("nav.pool"), icon: UsersIcon }
  const profile = { href: "/profile", label: t("nav.profile"), icon: UserIcon }
  const inbox: NavLink = { href: "/inbox", label: t("nav.inbox"), icon: MailIcon, badge: unread }
  const links: NavLink[] =
    role === "EMPLOYER"
      ? [pool, myJobs, profile]
      : role === "RECRUITER"
        ? [pool, jobs, myJobs, companies, profile]
        : role === "SEEKER"
          ? [home, jobs, applications, overview]
          : role === "GUEST"
            ? [jobs]
            : []
  // Phones: the inbox is a tab of its own, before the profile. Recruiters have the most tabs, so their profile stays
  // in the menu under their picture
  const tabs = canMessage ? [...links.slice(0, -1), inbox, ...(role === "RECRUITER" ? [] : links.slice(-1))] : links

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        {/* Follows the language: logo on the left in English, on the right in Arabic and Kurdish. The tabs sit in the middle. */}
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6 lg:px-8">
          {/* The logo: the home page, with confetti in its colours falling over it (about 2 seconds) */}
          <Link
            href={homeHref}
            title={t("nav.home")}
            className="flex shrink-0 items-center gap-2.5"
            onClick={(e) => {
              // Opening it in a new tab works as usual
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
              const box = e.currentTarget.querySelector("img")?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect()
              confetti(box.left + box.width / 2, box.top + box.height / 2)
              // Already home: back to its top
              if (window.location.pathname.endsWith(homeHref)) window.scrollTo({ top: 0, behavior: "smooth" })
            }}
          >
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
              {canMessage && <InboxButton unread={unread} />}
              {/* New jobs that match, and news about applications */}
              {canMessage && <NotificationBell />}
              {/* Their picture: its menu has Messages (with how many are unread), their Profile, the tabs, the CV
                  builder, the language, Settings and Sign out (guests: Sign in) */}
              <UserMenu user={user} links={links} unread={unread} canMessage={canMessage} />
            </div>
          )}
        </div>
      </header>
      {/* Room at the bottom for the Dev tools button (and, on smaller screens, the tab bar) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[calc(10rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pt-10 lg:pb-[calc(6rem+env(safe-area-inset-bottom))]">{children}</main>
      <BottomNav links={tabs} />
      {/* Demo accounts and the Premium crown */}
      {IS_DEMO && <DevTools user={user} />}
    </>
  )
}


/** Wide screens: the inbox beside the bell, with how many messages are unread (smaller screens have it in the tab bar). */
function InboxButton({ unread }: { unread: number }) {
  const { t } = useI18n()
  return (
    <Link href="/inbox" aria-label={t("nav.inbox")} title={t("nav.inbox")} className="relative hidden size-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground lg:flex">
      <MailIcon className="size-5" />
      {unread > 0 && (
        <span className="absolute -top-0.5 -end-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground">{unread > 9 ? "9+" : unread}</span>
      )}
    </Link>
  )
}
