import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { quoteItems, type QuoteItem } from '@/lib/db/schema'
import { isPart, rollUp, treeFixes } from './math'

/**
 * (UAT round 2026-11-01 — items 3 · 4, REG-3910…) After every write: a part or a sub-line whose line went (or a deeper row) steps up as the
 * pure rule says (`treeFixes`), and each built-up line keeps its parts' sums per unit as its own stored cost, markup and rebate — the line every
 * reader that never rolls the parts up (a list's amount, a Price book save, a port) still reads right. Its own rule lets go (it is its parts'
 * now): a held % and "on the default" would rework it. Returns the lines as stored after.
 * (wave B landing, REG-4038) Moved here from app/quotes/items-actions.ts so the home's areas — a part's or a built-up line's quantity that
 * follows an area (lib/areas/queries.ts `followDrafts`, the snackbar's Undo) — settle the line in the same write as the Items table's own cells.
 */
export async function settleParts(lines: QuoteItem[]): Promise<QuoteItem[]> {
  const fixes = treeFixes(lines)
  for (const [id, f] of fixes) await db.update(quoteItems).set({ parentId: f.parentId, ...(f.kind ? { kind: f.kind } : {}) }).where(eq(quoteItems.id, id))
  const tree = fixes.size ? lines.map((l) => { const f = fixes.get(l.id); return f ? { ...l, parentId: f.parentId, kind: f.kind ?? l.kind } : l }) : lines
  if (!tree.some(isPart)) return tree
  const rolled = rollUp(tree)
  const out: QuoteItem[] = []
  for (const [k, l] of rolled.entries()) {
    const { parts, ...row } = l as QuoteItem & { parts?: unknown }
    const was = tree[k]!
    if (parts && (row.costMinor !== was.costMinor || row.markupMinor !== was.markupMinor || row.rebateMinor !== was.rebateMinor || row.markupPct !== null || row.markupFrom !== 'own')) {
      const set = { costMinor: row.costMinor, markupMinor: row.markupMinor, rebateMinor: row.rebateMinor, markupPct: null, markupFrom: 'own' }
      await db.update(quoteItems).set(set).where(eq(quoteItems.id, l.id))
      out.push({ ...row, ...set } as QuoteItem)
    } else out.push(row as QuoteItem)
  }
  return out
}

/** A quote's lines in the table's order, settled — what a write outside the Items actions (the home's areas) reads before it re-totals. */
export async function settledLinesOf(quoteId: string): Promise<QuoteItem[]> {
  return settleParts(await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId)).orderBy(asc(quoteItems.position), asc(quoteItems.createdAt)))
}
