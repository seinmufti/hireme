"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"
import { Logo } from "@/components/logo"
import { PasswordField } from "@/components/password-field"
import { Button, buttonVariants } from "@/components/ui/button"
import { useT } from "@/i18n/provider"
import { needsNewSession, passwordProblem, refusedPassword } from "@/lib/password-problem"
import { supabase } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

// Real version: opened from the password reset email (already signed in by the link). Sets a new password.
export default function ResetPasswordPage() {
  const t = useT()
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  // The link's sign-in is over (or the page was opened without one): only a new link helps
  const [linkOver, setLinkOver] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const wrong = passwordProblem(password, t)
    if (wrong) return setProblem(wrong)
    const db = supabase()
    if (!db) return setProblem(t("auth.failed"))
    setProblem(null)
    setBusy(true)
    try {
      const { error } = await db.auth.updateUser({ password })
      if (error) {
        if (needsNewSession(error)) setLinkOver(true)
        else setProblem(refusedPassword(error, t))
        return
      }
      toast.success(t("auth.passwordSaved"))
      router.replace("/login")
    } catch (error) {
      setProblem(refusedPassword(error, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-12">
      <Logo size={56} />
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t("auth.resetTitle")}</h1>
      {linkOver ? (
        <div className="mt-6 w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
          <p role="alert" className="text-sm text-destructive">{t("auth.resetLinkOver")}</p>
          <Link href="/login?forgot=1" className={cn(buttonVariants(), "h-10 w-full")}>
            {t("auth.getNewLink")}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
          <PasswordField
            label={t("auth.newPassword")}
            hint={t("auth.passwordShort")}
            error={problem}
            value={password}
            onChange={(v) => {
              setPassword(v)
              setProblem(null)
            }}
          />
          <Button type="submit" className="h-10 w-full" disabled={busy}>
            {busy && <LoaderCircleIcon className="animate-spin" />} {t("auth.savePassword")}
          </Button>
        </form>
      )}
    </main>
  )
}
