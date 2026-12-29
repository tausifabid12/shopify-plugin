import {
  BellRing,
  Car,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  FileText,
  Hourglass,
  PackageCheck,
  ReceiptText,
  RefreshCcw,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  WalletCards,
  XCircle,
} from "lucide-react"

import type { FeatureSection } from "@/lib/feature-types"

/**
 * Every automation runs from a Shopify event the PingGo server receives, so
 * each one needs a `shopifyTopic`. Don't list one without: its switch would do
 * nothing.
 *
 * `id` is stored on the server as the automation's key. Renaming one
 * disconnects merchants from the automation they already set up.
 */
export const whatsappFeatureSections: FeatureSection[] = [
  {
    title: "Orders",
    description: "Confirm what happened to an order, as it happens.",
    items: [
      {
        id: "order-confirmation",
        title: "Order confirmation",
        description: "Sent when an order is placed.",
        icon: CheckCircle2,
        shopifyTopic: "orders/create",
      },
      {
        id: "cod-confirmation",
        title: "Cash on delivery confirmation",
        description: "Sent when a cash on delivery order is placed.",
        icon: CircleDollarSign,
        shopifyTopic: "orders/create",
        defaultConditions: [
          { variable: "shopify.order.isCashOnDelivery", operator: "is_true", value: "" },
        ],
      },
      {
        id: "payment-confirmation",
        title: "Payment confirmation",
        description: "Sent when an order is paid.",
        icon: WalletCards,
        shopifyTopic: "orders/paid",
      },
      {
        id: "order-cancelled",
        title: "Order cancelled",
        description: "Sent when an order is cancelled.",
        icon: XCircle,
        shopifyTopic: "orders/cancelled",
      },
      {
        id: "order-refunded",
        title: "Order refunded",
        description: "Sent when a refund is issued.",
        icon: ReceiptText,
        shopifyTopic: "refunds/create",
      },
    ],
  },
  {
    title: "Shipping & delivery",
    description:
      "Delivery updates depend on your carrier reporting them to Shopify.",
    items: [
      {
        id: "order-shipped",
        title: "Order shipped",
        description: "Sent when an order ships, with its tracking details.",
        icon: Truck,
        shopifyTopic: "fulfillments/create",
      },
      {
        id: "out-for-delivery",
        title: "Out for delivery",
        description: "Sent when the carrier has the parcel out for delivery.",
        icon: Car,
        shopifyTopic: "fulfillments/update",
        defaultConditions: [
          { variable: "shopify.fulfillment.shipmentStatus", operator: "equals", value: "out_for_delivery" },
        ],
      },
      {
        id: "delivered-confirmation",
        title: "Delivered",
        description: "Sent when the carrier reports the parcel delivered.",
        icon: PackageCheck,
        shopifyTopic: "fulfillments/update",
        defaultConditions: [
          { variable: "shopify.fulfillment.shipmentStatus", operator: "equals", value: "delivered" },
        ],
      },
      {
        id: "delivery-feedback",
        title: "Delivery feedback",
        description: "Ask how it went after delivery. Add a delay to give customers time.",
        icon: Star,
        shopifyTopic: "fulfillments/update",
        defaultConditions: [
          { variable: "shopify.fulfillment.shipmentStatus", operator: "equals", value: "delivered" },
        ],
      },
    ],
  },
  {
    title: "Abandoned checkout",
    description: "Bring back customers who left before paying.",
    items: [
      {
        id: "cart-reminder",
        title: "Abandoned checkout reminder",
        description: "Sent when a customer leaves a checkout unfinished. Add follow-ups, a link back or a coupon code.",
        icon: ShoppingCart,
        shopifyTopic: "checkouts/create",
      },
    ],
  },
  {
    title: "No longer available",
    description:
      "These still run because you turned them on, but they can't be turned on again.",
    items: [
      {
        id: "order-processing",
        title: "Order processing updates",
        description: "Sent on every change to an order, not only processing.",
        icon: ClipboardList,
        shopifyTopic: "orders/updated",
        retired: true,
      },
      {
        id: "return-updates",
        title: "Return request updates",
        description: "Sent on every change to an order, not only returns.",
        icon: RotateCcw,
        shopifyTopic: "orders/updated",
        retired: true,
      },
      {
        id: "exchange-updates",
        title: "Exchange status updates",
        description: "Sent on every change to an order, not only exchanges.",
        icon: RefreshCcw,
        shopifyTopic: "orders/updated",
        retired: true,
      },
      {
        id: "invoice-sharing",
        title: "Invoice/PDF sharing",
        description: "Sent when an order is placed. Same as Order confirmation.",
        icon: FileText,
        shopifyTopic: "orders/create",
        retired: true,
      },
      {
        id: "follow-up-reminders",
        title: "Multiple follow-up reminders",
        description: "Replaced by Abandoned checkout reminder.",
        icon: Hourglass,
        shopifyTopic: "checkouts/create",
        retired: true,
      },
      {
        id: "one-click-checkout",
        title: "Recover cart with a checkout link",
        description: "Replaced by Abandoned checkout reminder.",
        icon: ShoppingCart,
        shopifyTopic: "checkouts/create",
        retired: true,
      },
      {
        id: "discount-coupon",
        title: "Offer a discount coupon",
        description: "Replaced by Abandoned checkout reminder.",
        icon: WalletCards,
        shopifyTopic: "checkouts/create",
        retired: true,
      },
      {
        id: "ai-recovery",
        title: "Recovery messages",
        description: "Replaced by Abandoned checkout reminder.",
        icon: Sparkles,
        shopifyTopic: "checkouts/create",
        retired: true,
      },
      {
        id: "abandoned-checkout",
        title: "Recover abandoned checkout",
        description: "Replaced by Abandoned checkout reminder.",
        icon: BellRing,
        shopifyTopic: "checkouts/update",
        retired: true,
      },
      {
        id: "browse-recovery",
        title: "Recover abandoned browse sessions",
        description: "Replaced by Abandoned checkout reminder.",
        icon: Sparkles,
        shopifyTopic: "checkouts/create",
        retired: true,
      },
    ],
  },
]

export const whatsappFeatures = whatsappFeatureSections.flatMap((s) => s.items)
