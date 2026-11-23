/**
 * The Items block's sections as the print lays them out — which lines print where, under which section, and each section's sum — and
 * (S44F — NB-03) what a client's browser needs to draw them without the lines' prices the view never prints. Pure and client-safe: the
 * renderer (`components/templates/render/slices.tsx`) and the client projection (`lib/quotes/client-quote.ts`) read the SAME function, so the
 * sums the server works out for a client page land on exactly the sections the page draws.
 *
 * `sections()` moved here from slices.tsx unchanged (S44F) — a server module can't call a function from a 'use client' file. (S44I — M17) A
 * section that prints a word carries it (`Section.word`, `Area.word`) and its lines print no amounts (`Line.underWord`).
 */
import type { ItemsBlock, TemplateDesign } from './model'
import type { ClientView } from './client-view'
import type { DocData, DocItem } from './data'
import { afterContractIds, flattenItems, lineCostMinor, lineTotalMinor, printsWord, sectionWordOf, unitPriceMinor } from '@/lib/quotes/math'
import { printAsWord, UNLABELLED } from '@/lib/quotes/items-model'
import { isNoteHtml } from '@/lib/settings/types'
import { tradeNotePlain } from '@/lib/settings/trade-notes'   // (pending calls 2026-11-03, card c30)
import type { NotePlace } from '@/lib/quotes/section-note'   // (SN — Yash's INV-115)

/** (S44I — M17, UAT row 323) `underWord`: the line sits in a section that prints a word in place of its amount — it prints no amounts of its own
    (the section's band carries the word) and counts nowhere; `underWordText` is that word, for the client's phone cards. */
export type Line = DocItem & { noPrice: boolean; underWord?: boolean; underWordText?: string
  /** (UAT round 2026-11-01, wave A — his answer 2) a line hidden from the client that the print leaves out: it rides through the layout only to
      land in its section's sum, then leaves before anything is drawn — never printed, never a section of its own */
  ghost?: boolean
  /** (UAT round 2026-11-01 — item 4, rows 511 · 281; REG-3920) a sub-line: the line it prints under, unnumbered, aligned with that line's name —
      it counts in its section's sum as any line, never in its line's own amount */
  subOf?: string }
/** A run of lines under a label — a room under a trade, or (REG-558) a sub-section with its own note and highlight. (S44I — M17) `word`: the
    sub-section's own word in place of its amount. */
export type Area = { label: string; lines: Line[]; sub?: boolean; note?: string | null; noteHtml?: string | null; highlight?: string | null; word?: string | null }
export type Section = { id: string; label: string; note: string | null; noteHtml?: string | null; areas: Area[]; lines: Line[]; totalMinor: number; /** (REG-555, T-3) the word beside the sub-total */ subLabel?: string | null; highlight?: string | null
  /** (S44I — M17) the section's word, printed in its band's amount place — sub-totals on or off */ word?: string | null
  /** (UAT round 2026-11-01 — rows 519 · 546) Printed by room, the lines in no room: their trade as a plain heading (the room and sub-section
      names' style, no band) in their place — never an "Unassigned" band with the trade repeated under it. */
  plain?: boolean
  /** (Urban Home's sheet 2026-11-21 — UHD-154) The section's picture (its row's `thumb`, set from its ⋮): the quote's own section's, or — printed by
      trade, room or print group — the section the band is named after (the note's rule, `groupOf`). Absent = none. */
  picture?: string }

/**
 * (S44F — NB-03) The sums a client page prints, worked out on the server from the full lines: each section's sum (by `<block id>:<section id>`)
 * and each section printed as one line (by the section's id). With them, the client's browser gets no price the view doesn't print.
 */
export type PrintSums = { sections: Record<string, number>; rolled: Record<string, number> }

/**
 * (S44F — NB-01) A removed line the view prints: none while the quote hides its changes; since the last version, only what this version removed
 * (as always, REG-595); every version, all of them.
 */
export const showsRemoved = (l: { change?: string; history?: { removedIn?: number } }, view: Pick<ClientView, 'changes' | 'changesSince'>, version: number) =>
  l.change !== 'removed' || (view.changes && (view.changesSince === 'all' || !(l.history?.removedIn && l.history.removedIn < version)))

