"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Checkout UI primitives.
 *
 * Deliberately separate from `components/ui/*`, which is bound to the app's own
 * Polaris palette. These read their colours from the `--ck-*` custom properties
 * set by `brandingToCssVars`, so the same components render every merchant's
 * checkout — and render the customiser's preview identically.
 *
 * Nothing here hard-codes a brand colour. Colours that depend on state (hover,
 * focus, selected) are Tailwind arbitrary values over the same variables rather
 * than inline styles, because an inline style would beat the `:hover` and
 * `:focus` rules and freeze every control in its resting state.
 */

const ERROR = "#d72c0d"

// ─── Surface ──────────────────────────────────────────────────────────────────

export function CkCard({
  children,
  bordered = true,
  padding = "1.5rem",
  className,
}: {
  children: React.ReactNode
  bordered?: boolean
  padding?: string
  className?: string
}) {
  return (
    <section
      className={cn("w-full", className)}
      style={{
        background: bordered ? "var(--ck-surface)" : "transparent",
        border: bordered ? "1px solid var(--ck-border)" : "none",
        borderRadius: bordered ? "var(--ck-radius)" : 0,
        // A soft lift reads as "a card" on white-on-white themes where the
        // border alone disappears.
        boxShadow: bordered
          ? "0 1px 2px rgba(16,24,40,0.04), 0 2px 8px -2px rgba(16,24,40,0.06)"
          : undefined,
        padding,
      }}
    >
      {children}
    </section>
  )
}

/**
 * Section heading, optionally numbered.
 *
 * The step number turns into a check once the section is filled in, so a
 * shopper scrolling a long form can see at a glance what is left to do.
 */
export function CkHeading({
  children,
  show = true,
  step,
  complete,
  aside,
}: {
  children: React.ReactNode
  show?: boolean
  step?: number
  complete?: boolean
  aside?: React.ReactNode
}) {
  if (!show) return null
  return (
    <div className="mb-4 flex items-center gap-2.5">
      {step !== undefined && (
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums transition-colors duration-200"
          style={
            complete
              ? { background: "var(--ck-primary)", color: "var(--ck-button-text)" }
              : {
                  background: "var(--ck-primary-wash)",
                  color: "var(--ck-primary)",
                  boxShadow: "inset 0 0 0 1px var(--ck-primary-edge)",
                }
          }
        >
          {complete ? <CkCheckIcon size={13} /> : step}
        </span>
      )}
      <h2
        className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.01em]"
        style={{ color: "var(--ck-text)" }}
      >
        {children}
        {complete && <span className="sr-only"> (complete)</span>}
      </h2>
      {aside}
    </div>
  )
}

// ─── Fields ───────────────────────────────────────────────────────────────────

/**
 * A floating-label field (styles in globals.css, `.ck-float`).
 *
 * Optional fields say "(optional)" rather than required ones wearing a red
 * asterisk: most checkout fields are required, so marking the exceptions is
 * both quieter and what shoppers actually need to know.
 */
export function CkField({
  label,
  required,
  error,
  htmlFor,
  children,
  className,
  prefix,
  lifted,
}: {
  label: string
  required?: boolean
  error?: string
  htmlFor?: string
  children: React.ReactNode
  className?: string
  /** Fixed text inside the control's left edge, e.g. "+91". */
  prefix?: string
  /** Keep the label raised — for selects, which always show a value. */
  lifted?: boolean
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div
        className="ck-float"
        data-prefix={prefix ? "" : undefined}
        data-lifted={lifted ? "" : undefined}
        data-invalid={error ? "" : undefined}
      >
        {prefix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-1 flex w-12 items-center justify-center text-[15px] font-medium"
            style={{ color: "var(--ck-text)" }}
          >
            {prefix}
            <span
              className="absolute inset-y-2.5 right-0 w-px"
              style={{ background: "var(--ck-border)" }}
            />
          </span>
        )}
        {children}
        <label htmlFor={htmlFor} className="ck-float__label">
          {label}
          {required === false && <span className="font-normal opacity-80"> (optional)</span>}
        </label>
      </div>
      {error && <CkFieldError>{error}</CkFieldError>}
    </div>
  )
}

