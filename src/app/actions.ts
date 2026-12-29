"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { getPinggoCredentials } from "@/lib/pinggo"
import { register, signIn } from "@/lib/pinggo-account"

export type CredentialsState = {
  error?: string
  mode: "login" | "register"
}

/** Cookies for the standalone site. Inside the admin, see embedded-session.ts. */
const sessionCookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7, // As long as the PingGo token itself.
}

/** Sign-in and registration on the standalone site, outside the Shopify admin. */
export async function authenticate(
  mode: "login" | "register",
  fields: Record<string, string>
): Promise<CredentialsState> {
  const account = await (mode === "register" ? register(fields) : signIn(fields))
  if (!account.ok) return { error: account.error, mode: account.mode }

  const store = await cookies()
  store.set("pinggo_token", account.token, sessionCookieOptions)
  store.set("pinggo_user_id", account.userId, sessionCookieOptions)
  redirect("/dashboard")
}

/**
 * Ends the session. Inside the Shopify admin the store itself signs the
 * merchant in, so this leads to the form for linking a different account.
 */
export async function logout(): Promise<void> {
  const { shop } = await getPinggoCredentials()
  const store = await cookies()

  // Partitioned and ordinary cookies are separate jars; clear the one in use.
  const options = shop
    ? { sameSite: "none" as const, secure: true, partitioned: true }
    : { sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" }
  for (const name of ["pinggo_token", "pinggo_user_id", "shopify_shop"]) {
    store.set(name, "", { ...options, httpOnly: true, path: "/", maxAge: 0 })
  }

  redirect(
    shop ? `/?embedded=1&switch=1&shop=${encodeURIComponent(shop)}` : "/"
  )
}
