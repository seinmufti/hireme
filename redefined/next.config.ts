import path from "node:path";
import type { NextConfig } from "next";

// HireMe Redefined: a separate copy of the demo with a new, calmer design, served at /demo/redefined.
// It is its own app (this folder): changes to the demo or the live site never change it, and the other way round.
// It always runs as a demo (ready-made accounts, everything saved in this browser under its own name).
process.env.NEXT_PUBLIC_HIREME_MODE = "demo"

/** Where it's mounted: /demo/redefined locally, /hireme/demo/redefined deployed (next to the demo). */
const MOUNT = process.env.VERCEL ? "/hireme" : ""
const BASE_PATH = `${MOUNT}/demo/redefined`

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  // Lets client code prefix the few URLs Next.js doesn't (fetch, history.replaceState)
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH, NEXT_PUBLIC_HIREME_MODE: "demo" },
  async redirects() {
    return [
      // The bare address opens the app; its root is sign-in, which sends signed-in people on to their home page
      { source: "/", destination: BASE_PATH, permanent: false, basePath: false as const },
      { source: "/", destination: "/login", permanent: false },
      { source: "/accounts", destination: "/login", permanent: false },
    ]
  },
  async headers() {
    return [
      {
        // Basic protection on every page: no framing by other sites, no guessing file types, no leaking
        // full addresses to other sites, and no camera/microphone/location unless a page asks for them
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ]
  },
  // The root layout reads the language cookie, so pages render per request.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    // This folder is its own app (the repo root has another one)
    root: path.resolve("."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
