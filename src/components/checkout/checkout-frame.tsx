"use client"

import * as React from "react"

import { formatMoney } from "@/lib/checkout/money"
import {
  isValidEmail,
  isValidIndianPin,
  isValidPhone,
  normalizePhone,
} from "@/lib/checkout/regions"
import {
  content,
  isFieldRequired,
  isFieldVisible,
  layoutSpec,
} from "@/lib/checkout/theme"
import type {
  CheckoutAddress,
  CheckoutConfigPayload,
  CheckoutContact,
  OfferNudge,
  PaymentMethodKey,
  PublicCheckoutSession,
  PublicPaymentMethod,
} from "@/lib/checkout/types"
import { cn } from "@/lib/utils"

import { AddressSection, type AddressErrors } from "./address-section"
import { ContactSection, type ContactErrors } from "./contact-section"
import { CouponField } from "./coupon-field"
import { OrderSummary } from "./order-summary"
import { PaymentSection } from "./payment-section"
import { RecognitionPanel, type RecognitionState } from "./recognition-panel"
import { ShippingSection } from "./shipping-section"
import {
  CkAlert,
  CkButton,
  CkCard,
  CkCheckIcon,
  CkHeading,
  CkLockIcon,
  CkShieldIcon,
  CkTagIcon,
  CkTruckIcon,
} from "./primitives"

/**
 * The checkout, as a pure presentational component.
 *
 * It owns no data fetching and no side effects: everything arrives as props.
 * That is what lets `CheckoutShell` drive it with a live session and the
 * customiser's preview drive it with sample data — the merchant previews the
 * real component, not a mock-up that will drift from it.
 *
 * Layout, colours, copy, field visibility and summary rows all come from
 * `config`. Nothing below is hard-coded to one merchant's taste.
 */

export interface CheckoutFrameProps {
  config: CheckoutConfigPayload
  session: PublicCheckoutSession
  paymentMethods: PublicPaymentMethod[]

  contact: CheckoutContact
  address: CheckoutAddress
  contactErrors?: ContactErrors
  addressErrors?: AddressErrors

  onContactChange: (patch: Partial<CheckoutContact>) => void
  onContactBlur?: () => void
  onAddressChange: (patch: Partial<CheckoutAddress>) => void
  onAddressBlur?: () => void
  onSelectMethod: (method: PaymentMethodKey) => void
  onSelectShippingRate?: (handle: string) => void
  /** Resolves to an error message, or null on success. */
  onApplyCoupon?: (code: string) => Promise<string | null>
  onRemoveCoupon?: () => Promise<void>
  onPay: () => void

  /** Offers the cart nearly qualifies for (§24). */
  nudges?: OfferNudge[]
  /** Returning-customer state (§7). Omitted in the preview. */
  recognition?: RecognitionState
  onSendOtp?: () => void
  onVerifyOtp?: (code: string) => void
  onUseSavedAddress?: (address: CheckoutAddress) => void
  onDismissRecognition?: () => void

  /** A tax/shipping quote is in flight. */
  quoting?: boolean
  busy?: boolean
  /** Shown above the pay button. */
  error?: string | null
  /** Disables interaction wholesale — used by the customiser preview. */
  inert?: boolean
  /** Rendered inside the preview frame instead of the real viewport. */
  embedded?: boolean
  /** Running as the storefront modal — shows a dismiss control. */
  modal?: boolean
  onClose?: () => void
}

