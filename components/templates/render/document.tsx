'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BLOCK_LABEL, isCanvas, mm, mergeBrand, PAPER_MM, resolveColor, WATERMARK_OPACITY, type BrandKit, type CanvasBlock, type TemplateDesign } from '@/lib/templates/model'
import { fieldValues } from '@/lib/templates/fields'
import { clientViewFromDesign, type ClientView } from '@/lib/templates/client-view'
import { docLetterhead, docTotals, type DocData } from '@/lib/templates/data'
import { CanvasView, type Interactive, type RenderCtx } from './canvas'
import { StudioFontFaces } from './studio-font-faces'
import { buildSlices, PhotoTap, type PageCtx, type PhotoPick, type Slice, type TableExtras } from './slices'
import styles from './document.module.css'
import { withSampleRevision } from '@/lib/templates/sample-revision'   // (UAT round 2026-11-01, wave A — item 5)

export type Paginated = { pages: number; pageOfBlock: Record<string, number> }
export type DocumentProps = {
  design: TemplateDesign
  /** The studio's kit; the design's overrides are merged here. */
  brand: BrandKit
  data: DocData
  view?: ClientView
  zoom?: number
  interactive?: Interactive
  onPaginated?: (info: Paginated) => void
  firstPageOnly?: boolean
  watermark?: string | null
  /** Print: pages at 1:1, no shadows, one per sheet (the preview's Download PDF). */
  print?: boolean
  /** "Recreate from my current quote" (REG-491): the uploaded image drawn under the first page to match against. */
  underlay?: { src: string; opacity: number } | null
  className?: string
  /** (UAT round 2026-11-01 — row 518) A client's page: a line's photo opens larger — what a press does. Unset = the photos are pictures only. */
  onPhoto?: (p: PhotoPick) => void
}

/** `contFor` (UAT round 2026-11-01 — row 540): the section whose heading this page reprints at its top — its table and its group key. */
type PagePlan = { cover: boolean; slices: number[]; fillers: number; fillTable: string | null; pageTotalMinor: number; pageTotalTable: string | null; headFor: string | null; contFor?: { table: string; group: string } | null
  /** (Urban Home's sheet 2026-11-21 — UHD-154) room left after a slice (by its index) so the row after a section picture's rows starts below it */
  gaps?: Record<number, number> }

const NO_SPLIT: ReadonlySet<string> = new Set()
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) }

/** Which body pages a header / footer canvas draws on. `first` / `not-first` count body pages (the cover is its own canvas). */
const shows = (c: CanvasBlock, bodyIndex: number) => (c.repeat === 'every' ? true : c.repeat === 'first' ? bodyIndex === 0 : bodyIndex > 0)