/** `tradeNotes` = the studio's note per trade (REG-617, parity Q-08); `inPlace` = the Optional price column prints: optional lines stay in their sections (Q-11).
    (S44T — call C1) `after` = the sections priced after the contract, in the quote's own sections whatever the table groups by.
    (S44F — NB-03) `sums` = the server's sums, for a client page whose lines came without the prices it never prints; (NB-01) `version` = the
    quote's version, for which removed lines print. */
export function sections(b: ItemsBlock, items: DocItem[], view: ClientView, tradeNotes: Record<string, string>, inPlace: boolean, sums?: PrintSums | null, version = 1): { main: Section[]; optional: Line[]; after: Section[] } {
  const groups = items.filter((i) => i.kind === 'group')
  const declinedGroups = new Set(groups.filter((g) => g.status === 'Declined').map((g) => g.id))
  const underDeclined = (i: DocItem): boolean => { let cur = i.parentId; const seen = new Set<string>(); while (cur && !seen.has(cur)) { if (declinedGroups.has(cur)) return true; seen.add(cur); cur = items.find((x) => x.id === cur)?.parentId ?? null } return false }
  /* (UAT round 2026-11-01, wave A — his answer 2 to QP1's Q-3: "a line whose price isn't printed, or a hidden line, counts in its section's sum,
     so sub-totals and the Summary add up to the total") A line hidden from the client that the print leaves out comes along as a `ghost`: it is
     placed exactly where it would print — so the server's sums and a client page's (which gets the hidden line's place, never its words) land
     on the same sections — counted in its section's sum, then taken out before anything is drawn. */
  const ghostOf = (i: DocItem) => i.visibility === 'hidden' && view.hiddenItems !== 'no-price'
  /* (UAT round 2026-11-01 — item 4) a sub-line belongs to its line: it prints under it, and goes where it goes — hidden with it, declined with it */
  const byIdAll = new Map(items.map((i) => [i.id, i]))
  const lineAbove = (i: DocItem) => { const p = i.parentId ? byIdAll.get(i.parentId) : undefined; return p && p.kind === 'item' ? p : null }
  const rawLines: Line[] = items
    .filter((i) => i.kind === 'item' && i.status !== 'Declined' && !underDeclined(i) && !(lineAbove(i) && lineAbove(i)!.status === 'Declined'))
    .filter((i) => showsRemoved(i, view, version) && !(i.change === 'removed' && b.removedLines === 'off'))   // (REG-595) the removed lines print only while the quote shows its changes · (S44F — NB-01) and which ones · (UAT round 2026-11-01, wave A — item 5) never where the template leaves them off
    .filter((i) => !ghostOf(i) || i.change !== 'removed')   // a hidden line a revision removed is in no sum
    .map((i): Line => {
      const above = lineAbove(i)
      const sub = above ? { subOf: above.id } : {}   // (item 4)
      const ghost = ghostOf(i) || (above && ghostOf(above)) ? { ghost: true } : {}
      /* (S44I — M17) a line in a section that prints a word: with the quote's own sections printed, the band says the word and the line no
         amount; filed by a label instead (the section isn't printed), the line carries the word itself */
      const sw = sectionWordOf(items, i)
      if (!sw) return { ...i, noPrice: i.visibility !== 'visible', ...ghost, ...sub }
      if (b.groupBy !== 'none') return { ...i, printAs: sw.printAs, printAsText: sw.printAsText, noPrice: i.visibility !== 'visible', ...ghost, ...sub }
      return { ...i, noPrice: true, underWord: true, underWordText: printAsWord(sw), ...ghost, ...sub }
    })
    /* (item 4) a sub-line whose line the print leaves out (removed and not shown) goes with it */
    .filter((l, _k, all) => !l.subOf || all.some((x) => x.id === l.subOf))
  /* (answer 2) What a line adds to its section's sum: every line the quote's total counts — its price printed or not (shown without its price,
     hidden from the client) — never one that prints a word, sits under a section's word, is optional or was removed by a revision. */
  const sumOf = (ls: Line[]) => ls.reduce((sum, l) => sum + (l.underWord || printsWord(l) || l.change === 'removed' || l.optional ? 0 : lineTotalMinor(l)), 0)
  /* (REG-585) A section that prints as one line: its lines fold into one priced line — the section's name, its description, its sum —
     at the section's own place; the studio keeps every line inside. A folded section inside a folded one folds with it. */
  /* (item 4) a line, then the sub-lines that print under it, in their order — wherever the line files */
  function withSubs(ls: Line[], pool: Line[]): Line[] { return ls.flatMap((l) => (l.subOf ? [] : [l, ...pool.filter((x) => x.subOf === l.id).sort((a, c) => a.position - c.position)])) }
  const parentOf = new Map(items.map((i) => [i.id, i.parentId ?? null]))
  const chain = (id: string): string[] => { const out: string[] = []; let cur = parentOf.get(id) ?? null; const seen = new Set<string>(); while (cur && !seen.has(cur)) { out.push(cur); seen.add(cur); cur = parentOf.get(cur) ?? null } return out }
  const rolled = groups.filter((g) => g.printOneLine && g.status !== 'Declined' && !underDeclined(g))
  const rolledIds = new Set(rolled.map((g) => g.id))
  const underRolled = (id: string) => chain(id).some((a) => rolledIds.has(a))
  const rollup = (g: DocItem): Line => {
    const under = rawLines.filter((l) => !l.optional && l.change !== 'removed' && chain(l.id).includes(g.id))
    /* (S44F — NB-03) a client page: the server's folded sum — its lines came without their prices · (wave A, answer 2) every line the total counts */
    const total = sums ? sums.rolled[g.id] ?? 0 : sumOf(under)
    const cost = sums ? 0 : under.reduce((s, l) => s + lineCostMinor(l), 0)
    /* (S44I — M17) a section printed as one line that prints a word: its one line prints the word */
    return { ...g, kind: 'item', qty: 1, unit: null, costMinor: cost, markupMinor: total - cost, discountPct: 0, gstPct: 9, visibility: 'visible', optional: false, printAs: printsWord(g) ? g.printAs : null, printAsText: printsWord(g) ? g.printAsText : null, noNumber: false, noPrice: false, thumb: null }   // (Urban Home's sheet 2026-11-21 — UHD-154) a section's picture never prints as its one line's photo
  }
  const lines: Line[] = [...rawLines.filter((l) => !underRolled(l.id)), ...rolled.filter((g) => !underRolled(g.id)).map(rollup)]
  /* (item 4) an optional sub-line stays under its line — "(optional, not in the total)" — never in the Optional works section; an optional line's
     sub-lines go with it (optional with it, rollUp) */
  const optLine = (l: Line) => !!l.subOf && !!lines.find((x) => x.id === l.subOf)?.optional
  const optional = inPlace ? [] : withSubs(lines.filter((l) => l.optional && !l.ghost && !l.subOf), lines)
  const afterIds = afterContractIds(items)   // (S44T — call C1) estimates print after the main items
  const pricedAll = lines.filter((l) => !l.optional || ((inPlace || (!!l.subOf && !optLine(l))) && view.optionalWorks))
  const priced = pricedAll.filter((l) => !afterIds.has(l.id)), pricedLater = pricedAll.filter((l) => afterIds.has(l.id))
  const byPos = (a: DocItem, c: DocItem) => a.position - c.position
  /* (S44T — UAT row 284) A bucket's lines in the grid's own order: by position alone, lines from two sections interleaved in one trade. */
  const gridAt = new Map(flattenItems(items).map((x, k) => [x.id, k]))
  const byGrid = (a: DocItem, c: DocItem) => (gridAt.get(a.id) ?? 0) - (gridAt.get(c.id) ?? 0)
  const groupOf = (label: string) => groups.find((g) => g.name.trim().toLowerCase() === label.trim().toLowerCase())
  /* (UHD-154) a picture is a top section's (a sub-section carries none — its ⋮ offers none, the server keeps none) */
  const topGroupOf = (label: string) => groups.find((g) => !g.parentId && g.name.trim().toLowerCase() === label.trim().toLowerCase())
  /* (REG-617, parity Q-08) A section with no note of its own prints its trade's note from Settings › Quotes › Trades. */
  /* (pending calls 2026-11-03 — card c30) a formatted trade note prints with its bold, lists and kit colours (`noteHtml`, cleaned at print as every
     rich text is); its plain words stand in `note`; a plain note prints as it always did */
  const tradeRaw = (label: string) => tradeNotes[label.trim().toLowerCase()] || null
  const tradeNote = (label: string) => { const n = tradeRaw(label); return n ? tradeNotePlain(n) : null }
  const tradeHtml = (label: string) => { const n = tradeRaw(label); return n && isNoteHtml(n) ? n : null }
  const ownNote = (g: DocItem | undefined) => !!g && !!((g.description ?? '').trim() || g.descriptionHtml)
  const noteOf = (label: string) => { if (!b.groupNotes) return null; const g = groupOf(label); return ownNote(g) ? g!.description ?? null : tradeNote(label) }
  let main: Section[] = []
  /* The quote's own sections, in order, from its top-level rows (`pool` = the lines that print there); `tag` keeps loose runs' ids apart. */
  const ownSections = (top: DocItem[], pool: Line[], tag: string): Section[] => {
    const out: Section[] = []
    let loose: Line[] = []
    const flushLoose = () => { if (loose.length) { out.push({ id: `${tag}-${out.length}`, label: '', note: null, areas: [], lines: loose, totalMinor: 0 }); loose = [] } }
    for (const t of top) {
      if (t.kind === 'group' && !t.printOneLine) {
        flushLoose(); if (t.status === 'Declined') continue
        // (REG-558) The section's rows in order: runs of its own lines, and each sub-section as an area with its lines.
        const kids = items.filter((i) => i.parentId === t.id).sort(byPos)
        const areas: Area[] = []
        const own: Line[] = []
        let run: Line[] = []
        const flushRun = () => { if (run.length) { areas.push({ label: '', lines: run }); run = [] } }
        for (const k of kids) {
          if (k.kind === 'group' && !k.printOneLine) { if (k.status === 'Declined') continue; flushRun(); const sl = withSubs(pool.filter((l) => l.parentId === k.id).sort(byPos), pool); if (sl.length) areas.push({ label: k.name, lines: sl, sub: true, note: b.groupNotes ? k.description : null, noteHtml: b.groupNotes ? k.descriptionHtml : null, highlight: k.highlight, word: printsWord(k) && !printsWord(t) ? printAsWord(k) : null }) }
          else { const l = pool.find((x) => x.id === k.id); if (l) for (const x of withSubs([l], pool)) { run.push(x); own.push(x) } }   // (item 4) its sub-lines under it
        }
        flushRun()
        const hasSubs = areas.some((a) => a.sub)
        const all = areas.flatMap((a) => a.lines)
        out.push({ id: t.id, label: t.name, note: b.groupNotes ? (ownNote(t) ? t.description : tradeNote(t.name)) : null, noteHtml: b.groupNotes ? (ownNote(t) ? t.descriptionHtml : tradeHtml(t.name)) : null, areas: hasSubs ? areas : [], lines: hasSubs ? all : own, totalMinor: 0, subLabel: printsWord(t) ? null : t.printAsText, highlight: t.highlight, word: printsWord(t) ? printAsWord(t) : null, ...(t.thumb ? { picture: t.thumb } : {}) })   // (UHD-154) its picture
      }
      else { const l = pool.find((x) => x.id === t.id); if (l) loose.push(...withSubs([l], pool)) }   // (item 4)
    }
    flushLoose()
    return out
  }
  if (b.groupBy === 'none') main = ownSections(items.filter((i) => !i.parentId && !afterIds.has(i.id)).sort(byPos), priced, 'loose')
  else {
    const field = b.groupBy
    const parentOf = (l: Line) => items.find((g) => g.id === l.parentId)
    const own = (l: Line) => l[field] ?? parentOf(l)?.[field] ?? null
    const labelOf = (l: Line) => own(l) ?? UNLABELLED[field]
    /* (UAT round 2026-11-01 — rows 519 · 546, Style ID's area-first quote; 1.0's "Lines with no area (Preliminaries, Aircon) stay as their own
       plain headings") Printed by room, a line in no room files under its trade — the line's, else its section's trade, else its section's
       name — as a plain heading in its place among the rooms (a line with none of the three prints in place with no heading). Keys keep a room
       and a trade of the same name apart. */
    const byTrade = field === 'room'
    const tradeOf = (l: Line) => l.category?.trim() || parentOf(l)?.category?.trim() || parentOf(l)?.name?.trim() || ''   // nothing to name it by: its lines print in place with no heading
    const keyOf0 = (l: Line) => (byTrade && !own(l) ? `t:${tradeOf(l)}` : `k:${labelOf(l)}`)
    /* (item 4) a sub-line files where its line files, right under it (the grid's order keeps them together) */
    const keyOf = (l: Line) => { const up = l.subOf ? priced.find((x) => x.id === l.subOf) : undefined; return keyOf0(up ?? l) }
    const ordered = [...priced].sort(byGrid)   // (S44T, row 284)
    const order: string[] = []
    for (const l of ordered) { const k = keyOf(l); if (!l.ghost && !order.includes(k)) order.push(k) }   // (wave A) a hidden line never opens a heading of its own
    // A label bucket that matches one of the quote's sections by name carries that section's note, sub-total label and highlight (REG-555 · REG-556).
    main = order.map((key, i) => { const label = key.slice(2); return { id: `sec-${i}`, label, note: noteOf(label), noteHtml: b.groupNotes ? (ownNote(groupOf(label)) ? groupOf(label)?.descriptionHtml ?? null : tradeHtml(label)) : null, areas: [], lines: ordered.filter((l) => keyOf(l) === key), totalMinor: 0, subLabel: groupOf(label)?.printAsText ?? null, highlight: groupOf(label)?.highlight ?? null, ...(key.startsWith('t:') ? { plain: true } : {}), ...(topGroupOf(label)?.thumb ? { picture: topGroupOf(label)!.thumb! } : {}) } })   // (UHD-154) the picture of the section it is named after
  }
  /* (S44T — call C1) The sections priced after the contract, in the grid's order — always the quote's own sections. */
  const after = afterIds.size ? ownSections(items.filter((i) => !i.parentId && afterIds.has(i.id)).sort(byPos), pricedLater, 'later') : []
  for (const s of [...main, ...after]) {
    const own = sumOf(s.lines)   // an optional line printed in place never counts (REG-492) · (wave A, answer 2) a line printed without its price, or hidden, does
    s.totalMinor = sums ? sums.sections[`${b.id}:${s.id}`] ?? 0 : own   // (S44F — NB-03) a client page: the server's sum
    /* (answer 2) counted, the hidden lines leave — a run or a sub-section of hidden lines only goes with them */
    if (s.lines.some((l) => l.ghost)) {
      s.lines = s.lines.filter((l) => !l.ghost)
      s.areas = s.areas.map((a) => ({ ...a, lines: a.lines.filter((l) => !l.ghost) })).filter((a) => a.lines.length)
      if (!s.areas.some((a) => a.sub)) s.areas = []
    }
    if (b.subGroupBy !== 'none' && !s.areas.length) {
      const f = b.subGroupBy
      /* (UAT round 2026-11-01 — item 4) a sub-line files under its line's room (or label), never one of its own */
      const valOf = (l: Line) => ((l.subOf ? s.lines.find((x) => x.id === l.subOf) ?? l : l)[f] ?? '')
      const order: string[] = []
      for (const l of s.lines) { const k = valOf(l); if (!order.includes(k)) order.push(k) }
      /* (UAT round 2026-11-01 — row 546, 1.0's "a subsection equal to its section no longer prints twice") a sub-heading that repeats its
         section's own name prints once — Aircon Works under AIRCON WORKS is one heading */
      const same = (x: string) => x.trim().toLowerCase() === s.label.trim().toLowerCase()
      s.areas = order.map((label) => ({ label: same(label) ? '' : label, lines: s.lines.filter((l) => valOf(l) === label) }))
    }
  }
  return { main: main.filter((s) => s.lines.length), optional, after: after.filter((s) => s.lines.length) }
}

