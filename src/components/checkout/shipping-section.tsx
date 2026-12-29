"use client"

import { formatMoney } from "@/lib/checkout/money"
import type { PublicCheckoutSession } from "@/lib/checkout/types"

import {
  CkAlert,
  CkBadge,
  CkGhostButton,
  CkRadioRow,
  CkSpinner,
  CkTruckIcon,
} from "./primitives"

/**
 * Delivery options (§6).
 *
 * The rates come from Shopify, quoted against the shopper's address using the
 * merchant's own shipping zones — so what appears here is exactly what the
 * merchant configured, and exactly what the created order will carry.
 *
 * Three states matter and are all handled distinctly, because collapsing them
 * is how a shopper ends up stuck:
 *
 *  - **No address yet** — say so, don't show an empty box.
 *  - **Quoting** — a spinner, because this is a round-trip to Shopify.
 *  - **Not deliverable** — Shopify returned no rate for that destination. The
 *    shopper needs to know their address is the problem, not the page.
 */

export function ShippingSection({
  session,
  onSelect,
  busy,
  disabled,
  error,
  onRetry,
  onEditAddress,
}: {
  session: PublicCheckoutSession
  onSelect: (handle: string) => void
  /** A quote is in flight. */
  busy?: boolean
  disabled?: boolean
  /** Why the last quote failed. */
  error?: string | null
  onRetry?: () => void
  onEditAddress?: () => void
}) {
  const needsShipping = session.items.length > 0
  if (!needsShipping) return null

  const hasAddress = Boolean(session.shippingAddress?.zip)

  // A failed quote blocks payment server-side, so it gets said here — with
  // the server's reason and a way out — rather than discovered at "Pay".
  if (error && !busy) {
    return (
      <CkAlert tone="error">
        <p>{error}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {onRetry && (
            <CkGhostButton onClick={onRetry} disabled={disabled}>
              Try again
            </CkGhostButton>
          )}
          {onEditAddress && (
            <CkGhostButton onClick={onEditAddress} disabled={disabled}>
              Edit address
            </CkGhostButton>
          )}
        </p>
      </CkAlert>
    )
  }

  // Before the no-address check: right after "Continue" the first save is
  // still in flight, and "enter your address" would be wrong.
  if (busy && session.shippingRates.length === 0) {
    return (
      <Placeholder icon={<CkSpinner size={16} />}>Checking delivery options…</Placeholder>
    )
  }

  if (!hasAddress) {
    return (
      <Placeholder icon={<CkTruckIcon size={18} />}>
        Enter your delivery address to see shipping options.
      </Placeholder>
    )
  }

  if (!session.shippingAvailable) {
    return (
      <CkAlert tone="error">
        We don&apos;t deliver to this address yet. Try a different PIN code, or
        contact the store.
      </CkAlert>
    )
  }

  if (session.shippingRates.length === 0) {
    return (
      <Placeholder icon={<CkTruckIcon size={18} />}>
        Shipping will be confirmed once your address is complete.
      </Placeholder>
    )
  }

  return (
    <div
      className="flex flex-col gap-2.5"
      role="radiogroup"
      aria-label="Delivery option"
      aria-busy={busy || undefined}
    >
      {session.shippingRates.map((rate) => (
        <CkRadioRow
          key={rate.handle}
          selected={session.selectedShippingRateHandle === rate.handle}
          onSelect={() => onSelect(rate.handle)}
          disabled={disabled || busy}
          title={rate.title}
          icon={<CkTruckIcon size={18} />}
          trailing={
            rate.price === 0 ? (
              <CkBadge tone="success">FREE</CkBadge>
            ) : (
              <span
                className="text-[14.5px] font-semibold tabular-nums"
                style={{ color: "var(--ck-text)" }}
              >
                {formatMoney(rate.price, session.currency)}
              </span>
            )
          }
        />
      ))}
    </div>
  )
}

/** A quiet, dashed placeholder where the delivery options will appear. */
function Placeholder({
  icon,
  children,
}: {
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      className="flex items-center gap-3 border border-dashed px-3.5 py-3.5 text-[13px]"
      style={{
        borderColor: "var(--ck-border)",
        borderRadius: "var(--ck-radius-sm)",
        color: "var(--ck-muted)",
        background: "color-mix(in srgb, var(--ck-bg) 60%, transparent)",
      }}
    >
      <span className="shrink-0 opacity-80">{icon}</span>
      {children}
    </div>
  )
}
