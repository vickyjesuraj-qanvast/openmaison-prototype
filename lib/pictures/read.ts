'use client'

import { serviceSlot } from '@/lib/services/slots'
import { displayTime } from '@/lib/format'
import type { PicLine, PicturePage } from './chat'
export { MIN_CONFIDENCE } from './chat'

/**
 * (UAT round 2026-11-02 — Urban Home's rows 369 · 607, his pick: "a real reader, behind a swappable slot") THE PICTURE READER: a screenshot or a
 * photo's words, read in the browser the moment it is picked — nothing leaves the device while it reads, nothing is charged (1.0's screenshot read
 * charged no AI credits either). What the words MEAN is the rule readers' job (`lib/pictures/chat.ts`, `lib/leads/picture-fill.ts`): a chat into
 * the contact log, an enquiry into a lead.
 *
 * The stand-in is tesseract.js 6.0.1 (Apache-2.0), self-hosted the way pdf.js's worker is: `public/tesseract/` holds its worker (worker.min.js,
 * from tesseract.js/dist), the two LSTM cores (tesseract-core-simd-lstm.wasm.js · tesseract-core-lstm.wasm.js, from tesseract.js-core 6.1.2 — the
 * device picks the SIMD one when it can) and the English model (eng.traineddata.gz, @tesseract.js-data/eng 1.0.0's 4.0.0_best_int — what
 * tesseract.js itself loads by default). Loaded only when a picture is picked; the model is kept in the browser's IndexedDB after the first read.
 * Before reading, the picture is turned grey, a dark-mode screenshot is turned light (its green and grey bubbles otherwise go unread), a small one
 * is enlarged and a camera photo brought down to a size the reader handles quickly. A HEIC is turned into a JPEG first (`lib/heic.ts`).
 *
 * THE SWAP (lib/services/registry.ts `picture-reader`): `setPictureReader({ name, read })` — in the browser, from a client module the shell loads —
 * with an adapter that answers the same `PicturePage` (its words, a 0–100 confidence, its lines with their boxes). 1.0 sent the picture to
 * google/gemini-2.5-flash through OpenRouter (/api/lead-outreach-attempts/parse-preview, /api/leads/parse-document); a model behind a server
 * route answers the same shape — the rule readers, the Undo-free "check it" lines and the honest refusals stay as they are.
 */
export type PictureReader = { name: string; read(file: File): Promise<PicturePage> }
/** Why a picture gave no words: too big for the device, a HEIC this browser can't open, or the reader itself couldn't run here. */
export type PictureRefusal = { error: 'too-big' | 'heic' | 'unavailable'; message: string }

/** What the pickers offer as a picture — the same list the Files tab and the photo rows take. */
export const PICTURE_TYPES = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.heic,.heif,image/*'
export const isPictureFile = (f: { name: string; type: string }) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(f.name)
/** 20 MB — a phone's photo, never a video passed off as one. */
const MAX_BYTES = 20 * 1024 * 1024

const TESSERACT: PictureReader = { name: 'tesseract.js (in the browser)', read: readWithTesseract }
const slot = serviceSlot<PictureReader>('picture-reader', TESSERACT)
/** PRODUCTION: plug a vision model in once, in the browser (the shell's client modules), with an adapter that answers a PicturePage. */
export function setPictureReader(r: PictureReader): void { slot.set(r) }
export const pictureReaderIsStandIn = (): boolean => slot.standIn()

/** A picture's words — through whatever reader is plugged in — or why it gave none. Never throws. */
export async function readPictureText(file: File): Promise<PicturePage | PictureRefusal> {
  if (file.size > MAX_BYTES) return { error: 'too-big', message: `${file.name} is over 20 MB` }
  try {
    const { normalizePicture } = await import('@/lib/heic')
    const n = await normalizePicture(file)
    if ('error' in n) return { error: 'heic', message: n.error }
    return await slot.use().read(n.file)
  } catch {
    return { error: 'unavailable', message: 'This browser couldn’t read the picture' }
  }
}
export const isPictureRefusal = (r: PicturePage | PictureRefusal): r is PictureRefusal => 'error' in r

