"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, LoaderCircleIcon, SparklesIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { JobBody } from "@/components/jobs/job-detail"
import { TagPicker } from "@/components/profile/cv-fields"
import { useT, useValueLabel } from "@/i18n/provider"
import { HIREME, JOB_CITIES, today, WORKPLACES, workplaceOf, type WorkplaceKind } from "@/lib/jobs"
import { JOB_TEMPLATES } from "@/data/job-templates"
import { SKILLS_BY_FIELD } from "@/data/skills-by-field"
import { CONTRACT_TYPES, EDUCATION, FIELDS_OF_STUDY, GENDERS, HARD_SKILLS, JOB_CATEGORIES, LANGUAGES, MAIN_LANGUAGES, SOFT_SKILLS } from "@/lib/options"
import { CURRENCIES, parseAmount } from "@/lib/salary"
import { jobInputErrors, useCurrentUser, useStore, type JobError, type JobField } from "@/lib/store"
import type { Job, JobInput, JobRequirements } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Licenses and certificates often asked for in Iraq, offered while typing (any other can be written) */
const COMMON_CERTIFICATES = [
  "Driving licence",
  "Heavy vehicle licence",
  "First aid",
  "IELTS",
  "TOEFL",
  "PMP",
  "CPA",
  "ACCA",
  "CMA",
  "CCNA",
  "CompTIA A+",
  "Microsoft Office Specialist",
  "NEBOSH",
  "OSHA safety",
  "Engineers Union membership",
  "Medical practice licence",
  "Pharmacy licence",
  "Nursing licence",
]

const EMPTY: JobInput = {
  title: "",
  category: "",
  skills: [],
  contractType: "",
  location: { remote: false, international: false, iraqCity: "" },
  description: "",
  deadline: "",
  salary: null,
  languages: [],
  education: { level: "", field: "" },
  certifications: [],
  requirements: { gender: "", ageMin: null, ageMax: null, experienceYears: null },
}
const NO_REQUIREMENTS: JobRequirements = { gender: "", ageMin: null, ageMax: null, experienceYears: null }