export function CheckoutFrame({
  config,
  session,
  paymentMethods,
  contact,
  address,
  contactErrors,
  addressErrors,
  onContactChange,
  onContactBlur,
  onAddressChange,
  onAddressBlur,
  onSelectMethod,
  onSelectShippingRate,
  onApplyCoupon,
  onRemoveCoupon,
  onPay,
  nudges,
  recognition,
  onSendOtp,
  onVerifyOtp,
  onUseSavedAddress,
  onDismissRecognition,
  quoting,
  busy,
  error,
  inert,
  embedded,
  modal,
  onClose,
}: CheckoutFrameProps) {
  const spec = layoutSpec(config.branding.layout)
  const copy = content(config)
  const selected = session.selectedMethod
  const headings = spec.showSectionHeadings

  const payTotal =
    paymentMethods.find((m) => m.method === selected)?.total ?? session.totals.total

  const done = sectionProgress(config, session, contact, address)

  // Stacked layouts only; two-column ones place their own (see below).
  const summary = <OrderSummary session={session} config={config} />


  return (
    <div
      // `@container` rather than viewport breakpoints, because this frame is
      // not always the page: it renders inside the customiser's preview pane
      // and inside the storefront modal, both narrower than the window. Media
      // queries read the window and would lay a 390px preview out as a desktop
      // two-column grid — which is exactly what they did. Container queries ask
      // the only question that matters: how wide is *this*.
      className={cn("@container w-full", embedded ? "min-h-full" : "min-h-svh")}
      style={{
        background: "var(--ck-bg)",
        color: "var(--ck-text)",
        fontFamily: "var(--ck-font)",
        ["--ck-control-height" as string]: spec.controlHeight,
      }}
    >
      <Header
        config={config}
        environment={session.environment}
        trustMessage={copy.trustMessage}
        sticky={!embedded}
        onClose={modal ? onClose : undefined}
      />

      <main
        className="mx-auto w-full px-4 pb-10 @min-[640px]:px-6"
        style={{ maxWidth: spec.maxWidth }}
      >
        <PromoBanners config={config} nudges={nudges} currency={session.currency} />
        {/* On stacked layouts the summary can lead, so a shopper sees what
            they're buying before being asked for details. */}
        {!spec.twoColumn && spec.summaryFirst && (
          <div className="pt-4">
            <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
              {summary}
            </CkCard>
          </div>
        )}

        {/* Two-column layouts put the summary in a side column — which, below
            768px, would land underneath the pay button: the shopper would be
            asked to pay before being shown what for. On narrow frames (every
            phone, and the storefront modal) a collapsed summary leads instead. */}
        {spec.twoColumn && (
          <div className="pt-4 @min-[768px]:hidden">
            <CkCard bordered padding="0 1rem">
              <OrderSummary session={session} config={config} collapsible />
            </CkCard>
          </div>
        )}

        <div
          className={cn(
            "pt-4",
            spec.twoColumn && "@min-[768px]:grid @min-[768px]:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @min-[768px]:items-start"
          )}
          style={{ gap: spec.gap }}
        >
          {/* Form column */}
          <form
            className="flex min-w-0 flex-col"
            style={{ gap: spec.gap }}
            onSubmit={(e) => {
              e.preventDefault()
              if (!inert) onPay()
            }}
          >
            <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
              <CkHeading show={headings} step={1} complete={done.contact}>
                {copy.contactHeading}
              </CkHeading>
              <ContactSection
                config={config}
                value={contact}
                errors={contactErrors}
                onChange={onContactChange}
                onBlur={onContactBlur}
                disabled={inert || busy}
              />
            </CkCard>

            <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
              <CkHeading show={headings} step={2} complete={done.address}>
                {copy.addressHeading}
              </CkHeading>

              {/* Sits above the fields so a returning shopper can skip them
                  entirely rather than discovering the shortcut after typing. */}
              {recognition && (
                <div className="mb-4">
                  <RecognitionPanel
                    state={recognition}
                    phone={contact.phone}
                    onSendOtp={() => onSendOtp?.()}
                    onVerifyOtp={(code) => onVerifyOtp?.(code)}
                    onUseAddress={(a) => onUseSavedAddress?.(a)}
                    onDismiss={() => onDismissRecognition?.()}
                    disabled={inert || busy}
                  />
                </div>
              )}

              <AddressSection
                config={config}
                value={address}
                errors={addressErrors}
                onChange={onAddressChange}
                onBlur={onAddressBlur}
                disabled={inert || busy}
              />
            </CkCard>

            {/* Delivery sits between address and payment: the shopper has to
                know what shipping costs before the pay button shows a total. */}
            <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
              <CkHeading show={headings} step={3} complete={done.delivery}>
                Delivery method
              </CkHeading>
              <ShippingSection
                session={session}
                onSelect={(handle) => onSelectShippingRate?.(handle)}
                busy={quoting}
                disabled={inert || busy}
              />
            </CkCard>

            <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
              <CkHeading show={headings} step={4} complete={done.payment}>
                {copy.paymentHeading}
              </CkHeading>
              <PaymentSection
                config={config}
                methods={paymentMethods}
                selected={selected}
                onSelect={onSelectMethod}
                currency={session.currency}
                disabled={inert || busy}
              />
            </CkCard>

            {/* Summary sits between the form and the pay button on stacked
                layouts that didn't lead with it — the shopper confirms the
                amount immediately before committing to it. */}
            {!spec.twoColumn && !spec.summaryFirst && (
              <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
                {summary}
              </CkCard>
            )}

            {onApplyCoupon && (
              <CouponField
                session={session}
                onApply={onApplyCoupon}
                onRemove={onRemoveCoupon ?? (async () => {})}
                disabled={inert || busy}
              />
            )}

            {/* The pay bar sticks to the bottom of the viewport on narrow
                frames, so the total and the button are always one thumb away
                — however far down the form the shopper has scrolled. Not in
                the customiser preview, where it would stick to the editor's
                scroll pane instead. */}
            <div
              className={cn(
                "flex flex-col gap-3",
                !embedded && [
                  "sticky bottom-0 z-10 -mx-4 px-4 pt-5 pb-4 @min-[640px]:-mx-6 @min-[640px]:px-6",
                  spec.twoColumn && "@min-[768px]:static @min-[768px]:mx-0 @min-[768px]:p-0",
                ]
              )}
              style={
                embedded
                  ? undefined
                  : {
                      background:
                        "linear-gradient(to top, var(--ck-bg) 78%, transparent)",
                    }
              }
            >
              {error && <CkAlert tone="error">{error}</CkAlert>}

              {/* Blocked rather than allowed-then-failed: paying for an order
                  we cannot deliver would take money we then have to refund. */}
              <CkButton
                type="submit"
                size="lg"
                loading={busy || quoting}
                disabled={inert || !selected || !session.shippingAvailable}
              >
                {!(busy || quoting) && <CkLockIcon size={16} />}
                <span>
                  {copy.payButtonLabel}{" "}
                  <span className="tabular-nums">
                    {formatMoney(payTotal, session.currency)}
                  </span>
                </span>
              </CkButton>

              <TrustRow config={config} message={copy.trustMessage} />
            </div>
          </form>

          {/* Summary column — wide frames only; narrow ones lead with the
              collapsed summary above. */}
          {spec.twoColumn && (
            <aside className="hidden min-w-0 @min-[768px]:block @min-[768px]:self-stretch">
              <div className="@min-[768px]:sticky @min-[768px]:top-24">
                <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
                  <OrderSummary session={session} config={config} />
                </CkCard>
              </div>
            </aside>
          )}
        </div>

        {copy.footerNote && (
          <p
            className="mt-6 text-center text-[12px] leading-relaxed"
            style={{ color: "var(--ck-muted)" }}
          >
            {copy.footerNote}
          </p>
        )}
      </main>
    </div>
  )
}

