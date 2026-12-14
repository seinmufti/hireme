"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FilePenLineIcon, LogInIcon, LogOutIcon, MessageCircleIcon, SettingsIcon, UserIcon } from "lucide-react"
import { LOCALE_NAMES, LOCALES, saveLocale, type Locale } from "@/i18n/locales"
import { useI18n } from "@/i18n/provider"
import { cn } from "@/lib/utils"
import { ProfilePhoto } from "@/components/cv/photo"
import type { NavLink } from "@/components/nav-links"
import { signOut } from "@/components/real-screens"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useT } from "@/i18n/provider"
import { useBackend } from "@/lib/real-sync"
import type { User } from "@/lib/types"

/**
 * The signed-in user's picture at the end of the top bar. Its menu: who they are, their Profile, every tab, the CV
 * builder (job seekers), Settings and Sign out. Guests get a plain person icon, with the tabs and Sign in.
 */
export function UserMenu({ user, links, unread = 0, canMessage }: { user: User; links: NavLink[]; unread?: number; canMessage?: boolean }) {
  const t = useT()
  const { locale } = useI18n()
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  // The language, from the menu (the server renders the page again in it)
  const chooseLocale = (next: Locale) => {
    if (next === locale) return
    saveLocale(next)
    startTransition(() => router.refresh())
  }
  const guest = user.role === "GUEST"
  const isSeeker = user.role === "SEEKER"
  // The real version's sign-in email; the demo's accounts have their own
  const email = useBackend((s) => s.email) || user.loginEmail || user.email
  // Profile first (job seekers' is their Profile tab), then the other tabs
  const profileHref = isSeeker ? "/overview" : "/profile"
  const tabs = links.filter((l) => l.href !== profileHref)
  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm hover:bg-muted"
  const close = () => setOpen(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<button type="button" className="shrink-0 rounded-full ring-offset-2 transition hover:ring-2 hover:ring-primary/30 focus-visible:ring-2 focus-visible:ring-ring" />}
        aria-label={guest ? t("nav.signIn") : user.name}
        title={guest ? t("nav.signIn") : user.name}
      >
        {guest ? (
          <span className="flex size-8 items-center justify-center rounded-full border bg-muted text-muted-foreground">
            <UserIcon className="size-4" />
          </span>
        ) : (
          <span className="relative block">
            <ProfilePhoto photoId={user.photoId} name={user.name} color={user.avatarColor} size={34} />
            {unread > 0 && <span className="absolute -top-0.5 -end-0.5 size-3 rounded-full border-2 border-background bg-primary" aria-hidden />}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-0 p-0">
        {!guest && (
          <div className="flex items-center gap-3 border-b p-3">
            <ProfilePhoto photoId={user.photoId} name={user.name} color={user.avatarColor} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
            </div>
          </div>
        )}
        <nav className="border-b p-1.5">
          {canMessage && (
            <Link href="/inbox" onClick={close} className={item}>
              <MessageCircleIcon className="size-4 text-muted-foreground" /> {t("nav.inbox")}
              {unread > 0 && <span className="ms-auto rounded-full bg-primary px-1.5 text-[11px] leading-5 font-semibold text-primary-foreground tabular-nums">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          )}
          {!guest && (
            <Link href={profileHref} onClick={close} className={item}>
              <UserIcon className="size-4 text-muted-foreground" /> {t("nav.profile")}
            </Link>
          )}
          {tabs.map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className={item}>
              <l.icon className="size-4 text-muted-foreground" /> {l.label}
            </Link>
          ))}
          {/* Job seekers: straight into editing their CV */}
          {isSeeker && (
            <Link href="/overview?edit=1" onClick={close} className={item}>
              <FilePenLineIcon className="size-4 text-muted-foreground" /> {t("nav.cvBuilder")}
            </Link>
          )}
          {!guest && (
            <Link href="/account" onClick={close} className={item}>
              <SettingsIcon className="size-4 text-muted-foreground" /> {t("nav.settings")}
            </Link>
          )}
        </nav>
        {/* The language: three small buttons */}
        <div className="flex gap-1 border-b p-2" role="radiogroup" aria-label={t("common.language")}>
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={l === locale}
              onClick={() => chooseLocale(l)}
              className={cn("flex-1 rounded-lg px-2 py-1.5 text-xs font-medium", l === locale ? "bg-brand-soft text-primary" : "text-muted-foreground hover:bg-muted")}
            >
              {LOCALE_NAMES[l]}
            </button>
          ))}
        </div>
        <div className="p-1.5">
          {guest ? (
            <Link href="/login" onClick={close} className={item}>
              <LogInIcon className="size-4 text-muted-foreground" /> {t("nav.signIn")}
            </Link>
          ) : (
            <button type="button" onClick={signOut} className={item}>
              <LogOutIcon className="size-4 text-muted-foreground" /> {t("auth.signOut")}
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
