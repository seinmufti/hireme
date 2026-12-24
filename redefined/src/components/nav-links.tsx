"use client"

import type { ComponentType } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

/** The link for the current page: the longest match, so /jobs/applied lights up Applications, not Jobs. Posting a job is part of My jobs. */
export const activeHref = (pathname: string, links: NavLink[]) =>
  links
    .filter((l) => (pathname === "/jobs/new" && l.href === "/jobs/mine") || pathname === l.href || pathname.startsWith(l.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

export type NavLink = { href: string; label: string; icon: ComponentType<{ className?: string }>; badge?: number }

/** Laptops and desktops: the links as soft pills in the middle of the top bar. Smaller screens get them at the bottom (BottomNav). */
export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname()
  return (
    <nav className="flex items-center gap-1 rounded-full bg-muted/70 p-1">
      {links.map((l) => {
        const active = l.href === activeHref(pathname, links)
        return (
          <Link
            key={l.href}
            href={l.href}
            // The whole page loads in the background, so switching tabs is instant
            prefetch
            // Already on this tab: back to the top of the page
            onClick={() => active && window.scrollTo({ top: 0, behavior: "smooth" })}
            className={cn(
              "flex h-9 items-center gap-2 rounded-full px-4 whitespace-nowrap text-sm font-medium transition-colors",
              active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {l.label}
            {!!l.badge && (
              <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold", active ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground")}>
                {l.badge}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
