"use client"

import { Fragment, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"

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

function itemData(item: models.IListItem): Record<string, unknown> {
  if (item.data && typeof item.data === "object" && !Array.isArray(item.data)) {
    return item.data as Record<string, unknown>
  }
  return {}
}

function TruncatedCell({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  const empty = value === "—"
  return (
    <span
      title={empty ? undefined : value}
      className={cn(
        "line-clamp-2 whitespace-normal break-words",
        className
      )}
    >
      {value}
    </span>
  )
}

const stickyExpand =
  "sticky left-0 z-20 w-9 min-w-9 bg-background p-0"
const stickyExpandHead =
  "sticky left-0 z-30 w-9 min-w-9 bg-background p-0"
const stickyTitle =
  "sticky left-9 z-20 max-w-[10rem] bg-background shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]"
const stickyTitleHead =
  "sticky left-9 z-30 max-w-[10rem] bg-background shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]"
const dataCell =
  "max-w-[12rem] whitespace-normal text-muted-foreground"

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
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const colCount = 2 + schema.length + 1
  const trail =
    crumbs ??
    (size === "full"
      ? [{ label: "Library", href: "/library" }]
      : [{ label: "List" }])

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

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
                <TableHead className={stickyExpandHead} aria-label="Expand row" />
                <TableHead className={cn(stickyTitleHead, "font-medium")}>
                  Title
                </TableHead>
                {schema.map((field) => (
                  <TableHead
                    key={field.key}
                    className="max-w-[12rem] whitespace-normal"
                  >
                    {field.label}
                  </TableHead>
                ))}
                <TableHead className="max-w-[12rem] whitespace-normal">
                  Notes
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const data = itemData(item)
                const isOpen = expanded.has(item.id)
                const title = item.title || "—"

                return (
                  <Fragment key={item.id}>
                    <TableRow
                      data-state={isOpen ? "selected" : undefined}
                      className="align-top"
                    >
                      <TableCell className={stickyExpand}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-label={
                            isOpen ? "Collapse row details" : "Expand row details"
                          }
                          onClick={() => toggleExpanded(item.id)}
                          className="flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          <ChevronRight
                            className={cn(
                              "size-4 transition-transform",
                              isOpen && "rotate-90"
                            )}
                            strokeWidth={1.75}
                          />
                        </button>
                      </TableCell>
                      <TableCell className={cn(stickyTitle, "font-medium")}>
                        <TruncatedCell value={title} />
                      </TableCell>
                      {schema.map((field) => {
                        const text = cellValue(data[field.key])
                        return (
                          <TableCell key={field.key} className={dataCell}>
                            <TruncatedCell value={text} />
                          </TableCell>
                        )
                      })}
                      <TableCell className={dataCell}>
                        <TruncatedCell value={item.notes || "—"} />
                      </TableCell>
                    </TableRow>
                    {isOpen ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell
                          colSpan={colCount}
                          className="whitespace-normal bg-muted/40 p-0"
                        >
                          <dl
                            className={cn(
                              "grid gap-x-6 gap-y-3",
                              size === "half"
                                ? "grid-cols-1 px-3 py-3"
                                : "grid-cols-1 px-4 py-4 sm:grid-cols-2"
                            )}
                          >
                            <div className="min-w-0">
                              <dt className="text-xs font-medium text-muted-foreground">
                                Title
                              </dt>
                              <dd className="mt-0.5 text-sm break-words">
                                {title}
                              </dd>
                            </div>
                            {schema.map((field) => (
                              <div key={field.key} className="min-w-0">
                                <dt className="text-xs font-medium text-muted-foreground">
                                  {field.label}
                                </dt>
                                <dd className="mt-0.5 text-sm break-words whitespace-pre-wrap">
                                  {cellValue(data[field.key])}
                                </dd>
                              </div>
                            ))}
                            <div
                              className={cn(
                                "min-w-0",
                                size !== "half" && "sm:col-span-2"
                              )}
                            >
                              <dt className="text-xs font-medium text-muted-foreground">
                                Notes
                              </dt>
                              <dd className="mt-0.5 text-sm break-words whitespace-pre-wrap">
                                {item.notes || "—"}
                              </dd>
                            </div>
                          </dl>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </FileViewer>
  )
}
