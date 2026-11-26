/*
 * (UAT round 2026-11-02 — rows 597 · 608, Urban Home: "Custom date picker for sales dashboard (Leads > insights)"; "Add per-ID filter to sales
 * dashboard. There has to be a filter. Also, check what other filters are generally needed … filter completeness") Company › Reports › Leads'
 * view: the period — the four range chips or **Custom**, from one day to another (the house DateField) — and **Filters** — members, sources,
 * property types — which narrow every section of both reports (Response time and Sales), Maison AI's answers and the Export. The view rides in
 * the address with the Leads listing's own keys (lib/leads/listing-url.ts), so a reload, Back and a link land on the same report:
 *
 *   /company/reports/leads?report=sales&range=custom&start=1/9/2026&end=15/10/2026&member=sarah&source=Instagram&type=Condo%203-bedder
 *
 * `range` keeps its four values for every other report (lib/leads/tat.ts `readRange` reads `custom` as the default there). Pure.
 */
import { inputDate, parseInputDate, studioMoment } from '@/lib/format'
import { DEFAULT_RANGE, rangeParam, type Range, type Span } from './tat'

const DAY = 86_400_000

/** The Filters' three groups: member ids, sources, property types. Empty = all. */
export type ReportFilters = { members: string[]; sources: string[]; propertyTypes: string[] }
export const NO_REPORT_FILTERS: ReportFilters = { members: [], sources: [], propertyTypes: [] }
export const reportFilterCount = (f: ReportFilters) => (f.members.length ? 1 : 0) + (f.sources.length ? 1 : 0) + (f.propertyTypes.length ? 1 : 0)
/** A lead with none of the Filters' facts set is counted under these words. */
export const NO_SOURCE = 'No source'

/** Narrow a report's leads: on any picked member, from any picked source, of any picked property type. */
export function narrowLeads<T extends { assigneeIds: string[]; source?: string; propertyType?: string | null }>(facts: readonly T[], f: ReportFilters): T[] {
  return facts.filter((x) =>
    (!f.members.length || x.assigneeIds.some((id) => f.members.includes(id))) &&
    (!f.sources.length || f.sources.includes(x.source?.trim() || NO_SOURCE)) &&
    (!f.propertyTypes.length || f.propertyTypes.includes(x.propertyType?.trim() || '')))
}
/** …and the members a By member table lists: the picked ones only, once members are picked. */
export const narrowTeam = <M extends { id: string }>(team: readonly M[], f: ReportFilters): M[] => (f.members.length ? team.filter((m) => f.members.includes(m.id)) : [...team])

/** "Members: Sarah, Michelle · Source: Instagram · Property type: HDB 4-Room" — the Export's second head line; '' with no filter. */
export function filtersLine(f: ReportFilters, nameOf: (id: string) => string): string {
  return [
    f.members.length ? `Members: ${f.members.map(nameOf).join(', ')}` : null,
    f.sources.length ? `Source: ${f.sources.join(', ')}` : null,
    f.propertyTypes.length ? `Property type: ${f.propertyTypes.join(', ')}` : null,
  ].filter(Boolean).join(' · ')
}

/* ── the address ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The page's view as the address holds it. `start` / `end` are the DateField's d/m/yyyy, as the listing's are. */
export type ReportView = { range: Range | 'custom'; start: string; end: string; filters: ReportFilters }
type Params = { get: (k: string) => string | null; getAll: (k: string) => string[] }
const many = (p: Params, k: string) => [...new Set(p.getAll(k).map((v) => v.trim()).filter(Boolean))]
export const REPORT_VIEW_KEYS = ['range', 'start', 'end', 'member', 'source', 'type'] as const

export function readReportView(p: Params): ReportView {
  const r = p.get('range')
  const range: Range | 'custom' = r === 'custom' ? 'custom' : r === 'all' ? null : r === '30' ? 30 : r === '365' ? 365 : r === '90' ? 90 : DEFAULT_RANGE
  return { range, start: range === 'custom' ? (p.get('start') ?? '') : '', end: range === 'custom' ? (p.get('end') ?? '') : '', filters: { members: many(p, 'member'), sources: many(p, 'source'), propertyTypes: many(p, 'type') } }
}
/** The address's query for the view; `base` keeps every key the view doesn't own (`report`, `from`). */
export function writeReportView(v: ReportView, base: URLSearchParams | string = ''): string {
  const out = new URLSearchParams(base)
  for (const k of REPORT_VIEW_KEYS) out.delete(k)
  out.set('range', v.range === 'custom' ? 'custom' : rangeParam(v.range))
  if (v.range === 'custom') { if (v.start) out.set('start', v.start); if (v.end) out.set('end', v.end) }
  for (const m of v.filters.members) out.append('member', m)
  for (const s of v.filters.sources) out.append('source', s)
  for (const t of v.filters.propertyTypes) out.append('type', t)
  return out.toString()
}

/** A custom span from its two fields — null while either is empty, unreadable, or the start is after the end (the page says so and keeps
    the last good span). */
export function spanOf(start: string, end: string): Span | null {
  const a = parseInputDate(start), b = parseInputDate(end)
  if (!a || !b) return null
  /* (Vicky's fixes 2026-11-26 — one clock) from the moment the first day began in Singapore to the last moment of the last day there — the span
     the studio's calendar names, compared with moments (a lead added, a quote sent) */
  const from = studioMoment(a.getFullYear(), a.getMonth(), a.getDate()).getTime()
  const to = studioMoment(b.getFullYear(), b.getMonth(), b.getDate() + 1).getTime() - 1
  return from <= to ? { from, to } : null
}
/** Custom's first two dates: the period on screen — the range's own start to today — so pressing Custom never jumps the figures. */
export function customStart(range: Range, now: number, first: number | null): { start: string; end: string } {
  const from = range === null ? (first ?? now) : now - range * DAY
  return { start: inputDate(new Date(from)), end: inputDate(new Date(now)) }
}
