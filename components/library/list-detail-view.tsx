"use client"

import { useRouter } from "next/navigation"

import { FileViewer, type FileViewerCrumb } from "@/components/file-viewer"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { LibraryResourceSize } from "@/lib/library/resource"
import { cn } from "@/lib/utils"

function cellValue(value: unknown): string {
  if (value == null) return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "string" || typeof value === "number") return String(value)
  return JSON.stringify(value)
}

export function ListDetailView({
  list,
  items,
  size = "full",
  onClose,
  crumbs,
  className,
}: {
  list: models.IList
  items: models.IListItem[]
  size?: LibraryResourceSize
  onClose?: () => void
  crumbs?: FileViewerCrumb[]
  className?: string
}) {
  const router = useRouter()
  const schema = list.item_schema ?? []
  const trail =
    crumbs ??
    (size === "full"
      ? [{ label: "Library", href: "/library" }]
      : [{ label: "List" }])

  return (
    <FileViewer
      title={list.name}
      crumbs={trail}
      onClose={onClose ?? (() => router.push("/library"))}
      className={className}
    >
      <div className={cn(size === "half" ? "px-3 py-3" : "px-4 py-4")}>
        {list.description ? (
          <p
            className={cn(
              "text-sm text-muted-foreground",
              size === "half" ? "mb-3" : "mb-4"
            )}
          >
            {list.description}
          </p>
        ) : null}

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            This list has no items yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                {schema.map((field) => (
                  <TableHead key={field.key}>{field.label}</TableHead>
                ))}
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const data =
                  item.data && typeof item.data === "object" && !Array.isArray(item.data)
                    ? (item.data as Record<string, unknown>)
                    : {}

                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.title || "—"}
                    </TableCell>
                    {schema.map((field) => (
                      <TableCell key={field.key} className="text-muted-foreground">
                        {cellValue(data[field.key])}
                      </TableCell>
                    ))}
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {item.notes || "—"}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </FileViewer>
  )
}
