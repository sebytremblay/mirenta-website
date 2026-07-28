import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

export const HELPER_AVATAR_SRC = "/svgs/helper-logo.svg"

export function HelperAvatar({
  className,
  size = "default",
}: {
  className?: string
  size?: "default" | "sm" | "lg"
}) {
  return (
    <Avatar
      className={cn(
        "rounded-xl bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5 after:rounded-xl after:border-0",
        className
      )}
      size={size}
    >
      <AvatarImage
        src={HELPER_AVATAR_SRC}
        alt="Helper"
        className="rounded-xl"
      />
      <AvatarFallback className="rounded-xl bg-white text-foreground">
        H
      </AvatarFallback>
    </Avatar>
  )
}
