// A short burst of confetti in the logo's colours, drawn on a canvas over the page (no library).
// Resolves when it's over (about 2 seconds); right away for people who asked for less motion.

/** The logo's palette: its red, the pomegranate of the app, black and a soft rose. */
const COLORS = ["#F03838", "#8B1538", "#111111", "#F48A8A", "#C2185B"]
const DURATION = 2000

type Piece = { x: number; y: number; vx: number; vy: number; size: number; color: string; angle: number; spin: number; round: boolean; sway: number }

export function confetti(originX: number, originY: number): Promise<void> {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve()
  const canvas = document.createElement("canvas")
  const dpr = window.devicePixelRatio || 1
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "100" })
  canvas.setAttribute("aria-hidden", "true")
  document.body.appendChild(canvas)
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    canvas.remove()
    return Promise.resolve()
  }
  ctx.scale(dpr, dpr)

  const w = window.innerWidth
  const h = window.innerHeight
  const piece = (x: number, y: number, vx: number, vy: number): Piece => ({
    x,
    y,
    vx,
    vy,
    size: 6 + Math.random() * 7,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    angle: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.4,
    round: Math.random() < 0.3,
    sway: Math.random() * Math.PI * 2,
  })
  // The whole page: confetti raining down across its full width, from above the top (staggered so it keeps
  // coming), and a burst out of the logo
  const rain = Array.from({ length: Math.round(Math.min(320, Math.max(140, w / 4))) }, () =>
    piece(Math.random() * w, -Math.random() * h * 0.9 - 20, (Math.random() - 0.5) * 2, 5 + Math.random() * 6),
  )
  const burst = Array.from({ length: 70 }, () => {
    const angle = (Math.random() * 140 + 20) * (Math.PI / 180) // 20°–160°: below the logo, left to right
    const speed = 8 + Math.random() * 12
    return piece(originX, originY, Math.cos(angle) * speed * 1.4, Math.sin(angle) * speed * 0.6 - 3)
  })
  const pieces: Piece[] = [...rain, ...burst]

  return new Promise((resolve) => {
    const start = performance.now()
    const frame = (now: number) => {
      const t = now - start
      ctx.clearRect(0, 0, w, h)
      // Fades out over the last half second
      ctx.globalAlpha = Math.max(0, Math.min(1, (DURATION - t) / 500))
      for (const p of pieces) {
        p.vx *= 0.985
        p.vy = p.vy * 0.985 + 0.3
        p.sway += 0.08
        p.x += p.vx + Math.sin(p.sway) * 0.8
        p.y += p.vy
        p.angle += p.spin
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.fillStyle = p.color
        if (p.round) {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
          ctx.fill()
        } else ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      if (t < DURATION) requestAnimationFrame(frame)
      else {
        canvas.remove()
        resolve()
      }
    }
    requestAnimationFrame(frame)
  })
}