/**
 * (Cut 9 2026-11-07 — 1.0's 04e01dea9 · 5e1f11ead · 84c2e2ca6) Whether a line prints empty money cells — no Unit price, no Amount, not the template's zero word. Whatever the
 * template says: a line with no quantity and no price, and a line carrying only an Optional figure. With the block's *A line with no quantity prints no price*: any line with
 * no quantity. A line that prints a word keeps its word, a line shown without its price keeps its mark, and a built-up line's quantity never decides anything (row 419).
 */
export function printsNoMoney(b: Pick<ItemsBlock, 'zeroQtyNoPrice'>, l: Pick<DocItem, 'qty' | 'costMinor' | 'markupMinor' | 'discountPct' | 'printAs' | 'parts' | 'optionalMinor'> & { noPrice?: boolean; rateE4?: number | null }): boolean {
  if (printsWord(l) || l.parts || l.noPrice) return false
  if (l.qty === 0 && (b.zeroQtyNoPrice || unitPriceMinor(l) === 0)) return true
  return typeof l.optionalMinor === 'number' && lineTotalMinor(l) === 0
}

/** The design's Items blocks that print, with their columns as the client view shows them. */
const printedItemsBlocks = (design: TemplateDesign) => design.blocks.filter((x): x is ItemsBlock => x.kind === 'items' && !x.hidden)
const inPlaceOf = (b: ItemsBlock, view: ClientView) => b.columns.some((c) => c.on && view.columns[c.key] !== false && c.key === 'optional')

