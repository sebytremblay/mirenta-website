"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ChevronDownIcon,
  DownloadIcon,
  Share2Icon,
  XIcon,
} from "lucide-react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

export type FileViewerCrumb = {
  label: string
  href?: string
}

const DEFAULT_ZOOM_OPTIONS = [50, 75, 100, 125, 150, 200] as const

export function FileViewerToolbar({
  crumbs,
  title,
  zoom = 100,
  zoomOptions = DEFAULT_ZOOM_OPTIONS,
  onZoomChange,
  onDownload,
  onShare,
  onClose,
  className,
}: {
  crumbs?: FileViewerCrumb[]
  title: string
  zoom?: number
  zoomOptions?: readonly number[]
  onZoomChange?: (zoom: number) => void
  onDownload?: () => void
  onShare?: () => void
  onClose?: () => void
  className?: string
}) {
  const [internalZoom, setInternalZoom] = useState(zoom)
  const currentZoom = onZoomChange ? zoom : internalZoom

  function handleZoomChange(value: string) {
    const next = Number(value)
    if (Number.isNaN(next)) return
    onZoomChange?.(next)
    if (!onZoomChange) setInternalZoom(next)
  }

  const trail = crumbs?.length
    ? crumbs
    : [{ label: "Library", href: "/library" } satisfies FileViewerCrumb]

  return (
    <header
      className={cn(
        "flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4",
        className
      )}
    >
      <Breadcrumb>
        <BreadcrumbList className="gap-1.5 sm:gap-1.5">
          {trail.flatMap((crumb, index) => [
            <BreadcrumbItem key={`${crumb.label}-${crumb.href ?? index}`}>
              {crumb.href ? (
                <BreadcrumbLink asChild>
                  <Link
                    href={crumb.href}
                    className="text-sm font-normal text-muted-foreground"
                  >
                    {crumb.label}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">
                  {crumb.label}
                </span>
              )}
            </BreadcrumbItem>,
            <BreadcrumbSeparator
              key={`sep-${crumb.label}-${index}`}
              className="text-muted-foreground [&>svg]:hidden"
            >
              /
            </BreadcrumbSeparator>,
          ])}
          <BreadcrumbItem>
            <BreadcrumbPage className="text-sm font-medium text-foreground">
              {title}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1 px-2 text-sm font-normal text-muted-foreground hover:text-foreground"
            >
              {currentZoom}%
              <ChevronDownIcon className="size-3.5 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-28">
            <DropdownMenuRadioGroup
              value={String(currentZoom)}
              onValueChange={handleZoomChange}
            >
              {zoomOptions.map((option) => (
                <DropdownMenuRadioItem key={option} value={String(option)}>
                  {option}%
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Separator orientation="vertical" className="mx-1 h-4" />

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-8 text-muted-foreground hover:text-foreground"
          onClick={onDownload}
          aria-label="Download"
        >
          <DownloadIcon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-8 text-muted-foreground hover:text-foreground"
          onClick={onShare}
          aria-label="Share"
        >
          <Share2Icon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-8 text-muted-foreground hover:text-foreground"
          onClick={onClose}
          aria-label="Close"
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </header>
  )
}
