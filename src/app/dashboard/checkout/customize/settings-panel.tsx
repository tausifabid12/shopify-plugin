"use client"

import * as React from "react"
import {
  ArrowDown,
  ArrowUp,
  Check,
  ImageIcon,
  ListChecks,
  Megaphone,
  Palette,
  Plus,
  ShieldCheck,
  Trash2,
  Type,
  TriangleAlert,
} from "lucide-react"

import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { FIELD_LABELS, LAYOUT_LABELS } from "@/lib/checkout/types"
import type {
  CheckoutBanner,
  CheckoutBranding,
  CheckoutConfigPayload,
  CheckoutContent,
  CheckoutFieldConfig,
  CheckoutFieldVisibility,
  CheckoutLayout,
  OrderSummaryConfig,
  TrustElementConfig,
} from "@/lib/checkout/types"
import { cn } from "@/lib/utils"

/**
 * The customiser's settings column (§4, §5, §23).
 *
 * Every control writes straight into the draft held by the parent, which
 * re-renders the preview on the next frame. There is no "apply" step, because a
 * customiser that needs one stops being a customiser.
 *
 * Grouped into tabs by the question the merchant is asking — "how does it
 * look", "what does it say", "what does it ask for", "what builds trust" —
 * rather than one long accordion where the colour pickers and the OTP template
 * name compete for the same scroll.
 *
 * Nothing here publishes. The draft/published split means a merchant can push
 * the colour sliders around all afternoon without a shopper seeing any of it.
 */

export interface SettingsPanelProps {
  config: CheckoutConfigPayload
  onChange: (patch: Partial<CheckoutConfigPayload>) => void
}

type TabKey = "design" | "text" | "form" | "trust"

const TABS: { key: TabKey; label: string; icon: typeof Palette }[] = [
  { key: "design", label: "Design", icon: Palette },
  { key: "text", label: "Text", icon: Type },
  { key: "form", label: "Form", icon: ListChecks },
  { key: "trust", label: "Trust & offers", icon: ShieldCheck },
]

export function SettingsPanel({ config, onChange }: SettingsPanelProps) {
  const [tab, setTab] = React.useState<TabKey>("design")

  return (
    <div className="flex min-h-full flex-col">
      {/* Sticky so switching tabs never means scrolling back up first. */}
      <div
        role="tablist"
        aria-label="Settings"
        className="sticky top-0 z-10 grid grid-cols-4 gap-1 border-b border-border bg-white/95 p-2 backdrop-blur"
      >
        {TABS.map((t) => {
          const Icon = t.icon
          const active = t.key === tab
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[11px] font-medium transition-colors outline-none",
                "focus-visible:ring-3 focus-visible:ring-ring/50",
                active
                  ? "bg-primary/8 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              <span className="truncate">{t.label}</span>
            </button>
          )
        })}
      </div>

      <div role="tabpanel" className="flex flex-col">
        {tab === "design" && <DesignTab config={config} onChange={onChange} />}
        {tab === "text" && <TextTab config={config} onChange={onChange} />}
        {tab === "form" && <FormTab config={config} onChange={onChange} />}
        {tab === "trust" && <TrustTab config={config} onChange={onChange} />}
      </div>
    </div>
  )
}

// ─── Design ───────────────────────────────────────────────────────────────────

type ThemePreset = {
  name: string
  colors: Pick<
    CheckoutBranding,
    | "primaryColor"
    | "secondaryColor"
    | "buttonColor"
    | "buttonTextColor"
    | "backgroundColor"
    | "surfaceColor"
    | "textColor"
    | "mutedTextColor"
    | "borderColor"
  >
}

function preset(
  name: string,
  accent: string,
  backgroundColor: string,
  surfaceColor: string,
  textColor: string,
  mutedTextColor: string,
  borderColor: string
): ThemePreset {
  return {
    name,
    colors: {
      primaryColor: accent,
      secondaryColor: accent,
      buttonColor: accent,
      buttonTextColor: "#ffffff",
      backgroundColor,
      surfaceColor,
      textColor,
      mutedTextColor,
      borderColor,
    },
  }
}