/** (S44F — NB-03) The section sums and folded sums the print shows — from the full lines, on the server. */
export function printSums(design: TemplateDesign, data: DocData, view: ClientView): PrintSums {
  const out: PrintSums = { sections: {}, rolled: {} }
  const rolled = new Set(data.items.filter((i) => i.kind === 'group' && i.printOneLine).map((i) => i.id))
  for (const b of printedItemsBlocks(design)) {
    const { main, after, optional } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, inPlaceOf(b, view), null, data.quote.version)
    for (const s of [...main, ...after]) {
      out.sections[`${b.id}:${s.id}`] = s.totalMinor
      for (const l of s.lines) if (rolled.has(l.id)) out.rolled[l.id] = lineTotalMinor(l)
    }
    for (const l of optional) if (rolled.has(l.id)) out.rolled[l.id] = lineTotalMinor(l)
  }
  return out
}

/**
 * (S44F — NB-03) The lines whose own price the print shows: with *A price on every line*, every line it prints that isn't priced off (hidden
 * from the client, shown without a price) or printed as a word (FOC · Inclusive …), a removed line it strikes, an optional work it lists; with
 * *One amount per section* or *The total only*, none. A section printed as one line shows its folded sum, never its lines'.
 */
export function pricedLineIds(design: TemplateDesign, data: DocData, view: ClientView): Set<string> {
  const out = new Set<string>()
  if (view.amounts !== 'lines') return out
  for (const b of printedItemsBlocks(design)) {
    const { main, after, optional } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, inPlaceOf(b, view), null, data.quote.version)
    const listed = [...main, ...after].flatMap((s) => s.lines)
    if (b.optionalSection && view.optionalWorks) listed.push(...optional)
    for (const l of listed) if (l.kind === 'item' && !l.noPrice && !printsWord(l) && !printsNoMoney(b, l)) out.add(l.id)   // (Cut 9) a price the print leaves empty stays on the server too
  }
  return out
}

