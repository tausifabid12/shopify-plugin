"use client"

import * as React from "react"
import { FileText, RefreshCw } from "lucide-react"

import { EmptyState } from "@/components/pg-kit"
import { PinggoButton } from "@/components/pinggo-link"
import { Button } from "@/components/ui/button"
import { PINGGO_PATHS } from "@/lib/pinggo-handoff"
import { cn } from "@/lib/utils"
import { useShopifyAutomations } from "./shopify-automation-provider"

/**
 * Shown wherever a merchant needs a WhatsApp template and has none approved.
 *
 * Two things make this a dead end otherwise: templates can't be created here at
 * all (Meta has to approve them, which happens in PingGo web), and approval is
 * asynchronous — the merchant submits one, waits, and comes back. So the card
 * does both jobs: it sends them to the right screen, and it gives them a way to
 * pick the result up without hunting for a reload button.
 */
export function TemplatesEmptyState({ className }: { className?: string }) {
  const { reload } = useShopifyAutomations()
  const [refreshing, setRefreshing] = React.useState(false)

  const handleRefresh = React.useCallback(async () => {
    setRefreshing(true)
    try {
      await reload()
    } finally {
      setRefreshing(false)
    }
  }, [reload])

  return (
    <div className={cn("rounded-[18px] border border-dashed border-emerald-500/25 bg-[#f7fbf9]", className)}>
      <EmptyState
        icon={FileText}
        title="No approved templates yet"
        actions={
          <>
            <PinggoButton path={PINGGO_PATHS.createTemplate}>
              Create a template
            </PinggoButton>
            <Button variant="outline" size="lg" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw data-icon="inline-start" className={cn(refreshing && "animate-spin")} />
              {refreshing ? "Checking…" : "Check again"}
            </Button>
          </>
        }
      >
        WhatsApp only delivers messages built from templates Meta has approved.
        Create your first one in PingGo web — once it&apos;s approved it shows up
        here automatically.
      </EmptyState>
    </div>
  )
}