/** Complete, contrast-checked palettes — a good start in one click. */
const THEME_PRESETS: ThemePreset[] = [
  preset("Emerald", "#008060", "#f6f6f7", "#ffffff", "#1a1c1e", "#6b7177", "#e3e4e7"),
  preset("Ocean", "#2563eb", "#f5f8ff", "#ffffff", "#0f172a", "#64748b", "#e2e8f0"),
  preset("Mono", "#111111", "#fafafa", "#ffffff", "#111111", "#6b6b6b", "#e5e5e5"),
  preset("Rose", "#e11d48", "#fff7f8", "#ffffff", "#1f1115", "#7a6168", "#f3dde2"),
  preset("Sunset", "#c2410c", "#fffaf5", "#ffffff", "#1c1917", "#78716c", "#efe5dc"),
  preset("Midnight", "#8b7cf6", "#0f1115", "#181b22", "#f3f4f6", "#9aa1ad", "#2a2f3a"),
]

const FONTS = [
  { value: "system-ui", label: "System" },
  { value: "Inter", label: "Inter" },
  { value: "Poppins", label: "Poppins" },
  { value: "Lato", label: "Lato" },
  { value: "Georgia", label: "Georgia" },
]

const RADIUS_PRESETS = [
  { value: 0, label: "Sharp" },
  { value: 6, label: "Soft" },
  { value: 12, label: "Round" },
  { value: 20, label: "Pill" },
]

