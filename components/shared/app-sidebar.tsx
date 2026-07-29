"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import {
  FileText,
  LayoutGrid,
  MessageSquare,
  SquarePen,
  Zap,
  type LucideIcon,
} from "lucide-react"

import {
  SidebarLibraryPanel,
  type LibraryPanelItem,
  type LibraryPanelKind,
} from "@/components/shared/sidebar-library-panel"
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

type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  match: (pathname: string) => boolean
  panel?: LibraryPanelKind
}

const navItems: NavItem[] = [
  { label: "New chat", href: "/chat", icon: SquarePen, match: () => false },
  {
    label: "Chats",
    href: "/chat",
    icon: MessageSquare,
    match: (pathname) => pathname.startsWith("/chat"),
  },
  {
    label: "Lists",
    href: "/lists",
    icon: FileText,
    match: (pathname) => pathname.startsWith("/lists"),
    panel: "lists",
  },
  {
    label: "Knowledge",
    href: "/knowledge",
    icon: LayoutGrid,
    match: (pathname) => pathname.startsWith("/knowledge"),
    panel: "knowledge",
  },
  {
    label: "Automations",
    href: "/automations",
    icon: Zap,
    match: (pathname) => pathname.startsWith("/automations"),
  },
]

export function AppSidebar({
  user,
  lists = [],
  knowledge = [],
}: {
  user?: {
    full_name?: string | null
    email?: string | null
    avatar_url?: string | null
  } | null
  lists?: LibraryPanelItem[]
  knowledge?: LibraryPanelItem[]
}) {
  const pathname = usePathname()
  const [openPanel, setOpenPanel] = useState<LibraryPanelKind | null>(null)

  const initials =
    user?.full_name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "U"

  const panelItems = useMemo(() => {
    if (openPanel === "lists") return lists
    if (openPanel === "knowledge") return knowledge
    return []
  }, [openPanel, lists, knowledge])

  const activeId = useMemo(() => {
    if (!openPanel) return null
    const prefix = openPanel === "lists" ? "/lists/" : "/knowledge/"
    if (!pathname.startsWith(prefix)) return null
    return pathname.slice(prefix.length).split("/")[0] || null
  }, [openPanel, pathname])

  useEffect(() => {
    if (!openPanel) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPanel(null)
      }
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null
      const rail = document.querySelector("[data-sidebar-library-rail]")
      const panel = document.querySelector("[data-sidebar-library-panel]")
      if (
        target &&
        (rail?.contains(target) || panel?.contains(target))
      ) {
        return
      }
      setOpenPanel(null)
    }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pointerdown", onPointerDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pointerdown", onPointerDown)
    }
  }, [openPanel])

  function handlePanelToggle(panel: LibraryPanelKind) {
    setOpenPanel((current) => (current === panel ? null : panel))
  }

  return (
    <TooltipProvider>
      <div className="flex h-svh shrink-0" data-sidebar-library-rail>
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
                    const panel = item.panel
                    const isActive =
                      item.match(pathname) ||
                      (panel != null && openPanel === panel)

                    return (
                      <SidebarMenuItem
                        key={item.label}
                        className="flex w-full justify-center"
                      >
                        <Tooltip>
                          <TooltipTrigger asChild>
                            {panel ? (
                              <SidebarMenuButton
                                type="button"
                                isActive={isActive}
                                size="lg"
                                aria-label={item.label}
                                aria-expanded={openPanel === panel}
                                aria-controls={`sidebar-${panel}-panel`}
                                onClick={() => handlePanelToggle(panel)}
                                className={cn(
                                  "size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-active:bg-muted data-active:text-foreground",
                                  isActive && "bg-muted text-foreground"
                                )}
                              >
                                <Icon className="size-4" strokeWidth={1.75} />
                              </SidebarMenuButton>
                            ) : (
                              <SidebarMenuButton
                                asChild
                                isActive={isActive}
                                size="lg"
                                className={cn(
                                  "size-9 justify-center rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-active:bg-muted data-active:text-foreground",
                                  isActive && "bg-muted text-foreground"
                                )}
                              >
                                <Link
                                  href={item.href}
                                  aria-label={item.label}
                                  onClick={() => setOpenPanel(null)}
                                >
                                  <Icon className="size-4" strokeWidth={1.75} />
                                </Link>
                              </SidebarMenuButton>
                            )}
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            {item.label}
                          </TooltipContent>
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

        {openPanel ? (
          <div
            id={`sidebar-${openPanel}-panel`}
            data-sidebar-library-panel
          >
            <SidebarLibraryPanel
              kind={openPanel}
              items={panelItems}
              activeId={activeId}
              onClose={() => setOpenPanel(null)}
            />
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  )
}
