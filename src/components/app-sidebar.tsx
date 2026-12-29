"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Settings,
  ShoppingBag,
  Store,
} from "lucide-react"

import { logout } from "@/app/actions"
import { CHECKOUT_MODULE_ENABLED } from "@/lib/app-features"
import { cn } from "@/lib/utils"

const CHECKOUT_ROOT = "/dashboard/checkout"
const WHATSAPP_ROOT = "/dashboard/whatsapp"
const WHATSAPP_TEMPLATES = `${WHATSAPP_ROOT}/templates`
const WHATSAPP_ACCOUNT = `${WHATSAPP_ROOT}/account`

const primaryNav: {
  title: string
  href: string
  icon: React.ElementType
  exact?: boolean
}[] = [{ title: "Home", href: "/dashboard", icon: LayoutDashboard, exact: true }]

const paymentsNav = { title: "Payments", href: "/dashboard/payments", icon: CreditCard }

const secondaryNav = [
  { title: "Store", href: "/dashboard/store", icon: Store },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
]

/**
 * Checkout sub-navigation.
 *
 * One fixed order, three groups, and the groups answer the only three questions
 * a merchant ever arrives with: how is it doing, what happened, how do I change
 * it. Inside "Activity" the items follow the money — a checkout starts, it is
 * abandoned or becomes an order, the order is paid, a payment may be refunded,
 * and behind all of it is a customer.
 */
const checkoutGroups: {
  label: string
  items: { title: string; href: string }[]
}[] = [
  {
    label: "Insights",
    items: [
      { title: "Overview", href: CHECKOUT_ROOT },
      { title: "Analytics", href: `${CHECKOUT_ROOT}/analytics` },
    ],
  },
  {
    label: "Activity",
    items: [
      { title: "Sessions", href: `${CHECKOUT_ROOT}/sessions` },
      { title: "Abandoned", href: `${CHECKOUT_ROOT}/abandoned` },
      { title: "Orders", href: `${CHECKOUT_ROOT}/orders` },
      { title: "Transactions", href: `${CHECKOUT_ROOT}/transactions` },
      { title: "Refunds", href: `${CHECKOUT_ROOT}/refunds` },
      { title: "Customers", href: `${CHECKOUT_ROOT}/customers` },
    ],
  },
  {
    label: "Setup",
    items: [
      { title: "Customize", href: `${CHECKOUT_ROOT}/customize` },
      { title: "Gateways", href: `${CHECKOUT_ROOT}/gateways` },
      { title: "Routing", href: `${CHECKOUT_ROOT}/routing` },
      { title: "Offers", href: `${CHECKOUT_ROOT}/offers` },
    ],
  },
]

/**
 * A nav entry owns its subtree, so a detail page keeps its parent lit. Section
 * roots (Home, checkout Overview) are exact — they'd otherwise match everything
 * below them. `exclude` carves out a child that has its own entry, so the two
 * never light up together.
 */
function isActive(
  pathname: string,
  href: string,
  exact = false,
  exclude: string[] = []
) {
  if (exclude.some((path) => pathname === path || pathname.startsWith(path + "/"))) {
    return false
  }
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(href + "/")
}

function NavLink({
  href,
  icon: Icon,
  title,
  exact = false,
  exclude,
}: {
  href: string
  icon: React.ElementType
  title: string
  exact?: boolean
  exclude?: string[]
}) {
  const pathname = usePathname()
  const active = isActive(pathname, href, exact, exclude)

  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-emerald-500/12 font-semibold text-[var(--pg-brand-strong)] shadow-[inset_0_0_0_1px_rgba(16,185,129,0.18)]"
          : "text-[var(--pg-muted)] hover:bg-black/[0.04] hover:text-[var(--pg-ink)]"
      )}
    >
      <Icon className={cn("size-4 shrink-0 transition-colors", active ? "text-[var(--pg-brand)]" : "text-[var(--pg-muted)] group-hover:text-[var(--pg-ink)]")} />
      {title}
      {active && (
        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--pg-brand)]" />
      )}
    </Link>
  )
}

/**
 * WhatsApp, plus the one page underneath it a merchant goes looking for by
 * name. Templates are read-only here — they're authored in PingGo web — but
 * they're the thing every automation depends on, so leaving them unlisted just
 * means merchants can't find out where they come from.
 *
 * Always expanded: one child isn't worth a disclosure control.
 */
