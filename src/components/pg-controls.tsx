"use client"

import { Search, X } from "lucide-react"

import { cn } from "@/lib/utils"

export type PillTab<T extends string> = { value: T; label: string; count?: number }

/** Filter tabs as a chip with a highlighted pill, as on PingGo's list pages. */
export function PillTabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (value: T) => void
  options: PillTab<T>[]
  /** Accessible name of the tab list. */
  label: string
}) {
  return (
    <div className="pg-no-scrollbar -mx-1 overflow-x-auto px-1 py-1">
      <div role="tablist" aria-label={label} className="pg-chip relative inline-flex min-w-max rounded-full p-1">
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(o.value)}
              className={cn(
                "relative h-8 rounded-full px-3.5 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-400/50",
                active
                  ? "bg-emerald-500/15 text-[var(--pg-brand-strong)] ring-1 ring-emerald-500/25 ring-inset"
                  : "text-[var(--pg-muted)] hover:text-[var(--pg-ink)]"
              )}
            >
              {o.label}
              {o.count !== undefined && o.count > 0 && (
                <span className="ml-1.5 text-[11px] tabular-nums opacity-60">{o.count}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Rounded search field with a clear button. */
export function SearchField({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <label
      className={cn(
        "pg-chip flex h-10 min-w-0 items-center gap-2 rounded-full px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-emerald-400/40 @2xl/list:w-60",
        className
      )}
    >
      <Search className="size-4 shrink-0 text-[var(--pg-muted)]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--pg-ink)] outline-none placeholder:text-[var(--pg-muted)]/80 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="grid size-5 shrink-0 place-items-center rounded-full text-[var(--pg-muted)] hover:bg-black/5 hover:text-[var(--pg-ink)]"
        >
          <X className="size-3.5" />
        </button>
      )}
    </label>
  )
}
