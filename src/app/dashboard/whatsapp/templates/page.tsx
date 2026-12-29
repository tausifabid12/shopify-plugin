"use client"

import * as React from "react"
import { AlertTriangle, FileText, Info, Loader2, RefreshCw, SearchX } from "lucide-react"

import { PinggoButton, PinggoLink } from "@/components/pinggo-link"
import { PillTabs, SearchField } from "@/components/pg-controls"
import { EmptyState, HeroBadge, Notice, PageHero, Panel, PG_SECONDARY, StatusPill } from "@/components/pg-kit"
import { PINGGO_PATHS } from "@/lib/pinggo-handoff"
import { cn } from "@/lib/utils"
import { useShopifyAutomations } from "../components/shopify-automation-provider"
import { TemplatesEmptyState } from "../components/templates-empty-state"

/**
 * Read-only view of the merchant's approved WhatsApp templates.
 *
 * Templates can't be authored here — Meta has to approve every one, and that
 * whole flow lives in PingGo web. What this page is for is answering the
 * question a merchant actually arrives with while building an automation:
 * "which templates can I pick from, and how do I get another one?" Showing the
 * list is the honest answer to the first half; the hand-off button is the
 * answer to the second.
 */
export default function TemplatesPage() {
  const { templates, loading, error, reload } = useShopifyAutomations()
  const [refreshing, setRefreshing] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [category, setCategory] = React.useState("all")

  const handleRefresh = React.useCallback(async () => {
    setRefreshing(true)
    try {
      await reload()
    } finally {
      setRefreshing(false)
    }
  }, [reload])

  const sorted = React.useMemo(
    () => [...templates].sort((a, b) => a.name.localeCompare(b.name)),
    [templates]
  )

  const categories = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of sorted) {
      const c = (t.category ?? "").toUpperCase()
      if (c) counts.set(c, (counts.get(c) ?? 0) + 1)
    }
    return [...counts.entries()]
  }, [sorted])

  const query = search.trim().toLowerCase()
  const shown = sorted.filter(
    (t) =>
      (category === "all" || (t.category ?? "").toUpperCase() === category) &&
      (!query || t.name.toLowerCase().includes(query))
  )

  return (
    <div className="flex flex-col gap-4 @container">
      <PageHero
        compact
        badge={
          loading ? (
            <HeroBadge tone="neutral">Loading templates…</HeroBadge>
          ) : sorted.length > 0 ? (
            <HeroBadge live>{sorted.length} approved by Meta</HeroBadge>
          ) : (
            <HeroBadge tone="warning">None approved yet</HeroBadge>
          )
        }
        headline={[["The messages your"], ["automations", { accent: "send." }]]}
        description="Approved WhatsApp templates your automations can pick from. Write and submit new ones in PingGo web — you stay signed in when you go there."
        actions={
          <>
            <PinggoButton path={PINGGO_PATHS.createTemplate} className="h-11 px-5">
              Create a template
            </PinggoButton>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className={PG_SECONDARY}
            >
              <RefreshCw className={cn(refreshing && "animate-spin")} />
              Refresh
            </button>
          </>
        }
        steps={["Write it in PingGo", "Meta approves it", "Pick it in an automation"]}
      />

      {error ? (
        <Notice tone="danger" icon={AlertTriangle} title="Couldn't load templates">
          {error}
        </Notice>
      ) : null}

      {!loading && !error && sorted.length === 0 ? (
        <TemplatesEmptyState />
      ) : (
        <Panel
          icon={FileText}
          title="Approved templates"
          subtitle={
            loading
              ? "Loading…"
              : query || category !== "all"
                ? `${shown.length} of ${sorted.length} shown`
                : `${sorted.length} ${sorted.length === 1 ? "template" : "templates"} · ready for automations`
          }
          actions={
            <>
              <SearchField value={search} onChange={setSearch} placeholder="Search templates" />
              {categories.length > 1 && (
                <PillTabs
                  label="Filter by category"
                  value={category}
                  onChange={setCategory}
                  options={[
                    { value: "all", label: "All" },
                    ...categories.map(([c, count]) => ({ value: c, label: titleCase(c), count })),
                  ]}
                />
              )}
            </>
          }
          footer={
            <div className="flex items-center justify-between gap-3 px-6 py-3 text-[12.5px] text-[var(--pg-muted)]">
              <span>Need to edit one? Templates are changed and re-approved in PingGo.</span>
              <PinggoLink path={PINGGO_PATHS.templates} className="text-[12.5px] text-[var(--pg-brand-strong)]">
                Manage in PingGo
              </PinggoLink>
            </div>
          }
        >
          {loading ? (
            <div className="flex items-center gap-2 px-6 py-8 text-sm text-[var(--pg-muted)]">
              <Loader2 className="size-4 animate-spin" />
              Loading templates…
            </div>
          ) : shown.length === 0 ? (
            <EmptyState icon={SearchX} title="No templates match">
              Try another name or category.
            </EmptyState>
          ) : (
            <div>
              <div className="pg-table-head hidden grid-cols-[1fr_9rem_9rem_7rem] gap-4 px-6 py-3 sm:grid">
                <span>Template</span>
                <span>Category</span>
                <span>Language</span>
                <span className="text-right">Status</span>
              </div>
              <ul>
                {shown.map((template) => (
                  <li
                    key={template.id}
                    className="pg-row grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-6 py-3.5 sm:grid-cols-[1fr_9rem_9rem_7rem]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-emerald-500/[0.09] text-emerald-700">
                        <FileText className="size-4" />
                      </span>
                      <p className="truncate text-sm font-semibold text-[var(--pg-ink)]">{template.name}</p>
                    </div>
                    <span className="hidden text-[13px] text-[var(--pg-muted)] sm:block">
                      {template.category ? titleCase(template.category) : "—"}
                    </span>
                    <span className="hidden font-mono text-[12.5px] text-[var(--pg-muted)] sm:block">
                      {template.language || "—"}
                    </span>
                    <span className="flex justify-end">
                      <StatusPill tone="success">Approved</StatusPill>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      )}

      {/* Why there's nothing to edit here. Sits below the list so it explains
          rather than blocks. */}
      <Notice icon={Info} title="Templates are managed in PingGo web.">
        Writing a template, adding buttons or variables, and submitting it for
        Meta approval all happen there. Approved templates appear in this list
        and in every automation&apos;s template picker.
      </Notice>
    </div>
  )
}

/** "MARKETING" → "Marketing". */
function titleCase(value: string) {
  const v = value.toLowerCase().replace(/_/g, " ")
  return v.charAt(0).toUpperCase() + v.slice(1)
}
