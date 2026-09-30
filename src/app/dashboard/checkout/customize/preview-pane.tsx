"use client"

import * as React from "react"
import { Monitor, Smartphone, Tablet } from "lucide-react"

import { CheckoutFrame } from "@/components/checkout/checkout-frame"
import { brandingToCssVars } from "@/lib/checkout/theme"
import {
  SAMPLE_ADDRESS,
  SAMPLE_CONTACT,
  SAMPLE_METHODS,
  SAMPLE_SESSION,
} from "@/lib/checkout/sample-session"
import type { CheckoutConfigPayload } from "@/lib/checkout/types"
import { cn } from "@/lib/utils"

/**
 * Live preview (§5, §26).
 *
 * Renders the *actual* `CheckoutFrame` a shopper gets, with the merchant's
 * in-progress draft applied — not a mock-up. That is the whole value: a preview
 * built from separate markup drifts from the real thing within a release or
 * two, and then quietly lies to merchants.
 *
 * The frame is laid out at the device's true CSS width, so the checkout's own
 * container queries do the work and "Mobile" really is what a phone renders.
 * It's then scaled down to fit the pane — scaling after layout, never instead
 * of it, which is the difference between a small desktop checkout and a
 * squashed one.
 */

type Device = "desktop" | "tablet" | "mobile"

interface DeviceSpec {
  key: Device
  label: string
  /** CSS width the checkout is laid out at. */
  width: number
  icon: typeof Monitor
  /** Bezel on each side, px. */
  bezel: number
  /** Browser chrome above the page, px. */
  chrome: number
  /**
   * A fixed screen height that scrolls inside, as a real phone does. Without
   * one the device grows to the full length of the checkout.
   */
  screenHeight?: number
}

const DEVICES: DeviceSpec[] = [
  { key: "desktop", label: "Desktop", width: 1280, icon: Monitor, bezel: 0, chrome: 40 },
  { key: "tablet", label: "Tablet", width: 834, icon: Tablet, bezel: 14, chrome: 0 },
  {
    key: "mobile",
    label: "Mobile",
    width: 390,
    icon: Smartphone,
    bezel: 12,
    chrome: 0,
    screenHeight: 780,
  },
]

/** Room reserved under the device for the caption. */
const CAPTION_SPACE = 44

