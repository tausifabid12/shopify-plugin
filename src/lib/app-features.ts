/**
 * Which parts of the app this build contains.
 *
 * The hosted checkout replaces Shopify's own. App Store requirement 1.1.2
 * prohibits that ("Apps that bypass checkout or payment processing, or register
 * any transactions through the Shopify API in connection with such activity"),
 * so it is left out unless a build asks for it.
 *
 * This is NOT a switch to flip once the app is approved: Shopify re-checks
 * published apps, and its API terms apply to unlisted apps too. Only turn it on
 * for a deployment Shopify has authorised in writing. See APP-STORE-REVIEW.md.
 */
export const CHECKOUT_MODULE_ENABLED =
  process.env.NEXT_PUBLIC_CHECKOUT_MODULE === "true"
