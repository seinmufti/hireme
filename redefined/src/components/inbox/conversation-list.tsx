"use client"

import Link from "next/link"
import { BriefcaseIcon } from "lucide-react"
import { useParams } from "next/navigation"
import { UserAvatar } from "@/components/user-avatar"
import { timeAgo } from "@/lib/format"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useT, useExactDate } from "@/i18n/provider"

type Item = {
  id: string
  name: string
  avatarColor: string
  subtitle: string
  job?: string // the job the conversation is about
  preview: string
  at: string
  unread: number
}

export function ConversationList({
  items,
  emptyHint,
  emptyAction,
  className,
}: {
  items: Item[]
  emptyHint: string
  emptyAction?: { href: string; label: string }
  className?: string
}) {
  const t = useT()
  const exact = useExactDate()
  const { id: activeId } = useParams<{ id?: string }>()

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="pomegranate px-5 py-3">
        <h1 className="font-semibold">{t("inbox.title")}</h1>
        <p className="text-xs text-muted-foreground">{items.length === 1 ? t("inbox.conversation") : t("inbox.conversations", { count: items.length })}</p>
      </div>
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 && (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-muted-foreground">{emptyHint}</p>
            {emptyAction && (
              <Link href={emptyAction.href} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}>
                {emptyAction.label}
              </Link>
            )}
          </div>
        )}
        {items.map((c) => (
          <Link
            key={c.id}
            href={`/inbox/${c.id}`}
            className={cn(
              "flex gap-3 border-b px-5 py-3.5 transition-colors hover:bg-muted/60",
              activeId === c.id && "bg-brand-soft hover:bg-brand-soft"
            )}
          >
            <UserAvatar name={c.name} color={c.avatarColor} size={38} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.name}</span>
                <span className="ms-auto shrink-0 text-[11px] text-muted-foreground" title={exact(c.at)}>{timeAgo(c.at)}</span>
              </div>
              <div className="truncate text-xs text-muted-foreground">{c.subtitle}</div>
              {c.job && (
                <div className="flex min-w-0 items-center gap-1 text-xs text-primary">
                  <BriefcaseIcon className="size-3 shrink-0" />
                  <span className="truncate">{c.job}</span>
                </div>
              )}
              <div className="mt-0.5 flex items-center gap-2">
                <span className={cn("truncate text-xs", c.unread ? "text-foreground" : "text-muted-foreground")}>{c.preview}</span>
                {c.unread > 0 && (
                  <span className="ms-auto shrink-0 rounded-full bg-primary px-1.5 text-[10px] leading-4 font-semibold text-primary-foreground">
                    {c.unread}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
