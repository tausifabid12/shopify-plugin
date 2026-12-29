import type { CSSProperties, ElementType, ReactNode } from "react"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * PingGo page kit — the building blocks of PingGo web's WhatsApp pages
 * (Bulk messages, Templates, …), rebuilt without its animation library so the
 * Shopify app looks and behaves like the same product. Styling lives in
 * globals.css (`.pg-*`).
 *
 * A page is: a PageHero (what it's for + the one main action), optionally a
 * SideTile beside it, then a Panel holding the list with its search, filters
 * and the main action again.
 */

/** Class recipes so every main / secondary action matches. */
export const PG_PRIMARY =
  "pg-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-emerald-400/45 disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0"

export const PG_SECONDARY =
  "pg-btn-secondary inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0"

/** Delay for the staggered entrance (`.pg-rise`). */
export function rise(delay: number): CSSProperties {
  return { "--pg-d": `${delay}s` } as CSSProperties
}

// ─── Tiles ────────────────────────────────────────────────────────────────────

type Tone = "green" | "violet" | "sky" | "amber"

const GLOWS: Record<Tone, [string, string]> = {
  green: ["bg-emerald-300/35", "bg-amber-200/40"],
  violet: ["bg-violet-300/35", "bg-sky-200/35"],
  sky: ["bg-sky-300/35", "bg-emerald-200/30"],
  amber: ["bg-amber-200/45", "bg-emerald-200/30"],
}

/** Crisp glass tile with two soft colour glows behind its content. */
export function GlassTile({
  children,
  className,
  tone = "green",
  interactive,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  tone?: Tone
  interactive?: boolean
  delay?: number
}) {
  const [a, b] = GLOWS[tone]
  return (
    <div
      style={rise(delay)}
      className={cn("pg-glass pg-rise", interactive && "pg-glass--interactive", className)}
    >
      <span aria-hidden className={cn("pg-glow -top-24 -right-16 size-80", a)} />
      <span aria-hidden className={cn("pg-glow right-1/4 -bottom-28 size-72", b)} />
      {children}
    </div>
  )
}

const ICON_TONES: Record<Tone, string> = {
  green: "from-[#22c55e] to-[#15803d] shadow-[0_10px_22px_-10px_rgba(21,128,61,0.8)]",
  violet: "from-[#a78bfa] to-[#6d28d9] shadow-[0_10px_22px_-10px_rgba(109,40,217,0.7)]",
  sky: "from-[#38bdf8] to-[#0369a1] shadow-[0_10px_22px_-10px_rgba(3,105,161,0.7)]",
  amber: "from-[#fbbf24] to-[#d97706] shadow-[0_10px_22px_-10px_rgba(217,119,6,0.7)]",
}

/** Glossy squircle icon, as the feature tiles in PingGo's sidebar. */
export function IconTile({
  icon: Icon,
  tone = "green",
  size = "md",
  className,
}: {
  icon: ElementType
  tone?: Tone
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center bg-gradient-to-b text-white",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-gradient-to-b after:from-white/45 after:to-transparent after:to-50%",
        ICON_TONES[tone],
        size === "sm" && "size-8 rounded-[10px] [&_svg]:size-4",
        size === "md" && "size-10 rounded-[12px] [&_svg]:size-[18px]",
        size === "lg" && "size-11 rounded-[14px] [&_svg]:size-5",
        className
      )}
    >
      <Icon />
    </span>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

/** One line of the headline; wrap the accent word in `{ accent: "word" }`. */
export type HeadlinePart = string | { accent: string }

/**
 * The top tile of a page: a live status line, a short headline with one green
 * accent word, one sentence on what the page does, the main action, and up to
 * three steps. `aside` shows beside it when there's room.
 */
export function PageHero({
  badge,
  headline,
  description,
  actions,
  steps,
  note,
  aside,
  compact,
  className,
}: {
  badge?: ReactNode
  headline: HeadlinePart[][]
  description: string
  actions?: ReactNode
  steps?: string[]
  note?: ReactNode
  aside?: ReactNode
  compact?: boolean
  className?: string
}) {
  return (
    <GlassTile className={cn("@container/hero", className)}>
      <div className="flex h-full flex-col gap-6 p-6 @3xl/hero:flex-row @3xl/hero:items-center @xl/hero:px-7">
        <div className={cn("flex min-w-0 flex-1 flex-col", compact ? "gap-2.5" : "gap-3")}>
          {badge}
          <h1
            className={cn(
              "font-bold leading-[1.08] tracking-[-0.035em] text-[var(--pg-ink)]",
              compact ? "text-[clamp(1.5rem,3.6cqi,2rem)]" : "text-[clamp(1.75rem,5cqi,2.6rem)]"
            )}
          >
            {headline.map((line, li) => (
              <span key={li} className="pg-rise block" style={rise(0.1 + li * 0.12)}>
                {line.map((part, pi) => (
                  <span key={pi}>
                    {pi > 0 && " "}
                    {typeof part === "string" ? part : <span className="pg-accent">{part.accent}</span>}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className="pg-rise max-w-md text-[14px] leading-relaxed text-[var(--pg-muted)]" style={rise(0.35)}>
            {description}
          </p>
          {actions && (
            <div
              className="pg-rise flex flex-wrap items-center gap-3 max-sm:*:flex-1"
              style={rise(0.45)}
            >
              {actions}
            </div>
          )}
          {steps && steps.length > 0 && (
            <ol
              aria-label={`It takes ${steps.length} steps`}
              className="pg-rise flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-[var(--pg-muted)]"
              style={rise(0.55)}
            >
              {steps.map((step, i) => (
                <li key={step} className="flex items-center gap-1.5">
                  <span className="grid size-5 place-items-center rounded-full bg-emerald-500/12 text-[11px] font-bold text-emerald-700">
                    {i + 1}
                  </span>
                  <span className="font-medium text-[var(--pg-ink)]">{step}</span>
                  {i < steps.length - 1 && <ChevronRight aria-hidden className="size-3.5 opacity-60" />}
                </li>
              ))}
            </ol>
          )}
          {note}
        </div>
        {aside && (
          <div className="pg-rise hidden @3xl/hero:flex @3xl/hero:w-[42%] @3xl/hero:shrink-0" style={rise(0.4)}>
            {aside}
          </div>
        )}
      </div>
    </GlassTile>
  )
}

/** The status line above a hero's headline ("3 automations live"). */
export function HeroBadge({
  children,
  live,
  tone = "success",
}: {
  children: ReactNode
  live?: boolean
  tone?: PillTone
}) {
  const t = PILL_TONES[tone]
  return (
    <span
      className={cn(
        "pg-rise inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold",
        t.pill
      )}
    >
      <span className="relative flex size-2">
        {live && <span className={cn("pg-ping absolute inset-0 rounded-full opacity-70", t.dot)} />}
        <span className={cn("relative size-2 rounded-full", t.dot)} />
      </span>
      {children}
    </span>
  )
}

// ─── Side tile ────────────────────────────────────────────────────────────────

const SIDE_INK: Record<Tone, { ink: string; chip: string }> = {
  green: { ink: "text-emerald-700", chip: "bg-emerald-500/12 text-emerald-700" },
  violet: { ink: "text-violet-700", chip: "bg-violet-500/12 text-violet-700" },
  sky: { ink: "text-sky-700", chip: "bg-sky-500/12 text-sky-700" },
  amber: { ink: "text-amber-700", chip: "bg-amber-500/12 text-amber-700" },
}

/** The card beside a hero: an eyebrow, a short title, then something that helps act. */
export function SideTile({
  eyebrow,
  icon: Icon,
  tone = "violet",
  badge,
  title,
  description,
  children,
  footer,
  className,
}: {
  eyebrow: string
  icon: ElementType
  tone?: Tone
  badge?: ReactNode
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  className?: string
}) {
  const t = SIDE_INK[tone]
  return (
    <GlassTile tone={tone} delay={0.12} className={className}>
      <div className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1.5 text-[12px] font-semibold", t.ink)}>
            <Icon className="size-[15px]" /> {eyebrow}
          </span>
          {badge !== undefined && badge !== null && (
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums", t.chip)}>
              {badge}
            </span>
          )}
        </div>
        <div>
          <h2 className="text-[19px] font-semibold leading-tight tracking-tight text-[var(--pg-ink)]">{title}</h2>
          {description && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pg-muted)]">{description}</p>
          )}
        </div>
        {children && <div className="min-h-0 flex-1">{children}</div>}
        {footer && <div className="flex flex-wrap items-center gap-x-3 gap-y-2">{footer}</div>}
      </div>
    </GlassTile>
  )
}

// ─── Panel ────────────────────────────────────────────────────────────────────

/**
 * The list panel: a solid surface (rows stay readable), a header with the
 * feature tile, title and a live count, then search / filters / main action.
 */
export function Panel({
  icon,
  tone = "green",
  title,
  subtitle,
  actions,
  children,
  footer,
  className,
  delay = 0.2,
}: {
  icon?: ElementType
  tone?: Tone
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
  delay?: number
}) {
  return (
    <section style={rise(delay)} className={cn("pg-panel pg-rise @container/list flex min-w-0 flex-col", className)}>
      <div className="flex flex-col gap-3 p-5 pb-4 @xl/list:px-6 @3xl/list:flex-row @3xl/list:items-center @3xl/list:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {icon && <IconTile icon={icon} tone={tone} size="lg" />}
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold leading-tight tracking-tight text-[var(--pg-ink)]">
              {title}
            </h2>
            {subtitle !== undefined && (
              <p className="mt-0.5 truncate text-[13px] text-[var(--pg-muted)]">{subtitle}</p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex min-w-0 flex-col gap-2 @2xl/list:flex-row @2xl/list:items-center @2xl/list:justify-end">
            {actions}
          </div>
        )}
      </div>
      <div className="border-t border-black/[0.06]">{children}</div>
      {footer && <div className="border-t border-[var(--surface-border)]">{footer}</div>}
    </section>
  )
}

// ─── Status pill ──────────────────────────────────────────────────────────────

export type PillTone = "success" | "warning" | "danger" | "info" | "neutral" | "violet"

const PILL_TONES: Record<PillTone, { pill: string; dot: string }> = {
  success: { pill: "bg-emerald-500/12 text-emerald-700", dot: "bg-emerald-500" },
  warning: { pill: "bg-amber-500/14 text-amber-700", dot: "bg-amber-500" },
  danger: { pill: "bg-red-500/10 text-red-600", dot: "bg-red-500" },
  info: { pill: "bg-sky-500/12 text-sky-700", dot: "bg-sky-500" },
  violet: { pill: "bg-violet-500/12 text-violet-700", dot: "bg-violet-500" },
  neutral: { pill: "bg-slate-500/10 text-slate-600", dot: "bg-slate-400" },
}

/** Small rounded status label with a leading dot; `pulse` for live states. */
export function StatusPill({
  tone,
  children,
  dot = true,
  pulse,
  className,
}: {
  tone: PillTone
  children: ReactNode
  dot?: boolean
  pulse?: boolean
  className?: string
}) {
  const t = PILL_TONES[tone]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
        t.pill,
        className
      )}
    >
      {dot && (
        <span className="relative flex size-1.5">
          {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-70", t.dot)} />}
          <span className={cn("relative size-1.5 rounded-full", t.dot)} />
        </span>
      )}
      {children}
    </span>
  )
}

// ─── Notice ───────────────────────────────────────────────────────────────────

const NOTICE_TONES = {
  warning: "border-amber-500/25 bg-amber-50/90 text-amber-900 [&_[data-icon]]:text-amber-600",
  danger: "border-red-500/20 bg-red-50/90 text-red-800 [&_[data-icon]]:text-red-600",
  success: "border-emerald-500/25 bg-emerald-50/80 text-emerald-900 [&_[data-icon]]:text-emerald-600",
  neutral: "border-[var(--surface-border)] bg-white/80 text-[var(--pg-ink)] [&_[data-icon]]:text-[var(--pg-muted)]",
} as const

/** A soft, rounded notice strip (warnings, limits, connection problems). */
export function Notice({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof NOTICE_TONES
  icon?: ElementType
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "pg-rise flex flex-wrap items-center gap-3 rounded-[18px] border px-4 py-3.5 shadow-[0_10px_24px_-20px_rgba(10,70,40,0.3)]",
        NOTICE_TONES[tone],
        className
      )}
    >
      {Icon && <Icon data-icon className="mt-0.5 size-[18px] shrink-0 self-start" />}
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed">
        {title && <p className="text-sm font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5 opacity-80")}>{children}</div>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

/** Centred empty state inside a panel. */
export function EmptyState({
  icon,
  title,
  children,
  actions,
}: {
  icon: ElementType
  title: string
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <IconTile icon={icon} size="lg" />
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-semibold text-[var(--pg-ink)]">{title}</p>
        {children && (
          <p className="max-w-sm text-[13px] leading-relaxed text-[var(--pg-muted)]">{children}</p>
        )}
      </div>
      {actions && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  )
}
