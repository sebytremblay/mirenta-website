"use client"

import { useRouter } from "next/navigation"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { FileViewer, type FileViewerCrumb } from "@/components/file-viewer"
import type { LibraryResourceSize } from "@/lib/library/resource"
import { cn } from "@/lib/utils"

export function KnowledgeArticleView({
  article,
  size = "full",
  onClose,
  crumbs,
  className,
}: {
  article: models.IKnowledgeArticle
  size?: LibraryResourceSize
  onClose?: () => void
  crumbs?: FileViewerCrumb[]
  className?: string
}) {
  const router = useRouter()
  const trail =
    crumbs ??
    (size === "full"
      ? [{ label: "Library", href: "/library" }]
      : [{ label: "Doc" }])

  return (
    <FileViewer
      title={article.title}
      crumbs={trail}
      onClose={onClose ?? (() => router.push("/library"))}
      className={className}
    >
      <article
        className={cn(
          size === "half"
            ? "max-w-none px-4 py-5"
            : "mx-auto max-w-3xl px-6 py-8"
        )}
      >
        {article.summary ? (
          <p
            className={cn(
              "leading-relaxed text-muted-foreground",
              size === "half"
                ? "mb-4 text-sm"
                : "mb-6 text-[15px]"
            )}
          >
            {article.summary}
          </p>
        ) : null}
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1
                className={cn(
                  "font-semibold tracking-tight",
                  size === "half" ? "mb-3 text-xl" : "mb-4 text-2xl"
                )}
              >
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2
                className={cn(
                  "font-semibold",
                  size === "half" ? "mb-2 mt-6 text-sm" : "mb-3 mt-8 text-base"
                )}
              >
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3
                className={cn(
                  "font-semibold",
                  size === "half" ? "mb-1.5 mt-4 text-sm" : "mb-2 mt-6 text-sm"
                )}
              >
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p
                className={cn(
                  "text-foreground",
                  size === "half"
                    ? "mb-3 text-sm leading-relaxed"
                    : "mb-4 text-[15px] leading-[1.72]"
                )}
              >
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul
                className={cn(
                  "list-disc space-y-1 pl-5",
                  size === "half"
                    ? "mb-3 text-sm leading-relaxed"
                    : "mb-4 text-[15px] leading-[1.72]"
                )}
              >
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol
                className={cn(
                  "list-decimal space-y-1 pl-5",
                  size === "half"
                    ? "mb-3 text-sm leading-relaxed"
                    : "mb-4 text-[15px] leading-[1.72]"
                )}
              >
                {children}
              </ol>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                className="underline underline-offset-2"
                target="_blank"
                rel="noreferrer"
              >
                {children}
              </a>
            ),
            code: ({ children }) => (
              <code className="rounded bg-muted px-1 py-0.5 text-[13px]">
                {children}
              </code>
            ),
          }}
        >
          {article.body || ""}
        </ReactMarkdown>
      </article>
    </FileViewer>
  )
}
