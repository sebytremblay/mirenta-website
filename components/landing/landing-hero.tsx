"use client"

import React from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "../ui/button"
import posthog from "posthog-js"

const LandingHero = ({
  title,
  subtitle,
  buttonTitle = "Get Started",
  href = "/sign-up",
}: {
  title?: string
  subtitle?: string
  buttonTitle?: string
  href?: string
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.0 }}
      className="mx-auto flex h-[calc(100vh-80px)] max-w-7xl flex-col items-center justify-start overflow-clip px-4 pt-14 text-center"
    >
      <h1 className="mb-6 w-[80vw] text-5xl font-bold lg:w-[40vw]">{title}</h1>
      <p className="mb-8 w-[80vw] text-lg text-secondary-foreground lg:w-[40vw]">
        {subtitle}
      </p>

      <Button asChild>
        <Link
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => posthog.capture("sign_up_cta_clicked", { button_title: buttonTitle, href })}
        >
          {buttonTitle}
        </Link>
      </Button>

      <Image
        src="/pngs/dashboard-preview.png"
        alt="Dashboard Preview"
        width={1200}
        height={800}
        loading="eager"
        className="mt-10 w-[90vw] rounded-lg border border-border shadow-xl lg:w-[60vw]"
      />
    </motion.section>
  )
}

export default LandingHero
