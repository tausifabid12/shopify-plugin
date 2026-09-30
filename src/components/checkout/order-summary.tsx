"use client"

import * as React from "react"

import { formatMoney } from "@/lib/checkout/money"
import type {
  CheckoutConfigPayload,
  PublicCheckoutSession,
} from "@/lib/checkout/types"
import { cn } from "@/lib/utils"

import { CkDivider, CkTagIcon } from "./primitives"

/**
 * The order summary (§23).
 *
 * Every row is individually switchable by the merchant, so this renders what
 * they configured rather than a fixed table. On narrow screens it can collapse
 * behind a disclosure, because on a phone a five-line cart pushes the pay
 * button below the fold — which is exactly where conversions go to die.
 */

export function OrderSummary({
  session,
  config,
  collapsible,
  className,
}: {
  session: PublicCheckoutSession
  config: CheckoutConfigPayload
  /** Forces the collapsed treatment regardless of viewport (used in preview). */
  collapsible?: boolean
  className?: string
}) {
  const opts = config.orderSummary
  const canCollapse = collapsible ?? opts.collapsedOnMobile
  const [open, setOpen] = React.useState(false)

  const { totals, currency } = session
  const itemCount = session.items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <div className={cn("flex flex-col", className)}>
      {canCollapse && (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center gap-3 py-3.5 text-left outline-none @min-[768px]:hidden"
          >
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center"
              style={{
                borderRadius: "var(--ck-radius-sm)",
                background: "var(--ck-primary-wash)",
                color: "var(--ck-primary)",
              }}
            >
              <BagGlyph />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span
                className="flex items-center gap-1.5 text-[14px] font-semibold"
                style={{ color: "var(--ck-text)" }}
              >
                {open ? "Hide" : "Show"} order summary
                <svg
                  width="11"
                  height="7"
                  viewBox="0 0 12 8"
                  fill="none"
                  aria-hidden
                  style={{
                    transform: open ? "rotate(180deg)" : undefined,
                    color: "var(--ck-muted)",
                  }}
                  className="transition-transform duration-200"
                >
                  <path
                    d="M1 1.5L6 6.5L11 1.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="text-[12px]" style={{ color: "var(--ck-muted)" }}>
                {itemCount} {itemCount === 1 ? "item" : "items"}
                {totals.discount > 0 &&
                  ` · you save ${formatMoney(totals.discount, currency)}`}
              </span>
            </span>
            <span
              className="text-[17px] font-bold tabular-nums tracking-[-0.01em]"
              style={{ color: "var(--ck-text)" }}
            >
              {formatMoney(totals.total, currency)}
            </span>
          </button>
          {open && (
            <div className="@min-[768px]:hidden">
              <CkDivider />
            </div>
          )}
        </>
      )}

      <div
        className={cn(
          canCollapse && "pb-4 @min-[768px]:pb-0",
          canCollapse && !open && "hidden @min-[768px]:block",
          canCollapse && open && "animate-in fade-in-0 slide-in-from-top-1 duration-200"
        )}
      >
        {config.content?.summaryHeading !== "" && (
          // Only hidden where the collapse toggle already says it.
          <h2
            className={cn(
              "mb-4 text-[16px] font-semibold tracking-[-0.01em]",
              canCollapse && "hidden @min-[768px]:block"
            )}
            style={{ color: "var(--ck-text)" }}
          >
            {config.content?.summaryHeading || "Order summary"}
            <span className="ml-2 font-normal" style={{ color: "var(--ck-muted)" }}>
              ({itemCount} {itemCount === 1 ? "item" : "items"})
            </span>
          </h2>
        )}

        <ul className={cn("flex flex-col gap-4", canCollapse && "pt-4 @min-[768px]:pt-0")}>
          {session.items.map((item) => (
            <li key={item.variantGid} className="flex items-center gap-3.5">
              {opts.showProductImages && (
                <div
                  className="relative size-14 shrink-0"
                  style={{
                    borderRadius: "var(--ck-radius-sm)",
                    border: "1px solid var(--ck-border)",
                    background: "var(--ck-bg)",
                  }}
                >
                  {item.imageUrl ? (
                    // Plain <img>: product images come from arbitrary Shopify
                    // CDN hosts, which next/image would need configured per
                    // merchant domain.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="size-full object-cover"
                      style={{ borderRadius: "inherit" }}
                      loading="lazy"
                    />
                  ) : (
                    <span
                      className="flex size-full items-center justify-center"
                      style={{ color: "var(--ck-muted)", opacity: 0.5 }}
                    >
                      <BagGlyph />
                    </span>
                  )}
                  {opts.showQuantity && (
                    <span
                      className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums"
                      style={{
                        background: "var(--ck-text)",
                        color: "var(--ck-surface)",
                        boxShadow: "0 0 0 2px var(--ck-surface)",
                      }}
                    >
                      {item.quantity}
                    </span>
                  )}
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col">
                <span
                  className="truncate text-[13.5px] font-medium"
                  style={{ color: "var(--ck-text)" }}
                >
                  {item.title}
                </span>
                {item.variantTitle && (
                  <span className="truncate text-[12px]" style={{ color: "var(--ck-muted)" }}>
                    {item.variantTitle}
                  </span>
                )}
                {opts.showQuantity && !opts.showProductImages && (
                  <span className="text-[12px]" style={{ color: "var(--ck-muted)" }}>
                    Qty {item.quantity}
                  </span>
                )}
              </div>

              <span
                className="shrink-0 text-[13.5px] font-medium tabular-nums"
                style={{ color: "var(--ck-text)" }}
              >
                {formatMoney(item.lineTotal, currency)}
              </span>
            </li>
          ))}
        </ul>

        <div className="my-4">
          <CkDivider />
        </div>

        <dl className="flex flex-col gap-2.5">
          <SummaryRow label="Subtotal" value={formatMoney(totals.subtotal, currency)} />

          {opts.showDiscount && totals.discount > 0 && (
            <SummaryRow
              label={session.discounts[0]?.title || "Discount"}
              value={`− ${formatMoney(totals.discount, currency)}`}
              tone="positive"
            />
          )}

          {opts.showShipping && (
            <SummaryRow
              label="Shipping"
              value={
                totals.shipping > 0 ? formatMoney(totals.shipping, currency) : "Free"
              }
            />
          )}

          {opts.showTax && totals.tax > 0 && (
            <SummaryRow label="Tax" value={formatMoney(totals.tax, currency)} />
          )}

          {/* A COD handling fee, when the merchant charges one. */}
          {totals.paymentAdjustment > 0 && (
            <SummaryRow
              label="Handling fee"
              value={formatMoney(totals.paymentAdjustment, currency)}
            />
          )}
        </dl>

        {/* Tax-inclusive pricing (MRP) is the Indian norm, so the GST is stated
            rather than shown as a line that adds to the total. */}
        {opts.showTax && totals.tax === 0 && session.taxIncludedAmount > 0 && (
          <p className="mt-2 text-[11.5px]" style={{ color: "var(--ck-muted)" }}>
            Includes {formatMoney(session.taxIncludedAmount, currency)} GST
          </p>
        )}

        <div className="my-4">
          <CkDivider dashed />
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[16px] font-semibold" style={{ color: "var(--ck-text)" }}>
            Total
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium" style={{ color: "var(--ck-muted)" }}>
              {currency}
            </span>
            <span
              className="text-[22px] font-bold tabular-nums tracking-[-0.02em]"
              style={{ color: "var(--ck-text)" }}
            >
              {formatMoney(totals.total, currency)}
            </span>
          </span>
        </div>

        {opts.showDiscount && totals.discount > 0 && (
          <div
            className="mt-3 flex items-center justify-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold"
            style={{
              background: "rgba(0,128,96,0.08)",
              color: "#0a6b52",
              borderRadius: "var(--ck-radius-sm)",
            }}
          >
            <CkTagIcon size={13} />
            You&apos;re saving {formatMoney(totals.discount, currency)} on this order
          </div>
        )}
      </div>
    </div>
  )
}

function BagGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 8h14l-1 12H6L5 8z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M9 10V6.5a3 3 0 0 1 6 0V10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SummaryRow({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: "positive"
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[13.5px]" style={{ color: "var(--ck-muted)" }}>
        {label}
      </dt>
      <dd
        className="text-[13.5px] font-medium tabular-nums"
        style={{ color: tone === "positive" ? "#0a6b52" : "var(--ck-text)" }}
      >
        {value}
      </dd>
    </div>
  )
}
