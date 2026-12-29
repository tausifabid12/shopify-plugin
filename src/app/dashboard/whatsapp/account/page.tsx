import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
} from "lucide-react"

import { PinggoButton } from "@/components/pinggo-link"
import { HeroBadge, IconTile, Notice, PageHero, Panel, StatusPill, type PillTone } from "@/components/pg-kit"
import { PINGGO_PATHS } from "@/lib/pinggo-handoff"
import { cn } from "@/lib/utils"
import {
  getWhatsappAccount,
  type WhatsappBusiness,
  type WhatsappNumber,
} from "@/lib/whatsapp-account"

import { RefreshButton } from "./refresh-button"

/**
 * /dashboard/whatsapp/account — the connected WhatsApp Business account.
 *
 * Mirrors PingGo web's WhatsApp settings: who is connected, through which
 * numbers, and whether they're in good standing. Connecting happens in PingGo
 * web (Facebook's login can't run inside the Shopify admin iframe, and PingGo
 * owns the Meta app), so when nothing is connected this page hands off there
 * and offers a refresh for when the merchant comes back.
 *
 * Shows what PingGo stored at connection time. Live health from Meta (messaging
 * tier, account review) needs a Meta token this app doesn't hold, so that stays
 * one click away in PingGo web rather than being approximated here.
 */

export const dynamic = "force-dynamic"

const card = "pg-glass pg-rise"

export default async function WhatsappAccountPage() {
  const account = await getWhatsappAccount()

  if (account.state === "error") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          badge={<HeroBadge tone="warning">Couldn&apos;t check the connection</HeroBadge>}
          subtitle="Your connected WhatsApp Business account."
        />
        <Notice tone="warning" icon={AlertTriangle} action={<RefreshButton>Try again</RefreshButton>}>
          {account.message}
        </Notice>
      </div>
    )
  }

  if (account.state === "not_connected") {
    return <NotConnected />
  }

  const numbers = account.businesses.flatMap((b) => b.numbers)
  const primary = account.businesses.find((b) => b.numbers.length > 0) ?? account.businesses[0]
  const worst = worstQuality(numbers)
  const unverified = numbers.filter(
    (n) => n.verificationStatus && n.verificationStatus.toUpperCase() !== "VERIFIED"
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        badge={
          <HeroBadge live tone={worst === "RED" ? "danger" : worst === "YELLOW" ? "warning" : "success"}>
            Connected · {numbers.length} {numbers.length === 1 ? "number" : "numbers"}
          </HeroBadge>
        }
        subtitle={`${primary.businessName} · ${numbers.length} ${
          numbers.length === 1 ? "number" : "numbers"
        } connected`}
        actions={
          <>
            <PinggoButton path={PINGGO_PATHS.connectWhatsapp} className="h-11 px-5">
              Manage in PingGo
            </PinggoButton>
            <RefreshButton />
          </>
        }
      />

      <StatusBanner quality={worst} unverifiedCount={unverified.length} />

      {/* Overview */}
      <div className="grid gap-4 md:grid-cols-3 [&>*:nth-child(2)]:[--pg-d:0.08s] [&>*:nth-child(3)]:[--pg-d:0.16s]">
        <QualityCard quality={worst} />
        <TemplatesCard approved={account.approvedTemplates} total={account.totalTemplates} />
        <BusinessCard business={primary} count={account.businesses.length} />
      </div>

      {/* Numbers */}
      {account.businesses
        .filter((b) => b.numbers.length > 0)
        .map((business) => (
          <Panel
            key={business.businessId || business.businessName}
            icon={Phone}
            title={account.businesses.length > 1 ? business.businessName : "Your numbers"}
            subtitle={`${business.numbers.length} ${business.numbers.length === 1 ? "number" : "numbers"} · sending from WhatsApp Cloud`}
          >
            <div className="pg-table-head hidden px-6 py-3 sm:block">Number</div>
            <div>
              {business.numbers.map((number, index) => (
                <NumberRow
                  key={number.phoneNumberId || number.phoneNumber}
                  number={number}
                  primary={business === primary && index === 0}
                />
              ))}
            </div>
          </Panel>
        ))}

      <p className="px-1 text-xs text-[var(--pg-muted)]">
        Live messaging limits and Meta&apos;s account review status are shown in
        PingGo web. To add or change numbers, use{" "}
        <span className="font-medium text-foreground">Manage in PingGo</span> — you
        stay signed in.
      </p>
    </div>
  )
}

// ─── Header ───────────────────────────────────────────────────────────────────

function PageHeader({
  subtitle,
  actions,
  badge,
}: {
  subtitle: string
  actions?: React.ReactNode
  badge?: React.ReactNode
}) {
  return (
    <PageHero
      compact
      badge={badge}
      headline={[["Your WhatsApp"], ["Business", { accent: "account." }]]}
      description={subtitle}
      actions={actions}
    />
  )
}

// ─── Not connected ────────────────────────────────────────────────────────────

