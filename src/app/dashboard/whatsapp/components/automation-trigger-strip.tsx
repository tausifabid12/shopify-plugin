import { Webhook } from "lucide-react"

import type { IShopifyAutomation, IShopifyTrigger } from "@/lib/shopify-app-api"
import { StatusPill } from "@/components/pg-kit"

/** Shows which Shopify event triggers the automation and whether it is live. */
export function AutomationTriggerStrip({
  topic,
  trigger,
  automation,
}: {
  topic: string
  trigger?: IShopifyTrigger
  automation?: IShopifyAutomation
}) {
  const active = automation?.status === "active"

  return (
    <div className="flex flex-wrap items-center gap-3 pg-card px-5 py-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Webhook className="size-4 shrink-0" />
        Triggered by
      </div>
      <span className="text-sm font-medium text-foreground">{trigger?.name ?? topic}</span>
      <code className="rounded-md bg-emerald-500/[0.08] px-2 py-0.5 font-mono text-xs text-emerald-800">{topic}</code>
      <div className="ml-auto flex items-center gap-2">
        <StatusPill tone="violet" dot={false}>
          {trigger?.variables.length ?? 0} Shopify fields
        </StatusPill>
        <StatusPill tone={active ? "success" : "neutral"} pulse={active}>
          {active ? "Live" : "Paused"}
        </StatusPill>
      </div>
    </div>
  )
}