/** (1.0's "⌘V paste") A picture on the clipboard as a file — named "Screenshot 4:12 PM.png" as 1.0 named one — or null when a paste carries none. */
export function pastedPicture(e: ClipboardEvent): File | null {
  const item = [...(e.clipboardData?.items ?? [])].find((it) => it.kind === 'file' && it.type.startsWith('image/'))
  const blob = item?.getAsFile()
  if (!blob) return null
  const ext = (blob.type.split('/')[1] ?? 'png').replace('jpeg', 'jpg')
  return new File([blob], `Screenshot ${displayTime(new Date())}.${ext}`, { type: blob.type || 'image/png' })
}

/** A scanned PDF (no words of its own): its first pages drawn as pictures and read the same way — one page of lines, page under page. */
export async function readScanText(buf: ArrayBuffer, maxPages = 2): Promise<PicturePage | PictureRefusal> {
  try {
    const pdfjs = await import('pdfjs-dist')
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise
    const pages: PicturePage[] = []
    for (let p = 1; p <= Math.min(doc.numPages, maxPages); p++) {
      const page = await doc.getPage(p)
      const vp = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height)
      const g = canvas.getContext('2d')
      if (!g) break
      await page.render({ canvasContext: g, viewport: vp, canvas }).promise
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) break
      const r = await slot.use().read(new File([blob], `page-${p}.png`, { type: 'image/png' }))
      pages.push(r)
    }
    if (!pages.length) return { error: 'unavailable', message: 'This browser couldn’t read the scan' }
    /* page under page: each page's lines moved down by the pages above it */
    let top = 0
    const lines: PicLine[] = []
    for (const pg of pages) { for (const l of pg.lines) lines.push({ ...l, y0: l.y0 + top, y1: l.y1 + top }); top += pg.height }
    return { text: pages.map((p) => p.text).join('\n'), confidence: Math.round(pages.reduce((s, p) => s + p.confidence, 0) / pages.length), width: Math.max(...pages.map((p) => p.width)), height: top, lines }
  } catch {
    return { error: 'unavailable', message: 'This browser couldn’t read the scan' }
  }
}

/* ── the stand-in: tesseract.js in a worker of its own ── */
async function readWithTesseract(file: File): Promise<PicturePage> {
  /* a picture the browser can't open, or one a few pixels across, holds no words to read — said as none, without waking the reader (it refuses an
     image that small); only the reader itself failing to run here is "this browser couldn't read it" */
  const none = (w = 0, h = 0): PicturePage => ({ text: '', confidence: 0, width: w, height: h, lines: [] })
  let canvas: HTMLCanvasElement
  try { canvas = await prepared(file) } catch { return none() }
  if (Math.min(canvas.width, canvas.height) < 24) return none(canvas.width, canvas.height)
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    workerPath: '/tesseract/worker.min.js', corePath: '/tesseract', langPath: '/tesseract', gzip: true,
    workerBlobURL: false, cacheMethod: 'write',
  })
  try {
    const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true })
    const lines: PicLine[] = []
    for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
      const text = l.text.trim()
      if (text) lines.push({ text, conf: l.confidence, x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1 })
    }
    return { text: data.text ?? '', confidence: Math.round(data.confidence ?? 0), width: canvas.width, height: canvas.height, lines }
  } finally {
    void worker.terminate()
  }
}

/** The picture drawn grey on a canvas the reader likes: a dark screen turned light, a small one enlarged, a camera's photo brought down. */
async function prepared(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file)
  const long = Math.max(bmp.width, bmp.height)
  const scale = bmp.width < 900 ? Math.min(2, 1800 / Math.max(1, bmp.width)) : long > 3200 ? 3200 / long : 1
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bmp.width * scale)); canvas.height = Math.max(1, Math.round(bmp.height * scale))
  const g = canvas.getContext('2d', { willReadFrequently: true })
  if (!g) { bmp.close(); throw new Error('no canvas') }
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  const img = g.getImageData(0, 0, canvas.width, canvas.height)
  const a = img.data
  let sum = 0
  for (let i = 0; i < a.length; i += 4) { const y = 0.299 * a[i]! + 0.587 * a[i + 1]! + 0.114 * a[i + 2]!; a[i] = y; sum += y }
  const dark = sum / (a.length / 4) < 110
  for (let i = 0; i < a.length; i += 4) { const y = dark ? 255 - a[i]! : a[i]!; a[i] = y; a[i + 1] = y; a[i + 2] = y }
  g.putImageData(img, 0, 0)
  return canvas
}
