"use client"

import { useId } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/** A password field that says what a password needs, and in its place why one was refused (it stays until they type). */
export function PasswordField({
  label,
  hint,
  error,
  value,
  onChange,
  autoComplete = "new-password",
}: {
  label: string
  hint?: string
  error?: string | null
  value: string
  onChange: (value: string) => void
  autoComplete?: "new-password" | "current-password"
}) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        type="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className="h-10"
      />
      {(error || hint) && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={error ? "text-sm text-destructive" : "text-xs text-muted-foreground"}>
          {error || hint}
        </p>
      )}
    </div>
  )
}
