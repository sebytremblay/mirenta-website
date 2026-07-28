"use client"

import { useState, type ReactNode } from "react"

import {
  FileViewerToolbar,
  type FileViewerCrumb,
} from "@/components/file-viewer/file-viewer-toolbar"
import { cn } from "@/lib/utils"

export function FileViewer({
  title,
  crumbs,
  zoom: zoomProp = 100,
  onZoomChange,
  onDownload,
  onShare,
  onClose,
  children,
  className,
  contentClassName,
}: {
  title: string
  crumbs?: FileViewerCrumb[]
  zoom?: number
  onZoomChange?: (zoom: number) => void
  onDownload?: () => void
  onShare?: () => void
  onClose?: () => void
  children?: ReactNode
  className?: string
  contentClassName?: string
}) {
  const [zoom, setZoom] = useState(zoomProp)
  const currentZoom = onZoomChange ? zoomProp : zoom

  function handleZoomChange(next: number) {
    onZoomChange?.(next)
    if (!onZoomChange) setZoom(next)
  }

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden bg-background",
        className
      )}
    >
      <FileViewerToolbar
        title={title}
        crumbs={crumbs}
        zoom={currentZoom}
        onZoomChange={handleZoomChange}
        onDownload={onDownload}
        onShare={onShare}
        onClose={onClose}
      />
      <div className={cn("min-h-0 flex-1 overflow-auto", contentClassName)}>
        <div
          className="origin-top transition-transform duration-150"
          style={{ zoom: currentZoom / 100 }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export type { FileViewerCrumb }
export { FileViewerToolbar }
