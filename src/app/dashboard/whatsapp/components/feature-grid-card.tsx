"use client"

import { useState } from "react"
import Link from "next/link"
import { AlertCircle, ArrowRight, Loader2, Lock, Pencil, Sparkles } from "lucide-react"

import { StatusPill } from "@/components/pg-kit"

import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { FeatureItem } from "@/lib/feature-types"
import { useShopifyAutomations } from "./shopify-automation-provider"

export function FeatureGridCard({ feature }: { feature: FeatureItem }) {
  const { automationsByFeature, triggersByTopic, setAutomationEnabled, loading } =
    useShopifyAutomations()
  const Icon = feature.icon

  const automation = automationsByFeature[feature.id]
  // A Shopify-backed feature is only usable when the admin has enabled its event.
  const unavailable =
    !loading && Boolean(feature.shopifyTopic) && !triggersByTopic[feature.shopifyTopic!]

  // Persisted enabled state: the feature's Webhooks V2 automation is active.
  const persistedEnabled = feature.shopifyTopic ? automation?.status === "active" : false

  // Optimistic local state — starts null (unset) until context loads.
  const [optimisticEnabled, setOptimisticEnabled] = useState<boolean | null>(null)
  const [lastSynced, setLastSynced] = useState<boolean | null>(null)
  const [toggling, setToggling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sync local state to server state once loading completes (and after reloads).
  if (!loading && lastSynced !== persistedEnabled) {
    setLastSynced(persistedEnabled)
    setOptimisticEnabled(persistedEnabled)
  }

  const enabled = optimisticEnabled ?? persistedEnabled

  async function handleToggle(checked: boolean) {
    setError(null)

    setOptimisticEnabled(checked)
    setToggling(true)

    try {
      await setAutomationEnabled(feature, checked)
    } catch (err) {
      setOptimisticEnabled(!checked)
      setError(err instanceof Error ? err.message : "Failed to save. Try again.")
      console.error("[FeatureGridCard] toggle failed", err)
    } finally {
      setToggling(false)
    }
  }

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[18px] border bg-white transition-all duration-300",
        enabled
          ? "border-emerald-500/30 shadow-[0_0_0_3px_rgba(16,185,129,0.08),0_14px_30px_-20px_rgba(10,90,50,0.45)]"
          : "border-black/[0.07] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-emerald-500/25 hover:shadow-[0_18px_34px_-22px_rgba(10,90,50,0.4)]"
      )}
    >
      {enabled && (
        <span
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 size-40 rounded-full bg-emerald-300/30 blur-3xl"
        />
      )}

      {/* Top row */}
      <div className="relative flex items-start justify-between gap-3 p-4 pb-3">
        <div
          className={cn(
            "relative grid size-10 shrink-0 place-items-center rounded-[12px] transition-all duration-300",
            enabled
              ? "bg-gradient-to-b from-[#22c55e] to-[#15803d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_20px_-10px_rgba(21,128,61,0.8)]"
              : "bg-emerald-500/[0.08] text-emerald-700 group-hover:bg-emerald-500/[0.12]"
          )}
        >
          <Icon className="size-[18px]" />
        </div>

        <div className="flex items-center gap-2">
          {toggling && (
            <Loader2 className="size-3.5 animate-spin text-[var(--pg-muted)]" />
          )}
          <Switch
            checked={enabled}
            onCheckedChange={handleToggle}
            disabled={toggling || loading || (unavailable && !enabled)}
            aria-label={`Toggle ${feature.title}`}
          />
        </div>
      </div>

      {/* Content */}
      <div className="relative flex flex-1 flex-col gap-1 px-4 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-[14px] font-semibold leading-snug text-[var(--pg-ink)]">
            {feature.title}
          </h3>
          {feature.tag ? (
            <span className="inline-flex items-center rounded-full bg-violet-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-violet-700">
              {feature.tag}
            </span>
          ) : null}
        </div>
        <p className="text-[12.5px] leading-relaxed text-[var(--pg-muted)]">
          {feature.description}
        </p>

        {/* Inline error */}
        {error ? (
          <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-red-500/20 bg-red-50 px-2.5 py-2">
            <AlertCircle className="mt-px size-3.5 shrink-0 text-red-600" />
            <p className="text-[11px] leading-snug text-red-700">{error}</p>
          </div>
        ) : null}
      </div>

      {/* Footer action */}
      <div className="relative flex items-center justify-between gap-2 border-t border-black/[0.05] bg-[#fafcfb] px-4 py-2.5">
        {enabled && automation ? (
          <>
            <StatusPill tone="success" pulse>
              Live
            </StatusPill>
            <Link
              href={`/dashboard/whatsapp/${feature.id}/setup`}
              className="group/cfg inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 text-[12px] font-semibold text-[var(--pg-brand-strong)] transition-colors hover:bg-emerald-500/[0.16]"
            >
              <Pencil className="size-3.5" />
              Configure
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/cfg:translate-x-0.5" />
            </Link>
          </>
        ) : unavailable ? (
          <p className="flex items-center gap-1.5 py-1.5 text-[12px] text-[var(--pg-muted)]">
            <Lock className="size-3.5 shrink-0" />
            Not available for your store yet
          </p>
        ) : (
          <p className="flex items-center gap-1.5 py-1.5 text-[12px] text-[var(--pg-muted)]">
            <Sparkles className="size-3.5 shrink-0 text-emerald-600" />
            Turn on to set up the message
          </p>
        )}
      </div>
    </div>
  )
}