// ─── Progress ─────────────────────────────────────────────────────────────────

/**
 * Which sections are filled in, for the step badges.
 *
 * Purely a display hint — the authoritative checks run in `CheckoutShell`
 * before anything is charged. Mirrors them loosely so a tick never appears on a
 * section that validation would then reject.
 */
function sectionProgress(
  config: CheckoutConfigPayload,
  session: PublicCheckoutSession,
  contact: CheckoutContact,
  address: CheckoutAddress
) {
  const fields = config.fields

  const phone = contact.phone ? normalizePhone(contact.phone) : ""
  const phoneOk = isFieldVisible(fields, "phone")
    ? phone
      ? isValidPhone(phone)
      : !isFieldRequired(fields, "phone")
    : true
  const email = contact.email?.trim() ?? ""
  const emailOk = isFieldVisible(fields, "email")
    ? email
      ? isValidEmail(email)
      : !isFieldRequired(fields, "email")
    : true

  const addressKeys = [
    "firstName",
    "lastName",
    "address1",
    "address2",
    "city",
    "province",
    "zip",
  ] as const
  const addressOk =
    addressKeys.every((key) => {
      if (!isFieldVisible(fields, key) || !isFieldRequired(fields, key)) return true
      return Boolean((address as Record<string, string | undefined>)[key]?.trim())
    }) &&
    (!address.zip?.trim() || isValidIndianPin(address.zip))

  return {
    // An untouched optional section isn't "done" — it just hasn't been looked at.
    contact: phoneOk && emailOk && Boolean(phone || email),
    address: addressOk && Boolean(address.address1?.trim()),
    delivery: Boolean(session.selectedShippingRateHandle) && session.shippingAvailable,
    payment: Boolean(session.selectedMethod),
  }
}

// ─── Header ───────────────────────────────────────────────────────────────────

