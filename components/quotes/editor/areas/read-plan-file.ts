'use client'

import { readPlan, type PlanLine, type PlanRead } from '@/lib/areas/plan-read'
import { isPictureFile, isPictureRefusal, readPictureText, readScanText } from '@/lib/pictures/read'

/**
 * (Dane's Home & areas round, 2026-11-05) A floor plan's words, read in the browser — nothing leaves the device, nothing is charged:
 *   · a PDF: its own text first (lib/pdf-text.ts, exact — most HDB / condo brochures and architects' PDFs carry one); a PDF with next to no
 *     text is a scan, so its pages go through the picture reader;
 *   · a photo or a picture: the picture reader (lib/pictures/read.ts — tesseract in the browser; the developers' slot for 1.0's vision model).
 * The rule that turns the words into rooms is `readPlan` (lib/areas/plan-read.ts).
 */
export type PlanFileRead = (PlanRead & { name: string }) | { error: string }

const isPdf = (f: { name: string; type: string }) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)

export async function readPlanFile(file: File): Promise<PlanFileRead> {
  try {
    if (isPdf(file)) {
      const buf = await file.arrayBuffer()
      const { pdfReading } = await import('@/lib/pdf-text')
      const { lines } = await pdfReading(buf.slice(0), 2)
      let planLines: PlanLine[] = lines.map((text) => ({ text }))
      if (planLines.filter((l) => /[a-z]{3}/i.test(l.text)).length < 3) {
        const page = await readScanText(buf, 1)
        if (isPictureRefusal(page)) return { error: page.message }
        planLines = page.lines.map((l) => ({ text: l.text, box: { x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1 } }))
      }
      return { ...readPlan(planLines), name: file.name }
    }
    if (isPictureFile(file)) {
      const page = await readPictureText(file)
      if (isPictureRefusal(page)) return { error: page.message }
      return { ...readPlan(page.lines.map((l) => ({ text: l.text, box: { x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1 } }))), name: file.name }
    }
    return { error: 'A floor plan is a PDF or a picture' }   // (invented copy)
  } catch {
    return { error: `Couldn’t read ${file.name}` }   // (invented copy)
  }
}

/** A lead's file, fetched from Files as it was uploaded, to read. */
export async function leadFileAsFile(id: string, name: string, mime: string | null): Promise<File | null> {
  try {
    const r = await fetch(`/files/raw/${encodeURIComponent(id)}`)
    if (!r.ok) return null
    const blob = await r.blob()
    return new File([blob], name, { type: mime ?? blob.type })
  } catch { return null }
}
