"use client"

import type { AnchorHTMLAttributes, MouseEvent } from "react"

import { PINGGO_DASHBOARD_URL, pinggoHandoffHref } from "@/lib/pinggo-handoff"

/**
 * A link that opens a PingGo web screen in a new tab with the merchant signed
 * in. Unstyled; use `PinggoButton` or `PinggoLink` for the usual looks.
 */
export function PinggoHandoffLink({
  path,
  ...props
}: { path: string } & Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "target" | "rel" | "onClick"
>) {
  async function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return

    // Opened before the request, because browsers block a window opened after
    // it. If this one was blocked, let the link work the ordinary way.
    const name = `pinggo-${Date.now()}`
    const tab = window.open("", name)
    if (!tab) return
    event.preventDefault()

    let token: string | null = null
    try {
      const res = await fetch("/api/pinggo/handoff", { method: "POST" })
      token = ((await res.json()) as { token: string | null }).token
    } catch {
      // Fall through: PingGo will ask for a login.
    }

    if (!token) {
      tab.opener = null
      tab.location.href = `${PINGGO_DASHBOARD_URL}${path}`
      return
    }

    const form = document.createElement("form")
    form.method = "POST"
    form.action = `${PINGGO_DASHBOARD_URL}/api/sso/handoff`
    form.target = name
    for (const [key, value] of Object.entries({ token, next: path })) {
      const input = document.createElement("input")
      input.type = "hidden"
      input.name = key
      input.value = value
      form.append(input)
    }
    document.body.append(form)
    form.submit()
    form.remove()
    tab.opener = null
  }

  return (
    <a
      {...props}
      href={pinggoHandoffHref(path)}
      target="_blank"
      rel="noreferrer noopener"
      onClick={open}
    />
  )
}
