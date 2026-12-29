# Connecting to Shopify — install and test

> **For the App Store, use [APP-STORE-REVIEW.md](APP-STORE-REVIEW.md) instead.**
> This page covers local setup and the checkout module. That module is off unless
> `NEXT_PUBLIC_CHECKOUT_MODULE=true`, and Shopify prohibits it in public apps. To
> work on it you also need the scopes `write_orders`, `write_draft_orders`,
> `read_products` and `write_products`, and the `extension_directories` line in
> `shopify.app.toml` removed.

Getting from "the code is written" to "I clicked Buy on a real store and paid".

Run `npm run checkout:doctor` at any point — it checks everything below and
tells you what's still wrong.

---

## The shape of it

Three pieces have to be reachable, and two of them need public HTTPS:

```
Shopify dev store
      │  OAuth + storefront
      ▼
Next.js app  ──── needs a PUBLIC HTTPS URL (tunnel)
  · merchant dashboard        localhost:3000
  · shopper checkout
      │
      ▼
PingGo API   ──── needs a PUBLIC HTTPS URL (gateway webhooks
  · /checkout/*                 + the shopper's browser calls it)
  · /shopify-app/*
      │
      ▼
MongoDB · Redis · Razorpay · PhonePe
```

The theme app extension is a fourth piece, but you don't need it for the first
test — see Stage 3.

---

## Stage 0 — Backend ✅ already deployed

Checked against `server.pinggo.in` in December 2026:

- `/api_v1/checkout/overview` → **401** (route exists, auth rejected)
- `/api_v1/shopify-app/triggers` → **401**
- `/api_v1/checkout/public/sessions` with an empty body → **400** with our own
  validation errors

So both modules are live. Nothing to do here unless the doctor says otherwise.

Why it mattered: the OAuth callback calls `/shopify-app/stores/link`. Had that
404'd, the app would have appeared to install fine and then every checkout
screen would have said "Connect your Shopify store".

**Still worth checking on the server** — routes being mounted doesn't prove the
environment is configured. These are only read when they're used, so a missing
one fails later, not at boot:

```bash
CHECKOUT_ENABLED=true
CHECKOUT_CREDENTIAL_ENCRYPTION_KEY=<32+ random chars — NOT the Shopify token key>
CHECKOUT_APP_URL=https://<your tunnel or app domain>
CHECKOUT_API_URL=https://server.pinggo.in
```

`CHECKOUT_CREDENTIAL_ENCRYPTION_KEY` is the one that bites: it's only touched
when you save gateway credentials, so a missing key surfaces as a 500 on the
Gateways page rather than at startup.

If you ever need to redeploy:

```bash
CHECKOUT_ENABLED=true
CHECKOUT_CREDENTIAL_ENCRYPTION_KEY=<32+ random chars — NOT the Shopify token key>
CHECKOUT_APP_URL=https://<your tunnel or app domain>
CHECKOUT_API_URL=https://server.pinggo.in
```

```bash
cd /home/ubuntu/pinggo/pinggo-server
npm run build-force
ls dist/modules/dashboard/checkout      # must exist
pm2 restart /home/ubuntu/pinggo/ecosystem.config.js --update-env
```

Then `npm run checkout:doctor` from your machine — both backend lines must read
**deployed (401)**. A 401 is success here. A 404 means the build didn't land.

---

## Stage 1 — Shopify app + tunnel

### 1a. Partner account and dev store

1. Sign up at <https://partners.shopify.com> (free)
2. **Stores → Add store → Create development store**
3. Add a couple of products with stock, and set a price on each
4. **Settings → Shipping and delivery** — make sure a zone covers the address
   you'll test with. No zone means the checkout correctly says "we don't
   deliver here"
5. **Settings → Taxes** — set up GST if you want to test tax

### 1b. Create the app

In the Partner Dashboard: **Apps → Create app → Create app manually**. Name it
anything.

From the app's **Configuration** page copy the **Client ID** and **Client
secret**.

### 1c. Start a tunnel

Shopify requires public HTTPS. On Windows 11:

```powershell
winget install --id Cloudflare.cloudflared
```

Then, in its own terminal:

```bash
npm run tunnel
```

It prints something like `https://tidy-otter-marsh.trycloudflare.com`. Keep
this terminal open — **the URL changes every time you restart it**, and you have
to update three places when it does (below). If that gets tiresome, set up a
named Cloudflare tunnel on a subdomain you own for a stable URL.

### 1d. Fill in the config

In `.env.local`:

```bash
SHOPIFY_API_KEY=<Client ID>
SHOPIFY_API_SECRET=<Client secret>
APP_URL=https://<your-tunnel>.trycloudflare.com
NEXT_PUBLIC_CHECKOUT_APP_URL=https://<your-tunnel>.trycloudflare.com
```

In `shopify.app.toml`:

