"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { PinggoAuthForm, type AuthSubmit } from "@/components/pinggo-auth-form"

/**
 * First screen inside the Shopify admin iframe.
 *
 * Trades Shopify's ID token for a PingGo session at `/api/shopify/session` and
 * moves on to the dashboard. When the store isn't linked to a PingGo account
 * yet, the sign-in form appears right here and links it.
 *
 * The `id_token` in the URL is tried first because it is there on first paint,
 * but it goes stale within a minute, so App Bridge is asked for a fresh one
 * when it is refused.
 */

declare global {
  interface Window {
    shopify?: { idToken?: () => Promise<string> }
  }
}

type Phase = "connecting" | "sign_in" | "error"

const NO_APP_BRIDGE =
  "Couldn't reach Shopify. Reload the page, or open PingGo again from your Shopify admin."

/** Waits for App Bridge, which loads from Shopify's CDN. */
async function appBridgeToken(timeoutMs = 8000): Promise<string | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (typeof window.shopify?.idToken === "function") {
      try {
        return await window.shopify.idToken()
      } catch {
        return null
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return null
}

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as {
    message?: string
    error?: string
    mode?: "login" | "register"
  }
  return { status: res.status, json }
}

export function EmbeddedBootstrap({
  urlIdToken,
  shop,
  next,
  switchAccount = false,
}: {
  urlIdToken?: string
  shop?: string
  /** Where to go once connected. Already validated as a path in this app. */
  next: string
  /** Go straight to the sign-in form, to link a different PingGo account. */
  switchAccount?: boolean
}) {
  const router = useRouter()
  const [phase, setPhase] = React.useState<Phase>(
    switchAccount ? "sign_in" : "connecting"
  )
  const [message, setMessage] = React.useState<string>()

  // Guards against React's development double-invoke firing the exchange twice.
  const started = React.useRef(false)

  React.useEffect(() => {
    if (started.current || switchAccount) return
    started.current = true

    async function connect() {
      let result = urlIdToken
        ? await post("/api/shopify/session", { idToken: urlIdToken })
        : null

      if (!result || result.status === 401) {
        const fresh = await appBridgeToken()
        if (!fresh) {
          setMessage(NO_APP_BRIDGE)
          setPhase("error")
          return
        }
        result = await post("/api/shopify/session", { idToken: fresh })
      }

      if (result.status === 200) {
        router.replace(next)
      } else if (result.status === 409) {
        setPhase("sign_in")
      } else {
        setMessage(result.json.message || "Could not start your PingGo session.")
        setPhase("error")
      }
    }

    connect().catch(() => {
      setMessage("Something went wrong connecting to PingGo.")
      setPhase("error")
    })
  }, [urlIdToken, next, switchAccount, router])

  const submit: AuthSubmit = async (mode, fields) => {
    const idToken = await appBridgeToken()
    if (!idToken) return { mode, error: NO_APP_BRIDGE }
    try {
      const { status, json } = await post("/api/shopify/connect", { idToken, mode, fields })
      if (status !== 200) {
        return {
          mode: json.mode ?? mode,
          error: json.error || "Could not connect your store. Please try again.",
        }
      }
    } catch {
      return { mode, error: "Something went wrong connecting to PingGo." }
    }
    router.replace(next)
  }

  if (phase === "sign_in") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f6f6f7] px-4 py-10">
        <div className="w-full max-w-110">
          <h1 className="text-xl font-semibold text-foreground">
            {switchAccount ? "Link a different PingGo account" : "Connect your PingGo account"}
          </h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            Sign in or create an account to link it to{" "}
            <span className="font-medium text-foreground">{shop ?? "this store"}</span>.
            PingGo sends your store&apos;s WhatsApp messages.
          </p>
          <PinggoAuthForm submit={submit} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#f6f6f7] px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-white px-6 py-8 text-center shadow-sm">
        {phase === "connecting" ? (
          <>
            <Spinner />
            <p className="mt-4 text-sm font-medium text-foreground">
              Connecting to PingGo…
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              This only takes a moment.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-[17px] font-semibold text-foreground">
              Couldn&apos;t connect
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              {message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-9 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
            >
              Try again
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="mx-auto size-7 animate-spin text-[#008060]"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="#d0d3d6" strokeWidth="3" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
