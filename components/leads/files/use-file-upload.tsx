'use client'

import { useEffect, useRef, useState } from 'react'
import { MOBILE } from '@/lib/breakpoint'
import { useSnackbar } from '@/components/om/snackbar'
import { refusalOf, useRun } from '@/components/leads/tasks/use-run'
import { fileGlyph, fileKindOf, mimeFor, UPLOAD_WHO_KEY, type UploadWho } from '@/lib/leads/file-model'

import { uploadPicked } from './upload-picture'
import { UploadToast, type UploadRow } from './upload-toast'
import { UploadWhoDialog } from './upload-who-dialog'
import { leadNameOf } from '@/lib/leads/lead-name'   // (round 19 · LD-23) a name typed by hand is kept as typed

/** (Leads on the move, L4 — P-11 · C-09) A run of photos from the camera: where they land (the snackbar names it) and the camera again. */
export type PhotoRun = { where: string; again: () => void }
/** (the pending pass 2026-11-03, B-F1 — CC's held question 1) The run's answer to "Who sees it", kept while *Take another* opens the camera: the
    folder it went to, and whether the client sees what lands (`shown` — written on the files; `seen` — said in the line, a folder shown to the
    client included). */
type RunAnswer = { parentId: string | null; shown: boolean; seen: boolean }

/** (T2) A toast row with the file behind it, so Retry sends the same file to the same folder. (row 639) …and to the same eyes. */
type Upload = UploadRow & { file: File; parentId: string | null; shown: boolean }
/** (UAT round 2026-11-02, row 639) Where a pick lands: its folder's name (All files at the top) and the folder shown to the client it lands in,
    if any — what lands there shows. */
export type UploadPlace = { name: string; shown: string | null }
const readWho = (): UploadWho => { try { return localStorage.getItem(UPLOAD_WHO_KEY) === 'client' ? 'client' : 'studio' } catch { return 'studio' } }
const keepWho = (w: UploadWho) => { try { localStorage.setItem(UPLOAD_WHO_KEY, w) } catch { /* the next pick asks with the default */ } }

/** (T2) The least a row reads "Uploading…" — a local upload lands in a blink, and a row that flashes past reads as nothing happening. */
const UPLOAD_MS = 400

/**
 * (pending modules S05 — the card's "Coming soon presses whose target now exists: the Overview FILES card's Create Folder / Upload (the Files
 * tab does both)") The lead's one upload, lifted out of the Files tab so every place that uploads into a lead's Files does it one way:
 * (UX audit 2026-09-30, T2) a pick or a drop takes several files — one toast row each, uploaded one after another into `parentId`, one
 * snackbar once they have all landed (with `view`, the snackbar's View opens where they landed); a refusal names what failed, and why when
 * one rule refused it (gaps build E); Retry sends the same file again. (F113) The toast shows each picked picture itself (object URLs,
 * released when the toast goes). `upload(files, parentId)` starts a run; `toast` is the toast to render.
 */
