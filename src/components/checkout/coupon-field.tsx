"use client"

import * as React from "react"

import { formatMoney } from "@/lib/checkout/money"
import type { PublicCheckoutSession } from "@/lib/checkout/types"

import { CkButton, CkFieldError, CkInput, CkSpinner, CkTagIcon } from "./primitives"

/**
 * Discount code entry (§24).
 *
 * Kept quiet by default — an empty, prominent coupon box is one of the
 * best-documented ways to lose a sale, because it tells a shopper they are
 * paying more than someone else and sends them off to hunt for a code. It opens
 * only when asked, and collapses into a confirmation once a code applies.
 *
 * Automatic and prepaid discounts don't appear here at all; they're already in
 * the order summary. This field is only for codes the shopper has to type.
 */

export function CouponField({
  session,
  onApply,
  onRemove,
  disabled,
}: {
  session: PublicCheckoutSession
  onApply: (code: string) => Promise<string | null>
  onRemove: () => Promise<void>
  disabled?: boolean
}) {
  const applied = session.discounts.find((d) => d.source === "coupon")
  const [open, setOpen] = React.useState(false)
  const [code, setCode] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const submit = async () => {
    const trimmed = code.trim()
    if (!trimmed) return

    setBusy(true)
    setError(null)
    const message = await onApply(trimmed)
    setBusy(false)

    if (message) {
      setError(message)
      return
    }
    setCode("")
    setOpen(false)
  }

  const remove = async () => {
    setBusy(true)
    setError(null)
    await onRemove()
    setBusy(false)
  }

  if (applied) {
    return (
      <div
        className="flex items-center gap-3 px-3.5 py-3 animate-in fade-in-0 zoom-in-95 duration-200"
        style={{
          background: "rgba(0,128,96,0.07)",
          border: "1px dashed rgba(0,128,96,0.45)",
          borderRadius: "var(--ck-radius-sm)",
        }}
      >
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: "rgba(0,128,96,0.14)", color: "#008060" }}
        >
          <CkTagIcon size={15} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-[13.5px] font-bold tracking-wide"
            style={{ color: "var(--ck-text)" }}
          >
            {applied.code ?? applied.title}
          </span>
          <span className="text-[12px] font-medium" style={{ color: "#0a6b52" }}>
            {formatMoney(applied.amount, session.currency)} off applied
          </span>
        </span>

        <button
          type="button"
          onClick={remove}
          disabled={disabled || busy}
          className="shrink-0 rounded-md px-2 py-1 text-[12.5px] font-medium outline-none transition-colors hover:bg-black/5 disabled:opacity-50"
          style={{ color: "var(--ck-muted)" }}
        >
          {busy ? <CkSpinner size={13} /> : "Remove"}
        </button>
      </div>
    )
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className="inline-flex items-center gap-2 self-start rounded-md py-1 text-[13.5px] font-medium underline-offset-4 outline-none hover:underline disabled:opacity-50"
        style={{ color: "var(--ck-primary)" }}
      >
        <CkTagIcon size={14} />
        Have a discount code?
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5 animate-in fade-in-0 slide-in-from-top-1 duration-200">
      <div className="flex items-center gap-2">
        <CkInput
          autoFocus
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase())
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // The checkout is one form; Enter here must not submit payment.
              e.preventDefault()
              void submit()
            }
          }}
          placeholder="Enter code"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          invalid={Boolean(error)}
          disabled={disabled || busy}
          aria-label="Discount code"
          className="font-semibold tracking-wider"
        />
        <CkButton
          variant="secondary"
          fullWidth={false}
          onClick={submit}
          loading={busy}
          disabled={disabled || !code.trim()}
        >
          {!busy && "Apply"}
        </CkButton>
      </div>

      {error && <CkFieldError>{error}</CkFieldError>}
    </div>
  )
}
