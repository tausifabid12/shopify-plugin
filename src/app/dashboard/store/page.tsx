import { AlertTriangle, Store } from "lucide-react"

import { Notice, StatusPill } from "@/components/pg-kit"
import { getStoreStatus } from "@/lib/store-status"

export default async function StorePage() {
  const status = await getStoreStatus()

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
            <Store className="size-4 text-muted-foreground" />
          </div>
          <h1 className="text-[22px] font-semibold text-foreground">Store</h1>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          The Shopify store linked to your PingGo account.
        </p>
      </div>

      {!status.ok ? (
        <Notice tone="danger" icon={AlertTriangle} title="Couldn't load your store">
          PingGo didn&apos;t respond. Reload the page to try again.
        </Notice>
      ) : !status.store ? (
        <Notice tone="warning" icon={Store} title="No store linked">
          Open PingGo from your Shopify admin to link a store to this account.
        </Notice>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-white shadow-[0_1px_3px_0_rgb(0,0,0,0.06)]">
          <Row label="Store">{status.store.shopName || status.store.shopDomain}</Row>
          <Row label="Shopify domain">{status.store.shopDomain}</Row>
          <Row label="Connection">
            <StatusPill tone={status.connected ? "success" : "danger"}>
              {status.connected ? "Connected" : "Uninstalled"}
            </StatusPill>
          </Row>
          <Row label="Automations on">{status.live}</Row>
          <Row label="Last event from Shopify">
            {status.store.lastWebhookAt
              ? `${new Date(status.store.lastWebhookAt).toLocaleString("en-GB", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "UTC",
                })} UTC`
              : "None yet"}
          </Row>
        </div>
      )}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate font-medium text-foreground">{children}</span>
    </div>
  )
}
