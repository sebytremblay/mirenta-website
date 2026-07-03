import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChangelogEntryView } from "@/components/landing/changelog-entry";
import { changelog } from "@/lib/changelog";

export const metadata: Metadata = {
  title: "Changelog",
  description: "See what's new in Mirenta.",
};

export default function ChangelogPage() {
  return (
    <main className="min-h-screen bg-white px-8 pt-20">
      <div className="mx-auto max-w-3xl">
        <div className="pb-1 transition-opacity hover:opacity-50">
          <Link href="/" className="group flex w-fit items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Rundraft logo"
              width={40}
              height={33}
              style={{ width: "18px", height: "auto" }}
            />
            <span className="text-sm font-medium tracking-tight text-foreground">
              Mirenta
            </span>
          </Link>
        </div>

        {changelog.map((entry, i) => (
          <div key={entry.version}>
            {i > 0 && <hr className="border-foreground/10" />}
            <ChangelogEntryView entry={entry} />
          </div>
        ))}
      </div>
    </main>
  );
}
