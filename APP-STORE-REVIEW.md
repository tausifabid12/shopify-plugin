# Submitting PingGo to the Shopify App Store

Work through the parts in order. Based on Shopify's requirements as published in
December 2026: <https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements>.
Numbers such as 1.1.2 refer to that page.

- [1. Decide first](#1-decide-first)
- [2. Deploy](#2-deploy)
- [3. Set up the app at Shopify](#3-set-up-the-app-at-shopify)
- [4. Test on a development store](#4-test-on-a-development-store)
- [5. Write the listing](#5-write-the-listing)
- [6. Give the reviewer access](#6-give-the-reviewer-access)
- [7. Submit](#7-submit)
- [8. If they reject it](#8-if-they-reject-it)

---

## 1. Decide first

Two of these can sink the submission whatever the code does.

### Billing (1.2.1)

Shopify requires every charge for the app to go through Shopify, and turning on
an automation counts against the merchant's PingGo plan, which PingGo bills
itself. A free app in front of a paid service is usually treated as off-platform
billing. Choose one:

| Option | What it takes |
|---|---|
| **Sell the plans through Shopify App Pricing** (safest) | Create plans in the Partner Dashboard and have the PingGo server honour them for stores that install from Shopify. **Not built yet.** |
| Ask Shopify for an exemption | Write to Partner Support *before* submitting and keep the written answer. |
| Make the app fully free for Shopify stores | Lift the automation limit for them, and never ask them to pay elsewhere. |

WhatsApp message charges need the same question answered: say who bills them, and
for what.

### The checkout module stays out (1.1.2)

"Apps that bypass checkout or payment processing … are prohibited." The PingGo
checkout, gateways and takeover extension are switched off in this build and not
deployed. Don't switch them on after approval: Shopify re-checks published apps
and can remove the app from every store.

### A domain

Pick a domain for the app, such as a subdomain of `pinggo.in`. It must not
contain "Shopify" or "Example", or a misspelling of either. The old
`shopify.getcreator.online` breaks that rule and no longer resolves.

### Templates are made outside the app (2.2.2)

Shopify wants off-platform features available inside the admin. Creating a
WhatsApp template and connecting a number still open PingGo web. That may be
raised in review; explain it in the testing instructions (part 6).

---

## 2. Deploy

**Server before app.** The app now asks Shopify for tokens that expire after an
hour. The old server can't renew them, so stores would stop working an hour
after being opened.

### 2a. PingGo server and dashboard

1. In the `pinggo-new-ui` folder, apply the patch and review it:

   ```bash
   git apply "E:/Work/backup/shopify-plugin-2/deploy/pinggo-server-shopify.patch"
   ```

2. Set these on the server:

   | Variable | Value |
   |---|---|
   | `SHOPIFY_APP_CLIENT_ID` | Client ID (new, needed to renew tokens) |
   | `SHOPIFY_APP_CLIENT_SECRET` | Client secret. **Missing on both servers when checked in December 2026** |
   | `SHOPIFY_APP_TOKEN_ENCRYPTION_KEY` | A long random value. If one is set already, keep it: changing it makes stored tokens unreadable |
   | `SHOPIFY_APP_SESSION_SECRET` | At least 32 random characters, the same as in the app |
   | `SHOPIFY_APP_WEBHOOK_URL` | `https://server.pinggo.in/api_v1/shopify-app/webhooks` |

3. Deploy the server and the dashboard, then check the receiver:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "X-Shopify-Hmac-Sha256: bad" \
     -d '{}' https://server.pinggo.in/api_v1/shopify-app/webhooks
   ```

   It must print **401**. `500` means the client secret is still missing, and
   no Shopify event will be processed.

### 2b. This app

1. Set the variables in `.env.example` on the host.
2. `npm ci && npm run build`, then `npm start`. `NEXT_PUBLIC_*` values are fixed
   at build time, so rebuild after changing one.
3. Behind nginx, pass the original host on, and don't add `X-Frame-Options`: it
   would block the app inside the admin. See `SHOPIFY-SETUP.md`.
4. Check that the page can be framed only by the store's admin:

   ```bash
   curl -sI "https://YOUR-DOMAIN/?embedded=1&shop=test.myshopify.com" | grep -i content-security
   ```

   Expect `frame-ancestors https://test.myshopify.com https://admin.shopify.com;`

---

## 3. Set up the app at Shopify

1. **App configuration.** Replace both `app.example.com` URLs in
   `shopify.app.toml`, then run `npx shopify app deploy`. This sends the URLs,
   the three scopes and the mandatory privacy webhooks.
2. **Distribution.** Partner Dashboard → the app → Distribution → Shopify App
   Store. This can't be changed later.
3. **IP allowlist (3.1.3).** Dev Dashboard → organization settings → Network
   policies. Create a policy with the outbound IP address of the **PingGo
   server**, assign the app to it and enforce it. The server makes all the Admin
   API calls. Allow up to 30 minutes. Without this Shopify won't list the app.
4. **Protected customer data.** Dev Dashboard → the app → Settings → Access
   requests → Manage. You can't apply while the app is in review, so do it now.
   - Customer data: *"To send customers WhatsApp messages about their own orders,
     deliveries and unfinished checkouts, set up by the merchant."*
   - Name: *"To address the customer by name in the message."*
   - Phone: *"The number the message is sent to."*
   - Address: *"The country, to put the phone number in international format, and
     the phone number on the address when the customer record has none."*
   - Email: don't request it unless you decide to use it in messages.
   - Data protection details: answer from the table below, and only what is true.
5. **Contacts.** Add an emergency developer contact (email and phone). The API
   contact email can't contain "Shopify".

### Data protection answers

| Shopify asks about | What the code does | You must confirm |
|---|---|---|
| Encryption in transit | HTTPS everywhere | Database connections use TLS |
| Encryption at rest | Shopify tokens are encrypted | Database disk **and backups** are encrypted |
| Retention | Events and open checkouts are deleted after 14 days | Message reports and workflow runs have **no expiry**. Set a period |
| Deletion | `customers/redact` and `shop/redact` delete what this app stored | PingGo inbox and contacts are separate. Decide how you delete those |
| Data requests | Logged on the server as `ACTION NEEDED` | Someone watches for them and replies within 30 days |
| Consent | The merchant decides who gets messages | Your terms require WhatsApp opt-in, above all for checkout reminders |
| Staff access, access logs, incident plan, test data kept apart | Nothing | All of it |

The privacy policy must say what Shopify customer data you take, why, how long
you keep it, and that it is passed to Meta to deliver WhatsApp messages.

---

## 4. Test on a development store

Nothing here has been run against a real store yet. Do all of it, in a normal
window and again in a Chrome incognito window.

- [ ] Install from the Dev Dashboard. Shopify's permission screen comes first,
      then the PingGo form **inside the admin**, with no new tab
- [ ] Create an account; the dashboard opens and names the right store
- [ ] Sign out, sign in with an existing account
- [ ] Reload on a deeper page, such as Templates: you stay on it
- [ ] Open a second store in the same browser: each shows its own account
- [ ] "Create a template" opens PingGo web already signed in
- [ ] Turn on every automation, choose a template, and trigger it:

| Automation | How to trigger it |
|---|---|
| Order confirmation, Cash on delivery | Place an order. Then a prepaid one: the COD message must **not** go out |
| Payment confirmation | Mark an order as paid |
| Order cancelled, Order refunded | Cancel one, refund one |
| Order shipped | Fulfil an order with a tracking number |
| Out for delivery, Delivered, Delivery feedback | Needs a carrier that reports status to Shopify |
| Abandoned checkout reminder | Enter a phone number at checkout and leave. It arrives 30 to 35 minutes later. Repeat and complete the order: nothing arrives |

- [ ] Leave the app for more than an hour, then ship an order: the message still
      arrives. This proves the token renews
- [ ] Uninstall, then reinstall: it opens again. Automations are paused, so turn
      them back on
- [ ] Dev Dashboard → send test `customers/redact`, `customers/data_request` and
      `shop/redact` webhooks: each returns 200

One PingGo account follows one Shopify store, the one linked last. Don't promise
multi-store support in the listing.

---

## 5. Write the listing

| Field | Limit | Suggestion |
|---|---|---|
| Name | 30 characters, brand first | `PingGo WhatsApp Notifications` |
| Subtitle | One phrase, no statistics | `Order, delivery and checkout updates on WhatsApp` |
| Introduction | 100 characters | `Keep customers informed on WhatsApp, from order confirmation to delivery.` |
| Details | 500 characters | See below |
| Features | 80 characters each | See below |
| Icon | 1200×1200 PNG or JPEG | No text, no Shopify bag or logo |
| Screenshots | 3 to 6, 1600×900 | Each one different, showing the app itself |
| Feature image | 1600×900 | One focal point. A 2 to 3 minute video also works |

**Details**

> PingGo sends your customers WhatsApp messages when something happens to their
> order: placed, paid, shipped, delivered, cancelled or refunded. It can also
> remind them about a checkout they left unfinished. You choose the template,
> the conditions and the delay for each message. Messages use WhatsApp templates
> approved by Meta, sent from your own WhatsApp Business number.

**Features**

- Order, payment, cancellation and refund messages
- Shipping and delivery updates with tracking details
- Reminders for unfinished checkouts, with follow-ups
- Conditions and delays for each message
- Recent activity for each message you set up

**Rules that catch people out**

- The app icon used inside this app is a shopping bag. Make sure the listing icon
  doesn't resemble Shopify's.
- No prices, statistics, reviews, "best", "first" or guarantees in text or images.
- No browser window, desktop or real customer details in screenshots.
- Prices go only in Pricing details, including WhatsApp charges.
- Language: English only, because the interface is.
- State that a WhatsApp Business account is needed.
- The app doesn't need the Online Store channel.

---

## 6. Give the reviewer access

Reviewers can't get a template approved by Meta while they wait, so prepare an
account that already works:

- A PingGo account with a connected WhatsApp number, **several approved
  templates**, and an active plan
- No OTP or two-factor step, and it must keep working after the app is published
- A development store as the demo store, with products and shipping set up

**Screencast**, in English or with English subtitles: install, sign in, turn on
Order confirmation, choose a template, save, place an order, show the message
arriving on a phone. Then a checkout reminder and an uninstall.

**Testing instructions** to adapt:

> 1. Install the app and approve the permissions.
> 2. On "Connect your PingGo account", sign in with EMAIL / PASSWORD. No code is
>    needed.
> 3. Open WhatsApp and turn on "Order confirmation", then Configure.
> 4. Choose the template TEMPLATE NAME, map the fields and save.
> 5. Place a test order using a phone number that has WhatsApp. The message
>    arrives within a minute.
> 6. "Abandoned checkout reminder" is sent 30 minutes after a customer leaves.
>
> WhatsApp requires Meta to approve every template, which can take up to a day,
> so this account has approved ones. Creating a template opens PingGo, because it
> goes through Meta's own approval.

---

## 7. Submit

1. Optional but worthwhile: have an AI agent review the code against Shopify's
   rules with the [Shopify AI Toolkit](https://shopify.dev/docs/api/ai-toolkit).
2. Partner Dashboard → the app → Distribution → open the **Shopify App Store
   review** page. It walks through configuration, listing and customer data.
3. Run the **automated checks** until they all pass. They include the privacy
   webhooks and their signature check.
4. Allow `noreply@shopify.com` in the mailbox you gave as the submission email.
5. Submit.

Limits: one new app in review at a time, and if your organization already has
published apps, each needs 10 installs on paid stores first.

---

## 8. If they reject it

Reply to the email, fix **every** point, deploy, and resubmit with a note on what
changed. Two rounds without fixing the points, or no reply, pauses the app for a
period that grows each time.

| Likely reason | Where it's handled |
|---|---|
| Off-platform billing | Part 1. Code can't fix this |
| Reviewer couldn't sign in or had no template | Part 6 |
| Privacy webhooks fail | Part 2a, the 401 check |
| App can be framed by any site, or doesn't load | `src/proxy.ts`, nginx headers |
| Asks for scopes it doesn't need | `shopify.app.toml`, with a reason for each |
| Leaves the admin | Part 1. Templates and number connection |
