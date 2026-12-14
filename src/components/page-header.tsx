import { cn } from "@/lib/utils"

/**
 * The top of a page: its title (and a line under it) on a pomegranate banner, with the page's buttons on the right.
 * With `toolbar`, a white band follows right under it (put PAGE_TOOLBAR on that band): search, filters, sort.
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
        "relative overflow-hidden bg-primary px-5 py-5 text-primary-foreground shadow-sm sm:px-6",
        toolbar ? "mb-0! rounded-t-2xl" : "rounded-2xl",
        className
      )}
    >
      {/* A soft light from the top right, so the colour isn't flat */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_12rem_at_100%_0%,rgb(255_255_255/0.14),transparent_60%)]" />
      <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-4">
          {leading}
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
            {subtitle && <div className="mt-0.5 text-sm text-white/80">{subtitle}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** The white band right under a PageHeader (with `toolbar`): search, filters and sort */
export const PAGE_TOOLBAR = "mt-0! rounded-b-2xl border border-t-0 bg-white px-5 py-3 shadow-sm sm:px-6"

/** A button or link on the banner: white, with the banner's colour for its text */
export const ON_BANNER = "border-white bg-white text-primary hover:bg-white/90 hover:text-primary"
/** A quieter one beside it: see-through with a white outline */
export const ON_BANNER_QUIET = "border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white"