function NotConnected() {
  const steps = [
    {
      title: "Sign in with Facebook",
      text: "Use the Facebook account that manages your business on Meta.",
    },
    {
      title: "Pick your business and number",
      text: "Choose an existing WhatsApp Business account, or create one and verify a number.",
    },
    {
      title: "Come back and refresh",
      text: "Your number appears here, and your automations can start sending.",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        badge={<HeroBadge tone="warning">Not connected</HeroBadge>}
        subtitle="Connect a WhatsApp Business number to send order updates and recover carts."
      />

      <div className={cn(card, "overflow-hidden")}>
        <div className="relative flex flex-col items-center gap-4 px-6 pt-10 pb-8 text-center">
          <span aria-hidden className="pg-glow -top-24 left-1/2 size-80 -translate-x-1/2 bg-emerald-300/35" />
          <div className="relative">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#25d366] shadow-[0_10px_30px_-10px_rgba(37,211,102,0.8)]">
              <MessageCircle className="size-8 text-white" />
            </div>
            <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-amber-400">
              <AlertTriangle className="size-3 text-white" />
            </span>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Your WhatsApp account isn&apos;t connected
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Automations can be set up, but nothing can be sent until a WhatsApp
              Business number is connected. It takes about two minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <PinggoButton
              path={PINGGO_PATHS.connectWhatsapp}
              className="h-11 bg-[#1877f2] bg-none px-5 shadow-[0_0_0_4px_rgba(24,119,242,0.14),0_12px_26px_-12px_rgba(24,119,242,0.8)] before:hidden hover:bg-[#166fe0] hover:shadow-[0_0_0_6px_rgba(24,119,242,0.18),0_18px_36px_-14px_rgba(24,119,242,0.85)]"
            >
              <FacebookGlyph />
              Connect with Facebook
            </PinggoButton>
            <RefreshButton>I&apos;ve connected it</RefreshButton>
          </div>
          <p className="text-xs text-muted-foreground">
            Opens PingGo in a new tab — you&apos;ll already be signed in.
          </p>
        </div>

        <ol className="relative grid border-t border-black/[0.06] bg-[#fafcfb] md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-3 border-b border-black/[0.06] px-5 py-4 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-xs font-bold text-emerald-700">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">{step.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <Notice icon={ShieldCheck}>
        <p className="text-[var(--pg-muted)]">
          You&apos;ll need a phone number that isn&apos;t already registered on the
          WhatsApp or WhatsApp Business app, and admin access to your business on
          Meta. PingGo never sees your Facebook password.
        </p>
      </Notice>
    </div>
  )
}

function FacebookGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-current" data-icon="inline-start">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  )
}

// ─── Status ───────────────────────────────────────────────────────────────────

type Quality = "GREEN" | "YELLOW" | "RED" | "UNKNOWN"

const QUALITY: Record<Quality, { label: string; dot: string; pill: string; tone: PillTone; text: string }> = {
  GREEN: {
    label: "High",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700",
    tone: "success",
    text: "Customers are engaging with your messages. Keep it up.",
  },
  YELLOW: {
    label: "Medium",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-800",
    tone: "warning",
    text: "Some customers are blocking or reporting messages. Review what you send.",
  },
  RED: {
    label: "Low",
    dot: "bg-red-500",
    pill: "bg-red-50 text-red-700",
    tone: "danger",
    text: "Meta may limit this number soon. Send fewer, more relevant messages.",
  },
  UNKNOWN: {
    label: "Not rated yet",
    dot: "bg-muted-foreground/40",
    pill: "bg-muted text-muted-foreground",
    tone: "neutral",
    text: "Meta rates quality once the number has sent some messages.",
  },
}

function toQuality(value?: string): Quality {
  const v = value?.toUpperCase()
  return v === "GREEN" || v === "YELLOW" || v === "RED" ? v : "UNKNOWN"
}

/** The weakest rating across numbers — that's the one that needs attention. */
function worstQuality(numbers: WhatsappNumber[]): Quality {
  const order: Quality[] = ["RED", "YELLOW", "GREEN", "UNKNOWN"]
  const present = new Set(numbers.map((n) => toQuality(n.quality)))
  return order.find((q) => present.has(q)) ?? "UNKNOWN"
}

function StatusBanner({ quality, unverifiedCount }: { quality: Quality; unverifiedCount: number }) {
  const warn = quality === "RED" || quality === "YELLOW" || unverifiedCount > 0

  const title = warn
    ? quality === "RED"
      ? "Message quality is low — sending may be limited"
      : unverifiedCount > 0
        ? `${unverifiedCount} ${unverifiedCount === 1 ? "number isn't" : "numbers aren't"} verified yet`
        : "Connected — keep an eye on message quality"
    : "Connected and ready to send messages"

  const text = warn
    ? quality === "RED"
      ? "Meta lowers sending limits for numbers with low quality. Review your templates and who receives them."
      : unverifiedCount > 0
        ? "Finish verifying the number in PingGo so automations can send from it."
        : "Some recipients are blocking or reporting messages."
    : "Your automations can send WhatsApp messages from the numbers below."

  return (
    <Notice
      tone={warn ? "warning" : "success"}
      icon={warn ? AlertTriangle : CheckCircle2}
      title={title}
      action={!warn ? <StatusPill tone="success" pulse>Active</StatusPill> : undefined}
    >
      {text}
    </Notice>
  )
}

