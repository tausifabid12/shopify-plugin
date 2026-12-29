import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
  Store,
  Zap,
} from "lucide-react"

import { Notice } from "@/components/pg-kit"
import { ProfileAvatar } from "@/components/profile-avatar"
import { CHECKOUT_MODULE_ENABLED } from "@/lib/app-features"
import { getPinggoProfile } from "@/lib/pinggo-profile"
import { getStoreStatus, type StoreStatus } from "@/lib/store-status"

const features = [
  {
    title: "WhatsApp Notifications",
    description:
      "Order, payment, delivery and abandoned checkout messages over WhatsApp.",
    href: "/dashboard/whatsapp",
    icon: MessageCircle,
    color: "bg-emerald-50 text-emerald-600",
  },
  ...(CHECKOUT_MODULE_ENABLED
    ? [
      {
        title: "Smart Checkout & Payments",
        description:
          "Accept UPI, cards, wallets, and generate smart payment links with automatic receipts.",
        href: "/dashboard/payments",
        icon: CreditCard,
        color: "bg-blue-50 text-blue-600",
      },
      ]
    : []),
]

export default async function DashboardPage() {
  const [profile, status] = await Promise.all([getPinggoProfile(), getStoreStatus()])

  return (
    <div className="flex flex-col gap-8">
      {/* Page header */}
      <div>
        <h1 className="text-[22px] font-semibold text-foreground">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your PingGo integration from one place.
        </p>
      </div>

      <StatusBanner status={status} />

      {/* Feature cards */}
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Features</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.href}
                className="group flex flex-col gap-4 rounded-xl border border-border bg-white p-5 shadow-[0_1px_3px_0_rgb(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_12px_0_rgb(0,0,0,0.08)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex size-10 items-center justify-center rounded-lg ${f.color}`}>
                    <Icon className="size-5" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.description}</p>
                </div>
                <Link
                  href={f.href}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#008060] transition-colors hover:text-[#006e52]"
                >
                  Configure
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )
          })}
        </div>
      </div>

      {/* Account info */}
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Account details</h2>
        <div className="rounded-xl border border-border bg-white shadow-[0_1px_3px_0_rgb(0,0,0,0.06)]">
          <div className="flex flex-wrap items-center gap-4 px-5 py-4">
            <ProfileAvatar
              name={profile?.displayName ?? "PingGo account"}
              url={profile?.logoUrl}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {profile?.displayName ?? "PingGo account"}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                {profile?.email && (
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="truncate">{profile.email}</span>
                  </span>
                )}
                {profile?.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 shrink-0" />
                    {profile.phone}
                  </span>
                )}
                {profile?.companyName && (
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Building2 className="size-3.5 shrink-0" />
                    <span className="truncate">{profile.companyName}</span>
                  </span>
                )}
              </div>
            </div>
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#008060] hover:underline"
            >
              View account
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Getting started tip */}
      <div className="flex items-start gap-3 rounded-xl border border-border bg-white px-5 py-4 shadow-[0_1px_3px_0_rgb(0,0,0,0.06)]">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-50">
          <Zap className="size-4 text-amber-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Getting started</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Automations are off until you turn them on. Go to{" "}
            <Link href="/dashboard/whatsapp" className="font-medium text-[#008060] hover:underline">
              WhatsApp
            </Link>{" "}
            to turn on what your store needs.
          </p>
        </div>
      </div>
    </div>
  )
}

function StatusBanner({ status }: { status: StoreStatus }) {
  if (!status.ok) {
    return (
      <Notice tone="danger" icon={AlertTriangle} title="Couldn't check your store's connection">
        PingGo didn&apos;t respond. Reload the page to try again.
      </Notice>
    )
  }
  if (!status.connected) {
    return (
      <Notice tone="warning" icon={Store} title="No Shopify store is connected">
        Open PingGo from your Shopify admin to connect one. Automations can&apos;t run until then.
      </Notice>
    )
  }
  const name = status.store?.shopName || status.store?.shopDomain
  return (
    <Notice tone="success" icon={CheckCircle2} title={`${name} is connected`}>
      {status.live === 0
        ? "No automations are on yet."
        : `${status.live} ${status.live === 1 ? "automation is" : "automations are"} on.`}
    </Notice>
  )
}
