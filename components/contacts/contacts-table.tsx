import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getContactDisplayName } from "@/lib/contacts/format"
import { formatContactStatus } from "@/lib/contacts/status"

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
          <TableHead>Status</TableHead>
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
                  {formatContactStatus(contact.status)}
                </Link>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
