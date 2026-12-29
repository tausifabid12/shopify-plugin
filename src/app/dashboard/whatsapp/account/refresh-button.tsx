"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Re-runs the page's server fetch. The account is connected in another tab
 * (PingGo web, via Facebook), so this is how the merchant brings the result
 * back here without reloading the whole Shopify admin.
 */
export function RefreshButton({
  children = "Refresh",
  variant = "outline",
}: {
  children?: React.ReactNode
  variant?: "outline" | "default"
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()

  return (
    <Button
      variant={variant}
      size="lg"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw data-icon="inline-start" className={cn(pending && "animate-spin")} />
      {children}
    </Button>
  )
}
