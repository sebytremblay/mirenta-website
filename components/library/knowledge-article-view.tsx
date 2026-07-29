"use client"

import { useRouter } from "next/navigation"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { FileViewer } from "@/components/file-viewer"

export function KnowledgeArticleView({
  article,
}: {
  article: models.IKnowledgeArticle
}) {
  const router = useRouter()

  return (
    <FileViewer
      title={article.title}
      crumbs={[{ label: "Library", href: "/library" }]}
      onClose={() => router.push("/library")}
    >
      <article className="mx-auto max-w-3xl px-6 py-8">
        {article.summary ? (
          <p className="mb-6 text-[15px] leading-relaxed text-muted-foreground">
            {article.summary}
          </p>
        ) : null}
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="mb-4 text-2xl font-semibold tracking-tight">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mb-3 mt-8 text-base font-semibold">{children}</h2>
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
              <ul className="mb-4 list-disc space-y-1 pl-5 text-[15px] leading-[1.72]">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="mb-4 list-decimal space-y-1 pl-5 text-[15px] leading-[1.72]">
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