function DesignTab({ config, onChange }: SettingsPanelProps) {
  const b = config.branding
  const patchBranding = (patch: Partial<CheckoutBranding>) =>
    onChange({ branding: { ...b, ...patch } })

  const activePreset = THEME_PRESETS.find(
    (p) =>
      same(p.colors.primaryColor, b.primaryColor) &&
      same(p.colors.buttonColor, b.buttonColor) &&
      same(p.colors.backgroundColor, b.backgroundColor) &&
      same(p.colors.surfaceColor, b.surfaceColor)
  )

  return (
    <>
      <Group title="Theme" description="Start from a preset, then fine-tune the colours below.">
        <div className="grid grid-cols-3 gap-2">
          {THEME_PRESETS.map((p) => {
            const active = activePreset?.name === p.name
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => patchBranding(p.colors)}
                aria-pressed={active}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all outline-none",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-foreground/25 hover:shadow-sm"
                )}
              >
                {/* A miniature checkout in the preset's colours. */}
                <span
                  className="flex h-14 flex-col gap-1 p-2"
                  style={{ background: p.colors.backgroundColor }}
                >
                  <span
                    className="flex flex-1 flex-col justify-center gap-1 rounded-[5px] px-1.5"
                    style={{
                      background: p.colors.surfaceColor,
                      border: `1px solid ${p.colors.borderColor}`,
                    }}
                  >
                    <span
                      className="h-1 w-8 rounded-full"
                      style={{ background: p.colors.textColor, opacity: 0.7 }}
                    />
                    <span
                      className="h-1 w-5 rounded-full"
                      style={{ background: p.colors.mutedTextColor, opacity: 0.6 }}
                    />
                  </span>
                  <span
                    className="h-2.5 rounded-[4px]"
                    style={{ background: p.colors.buttonColor }}
                  />
                </span>
                <span className="flex items-center justify-between gap-1 border-t border-border bg-white px-2 py-1.5 text-[11.5px] font-medium">
                  {p.name}
                  {active && <Check className="size-3 text-primary" />}
                </span>
              </button>
            )
          })}
        </div>
      </Group>

      <Group title="Brand">
        <Row label="Store name">
          <Input
            value={b.storeName ?? ""}
            placeholder="Shown when no logo is set"
            onChange={(e) => patchBranding({ storeName: e.target.value })}
          />
        </Row>

        <Row label="Logo" hint="Paste a hosted image URL — your Shopify Files work well.">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/50">
              {b.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.logoUrl} alt="" className="size-full object-contain p-1" />
              ) : (
                <ImageIcon className="size-4 text-muted-foreground" />
              )}
            </span>
            <Input
              value={b.logoUrl ?? ""}
              placeholder="https://cdn.shopify.com/…/logo.png"
              onChange={(e) => patchBranding({ logoUrl: e.target.value || undefined })}
            />
          </div>
        </Row>
      </Group>

      <Group title="Layout">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(LAYOUT_LABELS) as CheckoutLayout[]).map((layout) => {
            const active = b.layout === layout
            return (
              <button
                key={layout}
                type="button"
                onClick={() => patchBranding({ layout })}
                aria-pressed={active}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border px-2 pt-3 pb-2.5 transition-all outline-none",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-white hover:border-foreground/25 hover:bg-muted/30"
                )}
              >
                <LayoutGlyph layout={layout} active={active} />
                <span
                  className={cn(
                    "text-[12px] font-medium",
                    active ? "text-primary" : "text-foreground"
                  )}
                >
                  {LAYOUT_LABELS[layout]}
                </span>
              </button>
            )
          })}
        </div>
      </Group>

      <Group title="Colours">
        <div className="flex flex-col gap-4">
          <ColorGroup label="Brand">
            <ColorControl
              label="Accent"
              hint="Links, selected options"
              value={b.primaryColor}
              onChange={(v) => patchBranding({ primaryColor: v, secondaryColor: v })}
            />
            <ColorControl
              label="Button"
              value={b.buttonColor}
              onChange={(v) => patchBranding({ buttonColor: v })}
            />
            <ColorControl
              label="Button text"
              value={b.buttonTextColor}
              onChange={(v) => patchBranding({ buttonTextColor: v })}
            />
          </ColorGroup>
          <ContrastHint background={b.buttonColor} foreground={b.buttonTextColor} />

          <ColorGroup label="Surfaces">
            <ColorControl
              label="Page background"
              value={b.backgroundColor}
              onChange={(v) => patchBranding({ backgroundColor: v })}
            />
            <ColorControl
              label="Cards"
              value={b.surfaceColor}
              onChange={(v) => patchBranding({ surfaceColor: v })}
            />
            <ColorControl
              label="Borders"
              value={b.borderColor}
              onChange={(v) => patchBranding({ borderColor: v })}
            />
          </ColorGroup>

          <ColorGroup label="Text">
            <ColorControl
              label="Text"
              value={b.textColor}
              onChange={(v) => patchBranding({ textColor: v })}
            />
            <ColorControl
              label="Muted text"
              value={b.mutedTextColor}
              onChange={(v) => patchBranding({ mutedTextColor: v })}
            />
          </ColorGroup>
        </div>
      </Group>

      <Group title="Typography">
        <div className="grid grid-cols-5 gap-1.5">
          {FONTS.map((font) => {
            const active = (b.fontFamily || "system-ui") === font.value
            return (
              <button
                key={font.value}
                type="button"
                onClick={() => patchBranding({ fontFamily: font.value })}
                aria-pressed={active}
                title={font.label}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-lg border py-2 transition-all outline-none",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:border-foreground/25"
                )}
              >
                <span
                  className="text-[18px] leading-none font-semibold"
                  style={{ fontFamily: font.value === "system-ui" ? undefined : font.value }}
                >
                  Aa
                </span>
                <span className="w-full truncate px-0.5 text-center text-[10px] text-muted-foreground">
                  {font.label}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Custom fonts fall back to the system stack unless the family is already
          available on the page.
        </p>
      </Group>

      <Group title="Corners">
        <Segmented
          value={String(b.borderRadius)}
          onChange={(v) => patchBranding({ borderRadius: Number(v) })}
          options={RADIUS_PRESETS.map((r) => ({
            value: String(r.value),
            label: r.label,
            icon: (
              <span
                aria-hidden
                className="size-3.5 border-[1.5px] border-t-current border-l-current border-r-transparent border-b-transparent"
                style={{ borderTopLeftRadius: Math.min(r.value, 10) }}
              />
            ),
          }))}
        />
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={b.borderRadius}
            onChange={(e) => patchBranding({ borderRadius: Number(e.target.value) })}
            className="h-1.5 flex-1 cursor-pointer accent-primary"
            aria-label="Corner radius"
          />
          <span className="w-10 rounded-md bg-muted px-1.5 py-0.5 text-center text-[11px] font-medium tabular-nums text-muted-foreground">
            {b.borderRadius}px
          </span>
        </div>
      </Group>
    </>
  )
}

