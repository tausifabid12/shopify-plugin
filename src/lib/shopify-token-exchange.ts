import "server-only"

/**
 * Trades a verified App Bridge ID token for this app's offline access token.
 *
 * `expiring=1` is required for public apps (App Store requirement 3.1.2): the
 * access token lasts about an hour and comes with a refresh token, which the
 * PingGo server uses to renew it for webhooks and other background work.
 *
 * https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens
 */

export interface OfflineToken {
  accessToken: string
  scope: string
  expiresIn: number
  refreshToken: string
  refreshTokenExpiresIn: number
}

export async function exchangeForOfflineToken(
  shop: string,
  idToken: string
): Promise<OfflineToken> {
  const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: process.env.SHOPIFY_API_KEY ?? "",
      client_secret: process.env.SHOPIFY_API_SECRET ?? "",
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token: idToken,
      subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
      requested_token_type:
        "urn:shopify:params:oauth:token-type:offline-access-token",
      expiring: "1",
    }),
    cache: "no-store",
  })

  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string
    scope?: string
    expires_in?: number
    refresh_token?: string
    refresh_token_expires_in?: number
    error?: string
  }

  if (!res.ok || !json.access_token) {
    throw new Error(`Shopify token exchange failed (${res.status} ${json.error ?? ""})`)
  }
  if (!json.refresh_token || !json.expires_in || !json.refresh_token_expires_in) {
    throw new Error("Shopify returned a token that can't be refreshed.")
  }

  return {
    accessToken: json.access_token,
    scope: json.scope ?? "",
    expiresIn: json.expires_in,
    refreshToken: json.refresh_token,
    refreshTokenExpiresIn: json.refresh_token_expires_in,
  }
}
