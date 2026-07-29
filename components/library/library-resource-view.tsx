"use client"

import { KnowledgeArticleView } from "@/components/library/knowledge-article-view"
import { ListDetailView } from "@/components/library/list-detail-view"
import type {
  LibraryResourcePayload,
  LibraryResourceSize,
} from "@/lib/library/resource"
import { cn } from "@/lib/utils"

export function LibraryResourceView({
  resource,
  size = "full",
  onClose,
  className,
}: {
  resource: LibraryResourcePayload
  size?: LibraryResourceSize
  onClose?: () => void
  className?: string
}) {
  if (resource.kind === "list") {
    return (
      <ListDetailView
        list={resource.list}
        items={resource.items}
        size={size}
        onClose={onClose}
        className={cn(className)}
      />
    )
  }

  return (
    <KnowledgeArticleView
      article={resource.article}
      size={size}
      onClose={onClose}
      className={cn(className)}
    />
  )
}