/**
 * (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) The lines whose Optional figure the print shows: the template's Optional column on, a price on every line, and the line printed with its
 * prices (a word's line too — the figure prints beside its word; never one hidden, shown without a price, or under a section's word). A figure a revision took off is struck there.
 */
export function optionalFigureIds(design: TemplateDesign, data: DocData, view: ClientView): Set<string> {
  const out = new Set<string>()
  if (view.amounts !== 'lines') return out
  for (const b of printedItemsBlocks(design)) {
    if (!inPlaceOf(b, view)) continue
    const { main, after } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, true, null, data.quote.version)
    for (const l of [...main, ...after].flatMap((s) => s.lines)) if (l.kind === 'item' && !l.noPrice && !l.underWord && ((l.optionalMinor ?? 0) > 0 || (l.was?.optionalMinor ?? 0) > 0 || (l.history?.first?.optionalMinor ?? 0) > 0)) out.add(l.id)
  }
  return out
}

/**
 * (SN — Yash's INV-115, REG-5082…) Where each section's OWN note stands on the paper, worked out by the print's own `sections()` — so the Items
 * table's mark and the Section note's snackbars never say a note prints when it doesn't. A section's note has a place when its section prints as
 * a section (the quote's own sections), as a sub-section's row, or as a trade / room / print-group band named after it (the band takes the note
 * of the first section of that name, `groupOf`). Read whether or not the section holds a note yet. An empty section in a template that prints
 * the quote's own sections counts as printing: it prints its note once it holds a line.
 */
