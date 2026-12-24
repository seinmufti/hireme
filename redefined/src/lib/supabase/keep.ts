// "Keep me signed in" on the sign-in page. Ticked: the sign-in stays on this device. Not ticked: a marker cookie is
// set, and while it's there every sign-in cookie is saved without an end date, so the browser drops them (and the
// marker) when it's closed. Used everywhere the sign-in cookies are written: the browser, the server and the proxy.
export const NOT_KEPT_COOKIE = "hireme-not-kept"

/** A sign-in cookie's options, without an end date when the sign-in isn't kept. Removing a cookie (maxAge 0) stays as it is. */
export function keepOptions<T extends { maxAge?: number; expires?: Date }>(options: T, notKept: boolean): T {
  return notKept && options.maxAge !== 0 ? { ...options, maxAge: undefined, expires: undefined } : options
}

/** Remembers the checkbox, just before signing in. */
export function setKeepSignedIn(keep: boolean) {
  document.cookie = `${NOT_KEPT_COOKIE}=1; path=/; samesite=lax${keep ? "; max-age=0" : ""}`
}
