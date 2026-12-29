import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/app-sidebar"
import { getPinggoCredentials } from "@/lib/pinggo"
import { getPinggoProfile, initialsOf } from "@/lib/pinggo-profile"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { apiKey, userId } = await getPinggoCredentials()

  if (!apiKey || !userId) {
    redirect("/")
  }

  const profile = await getPinggoProfile()

  return (
    <div className="flex h-svh overflow-hidden bg-[var(--pg-bg)]">
      {/* Fixed sidebar */}
      <AppSidebar
        user={{
          name: profile?.displayName ?? "PingGo account",
          // Email first, as the most recognisable "which account is this";
          // the company name when there's no email on file.
          detail: profile?.email ?? profile?.companyName ?? profile?.phone,
          initials: initialsOf(profile?.displayName ?? "P"),
          avatarUrl: profile?.logoUrl,
        }}
      />

      {/* Scrollable main content.
          Ordinary pages are read, so they get Shopify's comfortable measure and
          sit centred. An editor is *worked in* and wants the whole window — it
          opts out by marking its root `data-editor`, and the shell drops the
          gutter and the clamp for it rather than every page paying for the one
          exception. */}
      <main className="pg-page flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-4 lg:px-6 lg:py-5 has-data-editor:h-full has-data-editor:max-w-none has-data-editor:p-0">
          {children}
        </div>
      </main>
    </div>
  )
}
