import "server-only"

import { cache } from "react"

import { getPinggoCredentials } from "@/lib/pinggo"
import { PINGGO_API_BASE } from "@/lib/pinggo-api"

/**
 * The signed-in merchant's PingGo profile, for display.
 *
 * PingGo has no `/me` endpoint; its own dashboard reads `GET /vendors/:userId`
 * (the vendor record keyed by user id), so this does the same.
 *
 * Server-only, and deliberately reduced to display fields: the raw vendor
 * document also carries bank details, an AI provider API key and the vendor's
 * PingGo security key. None of that may reach a client component, so nothing
 * but `PinggoProfile` leaves this file.
 */

export interface PinggoProfile {
  userId: string
  /** "Priya Sharma" — or the username/email when no name is on file. */
  displayName: string
  firstName?: string
  lastName?: string
  email?: string
  /** Formatted for display, e.g. "+91 98765 43210". */
  phone?: string
  username?: string
  companyName?: string
  website?: string
  /** Business logo URL, used as the avatar. */
  logoUrl?: string
  status?: string
  referralCode?: string
  /** ISO date the account was created. */
  memberSince?: string
}

type VendorDoc = {
  userId?: string
  companyName?: string
  website?: string
  logo?: string | null
  username?: string
  fullName?: { firstName?: string; lastName?: string } | string
  email?: string
  mobile?: { isd?: string | number; number?: string | number }
  status?: string
  vendorReferralCode?: string
  createdAt?: string
}

/** The PingGo JWT's own claims — a fallback when the vendor record is absent. */
type TokenClaims = {
  email?: string
  username?: string
  mobile?: { isd?: string | number; number?: string | number } | string
}

function formatPhone(mobile?: VendorDoc["mobile"] | string): string | undefined {
  if (!mobile) return undefined
  if (typeof mobile === "string") return mobile || undefined
  const number = String(mobile.number ?? "").trim()
  if (!number) return undefined
  const isd = String(mobile.isd ?? "").replace(/^\+/, "").trim()
  const pretty = /^\d{10}$/.test(number) ? `${number.slice(0, 5)} ${number.slice(5)}` : number
  return isd ? `+${isd} ${pretty}` : pretty
}

/**
 * Reads the JWT payload without verifying it. Safe here because the result is
 * only ever *displayed* back to the person holding the token — every request
 * that matters is still verified by the PingGo backend.
 */
function decodeClaims(token: string): TokenClaims {
  try {
    const payload = token.split(".")[1]
    if (!payload) return {}
    const json = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(
      "utf8"
    )
    return JSON.parse(json) as TokenClaims
  } catch {
    return {}
  }
}

/**
 * Cached per request, so the layout (sidebar) and the page can both ask for
 * the profile without a second round trip.
 */
export const getPinggoProfile = cache(async (): Promise<PinggoProfile | null> => {
  const { apiKey, userId } = await getPinggoCredentials()
  if (!apiKey || !userId) return null

  let vendor: VendorDoc | null = null
  try {
    const res = await fetch(`${PINGGO_API_BASE}/vendors/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    })
    if (res.ok) {
      const json = (await res.json()) as { data?: VendorDoc | null }
      vendor = json.data ?? null
    }
  } catch {
    // Fall through to the token's own claims — a name in the sidebar is not
    // worth failing the page over.
  }

  const claims = decodeClaims(apiKey)

  const full = vendor?.fullName
  const firstName = typeof full === "string" ? full.split(" ")[0] : full?.firstName?.trim()
  const lastName =
    typeof full === "string" ? full.split(" ").slice(1).join(" ") : full?.lastName?.trim()
  const name = [firstName, lastName].filter(Boolean).join(" ")

  const email = vendor?.email || claims.email
  const username = vendor?.username || claims.username

  return {
    userId,
    displayName: name || vendor?.companyName || username || email || "PingGo account",
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    email: email || undefined,
    phone: formatPhone(vendor?.mobile) ?? formatPhone(claims.mobile),
    username: username || undefined,
    companyName: vendor?.companyName || undefined,
    website: vendor?.website || undefined,
    logoUrl: vendor?.logo || undefined,
    status: vendor?.status || undefined,
    referralCode: vendor?.vendorReferralCode || undefined,
    memberSince: vendor?.createdAt || undefined,
  }
})

/** "Priya Sharma" → "PS"; falls back to the first character. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}
