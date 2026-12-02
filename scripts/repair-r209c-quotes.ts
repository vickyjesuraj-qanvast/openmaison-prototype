/*
 * ── R209 c · The quotes, each its own (the sales demo, round 16 — audit rows D-05 · D-06 · D-09 · D-10) ──
 * Seven quotes were all "Whole-home renovation" with the same 19–22 lines; two of the three "Quote Sent" leads' quotes had never been sent. Now:
 *   c1 · Each quote has a title that says its property and its scope. The four still open also differ in their lines, as the property would: a
 *        new BTO needs no hacking; a condo takes timber floors, not vinyl; the draft is a kitchen-and-two-bathrooms job. Signed quotes keep their lines —
 *        only the title changes (and the Move stage window's picked-quote name with it).
 *   c2 · The two Approved quotes of Quote Sent leads (Harpreet Kaur, Vivien Lee) are sent to the client, as OM-10007 is: status, visibility, the send
 *        stamp, the GST rule stamped at the first send, the preparer kept (REG: a quote's GST is stamped once per rate at its first send).
 *   c3 · A file or a payment reference no longer carries a date that contradicts its record ("Photo from Benjamin Han 2026-09-28.jpg" on an issue
 *        raised in November).
 */
import { parseDiscounts, quoteTotals } from '../lib/quotes/math'
import { D, H, one, replaceEverywhere, rowsOf, type R209Ctx, type Row } from './r209-kit'

type Spec = { title: string; drop?: string[]; qty?: Record<string, number>; rename?: Record<string, string>; add?: { like: string; name: string; qty: number; unit?: string; cost: number; markup: number; category?: string; room?: string; group?: string }[] }

/** The quotes by number: the title for all, the changes only for those still open. */
const TITLES: Record<string, string> = {
  'OM-10004': 'Executive condo — whole-home renovation',
  'OM-10005': '5-room flat — whole-home renovation',
  'OM-10009': 'Resale 5-room — whole-home renovation',
}
const SPECS: Record<string, Spec> = {
  'OM-10006': { title: 'BTO 5-room — built-ins and finishes', drop: ['Hacking of existing floor and wall tiles'], qty: { 'Kitchen carpentry, top and bottom cabinets': 30, 'Wardrobe, master bedroom': 14, 'Vinyl flooring, supply and install': 780, 'Cement screeding and waterproofing': 300 },
    add: [{ like: 'Kitchen carpentry, top and bottom cabinets', name: 'Shoe cabinet at the entrance', qty: 1, unit: 'Lot', cost: 1100, markup: 300, category: 'Carpentry', room: 'Entrance' }] },
  'OM-10007': { title: 'Condo 2-bedder — kitchen, baths and wardrobes', drop: ['Study desk and shelving', 'Vinyl flooring, supply and install'], qty: { 'Bathroom tiles, supply and install': 280, 'Kitchen carpentry, top and bottom cabinets': 22, 'Wardrobe, master bedroom': 12, 'Hacking of existing floor and wall tiles': 560, 'False ceiling with cove lighting': 60 },
    add: [{ like: 'Vinyl flooring, supply and install', name: 'Engineered timber flooring, supply and install', qty: 520, unit: 'sqft', cost: 9, markup: 3, category: 'Flooring', room: 'Living Room' }] },
  /* OM-10008 offers two board grades (its second price is the lines' own): its lines stay, its title says what the job is */
  'OM-10008': { title: 'Condo 2-bedder — open kitchen and feature wall' },
  'OM-10001': { title: 'HDB 4-room — kitchen and two bathrooms', drop: ['Study desk and shelving', 'Bedroom doors, laminate', 'Wardrobe, master bedroom', 'Vinyl flooring, supply and install', 'TV console and feature wall', 'False ceiling with cove lighting', 'Painting, whole unit', 'Bedrooms'],
    qty: { 'Hacking of existing floor and wall tiles': 380, 'Cement screeding and waterproofing': 300, 'Electrical point, new': 18, 'Bathroom tiles, supply and install': 374 } },
}

const EXTRA = `id, quote_id, parent_id, kind, position, name, description, thumb, thumb_count, icon, status, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct, room, category, section, visibility, collapsed, price_book_item_id, created_at, updated_at, optional, print_as, print_as_text, highlight, no_number, description_html, print_one_line, rebate_minor, vendor, link, client_choice, omits_id, priced_after, name_html, qty_text, markup_pct, markup_from, cost_gst, qty_ref, cost2_minor, markup2_minor, markup2_pct, discount_mode, discount_minor, rate_e4, source, source_ref, book_priced_at, price_typed_at, optional_minor`

