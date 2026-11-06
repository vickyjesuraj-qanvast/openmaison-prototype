/** (REG-652, price book parity Q-05) The fields an item's history follows, and how its lines read. Pure, client-safe. */
import { money2 } from '@/lib/quotes/math'
import { ITEM_KIND_LABEL, isItemKind } from '@/lib/quotes/items-model'
import { parseTiers, tierListWords } from '@/lib/quotes/tiers'   // (Cut 8 — Yash's INV-111)

export type BookChangeKind = 'created' | 'imported' | 'edited' | 'approved' | 'sent_back' | 'deleted' | 'restored'
export type ItemChange = { id: string; kind: BookChangeKind; changes: Record<string, [unknown, unknown]>; note: string | null; by: string | null; at: number }

export const BOOK_FIELDS = [
  { key: 'name', label: 'Name' }, { key: 'description', label: 'Description' }, { key: 'kind', label: 'Type' }, { key: 'unit', label: 'Unit' },
  { key: 'costMinor', label: 'Cost' }, { key: 'markupMinor', label: 'Markup' }, { key: 'category', label: 'Trade' }   /* (the calm UI build 2026-10-27, the UI audit's 4-01 · W-536) the item dialog's own names */, { key: 'vendor', label: 'Vendor' },
  /* (REG-653, price book parity Q-08) */ { key: 'link', label: 'Link' }, { key: 'thumb', label: 'Photo' },
  /* (pending modules S12) */ { key: 'wastePct', label: 'Waste' },
  /* (the pending calls build 2026-11-03, card p1-c8) More details */ { key: 'sku', label: 'SKU' }, { key: 'subCategory', label: 'Sub-category' }, { key: 'internalNote', label: 'Internal note' },
  /* (Cut 8 — Yash's INV-111, REG-5300…) */ { key: 'tiersJson', label: 'Volume tiers' },
] as const
/** (pending modules S41b-1) The one money line History shows a member who doesn't see costs (lib/company/price-book-history.ts) — the item's
    unit price, in place of its Cost and Markup lines. */
export const PRICE_FIELD = { key: 'price', label: 'Unit price' } as const
/** (Dane UAT 3.10) The fields one History entry changed, as a Bring back's snackbar names them: "Markup", "Cost and Markup", "Name, Cost and
    Markup" — the item dialog's own names, in its order. */
export function changedFieldsWord(keys: string[]): string {
  const words = [...BOOK_FIELDS, PRICE_FIELD].filter((f) => keys.includes(f.key)).map((f) => f.label)
  if (!words.length) return 'The values'
  return words.length === 1 ? words[0]! : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}
export const CHANGE_WORD: Record<BookChangeKind, string> = { created: 'Added', imported: 'Imported', edited: 'Changed', approved: 'Approved', sent_back: 'Sent back', deleted: 'Deleted', restored: 'Restored' }

/** One field's change as a person reads it: "Cost S$12.00 → S$13.50"; a photo is added, replaced or removed, never spelled out. */
export function changeLine(field: string, [before, after]: [unknown, unknown]): string {
  if (field === 'thumb') return !before ? 'Photo added' : !after ? 'Photo removed' : 'Photo replaced'
  /* (Cut 8 — Yash's INV-111) the tiers as a person reads them — "Volume tiers — → 10+ · S$110.00 · 50+ · S$100.00"; a tier's cost only where the
     reader sees costs (History reaches anyone else with the costs taken out, lib/company/price-book-history.ts) */
  if (field === 'tiersJson') { const words = (v: unknown) => tierListWords(parseTiers(typeof v === 'string' ? v : null), null, true) || '—'; return `Volume tiers ${words(before)} → ${words(after)}` }
  const f = [...BOOK_FIELDS, PRICE_FIELD].find((x) => x.key === field)
  const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : field === 'wastePct' ? `${Number(v) || 0}%` : field === 'costMinor' || field === 'markupMinor' || field === 'price' ? money2(Number(v)) : field === 'kind' ? (isItemKind(String(v)) ? ITEM_KIND_LABEL[String(v) as keyof typeof ITEM_KIND_LABEL] : String(v)) : field === 'description' || field === 'internalNote' ? `“${String(v).slice(0, 60)}${String(v).length > 60 ? '…' : ''}”` : String(v))
  return `${f?.label ?? field} ${show(before)} → ${show(after)}`
}
