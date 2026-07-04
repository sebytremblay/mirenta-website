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
import { getContactDisplayName } from "@/lib/contacts/format"

export function ContactsTable({
  contacts,
}: {
  contacts: models.IContact[] | null
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>First Seen</TableHead>
          <TableHead>Last Seen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contacts?.map((contact) => {
          const name = getContactDisplayName(contact)

          return (
            <TableRow key={contact.id} className="cursor-pointer">
              <TableCell className="font-medium">
                <Link href={`/contacts/${contact.id}`} className="block">
                  {name}
                </Link>
              </TableCell>
              <TableCell>
                <Link href={`/contacts/${contact.id}`} className="block">
                  {contact.phone ?? "—"}
                </Link>
              </TableCell>
              <TableCell>
                <Link href={`/contacts/${contact.id}`} className="block">
                  {formatDate(contact.first_seen_at)}
                </Link>
              </TableCell>
              <TableCell>
                <Link href={`/contacts/${contact.id}`} className="block">
                  {formatDate(contact.last_seen_at)}
                </Link>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
