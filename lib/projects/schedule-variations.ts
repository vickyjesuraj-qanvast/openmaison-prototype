/**
 * (UAT round 4 2026-11-02, row 559 — Style ID: "Project planning is their biggest pain … VOs (both additions and deductions) are not being
 * reflected in the project plan and are getting omitted") What an approved variation order does to the WORK the schedule plans — pure and
 * client-safe, so the Start card, the Rebuild dialog and the variation order's dialog draw what the server writes.
 *
 * - **A line a variation order adds** is new work of its trade; **a line it takes out** — a credit that omits a signed line (`omits_id`, the
 *   Money tab's omit picker) or a line priced below zero ("Study built-in wardrobe — omitted", qty −1) — is work no longer done.
 * - **The contract's work** (`contractWork`) = the signed quote's lines, less what every approved order takes out (the omitted line itself, else
 *   the line of the same stage whose name reads most like it), plus what they add, each marked with its order. Maison AI's draft and Rebuild
 *   read this — an added line joins its stage, an omitted one leaves it, the days follow; a stage whose lines are all omitted drops out.
 * - **The order's own work** (`orderWork`): what it adds and takes out, the stage it is mostly about (by amount), and its days — its own
 *   (General info's "Adds days to the schedule"), else an estimate from its lines (Maison AI's sizes, `daysForLines`).
 *
 * INVENTED COPY (REG-4420…): the words below.
 */
import { daysForLines, stageOfLine, type AiLine } from './schedule-ai'
import { PHASES } from './schedule-phases'
import type { Milestone } from './schedule-model'

/** A variation order's line as the schedule reads it. `unitMinor` = cost + markup (a line's price before its discount and GST). */
export type VoLine = { id: string; name: string; trade: string | null; section: string | null; qty: number; unitMinor: number; omitsId: string | null }
/** An approved order with its lines. */
export type VoOrder = { id: string; number: string; title: string; days: number | null; lines: VoLine[] }

export const takesOut = (l: Pick<VoLine, 'omitsId' | 'qty' | 'unitMinor'>) => !!l.omitsId || l.qty * l.unitMinor < 0
const asLine = (l: VoLine, from: string): AiLine => ({ trade: l.trade, name: l.name.replace(/\s*[—–-]\s*omitted\s*$/i, '').trim() || l.name, section: l.section, from })

const wordsOf = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !['the', 'and', 'with', 'for', 'omitted'].includes(w)))
const likeness = (a: string, b: string) => { const x = wordsOf(a), y = wordsOf(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n }

/** The signed quote's lines, less what the approved orders take out, plus what they add — in the quote's order, the orders' lines after. */
export function contractWork(signed: (AiLine & { id?: string })[], orders: readonly VoOrder[]): AiLine[] {
  const left = signed.map((l) => ({ ...l }))
  const added: AiLine[] = []
  for (const o of orders) {
    for (const l of o.lines) {
      if (!takesOut(l)) { added.push(asLine(l, o.number)); continue }
      /* the omitted line itself — else the signed line of its stage whose name reads most like it (the order's own words) */
      let at = l.omitsId ? left.findIndex((x) => x.id === l.omitsId) : -1
      if (at < 0) {
        const stage = stageOfLine(asLine(l, o.number))
        let best = -1, score = -1
        left.forEach((x, i) => { if (stage && stageOfLine(x) === stage) { const s = likeness(x.name, l.name); if (s > score) { score = s; best = i } } })
        at = best
      }
      if (at >= 0) left.splice(at, 1)
    }
  }
  return [...left, ...added]
}

export type OrderWork = {
  added: AiLine[]
  omitted: AiLine[]
  /** The stage the order is mostly about (by amount; the added work first) — the milestone its work goes after. */
  stage: string | null
  /** The order's own days, else an estimate from its added lines (at least 1 while it adds any). */
  days: number
  /** Whether `days` is the order's own (General info) or the estimate. */
  own: boolean
  /** The days its omitted lines took — what a deduction offers to take off its stage. */
  less: number
  /** The stage its omitted lines leave — the milestone a deduction runs shorter. */
  lessStage: string | null
  /** "2 carpentry lines and 1 electrical & plumbing line" — what it adds, in words. */
  words: string
  /** "1 electrical & plumbing line" — what it takes out, in words. */
  lessWords: string
}
const STAGE_WORD: Record<string, string> = { hacking: 'hacking', masonry: 'tiling & wet-works', services: 'electrical & plumbing', carpentry: 'carpentry', installation: 'installation', painting: 'painting' }
const linesWord = (n: number, what: string) => `${n} ${what} line${n === 1 ? '' : 's'}`
export function stageWords(lines: AiLine[]): string {
  const by = new Map<string, number>()
  for (const l of lines) { const k = stageOfLine(l) ?? 'other'; by.set(k, (by.get(k) ?? 0) + 1) }
  const parts = [...by.entries()].map(([k, n]) => linesWord(n, STAGE_WORD[k] ?? 'other'))
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}
/** The stage a set of lines is mostly about, by amount (a tie goes to the later stage — the work that runs last). */
function mainStage(lines: VoLine[], from: string): string | null {
  const weight = new Map<string, number>()
  for (const l of lines) { const k = stageOfLine(asLine(l, from)); if (k) weight.set(k, (weight.get(k) ?? 0) + Math.max(1, Math.abs(l.qty * l.unitMinor))) }
  return [...weight.entries()].sort((a, b) => b[1] - a[1] || PHASES.findIndex((p) => p.key === b[0]) - PHASES.findIndex((p) => p.key === a[0]))[0]?.[0] ?? null
}
export function orderWork(o: VoOrder): OrderWork {
  const added = o.lines.filter((l) => !takesOut(l)), omitted = o.lines.filter(takesOut)
  const addedLines = added.map((l) => asLine(l, o.number)), omittedLines = omitted.map((l) => asLine(l, o.number))
  const own = !!o.days && o.days > 0
  const lessStage = mainStage(omitted, o.number)
  return { added: addedLines, omitted: omittedLines, stage: mainStage(added, o.number) ?? lessStage, own, days: own ? o.days! : addedLines.length ? Math.max(1, daysForLines(addedLines)) : 0,
    less: omittedLines.length ? Math.max(1, daysForLines(omittedLines)) : 0, lessStage, words: stageWords(addedLines), lessWords: stageWords(omittedLines) }
}
/** Whether an order changes the work at all — what it adds or takes out. */
export const changesWork = (w: Pick<OrderWork, 'added' | 'omitted'>) => w.added.length > 0 || w.omitted.length > 0

/** The stage a milestone's name reads as — "Carpentry fabrication" is carpentry's, "Masonry & tiling" the wet works'; null for cleaning and the
    handover. */
export const stageOfTitle = (title: string): string | null => stageOfLine({ trade: null, name: title, section: null })
/** The milestone an order's work goes after: the last one still to do of its stage, else the last of its stage, else null (the dialog then
    offers the one under way). */
export function milestoneForStage<M extends Pick<Milestone, 'id' | 'title' | 'status'>>(list: readonly M[], stage: string | null): M | null {
  if (!stage) return null
  const mine = list.filter((m) => stageOfTitle(m.title) === stage)
  return [...mine].reverse().find((m) => m.status !== 'done') ?? mine[mine.length - 1] ?? null
}

/** The new milestone's name: "VO-1 · Feature wall and power points" — the order's own title, held to a milestone's length. */
export const voMilestoneTitle = (number: string, title: string, max = 80) => {
  const t = `${number} · ${title.trim() || 'Variation order'}`
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}
