"use client"

import Image from "next/image"
import Link from "next/link"
import { notFound, useParams } from "next/navigation"
import ReactMarkdown from "react-markdown"
import { changelog, getEntry } from "@/lib/changelog"

export function ChangelogEntry() {
  const { version } = useParams<{ version: string }>()
  const entry = getEntry(decodeURIComponent(version))
  if (!entry) notFound()

  const currentIndex = changelog.findIndex((e) => e.version === entry.version)
  const prev = changelog[currentIndex + 1] ?? null
  const next = changelog[currentIndex - 1] ?? null

  return (
    <main className="min-h-screen bg-white px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between pt-16 pb-12">
          <Link href="/" className="group flex w-fit items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Rundraft logo"
              width={40}
              height={33}
              style={{ width: "16px", height: "auto" }}
            />
            <span className="text-sm font-medium tracking-tight text-foreground transition-opacity group-hover:opacity-50">
              Rundraft
            </span>
          </Link>
          <Link
            href="/changelog"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Changelog
          </Link>
        </div>

        <div className="pb-14">
          <p className="mb-4 text-xs tracking-wide text-muted-foreground">
            {entry.version} &middot; {entry.date}
          </p>
          <h1 className="mb-5 text-2xl font-semibold text-foreground">
            {entry.title}
          </h1>
          <div className="text-[15px] leading-[1.75] text-foreground/60 [&_li]:pl-1 [&_ol]:ml-4 [&_ol]:list-decimal [&_ol]:space-y-2">
            <ReactMarkdown>{entry.changes}</ReactMarkdown>
          </div>
        </div>

        {(prev || next) && (
          <>
            <hr className="border-border" />
            <div className="flex items-center justify-between py-8">
              {prev ? (
                <Link
                  href={`/changelog/${prev.version}`}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  ← {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={`/changelog/${next.version}`}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  {next.title} →
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