```toml
client_id = "<Client ID — same value as SHOPIFY_API_KEY>"
application_url = "https://<your-tunnel>.trycloudflare.com"

[auth]
redirect_urls = [ "https://<your-tunnel>.trycloudflare.com/api/auth/callback" ]
```

In the **Partner Dashboard → Configuration**:

- **App URL**: `https://<your-tunnel>.trycloudflare.com`
- **Allowed redirection URL**: `https://<your-tunnel>.trycloudflare.com/api/auth/callback`

Also request **Protected customer data** access on that page — reading a
shopper's name, phone and address requires it.

Then:

```bash
npm run checkout:doctor    # everything should be green
npm run dev
```

### 1e. Install on the dev store

Run `npx shopify app deploy`, then install from the Dev Dashboard (the app →
**Install app**). Shopify asks for the permissions and opens the app in the
admin, where you sign in to PingGo and the store is linked.

---

## Stage 2 — Test the checkout (no extension needed)

### 2a. Connect Razorpay in test mode

1. <https://dashboard.razorpay.com> → switch to **Test Mode**
2. **Account & Settings → API keys → Generate test key**
3. In your app: **Dashboard → Checkout → Gateways**, paste Key ID + Key secret,
   **Connect gateway**
4. Press **Test connection** — it must verify
5. Copy the **webhook URL** shown on that page into Razorpay:
   **Settings → Webhooks → Add**, subscribe to `payment.captured`,
   `payment.failed`, `refund.processed`, `refund.failed`. Set a secret, paste it
   back into the Gateways page

### 2b. Set up the checkout

- **Checkout → Routing**: enable **UPI** and **Cards**, primary = Razorpay
- **Checkout → Customize**: set a colour or two, then **Publish**
  (the storefront switch stays locked until something is published)
- **Checkout → Offers** *(optional)*: add a pay-online discount so you can see
  per-method pricing work

### 2c. Mint a checkout and pay

Get a variant id: open a product in the Shopify admin, click a variant, and
take the number from the URL (`.../variants/45678901234567`).

```bash
npm run checkout:session -- <your-store>.myshopify.com 45678901234567 1
```

It prints a checkout URL. Open it and you should see your branding, your
product, delivery options quoted from your Shopify shipping zones, and tax.

