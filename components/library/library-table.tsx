import Link from "next/link"
import { BookOpen, List } from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/utils"

export type LibraryRow = {
  id: string
  title: string
  type: "knowledge" | "list"
  summary: string | null
  updated_at: string
}

export function LibraryTable({
  items,
  emptyLabel = "No library items yet. Lists and knowledge will appear here.",
}: {
  items: LibraryRow[]
  emptyLabel?: string
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10" />
          <TableHead>Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Summary</TableHead>
          <TableHead>Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const Icon = item.type === "list" ? List : BookOpen
          const typeLabel = item.type === "list" ? "List" : "Doc"

          return (
            <TableRow key={`${item.type}-${item.id}`} className="cursor-pointer">
              <TableCell className="w-10 text-muted-foreground">
                <Link href={`/library/${item.id}`} className="flex justify-center">
                  <Icon className="size-4" strokeWidth={1.75} />
                </Link>
              </TableCell>
              <TableCell className="font-medium">
                <Link href={`/library/${item.id}`} className="block">
                  {item.title}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                <Link href={`/library/${item.id}`} className="block">
                  {typeLabel}
                </Link>
              </TableCell>
              <TableCell className="max-w-md truncate text-muted-foreground">
                <Link href={`/library/${item.id}`} className="block">
                  {item.summary || "—"}
                </Link>
              </TableCell>
              <TableCell>
                <Link href={`/library/${item.id}`} className="block">
                  {formatDate(item.updated_at)}
                </Link>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
