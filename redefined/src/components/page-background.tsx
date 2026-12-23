import { ParticleField } from "@/components/particle-field"

/**
 * The quiet moving background behind the sign-in page (Redefined): a few faint dots in the logo's colours drifting and
 * linking up (see ParticleField). It sits behind the content. Decoration only; hidden when printing, still for people
 * who prefer less motion.
 */
export function PageBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
      <ParticleField />
    </div>
  )
}
