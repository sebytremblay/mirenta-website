"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Library,
  MessageSquare,
  SquarePen,
  type LucideIcon,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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

export type SidebarNavLink = {
  id: string
  title: string
  href: string
}

function NavFlyout({
  label,
  icon: Icon,
  items,
  emptyLabel,
  isActive,
}: {
  label: string
  icon: LucideIcon
  items: SidebarNavLink[]
  emptyLabel: string
  isActive: boolean
}) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              isActive={isActive}
              size="lg"
              className={cn(
                "size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-active:bg-muted data-active:text-foreground",
                isActive && "bg-muted text-foreground"
              )}
              aria-label={label}
            >
              <Icon className="size-4" strokeWidth={1.75} />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-56 max-h-80"
      >
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        {items.length === 0 ? (
          <DropdownMenuItem disabled>{emptyLabel}</DropdownMenuItem>
        ) : (
          items.map((item) => (
            <DropdownMenuItem key={item.id} asChild>
              <Link href={item.href} className="cursor-pointer truncate">
                {item.title}
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppSidebar({
  user,
  chats = [],
}: {
  user?: {
    full_name?: string | null
    email?: string | null
    avatar_url?: string | null
  } | null
  chats?: SidebarNavLink[]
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

  const chatsActive = pathname.startsWith("/chat")
  const libraryActive = pathname.startsWith("/library")

  return (
    <TooltipProvider>
      <Sidebar
        collapsible="none"
        className="h-svh w-[60px] border-r border-border bg-background"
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
                <SidebarMenuItem className="flex w-full justify-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <SidebarMenuButton
                        asChild
                        size="lg"
                        className="size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Link href="/chat" aria-label="New chat">
                          <SquarePen className="size-4" strokeWidth={1.75} />
                        </Link>
                      </SidebarMenuButton>
                    </TooltipTrigger>
                    <TooltipContent side="right">New chat</TooltipContent>
                  </Tooltip>
                </SidebarMenuItem>

                <SidebarMenuItem className="flex w-full justify-center">
                  <NavFlyout
                    label="Chats"
                    icon={MessageSquare}
                    items={chats}
                    emptyLabel="No chats yet"
                    isActive={chatsActive}
                  />
                </SidebarMenuItem>

                <SidebarMenuItem className="flex w-full justify-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <SidebarMenuButton
                        asChild
                        isActive={libraryActive}
                        size="lg"
                        className={cn(
                          "size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-active:bg-muted data-active:text-foreground",
                          libraryActive && "bg-muted text-foreground"
                        )}
                      >
                        <Link href="/library" aria-label="Library">
                          <Library className="size-4" strokeWidth={1.75} />
                        </Link>
                      </SidebarMenuButton>
                    </TooltipTrigger>
                    <TooltipContent side="right">Library</TooltipContent>
                  </Tooltip>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="mt-auto items-center px-0 pb-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <Link href="/settings" aria-label="Account">
                <Avatar size="sm" className="size-8">
                  {user?.avatar_url ? (
                    <AvatarImage
                      src={user.avatar_url}
                      alt={user.full_name || "User"}
                    />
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