// ─── Text ─────────────────────────────────────────────────────────────────────

function TextTab({ config, onChange }: SettingsPanelProps) {
  const c = config.content
  const patchContent = (patch: Partial<CheckoutContent>) =>
    onChange({ content: { ...c, ...patch } })

  const text = (
    key: keyof CheckoutContent,
    label: string,
    placeholder: string,
    hint?: string
  ) => (
    <Row label={label} hint={hint}>
      <Input
        value={(c[key] as string | undefined) ?? ""}
        placeholder={placeholder}
        onChange={(e) => patchContent({ [key]: e.target.value })}
      />
    </Row>
  )

  return (
    <>
      <Group
        title="Pay button"
        description="The most-read words on the page. Keep it short and active."
      >
        {text("payButtonLabel", "Button label", "Pay", "The amount is added automatically — e.g. “Pay ₹1,499”.")}
        <div
          className="flex h-10 items-center justify-center gap-2 rounded-lg text-[13px] font-semibold"
          style={{
            background: config.branding.buttonColor,
            color: config.branding.buttonTextColor,
          }}
          aria-hidden
        >
          {c.payButtonLabel || "Pay"} ₹1,499
        </div>
      </Group>

      <Group title="Section headings" description="Leave blank to use the default.">
        {text("contactHeading", "Contact", "Contact")}
        {text("addressHeading", "Address", "Delivery address")}
        {text("paymentHeading", "Payment", "Payment")}
        {text("summaryHeading", "Order summary", "Order summary")}
      </Group>

      <Group title="Messages">
        {text("trustMessage", "Trust line", "Secure payment", "Shown in the header and under the pay button.")}
        {text("successMessage", "After payment", "Thank you! Your order is confirmed.")}
        {text("failureMessage", "If payment fails", "That payment didn't go through.")}
        {text("footerNote", "Footer note", "Questions? Call us on…")}
      </Group>
    </>
  )
}

// ─── Form ─────────────────────────────────────────────────────────────────────

