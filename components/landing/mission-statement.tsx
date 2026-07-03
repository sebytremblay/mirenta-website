"use client"

import React from "react"
import Image from "next/image"
import { motion } from "framer-motion"

interface MissionStatementProps {
  heading: string
  description: string
  imageSrc: string
  imageAlt: string
}

const MissionStatement: React.FC<MissionStatementProps> = ({
  heading,
  description,
  imageSrc,
  imageAlt,
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.0 }}
      className="mx-auto mb-10 w-[90vw] max-w-5xl px-5 py-16 lg:w-[60vw]"
    >
      <h2 className="mb-10 max-w-3xl text-3xl leading-tight font-bold lg:text-5xl">
        {heading}
      </h2>

      <div className="mb-10 overflow-hidden rounded-2xl">
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={1000}
            height={400}
            className="h-[40vh] w-full object-cover lg:h-[50vh]"
          />
        ) : (
          <div className="h-80 w-full rounded-2xl bg-muted"></div>
        )}
      </div>

      <div className="text-lg">
        <p>{description}</p>
      </div>
    </motion.section>
  )
}

export default MissionStatement