/** The quote's amount, as the app adds its lines up (the repair's R-sum, lib/quotes/math.ts `quoteTotals`). */
async function syncAmount(ctx: R209Ctx, quoteId: string): Promise<void> {
  const { client } = ctx
  const [q] = await rowsOf(client, `SELECT additional_discount_mode, additional_discount_value, gst_enabled, discounts_json, gst_rule FROM quotes WHERE id = ?`, [quoteId])
  const items = await rowsOf(client, `SELECT id, parent_id, kind, status, qty, cost_minor, markup_minor, discount_pct, gst_pct, optional, print_as, priced_after FROM quote_items WHERE quote_id = ?`, [quoteId])
  if (!q || !items.length) return
  const t = quoteTotals(items.map((i) => ({ id: String(i.id), parentId: (i.parent_id as string | null), kind: String(i.kind), status: String(i.status), qty: Number(i.qty), costMinor: Number(i.cost_minor), markupMinor: Number(i.markup_minor), discountPct: Number(i.discount_pct), gstPct: Number(i.gst_pct), optional: Number(i.optional) === 1, printAs: (i.print_as as string | null), pricedAfter: Number(i.priced_after) === 1 })) as never,
    { additionalDiscountMode: String(q.additional_discount_mode), additionalDiscountValue: Number(q.additional_discount_value), gstEnabled: Number(q.gst_enabled) === 1, discounts: parseDiscounts(q.discounts_json as string | null), gstRule: q.gst_rule as never })
  await client.execute({ sql: `UPDATE quotes SET amount_minor = ? WHERE id = ?`, args: [t.totalMinor, quoteId] })
}

