import type { NextRequest } from "next/server"

import { installUrl, validShop } from "@/lib/shopify-admin-url"

/**
 * GET /api/auth?shop=<store>.myshopify.com
 *
 * Shopify installs the app and grants its scopes itself (managed installation,
 * from shopify.app.toml), so there is no OAuth redirect to build here. This
 * only forwards older links to Shopify's own install screen.
 */
export async function GET(request: NextRequest) {
  const shop = validShop(request.nextUrl.searchParams.get("shop"))
  if (!shop) {
    return Response.json(
      { error: "Missing or invalid `shop` query parameter." },
      { status: 400 }
    )
  }
  return Response.redirect(installUrl(shop), 302)
}
