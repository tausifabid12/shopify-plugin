import Link from "next/link"
import { ChevronLeft } from "lucide-react"

export function BackToWhatsappLink() {
  return (
    <Link
      href="/dashboard/whatsapp"
      className="pg-btn-secondary mb-3 inline-flex h-8 items-center gap-1 rounded-full pr-3.5 pl-2 text-[12.5px] font-semibold text-[var(--pg-muted)] hover:text-[var(--pg-ink)]"
    >
      <ChevronLeft className="size-4" />
      Back to WhatsApp
    </Link>
  )
}
