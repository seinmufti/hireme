// Starts Redefined with real accounts on port 3005; the official app on port 3000 shows it at localhost:3000/redefined
// (open it there: signing in and the server routes are shared with the official app). It only needs the database's
// public address and key, taken from the repo's .env.local; the secret keys stay with the official app.
// `build` as an argument builds it instead.
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"

const PUBLIC = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]
const env = { ...process.env, HIREME_REDEFINED_LIVE: "1" }
for (const line of readFileSync(new URL("../../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
  const [, key, value] = line.match(/^([A-Z_]+)=(.*)$/) ?? []
  if (PUBLIC.includes(key)) env[key] ??= value.trim().replace(/^["']|["']$/g, "")
}
const args = process.argv[2] === "build" ? ["next", "build"] : ["next", "dev", "-p", process.env.PORT || "3005"]
spawn("npx", args, { stdio: "inherit", shell: true, env }).on("exit", (code) => process.exit(code ?? 0))
