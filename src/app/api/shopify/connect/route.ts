import type { NextRequest } from "next/server"

import {
  establishEmbeddedSession,
  linkStore,
  verifiedShop,
} from "@/lib/embedded-session"
import { register, signIn, type Fields } from "@/lib/pinggo-account"

/**
 * POST /api/shopify/connect
 *
 * First run inside the Shopify admin: signs the merchant in to PingGo (or
 * creates their account) and links the store they are in, without leaving the
 * iframe. The shop comes from the verified ID token, never from the form.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    idToken?: unknown
    mode?: unknown
    fields?: Fields
  } | null

  const idToken = typeof body?.idToken === "string" ? body.idToken : ""
  const mode = body?.mode === "register" ? "register" : "login"
  if (!idToken || !body?.fields || typeof body.fields !== "object") {
    return Response.json({ error: "Incomplete request.", mode }, { status: 400 })
  }

  const verified = verifiedShop(idToken)
  if (!verified.ok) {
    return Response.json(
      { error: "Your Shopify session expired. Reload the page and try again.", mode },
      { status: verified.reason === "invalid_token" ? 401 : 503 }
    )
  }

  const account = await (mode === "register" ? register(body.fields) : signIn(body.fields))
  if (!account.ok) {
    return Response.json({ error: account.error, mode: account.mode }, { status: 400 })
  }

  // From here the account exists, so any retry has to be a sign-in.
  const linkError = await linkStore(verified.shop, idToken, account.token)
  if (linkError) {
    return Response.json({ error: linkError, mode: "login" }, { status: 502 })
  }

  const session = await establishEmbeddedSession(idToken)
  if (!session.ok) {
    return Response.json({ error: session.message, mode: "login" }, { status: 503 })
  }
  return Response.json({ ok: true })
}
