/*
 * ── R199 · One Woodcraft in the vendors (Cut 3 follow-ups 2026-11-03 — his "As recommended" on question qe5, card v1-contractor-per-category) ──
 * The demo's directory held two carpenters that are one company: "Woodcraft Carpentry Pte Ltd" (GST-registered, its bank, its UEN, on site on
 * four projects) and "Wood Craft Carpentry", a duplicate Michelle had added on site (R83, kept there for the Vendors merge to show). The app
 * reads a name with or without "Pte Ltd", any case or spacing, as one company (`nameKey` / `findVendor`, lib/finance/model.ts) — right for real
 * studios — so a line or a trade naming Woodcraft found the duplicate first and read "None · vendor" for its GST on cost. His answer: the
 * duplicate leaves the demo, the match stays as it is.
 * Every record that names the duplicate moves to the one that stays, then the duplicate row goes — as the Vendors merge moves them, and more:
 *   · by id — purchase orders, supplier bills, expenses, payments out and places on site (`vendor_id`), a vendor merged into it (`merged_into`),
 *     its Xero contact (dropped when the one that stays has its own);
 *   · by name — a quote line's Vendor/Sub, a Price book item's vendor and its parts, a choice's option, a quote's trade vendors, a saved
 *     version's lines, the Price book's history;
 *   · the trail (REG-343) — Activity's lines (`lead_events.detail`, by name and by id) and the bell's rows and their sent copies (title, body,
 *     link), so every page names one Woodcraft.
 * R83 no longer seeds the duplicate (its touch-up expense is Woodcraft's from the start), so a fresh database never has it and a second run here
 * writes nothing. Idempotent; skipped when either vendor isn't there. Its checks close the run (`oneWoodcraftChecks`), and a last read names any
 * other place that still mentions the duplicate (a note, never a write — free words a member typed stay theirs).
 */
import type { Client } from '@libsql/client'

type Ctx = { client: Client; note: (s: string) => void }

/** The duplicate, and the one that stays — the names R83 seeded. */
export const DUPLICATE_VENDOR = 'Wood Craft Carpentry'
export const KEPT_VENDOR = 'Woodcraft Carpentry Pte Ltd'

const rows = <T>(r: { rows: unknown[] }): T[] => r.rows as T[]
const q = (s: string) => `'${s.replace(/'/g, "''")}'`
/** The tables that point at a vendor by id (lib/db/schema.ts, `references(() => vendors.id)`). */
const BY_ID = ['purchase_orders', 'supplier_bills', 'expenses', 'payments_out', 'project_contractors'] as const
/** The columns that name a vendor in words. */
const BY_NAME: [string, string][] = [['quote_items', 'vendor'], ['price_book_items', 'vendor'], ['project_selection_options', 'vendor']]
/** JSON that holds a vendor's name as a value ("vendor": "…" / { trade: "…" }) — replaced as a quoted string only. */
const IN_JSON: [string, string][] = [['quotes', 'trade_vendors_json'], ['price_book_items', 'lines_json'], ['quote_versions', 'snapshot_json'], ['price_book_changes', 'changes']]
/** The trail: words a page shows, and links that carry an id. */
const IN_WORDS: [string, string[]][] = [['lead_events', ['detail']], ['notifications', ['title', 'body', 'href']], ['notification_outbox', ['subject', 'body', 'href']]]

async function columnsOf(client: Client, table: string): Promise<Set<string>> {
  return new Set(rows<{ name: string }>(await client.execute(`SELECT name FROM pragma_table_info(${q(table)})`)).map((c) => c.name))
}

