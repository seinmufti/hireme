"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"
import { useT } from "@/i18n/provider"
import { cn } from "@/lib/utils"

/**
 * A panel that slides in over the page (Redefined): from the right on wider screens, the whole screen on phones.
 * Used for a job's details, an application's timeline, a CV section's form and the filters, so the page behind
 * stays where it was.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}) {
  const t = useT()
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/20 duration-200 supports-backdrop-filter:backdrop-blur-[2px] data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-card text-card-foreground outline-none duration-200",
            "data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom",
            "sm:inset-y-0 sm:start-auto sm:end-0 sm:w-[min(40rem,100vw)] sm:border-s sm:shadow-2xl sm:data-open:slide-in-from-right sm:data-closed:slide-out-to-right rtl:sm:data-open:slide-in-from-left rtl:sm:data-closed:slide-out-to-left",
            className
          )}
        >
          <div className="flex items-center gap-3 border-b px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 sm:pt-3">
            {title ? <DialogPrimitive.Title className="line-clamp-1 min-w-0 flex-1 text-base font-semibold"><bdi>{title}</bdi></DialogPrimitive.Title> : <span className="flex-1" />}
            <DialogPrimitive.Close className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("common.close")}>
              <XIcon className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          {footer && <div className="border-t px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
