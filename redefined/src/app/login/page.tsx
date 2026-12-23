import { PageBackground } from "@/components/page-background"
import { IS_DEMO } from "@/lib/mode"
import { RealLoginView } from "./real-view"
import { LoginView } from "./view"

export const metadata = { title: "Sign in · HireMe" }

// The demo picks a ready-made account; the real version signs in for real
// (?error=link or ?error=reset: a link from an email didn't work; ?forgot: straight to asking for a reset link)
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error, forgot } = await searchParams
  return (
    <>
      <PageBackground />
      {IS_DEMO ? <LoginView /> : <RealLoginView failedLink={error === "reset" ? "reset" : error === "link" ? "link" : null} forgot={forgot !== undefined} />}
    </>
  )
}
