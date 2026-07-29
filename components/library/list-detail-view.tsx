"use client"

import { useRouter } from "next/navigation"

import { FileViewer } from "@/components/file-viewer"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

function cellValue(value: unknown): string {
  if (value == null) return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "string" || typeof value === "number") return String(value)
  return JSON.stringify(value)
}

export function ListDetailView({
  list,
  items,
}: {
  list: models.IList
  items: models.IListItem[]
}) {
  const router = useRouter()
  const schema = list.item_schema ?? []

  return (
    <FileViewer
      title={list.name}
      crumbs={[{ label: "Library", href: "/library" }]}
      onClose={() => router.push("/library")}
    >
      <div className="px-4 py-4">
        {list.description ? (
          <p className="mb-4 text-sm text-muted-foreground">{list.description}</p>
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
