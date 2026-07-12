import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/utils"

export function KnowledgeTable({
  entries,
}: {
  entries: models.IKnowledge[] | null
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Content</TableHead>
          <TableHead>Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries?.map((entry) => (
          <TableRow key={entry.id} className="cursor-pointer">
            <TableCell className="font-medium">
              <Link href={`/knowledge/${entry.id}`} className="block">
                {entry.title}
              </Link>
            </TableCell>
            <TableCell className="max-w-md truncate text-muted-foreground">
              <Link href={`/knowledge/${entry.id}`} className="block">
                {entry.content}
              </Link>
            </TableCell>
            <TableCell>
              <Link href={`/knowledge/${entry.id}`} className="block">
                {formatDate(entry.updated_at)}
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
