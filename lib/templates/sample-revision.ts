/**
 * (UAT round 2026-11-01, wave A — item 5: revision marks — the proposal page's "The template editor: the three looks preview on its sample, and
 * the thumbs follow") The sample quote as a revision, so a template that marks changes with revision numbers or one colour shows that look on
 * its sample and on its thumbnails: a line new in the second version, a line changed in the third, a line the third took out, and the two
 * revisions with their days and reasons. A template that keeps Words (the default) draws the sample exactly as before — its thumbnails are
 * untouched. Pure, client-safe; the sample's words are the sample's own (invented copy, never a studio's record).
 */
import { lineTotalMinor, unitPriceMinor } from '@/lib/quotes/math'
import { changeMarkOf, type ItemsBlock, type TemplateDesign } from './model'
import type { DocData, DocItem } from './data'

const DAY = 86_400_000

/** The sample as a third version with its marks — only for a template whose look is not Words, and only for a first-version sample. */
export function withSampleRevision(d: DocData, design: TemplateDesign): DocData {
  const look = changeMarkOf(design.blocks.find((b): b is ItemsBlock => b.kind === 'items' && !b.hidden))
  if (look === 'words' || d.quote.version > 1 || d.items.some((i) => i.change)) return d
  const lines = d.items.filter((i) => i.kind === 'item' && !i.optional && i.visibility === 'visible')
  const [a, b] = lines
  if (!a || !b) return d
  const was = { name: b.name, qty: Math.max(1, b.qty - 2), unitPriceMinor: unitPriceMinor(b), totalMinor: Math.round(Math.max(1, b.qty - 2) * unitPriceMinor(b) * (1 - b.discountPct / 100)) }
  const items: DocItem[] = d.items.map((i) => (i.id === a.id ? { ...i, change: 'added' as const, history: { addedIn: 2 } }
    : i.id === b.id ? { ...i, change: 'changed' as const, was, history: { changedIn: [3], first: was } } : i))
  /* a line the third version took out, struck where it stood — right after the new one */
  const gone: DocItem = { ...a, id: `${a.id}:sample-removed`, name: 'Built-in shoe cabinet', description: null, descriptionHtml: null, thumb: null, qty: 1, costMinor: 90000, markupMinor: 30000, position: a.position + 0.5, change: 'removed', noNumber: true, history: { removedIn: 3 } }
  if (lineTotalMinor(gone) <= 0) return d
  const at = d.quote.date?.getTime() ?? Date.UTC(2026, 9, 20)
  return {
    ...d, quote: { ...d.quote, version: 3 }, items: [...items, gone],
    revisions: [{ version: 2, at: at - 8 * DAY, note: 'Kitchen layout changed after the site visit.' }, { version: 3, at: at - DAY, note: 'Bathroom tiles re-measured on site.' }],
  }
}