function FormTab({ config, onChange }: SettingsPanelProps) {
  const patchSummary = (patch: Partial<OrderSummaryConfig>) =>
    onChange({ orderSummary: { ...config.orderSummary, ...patch } })

  return (
    <>
      <Group
        title="Customer fields"
        description="Ask for less and more people finish. Phone alone is enough to reach a customer about their order."
      >
        <FieldEditor fields={config.fields} onChange={(fields) => onChange({ fields })} />
      </Group>

      <Group title="Order summary">
        <ToggleList>
          <ToggleRow
            label="Product images"
            checked={config.orderSummary.showProductImages}
            onChange={(v) => patchSummary({ showProductImages: v })}
          />
          <ToggleRow
            label="Quantities"
            checked={config.orderSummary.showQuantity}
            onChange={(v) => patchSummary({ showQuantity: v })}
          />
          <ToggleRow
            label="Discount row"
            checked={config.orderSummary.showDiscount}
            onChange={(v) => patchSummary({ showDiscount: v })}
          />
          <ToggleRow
            label="Shipping row"
            checked={config.orderSummary.showShipping}
            onChange={(v) => patchSummary({ showShipping: v })}
          />
          <ToggleRow
            label="Tax row"
            checked={config.orderSummary.showTax}
            onChange={(v) => patchSummary({ showTax: v })}
          />
          <ToggleRow
            label="Collapse on mobile"
            hint="Keeps the pay button above the fold on phones."
            checked={config.orderSummary.collapsedOnMobile}
            onChange={(v) => patchSummary({ collapsedOnMobile: v })}
          />
        </ToggleList>
      </Group>

      <Group title="Returning customers">
        <ToggleList>
          <ToggleRow
            label="Recognise returning customers"
            hint="Offers their saved address when they enter a known phone number."
            checked={config.recognition?.enabled ?? false}
            onChange={(enabled) =>
              onChange({ recognition: { ...config.recognition, enabled } })
            }
          />

          {config.recognition?.enabled && (
            <ToggleRow
              label="Verify with WhatsApp OTP"
              hint="Protects saved addresses, but adds a step and costs a message per checkout."
              checked={config.recognition?.requireOtp ?? false}
              onChange={(requireOtp) =>
                onChange({ recognition: { ...config.recognition, requireOtp } })
              }
            />
          )}
        </ToggleList>

        {config.recognition?.enabled && config.recognition?.requireOtp && (
          <Row
            label="WhatsApp template name"
            hint="Your approved authentication template. WhatsApp won't deliver a code without one."
          >
            <Input
              value={config.recognition?.otpTemplateName ?? ""}
              placeholder="checkout_otp"
              onChange={(e) =>
                onChange({
                  recognition: { ...config.recognition, otpTemplateName: e.target.value },
                })
              }
            />
          </Row>
        )}

        {config.recognition?.enabled &&
          config.recognition?.requireOtp &&
          !config.recognition?.otpTemplateName?.trim() && (
            <Callout>
              Publishing is blocked until you enter a template name — verification
              would otherwise fail while a shopper waits for a code.
            </Callout>
          )}
      </Group>
    </>
  )
}

// ─── Trust & offers ───────────────────────────────────────────────────────────

function TrustTab({ config, onChange }: SettingsPanelProps) {
  const patchTrust = (patch: Partial<TrustElementConfig>) =>
    onChange({ trust: { ...config.trust, ...patch } })

  return (
    <>
      <Group title="Trust elements" description="Reassurance shown around the pay button.">
        <ToggleList>
          <ToggleRow
            label="Secure payment badge"
            checked={config.trust.showSecureBadge}
            onChange={(v) => patchTrust({ showSecureBadge: v })}
          />
          <ToggleRow
            label="Payment method logos"
            checked={config.trust.showPaymentLogos}
            onChange={(v) => patchTrust({ showPaymentLogos: v })}
          />
        </ToggleList>

        <Row label="Custom badges" hint="Up to four — e.g. “7-day returns”, “COD available”.">
          <ListEditor
            items={config.trust.badges}
            max={4}
            addLabel="Add badge"
            onAdd={() => patchTrust({ badges: [...config.trust.badges, { label: "" }] })}
            onRemove={(index) =>
              patchTrust({ badges: config.trust.badges.filter((_, i) => i !== index) })
            }
            render={(badge, index) => (
              <Input
                value={badge.label}
                placeholder="e.g. 7-day returns"
                onChange={(e) => {
                  const next = [...config.trust.badges]
                  next[index] = { ...next[index], label: e.target.value }
                  patchTrust({ badges: next })
                }}
              />
            )}
          />
        </Row>
      </Group>

      <Group
        title="Promotional banners"
        description="Shown at the top of the checkout. Three is already more than a shopper reads."
      >
        <BannerEditor
          banners={config.banners ?? []}
          onChange={(banners) => onChange({ banners })}
        />
        <div className="flex gap-2 rounded-lg bg-muted/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
          <Megaphone className="mt-px size-3.5 shrink-0" />
          <span>
            Offers with a minimum order value also appear automatically as
            &ldquo;add ₹500 more&rdquo; prompts — those tend to work better than
            a fixed banner, because they&apos;re specific to the shopper&apos;s cart.
          </span>
        </div>
      </Group>
    </>
  )
}

