import type { LucideIcon } from "lucide-react"

import type { ConditionDraft } from "@/lib/workflow/automation-draft"

export type FeatureItem = {
  id: string
  title: string
  description: string
  icon: LucideIcon
  enabled?: boolean
  tag?: string
  /** Shopify webhook topic that triggers this feature, e.g. "orders/create" */
  shopifyTopic?: string
  /** Conditions a new automation starts with; the merchant can change them. */
  defaultConditions?: Pick<ConditionDraft, "variable" | "operator" | "value">[]
  /** No longer offered. Still listed while a merchant has it switched on. */
  retired?: boolean
}

export type FeatureSection = {
  title: string
  description?: string
  items: FeatureItem[]
}
