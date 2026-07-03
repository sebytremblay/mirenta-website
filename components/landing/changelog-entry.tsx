"use client"

import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { ChangelogEntry } from "@/lib/changelog"

export function ChangelogEntryView({ entry }: { entry: ChangelogEntry }) {
  return (
    <div className="py-14">
      <p className="mb-4 text-xs tracking-wide text-muted-foreground">
        {entry.version} &middot; {entry.date}
      </p>

      <Link href={`/changelog/${entry.version}`}>
        <h2 className="mb-5 text-2xl font-semibold text-foreground transition-opacity hover:opacity-50">
          {entry.title}
        </h2>
      </Link>

      <div className="text-[15px] leading-[1.75] text-foreground/60 [&_li]:pl-1 [&_ol]:ml-4 [&_ol]:list-decimal [&_ol]:space-y-2">
        <ReactMarkdown>{entry.changes}</ReactMarkdown>
      </div>
    </div>
  )
}