Pay with a [Razorpay test card](https://razorpay.com/docs/payments/payments/test-card-details/) —
`4111 1111 1111 1111`, any future expiry, any CVV.

### 2d. Check it actually worked

- Success screen shows an order number within ~25s
- **Shopify admin → Orders**: the order exists, **Paid**, tagged
  `pinggo-checkout`, marked as a test order
- **Dashboard → Checkout → Transactions**: the transaction, with Razorpay's
  payment id
- **Dashboard → Checkout → Sessions → (the session)**: the full timeline, from
  creation through webhook to order creation

Then work through `CHECKOUT-LAUNCH.md` Part 2 — especially **B1** (replay the
webhook from the Razorpay dashboard and confirm you still have exactly one
order) and **B7** (break the Shopify token, pay, and watch the order retry).

---

## Stage 3 — The theme app extension

Only once Stage 2 works. This is what replaces the storefront's Buy button.

```bash
npm run extension:deploy
```

The CLI will ask you to log in and confirm the app. It reads `client_id` from
`shopify.app.toml`, so make sure that's right first.

Then, in the dev store: **Online Store → Themes → Customize → App embeds →
enable "PingGo Checkout"**, and Save.

Finally, in your app: **Checkout → Overview → turn on "Checkout on your
storefront"**.

Now add a product to the cart on the storefront and click Checkout — you should
land on your own checkout instead of Shopify's.

If you land on Shopify's checkout instead, that's the extension **failing open**
on purpose. Check, in order: the app embed is enabled; the storefront switch is
on; the browser console for a failed call to `/checkout/public/config/...`.

---

## Embedded mode

The app runs **embedded** — inside the Shopify admin iframe.

That iframe is a third-party context, where the PingGo session cookie is
neither stored nor sent. Shopify's own guidance is blunt about it: cookie
sessions are "not available to you and never will be", and session tokens are
required for embedded apps. So the session is established differently:

```
Shopify admin iframe
      │  App Bridge mints a session token (id_token), ~1 min TTL
      ▼
src/lib/shopify-session-token.ts   verifies it: HS256 with our client
      │                            secret, aud, exp/nbf, iss vs dest
      ▼  a shop domain we can trust
POST /shopify-app/session          + SHOPIFY_APP_SESSION_SECRET
      │
      ▼  PingGo returns the JWT of the vendor who installed that store
Set-Cookie … SameSite=None; Secure; Partitioned
      │
      ▼
dashboard renders in the iframe
```

The cookie is **partitioned** (CHIPS): the browser keys it to
(admin.shopify.com, our origin), so it works inside the iframe and is invisible
to the first-party site. That isolation is the point — unpartitioned
third-party cookies are being removed by browsers anyway.

### Setup

1. Generate one secret and put the **same value** in both places:
   ```bash
   openssl rand -base64 48
   ```
   - `SHOPIFY_APP_SESSION_SECRET` in the Shopify app's environment
   - `SHOPIFY_APP_SESSION_SECRET` in `pinggo-server`'s environment
2. Redeploy both.
3. Partner Dashboard → Configuration → **Embed app in Shopify admin: ON**.
4. Open the app from the Shopify admin.

### Linking a store the first time

It happens inside the admin. When the store isn't linked yet, the app shows the
PingGo sign-in form. `/api/shopify/connect` then signs the merchant in, exchanges
the session token for a Shopify access token, and gives it to the PingGo server.
Shopify handles installation and permissions itself, so there is no OAuth
redirect in this app.

Access tokens last an hour. The PingGo server renews them.

## Running behind nginx

If you deploy behind a reverse proxy — as production does —
nginx **must** forward the original Host. Its default is
`Host: $proxy_host`, which sends `localhost:3003` upstream. Next.js then builds
redirects on that origin, and the merchant's browser is sent to
`https://localhost:3003`, which fails with *"localhost sent an invalid
response"* mid-install.

```nginx
location / {
    proxy_pass         http://127.0.0.1:3003;
    proxy_http_version 1.1;

    # The important one. Without it nginx sends Host: 127.0.0.1:3003
    # and every redirect points at the server's own loopback.
    proxy_set_header   Host              $host;
    proxy_set_header   X-Forwarded-Host  $host;
    proxy_set_header   X-Forwarded-Proto $scheme;
    proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header   X-Real-IP         $remote_addr;

    proxy_set_header   Upgrade    $http_upgrade;
    proxy_set_header   Connection "upgrade";
}
```

Then `sudo nginx -t && sudo systemctl reload nginx`.

A wrong `Host` breaks two things, in two different and confusing ways:

1. **Route-handler redirects** go to `https://localhost:3003` → *"localhost sent
   an invalid response"*. Worked around in `src/lib/app-url.ts`.
2. **Server Actions are silently rejected.** Next compares the browser's
   `Origin` against the `Host` it received and aborts on a mismatch as CSRF
   protection. The browser shows *nothing at all* — a form just stops working.
   Worked around by `experimental.serverActions.allowedOrigins` in
   `next.config.ts`. The giveaway is in the server log:
   `host header with value localhost:3003 does not match origin header … Aborting the action.`

Both workarounds are belt-and-braces. Fix the `Host` header and neither is
doing any work — but leave them in, because anything else that reads the Host
header would be wrong too.

**`APP_URL` must be set in the deployed environment**, not just in your local
`.env.local`. It is read at runtime, so a change needs a restart but not a
rebuild. `NEXT_PUBLIC_*` values are different: they are inlined at build time,
so changing those needs a full `npm run build` before restarting.

## When the tunnel URL changes

Every `npm run tunnel` restart gives a new URL. Update all four:

1. `.env.local` → `APP_URL` and `NEXT_PUBLIC_CHECKOUT_APP_URL`
2. `shopify.app.toml` → `application_url` and `redirect_urls`
3. Partner Dashboard → App URL and Allowed redirection URL
4. Server `.env` → `CHECKOUT_APP_URL`, then `pm2 restart`

Restart `npm run dev` after, and re-run `npm run checkout:doctor`.

This is the single most annoying part of local Shopify development. A named
Cloudflare tunnel on your own subdomain removes it entirely and is
worth the ten minutes.

---

## Things that will trip you up

| Symptom | Cause |
|---|---|
| Checkout says "Connect your Shopify store" | Backend wasn't deployed when you installed — redeploy, then reinstall the app |
| 404 on any `/checkout/*` call | `checkout` module not in `dist/` |
| Tax and shipping both zero | `write_draft_orders` scope missing — add it and **reinstall**; scope changes aren't retroactive |
| "We don't deliver to this address" | No Shopify shipping zone covers it |
| OAuth loops back to sign-in | Tunnel URL doesn't match `APP_URL` |
| Sign-in button does nothing — no error, no navigation | Next rejected the Server Action because `Origin` ≠ `Host`. Fix nginx's `Host` header; `experimental.serverActions.allowedOrigins` in `next.config.ts` covers it meanwhile. Check the server log for "Invalid Server Actions request" |
| Redirected to `https://localhost:3003` | Same `Host` header cause, in a route handler. Deploy the `src/lib/app-url.ts` fix and correct nginx |
| Order created but unpaid | Webhook secret mismatch — recheck the value in Razorpay and in Gateways |
| Payment succeeds, no order | Expected if Shopify rejected it — look at **Checkout → Orders** for the error, fix it, hit Retry |
| Extension does nothing | App embed not enabled, or the storefront switch is off |
