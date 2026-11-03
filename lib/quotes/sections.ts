/**
 * Quote editor sections (page 1260:31139): the eight cards in the mock's order. Three are fixed — General Info first,
 * Items second and Activity last carry no drag handle (1271:39681 · 1260:31210 · 1260:32316) — the five between them
 * reorder and the order is remembered per quote (owner 2026-09-11). Default state: General Info and Items expanded,
 * everything else collapsed (owner 2026-09-11) — (the simplify pass 2026-11-02, REG-4560) for a quote with no lines; one that has lines and no
 * saved layout opens on Items with General info and Home & areas folded (`arrivalSections`). Client-safe: no server imports.
 */
export const SECTION_KEYS = ['general', 'areas', 'items', 'payment', 'files', 'terms', 'notes', 'signature', 'activity'] as const   // (UAT round 2026-11-01, wave B — item 2) Home & areas, right after General info
export type SectionKey = (typeof SECTION_KEYS)[number]
export type QuoteSectionState = { key: SectionKey; collapsed: boolean }

export const SECTION_LABELS: Record<SectionKey, string> = {
  general: 'General info',   // (the calm UI build 2026-10-27, W-200 · T-13) sentence case, as the phone's section list
  areas: 'Home & areas',   // (UAT round 2026-11-01, wave B — item 2, his answer on row 572) the home's rooms and measures, kept on the lead
  items: 'Items',
  payment: 'Payment schedule',
  files: 'Files',
  terms: 'Terms and conditions',
  notes: 'Additional notes',
  signature: 'Signature',
  activity: 'Activity',
}

/** Sections drawn WITHOUT a drag handle: they keep their place. (UAT round 2026-11-01, wave B — item 2) Home & areas is fixed too, "right after
    General info" (his decision), so Items reads straight after the areas its quantities follow. */
export const FIXED_SECTIONS: readonly SectionKey[] = ['general', 'areas', 'items', 'activity']
export const isFixedSection = (k: SectionKey) => FIXED_SECTIONS.includes(k)

export const DEFAULT_SECTIONS: readonly QuoteSectionState[] = [
  { key: 'general', collapsed: false },
  { key: 'areas', collapsed: false },   // (wave B — item 2) open, as the drawing; the editor folds it for a quote that never laid its sections out while its home has no rooms
  { key: 'items', collapsed: false },
  { key: 'payment', collapsed: true },
  { key: 'files', collapsed: true },
  { key: 'terms', collapsed: true },
  { key: 'notes', collapsed: true },
  { key: 'signature', collapsed: true },
  { key: 'activity', collapsed: true },
]

const isKey = (k: unknown): k is SectionKey => typeof k === 'string' && (SECTION_KEYS as readonly string[]).includes(k)

/**
 * Parse the stored JSON defensively (a public server action writes it): unknown keys drop, missing keys are appended in
 * default order, duplicates collapse to the first, and the fixed sections are pinned to their places whatever was stored.
 */
export function parseSections(json: string | null | undefined): QuoteSectionState[] {
  let raw: unknown = null
  if (json) { try { raw = JSON.parse(json) } catch { raw = null } }
  const seen = new Set<SectionKey>()
  const list: QuoteSectionState[] = []
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const key = (item as { key?: unknown } | null)?.key
      if (!isKey(key) || seen.has(key)) continue
      seen.add(key)
      list.push({ key, collapsed: !!(item as { collapsed?: unknown }).collapsed })
    }
  }
  for (const d of DEFAULT_SECTIONS) if (!seen.has(d.key)) list.push({ ...d })
  return pinFixed(list)
}

/** General first, Home & areas second (wave B — item 2), Items third, Activity last; the movable five keep their relative order. */
export function pinFixed(list: QuoteSectionState[]): QuoteSectionState[] {
  const by = (k: SectionKey) => list.find((s) => s.key === k) ?? { key: k, collapsed: DEFAULT_SECTIONS.find((d) => d.key === k)?.collapsed ?? true }
  const movable = list.filter((s) => !isFixedSection(s.key))
  return [by('general'), by('areas'), by('items'), ...movable, by('activity')]
}

export const serializeSections = (list: readonly QuoteSectionState[]) => JSON.stringify(list.map((s) => ({ key: s.key, collapsed: s.collapsed })))

/**
 * (the simplify pass 2026-11-02, his pick Q1 — REG-4560) How a quote opens. A quote that already has lines and never laid its sections out
 * (`quotes.sections` null) opens where its work is: General info and Home & areas folded to one line each, Items open below them (Urban Home's
 * Q-0, row 609 — "as soon as you open it, it's overwhelming"). Everything else as before:
 * - a saved layout opens as saved — the member's own choice; one saved before Home & areas existed opens it while the home has rooms (wave B);
 * - a quote with no lines opens on General info, Home & areas open while the home has rooms (wave B — item 2);
 * - a link to a section (`?section=general`, the Preview's checks) keeps that section open on arrival — the link asks for it.
 * The same rule for a variation order (the same editor). Nothing is written: the layout is saved only when the member folds or opens a section.
 */
export function arrivalSections(json: string | null | undefined, o: { lines: number; rooms: number; section?: string | null }): QuoteSectionState[] {
  const list = parseSections(json)
  const areasByHome = (l: QuoteSectionState[]) => l.map((s) => (s.key === 'areas' ? { ...s, collapsed: !o.rooms } : s))
  if (json) return json.includes('"areas"') ? list : areasByHome(list)
  if (o.lines <= 0) return areasByHome(list)
  return list.map((s) => (s.key === 'general' ? { ...s, collapsed: o.section !== 'general' } : s.key === 'areas' ? { ...s, collapsed: o.section === 'areas' ? !o.rooms : true } : s))
}

/** (REG-4562) The section the tab strip marks on arrival, before the page has scrolled: past a folded run at the top (General info and Home
    & areas folded on arrival), the first open one — the scroll-spy's own rule (quote-editor.tsx). */
export function arrivalTab(list: readonly QuoteSectionState[]): SectionKey {
  const lead = list.findIndex((s) => !s.collapsed)
  return list[Math.max(0, lead)]?.key ?? 'general'
}

/**
 * (REG-4561) General info's folded head says what it holds, on one line (the simplify proposal's drawing): the client (and the second client,
 * joined as the print's `{client_name}` joins them) · the site address · Prepared by {name} · Valid until {the house date} · Prints with {the
 * template} — an empty part is skipped. Open, the form says it, so the editor shows this only while the section is folded.
 */
export function generalLine(p: { client: string; client2?: string | null; site?: string | null; preparedBy?: string | null; validUntil?: string | null; template?: string | null }): string {
  const who = [p.client.trim(), (p.client2 ?? '').trim()].filter(Boolean).join(' & ')
  return [who, (p.site ?? '').trim(), p.preparedBy?.trim() ? `Prepared by ${p.preparedBy.trim()}` : '', p.validUntil ? `Valid until ${p.validUntil}` : '', p.template ? `Prints with ${p.template}` : ''].filter(Boolean).join(' · ')
}
