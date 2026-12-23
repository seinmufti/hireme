import { isAuthRetryableFetchError, isAuthSessionMissingError, isAuthWeakPasswordError } from "@supabase/supabase-js"
import type { Translate } from "@/i18n/translate"

export const MIN_PASSWORD = 8
/** The sign-in service can't store longer ones (counted in bytes, so Arabic letters count as two). */
const MAX_PASSWORD_BYTES = 72

/** Why a new password can't be used, checked before it's sent; null when it's fine so far. */
export function passwordProblem(password: string, t: Translate): string | null {
  if (password.length < MIN_PASSWORD) return t("auth.passwordTooShort", { count: MIN_PASSWORD })
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return t("auth.passwordTooLong")
  return null
}

const SESSION_CODES = ["session_not_found", "session_expired", "refresh_token_not_found", "refresh_token_already_used", "bad_jwt", "no_authorization", "user_not_found"]

/** The person has to sign in (or open a new reset link) again before the password can change. */
export const needsNewSession = (error: unknown) => isAuthSessionMissingError(error) || SESSION_CODES.includes(codeOf(error))

export const codeOf = (error: unknown) => (error && typeof error === "object" && "code" in error && typeof error.code === "string" ? error.code : "")
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "")

/** Trouble that isn't about the password itself: no connection, or too many tries. */
export function connectionProblem(error: unknown, t: Translate): string | null {
  if (isAuthRetryableFetchError(error)) return t("auth.offline")
  if (/^over_.*rate_limit$/.test(codeOf(error))) return t("auth.tooManyTries")
  return null
}

/** Why the sign-in service refused a new password, in the person's language. */
export function refusedPassword(error: unknown, t: Translate): string {
  const message = messageOf(error)
  if (isAuthWeakPasswordError(error) || codeOf(error) === "weak_password") {
    const reasons: string[] = isAuthWeakPasswordError(error) ? (error.reasons ?? []) : []
    const problems: string[] = []
    if (reasons.includes("length")) problems.push(t("auth.passwordTooShort", { count: Number(message.match(/at least (\d+)/)?.[1]) || MIN_PASSWORD }))
    // The message lists the kinds of characters the password needs, e.g. "abcdef…, ABCDEF…, 0123456789"
    if (reasons.includes("characters")) {
      const needed = [
        message.includes("abc") && t("auth.needsLower"),
        message.includes("ABC") && t("auth.needsUpper"),
        message.includes("0123") && t("auth.needsDigit"),
        message.includes("!@#") && t("auth.needsSymbol"),
      ].filter((x) => !!x)
      problems.push(needed.length ? t("auth.passwordNeeds", { list: needed.join(" · ") }) : t("auth.passwordWeak"))
    }
    if (reasons.includes("pwned")) problems.push(t("auth.passwordLeaked"))
    return problems.join(" ") || t("auth.passwordWeak")
  }
  if (codeOf(error) === "same_password") return t("auth.passwordSame")
  if (/longer than \d+/.test(message)) return t("auth.passwordTooLong")
  // Anything else: say what the service said rather than only "something went wrong"
  return connectionProblem(error, t) ?? (message ? `${t("auth.failed")} (${message})` : t("auth.failed"))
}
