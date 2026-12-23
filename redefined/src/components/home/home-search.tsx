"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MapPinIcon, SearchIcon } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useT, useValueLabel } from "@/i18n/provider"
import { JOB_CITIES } from "@/lib/jobs"

const ANY = "any"

/**
 * Home's one search (Redefined): what (a title, skill or company) and where (a city, remote or abroad), in one bar;
 * quick picks under it. Opens Jobs with them.
 */
export function HomeSearch() {
  const t = useT()
  const label = useValueLabel()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [location, setLocation] = useState(ANY)
  const locations = [
    { value: ANY, label: t("home.anyLocation") },
    { value: "Remote", label: t("jobs.remote") },
    { value: "International", label: t("jobs.international") },
    ...JOB_CITIES.map((c) => ({ value: c, label: c })),
  ]
  const search = () => {
    const params = new URLSearchParams()
    if (query.trim()) params.set("q", query.trim())
    if (location !== ANY) params.set("location", location)
    const qs = params.toString()
    router.push(qs ? `/jobs?${qs}` : "/jobs")
  }
  const quick = [
    { label: t("jobs.remote"), href: "/jobs?location=Remote" },
    { label: label("Full-time"), href: "/jobs?contract=Full-time" },
    { label: label("Part-time"), href: "/jobs?contract=Part-time" },
    { label: "Erbil", href: "/jobs?location=Erbil" },
    { label: t("jobs.form.onSite"), href: "/jobs?location=OnSite" },
  ]
  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          search()
        }}
        className="flex flex-col gap-2 rounded-3xl bg-card p-2 shadow-lg shadow-primary/5 ring-1 ring-border/70 sm:flex-row sm:items-center sm:rounded-full"
      >
        <label className="flex min-w-0 flex-1 items-center gap-2.5 px-4">
          <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("home.searchWhat")}
            aria-label={t("home.searchWhat")}
            className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
        <span className="hidden h-7 w-px bg-border sm:block" aria-hidden />
        <div className="flex items-center gap-2 px-3 sm:w-56">
          <MapPinIcon className="size-5 shrink-0 text-muted-foreground" />
          <Select items={locations} value={location} onValueChange={(v) => v && setLocation(v)}>
            <SelectTrigger className="h-11 w-full border-0 bg-transparent px-1 text-base shadow-none" aria-label={t("home.searchLocation")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {locations.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <button type="submit" className="h-12 rounded-full bg-primary px-7 text-base font-medium text-primary-foreground transition hover:bg-primary/90">
          {t("common.search")}
        </button>
      </form>
      {/* Quick picks */}
      <div className="flex flex-wrap justify-center gap-2">
        {quick.map((q) => (
          <Link key={q.href} href={q.href} className="rounded-full bg-card px-3.5 py-1.5 text-sm text-muted-foreground ring-1 ring-border/70 transition hover:text-foreground hover:ring-primary/30">
            {q.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
