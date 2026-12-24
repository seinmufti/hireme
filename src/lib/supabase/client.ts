"use client"

import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { BACKEND_READY, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/mode"
import { NOT_KEPT_COOKIE, keepOptions } from "./keep"

let client: SupabaseClient | null = null

const readCookies = () => parseCookieHeader(document.cookie)

/** The browser's Supabase client (real version only; null in the demo or before Supabase is set up). */
export function supabase(): SupabaseClient | null {
  if (!BACKEND_READY) return null
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => readCookies().map(({ name, value }) => ({ name, value: value ?? "" })),
      setAll: (list) => {
        const notKept = readCookies().some((c) => c.name === NOT_KEPT_COOKIE)
        for (const { name, value, options } of list) document.cookie = serializeCookieHeader(name, value, keepOptions(options, notKept))
      },
    },
  })
  return client
}