export function CkFieldError({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-[12.5px] font-medium animate-in fade-in-0 slide-in-from-top-1 duration-150"
      style={{ color: ERROR }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.5" r="1.2" fill="currentColor" />
      </svg>
      {children}
    </p>
  )
}

/** Shared by inputs and selects: border, hover, focus and invalid states. */
const controlClasses = (invalid?: boolean) =>
  cn(
    "w-full border px-3.5 text-[15px] outline-none",
    "transition-[border-color,box-shadow,background-color] duration-150",
    "bg-(--ck-surface) text-(--ck-text)",
    "placeholder:text-(--ck-muted)",
    "disabled:cursor-not-allowed disabled:opacity-60",
    invalid
      ? "border-[#d72c0d] focus:ring-4 focus:ring-[#d72c0d]/15"
      : cn(
          "border-(--ck-border)",
          "hover:border-[color-mix(in_srgb,var(--ck-text)_30%,var(--ck-border))]",
          "focus:border-(--ck-primary) focus:ring-4 focus:ring-(--ck-focus-ring)"
        )
  )

const controlStyle: React.CSSProperties = {
  // Taller inside a floating field (it sets --ck-field-height) to make room
  // for the lifted label; plain height everywhere else.
  height: "var(--ck-field-height, var(--ck-control-height, 2.75rem))",
  borderRadius: "var(--ck-radius-sm)",
  fontFamily: "var(--ck-font)",
}

export const CkInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function CkInput({ className, invalid, style, placeholder, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(controlClasses(invalid), className)}
      style={{ ...controlStyle, ...style }}
      aria-invalid={invalid || undefined}
      // Never empty: `:placeholder-shown` — which lowers a floating label —
      // only matches when there is placeholder text to show.
      placeholder={placeholder || " "}
      {...props}
    />
  )
})

export const CkSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }
>(function CkSelect({ className, invalid, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(controlClasses(invalid), "cursor-pointer appearance-none", className)}
      style={{
        ...controlStyle,
        // Native chevron is inconsistent across platforms; draw our own.
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8' fill='none'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%23888' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 0.9rem center",
        paddingRight: "2.5rem",
      }}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  )
})

// ─── Buttons ──────────────────────────────────────────────────────────────────

export function CkButton({
  children,
  loading,
  disabled,
  className,
  type = "button",
  onClick,
  fullWidth = true,
  variant = "primary",
  size = "md",
}: {
  children: React.ReactNode
  loading?: boolean
  disabled?: boolean
  className?: string
  type?: "button" | "submit"
  onClick?: () => void
  fullWidth?: boolean
  /** `secondary` is an outlined button for actions beside a field. */
  variant?: "primary" | "secondary"
  /** `lg` is the pay button: the one control on the page that must win. */
  size?: "md" | "lg"
}) {
  const inert = disabled || loading
  const primary = variant === "primary"

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={inert}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-2 px-5 font-semibold outline-none",
        "transition-[filter,transform,box-shadow,background-color,border-color] duration-150",
        "focus-visible:ring-4 focus-visible:ring-(--ck-focus-ring)",
        "enabled:active:scale-[0.985] disabled:cursor-not-allowed",
        primary
          ? "enabled:hover:brightness-[1.08] disabled:opacity-55"
          : cn(
              "border border-(--ck-border) bg-(--ck-surface) text-(--ck-text)",
              "enabled:hover:border-(--ck-primary) enabled:hover:text-(--ck-primary) disabled:opacity-50"
            ),
        size === "lg" ? "text-[16px]" : "text-[14px]",
        fullWidth && "w-full",
        className
      )}
      style={{
        minHeight:
          size === "lg"
            ? "calc(var(--ck-control-height, 2.75rem) + 0.5rem)"
            : "var(--ck-control-height, 2.75rem)",
        borderRadius: "var(--ck-radius-sm)",
        fontFamily: "var(--ck-font)",
        ...(primary && {
          background: "var(--ck-button)",
          color: "var(--ck-button-text)",
          boxShadow:
            size === "lg"
              ? "0 1px 2px rgba(16,24,40,0.10), 0 6px 16px -6px color-mix(in srgb, var(--ck-button) 60%, transparent)"
              : "0 1px 2px rgba(16,24,40,0.08)",
        }),
      }}
    >
      {loading && <CkSpinner />}
      {children}
    </button>
  )
}

export function CkGhostButton({
  children,
  onClick,
  className,
  disabled,
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "shrink-0 rounded-md px-1 text-[13px] font-medium underline-offset-4 outline-none",
        "hover:underline focus-visible:underline disabled:opacity-50",
        className
      )}
      style={{ color: "var(--ck-primary)" }}
    >
      {children}
    </button>
  )
}

export function CkSpinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className="shrink-0 animate-spin"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ─── Selection ────────────────────────────────────────────────────────────────