export function sectionNotePlaces(design: TemplateDesign, data: DocData, view: ClientView): Record<string, NotePlace> {
  const groups = data.items.filter((i) => i.kind === 'group')
  const out: Record<string, NotePlace> = {}
  if (!groups.length) return out
  const blocks = printedItemsBlocks(design).filter((b) => b.groupNotes)
  if (!blocks.length) { for (const g of groups) out[g.id] = 'template'; return out }
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const slots = new Set<string>()
  for (const b of blocks) {
    const { main, after } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, inPlaceOf(b, view), null, data.quote.version)
    for (const s of [...main, ...after]) {
      if (groups.some((g) => g.id === s.id)) slots.add(s.id)
      else if (s.label) { const g = groups.find((x) => same(x.name, s.label)); if (g) slots.add(g.id) }
      for (const a of s.areas) if (a.sub) { const g = groups.find((x) => x.parentId === s.id && x.kind === 'group' && same(x.name, a.label)); if (g) slots.add(g.id) }
    }
  }
  const byId = new Map(data.items.map((i) => [i.id, i]))
  const chain = (g: DocItem) => { const up: DocItem[] = []; const seen = new Set<string>(); let cur: DocItem | undefined = g; while (cur && !seen.has(cur.id)) { up.push(cur); seen.add(cur.id); cur = cur.parentId ? byId.get(cur.parentId) : undefined } return up }
  const holdsLines = (g: DocItem) => data.items.some((i) => i.kind === 'item' && chain(i).some((x) => x.id === g.id))
  const ownSections = blocks.some((b) => b.groupBy === 'none')
  for (const g of groups) {
    if (slots.has(g.id)) { out[g.id] = 'prints'; continue }
    const up = chain(g)
    if (up.some((x) => x.printOneLine)) out[g.id] = 'one-line'
    else if (up.some((x) => x.status === 'Declined')) out[g.id] = 'declined'
    else if (ownSections) out[g.id] = holdsLines(g) ? 'no-lines' : 'prints'   // the quote's own sections print — one with lines and no place prints none of them (hidden, optional, declined)
    else out[g.id] = blocks[0]!.groupBy as 'category' | 'room' | 'section'
  }
  return out
}

