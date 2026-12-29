"use client"

import * as React from "react"

import { formatMoney } from "@/lib/checkout/money"
import {
  displayPhone,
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
 * The flow is three steps — contact, address, payment — shown one at a time,
 * the way the fastest Indian checkouts work. A shopper faces one short
 * question at a time instead of a wall of fields; finished steps fold into a
 * one-line summary with a "Change" link, so nothing is hidden, only tidied
 * away. The only state owned here is which step is open: pure UI, so the
 * customiser's preview can walk through the steps too.
 *
 * Layout, colours, copy, field visibility and summary rows all come from
 * `config`. Nothing below is hard-coded to one merchant's taste.
 */

export type CheckoutStep = "contact" | "address" | "payment"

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
  /**
   * Validates and saves a step before moving on. Returns false to stay put —
   * the step's own field errors explain why. Omitted in the preview.
   */
  onContinue?: (step: Exclude<CheckoutStep, "payment">) => boolean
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
  /** Why the last quote failed; shown in the delivery section with a retry. */
  quoteError?: string | null
  onRetryQuote?: () => void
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

const NEXT: Record<CheckoutStep, CheckoutStep> = {
  contact: "address",
  address: "payment",
  payment: "payment",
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
  onContinue,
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
  quoteError,
  onRetryQuote,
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
  const locked = inert || busy

  const payTotal =
    paymentMethods.find((m) => m.method === selected)?.total ?? session.totals.total

  const done = sectionProgress(config, session, contact, address)

  // ── Steps ─────────────────────────────────────────────────────────────────

  // Opens on the first unfinished step, so a returning session — or one
  // recognised from a saved address — lands straight on payment.
  const [step, setStep] = React.useState<CheckoutStep>(() =>
    !done.contact ? "contact" : !done.address ? "address" : "payment"
  )

  // A failed pay-time validation reopens the step holding the bad field;
  // otherwise the error would sit inside a folded card the shopper can't see.
  const errorStep: CheckoutStep | null = hasKeys(contactErrors)
    ? "contact"
    : hasKeys(addressErrors)
      ? "address"
      : null
  const [lastErrorStep, setLastErrorStep] = React.useState(errorStep)
  if (errorStep !== lastErrorStep) {
    setLastErrorStep(errorStep)
    if (errorStep) setStep(errorStep)
  }

  const cardRefs = React.useRef<Partial<Record<CheckoutStep, HTMLElement | null>>>({})
  // Compared rather than a "first render" flag: Strict Mode runs effects twice
  // on mount, and a flag would read the second run as a real step change.
  const shownStep = React.useRef(step)

  // Bring the newly opened step into view — on a phone the next step's fields
  // would otherwise open below the fold, looking like nothing happened.
  React.useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    if (embedded) return
    const node = cardRefs.current[step]
    if (!node) return
    const top = node.getBoundingClientRect().top + window.scrollY - 76
    window.scrollTo({ top, behavior: "smooth" })
    // Focus the first field so a keyboard user carries straight on.
    const field = node.querySelector<HTMLElement>("input:not([disabled]), select:not([disabled])")
    field?.focus({ preventScroll: true })
  }, [step, embedded])

  const advance = (from: CheckoutStep) => {
    if (from === "payment") return
    // The preview walks the steps freely: there is nothing behind it to save.
    if (!inert && onContinue && !onContinue(from)) return
    setStep(NEXT[from])
  }

  const [summaryOpen, setSummaryOpen] = React.useState(false)
  const viewDetails = () => {
    setSummaryOpen(true)
    if (!embedded) window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const stepStatus = (key: CheckoutStep, index: number): StepStatus => {
    if (key === step) return "active"
    const order: CheckoutStep[] = ["contact", "address", "payment"]
    return index < order.indexOf(step) ? "done" : "upcoming"
  }

  const payDisabled = inert || !selected || !session.shippingAvailable

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      // `@container` rather than viewport breakpoints, because this frame is
      // not always the page: it renders inside the customiser's preview pane
      // and inside the storefront modal, both narrower than the window. Media
      // queries read the window and would lay a 390px preview out as a desktop
      // two-column grid. Container queries ask the only question that matters:
      // how wide is *this*.
      className={cn("@container flex w-full flex-col", embedded ? "min-h-full" : "min-h-svh")}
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

      <form
        className="flex flex-1 flex-col"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          // Enter in a field means "next", not "charge me": only the payment
          // step's submit actually pays.
          if (step !== "payment") advance(step)
          else if (!payDisabled && !busy) onPay()
        }}
      >
        <main
          className="mx-auto w-full flex-1 px-3 pt-3 pb-6 @min-[480px]:px-4 @min-[640px]:px-6 @min-[640px]:pt-5"
          style={{ maxWidth: spec.maxWidth }}
        >
          <PromoBanners config={config} nudges={nudges} currency={session.currency} />

          <div
            className={cn(
              "flex flex-col",
              spec.twoColumn &&
                "@min-[768px]:grid @min-[768px]:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] @min-[768px]:items-start"
            )}
            style={{ gap: spec.twoColumn ? "1.5rem" : undefined }}
          >
            <div className="flex min-w-0 flex-col gap-3">
              {/* The cart leads on narrow frames — every phone, and the
                  storefront modal — collapsed to one bar. Two-column layouts
                  move it to the side column once there is room. */}
              <div className={cn(spec.twoColumn && "@min-[768px]:hidden")}>
                <CkCard padding="0 1rem" bordered>
                  <OrderSummary
                    session={session}
                    config={config}
                    collapsible
                    open={summaryOpen}
                    onOpenChange={setSummaryOpen}
                  />
                </CkCard>
              </div>

              {/* 1 · Contact */}
              <StepCard
                ref={(node) => {
                  cardRefs.current.contact = node
                }}
                index={1}
                title={copy.contactHeading}
                status={stepStatus("contact", 0)}
                bordered={spec.bordered}
                padding={spec.cardPadding}
                summary={contactSummary(contact)}
                onEdit={() => setStep("contact")}
              >
                <p className="-mt-1 mb-4 text-[13px]" style={{ color: "var(--ck-muted)" }}>
                  We&apos;ll send your order updates here.
                </p>
                <ContactSection
                  config={config}
                  value={contact}
                  errors={contactErrors}
                  onChange={onContactChange}
                  onBlur={onContactBlur}
                  disabled={locked}
                />
                <ContinueButton onClick={() => advance("contact")}>Continue</ContinueButton>
              </StepCard>

              {/* 2 · Address */}
              <StepCard
                ref={(node) => {
                  cardRefs.current.address = node
                }}
                index={2}
                title={copy.addressHeading}
                status={stepStatus("address", 1)}
                bordered={spec.bordered}
                padding={spec.cardPadding}
                summary={addressSummary(address)}
                onEdit={() => setStep("address")}
              >
                {/* Above the fields so a returning shopper can skip them
                    entirely rather than discovering the shortcut after typing. */}
                {recognition && (
                  <div className="mb-4">
                    <RecognitionPanel
                      state={recognition}
                      phone={contact.phone}
                      onSendOtp={() => onSendOtp?.()}
                      onVerifyOtp={(code) => onVerifyOtp?.(code)}
                      onUseAddress={(a) => {
                        onUseSavedAddress?.(a)
                        setStep("payment")
                      }}
                      onDismiss={() => onDismissRecognition?.()}
                      disabled={locked}
                    />
                  </div>
                )}

                <AddressSection
                  config={config}
                  value={address}
                  errors={addressErrors}
                  onChange={onAddressChange}
                  onBlur={onAddressBlur}
                  disabled={locked}
                />
                <ContinueButton onClick={() => advance("address")}>
                  Continue to payment
                </ContinueButton>
              </StepCard>

              {/* 3 · Delivery & payment */}
              <StepCard
                ref={(node) => {
                  cardRefs.current.payment = node
                }}
                index={3}
                title={copy.paymentHeading}
                status={stepStatus("payment", 2)}
                bordered={spec.bordered}
                padding={spec.cardPadding}
              >
                {/* Delivery sits before payment: the shopper has to know what
                    shipping costs before the pay button shows a total. */}
                <SubHeading>Delivery</SubHeading>
                <ShippingSection
                  session={session}
                  onSelect={(handle) => onSelectShippingRate?.(handle)}
                  busy={quoting}
                  disabled={locked}
                  error={quoteError}
                  onRetry={onRetryQuote}
                  onEditAddress={() => setStep("address")}
                />

                <SubHeading className="mt-6">Pay with</SubHeading>
                <PaymentSection
                  config={config}
                  methods={paymentMethods}
                  selected={selected}
                  onSelect={onSelectMethod}
                  currency={session.currency}
                  disabled={locked}
                />

                {onApplyCoupon && (
                  <div className="mt-4">
                    <CouponField
                      session={session}
                      onApply={onApplyCoupon}
                      onRemove={onRemoveCoupon ?? (async () => {})}
                      disabled={locked}
                    />
                  </div>
                )}
              </StepCard>

              {copy.footerNote && (
                <p
                  className="px-2 pt-2 text-center text-[12px] leading-relaxed"
                  style={{ color: "var(--ck-muted)" }}
                >
                  {copy.footerNote}
                </p>
              )}
            </div>

            {/* Side column — two-column layouts on wide frames only. */}
            {spec.twoColumn && (
              <aside className="hidden min-w-0 @min-[768px]:block @min-[768px]:self-stretch">
                <div className="flex flex-col gap-3 @min-[768px]:sticky @min-[768px]:top-24">
                  <CkCard bordered={spec.bordered} padding={spec.cardPadding}>
                    <OrderSummary session={session} config={config} />
                  </CkCard>

                  {step === "payment" && (
                    <div className="flex flex-col gap-3">
                      {error && <CkAlert tone="error">{error}</CkAlert>}
                      <CkButton
                        type="submit"
                        size="lg"
                        loading={busy || quoting}
                        disabled={payDisabled}
                      >
                        {!(busy || quoting) && <CkLockIcon size={16} />}
                        {copy.payButtonLabel}{" "}
                        <span className="tabular-nums">
                          {formatMoney(payTotal, session.currency)}
                        </span>
                      </CkButton>
                      <TrustRow config={config} message={copy.trustMessage} />
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>
        </main>

        {/* The pay bar. Pinned to the bottom once the shopper reaches payment,
            so the total and the button stay one thumb away however far down
            the methods list they scroll. Before that there is nothing to pay
            for yet, and each step carries its own Continue button. */}
        {step === "payment" && (
          <PayBar
            className={cn(spec.twoColumn && "@min-[768px]:hidden")}
            sticky={!embedded}
            maxWidth={spec.maxWidth}
            amount={formatMoney(payTotal, session.currency)}
            label={copy.payButtonLabel === "Pay" ? "Pay now" : copy.payButtonLabel}
            loading={busy || quoting}
            disabled={payDisabled}
            error={error}
            onViewDetails={viewDetails}
          >
            <TrustRow config={config} message={copy.trustMessage} compact />
          </PayBar>
        )}
      </form>
    </div>
  )
}

// ─── Steps ────────────────────────────────────────────────────────────────────

type StepStatus = "active" | "done" | "upcoming"

const StepCard = React.forwardRef<
  HTMLElement,
  {
    index: number
    title: string
    status: StepStatus
    summary?: React.ReactNode
    onEdit?: () => void
    bordered: boolean
    padding: string
    children: React.ReactNode
  }
>(function StepCard({ index, title, status, summary, onEdit, bordered, padding, children }, ref) {
  const active = status === "active"
  const isDone = status === "done"

  // Borderless layouts still need a card here: a folded step has to read as
  // one tappable unit, not as loose text.
  const pad = padding === "0" ? "1rem" : padding

  return (
    <section
      ref={ref}
      aria-current={active ? "step" : undefined}
      className="w-full transition-shadow duration-200"
      style={{
        background: "var(--ck-surface)",
        border: `1px solid ${active ? "color-mix(in srgb, var(--ck-primary) 35%, var(--ck-border))" : "var(--ck-border)"}`,
        borderRadius: "var(--ck-radius)",
        boxShadow: active
          ? "0 1px 2px rgba(16,24,40,0.04), 0 8px 24px -12px rgba(16,24,40,0.14)"
          : bordered
            ? "0 1px 2px rgba(16,24,40,0.04)"
            : "none",
      }}
    >
      <div
        className={cn("flex items-center gap-3", status === "upcoming" && "opacity-55")}
        style={{ padding: `calc(${pad} * 0.8) ${pad}` }}
      >
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums transition-colors duration-200"
          style={
            isDone
              ? { background: "var(--ck-primary)", color: "var(--ck-button-text)" }
              : active
                ? {
                    background: "var(--ck-primary)",
                    color: "var(--ck-button-text)",
                    boxShadow: "0 0 0 4px var(--ck-primary-wash)",
                  }
                : {
                    background: "color-mix(in srgb, var(--ck-text) 7%, var(--ck-surface))",
                    color: "var(--ck-muted)",
                  }
          }
        >
          {isDone ? <CkCheckIcon size={13} /> : index}
        </span>

        <div className="flex min-w-0 flex-1 flex-col">
          <h2
            className="truncate text-[15.5px] font-semibold tracking-[-0.01em]"
            style={{ color: "var(--ck-text)" }}
          >
            {title}
          </h2>
          {isDone && summary && (
            <div
              className="mt-0.5 truncate text-[13px] leading-snug"
              style={{ color: "var(--ck-muted)" }}
            >
              {summary}
            </div>
          )}
        </div>

        {isDone && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold outline-none transition-colors",
              "hover:bg-(--ck-primary-wash) focus-visible:ring-4 focus-visible:ring-(--ck-focus-ring)"
            )}
            style={{ color: "var(--ck-primary)" }}
            aria-label={`Change ${title.toLowerCase()}`}
          >
            Change
          </button>
        )}
      </div>

      {active && (
        <div
          className="animate-in fade-in-0 slide-in-from-top-1 duration-200"
          style={{ padding: `0 ${pad} ${pad}` }}
        >
          {children}
        </div>
      )}
    </section>
  )
})

