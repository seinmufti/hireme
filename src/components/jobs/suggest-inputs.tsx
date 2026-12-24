"use client"

import { useId, useRef, useState } from "react"
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from "lucide-react"
import { useT } from "@/i18n/provider"
import { cn } from "@/lib/utils"

// The job form's text fields with a dropdown: it opens under the field on a click, narrows down while typing, and
// anything not in the list can still be written.

const BOX = "relative flex min-h-9 items-center gap-1.5 rounded-lg border border-input px-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
const INPUT = "h-7 w-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** What both fields share: the text box, the arrow and the list under them. */
function SuggestBox({
  chips,
  text,
  onText,
  options,
  selected,
  onPick,
  onKey,
  onLeave,
  keepOpen,
  placeholder,
  label,
}: {
  chips?: React.ReactNode
  text: string
  onText: (text: string) => void
  /** What the list shows now; `add` offers the written text itself */
  options: { value: string; add?: boolean }[]
  selected?: string
  onPick: (value: string) => void
  onKey?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onLeave?: () => void
  /** The list stays open after a pick, for picking several */
  keepOpen?: boolean
  placeholder: string
  label: string
}) {
  const t = useT()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  // The option Enter picks (-1: none yet)
  const [active, setActive] = useState(-1)
  const shown = open && options.length > 0

  const pick = (value: string) => {
    onPick(value)
    setActive(-1)
    setOpen(!!keepOpen)
  }
  const move = (to: number) => {
    setOpen(true)
    setActive(to)
    // (the option is there once the list has opened)
    requestAnimationFrame(() => list.current?.children[to]?.scrollIntoView({ block: "nearest" }))
  }

  return (
    <div className={BOX}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 py-0.5">
        {chips}
        <input
          ref={input}
          role="combobox"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
          aria-label={label}
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          className={cn(INPUT, !!chips && "min-w-32")}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            onText(e.target.value)
            setOpen(true)
            // While typing, Enter takes the first match
            setActive(e.target.value.trim() ? 0 : -1)
          }}
          onBlur={() => {
            setOpen(false)
            setActive(-1)
            onLeave?.()
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault()
              if (options.length) move(shown ? (active + 1) % options.length : 0)
            } else if (e.key === "ArrowUp") {
              e.preventDefault()
              if (options.length) move(active <= 0 ? options.length - 1 : active - 1)
            } else if (e.key === "Enter") {
              // Never sends the form from here
              e.preventDefault()
              if (shown && options[active]) pick(options[active].value)
            } else if (e.key === "Escape" && shown) {
              e.preventDefault()
              setOpen(false)
            } else onKey?.(e)
          }}
        />
      </div>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("common.choose")}
        // Keeps the cursor in the field
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          input.current?.focus()
          setOpen(!shown)
        }}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
      >
        <ChevronDownIcon className={cn("size-4 transition-transform", shown && "rotate-180")} />
      </button>
      {shown && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10"
        >
          {options.map((o, i) => (
            <li
              key={`${o.add ? "+" : ""}${o.value}`}
              id={`${id}-${i}`}
              role="option"
              aria-selected={!!selected && same(o.value, selected)}
              onMouseMove={() => active !== i && setActive(i)}
              onClick={() => pick(o.value)}
              className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5", active === i && "bg-accent text-accent-foreground")}
            >
              {o.add && <PlusIcon className="size-4 shrink-0" />}
              <span className="min-w-0 flex-1">{o.add ? t("form.addTag", { tag: o.value }) : o.value}</span>
              {!!selected && same(o.value, selected) && <CheckIcon className="size-4 shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** The suggestions matching what's written: those that start with it first. */
function matches(suggestions: string[], text: string) {
  const q = text.trim().toLowerCase()
  if (!q) return suggestions
  const found = suggestions.filter((s) => s.toLowerCase().includes(q))
  return [...found.filter((s) => s.toLowerCase().startsWith(q)), ...found.filter((s) => !s.toLowerCase().startsWith(q))]
}

/** Several answers as chips (e.g. languages): pick them from the list, or write one and press Enter or a comma. */
export function SuggestList({ value, onChange, suggestions, placeholder, label }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[]; placeholder: string; label: string }) {
  const t = useT()
  const [draft, setDraft] = useState("")
  const has = (s: string) => value.some((v) => same(v, s))
  const add = (raw: string) => {
    const text = raw.trim().replace(/\s+/g, " ")
    // Written in small letters: saved the way the list has it
    if (text && !has(text)) onChange([...value, suggestions.find((s) => same(s, text)) ?? text])
    setDraft("")
  }
  const left = matches(suggestions, draft).filter((s) => !has(s))
  const own = !!draft.trim() && !has(draft) && !suggestions.some((s) => same(s, draft))
  return (
    <SuggestBox
      chips={
        value.length > 0 &&
        value.map((s) => (
          <span key={s} className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs">
            {s}
            <button type="button" aria-label={t("jobs.form.removeSkill", { skill: s })} onClick={() => onChange(value.filter((x) => x !== s))} className="rounded-full p-0.5 hover:bg-background">
              <XIcon className="size-3" />
            </button>
          </span>
        ))
      }
      text={draft}
      onText={(text) => (text.endsWith(",") ? add(text.slice(0, -1)) : setDraft(text))}
      options={[...left.map((s) => ({ value: s })), ...(own ? [{ value: draft.trim(), add: true }] : [])]}
      onPick={add}
      onKey={(e) => e.key === "Backspace" && !draft && value.length > 0 && onChange(value.slice(0, -1))}
      onLeave={() => draft && add(draft)}
      keepOpen
      placeholder={value.length ? t("jobs.form.addAnother") : placeholder}
      label={label}
    />
  )
}

/** One answer (e.g. a field of study): pick it from the list, or write it. */
export function SuggestInput({ value, onChange, suggestions, placeholder, label }: { value: string; onChange: (v: string) => void; suggestions: string[]; placeholder: string; label: string }) {
  // Already one from the list: opening it shows them all again, to change it
  const chosen = suggestions.some((s) => same(s, value))
  const options = (chosen ? suggestions : matches(suggestions, value)).map((s) => ({ value: s }))
  return <SuggestBox text={value} onText={onChange} options={options} selected={value} onPick={onChange} placeholder={placeholder} label={label} />
}