function plan(slices: Slice[], heights: Record<string, number>, tables: Record<string, TableExtras>, opts: { bodyH: (bodyIndex: number) => number; hasCover: boolean }): PagePlan[] {
  const pages: PagePlan[] = []
  if (opts.hasCover) pages.push({ cover: true, slices: [], fillers: 0, fillTable: null, pageTotalMinor: 0, pageTotalTable: null, headFor: null })
  let bodyIndex = 0
  let cur: PagePlan = { cover: false, slices: [], fillers: 0, fillTable: null, pageTotalMinor: 0, pageTotalTable: null, headFor: null }
  let used = 0
  const h = (k: string) => heights[k] ?? 0
  const avail = () => opts.bodyH(bodyIndex)
  const reserve = () => { const t = cur.slices.map((i) => slices[i]!.tableId).find((x) => x && tables[x]?.pageTotals); return t ? h(`pagetotal:${t}`) : 0 }
  /* (UHD-154) A section's picture hangs down beside its section's rows from the row that holds it (`pictureH`): while its rows (`picRun`) last the
     page counts them as always; when they end before the picture does, the room it still takes is left after the last of them — so the sum row,
     the next section or the page's total starts below it. A page that ends inside the run ends the picture there (it was placed only where it
     fits whole). Without a picture nothing here runs. */
  let run: { id: string; left: number } | null = null
  const closeRun = () => {
    if (run && run.left > 0 && cur.slices.length) {
      const last = cur.slices[cur.slices.length - 1]!
      const gap = Math.min(run.left, Math.max(0, avail() - reserve() - used))
      if (gap > 0) {
        cur.gaps = { ...cur.gaps, [last]: (cur.gaps?.[last] ?? 0) + gap }; used += gap
        if (cur.fillTable) { const fh = h(`filler:${cur.fillTable}`); cur.fillers = fh > 0 ? Math.max(0, Math.floor((avail() - reserve() - used) / fh)) : 0 }
      }
    }
    run = null
  }
  const newPage = () => { closeRun(); pages.push(cur); bodyIndex += 1; cur = { cover: false, slices: [], fillers: 0, fillTable: null, pageTotalMinor: 0, pageTotalTable: null, headFor: null }; used = 0 }
  /* a slice's height as the page must find room for it: (UHD-154) a picture's row takes the picture's height when that is taller */
  const tall = (j: number) => Math.max(h(slices[j]!.key), slices[j]!.pictureH ?? 0)
  const groupHeight = (from: number) => {
    const g = slices[from]!.groupKey
    let sum = 0, left = 0, runId: string | null = null
    for (let j = from; j < slices.length && slices[j]!.groupKey === g; j++) {
      const x = slices[j]!, hx = h(x.key)
      if (runId && x.picRun !== runId) { sum += Math.max(0, left); runId = null; left = 0 }   // (UHD-154) the rows after a picture start below it
      sum += hx
      if (x.pictureH) { runId = x.picRun ?? x.key; left = x.pictureH - hx } else if (runId) left -= hx
    }
    return sum + (runId ? Math.max(0, left) : 0)
  }
  /* (UAT round 2026-11-01 — row 540) A section already begun on an earlier page reprints its heading at the top of the next one — never a page
     that opens on lines with no heading over them. `begun` = the sections a page has started, by table and group. */
  const begun = new Set<string>()
  const contOf = (s: Slice) => (s.tableId && !s.isHead && !s.groupStart && s.groupKey && tables[s.tableId]?.cont?.[s.groupKey] !== undefined && begun.has(`${s.tableId}|${s.groupKey}`) ? { table: s.tableId, group: s.groupKey } : null)
  const contH = (c: { table: string; group: string } | null) => (c ? h(`cont:${c.table}:${c.group}`) : 0)
  for (let i = 0; i < slices.length; i++) {
    const s = slices[i]!
    const sh = h(s.key)
    if (run && s.picRun !== run.id) closeRun()   // (UHD-154) this row isn't beside the picture: it starts below it
    if (s.breakBefore && cur.slices.length) newPage()
    const headExtra = s.tableId && !s.isHead && cur.slices.length === 0 ? h(`head:${s.tableId}`) + contH(contOf(s)) : 0
    const tableReserve = s.tableId && tables[s.tableId]?.pageTotals ? h(`pagetotal:${s.tableId}`) : reserve()
    const fits = (extra: number) => used + headExtra + extra <= avail() - tableReserve
    if (s.groupStart && s.tableId && tables[s.tableId]?.keepGroups && cur.slices.length) { const gh = groupHeight(i); if (!fits(gh) && gh <= avail() - tableReserve) newPage() }
    if (!fits(sh) && cur.slices.length) newPage()
    if (s.pictureH && cur.slices.length && !fits(Math.max(sh, s.pictureH)) && s.pictureH <= avail() - tableReserve) newPage()   // (UHD-154) the picture whole on its page
    if (s.keepWithNext && i + 1 < slices.length && cur.slices.length && !fits(sh + tall(i + 1))) newPage()
    if (cur.slices.length === 0 && s.tableId && !s.isHead) { cur.headFor = s.tableId; cur.contFor = contOf(s) }
    cur.slices.push(i)
    used += sh + (cur.slices.length === 1 && s.tableId && !s.isHead ? h(`head:${s.tableId}`) + contH(cur.contFor ?? null) : 0)
    if (s.tableId && s.groupKey) begun.add(`${s.tableId}|${s.groupKey}`)
    if (s.pictureH) run = { id: s.picRun ?? s.key, left: s.pictureH - sh }   // (UHD-154) the picture's height still to come below this row
    else if (run) run.left -= sh
    if (s.amountMinor) cur.pageTotalMinor += s.amountMinor
    if (s.tableId && tables[s.tableId]?.pageTotals) cur.pageTotalTable = s.tableId
    if (s.tableId && tables[s.tableId]?.fillPage) { cur.fillTable = s.tableId; const fh = h(`filler:${s.tableId}`); cur.fillers = fh > 0 ? Math.max(0, Math.floor((avail() - tableReserve - used) / fh)) : 0 }
    else { cur.fillTable = null; cur.fillers = 0 }
  }
  closeRun()
  if (cur.slices.length || pages.length === 0) pages.push(cur)
  return pages
}

