import Link from "next/link"
import {
  AtSign,
  Building2,
  CalendarDays,
  Globe,
  Hash,
  Mail,
  MessageCircle,
  Phone,
  Settings,
  ShieldCheck,
  Ticket,
} from "lucide-react"

import { PinggoButton } from "@/components/pinggo-link"
import { ProfileAvatar } from "@/components/profile-avatar"
import { PINGGO_PATHS } from "@/lib/pinggo-handoff"
import { getPinggoProfile } from "@/lib/pinggo-profile"
import { cn } from "@/lib/utils"

export default async function SettingsPage() {
  const profile = await getPinggoProfile()

  return (
    <div className="flex flex-col gap-8">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
              <Settings className="size-4 text-muted-foreground" />
            </div>
            <h1 className="text-[22px] font-semibold text-foreground">Settings</h1>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Your PingGo account and how this store is connected to it.
          </p>
        </div>
        <PinggoButton path={PINGGO_PATHS.profile} variant="outline">
          Edit profile in PingGo
        </PinggoButton>
      </div>

      {profile ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">Account</h2>
          <div className="overflow-hidden rounded-xl border border-border bg-white shadow-[0_1px_3px_0_rgb(0,0,0,0.06)]">
            {/* Identity */}
            <div className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-5">
              <ProfileAvatar name={profile.displayName} url={profile.logoUrl} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[17px] font-semibold text-foreground">
                    {profile.displayName}
                  </p>
                  {profile.status && <StatusBadge status={profile.status} />}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {[profile.companyName, profile.email].filter(Boolean).join(" · ") ||
                    "PingGo account"}
                </p>
              </div>
            </div>

            {/* Details */}
            <dl className="grid sm:grid-cols-2">
              <Detail icon={Mail} label="Email" value={profile.email} />
              <Detail icon={Phone} label="Phone" value={profile.phone} />
              <Detail icon={Building2} label="Business name" value={profile.companyName} />
              <Detail
                icon={Globe}
                label="Website"
                value={profile.website}
                href={profile.website ? withProtocol(profile.website) : undefined}
              />
              <Detail icon={AtSign} label="Username" value={profile.username} />
              <Detail
                icon={CalendarDays}
                label="Member since"
                value={profile.memberSince ? formatDate(profile.memberSince) : undefined}
              />
              <Detail icon={Ticket} label="Referral code" value={profile.referralCode} mono />
              <Detail icon={Hash} label="PingGo user ID" value={profile.userId} mono />
            </dl>
          </div>
          <p className="text-xs text-muted-foreground">
            Details are managed in PingGo web. To use a different account, sign out
            and reconnect.
          </p>
        </section>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          We couldn&apos;t load your account details right now. Refresh the page to
          try again.
        </div>
      )}

      {/* WhatsApp */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Connected services</h2>
        <Link
          href="/dashboard/whatsapp/account"
          className="group flex items-center gap-4 rounded-xl border border-border bg-white px-5 py-4 shadow-[0_1px_3px_0_rgb(0,0,0,0.06)] transition-shadow hover:shadow-[0_4px_12px_0_rgb(0,0,0,0.08)]"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
            <MessageCircle className="size-5 text-emerald-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">WhatsApp Business</p>
            <p className="text-sm text-muted-foreground">
              Connected numbers, quality rating and verification status.
            </p>
          </div>
          <span className="text-sm font-medium text-[#008060] group-hover:underline">
            View
          </span>
        </Link>
      </section>
    </div>
  )
}

// ─── Pieces ───────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const active = status.toLowerCase() === "active"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
        active ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
      )}
    >
      {active && <ShieldCheck className="size-3" />}
      {status}
    </span>
  )
}

function Detail({
  icon: Icon,
  label,
  value,
  href,
  mono,
}: {
  icon: React.ElementType
  label: string
  value?: string
  href?: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start gap-3 border-b border-border px-5 py-3.5 sm:odd:border-r">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd
          className={cn(
            "truncate text-sm font-medium",
            value ? "text-foreground" : "text-muted-foreground/70",
            mono && value && "font-mono text-[13px]"
          )}
        >
          {value && href ? (
            <a href={href} target="_blank" rel="noreferrer noopener" className="hover:underline">
              {value}
            </a>
          ) : (
            value || "Not set"
          )}
        </dd>
      </div>
    </div>
  )
}

function withProtocol(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`
}

function formatDate(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}
