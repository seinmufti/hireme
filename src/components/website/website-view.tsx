"use client"

import Link from "next/link"
import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  CheckIcon,
  CircleCheckIcon,
  EyeIcon,
  FileTextIcon,
  LightbulbIcon,
  MessageCircleIcon,
  PlayIcon,
  SendIcon,
  TargetIcon,
  UserRoundIcon,
} from "lucide-react"
import { SOCIALS } from "@/components/home/home-sections"
import { BrandName } from "@/components/brand-name"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import { useT } from "@/i18n/provider"
import { BASE_PATH } from "@/lib/mode"
import { cn } from "@/lib/utils"

// The demo is a separate app shown at /demo, so it's a plain link (a full page load), not a Next.js one
const DEMO_HREF = `${BASE_PATH}/demo`
const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8"

/**
 * HireMe's public website: a landing page with a hero, what HireMe offers job seekers and employers,
 * how it works, about us (mission and vision), a call to action and a footer. Solid colours throughout,
 * on a white page that covers the app's animated background.
 */
export function WebsiteView() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-white text-foreground">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <Audiences />
        <HowItWorks />
        <About />
        <CallToAction />
      </main>
      <SiteFooter />
    </div>
  )
}

function SiteHeader() {
  const t = useT()
  const links = [
    { href: "#features", label: t("website.navFeatures") },
    { href: "#how", label: t("website.navHow") },
    { href: "#about", label: t("website.navAbout") },
    { href: "#contact", label: t("website.navContact") },
  ]
  return (
    <header className="sticky top-0 z-40 border-b bg-white pt-[env(safe-area-inset-top)]">
      <div className={cn(CONTAINER, "flex h-16 items-center gap-3 lg:gap-10")}>
        <a href="#top" onClick={(e) => (e.preventDefault(), window.scrollTo({ top: 0, behavior: "smooth" }))} className="flex shrink-0 items-center gap-2.5">
          <Logo size={36} />
          <BrandName className="text-xl font-bold tracking-tight" />
        </a>
        <nav className="hidden items-center gap-7 text-sm font-medium lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-gray-600 transition hover:text-primary">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <LanguageSwitcher />
          <a href={DEMO_HREF} className={cn(buttonVariants({ variant: "outline" }), "hidden h-10 px-4 sm:inline-flex")}>
            {t("website.tryDemo")}
          </a>
          <Link href="/login" className={cn(buttonVariants(), "h-10 px-5")}>
            {t("website.signIn")}
          </Link>
        </div>
      </div>
    </header>
  )
}

function Hero() {
  const t = useT()
  const highlights = [t("website.hl1"), t("website.hl2"), t("website.hl3")]
  return (
    <section className="border-b bg-white">
      <div className={cn(CONTAINER, "flex flex-col items-center gap-14 py-16 text-center sm:py-24")}>
        <div className="flex max-w-3xl flex-col items-center gap-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-medium text-primary">
            <BriefcaseBusinessIcon className="size-4" /> {t("website.heroBadge")}
          </p>
          <h1 className="text-4xl leading-[1.1] font-bold tracking-tight sm:text-6xl">
            {t("website.heroTitle1")} <span className="text-primary">{t("website.heroTitle2")}</span>
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-gray-600 sm:text-xl">{t("website.heroText")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}>
              {t("website.getStarted")} <ArrowRightIcon className="rtl:rotate-180" />
            </Link>
            <a href={DEMO_HREF} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 px-6 text-base")}>
              <PlayIcon /> {t("website.tryDemo")}
            </a>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-600">
            {highlights.map((h) => (
              <li key={h} className="flex items-center gap-1.5">
                <CircleCheckIcon className="size-4 text-emerald-600" /> {h}
              </li>
            ))}
          </ul>
        </div>
        <HeroArt />
      </div>
    </section>
  )
}

