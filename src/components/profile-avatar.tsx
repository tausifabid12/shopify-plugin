import { initialsOf } from "@/lib/pinggo-profile"
import { cn } from "@/lib/utils"

/** The business logo when there is one, initials otherwise. Server-rendered. */
export function ProfileAvatar({
  name,
  url,
  size = "md",
}: {
  name: string
  url?: string
  size?: "md" | "lg"
}) {
  const box = size === "lg" ? "size-14 text-lg" : "size-10 text-sm"
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        className={cn(box, "shrink-0 rounded-full border border-border bg-white object-cover")}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        box,
        "flex shrink-0 items-center justify-center rounded-full bg-[#008060] font-semibold text-white"
      )}
    >
      {initialsOf(name)}
    </span>
  )
}
