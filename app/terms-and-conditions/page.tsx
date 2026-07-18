import fs from "fs"
import path from "path"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import LandingHeader from "@/components/landing/landing-header"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Terms and Conditions",
}

export default function TermsAndConditionsPage() {
  const content = fs.readFileSync(
    path.join(process.cwd(), "public/terms-and-conditions.md"),
    "utf-8"
  )

  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-2xl px-6 py-16">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="mb-8 text-2xl font-semibold tracking-tight">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mb-3 mt-10 text-base font-semibold">{children}</h2>
            ),
            h3: ({ children }) => (
              <h3 className="mb-2 mt-6 text-sm font-semibold">{children}</h3>
            ),
            p: ({ children }) => (
              <p className="mb-4 text-[15px] leading-[1.72] text-foreground">
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul className="mb-4 list-disc space-y-1 pl-5 text-[15px] leading-[1.72] text-foreground">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="mb-4 list-decimal space-y-1 pl-5 text-[15px] leading-[1.72] text-foreground">
                {children}
              </ol>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                className="font-medium text-indigo-600 underline decoration-indigo-600/30 underline-offset-2 transition-colors hover:decoration-indigo-600 dark:text-indigo-400"
              >
                {children}
              </a>
            ),
            table: ({ children }) => (
              <div className="mb-4 overflow-x-auto">
                <table className="w-full text-[14px]">{children}</table>
              </div>
            ),
            th: ({ children }) => (
              <th className="border border-border px-3 py-2 text-left font-medium">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border border-border px-3 py-2 text-muted-foreground">
                {children}
              </td>
            ),
            blockquote: ({ children }) => (
              <blockquote className="mb-4 border-l-2 border-border pl-4 text-[15px] text-muted-foreground">
                {children}
              </blockquote>
            ),
            em: ({ children }) => (
              <em className="text-muted-foreground not-italic">{children}</em>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </main>
    </>
  )
}
