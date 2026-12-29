"use client"

import { useState, useTransition } from "react"
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  UserRound,
} from "lucide-react"

import { authenticate, type CredentialsState } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/** Returns the outcome when it fails; on success it navigates away instead. */
export type AuthSubmit = (
  mode: "login" | "register",
  fields: Record<string, string>
) => Promise<CredentialsState | undefined>

function Field({
  label,
  icon: Icon,
  type = "text",
  name,
  placeholder,
  autoComplete,
  required = true,
  ...rest
}: {
  label: string
  icon: React.ElementType
  type?: string
  name: string
  placeholder: string
  autoComplete?: string
  required?: boolean
  defaultValue?: string
  pattern?: string
  title?: string
  minLength?: number
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          {...rest}
          className="h-10 bg-white pl-9 pr-10 text-sm shadow-none"
        />
      </div>
    </div>
  )
}

function PasswordField({
  label,
  name,
  placeholder,
  autoComplete,
  minLength,
}: {
  label: string
  name: string
  placeholder: string
  autoComplete?: string
  minLength?: number
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          className="h-10 bg-white pl-9 pr-10 text-sm shadow-none"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  )
}

function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
      <svg viewBox="0 0 20 20" className="mt-px size-4 shrink-0 fill-destructive">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
          clipRule="evenodd"
        />
      </svg>
      <p className="text-sm text-destructive">{error}</p>
    </div>
  )
}

export function PinggoAuthForm({
  submit = authenticate,
}: {
  /** How to submit. The Shopify admin supplies its own; see embedded-bootstrap. */
  submit?: AuthSubmit
}) {
  const [mode, setMode] = useState<"login" | "register">("login")
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  // Not `<form action>`: React clears the fields after an action, and a
  // rejected username shouldn't cost the merchant everything they typed.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v)])
    )
    startTransition(async () => {
      const result = await submit(mode, fields)
      if (!result) return
      setError(result.error)
      setMode(result.mode)
    })
  }

  const registering = mode === "register"

  return (
    <div className="rounded-xl border border-border bg-white p-6 text-left shadow-sm">
      <form key={mode} onSubmit={handleSubmit} className="flex flex-col gap-5">
        {registering ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="First name"
                icon={UserRound}
                name="firstName"
                placeholder="Jane"
                autoComplete="given-name"
              />
              <Field
                label="Last name"
                icon={UserRound}
                name="lastName"
                placeholder="Doe"
                autoComplete="family-name"
              />
            </div>
            <Field
              label="Email"
              icon={Mail}
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
            />
            <Field
              label="Username"
              icon={AtSign}
              name="username"
              placeholder="janedoe"
              autoComplete="username"
              pattern="[A-Za-z0-9_]{3,30}"
              title="3 to 30 letters, numbers or underscores"
            />
            <div className="grid grid-cols-[8rem_1fr] gap-3">
              <Field
                label="Country code"
                icon={Globe}
                type="tel"
                name="isd"
                placeholder="+91"
                defaultValue="+91"
                autoComplete="tel-country-code"
                pattern="\+?[0-9]{1,4}"
                title="Country code, for example +91 or +1"
              />
              <Field
                label="Mobile number"
                icon={Phone}
                type="tel"
                name="mobile"
                placeholder="9876543210"
                autoComplete="tel-national"
                pattern="[0-9]{6,15}"
                title="6 to 15 digits, without the country code"
              />
            </div>
          </>
        ) : (
          <Field
            label="Email, username or mobile"
            icon={UserRound}
            name="uid"
            placeholder="you@example.com"
            autoComplete="username"
          />
        )}
        <PasswordField
          label="Password"
          name="password"
          placeholder={registering ? "At least 6 characters" : "Your PingGo password"}
          autoComplete={registering ? "new-password" : "current-password"}
          minLength={registering ? 6 : undefined}
        />
        <ErrorBanner error={error} />
        <Button
          type="submit"
          disabled={pending}
          className="h-10 w-full bg-[#008060] text-white hover:bg-[#006e52] active:bg-[#005e47] shadow-none"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {registering ? "Creating account…" : "Signing in…"}
            </>
          ) : (
            <>
              {registering ? "Create account" : "Sign in"}
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-5 border-t border-border pt-4 text-center">
        <button
          type="button"
          onClick={() => {
            setError(undefined)
            setMode(registering ? "login" : "register")
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#008060] transition-colors hover:text-[#006e52]"
        >
          <KeyRound className="size-3.5" />
          {registering
            ? "Already have an account? Sign in"
            : "New to PingGo? Create an account"}
        </button>
      </div>
    </div>
  )
}
