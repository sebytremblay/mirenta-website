"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

const CTA_LABELS: Record<string, string> = {
  shop_now: "Shop Now",
  book_now: "Book Now",
  sign_up: "Sign Up",
  learn_more: "Learn More",
}

function ConversationSection({
  messages,
}: {
  messages: models.IConversationMessage[]
}) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Conversation Context
      </h2>
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col gap-3 p-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  msg.role === "user"
                    ? "max-w-[80%] bg-muted text-foreground rounded-br-sm"
                    : "w-full text-foreground rounded-bl-sm"
                }`}
              >
                {msg.role === "user" ? (
                  msg.content
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => (
                        <h1 className="text-base font-bold mt-4 mb-1 first:mt-0">{children}</h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-sm font-bold mt-3 mb-1 first:mt-0">{children}</h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-sm font-semibold mt-2 mb-0.5 first:mt-0">{children}</h3>
                      ),
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => (
                        <ul className="list-disc pl-4 mb-2 space-y-0.5">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal pl-4 mb-2 space-y-0.5">{children}</ol>
                      ),
                      li: ({ children }) => <li className="leading-snug">{children}</li>,
                      strong: ({ children }) => (
                        <strong className="font-semibold">{children}</strong>
                      ),
                      a: ({ href, children }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline underline-offset-2 break-all"
                        >
                          {children}
                        </a>
                      ),
                      code: ({ children }) => (
                        <code className="bg-muted rounded px-1 py-0.5 text-[11px] font-mono">
                          {children}
                        </code>
                      ),
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AccountHero({ ad }: { ad: models.ICompetitorAd }) {
  const ctaLabel =
    ad.cta_text ?? (ad.cta_type ? CTA_LABELS[ad.cta_type] : null) ?? "Visit"

  const firstSeen = new Date(ad.first_seen_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
  const lastSeen = new Date(ad.last_seen_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Hero — mirrors LandingHero in layout and animation */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-14 text-center"
      >
        {/* Advertiser identity */}
        <div className="mb-5 flex items-center gap-2">
          {ad.favicon_url ? (
            <Image
              src={ad.favicon_url}
              alt={ad.advertiser_name}
              width={20}
              height={20}
              className="rounded-sm shrink-0"
            />
          ) : (
            <div className="size-5 rounded-sm bg-muted shrink-0" />
          )}
          <span className="text-sm font-medium text-muted-foreground">
            {ad.advertiser_name}
          </span>
          {ad.is_active && (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Active
            </span>
          )}
        </div>

        {/* Headline — the hero title */}
        <h1 className="mb-4 text-4xl font-bold leading-tight lg:text-5xl">
          {ad.headline}
        </h1>

        {/* Description */}
        {ad.description && (
          <p className="mb-8 max-w-xl text-lg text-muted-foreground">
            {ad.description}
          </p>
        )}

        {/* CTA */}
        {ad.landing_page_url && (
          <Button asChild>
            <Link
              href={ad.landing_page_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {ctaLabel}
              <ExternalLink className="ml-2 size-4" />
            </Link>
          </Button>
        )}

        {/* Ad image — mirrors the dashboard-preview image in LandingHero */}
        {ad.image_url && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-10 w-full"
          >
            <div
              className="relative w-full overflow-hidden rounded-xl border border-border shadow-xl bg-muted/50"
              style={{ aspectRatio: "16/9" }}
            >
              <Image
                src={ad.image_url}
                alt={ad.headline}
                fill
                className="object-contain"
                sizes="(max-width: 768px) 100vw, 768px"
                priority
              />
            </div>
          </motion.div>
        )}
      </motion.section>

      {/* Details section */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.35 }}
        className="mx-auto w-full max-w-3xl px-6 py-12 flex flex-col gap-10"
      >
        {/* Metadata grid */}
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 rounded-2xl border border-border bg-card p-6">
          {ad.category && (
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Category
              </span>
              <span className="text-sm font-medium">{ad.category}</span>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              First Seen
            </span>
            <span className="text-sm font-medium">{firstSeen}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Last Seen
            </span>
            <span className="text-sm font-medium">{lastSeen}</span>
          </div>
          {ad.language && (
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Language
              </span>
              <span className="text-sm font-medium">{ad.language.toUpperCase()}</span>
            </div>
          )}
        </div>

        {/* Landing page */}
        {ad.landing_page_url && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Landing Page
            </span>
            <a
              href={ad.landing_page_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
            >
              {ad.landing_page_url}
              <ExternalLink className="size-3 shrink-0" />
            </a>
          </div>
        )}

        {/* Conversation context */}
        {ad.conversation_context && ad.conversation_context.length > 0 && (
          <ConversationSection messages={ad.conversation_context} />
        )}
      </motion.div>
    </div>
  )
}
