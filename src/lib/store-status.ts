import "server-only"

import { getPinggoCredentials } from "@/lib/pinggo"
import {
  fetchShopifyAutomations,
  fetchShopifyStore,
  type IShopifyStore,
} from "@/lib/shopify-app-api"

export type StoreStatus =
  | { ok: true; store: IShopifyStore | null; connected: boolean; live: number }
  | { ok: false }

/** What PingGo actually knows about the store, for pages that report on it. */
export async function getStoreStatus(): Promise<StoreStatus> {
  const { apiKey } = await getPinggoCredentials()
  if (!apiKey) return { ok: false }
  try {
    const [store, automations] = await Promise.all([
      fetchShopifyStore(apiKey),
      fetchShopifyAutomations(apiKey),
    ])
    return {
      ok: true,
      store: store ?? null,
      connected: store?.status === "active",
      live: (automations ?? []).filter((a) => a.status === "active").length,
    }
  } catch (err) {
    console.error("[store-status]", err)
    return { ok: false }
  }
}