export async function repairOneWoodcraft({ client, note }: Ctx): Promise<void> {
  const find = async (name: string) => rows<{ id: string; merged_into: string | null }>(await client.execute({ sql: `SELECT id, merged_into FROM vendors WHERE lower(trim(name)) = lower(?) ORDER BY created_at`, args: [name] }))
  const dups = await find(DUPLICATE_VENDOR)
  const [kept] = (await find(KEPT_VENDOR)).filter((v) => !v.merged_into)
  if (!dups.length) { note(`no “${DUPLICATE_VENDOR}” in the directory — one Woodcraft already`); return }
  if (!kept) { note(`“${KEPT_VENDOR}” isn’t in the directory — the duplicate stays (nothing to move it to)`); return }
  const keptId = kept.id
  const moved: string[] = []
  const count = (what: string, n: number) => { if (n) moved.push(`${n} ${what}`) }
  for (const dup of dups) {
    const dupId = dup.id
    /* by id */
    for (const t of BY_ID) {
      if (!(await columnsOf(client, t)).has('vendor_id')) continue
      count(`${t.replace(/_/g, ' ')} row(s)`, (await client.execute({ sql: `UPDATE ${t} SET vendor_id = ? WHERE vendor_id = ?`, args: [keptId, dupId] })).rowsAffected)
    }
    count('merged vendor(s)', (await client.execute({ sql: `UPDATE vendors SET merged_into = ? WHERE merged_into = ?`, args: [keptId, dupId] })).rowsAffected)
    if ((await columnsOf(client, 'xero_links')).has('record_id')) {
      count('Xero contact(s)', (await client.execute({ sql: `UPDATE OR IGNORE xero_links SET record_id = ? WHERE record_kind = 'vendor' AND record_id = ?`, args: [keptId, dupId] })).rowsAffected)
      await client.execute({ sql: `DELETE FROM xero_links WHERE record_kind = 'vendor' AND record_id = ?`, args: [dupId] })   // the one that stays had its own
    }
    /* the trail: the duplicate's id in a link or an Activity line */
    for (const [t, cols] of IN_WORDS) {
      const have = await columnsOf(client, t)
      for (const c of cols.filter((x) => have.has(x))) count(`${t.replace(/_/g, ' ')} ${c}(s) by id`, (await client.execute({ sql: `UPDATE ${t} SET ${c} = replace(${c}, ?, ?) WHERE instr(${c}, ?) > 0`, args: [dupId, keptId, dupId] })).rowsAffected)
    }
  }
  /* by name */
  for (const [t, c] of BY_NAME) {
    if (!(await columnsOf(client, t)).has(c)) continue
    count(`${t.replace(/_/g, ' ')} row(s) by name`, (await client.execute({ sql: `UPDATE ${t} SET ${c} = ? WHERE lower(trim(${c})) = lower(?)`, args: [KEPT_VENDOR, DUPLICATE_VENDOR] })).rowsAffected)
  }
  for (const [t, c] of IN_JSON) {
    if (!(await columnsOf(client, t)).has(c)) continue
    count(`${t.replace(/_/g, ' ')} ${c}`, (await client.execute({ sql: `UPDATE ${t} SET ${c} = replace(${c}, ?, ?) WHERE instr(${c}, ?) > 0`, args: [JSON.stringify(DUPLICATE_VENDOR), JSON.stringify(KEPT_VENDOR), JSON.stringify(DUPLICATE_VENDOR)] })).rowsAffected)
  }
  for (const [t, cols] of IN_WORDS) {
    const have = await columnsOf(client, t)
    for (const c of cols.filter((x) => have.has(x))) count(`${t.replace(/_/g, ' ')} ${c}(s)`, (await client.execute({ sql: `UPDATE ${t} SET ${c} = replace(${c}, ?, ?) WHERE instr(${c}, ?) > 0`, args: [DUPLICATE_VENDOR, KEPT_VENDOR, DUPLICATE_VENDOR] })).rowsAffected)
  }
  /* the duplicate goes — nothing points at it any more */
  const gone = (await client.execute({ sql: `DELETE FROM vendors WHERE id IN (${dups.map(() => '?').join(', ')})`, args: dups.map((d) => d.id) })).rowsAffected
  note(`“${DUPLICATE_VENDOR}” removed (${gone}); moved to ${KEPT_VENDOR}: ${moved.length ? moved.join(', ') : 'nothing named it'}`)
  /* a last read: any other text that still mentions it (a member's own words stay as typed) */
  const left: string[] = []
  for (const { name: t } of rows<{ name: string }>(await client.execute(`SELECT name FROM sqlite_master WHERE type = 'table' AND sql NOT LIKE 'CREATE VIRTUAL%' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_\\_%' ESCAPE '\\'`))) {
    for (const { name: c, type } of rows<{ name: string; type: string }>(await client.execute(`SELECT name, type FROM pragma_table_info(${q(t)})`))) {
      if (!/TEXT/i.test(type)) continue
      const n = Number(rows<{ n: number }>(await client.execute({ sql: `SELECT count(*) AS n FROM "${t}" WHERE instr("${c}", ?) > 0`, args: [DUPLICATE_VENDOR] }))[0]?.n ?? 0)
      if (n) left.push(`${t}.${c} (${n})`)
    }
  }
  if (left.length) note(`still mentioned in words: ${left.join(', ')}`)
}

/** The run's closing checks: one Woodcraft, nothing pointing at a vendor that isn't there, no structural record naming the duplicate. */
export function oneWoodcraftChecks(): [string, string][] {
  const dup = q(DUPLICATE_VENDOR.toLowerCase())
  return [
    ['duplicate vendor “Wood Craft Carpentry” still in the directory (R199)', `SELECT id FROM vendors WHERE lower(trim(name)) = ${dup}`],
    ['record pointing at a vendor that isn’t in the directory (R199)', BY_ID.map((t) => `SELECT '${t}' || ':' || id FROM ${t} WHERE vendor_id IS NOT NULL AND vendor_id NOT IN (SELECT id FROM vendors)`).join(' UNION ALL ')
      + ` UNION ALL SELECT 'vendors:' || id FROM vendors WHERE merged_into IS NOT NULL AND merged_into NOT IN (SELECT id FROM vendors)`],
    ['quote line, Price book item, choice or trade vendor still naming “Wood Craft Carpentry” (R199)', [
      ...BY_NAME.map(([t, c]) => `SELECT '${t}:' || id FROM ${t} WHERE lower(trim(${c})) = ${dup}`),
      ...IN_JSON.map(([t, c]) => `SELECT '${t}:' || id FROM ${t} WHERE instr(${c}, ${q(JSON.stringify(DUPLICATE_VENDOR))}) > 0`),
    ].join(' UNION ALL ')],
    ['Activity line or bell row still naming “Wood Craft Carpentry” (R199)', `SELECT 'lead_events:' || id FROM lead_events WHERE instr(detail, ${q(DUPLICATE_VENDOR)}) > 0 UNION ALL SELECT 'notifications:' || id FROM notifications WHERE instr(coalesce(title, '') || coalesce(body, ''), ${q(DUPLICATE_VENDOR)}) > 0`],
  ]
}
