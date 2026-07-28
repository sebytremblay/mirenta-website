"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  FileText,
  LayoutGrid,
  MessageSquare,
  SquarePen,
  Zap,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const navItems = [
  { label: "New chat", href: "/chat", icon: SquarePen, match: () => false },
  {
    label: "Chats",
    href: "/chat",
    icon: MessageSquare,
    match: (pathname: string) => pathname.startsWith("/chat"),
  },
  {
    label: "Lists",
    href: "/lists",
    icon: FileText,
    match: (pathname: string) => pathname.startsWith("/lists"),
  },
  {
    label: "Knowledge",
    href: "/knowledge",
    icon: LayoutGrid,
    match: (pathname: string) => pathname.startsWith("/knowledge"),
  },
  {
    label: "Automations",
    href: "/automations",
    icon: Zap,
    match: (pathname: string) => pathname.startsWith("/automations"),
  },
] as const

export function AppSidebar({
  user,
}: {
  user?: {
    full_name?: string | null
    email?: string | null
    avatar_url?: string | null
  } | null
}) {
  const pathname = usePathname()
  const initials =
    user?.full_name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "U"

  return (
    <TooltipProvider>
    <Sidebar
      collapsible="none"
      className="w-[60px] border-r border-border bg-background"
    >
      <SidebarHeader className="items-center px-0 py-4">
        <Link
          href="/chat"
          className="flex size-8 items-center justify-center overflow-hidden rounded-lg"
          aria-label="Mirenta home"
        >
          <Image
            src="/svgs/logo.svg"
            alt="Mirenta"
            width={32}
            height={32}
            className="rounded-lg"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="overflow-hidden px-0">
        <SidebarGroup className="px-0">
          <SidebarGroupContent>
            <SidebarMenu className="items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = item.match(pathname)

                return (
                  <SidebarMenuItem key={item.label} className="flex w-full justify-center">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          size="lg"
                          className={cn(
                            "size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-active:bg-muted data-active:text-foreground",
                            isActive && "bg-muted text-foreground"
                          )}
                        >
                          <Link href={item.href} aria-label={item.label}>
                            <Icon className="size-4" strokeWidth={1.75} />
                          </Link>
                        </SidebarMenuButton>
                      </TooltipTrigger>
                      <TooltipContent side="right">{item.label}</TooltipContent>
                    </Tooltip>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="items-center px-0 pb-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href="/settings" aria-label="Account">
              <Avatar size="sm" className="size-8">
                {user?.avatar_url ? (
                  <AvatarImage src={user.avatar_url} alt={user.full_name || "User"} />
                ) : null}
                <AvatarFallback className="bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-[10px] font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Account</TooltipContent>
        </Tooltip>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
    </TooltipProvider>
  )
}
