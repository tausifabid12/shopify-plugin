/**
 * Deep links into PingGo web, with the merchant signed in on arrival.
 *
 * A handful of things live only in PingGo web — WhatsApp templates have to be
 * submitted to Meta for approval there, WhatsApp numbers are connected through
 * Facebook there, and flows built in the flow builder can only be edited there.
 * Every link out of this app to one of those screens goes through
 * `/api/pinggo/handoff`, which carries the merchant's session across so they
 * never see a login form.
 *
 * Paths below are PingGo web routes, not routes in this app.
 */

/** PingGo web origin, with any trailing slash removed. */
export const PINGGO_DASHBOARD_URL = (
  process.env.NEXT_PUBLIC_PINGGO_DASHBOARD_URL ?? ""
).replace(/\/+$/, "")

export const PINGGO_PATHS = {
  templates: "/whatsapp/templates",
  createTemplate: "/whatsapp/templates/create",
  /**
   * PingGo web's WhatsApp settings: the Facebook connect flow when nothing is
   * connected, account health when something is. Not the older
   * `/whatsapp/connect-whastsapp-with-facebook` page — that one's save step is
   * commented out, so a merchant could finish it and still not be connected.
   */
  connectWhatsapp: "/settings/whatsapp",
  /** Name, email, phone and business details are edited here. */
  profile: "/settings/general",
  workflow: (workflowId: string) => `/webhooks-v2/${workflowId}`,
} as const

/**
 * Keeps `next` to a path on PingGo itself. `//evil.com` and `/\evil.com` are
 * both read as protocol-relative URLs by browsers, so neither gets through.
 */
export function safePinggoPath(raw: string | null | undefined): string {
  const value = raw?.trim() ?? ""
  if (!value.startsWith("/")) return "/dashboard"
  if (value.startsWith("//") || value.startsWith("/\\")) return "/dashboard"
  return value
}

/** Plain link target for a PingGo screen; `PinggoHandoffLink` adds the sign-in. */
export function pinggoHandoffHref(path: string): string {
  return `/api/pinggo/handoff?next=${encodeURIComponent(path)}`
}