/**
 * The document (REG-486): a template's design laid over one quote's data, paginated live. Every flow block becomes slices,
 * the slices are measured once in a hidden box the width of the page body, then packed page by page under the header
 * and over the footer canvases; the cover is its own page. `interactive` turns on selection, dragging and inline text.
 */
export function TemplateDocument({ design, brand: studioBrand, data, view, zoom = 1, interactive, onPaginated, firstPageOnly, watermark, print, underlay, className, onPhoto }: DocumentProps) {
  // (REG-618, parity Q-26) A quote raised under another issuing entity prints that entity's logo wherever the template places the brand logo.
  // (pending modules S11 — card held:quote-templates) …and its accent colour wherever the template uses the kit's Accent — a template that
  // sets its own Accent keeps it, as 1.0's explicit theme colours did; the studio's own quotes keep the kit's.
  const head = useMemo(() => docLetterhead(data), [data])
  const entityLogo = head.logo, entityAccent = head.accent
  const brand = useMemo(() => {
    const base = entityAccent ? { ...studioBrand, colors: { ...studioBrand.colors, accent: entityAccent } } : studioBrand
    const b = mergeBrand(base, design.brand)
    return entityLogo ? { ...b, logo: entityLogo } : b
  }, [studioBrand, design.brand, entityLogo, entityAccent])
  const paper = PAPER_MM[design.page.paper]
  const m = design.page.margins
  const pageW = mm(paper.w), pageH = mm(paper.h)
  const bodyW = mm(paper.w - m.left - m.right)
  const totals = useMemo(() => docTotals(data), [data])
  const baseValues = useMemo(() => fieldValues(data, totals, undefined, design.page.dateFormat), [data, totals, design.page.dateFormat])   // (REG-592) dates as the page says
  const cv = useMemo(() => view ?? clientViewFromDesign(design), [view, design])
  const ctx: RenderCtx = useMemo(() => ({ brand, data, values: baseValues, interactive }), [brand, data, baseValues, interactive])
  /* (S44T — UAT row 293) The lines measured taller than a page: each prints its description across slices, so a page breaks inside it and no
     word is cut off by the page's edge. It only grows — a line once split stays split while the document is open. */
  const [measured, setMeasured] = useState<{ sig: string; heights: Record<string, number>; split: ReadonlySet<string> } | null>(null)
  const split = measured?.split ?? NO_SPLIT
  const built = useMemo(() => buildSlices(design, ctx, cv, totals, split), [design, ctx, cv, totals, split])
  const header = design.blocks.find((b): b is CanvasBlock => b.kind === 'header' && !b.hidden)
  const footer = design.blocks.find((b): b is CanvasBlock => b.kind === 'footer' && !b.hidden)
  const cover = design.blocks.find((b): b is CanvasBlock => b.kind === 'cover' && !b.hidden)

  // Measure once per signature: the slices, the table extras, at the body width, in the document's own fonts.
  /* (pending modules S11) The document fonts are self-hosted and load the first time a page sets text in them — after the first measure. Each
     finished load (a face the page asked for, an upload) measures again, so the pages are packed in the face that prints. */
  const [fontsTick, setFontsTick] = useState(0)
  useEffect(() => {
    const fs = typeof document !== 'undefined' ? document.fonts : undefined
    if (!fs) return
    let on = true
    const bump = () => { if (on) setFontsTick((t) => t + 1) }
    void fs.ready.then(bump)
    fs.addEventListener?.('loadingdone', bump)
    return () => { on = false; fs.removeEventListener?.('loadingdone', bump) }
  }, [])
  const fontsReady = fontsTick > 0
  // The signature covers what a slice's height depends on — the flow blocks, the brand, the page, the view, the data — so a
  // header element dragged across its canvas never re-measures, and the pages keep the last measurement while a new one lands.
  const flow = useMemo(() => design.blocks.filter((b) => !isCanvas(b)), [design.blocks])
  const sig = useMemo(() => hash(JSON.stringify({ b: flow, br: [design.brand, studioBrand], p: design.page, v: cv, n: data.items.length, q: data.quote.number, t: totals.totalMinor, w: bodyW, f: fontsTick, k: built.slices.map((s) => s.key) })), [flow, design.brand, studioBrand, design.page, cv, data.items.length, data.quote.number, totals.totalMinor, bodyW, fontsTick, built.slices])
  const measureRef = useRef<HTMLDivElement>(null)
  const measuring = measured?.sig !== sig
  /* The least room a page body gives (with the header and the footer it draws) — a slice taller than this can never print whole. */
  const hdrMin = header ? mm(header.height) : 0, ftrMin = footer ? mm(footer.height) : 0
  const roomMin = pageH - mm(m.top) - mm(m.bottom) - hdrMin - ftrMin
  useLayoutEffect(() => {
    if (!measuring || !measureRef.current) return
    const heights: Record<string, number> = {}
    for (const el of measureRef.current.querySelectorAll<HTMLElement>('[data-k]')) heights[el.dataset.k!] = el.getBoundingClientRect().height
    const tall = built.slices.filter((s) => s.splitLine && (heights[s.key] ?? 0) + (s.tableId ? heights[`head:${s.tableId}`] ?? 0 : 0) > roomMin).map((s) => s.splitLine!)
    setMeasured({ sig, heights, split: tall.some((id) => !split.has(id)) ? new Set([...split, ...tall]) : split })
  }, [measuring, sig, built.slices, roomMin, split])
  const heights = measured?.heights ?? {}
  /* (REG-569) A header or footer whose content outgrows its set height takes the room it needs; the body starts under the header's real
     bottom and stops above the footer's real top, so nothing on a canvas ever prints over the letter. */
  const [canvasH, setCanvasH] = useState<Record<string, number>>({})
  const onCanvasMeasure = useCallback((id: string, px: number) => setCanvasH((c) => (Math.abs((c[id] ?? 0) - px) < 0.5 ? c : { ...c, [id]: px })), [])
  const hdrH = header ? Math.max(mm(header.height), canvasH[header.id] ?? 0) : 0
  const ftrH = footer ? Math.max(mm(footer.height), canvasH[footer.id] ?? 0) : 0
  const measureKey = `${fontsReady ? `f${fontsTick}` : ''}${zoom}`

  const bodyH = (bodyIndex: number) => pageH - mm(m.top) - mm(m.bottom) - (header && shows(header, bodyIndex) ? hdrH : 0) - (footer && shows(footer, bodyIndex) ? ftrH : 0)
  const pages = useMemo(() => (measured ? plan(built.slices, heights, built.tables, { bodyH, hasCover: !!cover }) : []), [measured, built, heights, cover, header, footer, pageH, m.top, m.bottom, hdrH, ftrH])   // eslint-disable-line react-hooks/exhaustive-deps
  const pageTotals = pages.filter((p) => !p.cover).map((p) => p.pageTotalMinor)
  const onPaginatedRef = useRef(onPaginated); useEffect(() => { onPaginatedRef.current = onPaginated })
  useEffect(() => {
    if (measuring) return
    const pageOfBlock: Record<string, number> = {}
    pages.forEach((p, i) => { for (const si of p.slices) { const b = built.slices[si]!.blockId; if (pageOfBlock[b] === undefined) pageOfBlock[b] = i } })
    if (cover) pageOfBlock[cover.id] = 0
    onPaginatedRef.current?.({ pages: pages.length, pageOfBlock })
  }, [pages, built.slices, measuring, cover])

  const dummyCtx: PageCtx = { page: 1, pages: 1, pageTotalMinor: 0, pageTotals: [] }
  const renderNode = (s: Slice, pc: PageCtx) => (typeof s.node === 'function' ? s.node(pc) : s.node)
  const sliceEl = (s: Slice, pc: PageCtx) => (
    <div key={s.key} className={styles.slice} style={{ paddingTop: s.padTop, paddingBottom: s.padBottom }}>{renderNode(s, pc)}</div>
  )
  /* A page's slices grouped by block, so one block draws one selection outline however many rows it has on the page. */
  const groups = (p: PagePlan, pc: PageCtx) => {
    const out: { blockId: string; nodes: ReactNode[] }[] = []
    const add = (blockId: string, node: ReactNode) => { const last = out[out.length - 1]; if (last && last.blockId === blockId) last.nodes.push(node); else out.push({ blockId, nodes: [node] }) }
    if (p.headFor && built.tables[p.headFor]) add(p.headFor, <div key="head" className={styles.slice}>{built.tables[p.headFor]!.head}</div>)
    if (p.contFor) { const c = built.tables[p.contFor.table]?.cont?.[p.contFor.group]; if (c !== undefined) add(p.contFor.table, <div key="cont" className={styles.slice} data-cont>{c}</div>) }   // (UAT row 540)
    for (const si of p.slices) {
      const s = built.slices[si]!; add(s.blockId, sliceEl(s, pc))
      const gap = p.gaps?.[si]
      if (gap) add(s.blockId, <div key={`${s.key}:gap`} className={styles.slice} style={{ height: gap }} data-picture-gap aria-hidden />)   // (UHD-154) the room a section's picture still takes
    }
    if (p.fillTable && p.fillers > 0) for (let k = 0; k < p.fillers; k++) add(p.fillTable, <div key={`f${k}`} className={styles.slice} aria-hidden>{built.tables[p.fillTable]!.filler}</div>)
    if (p.pageTotalTable && built.tables[p.pageTotalTable]?.pageTotals) add(p.pageTotalTable, <div key="pt" className={styles.slice}>{built.tables[p.pageTotalTable]!.pageTotal(pc)}</div>)
    return out.map((g, i) => {
      const selected = interactive?.selected?.blockId === g.blockId && !interactive.selected.elementId
      const kind = design.blocks.find((b) => b.id === g.blockId)?.kind
      return (
        <div key={`${g.blockId}-${i}`} className={styles.blockGroup} data-block-id={g.blockId} data-selected={selected || undefined}
             /* (REG-542) each block is a keyboard stop: Tab reaches it, Enter selects it */
             role={interactive ? 'group' : undefined} tabIndex={interactive ? 0 : undefined} aria-label={interactive && kind ? BLOCK_LABEL[kind] : undefined}
             onKeyDown={interactive ? (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); interactive.onSelect({ blockId: g.blockId }) } } : undefined}
             onPointerDown={interactive ? (e) => { e.stopPropagation(); interactive.onSelect({ blockId: g.blockId }) } : undefined}>
          {g.nodes}
        </div>
      )
    })
  }
  const pageStyle: CSSProperties = { width: pageW, height: pageH, color: resolveColor('ink', brand) }
  const shown = firstPageOnly ? pages.slice(0, 1) : pages
  const wm = watermark ?? (design.page.watermark || null)
  const bodyIndexOf: number[] = []; { let n = -1; for (const p of shown) { if (!p.cover) n += 1; bodyIndexOf.push(n) } }

  return (
    <PhotoTap.Provider value={interactive || print ? null : onPhoto ?? null}>   {/* (UAT row 518) never on the editor's page or the print */}
    <div className={`${styles.doc}${className ? ` ${className}` : ''}`} data-print={print || undefined} style={{ ['--body-w' as string]: `${bodyW}px` }}>
      <StudioFontFaces faces={studioBrand.faces} />
      {measuring ? (
        <div ref={measureRef} className={styles.measure} style={{ width: bodyW }} aria-hidden>
          {built.slices.map((s) => <div key={s.key} data-k={s.key} className={styles.slice} style={{ paddingTop: s.padTop, paddingBottom: s.padBottom }}>{renderNode(s, dummyCtx)}</div>)}
          {Object.entries(built.tables).map(([tid, t]) => (
            <div key={tid}>
              <div data-k={`head:${tid}`}>{t.head}</div>
              <div data-k={`filler:${tid}`}>{t.filler}</div>
              <div data-k={`pagetotal:${tid}`}>{t.pageTotal(dummyCtx)}</div>
              {Object.entries(t.cont ?? {}).map(([g, node]) => <div key={`cont-${g}`} data-k={`cont:${tid}:${g}`}>{node}</div>)}   {/* (UAT row 540) */}
            </div>
          ))}
        </div>
      ) : null}
      <div className={styles.pages} style={{ zoom }} onPointerDown={interactive ? () => interactive.onSelect(null) : undefined}
           /* (S44G — NB-08) on the editor's page a link in the words only selects its block — it never opens while the template is being made */
           onClickCapture={interactive ? (e) => { if ((e.target as Element).closest?.('a[href]')) e.preventDefault() } : undefined}>
        {shown.map((p, i) => {
          const bodyIndex = bodyIndexOf[i] ?? 0
          const pc: PageCtx = { page: i + 1, pages: pages.length, pageTotalMinor: p.pageTotalMinor, pageTotals }
          const values = { ...baseValues, page: String(pc.page), pages: String(pc.pages) }
          const pctx: RenderCtx = { ...ctx, values }
          const showHead = !p.cover && header && shows(header, bodyIndex)
          const showFoot = !p.cover && footer && shows(footer, bodyIndex)
          const bodyTop = mm(m.top) + (showHead ? hdrH : 0)
          const last = i === pages.length - 1
          return (
            <div key={i} className={styles.page} style={pageStyle} data-page={i + 1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {underlay && i === 0 ? <img className={styles.underlay} src={underlay.src} alt="" style={{ opacity: underlay.opacity }} /> : null}
              {p.cover && cover ? (
                <div className={styles.cover}><CanvasView block={cover} ctx={pctx} width={paper.w} height={pageH} measureKey={measureKey} /></div>
              ) : (
                <>
                  {showHead ? <div className={styles.hdr} style={{ top: mm(m.top), left: mm(m.left) }}><CanvasView block={header} ctx={pctx} width={paper.w - m.left - m.right} height={hdrH} onMeasure={onCanvasMeasure} measureKey={measureKey} /></div> : null}
                  <div className={styles.body} style={{ top: bodyTop, left: mm(m.left), width: bodyW, height: bodyH(bodyIndex) }}>
                    {groups(p, pc)}
                  </div>
                  {showFoot ? <div className={styles.ftr} style={{ bottom: mm(m.bottom), left: mm(m.left) }}><CanvasView block={footer} ctx={pctx} width={paper.w - m.left - m.right} height={ftrH} onMeasure={onCanvasMeasure} measureKey={measureKey} /></div> : null}
                </>
              )}
              {wm ? <div className={styles.watermark} aria-hidden style={watermark ? undefined : { color: `rgba(20, 18, 31, ${(design.page.watermarkOpacity ?? WATERMARK_OPACITY) / 100})` }}>{wm}</div> : null}
              {last && cv.branding && !p.cover ? <div className={styles.powered} style={{ bottom: Math.max(2, mm(m.bottom) / 2 - 6), right: mm(m.right) }}>Powered by OpenMaison</div> : null}
            </div>
          )
        })}
        {measured && pages.length === 0 ? <div className={styles.page} style={pageStyle} /> : null}
      </div>
    </div>
    </PhotoTap.Provider>
  )
}

/** A template's first page at a small size — the gallery card and the Create Quote tile. */
export function TemplateThumb({ design, brand, data, width = 160 }: { design: TemplateDesign; brand: BrandKit; data: DocData; width?: number }) {
  const paper = PAPER_MM[design.page.paper]
  const zoom = width / mm(paper.w)
  const shown = useMemo(() => withSampleRevision(data, design), [data, design])   // (UAT round 2026-11-01, wave A — item 5) a template's revision look shows on its thumb; Words leaves the sample as it was
  return (
    <div className={styles.thumb} style={{ width, height: Math.round(mm(paper.h) * zoom) }} aria-hidden>
      <TemplateDocument design={design} brand={brand} data={shown} zoom={zoom} firstPageOnly />   {/* (UAT round 2026-11-01, wave A — item 5) a template's revision look shows on its thumb; Words leaves the sample as it was */}
    </div>
  )
}

export type { ReactNode }
