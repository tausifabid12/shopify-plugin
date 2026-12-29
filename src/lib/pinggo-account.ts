import "server-only"

import { pinggoLoginRequest, pinggoRegisterRequest } from "@/lib/pinggo-auth"

/**
 * Signing in to, or creating, a PingGo account from submitted form fields.
 * Shared by the standalone sign-in page and the form inside the Shopify admin.
 */

export type AccountResult =
  | { ok: true; token: string; userId: string }
  | { ok: false; error: string; mode: "login" | "register" }

export type Fields = Record<string, unknown>

const text = (fields: Fields, key: string) => {
  const value = fields[key]
  return typeof value === "string" ? value.trim() : ""
}
/** Passwords are used exactly as typed: a leading space can be part of one. */
const secret = (fields: Fields, key: string) =>
  typeof fields[key] === "string" ? (fields[key] as string) : ""

const UNREACHABLE = "We couldn't reach PingGo. Please try again in a moment."

export async function signIn(fields: Fields): Promise<AccountResult> {
  const fail = (error: string) => ({ ok: false, error, mode: "login" }) as const
  const uid = text(fields, "uid")
  const password = secret(fields, "password")
  if (!uid || !password) {
    return fail("Enter your PingGo email, username or mobile and password.")
  }

  try {
    const { ok, json } = await pinggoLoginRequest({ uid, password })
    const token = json.data?.token
    const userId = json.data?.user?._id
    if (!ok || !token || !userId) {
      return fail(json.message || "Invalid PingGo credentials.")
    }
    return { ok: true, token, userId }
  } catch {
    return fail(UNREACHABLE)
  }
}

export async function register(fields: Fields): Promise<AccountResult> {
  const fail = (error: string, mode: "login" | "register" = "register") =>
    ({ ok: false, error, mode }) as const

  const email = text(fields, "email")
  const username = text(fields, "username")
  const firstName = text(fields, "firstName")
  const lastName = text(fields, "lastName")
  const number = text(fields, "mobile")
  const isd = `+${text(fields, "isd").replace(/\D/g, "") || "91"}`
  const password = secret(fields, "password")

  if (!email || !username || !firstName || !lastName || !number || !password) {
    return fail("Fill in every field to create your PingGo account.")
  }

  try {
    const { ok, json } = await pinggoRegisterRequest({
      email,
      username,
      firstName,
      lastName,
      mobile: { isd, number },
      password,
    })
    if (!ok || !json.success) {
      return fail(
        json.message ||
          (typeof json.error === "string" ? json.error : "") ||
          "Registration failed."
      )
    }
  } catch {
    return fail(UNREACHABLE)
  }

  // `/vendors` signs its token with the vendor document's id, but the rest of
  // the PingGo API expects the user id that `/auth/login` returns.
  const login = await signIn({ uid: email, password })
  return login.ok ? login : fail("Your account was created. Sign in to continue.", "login")
}