export function useFileUpload(leadId: string, o: { view?: () => void
  /** (row 639) the client's name — the choice reads "Also {first}" */ client?: string
  /** (row 639) where a pick lands (Files' folders); the top of Files when not given */ place?: (parentId: string | null) => UploadPlace } = {}) {
  const snackbar = useSnackbar()
  const { fail } = useRun()
  const [toast, setToast] = useState<Upload[] | null>(null)
  /* (UAT round 2026-11-02, row 639) every pick asks who sees it first — the last answer remembered on this browser */
  const [asking, setAsking] = useState<{ list: File[]; parentId: string | null; photos?: PhotoRun; place: UploadPlace; open: boolean } | null>(null)
  const [who, setWho] = useState<UploadWho>('studio')
  /* (B-F1) the photo run in hand — set by *Take another*, taken by the next photo; a new run (Take a photo, a pick, a drop) starts without it */
  const run = useRef<RunAnswer | null>(null)
  const first = leadNameOf(o.client ?? '').split(/\s+/)[0] || 'the client'
  const place = useRef(o.place)
  useEffect(() => { place.current = o.place })
  const [collapsed, setCollapsed] = useState(false)
  const thumbUrls = useRef<string[]>([])
  const releaseThumbs = () => { for (const u of thumbUrls.current) URL.revokeObjectURL(u); thumbUrls.current = [] }
  useEffect(() => () => { for (const u of thumbUrls.current) URL.revokeObjectURL(u) }, [])
  const view = useRef(o.view)
  useEffect(() => { view.current = o.view })

  const setRow = (key: string, state: Upload['state']) => setToast((t) => (t ? t.map((r) => (r.key === key ? { ...r, state } : r)) : t))
  /** One file to the server — the shared upload (upload-picture.ts `uploadPicked`); true when it landed, else the rule that refused it
      (gaps build E: "… is over 8 MB — a smaller file fits"), or null for a failure with no words. */
  const send = async (row: Upload): Promise<true | { reason: string | null }> => {
    setRow(row.key, 'uploading')
    const [r] = await Promise.all([uploadPicked(leadId, row.file, row.parentId, { shown: row.shown }).catch(() => null), new Promise((ok) => setTimeout(ok, UPLOAD_MS))])
    const ok = !!r && !('error' in r)
    setRow(row.key, ok ? 'done' : 'failed')
    return ok ? true : { reason: r && 'error' in r ? refusalOf(r.error) : null }
  }
  const landed = (n: number, photos?: PhotoRun, seen = false, answer?: RunAnswer) => {
    /* (row 639) what the client sees, said as it lands — never on the studio's own uploads (their words are as before) *(invented copy)* */
    const sees = seen ? ` — ${first} sees ${n === 1 ? 'it' : 'them'}` : ''
    /* (L4 — P-11) photos from the camera say where they are and offer the next one — several in a row, into the same folder.
       (B-F1) The run's line says who sees them — "— only the studio sees it" too, since *Take another* goes with that answer without asking
       *(invented copy: "only the studio sees it / them")* — and *Take another* carries the answer to the next photo. */
    if (photos) {
      const runSees = seen ? sees : ` — only the studio sees ${n === 1 ? 'it' : 'them'}`
      snackbar({ message: `${n === 1 ? 'Photo' : `${n} photos`} saved to ${photos.where}${runSees}`, actionLabel: 'Take another', onAction: () => { run.current = answer ?? null; photos.again() } })
      return
    }
    const message = `${n === 1 ? 'File uploaded' : `${n} files uploaded`}${sees}`
    snackbar(view.current ? { message, actionLabel: 'View', onAction: () => view.current?.() } : { message })
  }
  /** (L4 — C-09) On a phone the toast steps away once every file has landed — the snackbar says it — instead of covering the grid until closed. */
  const settle = () => { if (window.matchMedia(MOBILE).matches) { setToast(null); releaseThumbs() } }
  /** (row 639) A pick asks who sees it first (where it lands, and the choice), then goes up. (B-F1) A photo taken from *Take another* goes with
      the run's answer, into the run's folder, without asking again. */
  const upload = (list: File[], parentId: string | null, photos?: PhotoRun) => {
    const carried = run.current
    run.current = null
    if (!list.length) return
    if (photos && carried && carried.parentId === parentId) { start(list, parentId, photos, carried.shown, carried.seen); return }
    setWho(readWho())
    setAsking({ list, parentId, photos, place: place.current?.(parentId) ?? { name: 'All files', shown: null }, open: true })
  }
  const go = () => {
    if (!asking?.open) return
    const { list, parentId, photos, place: at } = asking
    const shown = !at.shown && who === 'client'
    if (!at.shown) keepWho(who)
    setAsking({ ...asking, open: false })
    start(list, parentId, photos, shown, shown || !!at.shown)
  }
  const start = (list: File[], parentId: string | null, photos: PhotoRun | undefined, shown: boolean, seen: boolean) => {
    const at = Date.now()
    const rows: Upload[] = list.map((file, i) => {
      let thumb: string | null = null
      /* (gaps build E, item 1) only a picture the browser shows is its own thumbnail (a drawing is typed image/vnd.dwg); anything else its glyph */
      if (/^image\/(jpeg|png|webp|gif|avif|bmp)$/.test(file.type)) { try { thumb = URL.createObjectURL(file); thumbUrls.current.push(thumb) } catch { thumb = null } }
      const kind = fileKindOf(file.name, file.type)
      return { key: `${at}-${i}`, name: file.name, state: 'uploading', thumb, glyph: thumb ? null : fileGlyph({ kind, mime: mimeFor(file.name, file.type), name: file.name }), file, parentId, shown }
    })
    setToast((t) => [...rows, ...(t ?? []).filter((r) => r.state === 'uploading')])
    setCollapsed(false)
    void (async () => {
      let n = 0
      const reasons: (string | null)[] = []
      for (const row of rows) { const r = await send(row); if (r === true) n++; else reasons.push(r.reason) }
      const failed = rows.length - n
      /* one line for the whole pick — the rows say which; a failure names what failed, and why when one rule refused it (gaps build E) */
      if (!failed) { landed(n, photos, seen, { parentId, shown, seen }); settle() }
      else fail(rows.length === 1 ? `upload ${rows[0]!.name}` : `upload ${failed} of ${rows.length} files`, failed === 1 ? reasons[0] ?? null : null)
    })()
  }
  const retry = (key: string) => {
    const row = toast?.find((r) => r.key === key)
    if (row) void send(row).then((r) => { if (r === true) landed(1, undefined, row.shown); else fail(`upload ${row.name}`, r.reason) })
  }
  const element = (
    <>
      <UploadToast rows={toast} collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        onClose={() => { setToast(null); releaseThumbs() }}
        onRetry={retry}
      />
      <UploadWhoDialog open={!!asking?.open} names={asking?.list.map((f) => f.name) ?? []} where={asking?.place.name ?? 'All files'} client={first}
                       shownFolder={asking?.place.shown ?? null} who={who} onWho={setWho}
                       onCancel={() => setAsking((a) => (a ? { ...a, open: false } : a))} onUpload={go} />
    </>
  )
  /** (B-F1) A new run — the camera opened from Take a photo, not from the run's *Take another* — asks again. */
  const newRun = () => { run.current = null }
  return { upload, toast: element, newRun }
}
