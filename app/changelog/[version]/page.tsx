import type { Metadata } from "next"
import { getEntry } from "@/lib/changelog"
import { ChangelogEntry } from "./entry"

type Props = { params: Promise<{ version: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { version } = await params
  const entry = getEntry(decodeURIComponent(version))
  return {
    title: entry?.title ?? "Changelog",
    description: entry
      ? entry.changes.split("\n")[0].replace(/^\d+\.\s*/, "")
      : "See what's new in Rundraft.",
  }
}

export default function ChangelogEntryPage() {
  return <ChangelogEntry />
}
