"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createContactsFromCsvAction } from "@/lib/contacts/actions"

const SKIP = "__skip__"

const CONTACT_FIELDS = [
  { key: "first_name", label: "First Name", candidates: ["first name", "firstname", "first"] },
  { key: "last_name", label: "Last Name", candidates: ["last name", "lastname", "last", "surname"] },
  { key: "phone", label: "Cell Phone", candidates: ["phone", "phone number", "cell phone", "mobile", "cell"] },
  { key: "email", label: "Email Address", candidates: ["email", "email address"] },
] as const

type FieldKey = (typeof CONTACT_FIELDS)[number]["key"]
type Mapping = Record<FieldKey, string>

function parseCsv(text: string) {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return { headers: [] as string[], rows: [] as Record<string, string>[] }

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""))
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]))
  })

  return { headers, rows }
}

function guessMapping(headers: string[]): Mapping {
  const entries = CONTACT_FIELDS.map((field): [FieldKey, string] => {
    const match = headers.find((h) => (field.candidates as readonly string[]).includes(h.toLowerCase().trim()))
    return [field.key, match ?? SKIP]
  })

  return Object.fromEntries(entries) as Mapping
}

interface UploadCsvDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UploadCsvDialog({ open, onOpenChange }: UploadCsvDialogProps) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<"upload" | "map">("upload")
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<Record<string, string>[]>([])
  const [mapping, setMapping] = useState<Mapping>({} as Mapping)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setStep("upload")
    setHeaders([])
    setRows([])
    setMapping({} as Mapping)
    setError(null)
  }

  function handleFile(file: File) {
    setError(null)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const parsed = parseCsv(text)

      if (!parsed.rows.length) {
        setError("No contacts found in this file.")
        return
      }

      setHeaders(parsed.headers)
      setRows(parsed.rows)
      setMapping(guessMapping(parsed.headers))
      setStep("map")
    }
    reader.readAsText(file)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  async function handleImport() {
    setPending(true)
    setError(null)

    const mappedRows = rows.map((row) =>
      Object.fromEntries(
        CONTACT_FIELDS.map((field) => [field.key, mapping[field.key] === SKIP ? undefined : row[mapping[field.key]]])
      )
    )

    const result = await createContactsFromCsvAction(mappedRows)

    if (result.error) {
      setError(result.error)
      setPending(false)
      return
    }

    setPending(false)
    onOpenChange(false)
    reset()
    router.refresh()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent className="sm:max-w-md">
        {step === "upload" ? (
          <>
            <DialogHeader>
              <DialogTitle>Import contacts from CSV</DialogTitle>
              <DialogDescription>
                Upload a CSV with your contacts to import.
              </DialogDescription>
            </DialogHeader>
            <div
              className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-10 text-center text-muted-foreground"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
            >
              <p className="text-sm">Drag & drop a CSV file here, or click to browse</p>
              <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                Browse file
              </Button>
              <input
                ref={inputRef}
                type="file"
                accept=".csv"
                className="sr-only"
                onChange={handleChange}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Map CSV Columns</DialogTitle>
              <DialogDescription>
                Match each column from your CSV to a Mirenta contact field.
              </DialogDescription>
            </DialogHeader>
            <div className="overflow-hidden rounded-lg border border-input">
              <div className="grid grid-cols-2 gap-4 bg-muted/50 px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span>Contact Field</span>
                <span>Your CSV Column</span>
              </div>
              <div className="divide-y divide-input">
                {CONTACT_FIELDS.map((field) => (
                  <div key={field.key} className="grid grid-cols-2 items-center gap-4 p-3">
                    <div className="inline-flex w-fit rounded-lg border border-input px-3 py-1.5 text-sm text-muted-foreground">
                      {field.label}
                    </div>
                    <div className="relative">
                      <select
                        value={mapping[field.key]}
                        onChange={(e) =>
                          setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent px-2.5 py-1 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value={SKIP}>Skip this column</option>
                        {headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                      <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 opacity-60" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("upload")} disabled={pending}>
                Back
              </Button>
              <Button onClick={handleImport} disabled={pending}>
                {pending ? "Importing..." : "Done"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