/** (Urban Home's sheet 2026-11-21 — UHD-154) Where a section's picture stands on the paper — the note's places, read for pictures: it prints beside the
    section's lines (`prints`), the template prints no section pictures (`template`), or why else it stays off (one line · declined · none of its
    lines prints in it · the template files the lines by trade / room / print group and no band is named after the section). */
export type PicturePlace = NotePlace

/**
 * (UHD-154) Where each top section's picture stands, worked out by the print's own `sections()` — so the Items table's mark and the picture's
 * snackbar never say it prints when it doesn't. A picture has a place where its section prints as a section of the quote, or where a trade /
 * room / print-group band is named after it (`groupOf`, as a note). An empty section in a template that prints the quote's own sections counts as
 * printing: it prints its picture once it holds a line. Sub-sections carry no picture and are left out.
 */
export function sectionPicturePlaces(design: TemplateDesign, data: DocData, view: ClientView): Record<string, PicturePlace> {
  const tops = data.items.filter((i) => i.kind === 'group' && !i.parentId)
  const out: Record<string, PicturePlace> = {}
  if (!tops.length) return out
  const blocks = printedItemsBlocks(design).filter((b) => b.sectionPictures !== 'off')
  if (!blocks.length) { for (const g of tops) out[g.id] = 'template'; return out }
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const slots = new Set<string>()
  for (const b of blocks) {
    const { main, after } = sections(b, data.items, view, data.studio.tradeNotes ?? {}, inPlaceOf(b, view), null, data.quote.version)
    for (const s of [...main, ...after]) {
      if (tops.some((g) => g.id === s.id)) slots.add(s.id)
      else if (s.label) { const g = tops.find((x) => same(x.name, s.label)); if (g) slots.add(g.id) }
    }
  }
  const byId = new Map(data.items.map((i) => [i.id, i]))
  const holdsLines = (g: DocItem) => data.items.some((i) => { if (i.kind !== 'item') return false; let cur: DocItem | undefined = i; const seen = new Set<string>(); while (cur && !seen.has(cur.id)) { if (cur.id === g.id) return true; seen.add(cur.id); cur = cur.parentId ? byId.get(cur.parentId) : undefined } return false })
  const ownSections = blocks.some((b) => b.groupBy === 'none')
  for (const g of tops) {
    if (slots.has(g.id)) out[g.id] = 'prints'
    else if (g.printOneLine) out[g.id] = 'one-line'
    else if (g.status === 'Declined') out[g.id] = 'declined'
    else if (ownSections) out[g.id] = holdsLines(g) ? 'no-lines' : 'prints'
    else out[g.id] = blocks[0]!.groupBy as 'category' | 'room' | 'section'
  }
  return out
}
