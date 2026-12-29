import { NextResponse, type NextRequest } from "next/server"

import { getPinggoCredentials } from "@/lib/pinggo"
import { PINGGO_DASHBOARD_URL, safePinggoPath } from "@/lib/pinggo-handoff"

/**
 * Carries the merchant's session into PingGo web, for the screens that only
 * exist there (creating templates, connecting a number, the flow builder).
 *
 * POST is the normal path. The link is clicked inside the Shopify admin, and
 * neither the partitioned cookie nor App Bridge's ID token reaches a page
 * opened in a new tab. So the click fetches the token here, where both work,
 * and posts it to PingGo from the new tab (see pinggo-handoff-link.tsx). It is
 * never put in a URL, where it would end up in history and access logs.
 *
 * GET covers opening the link another way, such as a middle click: PingGo
 * opens on the right screen and asks for a login if it needs one.
 *
 * @see pinggo-dashboard `src/app/api/sso/handoff/route.ts` for the other end.
 */

export const dynamic = "force-dynamic"

export async function POST() {
  const { apiKey } = await getPinggoCredentials()
  return NextResponse.json(
    { token: apiKey ?? null },
    { headers: { "Cache-Control": "no-store, private" } }
  )
}

export async function GET(request: NextRequest) {
  const next = safePinggoPath(request.nextUrl.searchParams.get("next"))
  return NextResponse.redirect(`${PINGGO_DASHBOARD_URL}${next}`, 303)
}