// ─── Cards ────────────────────────────────────────────────────────────────────

function CardTitle({ icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-[12px] font-semibold text-[var(--pg-muted)]">
      <IconTile icon={icon} size="sm" />
      {children}
    </div>
  )
}

function QualityCard({ quality }: { quality: Quality }) {
  const q = QUALITY[quality]
  return (
    <div className={cn(card, "flex flex-col gap-3 p-5 [&>*]:relative")}>
      <CardTitle icon={BadgeCheck}>Message quality</CardTitle>
      <div className="flex items-center gap-2.5">
        <span className={cn("size-2.5 rounded-full", q.dot)} />
        <span className="text-[26px] font-bold tracking-tight text-[var(--pg-ink)]">{q.label}</span>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">{q.text}</p>
    </div>
  )
}

function TemplatesCard({ approved, total }: { approved: number | null; total: number | null }) {
  return (
    <div className={cn(card, "flex flex-col gap-3 p-5 [&>*]:relative")}>
      <CardTitle icon={FileText}>Templates</CardTitle>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[26px] font-bold tracking-tight text-[var(--pg-ink)] tabular-nums">
          {approved ?? "—"}
        </span>
        <span className="text-sm text-muted-foreground">
          approved{total !== null && total !== approved ? ` of ${total}` : ""}
        </span>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {approved === 0
          ? "Automations need at least one approved template to send."
          : "Approved templates are what your automations can send."}
      </p>
      <Link
        href="/dashboard/whatsapp/templates"
        className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--pg-brand-strong)] hover:underline"
      >
        View templates
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  )
}

function BusinessCard({ business, count }: { business: WhatsappBusiness; count: number }) {
  return (
    <div className={cn(card, "flex flex-col gap-3 p-5 [&>*]:relative")}>
      <CardTitle icon={Building2}>Business</CardTitle>
      <p className="truncate text-[15px] font-semibold text-foreground">{business.businessName}</p>
      <dl className="flex flex-col gap-2 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">WhatsApp account ID</dt>
          <dd className="truncate font-mono text-foreground">{business.businessId || "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Numbers</dt>
          <dd className="text-foreground tabular-nums">{business.numbers.length}</dd>
        </div>
        {count > 1 && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Business accounts</dt>
            <dd className="text-foreground tabular-nums">{count}</dd>
          </div>
        )}
      </dl>
      {business.businessId && (
        <a
          href={`https://business.facebook.com/wa/manage/home/?waba_id=${encodeURIComponent(business.businessId)}`}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--pg-brand-strong)] hover:underline"
        >
          View in Meta
          <ExternalLink className="size-3.5" />
        </a>
      )}
    </div>
  )
}

// ─── Numbers ──────────────────────────────────────────────────────────────────

const VERIFICATION: Record<string, { label: string; className: string }> = {
  VERIFIED: { label: "Verified", className: "bg-emerald-500/12 text-emerald-700" },
  NOT_VERIFIED: { label: "Not verified", className: "bg-amber-500/14 text-amber-700" },
  EXPIRED: { label: "Verification expired", className: "bg-red-500/10 text-red-600" },
}

function NumberRow({ number, primary }: { number: WhatsappNumber; primary: boolean }) {
  const q = QUALITY[toQuality(number.quality)]
  const verification = number.verificationStatus
    ? (VERIFICATION[number.verificationStatus.toUpperCase()] ?? {
        label: humanize(number.verificationStatus),
        className: "bg-muted text-muted-foreground",
      })
    : null

  return (
    <div className="pg-row flex flex-wrap items-center gap-4 px-6 py-4">
      <IconTile icon={number.platformType?.toUpperCase() === "CLOUD_API" ? Phone : Smartphone} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-foreground">
            {number.name || "WhatsApp number"}
          </p>
          {primary && (
            <span className="rounded-full bg-gradient-to-b from-[#22c55e] to-[#15803d] px-2 py-0.5 text-[10.5px] font-semibold text-white">
              Primary
            </span>
          )}
        </div>
        <p className="mt-0.5 font-mono text-[13px] text-muted-foreground">
          {number.phoneNumber || "—"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {verification && (
          <span className={cn("rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", verification.className)}>
            {verification.label}
          </span>
        )}
        <StatusPill tone={q.tone}>Quality: {q.label}</StatusPill>
        {number.platformType && (
          <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--pg-muted)]">
            {humanize(number.platformType)}
          </span>
        )}
      </div>
    </div>
  )
}

/** "CLOUD_API" → "Cloud API", "NOT_VERIFIED" → "Not verified". */
function humanize(value: string) {
  const words = value.toLowerCase().split("_")
  return words
    .map((w, i) => (w === "api" ? "API" : i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ")
}