/** Under the hero: the logo on a soft panel, with a few of the app's moments as cards around it. */
function HeroArt() {
  const t = useT()
  return (
    <div aria-hidden className="relative w-full max-w-4xl text-start">
      <div className="flex h-72 items-center justify-center rounded-[2.5rem] bg-brand-soft sm:h-96">
        <Logo size={260} className="h-3/5 w-auto" />
      </div>
      {/* A job that matches */}
      <div className="absolute start-3 top-5 flex items-center gap-3 rounded-2xl border bg-white p-3 pe-4 shadow-lg sm:start-8 sm:top-10 sm:p-3.5 sm:pe-5">
        <span className="flex size-11 items-center justify-center rounded-full border-4 border-emerald-500 text-xs font-bold text-emerald-700">92%</span>
        <div>
          <p className="text-sm font-semibold">{t("website.cardJob")}</p>
          <p className="text-xs text-gray-500">{t("website.cardMatch")}</p>
        </div>
      </div>
      {/* An employer writing */}
      <div className="absolute end-3 top-1/2 hidden max-w-[16rem] -translate-y-1/2 rounded-2xl rounded-ee-sm bg-primary p-3.5 text-sm text-primary-foreground shadow-lg sm:end-8 sm:block">
        {t("website.cardChat")}
      </div>
      {/* Good news */}
      <div className="absolute start-3 bottom-5 flex items-center gap-3 rounded-2xl border bg-white p-3 pe-4 shadow-lg sm:start-16 sm:bottom-10 sm:p-3.5 sm:pe-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckIcon className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold">{t("website.cardAccepted")}</p>
          <p className="text-xs text-gray-500">{t("website.cardAcceptedSub")}</p>
        </div>
      </div>
    </div>
  )
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-3 text-center">
      <p className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="text-lg text-gray-600">{text}</p>}
    </div>
  )
}