function SubHeading({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <h3
      className={cn("mb-2.5 text-[12px] font-semibold tracking-[0.06em] uppercase", className)}
      style={{ color: "var(--ck-muted)" }}
    >
      {children}
    </h3>
  )
}

function ContinueButton({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <CkButton className="mt-5" onClick={onClick} size="lg">
      {children}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M5 12h14M13 6l6 6-6 6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </CkButton>
  )
}

function contactSummary(contact: CheckoutContact): React.ReactNode {
  const parts = [displayPhone(contact.phone ? normalizePhone(contact.phone) : ""), contact.email]
  return parts.filter(Boolean).join(" · ") || null
}

function addressSummary(address: CheckoutAddress): React.ReactNode {
  const name = [address.firstName, address.lastName].filter(Boolean).join(" ")
  const where = [address.address1, address.city, address.zip].filter(Boolean).join(", ")
  return [name, where].filter(Boolean).join(" · ") || null
}

function hasKeys(value?: object): boolean {
  return Boolean(value && Object.values(value).some(Boolean))
}

// ─── Pay bar ──────────────────────────────────────────────────────────────────

function PayBar({
  amount,
  label,
  loading,
  disabled,
  error,
  sticky,
  maxWidth,
  onViewDetails,
  className,
  children,
}: {
  amount: string
  label: string
  loading?: boolean
  disabled?: boolean
  error?: string | null
  sticky?: boolean
  maxWidth: string
  onViewDetails: () => void
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "z-20 w-full animate-in fade-in-0 slide-in-from-bottom-2 duration-300",
        sticky && "sticky bottom-0",
        className
      )}
      style={{
        background: "var(--ck-surface)",
        borderTop: "1px solid var(--ck-border)",
        boxShadow: "0 -10px 30px -18px rgba(16,24,40,0.35)",
      }}
    >
      <div
        className="mx-auto flex w-full flex-col gap-2.5 px-4 pt-3 pb-3 @min-[640px]:px-6"
        style={{ maxWidth }}
      >
        {error && <CkAlert tone="error">{error}</CkAlert>}

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onViewDetails}
            className="flex shrink-0 flex-col items-start rounded-md text-left outline-none focus-visible:ring-4 focus-visible:ring-(--ck-focus-ring)"
          >
            <span
              className="text-[19px] leading-tight font-bold tabular-nums tracking-[-0.02em]"
              style={{ color: "var(--ck-text)" }}
            >
              {amount}
            </span>
            <span
              className="flex items-center gap-1 text-[12px] font-semibold"
              style={{ color: "var(--ck-primary)" }}
            >
              View details
              <svg width="9" height="6" viewBox="0 0 12 8" fill="none" aria-hidden className="rotate-180">
                <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>

          <CkButton type="submit" size="lg" loading={loading} disabled={disabled} className="flex-1">
            {!loading && <CkLockIcon size={15} />}
            {label}
          </CkButton>
        </div>

        {children}
      </div>
    </div>
  )
}

