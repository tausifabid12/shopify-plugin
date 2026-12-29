"use client"

import Link from "next/link"
import { FileWarning } from "lucide-react"

import { Notice } from "@/components/pg-kit"
import { PinggoButton } from "@/components/pinggo-link"
import { PINGGO_PATHS } from "@/lib/pinggo-handoff"
import { useShopifyAutomations } from "./shopify-automation-provider"

/**
 * A merchant with no approved templates can enable every automation on the
 * page and still send nothing — the template picker is the wall they hit three
 * screens later. This says so up front, once, and disappears the moment they
 * have one.
 *
 * Deliberately not an error: nothing is broken, they just haven't done the
 * step that happens elsewhere yet.
 */
export function TemplatesRequiredBanner() {
  const { templates, loading, error } = useShopifyAutomations()

  // Nothing to claim while the list is still loading, and an outright load
  // failure is not the same as "you have none".
  if (loading || error || templates.length > 0) return null

  return (
    <Notice
      tone="warning"
      icon={FileWarning}
      title="You don't have any approved WhatsApp templates yet"
      action={
        <PinggoButton path={PINGGO_PATHS.createTemplate}>Create a template</PinggoButton>
      }
    >
      Automations can be set up, but they can&apos;t send a message until at
      least one template is approved by Meta. Templates are created in PingGo
      web —{" "}
      <Link
        href="/dashboard/whatsapp/templates"
        className="font-semibold underline underline-offset-2"
      >
        see how it works
      </Link>
      .
    </Notice>
  )
}
