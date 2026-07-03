"use client"

import { motion } from "framer-motion"
import { ReactNode } from "react"

const premiumSpring = {
  type: "spring",
  damping: 32,
  stiffness: 120,
  mass: 1.2,
} as const

export function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        ...premiumSpring,
        delay,
      }}
    >
      {children}
    </motion.div>
  )
}
