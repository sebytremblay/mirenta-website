"use client"

import { BookOpen, List } from "lucide-react"

import type { CreatedLibraryResource } from "@/lib/chat/created-resources"
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment"

export function CreatedResourceAttachments({
  resources,
  onOpen,
  activeId,
}: {
  resources: CreatedLibraryResource[]
  onOpen?: (resource: CreatedLibraryResource) => void
  activeId?: string | null
}) {
  if (resources.length === 0) return null

  return (
    <AttachmentGroup className="w-full max-w-full">
      {resources.map((resource) => {
        const Icon = resource.type === "list" ? List : BookOpen
        const typeLabel = resource.type === "list" ? "List" : "Doc"
        const isActive = activeId === resource.id

        return (
          <Attachment
            key={`${resource.type}-${resource.id}-${resource.toolCallId}`}
            size="sm"
            state="done"
            className={
              isActive
                ? "max-w-64 border-foreground/20 bg-muted/50"
                : "max-w-64"
            }
          >
            <AttachmentMedia>
              <Icon className="size-4" strokeWidth={1.75} />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{resource.title}</AttachmentTitle>
              <AttachmentDescription>
                {resource.description?.trim()
                  ? `${typeLabel} · ${resource.description}`
                  : `Created ${typeLabel.toLowerCase()}`}
              </AttachmentDescription>
            </AttachmentContent>
            <AttachmentTrigger
              type="button"
              aria-label={`Open ${resource.title}`}
              aria-pressed={isActive}
              onClick={() => onOpen?.(resource)}
            />
          </Attachment>
        )
      })}
    </AttachmentGroup>
  )
}
