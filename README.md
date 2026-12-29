# PingGo for Shopify

Sends a store's customers WhatsApp messages about orders, deliveries and
unfinished checkouts. Runs inside the Shopify admin. The PingGo server receives
the Shopify events and sends the messages.

```bash
cp .env.example .env.local   # then fill it in
npm install
npm run dev
```

- [APP-STORE-REVIEW.md](APP-STORE-REVIEW.md): deploying, and getting through app review
- [SHOPIFY-SETUP.md](SHOPIFY-SETUP.md): local setup with a tunnel, and nginx
- [CHECKOUT-LAUNCH.md](CHECKOUT-LAUNCH.md): the checkout module, off by default
