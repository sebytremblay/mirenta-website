import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { redirect } from "next/navigation"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function encodedRedirect(
  type: "error" | "success",
  path: string,
  message: string
) {
  const separator = path.includes("?") ? "&" : "?"
  return redirect(`${path}${separator}${type}=${encodeURIComponent(message)}`)
}

export function formatDate(value: string | null) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Extract a human-readable error message from a parsed FastAPI-style JSON
 * error body (`{ detail: ... }`). FastAPI validation errors send
 * `detail: [{ loc, msg, type }, ...]` — naively `String()`-ing that array
 * yields "[object Object]", so arrays/objects are stringified sensibly
 * instead. Returns null when there's no usable `detail`.
 */
export function formatApiErrorDetail(data: unknown): string | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return null
  }
  const detail = (data as { detail?: unknown }).detail
  if (detail == null) return null
  if (typeof detail === "string") return detail
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return item
        if (item && typeof item === "object" && "msg" in item) {
          return String((item as { msg: unknown }).msg)
        }
        return null
      })
      .filter((msg): msg is string => Boolean(msg))
    if (messages.length > 0) return messages.join("; ")
  }
  try {
    return JSON.stringify(detail)
  } catch {
    return String(detail)
  }
}

/** Formats E.164 (or digit) phones for display, e.g. +1 (415) 555-0142. */
export function formatPhone(value: string | null | undefined): string {
  if (!value) return "—"

  const digits = value.replace(/\D/g, "")
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }

  return value
}