function WhatsappSection() {
  const pathname = usePathname()
  const children = [
    { title: "Account", href: WHATSAPP_ACCOUNT },
    { title: "Templates", href: WHATSAPP_TEMPLATES },
  ]

  return (
    <div className="flex flex-col">
      <NavLink
        href={WHATSAPP_ROOT}
        icon={MessageCircle}
        title="WhatsApp"
        exclude={children.map((c) => c.href)}
      />

      <div className="mt-1 mb-1 ml-5 flex flex-col border-l border-black/[0.07] pl-2">
        {children.map((child) => {
          const active = isActive(pathname, child.href)
          return (
            <Link
              key={child.href}
              href={child.href}
              className={cn(
                "flex items-center rounded-md px-2 py-1.5 text-[13px] transition-colors",
                active
                  ? "bg-emerald-500/12 font-semibold text-[var(--pg-brand-strong)]"
                  : "text-[var(--pg-muted)] hover:bg-black/[0.04] hover:text-[var(--pg-ink)]"
              )}
            >
              {child.title}
              {active && <span className="ml-auto size-1.5 rounded-full bg-[var(--pg-brand)]" />}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Checkout is the one section deep enough to need a menu of its own, so it
 * carries its pages here rather than in a tab strip above the content: the
 * merchant can see every destination without first landing on the section, and
 * the order never shifts underneath them.
 */
function CheckoutSection() {
  const pathname = usePathname()
  const inSection = isActive(pathname, CHECKOUT_ROOT)

  // Open follows where the merchant is, and a manual toggle overrides that only
  // until they cross the section boundary: collapsing while inside sticks as
  // they move between checkout pages, and arriving in the section from outside
  // always opens the menu.
  const [override, setOverride] = React.useState<{
    inSection: boolean
    open: boolean
  } | null>(null)

  const open = override?.inSection === inSection ? override.open : inSection

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "group flex items-center rounded-lg pr-1 transition-colors",
          inSection ? "bg-emerald-500/[0.07]" : "hover:bg-black/[0.04]"
        )}
      >
        <Link
          href={CHECKOUT_ROOT}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            inSection ? "font-semibold text-[var(--pg-brand-strong)]" : "text-[var(--pg-muted)] group-hover:text-[var(--pg-ink)]"
          )}
        >
          <ShoppingBag
            className={cn(
              "size-4 shrink-0 transition-colors",
              inSection ? "text-[var(--pg-brand)]" : "text-[var(--pg-muted)] group-hover:text-[var(--pg-ink)]"
            )}
          />
          Checkout
        </Link>

        <button
          type="button"
          onClick={() => setOverride({ inSection, open: !open })}
          aria-expanded={open}
          aria-controls="checkout-subnav"
          aria-label={open ? "Collapse checkout menu" : "Expand checkout menu"}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-[var(--pg-muted)] transition-colors hover:bg-black/5 hover:text-[var(--pg-ink)]"
        >
          <ChevronRight
            className={cn("size-3.5 transition-transform", open && "rotate-90")}
          />
        </button>
      </div>

      {open && (
        <div
          id="checkout-subnav"
          className="mt-1 mb-1 ml-5 flex flex-col gap-2.5 border-l border-black/[0.07] pl-2"
        >
          {checkoutGroups.map((group) => (
            <div key={group.label} className="flex flex-col">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--pg-muted)]/70">
                {group.label}
              </p>
              {group.items.map((item) => {
                const active = isActive(
                  pathname,
                  item.href,
                  item.href === CHECKOUT_ROOT
                )

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center rounded-md px-2 py-1.5 text-[13px] transition-colors",
                      active
                        ? "bg-emerald-500/12 font-semibold text-[var(--pg-brand-strong)]"
                        : "text-[var(--pg-muted)] hover:bg-black/[0.04] hover:text-[var(--pg-ink)]"
                    )}
                  >
                    {item.title}
                    {active && (
                      <span className="ml-auto size-1.5 rounded-full bg-[var(--pg-brand)]" />
                    )}
                  </Link>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** The business logo when there is one, initials otherwise. */
function UserAvatar({ user }: { user: SidebarUser }) {
  const [failed, setFailed] = React.useState(false)

  if (user.avatarUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.avatarUrl}
        alt=""
        onError={() => setFailed(true)}
        className="size-8 shrink-0 rounded-full bg-white object-cover"
      />
    )
  }

  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#22c55e] to-[#15803d] text-[12px] font-semibold text-white"
    >
      {user.initials}
    </span>
  )
}

export type SidebarUser = {
  name: string
  /** A second line: the email, else the company name. */
  detail?: string
  initials: string
  avatarUrl?: string
}

export function AppSidebar({ user }: { user: SidebarUser }) {
  return (
    <aside className="pg-glass m-3 mr-0 flex h-[calc(100%-1.5rem)] w-56 shrink-0 flex-col">
      {/* Logo */}
      <div className="flex h-15 shrink-0 items-center gap-3 border-b border-black/[0.07] px-4">
        <div className="flex size-9 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#22c55e] to-[#15803d] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_22px_-10px_rgba(21,128,61,0.8)]">
          <svg viewBox="0 0 24 24" className="size-4 fill-white">
            <path d="M15.337 6.293c-.15-.9-.674-1.68-1.424-2.18a2.99 2.99 0 0 0-3.826 0c-.75.5-1.274 1.28-1.424 2.18L7.5 6.75l-.75 10.5h10.5l-.75-10.5-1.163-.457ZM12 4.5a1.5 1.5 0 0 1 1.29.735c.207.343.296.747.247 1.147L12 5.925l-1.537.457a1.502 1.502 0 0 1 1.537-1.882Z" />
          </svg>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-[15px] font-bold tracking-tight text-[var(--pg-ink)]">Ping<span className="text-[var(--pg-brand)]">Go</span></span>
          <span className="text-[11px] font-medium text-[var(--pg-muted)]">Shopify App</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
        <div className="flex flex-col gap-0.5">
          {primaryNav.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              icon={item.icon}
              title={item.title}
              exact={item.exact}
            />
          ))}

          <WhatsappSection />

          {CHECKOUT_MODULE_ENABLED && (
            <>
              <CheckoutSection />

              <NavLink
                href={paymentsNav.href}
                icon={paymentsNav.icon}
                title={paymentsNav.title}
              />
            </>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--pg-muted)]/70">
            Account
          </p>
          {secondaryNav.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              icon={item.icon}
              title={item.title}
              exact
            />
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-black/[0.07] px-3 py-3">
        <Link
          href="/dashboard/settings"
          title="Account settings"
          className="mb-1 flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-black/[0.04]"
        >
          <UserAvatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[var(--pg-ink)]">{user.name}</p>
            {user.detail && (
              <p className="truncate text-[11px] text-[var(--pg-muted)]">{user.detail}</p>
            )}
          </div>
        </Link>

        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--pg-muted)] transition-colors hover:bg-red-500/[0.06] hover:text-red-600"
          >
            <LogOut className="size-4 shrink-0" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
