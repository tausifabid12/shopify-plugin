import { redirect } from "next/navigation"

import { EmbeddedBootstrap } from "@/components/embedded-bootstrap"
import { PinggoAuthForm } from "@/components/pinggo-auth-form"
import { hasPinggoCredentials } from "@/lib/pinggo"
import { installUrl, validShop } from "@/lib/shopify-admin-url"

/** Only a dashboard path may be returned to; anything else could be a redirect off-site. */
function safeNext(next: string | undefined): string {
  return next && /^\/dashboard(\/[\w-]+)*$/.test(next) ? next : "/dashboard"
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    shop?: string
    host?: string
    embedded?: string
    id_token?: string
    next?: string
    switch?: string
  }>
}) {
  const params = await searchParams
  const { host, embedded, id_token: idToken } = params
  const shop = validShop(params.shop)
  const next = safeNext(params.next)

  /**
   * Running inside the Shopify admin iframe.
   *
   * Shopify marks embedded loads with `embedded=1` and always sends `host`.
   * An existing cookie is ignored on purpose: it may belong to another store
   * opened in the same browser. The bootstrap asks Shopify which store this is.
   */
  if (embedded === "1" || host) {
    return (
      <EmbeddedBootstrap
        urlIdToken={idToken}
        shop={shop ?? undefined}
        next={next}
        switchAccount={params.switch === "1"}
      />
    )
  }

  // Opened for a store but outside its admin: Shopify's own install and
  // permission screen comes before anything of ours.
  if (shop) redirect(installUrl(shop))

  if (await hasPinggoCredentials()) redirect(next)

  return (
    <div className="flex min-h-svh">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-105 lg:shrink-0 lg:flex-col lg:justify-between bg-[#1a1a2e] px-10 py-12">
        <div className="flex items-center gap-3">
          {/* Shopify-style bag icon */}
          <div className="flex size-9 items-center justify-center rounded-lg bg-[#008060]">
            <svg viewBox="0 0 24 24" className="size-5 fill-white">
              <path d="M15.337 6.293c-.15-.9-.674-1.68-1.424-2.18a2.99 2.99 0 0 0-3.826 0c-.75.5-1.274 1.28-1.424 2.18L7.5 6.75l-.75 10.5h10.5l-.75-10.5-1.163-.457ZM12 4.5a1.5 1.5 0 0 1 1.29.735c.207.343.296.747.247 1.147L12 5.925l-1.537.457a1.502 1.502 0 0 1 1.537-1.882Z" />
            </svg>
          </div>
          <span className="text-lg font-semibold text-white">PingGo</span>
        </div>

        <div className="flex flex-col gap-8">
          <div>
            <h2 className="text-2xl font-bold text-white leading-snug">
              WhatsApp updates<br />for your Shopify store
            </h2>
            <p className="mt-3 text-sm text-white/60 leading-relaxed">
              Message customers about their orders, deliveries and unfinished
              checkouts, using your own approved WhatsApp templates.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {[
              "Order, payment and refund updates",
              "Shipping and delivery updates",
              "Abandoned checkout reminders",
              "Conditions and delays for each message",
            ].map((point) => (
              <div key={point} className="flex items-center gap-3">
                <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#008060]/30">
                  <svg viewBox="0 0 12 12" className="size-3 fill-[#00d4a1]">
                    <path d="M10.28 2.28 3.989 8.575 1.695 6.28A1 1 0 0 0 .28 7.695l3 3a1 1 0 0 0 1.414 0l7-7A1 1 0 0 0 10.28 2.28Z" />
                  </svg>
                </div>
                <span className="text-sm text-white/70">{point}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-[#f6f6f7] px-4 py-12 sm:px-8">
        <div className="w-full max-w-110">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-md bg-[#008060]">
              <svg viewBox="0 0 24 24" className="size-4 fill-white">
                <path d="M15.337 6.293c-.15-.9-.674-1.68-1.424-2.18a2.99 2.99 0 0 0-3.826 0c-.75.5-1.274 1.28-1.424 2.18L7.5 6.75l-.75 10.5h10.5l-.75-10.5-1.163-.457ZM12 4.5a1.5 1.5 0 0 1 1.29.735c.207.343.296.747.247 1.147L12 5.925l-1.537.457a1.502 1.502 0 0 1 1.537-1.882Z" />
              </svg>
            </div>
            <span className="text-base font-semibold text-foreground">PingGo</span>
          </div>

          <div className="mb-6">
            <h1 className="text-xl font-semibold text-foreground">
              Sign in to PingGo
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              To connect a store, open PingGo from your Shopify admin.
            </p>
          </div>

          <PinggoAuthForm />
        </div>
      </div>
    </div>
  )
}