function Features() {
  const t = useT()
  const items = [
    { icon: FileTextIcon, title: t("home.aboutCvTitle"), text: t("home.aboutCvText") },
    { icon: LightbulbIcon, title: t("home.aboutMatchTitle"), text: t("home.aboutMatchText") },
    { icon: SendIcon, title: t("home.aboutApplyTitle"), text: t("home.aboutApplyText") },
    { icon: MessageCircleIcon, title: t("home.aboutChatTitle"), text: t("home.aboutChatText") },
  ]
  return (
    <section id="features" className="scroll-mt-16 bg-gray-50 py-20 sm:py-24">
      <div className={cn(CONTAINER, "space-y-12")}>
        <SectionHeading eyebrow={t("website.navFeatures")} title={t("website.featuresTitle")} text={t("website.featuresText")} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((f) => (
            <li key={f.title} className="space-y-3 rounded-2xl border bg-white p-6 shadow-sm">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <f.icon className="size-5" />
              </span>
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="text-sm leading-relaxed text-gray-600">{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** For job seekers, then for employers: each its own full-width section. */
function Audiences() {
  const t = useT()
  const sides = [
    { id: "seekers", icon: UserRoundIcon, title: t("website.seekersTitle"), text: t("website.seekersText"), points: [1, 2, 3, 4].map((i) => t.dynamic(`website.seekers${i}`, "")), dark: false },
    { id: "employers", icon: BriefcaseBusinessIcon, title: t("website.employersTitle"), text: t("website.employersText"), points: [1, 2, 3, 4].map((i) => t.dynamic(`website.employers${i}`, "")), dark: true },
  ]
  return sides.map((s) => (
    <section key={s.id} className={cn("py-20 sm:py-24", s.dark ? "bg-primary text-primary-foreground" : "bg-white")}>
      <div className={cn(CONTAINER, "flex flex-col items-center gap-10 text-center")}>
        <div className="flex max-w-2xl flex-col items-center gap-4">
          <span className={cn("flex size-14 items-center justify-center rounded-2xl", s.dark ? "bg-white text-primary" : "bg-primary text-primary-foreground")}>
            <s.icon className="size-6" />
          </span>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{s.title}</h2>
          <p className={cn("text-lg", s.dark ? "text-white/85" : "text-gray-600")}>{s.text}</p>
        </div>
        <ul className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {s.points.map((p) => (
            <li key={p} className={cn("flex flex-col items-center gap-3 rounded-2xl p-6", s.dark ? "bg-white text-foreground" : "border bg-brand-soft")}>
              <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <CheckIcon className="size-4" />
              </span>
              <span className="font-medium">{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  ))
}

function HowItWorks() {
  const t = useT()
  const steps = [1, 2, 3].map((i) => ({ title: t.dynamic(`website.step${i}Title`, ""), text: t.dynamic(`website.step${i}Text`, "") }))
  return (
    <section id="how" className="scroll-mt-16 bg-gray-50 py-20 sm:py-24">
      <div className={cn(CONTAINER, "space-y-12")}>
        <SectionHeading eyebrow={t("website.navHow")} title={t("website.howTitle")} />
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="space-y-3 rounded-2xl border bg-white p-6 shadow-sm">
              <span className="flex size-11 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{i + 1}</span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="text-sm leading-relaxed text-gray-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function About() {
  const t = useT()
  const parts = [
    { icon: TargetIcon, title: t("home.missionTitle"), text: t("home.aboutMission") },
    { icon: EyeIcon, title: t("home.visionTitle"), text: t("home.aboutVision") },
  ]
  return (
    <section id="about" className="scroll-mt-16 bg-white py-20 sm:py-24">
      <div className={cn(CONTAINER, "flex max-w-4xl flex-col gap-10")}>
        <div className="space-y-5 text-center">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t("home.aboutBadge")}</p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            <BrandName />
          </h2>
          <p className="text-lg leading-relaxed text-gray-600">{t("home.aboutText")}</p>
        </div>
        {/* Our mission, then our vision */}
        {parts.map((p) => (
          <div key={p.title} className="flex flex-col items-center gap-4 rounded-3xl border bg-gray-50 p-8 text-center sm:p-10">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <p.icon className="size-6" />
            </span>
            <h3 className="text-2xl font-bold tracking-tight">{p.title}</h3>
            <p className="text-lg leading-relaxed text-gray-600">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function CallToAction() {
  const t = useT()
  return (
    <section className="bg-white pb-20 sm:pb-24">
      <div className={CONTAINER}>
        <div className="flex flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{t("website.ctaTitle")}</h2>
          <p className="max-w-xl text-lg text-white/85">{t("website.ctaText")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-white px-6 text-base text-primary hover:bg-gray-100")}>
              {t("website.getStarted")} <ArrowRightIcon className="rtl:rotate-180" />
            </Link>
            <a href={DEMO_HREF} className={cn(buttonVariants({ size: "lg" }), "h-12 border border-white bg-primary px-6 text-base text-white hover:bg-white hover:text-primary")}>
              <PlayIcon /> {t("website.tryDemo")}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function SiteFooter() {
  const t = useT()
  return (
    <footer id="contact" className="scroll-mt-16 border-t bg-gray-50">
      <div className={cn(CONTAINER, "flex flex-col items-center gap-8 py-14 text-center")}>
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Logo size={44} />
            <BrandName className="text-2xl font-bold tracking-tight" />
          </div>
          <p className="max-w-md text-sm leading-relaxed text-gray-600">{t("website.footerText")}</p>
        </div>
        <div className="flex flex-col items-center gap-4">
          <h3 className="text-lg font-semibold">{t("home.contactTitle")}</h3>
          <p className="text-sm text-gray-600">{t("home.contactText")}</p>
          <ul className="flex flex-wrap justify-center gap-2.5">
            {SOCIALS.map((s) => (
              <li key={s.name}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  title={s.name}
                  className="flex size-11 items-center justify-center rounded-full border bg-white text-gray-700 transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={s.path} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t">
        <p className={cn(CONTAINER, "py-5 text-center text-xs text-gray-500")}>{t("home.rights", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  )
}