/** One field: its name, an "Optional" or hint beside it, and what's wrong with it in red. `name`: found by id when it has an error. */
function Field({ label, children, className, name, error, note }: { label: string; children: React.ReactNode; className?: string; name?: JobField; error?: string; note?: string }) {
  return (
    <div id={name && `job-${name}`} className={cn("scroll-mt-28 space-y-1.5", error && "[&_[data-slot=select-trigger]]:border-destructive [&_input]:border-destructive [&_textarea]:border-destructive", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label>{label}</Label>
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </div>
      {children}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

const NONE = "none"
/** A list to pick one from. `none`: a first choice for "it doesn't matter" (""). */
function Choice({ label, value, options, onChange, placeholder, none }: { label: string; value: string; options: string[]; onChange: (v: string) => void; placeholder?: string; none?: string }) {
  const t = useT()
  const valueLabel = useValueLabel()
  const items = [...(none ? [{ value: NONE, label: none }] : []), ...options.map((o) => ({ value: o, label: valueLabel(o) }))]
  return (
    <Select items={items} value={value || (none ? NONE : null)} onValueChange={(v) => onChange(!v || v === NONE ? "" : (v as string))}>
      <SelectTrigger className="h-9 w-full" aria-label={label}>
        <SelectValue placeholder={placeholder ?? t("common.choose")} />
      </SelectTrigger>
      <SelectContent>
        {items.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** A few choices as pills, one picked */
function Pills({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("h-9 rounded-full border px-3.5 text-sm", value === o.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Skills as chips: type one and press Enter (or comma). Suggestions come from other job posts. */
function SkillsInput({
  value,
  onChange,
  suggestions,
  listId = "job-skill-suggestions",
  placeholder,
}: {
  value: string[]
  onChange: (v: string[]) => void
  suggestions: string[]
  listId?: string
  placeholder?: string
}) {
  const t = useT()
  const [draft, setDraft] = useState("")
  const add = (raw: string) => {
    const skill = raw.trim().replace(/\s+/g, " ")
    if (skill && !value.some((s) => s.toLowerCase() === skill.toLowerCase())) onChange([...value, skill])
    setDraft("")
  }
  const left = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()))
  return (
    <div className="space-y-2">
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-input px-2 py-1 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        {value.map((s) => (
          <span key={s} className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs">
            {s}
            <button type="button" aria-label={t("jobs.form.removeSkill", { skill: s })} onClick={() => onChange(value.filter((x) => x !== s))} className="rounded-full p-0.5 hover:bg-background">
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          list={listId}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              add(draft)
            } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1))
          }}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? t("jobs.form.addAnother") : (placeholder ?? t("jobs.form.skillsPlaceholder"))}
          className="h-7 min-w-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          aria-label={t("jobs.form.addSkill")}
        />
        <datalist id={listId}>
          {left.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
    </div>
  )
}

/** Optional salary a month: from, to (either may be empty) and the currency. */
function SalaryFields({ value, onChange }: { value: JobInput["salary"]; onChange: (v: JobInput["salary"]) => void }) {
  const t = useT()
  const s = value ?? { min: null, max: null, currency: "IQD" as const }
  const box = (key: "min" | "max", label: string) => (
    <Field label={label} className="min-w-0 flex-1">
      <Input
        className="h-9"
        inputMode="numeric"
        value={s[key] ? s[key]!.toLocaleString("en") : ""}
        onChange={(e) => onChange({ ...s, [key]: parseAmount(e.target.value) })}
        placeholder={s.currency === "USD" ? (key === "min" ? "800" : "1,200") : key === "min" ? "750,000" : "1,200,000"}
      />
    </Field>
  )
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex gap-1.5" role="radiogroup" aria-label={t("jobs.form.currency")}>
        {CURRENCIES.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={s.currency === c}
            onClick={() => onChange({ ...s, currency: c })}
            className={cn("h-9 rounded-full border px-3 text-sm", s.currency === c ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 basis-64 gap-3">
        {box("min", t("jobs.form.salaryFrom"))}
        {box("max", t("jobs.form.salaryTo"))}
      </div>
    </div>
  )
}

/**
 * Post a new job, or edit one (`job`), in three short steps: the job, who it needs, then the pay with a preview.
 * A new one can start from a copy of another post (`from`, "Duplicate").
 */
export function JobForm({ job, from, forCompany }: { job?: Job; from?: Job; /** Recruiters: the company to post for ("Post for this company") */ forCompany?: string }) {
  const t = useT()
  const router = useRouter()
  const valueLabel = useValueLabel()
  const viewer = useCurrentUser()
  const postJob = useStore((s) => s.postJob)
  const updateJob = useStore((s) => s.updateJob)
  const jobs = useStore((s) => s.jobs)
  const source = job ?? from
  const [value, setValue] = useState<JobInput>(() =>
    source
      ? {
          title: source.title,
          category: source.category,
          skills: source.skills,
          contractType: source.contractType,
          location: source.location,
          description: source.description,
          // A copy gets a fresh deadline
          deadline: job ? job.deadline : "",
          salary: source.salary,
          languages: source.languages ?? [],
          education: source.education ?? { level: "", field: "" },
          certifications: source.certifications ?? [],
          requirements: source.requirements ?? NO_REQUIREMENTS,
        }
      : EMPTY
  )
  // Recruiters: the company the job is for, or HireMe alone
  const isRecruiter = viewer?.role === "RECRUITER"
  const [company, setCompany] = useState(source?.viaHireMe && source.company !== HIREME ? source.company : (forCompany ?? ""))
  const [hiremeOnly, setHiremeOnly] = useState(!!source?.viaHireMe && source.company === HIREME)
  const [workplace, setWorkplace] = useState<WorkplaceKind | "">(source ? workplaceOf(source.location) : "")
  const [refining, setRefining] = useState(false)
  const [step, setStep] = useState(0)
  // Steps they tried to leave: what's wrong there shows, and clears as it's fixed
  const [tried, setTried] = useState<Set<number>>(new Set())

  // "Improve wording": AI rewrites the description; the old text can be brought back from the toast
  const refine = async () => {
    const before = value.description
    if (!before.trim()) return toast.error(t("jobs.form.writeFirst"))
    setRefining(true)
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
      const res = await fetch(`${base}/api/refine-job`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: value.title, description: before }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || typeof data.description !== "string") return toast.error(data.error ?? t("jobs.form.refineFailed"))
      set("description", data.description)
      toast.success(t("jobs.form.refined"), { action: { label: t("jobs.form.undo"), onClick: () => set("description", before) } })
    } catch {
      toast.error(t("jobs.form.refineFailed"))
    } finally {
      setRefining(false)
    }
  }
  const suggestions = useMemo(() => [...new Set(jobs.flatMap((j) => j.skills))].sort(), [jobs])
  // Skills: the job's field first, then the list job seekers pick from and what other jobs ask for (each once, ignoring case)
  const competencies = useMemo(() => {
    const seen = new Set<string>()
    return [...(SKILLS_BY_FIELD[value.category] ?? []), ...HARD_SKILLS, ...SOFT_SKILLS, ...suggestions].filter((x) => {
      const key = x.toLowerCase()
      return !seen.has(key) && !!seen.add(key)
    })
  }, [suggestions, value.category])
  // Licenses and certificates: common ones, and what other jobs ask for
  const certificates = useMemo(
    () => [...new Set([...COMMON_CERTIFICATES, ...jobs.flatMap((j) => j.certifications ?? [])])],
    [jobs]
  )
  const education = value.education ?? { level: "", field: "" }
  const set = <K extends keyof JobInput>(key: K, v: JobInput[K]) => setValue((p) => ({ ...p, [key]: v }))

  const pickWorkplace = (w: WorkplaceKind) => {
    setWorkplace(w)
    set("location", { remote: w === "remote", international: w === "international", iraqCity: w === "city" ? value.location.iraqCity : "" })
  }

  // What's wrong, field by field
  const errors: Partial<Record<JobField, JobError>> = jobInputErrors(value)
  if (!workplace) errors.where = "where"
  if (isRecruiter && !hiremeOnly && !company.trim()) errors.company = "company"
  const inStep = (n: number) => STEP_FIELDS[n].filter((f) => errors[f])
  const error = (field: JobField) => {
    const code = errors[field]
    return code && tried.has(STEP_FIELDS.findIndex((fields) => fields.includes(field))) ? t(`jobs.errors.${code}`) : undefined
  }
  /** Shows what's wrong and puts the cursor in the first field that has something wrong */
  const showErrors = (n: number) => {
    setTried((s) => new Set(s).add(n))
    setStep(n)
    const first = inStep(n)[0]
    // Once the step is on the page
    requestAnimationFrame(() => {
      const field = document.getElementById(`job-${first}`)
      field?.scrollIntoView({ behavior: "smooth", block: "center" })
      field?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true })
    })
  }
  const go = (to: number) => {
    // Forward only once everything before it is right
    const stuck = [0, 1, 2].find((n) => n < to && inStep(n).length)
    if (stuck !== undefined) return showErrors(stuck)
    setStep(to)
    window.scrollTo({ top: 0 })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (step < 2) return go(step + 1)
    save()
  }
  const save = () => {
    const stuck = [0, 1, 2].find((n) => inStep(n).length)
    if (stuck !== undefined) return showErrors(stuck)
    const input: JobInput = { ...value, ...(isRecruiter && { company: hiremeOnly ? "" : company }) }
    if (job) {
      const r = updateJob(job.id, input)
      if (!r.ok) return toast.error(r.error)
      toast.success(t("jobs.form.updated"))
      router.push(`/jobs/${job.id}`)
    } else {
      const r = postJob(input)
      if (!r.ok) return toast.error(r.error)
      toast.success(r.notified ? t("jobs.form.postedNotified", { count: r.notified }) : t("jobs.form.posted"))
      router.push(`/jobs/${r.jobId}`)
    }
  }

  const requirements = value.requirements ?? NO_REQUIREMENTS
  const setRequirement = <K extends keyof JobRequirements>(key: K, v: JobRequirements[K]) => set("requirements", { ...requirements, [key]: v })
  const number = (text: string) => {
    const n = parseInt(text.replace(/\D/g, ""), 10)
    return Number.isFinite(n) ? n : null
  }

  // A template fills the title, field, contract, competencies and description
  const applyTemplate = (tpl: (typeof JOB_TEMPLATES)[number]) => setValue((v) => ({ ...v, ...tpl }))

  // The job as job seekers will see it
  const preview: Job = {
    ...value,
    id: "preview",
    employerId: viewer?.id ?? "",
    company: isRecruiter ? (hiremeOnly ? HIREME : company.trim() || HIREME) : (viewer?.company ?? ""),
    viaHireMe: isRecruiter,
    createdAt: "",
    updatedAt: "",
    open: true,
  }
  const steps = [t("jobs.form.stepJob"), t("jobs.form.stepNeeds"), t("jobs.form.stepPay")]
  const optional = t("jobs.form.optional")

  return (
    <form onSubmit={submit} noValidate className="min-w-0 rounded-3xl bg-card shadow-sm ring-1 ring-border/60">
      {/* The steps; a finished one (or, when editing, any) can be opened again */}
      <ol className="grid grid-cols-3 gap-2 border-b p-4 sm:px-6">
        {steps.map((name, i) => (
          <li key={name}>
            <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className="w-full space-y-2 text-start">
              <span className={cn("block h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
              <span className={cn("flex items-center gap-1.5 text-xs sm:text-sm", i === step ? "font-semibold" : "text-muted-foreground")}>
                {i < step && <CheckIcon className="size-3.5 shrink-0 text-primary" />}
                {name}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="space-y-6 p-5 sm:p-6">
        {step === 0 && (
          <>
            {!source && (
              <Field label={t("jobs.form.template")} note={optional}>
                <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
                  {JOB_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.title}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className={cn("rounded-full border px-3 py-1 text-sm hover:bg-muted", value.title === tpl.title && "border-primary bg-brand-soft text-primary")}
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </Field>
            )}
            {/* Recruiters post for a company that doesn't have the time: named, or HireMe alone */}
            {isRecruiter && (
              <Field name="company" label={t("jobs.form.company")} error={error("company")}>
                <div className="space-y-2.5">
                  <Input
                    className="h-9"
                    aria-label={t("jobs.form.company")}
                    value={hiremeOnly ? "" : company}
                    disabled={hiremeOnly}
                    maxLength={80}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder={hiremeOnly ? HIREME : t("jobs.form.companyPlaceholder")}
                  />
                  <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm">
                    <Checkbox checked={hiremeOnly} onCheckedChange={setHiremeOnly} />
                    {t("jobs.form.hiremeOnly")}
                  </label>
                  <p className="text-sm text-muted-foreground">
                    {t("jobs.form.shownAs")}{" "}
                    <span className="font-medium text-foreground">
                      {hiremeOnly || !company.trim() || company.trim() === HIREME ? HIREME : t("jobs.publishedByHireMe", { company: company.trim() })}
                    </span>
                  </p>
                </div>
              </Field>
            )}
            <Field name="title" label={t("jobs.form.jobTitle")} error={error("title")}>
              <Input className="h-9" aria-label={t("jobs.form.jobTitle")} value={value.title} onChange={(e) => set("title", e.target.value)} placeholder={t("jobs.form.jobTitlePlaceholder")} />
            </Field>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field name="category" label={t("jobs.form.category")} error={error("category")}>
                <Choice label={t("jobs.form.category")} value={value.category} options={JOB_CATEGORIES.includes(value.category) || !value.category ? JOB_CATEGORIES : [value.category, ...JOB_CATEGORIES]} onChange={(v) => set("category", v)} />
              </Field>
              <Field name="contractType" label={t("jobs.form.contractType")} error={error("contractType")}>
                <Choice label={t("jobs.form.contractType")} value={value.contractType} options={CONTRACT_TYPES} onChange={(v) => set("contractType", v)} />
              </Field>
            </div>
            <Field name="where" label={t("jobs.form.where")} error={error("where")}>
              <div className="flex flex-wrap items-center gap-3">
                <Pills
                  label={t("jobs.form.whereLabel")}
                  value={workplace}
                  onChange={(v) => pickWorkplace(v as WorkplaceKind)}
                  options={WORKPLACES.map((w) => ({ value: w.value, label: w.value === "city" ? t("jobs.form.onSite") : w.value === "remote" ? t("jobs.remote") : t("jobs.international") }))}
                />
                {workplace === "city" && (
                  <div className="w-full sm:w-56">
                    <Choice label={t("jobs.form.city")} value={value.location.iraqCity} options={JOB_CITIES} onChange={(iraqCity) => set("location", { ...value.location, iraqCity })} placeholder={t("jobs.form.chooseCity")} />
                  </div>
                )}
              </div>
            </Field>
            <Field name="description" label={t("jobs.form.description")} error={error("description")}>
              <Textarea disabled={refining} aria-label={t("jobs.form.description")} value={value.description} onChange={(e) => set("description", e.target.value)} className="min-h-48" placeholder={t("jobs.form.descriptionPlaceholder")} />
              <Button type="button" variant="outline" size="sm" className="mt-1" onClick={refine} disabled={refining}>
                {refining ? <LoaderCircleIcon className="animate-spin" /> : <SparklesIcon />} {t("jobs.form.improveWording")}
              </Button>
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            {/* Picked like a job seeker's core competencies, so the two match up */}
            <Field label={t("jobs.form.skills")} note={optional}>
              <TagPicker value={value.skills} onChange={(v) => set("skills", v)} suggestions={competencies} placeholder={t("seeker.hardSkillsPlaceholder")} />
            </Field>
            <Field label={t("jobs.form.languages")} note={optional}>
              <SkillsInput
                value={value.languages ?? []}
                onChange={(v) => set("languages", v)}
                suggestions={[...MAIN_LANGUAGES, ...LANGUAGES.filter((l) => !MAIN_LANGUAGES.includes(l))]}
                listId="job-language-suggestions"
                placeholder={t("jobs.form.languagesPlaceholder")}
              />
            </Field>
            {/* The lowest education needed, and the field of study if it matters */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field label={t("jobs.form.education")}>
                <Choice
                  label={t("jobs.form.educationLevel")}
                  value={education.level}
                  options={EDUCATION}
                  none={t("jobs.form.notRequired")}
                  onChange={(level) => set("education", { level, field: level ? education.field : "" })}
                />
              </Field>
              {education.level && (
                <Field label={t("jobs.form.educationField")}>
                  <Input
                    className="h-9"
                    list="job-study-fields"
                    aria-label={t("jobs.form.educationField")}
                    value={education.field}
                    onChange={(e) => set("education", { ...education, field: e.target.value })}
                    placeholder={t("jobs.form.educationFieldPlaceholder")}
                  />
                  <datalist id="job-study-fields">
                    {FIELDS_OF_STUDY.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </Field>
              )}
            </div>
            <Field name="experience" label={t("jobs.form.reqExperience")} note={optional} error={error("experience")}>
              <Input className="h-9 w-28" inputMode="numeric" aria-label={t("jobs.form.reqExperience")} value={requirements.experienceYears ?? ""} onChange={(e) => setRequirement("experienceYears", number(e.target.value))} placeholder="2" />
            </Field>
            <Field label={t("jobs.form.certifications")}>
              <TagPicker value={value.certifications ?? []} onChange={(v) => set("certifications", v)} suggestions={certificates} placeholder={t("jobs.form.certificationsPlaceholder")} />
            </Field>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field label={t("jobs.form.reqGender")}>
                <Pills label={t("jobs.form.reqGender")} value={requirements.gender} onChange={(g) => setRequirement("gender", g)} options={["", ...GENDERS].map((g) => ({ value: g, label: valueLabel(g) || t("jobs.form.anyGender") }))} />
              </Field>
              <Field name="age" label={t("jobs.factAge")} note={optional} error={error("age")}>
                <div className="flex items-center gap-2">
                  <Input className="h-9" inputMode="numeric" aria-label={t("jobs.form.ageFrom")} value={requirements.ageMin ?? ""} onChange={(e) => setRequirement("ageMin", number(e.target.value))} placeholder="18" />
                  <span className="text-muted-foreground">–</span>
                  <Input className="h-9" inputMode="numeric" aria-label={t("jobs.form.ageTo")} value={requirements.ageMax ?? ""} onChange={(e) => setRequirement("ageMax", number(e.target.value))} placeholder="45" />
                </div>
              </Field>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Field name="salary" label={t("jobs.form.salary")} note={optional} error={error("salary")}>
              <SalaryFields value={value.salary} onChange={(salary) => set("salary", salary)} />
            </Field>
            <Field name="deadline" label={t("jobs.form.deadline")} error={error("deadline")}>
              <Input type="date" className="h-9 w-full sm:w-56" value={value.deadline} min={today()} onChange={(e) => set("deadline", e.target.value)} aria-label={t("jobs.form.deadline")} />
            </Field>
            <section className="space-y-3 border-t pt-6">
              <div>
                <h2 className="font-semibold">{t("jobs.form.preview")}</h2>
                <p className="text-sm text-muted-foreground">{t("jobs.form.previewHint")}</p>
              </div>
              <div inert className="space-y-6 rounded-2xl border bg-background p-5">
                <JobBody job={preview} />
              </div>
            </section>
          </>
        )}
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] flex items-center gap-2 rounded-b-3xl border-t bg-card/95 p-4 backdrop-blur sm:px-6 lg:bottom-0">
        <span className="hidden text-sm text-muted-foreground sm:block">{t("jobs.form.stepOf", { n: step + 1, total: 3 })}</span>
        <div className="ms-auto flex gap-2">
          {step === 0 ? (
            <Button type="button" variant="ghost" className="h-10 px-4" onClick={() => router.back()}>
              {t("common.cancel")}
            </Button>
          ) : (
            <Button type="button" variant="ghost" className="h-10 px-4" onClick={() => go(step - 1)}>
              <ArrowLeftIcon className="rtl:rotate-180" /> {t("jobs.form.back")}
            </Button>
          )}
          {/* Editing: saved from any step */}
          {job && step < 2 && (
            <Button type="button" variant="outline" className="h-10 px-4" onClick={() => save()}>
              {t("jobs.form.saveChanges")}
            </Button>
          )}
          <Button key={step < 2 ? "next" : "post"} type="submit" className="h-10 px-5">
            {step < 2 ? (
              <>
                {t("jobs.form.next")} <ArrowRightIcon className="rtl:rotate-180" />
              </>
            ) : job ? (
              t("jobs.form.saveChanges")
            ) : (
              t("jobs.form.post")
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}

/** Which fields that can be wrong each step has, top to bottom */
const STEP_FIELDS: JobField[][] = [["company", "title", "category", "contractType", "where", "description"], ["experience", "age"], ["salary", "deadline"]]