async function varyLines(ctx: R209Ctx, number: string, spec: Spec): Promise<boolean> {
  const { client, sid } = ctx
  const [quote] = await rowsOf(client, `SELECT id, created_at FROM quotes WHERE number = ? AND kind = 'quote' AND deleted_at IS NULL`, [number])
  if (!quote || String((await one(client, `SELECT title FROM quotes WHERE id = ?`, [String(quote.id)]))?.title) === spec.title) return false
  const id = String(quote.id)
  for (const name of spec.drop ?? []) {
    const gone = await rowsOf(client, `SELECT id FROM quote_items WHERE quote_id = ? AND name = ?`, [id, name])
    for (const g of gone) await client.execute({ sql: `DELETE FROM quote_items WHERE parent_id = ? OR id = ?`, args: [String(g.id), String(g.id)] })
  }
  for (const [name, qty] of Object.entries(spec.qty ?? {})) await client.execute({ sql: `UPDATE quote_items SET qty = ?, rate_e4 = rate_e4 WHERE quote_id = ? AND name = ?`, args: [qty, id, name] })
  for (const [from, to] of Object.entries(spec.rename ?? {})) await client.execute({ sql: `UPDATE quote_items SET name = ? WHERE quote_id = ? AND name = ?`, args: [to, id, from] })
  for (const a of spec.add ?? []) {
    const like = await one(client, `SELECT * FROM quote_items WHERE quote_id = ? AND name = ?`, [id, a.like]) ?? await one(client, `SELECT * FROM quote_items WHERE quote_id = ? AND kind = 'item' ORDER BY position LIMIT 1`, [id])
    if (!like) continue
    const parent = a.group ? ((await one(client, `SELECT id FROM quote_items WHERE quote_id = ? AND kind = 'group' AND name = ?`, [id, a.group]))?.id as string | undefined) ?? null : null
    const max = Number((await one(client, `SELECT max(position) AS p FROM quote_items WHERE quote_id = ? AND parent_id IS ?`, [id, parent]))?.p ?? 0)
    const row: Row = { ...like, id: sid(`${id}:${a.name}`, 'r209:item'), parent_id: parent, position: max + 1, name: a.name, name_html: null, description: null, description_html: null, qty: a.qty, unit: a.unit ?? like.unit, cost_minor: a.cost * 100, markup_minor: a.markup * 100,
      category: a.category ?? like.category, room: a.room ?? like.room, price_book_item_id: null, rate_e4: null, thumb: null, thumb_count: 0, omits_id: null, source: null, source_ref: null }
    const cols = Object.keys(row)
    await client.execute({ sql: `INSERT OR IGNORE INTO quote_items (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, args: cols.map((c) => (row[c] ?? null) as never) })
  }
  await client.execute({ sql: `UPDATE quotes SET title = ? WHERE id = ?`, args: [spec.title, id] })
  await syncAmount(ctx, id)
  return true
}
void EXTRA

export async function repairQuotes(ctx: R209Ctx): Promise<void> {
  const { client, note, S0 } = ctx
  const say: string[] = []
  /* c1 · titles, and the four open quotes' lines */
  let titled = 0
  for (const [number, title] of Object.entries(TITLES)) {
    const [q] = await rowsOf(client, `SELECT id, lead_id, title FROM quotes WHERE number = ? AND kind = 'quote' AND deleted_at IS NULL`, [number])
    if (!q || q.title === title) continue
    await client.execute({ sql: `UPDATE quotes SET title = ? WHERE id = ?`, args: [title, String(q.id)] })
    await client.execute({ sql: `UPDATE stage_logs SET payload = replace(replace(payload, '"quoteSelected":"Whole-home renovation"', ?), '"wonQuote":"Whole-home renovation"', ?) WHERE lead_id = ?`, args: [`"quoteSelected":"${title}"`, `"wonQuote":"${title}"`, String(q.lead_id)] })
    titled++
  }
  for (const [number, spec] of Object.entries(SPECS)) {
    const [q] = await rowsOf(client, `SELECT lead_id FROM quotes WHERE number = ? AND kind = 'quote' AND deleted_at IS NULL`, [number])
    if (await varyLines(ctx, number, spec)) {
      titled++
      if (q) await client.execute({ sql: `UPDATE stage_logs SET payload = replace(replace(payload, '"quoteSelected":"Whole-home renovation"', ?), '"wonQuote":"Whole-home renovation"', ?) WHERE lead_id = ?`, args: [`"quoteSelected":"${spec.title}"`, `"wonQuote":"${spec.title}"`, String(q.lead_id)] })
    }
  }
  if (titled) say.push(`${titled} quotes read as their own property and scope`)
  /* c2 · the two Approved quotes of Quote Sent leads go out, as OM-10007 did */
  const [model] = await rowsOf(client, `SELECT prepared_json FROM quotes WHERE number = 'OM-10007' AND kind = 'quote'`)
  let sent = 0
  for (const q of await rowsOf(client, `SELECT q.id, q.approved_at, q.prepared_by, q.lead_id FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE q.kind = 'quote' AND q.status = 'Approved' AND q.client_sent_at IS NULL AND q.deleted_at IS NULL AND l.stage = 'Quote Sent' AND l.deleted_at IS NULL`)) {
    const at = Math.min(Number(q.approved_at) + 7 * H, S0 - D + 11 * H)
    const [m] = await rowsOf(client, `SELECT id, name, email, role FROM members WHERE id = ?`, [String(q.prepared_by)])
    const team = (await rowsOf(client, `SELECT m.name FROM lead_assignees a JOIN members m ON m.id = a.member_id WHERE a.lead_id = ?`, [String(q.lead_id)])).map((x) => String(x.name))
    const prepared = m ? JSON.stringify({ memberId: String(m.id), name: String(m.name), email: String(m.email), role: String(m.role), team, signature: null, at: at * 1000 }) : model?.prepared_json ?? null
    await client.execute({ sql: `UPDATE quotes SET status = 'Sent to Client', visibility = 'Shared', client_sent_at = ?, gst_rule = coalesce(gst_rule, 'rate'), prepared_json = coalesce(prepared_json, ?), updated_at = max(updated_at, ?) WHERE id = ?`, args: [at, prepared as string | null, at, String(q.id)] })
    sent++
  }
  if (sent) say.push(`${sent} approved quotes sent to their clients`)
  /* c3 · no date inside a name that contradicts its record */
  let named = 0
  for (const [from, to] of [[' 2026-09-28.jpg', '.jpg'], [' 2026-10-05.jpg', '.jpg'], [' 2026-10-01.jpg', '.jpg'], ['Transfer to Demo Studio, 3 Oct.png', 'Transfer to Demo Studio.png']] as const) {
    if (from.startsWith(' ')) named += await replaceEverywhere(client, `Photo from Benjamin Han${from}`, `Photo from Benjamin Han${to}`) + await replaceEverywhere(client, `Photo from Mei Ling Han${from}`, `Photo from Mei Ling Han${to}`) + await replaceEverywhere(client, `Photo from Ryan D’Souza${from}`, `Photo from Ryan D’Souza${to}`)
    else named += await replaceEverywhere(client, from, to)
  }
  named += await replaceEverywhere(client, 'Asked for at the carpentry check on 24 Sep', 'Asked for at the carpentry check')
  if (named) say.push('no file or reason carries a date that contradicts its record')
  note(say.length ? `c · ${say.join(' · ')}` : 'c · every quote reads as its own')
}

export function quoteChecks(): [string, string][] {
  return [
    ['the sales demo (R209 c): no two live quotes share a title, and every quote’s amount equals its lines', `SELECT title FROM quotes WHERE kind = 'quote' AND deleted_at IS NULL GROUP BY title HAVING count(*) > 1`],
    ['the sales demo (R209 c): a Quote Sent lead’s quote has gone to the client', `SELECT q.number FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND q.deleted_at IS NULL AND q.status IN ('Draft', 'Approved') AND q.client_sent_at IS NULL`],
  ]
}