export function PreviewPane({
  config,
  className,
}: {
  config: CheckoutConfigPayload
  className?: string
}) {
  const [device, setDevice] = React.useState<Device>("desktop")
  const spec = DEVICES.find((d) => d.key === device)!

  const themeVars = React.useMemo(
    () => brandingToCssVars(config.branding),
    [config.branding]
  )

  // The frame renders at `spec.width` whatever the pane can spare, then shrinks
  // to fit. Both measurements have to be observed: the pane changes with the
  // window, and the frame's own height changes every time the merchant toggles
  // a row in the order summary.
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const frameRef = React.useRef<HTMLDivElement>(null)
  const [available, setAvailable] = React.useState(0)
  const [availableHeight, setAvailableHeight] = React.useState(0)
  const [naturalHeight, setNaturalHeight] = React.useState(0)

  React.useEffect(() => {
    const node = viewportRef.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      setAvailable(entry.contentRect.width)
      setAvailableHeight(entry.contentRect.height)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const node = frameRef.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) =>
      setNaturalHeight(entry.contentRect.height)
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const deviceWidth = spec.width + spec.bezel * 2

  // Never scale up — a 390px phone frame blown up to fill a wide pane would be
  // a lie about text size. A phone also scales to fit the pane's height, so
  // the whole handset is on screen at once, the way a merchant pictures it.
  const scale =
    available > 0
      ? Math.min(
          1,
          available / deviceWidth,
          spec.screenHeight && availableHeight > 0
            ? (availableHeight - CAPTION_SPACE) / (spec.screenHeight + spec.bezel * 2)
            : 1
        )
      : 1

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {/* Device switcher */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-white px-5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-xs font-medium text-foreground">Live preview</span>
          {/* Says so when the frame isn't at 1:1, so nobody reads a shrunken
              preview as "my checkout text is tiny". */}
          {scale < 0.995 && (
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
              {Math.round(scale * 100)}%
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
          {DEVICES.map((d) => {
            const Icon = d.icon
            const active = d.key === device
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setDevice(d.key)}
                aria-pressed={active}
                title={d.label}
                className={cn(
                  "flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{d.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Viewport */}
      <div
        ref={viewportRef}
        className="min-h-0 flex-1 overflow-auto bg-[#f1f1f3] bg-[radial-gradient(#d6d6db_1px,transparent_1px)] bg-size-[18px_18px] px-6 py-6"
      >
        {/* Outer box occupies the *scaled* footprint, since a transform leaves
            layout untouched and would otherwise reserve the full 1280px. */}
        <div
          // Hidden until the first measurement lands, which is one frame. The
          // alternative is a visible flash of a 1280px frame overflowing a
          // 900px pane before the scale is known.
          className="mx-auto transition-opacity duration-150"
          style={{
            width: deviceWidth * scale,
            height: naturalHeight * scale,
            opacity: available > 0 && naturalHeight > 0 ? 1 : 0,
          }}
        >
          <div
            ref={frameRef}
            style={{
              width: deviceWidth,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <DeviceFrame spec={spec} theme={themeVars}>
              <div style={themeVars} className="h-full">
                <CheckoutFrame
                  config={config}
                  session={SAMPLE_SESSION}
                  paymentMethods={SAMPLE_METHODS}
                  contact={SAMPLE_CONTACT}
                  address={SAMPLE_ADDRESS}
                  onContactChange={noop}
                  onAddressChange={noop}
                  onSelectMethod={noop}
                  onPay={noop}
                  inert
                  embedded
                />
              </div>
            </DeviceFrame>
          </div>
        </div>

        <p className="mx-auto mt-5 max-w-md text-center text-[11px] text-muted-foreground">
          {spec.screenHeight ? "Scroll inside the phone to see the whole checkout. " : ""}
          Sample products and customer details — your real checkout uses the
          shopper&apos;s cart.
        </p>
      </div>
    </div>
  )
}

/**
 * Dresses the preview as the device it stands for — a browser window, a
 * tablet, a phone — so "Mobile" reads as a phone at a glance rather than as a
 * narrow white box.
 */
function DeviceFrame({
  spec,
  theme,
  children,
}: {
  spec: DeviceSpec
  /** The checkout's CSS variables, so the screen's edges match its colours. */
  theme: React.CSSProperties
  children: React.ReactNode
}) {
  if (spec.key === "desktop") {
    return (
      <div className="overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.08)]">
        <div
          className="flex items-center gap-3 border-b border-black/5 bg-[#f6f6f7] px-4"
          style={{ height: spec.chrome }}
        >
          <span className="flex gap-1.5" aria-hidden>
            <span className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
          </span>
          <span className="mx-auto flex h-6 w-80 items-center justify-center gap-1.5 rounded-md bg-white text-[12px] text-neutral-500 ring-1 ring-black/5">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
              <rect x="4.5" y="10.5" width="15" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M8 10.5V7.5a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="2" />
            </svg>
            yourstore.com/checkout
          </span>
          <span className="w-12" aria-hidden />
        </div>
        {children}
      </div>
    )
  }

  const phone = spec.key === "mobile"

  return (
    <div
      className="relative bg-neutral-900 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.45)]"
      style={{
        padding: spec.bezel,
        borderRadius: phone ? 52 : 36,
      }}
    >
      {phone && (
        // The dynamic island — the fastest possible "this is a phone" cue.
        <span
          aria-hidden
          className="absolute left-1/2 z-10 h-7 w-28 -translate-x-1/2 rounded-full bg-neutral-900"
          style={{ top: spec.bezel + 10 }}
        />
      )}
      <div
        className={cn(
          "overflow-hidden",
          spec.screenHeight && "overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        )}
        style={{
          ...theme,
          background: "var(--ck-surface)",
          borderRadius: phone ? 40 : 22,
          height: spec.screenHeight,
          // Clears the island so the checkout header isn't tucked under it.
          paddingTop: phone ? 44 : undefined,
        }}
      >
        {children}
      </div>
    </div>
  )
}

function noop() {
  // The preview is deliberately inert — clicking a radio here should not
  // mutate anything, and there is no session behind it to mutate.
}
