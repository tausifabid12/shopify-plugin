import "server-only"

import { getPinggoCredentials } from "@/lib/pinggo"
import { PINGGO_API_BASE, fetchWhatsappTemplates } from "@/lib/pinggo-api"

/**
 * The merchant's connected WhatsApp Business account(s), as PingGo stored them
 * when the account was connected through Facebook (`GET /vendor-details/:id`).
 *
 * Distinguishes "not connected" from "couldn't ask": the existing
 * `fetchVendorWhatsappDetails` returns null for both, which is fine for the
 * automations screens but not for a page whose whole job is to say which one
 * it is — telling a merchant to connect an account they already connected,
 * because the API blinked, sends them through Facebook for nothing.
 */

export interface WhatsappNumber {
  name: string
  phoneNumber: string
  phoneNumberId: string
  verificationStatus?: string
  /** GREEN | YELLOW | RED | UNKNOWN. PingGo spells the field `qualityRatting`. */
  quality?: string
  platformType?: string
}

export interface WhatsappBusiness {
  businessId: string
  businessName: string
  numbers: WhatsappNumber[]
}

export type WhatsappAccountState =
  | {
      state: "connected"
      businesses: WhatsappBusiness[]
      metaUserId?: string
      /** Approved templates, or null when they couldn't be counted. */
      approvedTemplates: number | null
      totalTemplates: number | null
    }
  | { state: "not_connected" }
  | { state: "error"; message: string }

type RawDetails = {
  metaUserId?: string
  business?: Array<{
    businessId?: string
    businessName?: string
    phoneNumbers?: Array<{
      name?: string
      phoneNumber?: string
      phoneNumberId?: string
      verificationStatus?: string
      qualityRatting?: string
      platformType?: string
    }>
  }>
}

export async function getWhatsappAccount(): Promise<WhatsappAccountState> {
  const { apiKey, userId } = await getPinggoCredentials()
  if (!apiKey || !userId) {
    return { state: "error", message: "Your PingGo session has ended. Reopen the app to sign in again." }
  }

  let raw: RawDetails | null
  try {
    const res = await fetch(`${PINGGO_API_BASE}/vendor-details/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    })
    // PingGo answers 200 with `data: null` when nothing is connected; any
    // non-2xx is a failure to find out, not an answer.
    if (!res.ok) {
      return {
        state: "error",
        message: `PingGo didn't return your WhatsApp details (${res.status}). Try again in a moment.`,
      }
    }
    const json = (await res.json()) as { data?: RawDetails | null }
    raw = json.data ?? null
  } catch {
    return {
      state: "error",
      message: "We couldn't reach PingGo to load your WhatsApp details. Try again in a moment.",
    }
  }

  const businesses: WhatsappBusiness[] = (raw?.business ?? []).map((b) => ({
    businessId: b.businessId ?? "",
    businessName: b.businessName || "WhatsApp Business account",
    numbers: (b.phoneNumbers ?? []).map((n) => ({
      name: n.name || "",
      phoneNumber: n.phoneNumber || "",
      phoneNumberId: n.phoneNumberId || "",
      verificationStatus: n.verificationStatus,
      quality: n.qualityRatting,
      platformType: n.platformType,
    })),
  }))

  // The same test PingGo web uses: an account only counts once it has a number.
  if (!businesses.some((b) => b.numbers.length > 0)) {
    return { state: "not_connected" }
  }

  let approvedTemplates: number | null = null
  let totalTemplates: number | null = null
  try {
    const templates = await fetchWhatsappTemplates(apiKey, userId)
    totalTemplates = templates.length
    approvedTemplates = templates.filter((t) => t.status.toUpperCase() === "APPROVED").length
  } catch {
    // A count is a nicety on this page; the account details still stand.
  }

  return {
    state: "connected",
    businesses,
    metaUserId: raw?.metaUserId,
    approvedTemplates,
    totalTemplates,
  }
}
