import { LOGO_URL } from "@/components/logo"
import { cn } from "@/lib/utils"

/**
 * The slim pomegranate banner at the top of a page: its title, a line under it, its buttons, and what goes with them (a search).
 * Everything inside turns light by itself (see .pomegranate in globals.css); put a white field in it with `paper`.
 */
export function PageBanner({ title, subtitle, actions, children, className }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("pomegranate relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl px-4 py-3 shadow-sm sm:px-5", className)}>
      <BannerLogo />
      <div className="relative min-w-0">
        <h1 className="text-lg leading-snug font-semibold tracking-tight break-words">{title}</h1>
        {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
      </div>
      {actions && <div className="relative flex flex-wrap items-center gap-2">{actions}</div>}
      {/* Beside the title; under it on phones */}
      {children && <div className="relative w-full sm:w-auto sm:max-w-xl sm:flex-1">{children}</div>}
    </header>
  )
}

/** The logo's figure in faint white, cut off by the banner's end */
export function BannerLogo() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_URL} alt="" className="absolute -end-8 top-1/2 h-[170%] max-h-96 w-auto -translate-y-1/2 opacity-10 brightness-0 invert" />
    </div>
  )
}
