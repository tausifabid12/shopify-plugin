/** Shop domains are always `<handle>.myshopify.com`. */
export const SHOP_DOMAIN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i

export function validShop(raw: string | null | undefined): string | null {
  const shop = raw?.trim().toLowerCase() ?? ""
  return SHOP_DOMAIN.test(shop) ? shop : null
}

const storeAdmin = (shop: string) =>
  `https://admin.shopify.com/store/${shop.replace(/\.myshopify\.com$/i, "")}`

/** The app, open inside this store's admin. */
export function embeddedAppUrl(shop: string): string {
  return `${storeAdmin(shop)}/apps/${process.env.SHOPIFY_API_KEY ?? ""}`
}

/** Shopify's install screen for this app (it opens the app if already installed). */
export function installUrl(shop: string): string {
  return `${storeAdmin(shop)}/oauth/install?client_id=${encodeURIComponent(process.env.SHOPIFY_API_KEY ?? "")}`
}
