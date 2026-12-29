import "server-only"

import { cache } from "react"
import { cookies, headers } from "next/headers"

import { sessionFromIdToken } from "@/lib/embedded-session"

/**
 * Who is making this request.
 *
 * `apiKey` holds the PingGo JWT. It is sent to the PingGo server as
 * `Authorization: Bearer <token>`, which derives the user from it.
 */
export type PinggoCredentials = {
  apiKey: string | undefined
  userId: string | undefined
  /** The Shopify store the app is open for, when opened from the admin. */
  shop: string | undefined
}

/**
 * The ID token App Bridge attached to this request wins over the cookies: it
 * names the store that is open right now, while cookies are shared by every
 * store opened in the same browser.
 */
export const getPinggoCredentials = cache(async (): Promise<PinggoCredentials> => {
  const authorization = (await headers()).get("authorization") ?? ""
  const idToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1]
  if (idToken) {
    const session = await sessionFromIdToken(idToken)
    if (session.ok) {
      return { apiKey: session.token, userId: session.userId, shop: session.shop }
    }
    // The store was unlinked, so a cookie left from before must not open it.
    if (session.reason === "not_linked") {
      return { apiKey: undefined, userId: undefined, shop: undefined }
    }
  }

  const store = await cookies()
  return {
    apiKey: store.get("pinggo_token")?.value || undefined,
    userId: store.get("pinggo_user_id")?.value || undefined,
    shop: store.get("shopify_shop")?.value || undefined,
  }
})

export async function hasPinggoCredentials(): Promise<boolean> {
  const { apiKey, userId } = await getPinggoCredentials()
  return Boolean(apiKey && userId)
}
