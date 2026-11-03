// The simplify pass 2026-11-02 · SQ (REG-4560…4564) — the pure rules of "Quotes: open where the work is", checked without a server:
// how a quote opens (`arrivalSections`), the tab the strip marks on arrival (`arrivalTab`) and General info's folded line (`generalLine`),
// all in lib/quotes/sections.ts.
// Usage: npx tsx design-source/verify/uat-655/us-sq-pure.mts
import { DEFAULT_SECTIONS, arrivalSections, arrivalTab, generalLine, serializeSections, type QuoteSectionState, type SectionKey } from '../../../lib/quotes/sections'

let pass = 0, fail = 0
const ok = (cond: boolean, what: string, detail = '') => { if (cond) { pass++; console.log(`ok   ${what}`) } else { fail++; console.log(`FAIL ${what}${detail ? ` — ${detail}` : ''}`) } }
const folded = (l: QuoteSectionState[], k: SectionKey) => l.find((s) => s.key === k)?.collapsed
const sameAsDefault = (l: QuoteSectionState[], skip: SectionKey[]) => l.every((s) => skip.includes(s.key) || s.collapsed === DEFAULT_SECTIONS.find((d) => d.key === s.key)?.collapsed)

/* rule 1 — a quote with lines and no saved layout opens with General info and Home & areas folded, Items open, the rest as today */
const withLines = arrivalSections(null, { lines: 19, rooms: 6 })
ok(folded(withLines, 'general') === true && folded(withLines, 'areas') === true && folded(withLines, 'items') === false, 'lines + no layout: General info and Home & areas folded, Items open')
ok(sameAsDefault(withLines, ['general', 'areas']), 'lines + no layout: every other section as today')
ok(folded(arrivalSections(null, { lines: 1, rooms: 0 }), 'general') === true, 'one line is enough')
ok(folded(arrivalSections('', { lines: 3, rooms: 0 }), 'general') === true, 'an empty stored layout reads as none')

/* rule 1 — a quote with no lines opens exactly as today: General info open, Home & areas by the home's rooms (wave B) */
const blankRooms = arrivalSections(null, { lines: 0, rooms: 4 }), blankBare = arrivalSections(null, { lines: 0, rooms: 0 })
ok(folded(blankRooms, 'general') === false && folded(blankRooms, 'areas') === false, 'no lines, the home has rooms: General info and Home & areas open')
ok(folded(blankBare, 'general') === false && folded(blankBare, 'areas') === true, 'no lines, no rooms: General info open, Home & areas folded (wave B)')
ok(sameAsDefault(blankRooms, []) && sameAsDefault(blankBare, ['areas']), 'no lines: every other section as today')

/* rule 1 — a saved layout opens as saved, whatever the lines */
const saved: QuoteSectionState[] = DEFAULT_SECTIONS.map((s) => ({ ...s, collapsed: s.key === 'payment' ? false : s.key === 'areas' ? true : s.collapsed }))
const asSaved = arrivalSections(serializeSections(saved), { lines: 19, rooms: 6 })
ok(folded(asSaved, 'general') === false && folded(asSaved, 'payment') === false && folded(asSaved, 'areas') === true, 'a saved layout opens as saved (General info open, Payment open, Home & areas folded)')
const savedFolded = arrivalSections(serializeSections(DEFAULT_SECTIONS.map((s) => ({ ...s, collapsed: s.key === 'general' ? true : s.collapsed }))), { lines: 0, rooms: 0 })
ok(folded(savedFolded, 'general') === true, 'a saved layout with General info folded stays folded, even with no lines')
/* OM-10001's layout: saved before Home & areas existed — General info open as saved, Home & areas by the home (wave B, unchanged) */
const preAreas = '[{"key":"general","collapsed":false},{"key":"items","collapsed":false},{"key":"payment","collapsed":false},{"key":"files","collapsed":false},{"key":"terms","collapsed":true},{"key":"notes","collapsed":true},{"key":"signature","collapsed":false},{"key":"activity","collapsed":true}]'
ok(folded(arrivalSections(preAreas, { lines: 16, rooms: 0 }), 'general') === false && folded(arrivalSections(preAreas, { lines: 16, rooms: 0 }), 'areas') === true, 'a layout saved before Home & areas: as saved, Home & areas folded with no rooms')
ok(folded(arrivalSections(preAreas, { lines: 16, rooms: 2 }), 'areas') === false, 'a layout saved before Home & areas: Home & areas open while the home has rooms')

/* a link to a section keeps it open on arrival (`?section=general` — the Preview's checks) */
ok(folded(arrivalSections(null, { lines: 19, rooms: 6, section: 'general' }), 'general') === false, '?section=general keeps General info open')
ok(folded(arrivalSections(null, { lines: 19, rooms: 6, section: 'areas' }), 'areas') === false && folded(arrivalSections(null, { lines: 19, rooms: 0, section: 'areas' }), 'areas') === true, '?section=areas opens Home & areas while the home has rooms (wave B), folded with none')
ok(folded(arrivalSections(null, { lines: 19, rooms: 6, section: 'items' }), 'general') === true, '?section=items folds General info as any arrival')

/* rule 3 — the strip marks Items on arrival, past the folded lines; General info when it opens */
ok(arrivalTab(withLines) === 'items', 'arrival tab: Items past the two folded lines')
ok(arrivalTab(blankBare) === 'general' && arrivalTab(asSaved) === 'general', 'arrival tab: General info when it is open')
ok(arrivalTab(DEFAULT_SECTIONS.map((s) => ({ ...s, collapsed: true }))) === 'general', 'arrival tab: everything folded — the first section')

/* rule 2 — General info's folded line */
ok(generalLine({ client: 'Vivien Lee', site: 'Parc Clematis, Clementi', preparedBy: 'Sarah', validUntil: '5 Oct 2026', template: '4-Room BTO' }) === 'Vivien Lee · Parc Clematis, Clementi · Prepared by Sarah · Valid until 5 Oct 2026 · Prints with 4-Room BTO', 'the drawing’s line, word for word')
ok(generalLine({ client: 'Vivien Lee', client2: 'Marcus Lee', site: '', preparedBy: null, validUntil: null, template: 'the studio default' }) === 'Vivien Lee & Marcus Lee · Prints with the studio default', 'a second client joins as the print joins them; empty parts skipped')
ok(generalLine({ client: '  ', client2: '  ', site: '  ', preparedBy: ' ', validUntil: '', template: null }) === '', 'nothing to say: an empty line (the head shows none)')

console.log(`\n${pass} ok · ${fail} failed`)
if (fail) process.exit(1)
