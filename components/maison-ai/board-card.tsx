'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import type { MaisonBoard } from '@/lib/maison-ai'
import { patternTile } from '@/lib/visualizer/patterns'
import { saveMoodboard } from '@/lib/maison-ai/board-actions'
import styles from './board-card.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/**
 * (UAT round 2026-11-02, row 650 — Urban Home: Maison AI "returned only text, with no images or visual layout, which isn't what a designer
 * expects from a moodboard") **A picture board**, wherever Maison AI answers (the dock on the Dashboard, the sheet on every other page — it is
 * one of the answer cards, components/maison-ai/answer-cards.tsx): the look in rooms, its finishes as swatches (a photo, a motif or a colour —
 * the AI Visualizer's chips), its five colours, and one line on where each picture comes from. For a lead or a project, **Save to {client}'s
 * Files** keeps the board as one picture in their Files (Renders, when they have it) — drawn here, from the same pieces, in the page's own
 * colours. Nothing is charged.
 */
export function BoardCard({ board: b, onOpen }: { board: MaisonBoard; onOpen: (href: string) => void }) {
  const snackbar = useSnackbar()
  const root = useRef<HTMLElement | null>(null)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!b.save || saving || !root.current) return
    setSaving(true)
    const what = `save the board to ${possessive(b.save.client)} Files`
    try {
      const image = await drawBoard(root.current, b)
      const r = await saveMoodboard({ leadId: b.save.leadId, title: b.save.name.replace(/^Moodboard — /, '').replace(/\.\w+$/, ''), image })
      if ('error' in r) { snackbar({ message: couldnt(what, refusalOf(r.error)), key: 'maison-board' }); return }
      snackbar({ key: 'maison-board', message: `Saved to ${possessive(b.save.client)} Files${r.folder ? ` › ${r.folder}` : ''}`, actionLabel: 'Open', onAction: () => onOpen(r.href) })
    } catch (e) {
      snackbar({ message: couldnt(what, refusalOf(e)), key: 'maison-board' })
    } finally { setSaving(false) }
  }
  return (
    <section ref={root} className={styles.board} aria-label={`Moodboard · ${b.title}`} data-testid="maison-board">
      <div className={styles.head}>
        <span className={styles.title}>{b.title}</span>
        {b.line ? <span className={styles.line}>{b.line}</span> : null}
      </div>
      {b.pictures.length ? (
        <div className={styles.pictures} data-n={b.pictures.length}>
          {b.pictures.map((p) => (
            <figure key={p.key} className={styles.picture} data-kind={p.kind} data-testid="maison-board-picture">
              {/* eslint-disable-next-line @next/next/no-img-element -- a version's or a sample room's picture, by its own address */}
              <img src={p.src} alt={p.caption} loading="lazy" decoding="async" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
      {b.swatches.length ? (
        <ul className={styles.swatches} aria-label="Finishes">
          {b.swatches.map((s) => (
            <li key={s.key} className={styles.swatch} data-testid="maison-board-swatch" data-own={s.own || undefined}>
              {/* a finish's photo, motif or colour — data, carried as a custom property (the house keeps design values out of style) */}
              <span className={styles.chip} style={{ '--swatch': s.css } as React.CSSProperties} aria-hidden />
              <span className={styles.name}>{s.name}</span>
              <span className={styles.sub}>{s.sub}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {b.palette.length ? (
        <div className={styles.palette} role="img" aria-label={`Colours: ${b.palette.join(', ')}`} data-testid="maison-board-palette">
          {b.palette.map((h, i) => <span key={`${h}-${i}`} style={{ '--swatch': h } as React.CSSProperties} />)}
        </div>
      ) : null}
      <p className={styles.note}>{b.note}</p>
      {b.save ? (
        <span className={styles.foot}>
          <Button variant="secondary" appearance="outlined" iconStart={<Icon name="save" size={20} />} isDisabled={saving} onPress={() => { void save() }} data-testid="maison-board-save">
            {saving ? 'Saving…' : `Save to ${possessive(b.save.client)} Files`}
          </Button>
        </span>
      ) : null}
    </section>
  )
}

/* ── the board as one picture (Save to Files): its pieces drawn on a canvas in the page's own colours and type ───────────────────────── */

const W = 1200, PAD = 48, GAP = 20
const load = (src: string) => new Promise<HTMLImageElement | null>((resolve) => { const img = new Image(); img.decoding = 'async'; img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src })
/** A picture laid into a box, cut to fill it (the board's own `object-fit: cover`). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / k, sh = h / k
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
}
/** Words in lines no wider than `w`. */
function lines(ctx: CanvasRenderingContext2D, text: string, w: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const word of text.split(/\s+/)) { const next = cur ? `${cur} ${word}` : word; if (ctx.measureText(next).width > w && cur) { out.push(cur); cur = word } else cur = next }
  if (cur) out.push(cur)
  return out
}
async function drawBoard(el: HTMLElement, b: MaisonBoard): Promise<string> {
  const css = getComputedStyle(el)
  const token = (n: string, fallback: string) => css.getPropertyValue(n).trim() || fallback
  const paper = token('--om-color-surface-default', '#fff'), ink = token('--om-color-on-surface-default', '#1c1c1c'), soft = token('--om-color-on-surface-secondary', '#5f5f5f'), well = token('--om-color-surface-bg', '#f4f4f4')
  const family = css.fontFamily || 'sans-serif'
  const pics = (await Promise.all(b.pictures.slice(0, 4).map((p) => load(p.src)))).map((img, i) => ({ img, p: b.pictures[i]! })).filter((x): x is { img: HTMLImageElement; p: (typeof b.pictures)[number] } => !!x.img)
  const ownPics = await Promise.all(b.swatches.map((s) => (s.image ? load(s.image) : Promise.resolve(null))))
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = `400 18px ${family}`
  const noteLines = lines(probe, b.note, W - PAD * 2)
  const picW = (W - PAD * 2 - GAP) / 2, picH = Math.round(picW * 2 / 3)
  const picRows = Math.ceil(pics.length / 2)
  const per = 6, chip = (W - PAD * 2 - GAP * (per - 1)) / per
  const swRows = Math.ceil(b.swatches.length / per)
  const h = PAD + 44 + (b.line ? 32 : 0) + 24
    + (picRows ? picRows * (picH + 34) + (picRows - 1) * GAP + GAP : 0)
    + (swRows ? swRows * (chip + 58) + (swRows - 1) * GAP + GAP : 0)
    + (b.palette.length ? 64 + GAP : 0) + noteLines.length * 26 + PAD
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = Math.ceil(h)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, canvas.height)
  let y = PAD
  ctx.fillStyle = ink; ctx.font = `700 36px ${family}`; ctx.textBaseline = 'top'
  ctx.fillText(b.title, PAD, y); y += 44
  if (b.line) { ctx.fillStyle = soft; ctx.font = `400 20px ${family}`; ctx.fillText(b.line, PAD, y, W - PAD * 2); y += 32 }
  y += 24
  pics.forEach(({ img, p }, i) => {
    const x = PAD + (i % 2) * (picW + GAP), top = y + Math.floor(i / 2) * (picH + 34 + GAP)
    ctx.fillStyle = well; ctx.fillRect(x, top, picW, picH)
    cover(ctx, img, x, top, picW, picH)
    ctx.fillStyle = soft; ctx.font = `400 16px ${family}`; ctx.fillText(p.caption, x, top + picH + 8, picW)
  })
  if (picRows) y += picRows * (picH + 34) + (picRows - 1) * GAP + GAP
  b.swatches.forEach((s, i) => {
    const x = PAD + (i % per) * (chip + GAP), top = y + Math.floor(i / per) * (chip + 58 + GAP)
    const photo = ownPics[i]
    if (photo) cover(ctx, photo, x, top, chip, chip)
    else if (s.pattern && typeof s.pattern === 'object') {
      const t = patternTile(s.pattern, s.hex, 64)
      const tile = document.createElement('canvas'); tile.width = t.width; tile.height = t.height
      tile.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(t.data), t.width, t.height), 0, 0)
      ctx.fillStyle = ctx.createPattern(tile, 'repeat') ?? s.hex; ctx.fillRect(x, top, chip, chip)
    } else { ctx.fillStyle = s.hex; ctx.fillRect(x, top, chip, chip) }
    ctx.fillStyle = ink; ctx.font = `600 16px ${family}`; ctx.fillText(s.name, x, top + chip + 8, chip)
    ctx.fillStyle = soft; ctx.font = `400 14px ${family}`; ctx.fillText(s.sub, x, top + chip + 30, chip)
  })
  if (swRows) y += swRows * (chip + 58) + (swRows - 1) * GAP + GAP
  if (b.palette.length) {
    const w = (W - PAD * 2) / b.palette.length
    b.palette.forEach((hex, i) => { ctx.fillStyle = hex; ctx.fillRect(PAD + i * w, y, Math.ceil(w), 64) })
    y += 64 + GAP
  }
  ctx.fillStyle = soft; ctx.font = `400 18px ${family}`
  for (const l of noteLines) { ctx.fillText(l, PAD, y); y += 26 }
  return canvas.toDataURL('image/jpeg', 0.88)
}