// ─── Progress ─────────────────────────────────────────────────────────────────

/**
 * Which sections are filled in — used to open the first unfinished step.
 *
 * Purely a display hint — the authoritative checks run in `CheckoutShell`
 * before anything is charged. Mirrors them loosely so a step is never skipped
 * that validation would then send the shopper back to.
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
  // A logo URL that 404s must not leave a broken-image icon at the top of a
  // payment page — nothing says "don't trust this" faster. Fall back to the
  // store name instead.
  const [logoFailed, setLogoFailed] = React.useState(false)
  const [lastLogo, setLastLogo] = React.useState(branding.logoUrl)
  if (branding.logoUrl !== lastLogo) {
    setLastLogo(branding.logoUrl)
    setLogoFailed(false)
  }
  const showLogo = Boolean(branding.logoUrl) && !logoFailed
  const name = branding.storeName || "Checkout"

  return (
    <div className={cn("w-full", sticky && "sticky top-0 z-30")}>
      <header
        className="w-full backdrop-blur-md"
        style={{
          borderBottom: "1px solid var(--ck-border)",
          background: "color-mix(in srgb, var(--ck-surface) 92%, transparent)",
        }}
      >
        <div className="mx-auto flex h-15 w-full max-w-5xl items-center gap-3 px-4 @min-[640px]:px-6">
          {showLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={name}
              onError={() => setLogoFailed(true)}
              // The server-rendered <img> can fail before hydration attaches
              // onError, so check once on mount as well.
              ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setLogoFailed(true)
              }}
              className="h-8 w-auto max-w-36 object-contain"
            />
          ) : (
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center text-[14px] font-bold"
                style={{
                  background: "var(--ck-primary)",
                  color: "var(--ck-button-text)",
                  borderRadius: "var(--ck-radius-sm)",
                }}
              >
                {name.trim().charAt(0).toUpperCase()}
              </span>
              <span
                className="truncate text-[16px] font-bold tracking-[-0.02em]"
                style={{ color: "var(--ck-text)" }}
              >
                {name}
              </span>
            </span>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {/*
              Test mode has to be unmissable. A merchant testing their checkout
              should never wonder which mode they are in, and a shopper should
              never see a test checkout without knowing (§27).
            */}
            {environment === "test" && (
              <span
                className="rounded-full px-2 py-1 text-[10.5px] font-bold tracking-[0.06em] uppercase"
                style={{ background: "#ffb800", color: "#3d2c00" }}
                title="Test mode — no real payment will be taken"
              >
                Test mode
              </span>
            )}

            <span
              className="hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium @min-[400px]:inline-flex"
              style={{ background: "rgba(0,128,96,0.09)", color: "#006e52" }}
            >
              <CkLockIcon size={12} />
              {trustMessage}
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
    <div className="mb-3 flex flex-col gap-1.5">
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
      className="flex items-center gap-2 px-3 py-2 text-[12.5px] font-medium leading-snug"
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
  compact,
}: {
  config: CheckoutConfigPayload
  message: string
  /** One tight line, for the pay bar. */
  compact?: boolean
}) {
  const trust = config.trust
  const badges = trust.badges.filter((b) => b.label.trim())
  const showLogos = trust.showPaymentLogos && !compact
  if (!trust.showSecureBadge && !showLogos && badges.length === 0) {
    return null
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center",
        compact ? "gap-x-3 gap-y-1" : "flex-col gap-2.5"
      )}
    >
      {(trust.showSecureBadge || badges.length > 0) && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {trust.showSecureBadge && (
            <span
              className="inline-flex items-center gap-1 text-[11.5px] font-medium"
              style={{ color: "var(--ck-muted)" }}
            >
              <CkShieldIcon size={13} />
              {message}
            </span>
          )}
          {badges.map((badge) => (
            <span
              key={badge.label}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium"
              style={{ color: "var(--ck-muted)" }}
            >
              {badge.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={badge.iconUrl} alt="" className="h-3.5 w-auto" />
              ) : (
                <CkCheckIcon size={11} />
              )}
              {badge.label}
            </span>
          ))}
        </div>
      )}

      {/* The logos are for the roomier side column; in the pay bar they would
          wrap to a second line on every phone. */}
      {trust.showPaymentLogos && !compact && (
        <div
          className="flex flex-wrap items-center justify-center gap-1"
          aria-label="Accepted payment methods"
        >
          {PAYMENT_MARKS.map((mark) => (
            <span
              key={mark}
              className="rounded-sm px-1.5 py-px text-[9.5px] font-bold tracking-wide"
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
