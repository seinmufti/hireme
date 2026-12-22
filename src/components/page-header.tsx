import { cn } from "@/lib/utils"

/**
 * The top of a page: its title (and a line under it) on a soft pomegranate banner (the brand colour at 30%, like
 * Home's Jobs search), with the page's buttons on the right. With `toolbar`, the banner carries on right under it
 * (put PAGE_TOOLBAR on that part): search, filters, sort, in white.
 * Then the page's contents.
 */
export function PageHeader({
  title,
  subtitle,
  leading,
  actions,
  toolbar = false,
  className,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** Before the title, e.g. the company's logo */
  leading?: React.ReactNode
  /** On the right: buttons and links (use ON_BANNER for them) */
  actions?: React.ReactNode
  /** A white band (PAGE_TOOLBAR) comes right under it */
  toolbar?: boolean
  className?: string
}) {
  return (
    <header
      className={cn(
        "relative overflow-hidden border border-primary/30 bg-primary/30 px-5 py-5 text-foreground sm:px-6",
        toolbar ? "mb-0! rounded-t-2xl border-b-0" : "rounded-2xl",
        className
      )}
    >
      <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-4">
          {leading}
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
            {subtitle && <div className="mt-0.5 text-sm text-foreground">{subtitle}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** The rest of the banner right under a PageHeader (with `toolbar`): search, filters and sort. The same colour, but
 *  solid (it may stay at the top while the page scrolls under it) */
export const PAGE_TOOLBAR =
  "mt-0! rounded-b-2xl border border-t-0 border-primary/30 bg-[color-mix(in_oklab,var(--color-primary)_30%,var(--color-background))] px-5 pt-1 pb-4 sm:px-6"

/** A button or link on the banner: the brand colour, like Home's Search */
export const ON_BANNER = ""
/** A quieter one beside it: white with an outline */
export const ON_BANNER_QUIET = "bg-white"