export function CkRadioRow({
  selected,
  onSelect,
  title,
  subtitle,
  trailing,
  badge,
  icon,
  disabled,
}: {
  selected: boolean
  onSelect: () => void
  title: string
  subtitle?: string
  trailing?: React.ReactNode
  badge?: React.ReactNode
  /** A leading glyph, shown in a small tile. */
  icon?: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "group flex w-full items-center gap-3 border px-3.5 text-left outline-none",
        "transition-[border-color,background-color,box-shadow] duration-150",
        "focus-visible:ring-4 focus-visible:ring-(--ck-focus-ring)",
        "disabled:cursor-not-allowed disabled:opacity-50",
        selected
          ? "border-(--ck-primary) bg-(--ck-primary-wash) shadow-[inset_0_0_0_1px_var(--ck-primary)]"
          : cn(
              "border-(--ck-border) bg-(--ck-surface)",
              "enabled:hover:border-[color-mix(in_srgb,var(--ck-text)_28%,var(--ck-border))]"
            )
      )}
      style={{
        minHeight: "3.5rem",
        paddingTop: "0.75rem",
        paddingBottom: "0.75rem",
        borderRadius: "var(--ck-radius-sm)",
      }}
    >
      {icon && (
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center transition-colors duration-150"
          style={{
            borderRadius: "var(--ck-radius-sm)",
            background: selected
              ? "var(--ck-surface)"
              : "color-mix(in srgb, var(--ck-text) 5%, var(--ck-surface))",
            color: selected ? "var(--ck-primary)" : "var(--ck-text)",
          }}
        >
          {icon}
        </span>
      )}

      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] font-semibold"
          style={{ color: "var(--ck-text)" }}
        >
          {title}
          {badge}
        </span>
        {subtitle && (
          <span className="mt-0.5 text-[12.5px] leading-snug" style={{ color: "var(--ck-muted)" }}>
            {subtitle}
          </span>
        )}
      </span>

      {trailing && <span className="shrink-0">{trailing}</span>}

      {/* On the right, where the thumb is — and so every row's text starts at
          the same edge whether or not it has an icon. */}
      <span
        aria-hidden
        className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150"
        style={{
          borderColor: selected ? "var(--ck-primary)" : "var(--ck-border)",
          background: selected ? "var(--ck-primary)" : "var(--ck-surface)",
          color: "var(--ck-button-text)",
        }}
      >
        <span
          className="transition-transform duration-150"
          style={{ transform: selected ? "scale(1)" : "scale(0)" }}
        >
          <CkCheckIcon size={11} />
        </span>
      </span>
    </button>
  )
}

export function CkBadge({
  children,
  tone = "brand",
}: {
  children: React.ReactNode
  tone?: "brand" | "success" | "warning"
}) {
  const palette = {
    brand: { bg: "var(--ck-primary-wash)", fg: "var(--ck-primary)" },
    success: { bg: "rgba(0,128,96,0.12)", fg: "#006e52" },
    warning: { bg: "rgba(255,184,0,0.18)", fg: "#7a5600" },
  }[tone]

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
      style={{ background: palette.bg, color: palette.fg }}
    >
      {children}
    </span>
  )
}

// ─── Feedback ─────────────────────────────────────────────────────────────────

export function CkAlert({
  tone = "error",
  children,
}: {
  tone?: "error" | "info" | "success"
  children: React.ReactNode
}) {
  const palette = {
    error: { bg: "rgba(215,44,13,0.07)", fg: "#b42318", border: "rgba(215,44,13,0.22)" },
    info: { bg: "var(--ck-primary-wash)", fg: "var(--ck-text)", border: "var(--ck-primary-edge)" },
    success: { bg: "rgba(0,128,96,0.08)", fg: "#0a6b52", border: "rgba(0,128,96,0.25)" },
  }[tone]

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex items-start gap-2.5 px-3.5 py-3 text-[13px] leading-snug animate-in fade-in-0 duration-200"
      style={{
        background: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
        borderRadius: "var(--ck-radius-sm)",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="mt-px shrink-0">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        {tone === "success" ? (
          <path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <path
              d={tone === "error" ? "M12 7.5v5.5" : "M12 11v5.5"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="12" cy={tone === "error" ? 16.5 : 7.8} r="1.2" fill="currentColor" />
          </>
        )}
      </svg>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function CkDivider({ dashed }: { dashed?: boolean }) {
  return dashed ? (
    <div className="w-full border-t border-dashed" style={{ borderColor: "var(--ck-border)" }} />
  ) : (
    <div className="h-px w-full" style={{ background: "var(--ck-border)" }} />
  )
}

// ─── Glyphs ───────────────────────────────────────────────────────────────────
// Inline so the checkout ships no icon library — every kilobyte on a payment
// page is a conversion cost.

/** Lock glyph for the trust line. */
export function CkLockIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5V7.5a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function CkCheckIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CkShieldIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
      <path
        d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CkTagIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
      <path
        d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.1 6.1a1.5 1.5 0 0 1-2.1 0L3.5 12.2z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="8.3" cy="8.3" r="1.5" fill="currentColor" />
    </svg>
  )
}

export function CkTruckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0">
      <path d="M2.5 6.5h11v9h-11z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M13.5 9.5h4l3 3.2v2.8h-7" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="6.5" cy="17" r="1.8" stroke="currentColor" strokeWidth="1.6" fill="var(--ck-surface)" />
      <circle cx="17" cy="17" r="1.8" stroke="currentColor" strokeWidth="1.6" fill="var(--ck-surface)" />
    </svg>
  )
}
