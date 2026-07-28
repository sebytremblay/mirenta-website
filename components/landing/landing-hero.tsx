"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import posthog from "posthog-js"

import { HelperAvatar } from "@/components/shared/helper-avatar"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

export default function LandingHero() {
  const router = useRouter()
  const [website, setWebsite] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = website.trim()
    posthog.capture("sign_up_cta_clicked", {
      button_title: "Get Started",
      href: "/sign-up",
      website: trimmed || null,
    })

    const params = new URLSearchParams()
    if (trimmed) params.set("website", trimmed)
    const query = params.toString()
    router.push(query ? `/sign-up?${query}` : "/sign-up")
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className="flex min-h-svh flex-col items-center justify-center px-4"
    >
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <HelperAvatar
          size="lg"
          className="mb-8 size-14 rounded-2xl after:rounded-2xl"
        />

        <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Meet Mirenta, the AI Chief Sales Officer
        </h1>

        <p className="mt-4 text-pretty text-base text-muted-foreground sm:text-lg">
          The only AI you need for all outbound sales.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 w-full max-w-md">
          <InputGroup className="h-14 rounded-full border-border/80 bg-background p-1.5 shadow-sm has-[[data-slot=input-group-control]:focus-visible]:ring-1">
            <InputGroupInput
              name="website"
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="www.website.com"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              className="h-full px-4 text-base placeholder:text-muted-foreground/70 md:text-base"
              aria-label="Website"
            />
            <InputGroupAddon align="inline-end" className="pr-0">
              <Button
                type="submit"
                className="h-11 rounded-full px-5 text-sm font-medium"
              >
                Get Started
              </Button>
            </InputGroupAddon>
          </InputGroup>
        </form>

        <p className="mt-4 text-sm text-muted-foreground">
          Free to start • No credit card required
        </p>
      </div>
    </motion.main>
  )
}
