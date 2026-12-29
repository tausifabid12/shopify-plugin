import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { appUrl } from "@/lib/app-url"
import { validShop } from "@/lib/shopify-admin-url"

/**
 * Proxy (Next.js 16's replacement for middleware). Two jobs:
 *
 *  1. Framing. Every page may be framed only by the admin of the shop it was
 *     opened for, and by nobody when there is no shop. App review rejects a
 *     missing or wildcard `frame-ancestors`.
 *  2. Sessions. /dashboard needs a PingGo session. A page Shopify has just
 *     opened always goes through the bootstrap at `/`, because an existing
 *     cookie may belong to another store opened in the same browser.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  if (pathname.startsWith("/dashboard")) {
    const openedByShopify =
      searchParams.has("id_token") || searchParams.get("embedded") === "1"
    // App Bridge puts a fresh ID token on same-origin fetches. It is verified
    // where it is used (src/lib/pinggo.ts); here it only means "let it through".
    const hasSession =
      request.headers.get("authorization")?.startsWith("Bearer ") ||
      (request.cookies.has("pinggo_token") && request.cookies.has("pinggo_user_id"))

    if (openedByShopify || !hasSession) {
      // Shopify's parameters must survive, or the bootstrap can't tell it is
      // embedded and shows the standalone sign-in page inside the admin.
      return NextResponse.redirect(
        appUrl(request, "/", { ...Object.fromEntries(searchParams), next: pathname })
      )
    }
  }

  const shop =
    validShop(searchParams.get("shop")) ??
    validShop(request.cookies.get("shopify_shop")?.value)

  const response = NextResponse.next()
  response.headers.set(
    "Content-Security-Policy",
    shop
      ? `frame-ancestors https://${shop} https://admin.shopify.com;`
      : "frame-ancestors 'none';"
  )
  return response
}

export const config = {
  matcher: ["/", "/dashboard/:path*"],
}