function Header({
  config,
  environment,
  trustMessage,
  sticky,
  onClose,
}: {
  config: CheckoutConfigPayload
  environment: string
  trustMessage: string
  sticky?: boolean
  onClose?: () => void
}) {
  const { branding } = config

  return (
    <div className={cn("w-full", sticky && "sticky top-0 z-20")}>
      {/*
        Test mode has to be unmissable. A merchant testing their checkout should
        never wonder which mode they are in, and a shopper should never see a
        test checkout without knowing (§27).
      */}
      {environment === "test" && (
        <div
          className="flex w-full items-center justify-center gap-2 px-4 py-1.5 text-center text-[11.5px] font-semibold tracking-wide"
          style={{ background: "#ffb800", color: "#3d2c00" }}
        >
          <span className="size-1.5 rounded-full bg-current" aria-hidden />
          TEST MODE — no real payment will be taken
        </div>
      )}

      <header
        className="w-full backdrop-blur-md"
        style={{
          borderBottom: "1px solid var(--ck-border)",
          background: "color-mix(in srgb, var(--ck-surface) 88%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 @min-[640px]:px-6">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={branding.storeName || "Store"}
              className="h-8 w-auto max-w-40 object-contain"
            />
          ) : (
            <span
              className="truncate text-[17px] font-bold tracking-[-0.02em]"
              style={{ color: "var(--ck-text)" }}
            >
              {branding.storeName || "Checkout"}
            </span>
          )}

          <span
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium"
            style={{ background: "rgba(0,128,96,0.09)", color: "#006e52" }}
          >
            <CkLockIcon size={12} />
            <span className="hidden @min-[360px]:inline">{trustMessage}</span>
          </span>

          {/* Only in the storefront modal. On a full page there is nothing to
              close — the browser's own back button is the way out. */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className={cn(
                "-mr-1.5 flex size-9 shrink-0 items-center justify-center rounded-full outline-none",
                "transition-colors hover:bg-[color-mix(in_srgb,var(--ck-text)_7%,transparent)]",
                "focus-visible:ring-4 focus-visible:ring-(--ck-focus-ring)"
              )}
              style={{ color: "var(--ck-muted)" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      </header>
    </div>
  )
}

// ─── Promotional banners (§24) ────────────────────────────────────────────────

/**
 * Merchant banners, plus the cart-specific nudges the offers engine produced.
 *
 * Nudges come first and are the more valuable of the two: "add ₹500 more for
 * free shipping" is actionable right now, where a static banner is the sort of
 * thing shoppers learn to scroll past.
 */
function PromoBanners({
  config,
  nudges,
  currency,
}: {
  config: CheckoutConfigPayload
  nudges?: OfferNudge[]
  currency: string
}) {
  const banners = (config.banners ?? []).filter((b) => b.text.trim())
  if (banners.length === 0 && !nudges?.length) return null

  const tones = {
    info: {
      bg: "var(--ck-primary-wash)",
      fg: "var(--ck-text)",
      icon: "var(--ck-primary)",
      edge: "var(--ck-primary-edge)",
    },
    success: {
      bg: "rgba(0,128,96,0.08)",
      fg: "#0a5c46",
      icon: "#008060",
      edge: "rgba(0,128,96,0.22)",
    },
    warning: {
      bg: "rgba(255,184,0,0.13)",
      fg: "#6b4c00",
      icon: "#b07d00",
      edge: "rgba(255,184,0,0.35)",
    },
  }

  return (
    <div className="flex flex-col gap-2 pt-4">
      {nudges?.map((nudge, index) => (
        <Banner key={`nudge-${index}`} tone={tones.success} icon={<CkTagIcon size={15} />}>
          Add <strong className="font-semibold">{formatMoney(nudge.shortfall, currency)}</strong>{" "}
          more — {nudge.message}
        </Banner>
      ))}

      {banners.map((banner, index) => (
        <Banner
          key={`banner-${index}`}
          tone={tones[banner.tone]}
          icon={banner.tone === "success" ? <CkTruckIcon size={16} /> : <CkTagIcon size={15} />}
        >
          {banner.text}
        </Banner>
      ))}
    </div>
  )
}

function Banner({
  tone,
  icon,
  children,
}: {
  tone: { bg: string; fg: string; icon: string; edge: string }
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium leading-snug"
      style={{
        background: tone.bg,
        color: tone.fg,
        border: `1px solid ${tone.edge}`,
        borderRadius: "var(--ck-radius-sm)",
      }}
    >
      <span style={{ color: tone.icon }}>{icon}</span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}

// ─── Trust ────────────────────────────────────────────────────────────────────

const PAYMENT_MARKS = ["UPI", "VISA", "Mastercard", "RuPay"]

function TrustRow({
  config,
  message,
}: {
  config: CheckoutConfigPayload
  message: string
}) {
  const trust = config.trust
  const badges = trust.badges.filter((b) => b.label.trim())
  if (!trust.showSecureBadge && !trust.showPaymentLogos && badges.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      {(trust.showSecureBadge || badges.length > 0) && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          {trust.showSecureBadge && (
            <span
              className="inline-flex items-center gap-1.5 text-[12px] font-medium"
              style={{ color: "var(--ck-muted)" }}
            >
              <CkShieldIcon size={14} />
              {message}
            </span>
          )}
          {badges.map((badge) => (
            <span
              key={badge.label}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium"
              style={{ color: "var(--ck-muted)" }}
            >
              {badge.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={badge.iconUrl} alt="" className="h-4 w-auto" />
              ) : (
                <CkCheckIcon size={12} />
              )}
              {badge.label}
            </span>
          ))}
        </div>
      )}

      {trust.showPaymentLogos && (
        <div
          className="flex flex-wrap items-center justify-center gap-1.5"
          aria-label="Accepted payment methods"
        >
          {PAYMENT_MARKS.map((mark) => (
            <span
              key={mark}
              className="rounded-sm px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
              style={{
                border: "1px solid var(--ck-border)",
                background: "var(--ck-surface)",
                color: "var(--ck-muted)",
              }}
            >
              {mark}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