// ─── Field editor ─────────────────────────────────────────────────────────────

/**
 * Controls which details the checkout asks for (§6).
 *
 * Reordering is by explicit up/down rather than drag: the list is short, and
 * keyboard-accessible drag-and-drop is a lot of machinery for ten rows.
 */
function FieldEditor({
  fields,
  onChange,
}: {
  fields: CheckoutFieldConfig[]
  onChange: (fields: CheckoutFieldConfig[]) => void
}) {
  const ordered = [...fields].sort((a, b) => a.order - b.order)

  const move = (index: number, delta: number) => {
    const next = [...ordered]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next.map((f, i) => ({ ...f, order: i })))
  }

  const setVisibility = (key: string, visibility: CheckoutFieldVisibility) => {
    onChange(ordered.map((f) => (f.key === key ? { ...f, visibility } : f)))
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border">
      {ordered.map((field, index) => {
        const hidden = field.visibility === "hidden"
        return (
          <div
            key={field.key}
            className={cn(
              "group flex items-center gap-2 border-b border-border px-2.5 py-2 last:border-b-0 transition-colors",
              hidden ? "bg-muted/40" : "bg-white hover:bg-muted/20"
            )}
          >
            <div className="flex shrink-0 flex-col opacity-40 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <IconButton
                label={`Move ${FIELD_LABELS[field.key]} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp className="size-3" />
              </IconButton>
              <IconButton
                label={`Move ${FIELD_LABELS[field.key]} down`}
                disabled={index === ordered.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown className="size-3" />
              </IconButton>
            </div>

            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[13px] font-medium",
                hidden ? "text-muted-foreground line-through decoration-muted-foreground/40" : "text-foreground"
              )}
            >
              {FIELD_LABELS[field.key]}
            </span>

            <Segmented
              size="sm"
              value={field.visibility}
              onChange={(v) => setVisibility(field.key, v as CheckoutFieldVisibility)}
              options={[
                { value: "required", label: "Req.", title: "Required" },
                { value: "optional", label: "Opt.", title: "Optional" },
                { value: "hidden", label: "Off", title: "Hidden" },
              ]}
            />
          </div>
        )
      })}
    </div>
  )
}

// ─── Banners ──────────────────────────────────────────────────────────────────

const BANNER_TONES: { value: CheckoutBanner["tone"]; label: string; dot: string }[] = [
  { value: "info", label: "Info", dot: "bg-sky-500" },
  { value: "success", label: "Success", dot: "bg-emerald-500" },
  { value: "warning", label: "Warning", dot: "bg-amber-500" },
]

function BannerEditor({
  banners,
  onChange,
}: {
  banners: CheckoutBanner[]
  onChange: (banners: CheckoutBanner[]) => void
}) {
  return (
    <ListEditor
      items={banners}
      max={3}
      addLabel="Add banner"
      onAdd={() => onChange([...banners, { text: "", tone: "info" }])}
      onRemove={(index) => onChange(banners.filter((_, i) => i !== index))}
      render={(banner, index) => (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Input
            value={banner.text}
            placeholder="Free delivery on orders over ₹999"
            onChange={(e) => {
              const next = [...banners]
              next[index] = { ...next[index], text: e.target.value }
              onChange(next)
            }}
          />
          <div className="flex gap-1">
            {BANNER_TONES.map((tone) => (
              <button
                key={tone.value}
                type="button"
                aria-pressed={banner.tone === tone.value}
                onClick={() => {
                  const next = [...banners]
                  next[index] = { ...next[index], tone: tone.value }
                  onChange(next)
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
                  banner.tone === tone.value
                    ? "border-foreground/20 bg-foreground/5 text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <span className={cn("size-1.5 rounded-full", tone.dot)} />
                {tone.label}
              </button>
            ))}
          </div>
        </div>
      )}
    />
  )
}

/** A short list of editable rows with add / remove and a hard cap. */
function ListEditor<T>({
  items,
  max,
  addLabel,
  onAdd,
  onRemove,
  render,
}: {
  items: T[]
  max: number
  addLabel: string
  onAdd: () => void
  onRemove: (index: number) => void
  render: (item: T, index: number) => React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-1.5">
          {render(item, index)}
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label="Remove"
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}

      {items.length < max && (
        <button
          type="button"
          onClick={onAdd}
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-[12px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
        >
          <Plus className="size-3.5" />
          {addLabel}
        </button>
      )}
    </div>
  )
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function Group({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3.5 border-b border-border px-5 py-5 last:border-b-0">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

function Row({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-foreground">{label}</span>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}

function ToggleList({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
      {children}
    </div>
  )
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="flex min-w-0 flex-col">
        <span className="text-[13px] font-medium text-foreground">{label}</span>
        {hint && (
          <span className="text-[11px] leading-relaxed text-muted-foreground">{hint}</span>
        )}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  )
}

function Segmented({
  value,
  onChange,
  options,
  size = "md",
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string; title?: string; icon?: React.ReactNode }[]
  size?: "sm" | "md"
}) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "flex shrink-0 gap-0.5 rounded-lg bg-muted p-0.5",
        size === "md" && "w-full"
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.title ?? option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md font-medium transition-all outline-none",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              size === "sm" ? "px-2 py-1 text-[11px]" : "flex-1 px-2 py-1.5 text-[12px]",
              active
                ? "bg-white text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.icon}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex size-4 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
    >
      {children}
    </button>
  )
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-900">
      <TriangleAlert className="mt-px size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function ColorGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
        {children}
      </div>
    </div>
  )
}

function ColorControl({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
}) {
  // A free-text hex needs validating before it reaches the preview, or one
  // half-typed "#00" repaints the whole checkout black.
  const [draft, setDraft] = React.useState(value)

  // Re-seed when the value changes from outside (a preset, a discard).
  // Adjusting state during render rather than in an effect: React re-runs this
  // component immediately without committing the stale paint, so the input
  // never flashes the old colour.
  const [lastValue, setLastValue] = React.useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    setDraft(value)
  }

  const valid = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(draft)

  const commit = (next: string) => {
    setDraft(next)
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(next)) onChange(next)
  }

  return (
    <div className="flex items-center gap-2.5 px-2.5 py-2">
      {/* The native picker, dressed as a swatch. */}
      <label
        className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] transition-transform hover:scale-110"
        style={{ background: valid ? draft : value }}
      >
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(draft) ? draft : "#000000"}
          onChange={(e) => commit(e.target.value)}
          aria-label={`${label} colour`}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[12.5px] font-medium text-foreground">{label}</span>
        {hint && <span className="truncate text-[10.5px] text-muted-foreground">{hint}</span>}
      </span>

      <input
        value={draft}
        onChange={(e) => commit(e.target.value.trim())}
        spellCheck={false}
        aria-label={`${label} hex value`}
        aria-invalid={!valid || undefined}
        className={cn(
          "h-7 w-[5.5rem] shrink-0 rounded-md border bg-muted/40 px-2 font-mono text-[11.5px] uppercase outline-none transition-colors",
          "focus:border-ring focus:bg-white focus:ring-3 focus:ring-ring/30",
          valid ? "border-transparent" : "border-destructive text-destructive"
        )}
      />
    </div>
  )
}

function LayoutGlyph({ layout, active }: { layout: CheckoutLayout; active: boolean }) {
  const accent = active ? "var(--color-primary)" : "var(--color-muted-foreground)"
  const fill = active
    ? "color-mix(in oklab, var(--color-primary) 18%, transparent)"
    : "color-mix(in oklab, var(--color-muted-foreground) 14%, transparent)"
  const block = { fill, stroke: accent, strokeWidth: 1.2 } as const
  const line = { stroke: accent, strokeWidth: 1.6, strokeLinecap: "round" } as const

  return (
    <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden className="shrink-0">
      <rect x="0.75" y="0.75" width="62.5" height="42.5" rx="5" fill="white" stroke={accent} strokeOpacity={0.35} strokeWidth={1.2} />
      {layout === "two_column" && (
        <>
          <rect x="6" y="6" width="32" height="10" rx="2" {...block} />
          <rect x="6" y="19" width="32" height="10" rx="2" {...block} />
          <rect x="6" y="32" width="32" height="6" rx="2" fill={accent} />
          <rect x="42" y="6" width="16" height="22" rx="2" {...block} />
        </>
      )}
      {layout === "compact" && (
        <>
          <rect x="6" y="5" width="34" height="7" rx="1.5" {...block} />
          <rect x="6" y="14" width="34" height="7" rx="1.5" {...block} />
          <rect x="6" y="23" width="34" height="7" rx="1.5" {...block} />
          <rect x="6" y="33" width="34" height="5" rx="1.5" fill={accent} />
          <rect x="43" y="5" width="15" height="18" rx="1.5" {...block} />
        </>
      )}
      {layout === "single_column" && (
        <>
          <rect x="16" y="5" width="32" height="8" rx="2" {...block} />
          <rect x="16" y="16" width="32" height="15" rx="2" {...block} />
          <rect x="16" y="34" width="32" height="5" rx="2" fill={accent} />
        </>
      )}
      {layout === "mobile_first" && (
        <>
          <rect x="22" y="4" width="20" height="36" rx="3.5" fill="white" stroke={accent} strokeWidth={1.2} />
          <rect x="25" y="9" width="14" height="6" rx="1.5" {...block} />
          <rect x="25" y="18" width="14" height="6" rx="1.5" {...block} />
          <rect x="25" y="31" width="14" height="5" rx="1.5" fill={accent} />
        </>
      )}
      {layout === "minimal" && (
        <>
          <line x1="16" y1="9" x2="48" y2="9" {...line} strokeOpacity={0.5} />
          <line x1="16" y1="16" x2="48" y2="16" {...line} strokeOpacity={0.5} />
          <line x1="16" y1="23" x2="38" y2="23" {...line} strokeOpacity={0.5} />
          <rect x="16" y="31" width="32" height="6" rx="2" fill={accent} />
        </>
      )}
    </svg>
  )
}

/**
 * Warns when the pay button's text would be unreadable on its background.
 *
 * Merchants pick brand colours, not accessible pairs, and an invisible pay
 * button is the most expensive possible styling mistake.
 */
function ContrastHint({
  background,
  foreground,
}: {
  background: string
  foreground: string
}) {
  const ratio = contrastRatio(background, foreground)
  if (ratio === null || ratio >= 4.5) return null

  return (
    <Callout>
      Your pay button text has low contrast against its background
      {ratio ? ` (${ratio.toFixed(1)}:1)` : ""}. Aim for at least 4.5:1 so it
      stays readable in sunlight.
    </Callout>
  )
}

function same(a?: string, b?: string) {
  return (a ?? "").toLowerCase() === (b ?? "").toLowerCase()
}

function contrastRatio(a: string, b: string): number | null {
  const lumA = relativeLuminance(a)
  const lumB = relativeLuminance(b)
  if (lumA === null || lumB === null) return null
  const [light, dark] = lumA > lumB ? [lumA, lumB] : [lumB, lumA]
  return (light + 0.05) / (dark + 0.05)
}

function relativeLuminance(hex: string): number | null {
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex.trim())
  if (!match) return null

  let value = match[1]
  if (value.length === 3) {
    value = value
      .split("")
      .map((c) => c + c)
      .join("")
  }

  const channels = [0, 2, 4].map((i) => {
    const channel = parseInt(value.slice(i, i + 2), 16) / 255
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}
