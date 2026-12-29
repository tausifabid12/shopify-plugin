import type { NextRequest } from "next/server"

import { appUrl } from "@/lib/app-url"
import { embeddedAppUrl, validShop } from "@/lib/shopify-admin-url"

/**
 * GET /api/auth/callback
 *
 * Shopify requires a public app to register a redirect URL, but with managed
 * installation nothing is exchanged here: the access token comes from the ID
 * token once the app opens (see src/lib/shopify-token-exchange.ts).
 */
export async function GET(request: NextRequest) {
  const shop = validShop(request.nextUrl.searchParams.get("shop"))
  return Response.redirect(shop ? embeddedAppUrl(shop) : appUrl(request, "/"), 302)
}
