"use client"

import Link from "next/link"
import { ArrowDown, FileText, Plus } from "lucide-react"

import { PinggoHandoffLink } from "@/components/pinggo-handoff-link"
import { PinggoLink } from "@/components/pinggo-link"
import { HeroBadge, PageHero, PG_PRIMARY, PG_SECONDARY, SideTile } from "@/components/pg-kit"
import { PINGGO_PATHS, PINGGO_DASHBOARD_URL } from "@/lib/pinggo-handoff"
import { whatsappFeatures } from "@/lib/whatsapp-features"
import { FeatureSectionGrid } from "./components/feature-section-grid"
import { useShopifyAutomations } from "./components/shopify-automation-provider"

/**
 * /dashboard/whatsapp — laid out like PingGo web's Bulk messages page: a hero
 * that says what the page is for, a side tile for the thing every automation
 * depends on (approved templates), then every automation in one searchable,
 * filterable panel.
 */
export default function WhatsAppPage() {
  const { automationsByFeature, templates, loading, error } = useShopifyAutomations()

  const live = whatsappFeatures.filter(
    (f) => f.shopifyTopic && automationsByFeature[f.id]?.status === "active"
  ).length
  const noTemplates = !loading && !error && templates.length === 0

  return (
    <div className="@container grid grid-cols-1 gap-4 @5xl:grid-cols-12 @5xl:gap-5">
      <PageHero
        className="@5xl:col-span-8"
        badge={
          loading ? (
            <HeroBadge tone="neutral">Checking your automations…</HeroBadge>
          ) : live > 0 ? (
            <HeroBadge live>
              {live} {live === 1 ? "automation" : "automations"} live
            </HeroBadge>
          ) : (
            <HeroBadge tone="neutral">No automations on yet</HeroBadge>
          )
        }
        headline={[["Message every customer,"], ["at the", { accent: "right moment." }]]}
        description="Turn on WhatsApp updates for orders, payments, shipping and abandoned checkouts. Each one sends an approved template the moment it happens in your store."
        actions={
          <>
            <a href="#automations" className={PG_PRIMARY}>
              <ArrowDown />
              Set up automations
            </a>
            <Link href="/dashboard/whatsapp/templates" className={PG_SECONDARY}>
              <FileText />
              Templates
            </Link>
          </>
        }
        steps={["Turn one on", "Pick a template", "Customers get updates"]}
      />

      <SideTile
        className="@5xl:col-span-4"
        eyebrow="Message templates"
        icon={FileText}
        tone={noTemplates ? "amber" : "violet"}
        badge={loading ? null : `${templates.length} approved`}
        title={noTemplates ? "Get a template approved." : "Ready to send."}
        description={
          noTemplates
            ? "Automations can be set up, but they can't send until Meta approves at least one template."
            : "Every automation sends one of your Meta-approved templates. Add more in PingGo web."
        }
        footer={
          <>
            {PINGGO_DASHBOARD_URL && (
              <PinggoHandoffLink
                path={PINGGO_PATHS.createTemplate}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/[0.08] px-3.5 text-[13px] font-semibold text-violet-700 transition-colors hover:border-violet-500/40 hover:bg-violet-500/[0.14]"
              >
                <Plus className="size-[15px]" />
                Create a template
              </PinggoHandoffLink>
            )}
            <PinggoLink path={PINGGO_PATHS.templates} className="text-[12.5px] text-violet-700">
              Manage in PingGo
            </PinggoLink>
          </>
        }
      >
        <TemplatePreview names={templates.slice(0, 3).map((t) => t.name)} loading={loading} />
      </SideTile>

      <FeatureSectionGrid className="col-span-full" />
    </div>
  )
}

/** A short stack of the merchant's approved templates, like a phone's chat list. */
function TemplatePreview({ names, loading }: { names: string[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-9 animate-pulse rounded-xl bg-black/[0.04]" />
        ))}
      </div>
    )
  }
  if (names.length === 0) return null
  return (
    <ul className="flex flex-col gap-1.5">
      {names.map((name) => (
        <li
          key={name}
          className="flex items-center gap-2.5 rounded-xl border border-black/[0.05] bg-white/80 px-3 py-2 text-[12.5px] font-medium text-[var(--pg-ink)]"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
          <span className="truncate">{name}</span>
          <span className="ml-auto text-[11px] font-semibold text-emerald-700">Approved</span>
        </li>
      ))}
    </ul>
  )
}
