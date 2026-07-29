"use client"

import Link from "next/link"
import { X } from "lucide-react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

export type LibraryPanelKind = "lists" | "knowledge"

export type LibraryPanelItem = {
  id: string
  title: string
  href: string
  subtitle?: string | null
}

type SidebarLibraryPanelProps = {
  kind: LibraryPanelKind
  items: LibraryPanelItem[]
  activeId?: string | null
  onClose: () => void
}

const PANEL_COPY: Record<
  LibraryPanelKind,
  { title: string; empty: string; browseHref: string; browseLabel: string }
> = {
  lists: {
    title: "Lists",
    empty: "No lists yet",
    browseHref: "/lists",
    browseLabel: "View all lists",
  },
  knowledge: {
    title: "Knowledge",
    empty: "No content yet",
    browseHref: "/knowledge",
    browseLabel: "View all content",
  },
}

export function SidebarLibraryPanel({
  kind,
  items,
  activeId,
  onClose,
}: SidebarLibraryPanelProps) {
  const copy = PANEL_COPY[kind]

  return (
    <aside
      className="flex h-svh w-[240px] shrink-0 flex-col border-r border-border bg-background"
      aria-label={`${copy.title} panel`}
    >
      <div className="flex h-14 items-center justify-between gap-2 px-3">
        <h2 className="truncate text-sm font-medium text-foreground">
          {copy.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={`Close ${copy.title}`}
        >
          <X className="size-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="px-2 pb-2">
        <Link
          href={copy.browseHref}
          onClick={onClose}
          className="block rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {copy.browseLabel}
        </Link>
      </div>

      <ScrollArea className="min-h-0 flex-1 px-2 pb-3">
        {items.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">
            {copy.empty}
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const isActive = activeId === item.id
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "block rounded-md px-2 py-2 transition-colors hover:bg-muted",
                      isActive && "bg-muted"
                    )}
                  >
                    <span className="line-clamp-1 text-sm text-foreground">
                      {item.title}
                    </span>
                    {item.subtitle ? (
                      <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {item.subtitle}
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </ScrollArea>
    </aside>
  )
}
