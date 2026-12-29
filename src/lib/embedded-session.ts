import "server-only"

import { cookies } from "next/headers"

import { PINGGO_API_BASE } from "@/lib/pinggo-api"
import { pinggoLinkStoreRequest } from "@/lib/pinggo-auth"
import {
  shopFromSessionToken,
  verifySessionToken,
} from "@/lib/shopify-session-token"
import { exchangeForOfflineToken } from "@/lib/shopify-token-exchange"

/**
 * PingGo sessions inside the Shopify admin iframe.
 *
 *     App Bridge ID token
 *         │  verified here (HS256, our client secret)
 *         ▼
 *     a shop domain we can trust
 *         │  POST /shopify-app/session  (+ shared app secret)
 *         ▼
 *     PingGo JWT for the vendor who linked that store
 *
 * The ID token is the source of truth. App Bridge adds a fresh one to every
 * same-origin `fetch`, and `sessionFromIdToken` turns it into a session with no
 * cookie involved, as App Store requirement 1.1.1 asks. The partitioned cookie
 * is only a fallback for requests App Bridge can't decorate.
 */

const TOKEN_COOKIE = "pinggo_token"
const USER_ID_COOKIE = "pinggo_user_id"
const SHOP_COOKIE = "shopify_shop"

export type SessionFailure = {
  ok: false
  reason: "invalid_token" | "not_linked" | "unavailable"
  message: string
}

type Session = { token: string; userId: string; expiresAt: number; needsToken: boolean }

export type EmbeddedSessionResult =
  | { ok: true; shop: string; userId: string; token: string }
  | SessionFailure

/** Minted sessions, reused briefly so one page view isn't several mints. */
const CACHE_MS = 60_000
const cache = new Map<string, { session: Session; until: number }>()

const unavailable = (message: string): SessionFailure => ({
  ok: false,
  reason: "unavailable",
  message,
})

/** The shop a session token vouches for, or why it can't be trusted. */
export function verifiedShop(idToken: string): { ok: true; shop: string } | SessionFailure {
  const apiKey = process.env.SHOPIFY_API_KEY
  const apiSecret = process.env.SHOPIFY_API_SECRET
  if (!apiKey || !apiSecret) {
    return unavailable("The app is not configured (SHOPIFY_API_KEY / SHOPIFY_API_SECRET).")
  }
  try {
    return {
      ok: true,
      shop: shopFromSessionToken(verifySessionToken(idToken, { apiKey, apiSecret })),
    }
  } catch (err) {
    // Normal: these tokens live about a minute, so a reloaded tab has a stale one.
    return {
      ok: false,
      reason: "invalid_token",
      message: err instanceof Error ? err.message : "Invalid session token.",
    }
  }
}

async function mint(shop: string): Promise<{ ok: true; session: Session } | SessionFailure> {
  const appSecret = process.env.SHOPIFY_APP_SESSION_SECRET
  if (!appSecret) {
    return unavailable("The app is not configured (SHOPIFY_APP_SESSION_SECRET).")
  }

  let res: Response
  try {
    res = await fetch(`${PINGGO_API_BASE}/shopify-app/session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // The whole security boundary on that endpoint. Server-side only.
        "x-shopify-app-secret": appSecret,
      },
      body: JSON.stringify({ shopDomain: shop }),
      cache: "no-store",
    })
  } catch {
    return unavailable("Could not reach PingGo. Please try again in a moment.")
  }

  const json = (await res.json().catch(() => ({}))) as {
    message?: string
    data?: { token?: string; userId?: string; expiresAt?: string; needsToken?: boolean }
  }

  if (!res.ok || !json.data?.token || !json.data.userId) {
    cache.delete(shop)
    // 404/409: never linked, or uninstalled. The merchant has to link it again.
    if (res.status === 404 || res.status === 409) {
      return {
        ok: false,
        reason: "not_linked",
        message: json.message || "This store isn't linked to a PingGo account yet.",
      }
    }
    return unavailable(json.message || "Could not start your PingGo session.")
  }

  const parsed = json.data.expiresAt ? Date.parse(json.data.expiresAt) : NaN
  const session: Session = {
    token: json.data.token,
    userId: json.data.userId,
    expiresAt: Number.isFinite(parsed) ? parsed : Date.now() + 7 * 24 * 60 * 60 * 1000,
    needsToken: json.data.needsToken === true,
  }
  cache.set(shop, { session, until: Date.now() + CACHE_MS })
  return { ok: true, session }
}

/** A session for a request that carries an ID token. Writes no cookies. */
export async function sessionFromIdToken(idToken: string): Promise<EmbeddedSessionResult> {
  const verified = verifiedShop(idToken)
  if (!verified.ok) return verified

  const cached = cache.get(verified.shop)
  const minted =
    cached && cached.until > Date.now()
      ? ({ ok: true, session: cached.session } as const)
      : await mint(verified.shop)
  if (!minted.ok) return minted

  const { token, userId } = minted.session
  return { ok: true, shop: verified.shop, token, userId }
}

/**
 * Gives PingGo this store's Shopify token, linking the store to the account
 * behind `pinggoToken`. Returns an error message, or null when it worked.
 */
export async function linkStore(
  shop: string,
  idToken: string,
  pinggoToken: string
): Promise<string | null> {
  let offline
  try {
    offline = await exchangeForOfflineToken(shop, idToken)
  } catch (err) {
    console.error("[shopify] Token exchange failed for", shop, err)
    return "Shopify didn't authorise the app. Reload the page and try again."
  }

  try {
    const link = await pinggoLinkStoreRequest(pinggoToken, { shopDomain: shop, ...offline })
    if (link.ok) return null
    console.error("[shopify] PingGo rejected the store link:", link.json.message)
    return link.json.message || "PingGo couldn't link this store. Please try again."
  } catch (err) {
    console.error("[shopify] Could not link store", shop, err)
    return "We couldn't reach PingGo to link this store. Please try again."
  }
}

/**
 * Opens the app for a store: verifies the token, mints a session and stores the
 * fallback cookies. Always mints afresh, so an uninstall is noticed here.
 */
export async function establishEmbeddedSession(
  idToken: string
): Promise<EmbeddedSessionResult> {
  const verified = verifiedShop(idToken)
  if (!verified.ok) return verified
  const { shop } = verified

  const minted = await mint(shop)
  if (!minted.ok) return minted
  const { session } = minted

  // PingGo holds no usable Shopify token (an old non-expiring one, or a refresh
  // token that lapsed). The merchant is here, so replace it now. Not fatal: the
  // dashboard still opens and reports what isn't working.
  if (session.needsToken) await linkStore(shop, idToken, session.token)

  const store = await cookies()
  const options = {
    httpOnly: true,
    path: "/",
    sameSite: "none" as const,
    secure: true,
    partitioned: true,
    maxAge: Math.max(60, Math.floor((session.expiresAt - Date.now()) / 1000)),
  }
  store.set(TOKEN_COOKIE, session.token, options)
  store.set(USER_ID_COOKIE, session.userId, options)
  store.set(SHOP_COOKIE, shop, options)

  return { ok: true, shop, userId: session.userId, token: session.token }
}
