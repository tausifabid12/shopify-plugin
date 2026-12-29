"use client"

import { useMemo, useState } from "react"
import { AlertTriangle, Loader2, MessageCircle, SearchX, Store } from "lucide-react"

import { EmptyState, Notice, Panel } from "@/components/pg-kit"
import { PillTabs, SearchField } from "@/components/pg-controls"
import type { FeatureItem } from "@/lib/feature-types"
import { whatsappFeatureSections } from "@/lib/whatsapp-features"
import { useShopifyAutomations } from "./shopify-automation-provider"
import { FeatureGridCard } from "./feature-grid-card"

type Filter = "all" | "on" | "off" | "unavailable"

/**
 * Every automation in one panel, as PingGo web lists bulk messages: search,
 * a status filter with live counts, then the cards grouped by section.
 */
export function FeatureSectionGrid({ className }: { className?: string }) {
  const { loading, error, store, automationsByFeature, triggersByTopic } = useShopifyAutomations()
  const storeDisconnected = !loading && !error && store?.status !== "active"
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<Filter>("all")

  const statusOf = useMemo(() => {
    return (f: FeatureItem): Exclude<Filter, "all"> => {
      if (f.shopifyTopic && automationsByFeature[f.id]?.status === "active") return "on"
      if (!loading && f.shopifyTopic && !triggersByTopic[f.shopifyTopic]) return "unavailable"
      return "off"
    }
  }, [automationsByFeature, triggersByTopic, loading])

  const offered = useMemo(
    () =>
      whatsappFeatureSections.map((s) => ({
        ...s,
        items: s.items.filter((f) => !f.retired || statusOf(f) === "on"),
      })),
    [statusOf]
  )

  const counts = useMemo(() => {
    const c = { on: 0, off: 0, unavailable: 0 }
    for (const s of offered) for (const f of s.items) c[statusOf(f)]++
    return c
  }, [offered, statusOf])
  const total = counts.on + counts.off + counts.unavailable

  const query = search.trim().toLowerCase()
  const sections = offered
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (f) =>
          (filter === "all" || statusOf(f) === filter) &&
          (!query ||
            f.title.toLowerCase().includes(query) ||
            f.description.toLowerCase().includes(query))
      ),
    }))
    .filter((s) => s.items.length > 0)

  const shown = sections.reduce((sum, s) => sum + s.items.length, 0)
  const subtitle = loading
    ? "Loading…"
    : query || filter !== "all"
      ? `${shown} of ${total} shown`
      : `${counts.on} on · ${total} automations`

  return (
    <div id="automations" className={className}>
      <div className="flex flex-col gap-3">
        {!loading && error && (
          <Notice tone="danger" icon={AlertTriangle} title="Could not reach PingGo">
            {error}. Toggles may not save until the connection is restored.
          </Notice>
        )}

        {storeDisconnected && (
          <Notice tone="warning" icon={Store} title="Your Shopify store isn't connected">
            Open PingGo from your Shopify admin to install the app, then turn automations on here.
          </Notice>
        )}

        <Panel
          icon={MessageCircle}
          title="All automations"
          subtitle={subtitle}
          actions={
            <>
              <SearchField value={search} onChange={setSearch} placeholder="Search automations" />
              <PillTabs
                label="Filter by status"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "on", label: "On", count: counts.on },
                  { value: "off", label: "Off", count: counts.off },
                  { value: "unavailable", label: "Unavailable", count: counts.unavailable },
                ]}
              />
            </>
          }
        >
          {loading && (
            <div className="flex items-center gap-2 border-b border-black/[0.05] bg-[#f1f9f4] px-6 py-2.5 text-[12.5px] font-medium text-[#3f6b55]">
              <Loader2 className="size-3.5 animate-spin" />
              Loading automation status…
            </div>
          )}

          {sections.length === 0 ? (
            <EmptyState icon={SearchX} title="No automations match">
              Try another word, or{" "}
              <button
                type="button"
                className="font-semibold text-[var(--pg-brand-strong)] underline-offset-4 hover:underline"
                onClick={() => {
                  setSearch("")
                  setFilter("all")
                }}
              >
                clear the filters
              </button>
              .
            </EmptyState>
          ) : (
            <div className="flex flex-col">
              {sections.map((section) => (
                <section key={section.title} className="border-b border-black/[0.05] last:border-b-0">
                  <div className="pg-table-head flex items-center justify-between gap-4 px-6 py-2.5">
                    <span>{section.title}</span>
                    <span className="font-medium normal-case tracking-normal opacity-80">
                      {section.items.length} {section.items.length === 1 ? "automation" : "automations"}
                    </span>
                  </div>
                  {section.description && (
                    <p className="px-6 pt-4 text-[13px] text-[var(--pg-muted)]">{section.description}</p>
                  )}
                  <div className="grid gap-3 p-4 sm:grid-cols-2 @5xl:grid-cols-3 @xl/list:px-6">
                    {section.items.map((feature) => (
                      <FeatureGridCard key={feature.id} feature={feature} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
