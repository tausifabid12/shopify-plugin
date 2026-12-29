import Link from "next/link"
import { AlertTriangle, ArrowLeft, Loader2, Save } from "lucide-react"

import { PG_PRIMARY, PG_SECONDARY, StatusPill } from "@/components/pg-kit"

export function AutomationSaveBar({
  saving,
  saveError,
  saved,
  disabled,
  onSave,
}: {
  saving: boolean
  saveError: string | null
  saved: boolean
  disabled: boolean
  onSave: () => void
}) {
  return (
    <div className="pg-glass sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <Link
        href="/dashboard/whatsapp"
        className={PG_SECONDARY}
      >
        <ArrowLeft className="size-4" />
        Cancel
      </Link>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {saveError && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <AlertTriangle className="size-4 shrink-0" />
            {saveError}
          </p>
        )}
        {saved && !saveError && <StatusPill tone="success">Saved</StatusPill>}
        <button
          type="button"
          onClick={onSave}
          disabled={saving || disabled}
          className={PG_PRIMARY}
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : "Save automation"}
        </button>
      </div>
    </div>
  )
}
