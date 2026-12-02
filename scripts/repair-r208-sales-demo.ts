/*
 * ── R208 · The demo, fit for a sales room (the sales demo 2026-11-30 — Vicky: "fix all the stoppers as recommended", on the demo-readiness
 *    audit of 30 Nov) ──
 * The team shows Demo Studio to new studios, so the base must hold nothing that embarrasses in a room. Each part is idempotent (a second run
 * finds nothing to do) and writes only the demo's own rows:
 *
 *   a · No real people. Six deleted leads ("Test data") carried personal Gmail addresses and phones — they go, with everything hanging off
 *       them. Cheryl Lim (live, Contacted — R196's callback is hers) keeps her name and her place; her email and phone are invented ones and
 *       her record says what she is doing up (a 4-room resale flat, a budget).
 *   b · No real studio as the competitor. The reference quotes are shown under invented names (lib/xray/reference.ts); the rows written under
 *       the old names — a comparison's studio, file and words, a Lost log's competitor — say the new ones.
 *   c · A quote's Notes no longer say "Prices are inclusive of GST" above a totals block that adds GST, nor a start date before the quote was
 *       written: "The total includes GST at 9%. Works start about 14 days after the contract is signed and run for about n days".
 *   d · The plan has two seats to spare, so Add member works in front of a client.
 *   e · Believable costs. Projects read 67–87 % profit because most trades had no bill or PO — a renovation keeps 25–35 %. Every trade a
 *       project's signed quote prices gets its cost on record at the quote's own cost: a paid supplier bill where the trade's work is done,
 *       a sent purchase order where it is still to come (a studio commits its trades at the start). A project with no system quote (an
 *       uploaded one) takes the house split of 72 % of its contract before GST. A trade whose vendor already has a bill or a live PO on the
 *       project is left as it is — the demo's own stories (Woodcraft's bill being checked, Bright Spark's over-limit bill) stay theirs.
 *   f · A first screen of a studio on top of its work: one overdue invoice (Benjamin's — the one problem to solve), not two; no to-do weeks
 *       overdue on a Lost lead; open quotes still valid; Ryan's project on track (its blocked stage done, the stages to come run from today);
 *       every open deal with a contact log from the last fortnight, in a member's words.
 *   g · One story per project: Benjamin's kitchen (the countertop went in on 19 Nov — his update, his issue, his to-dos and the lift agree),
 *       one Ah Seng (Woodcraft's), a team chat about the studio's own jobs, Aisha's hold "until the new year".
 *   h · Olivia Martinez — the first mocks' lead — keeps her name and becomes a lead a studio would recognise: her own phone, email and flat,
 *       her twelve drawings named (all were "Q-101"), to-dos and a note in a member's words, Dane as her owner, and the stage her two contact
 *       logs say (Contacted, with its New → Contacted log).
 *
 * Run the repair twice when retaking the base: two vendors R208 adds (Hacking, Ceiling) are named on the signed quotes' lines by R93, which
 * runs before it.
 */
import type { Client } from '@libsql/client'

type Ctx = { client: Client; note: (s: string) => void }
type Row = Record<string, unknown>
const rowsOf = async (client: Client, sql: string, args: (string | number | null)[] = []) => (await client.execute({ sql, args })).rows as unknown as Row[]

/** The six deleted leads a tester's import left behind — real-looking people. */
const TEST_LEADS = [
  'b4e86bf8-9eba-4fa3-bbef-d8c3ffa8b29f', 'cdd17b82-c0ad-457a-aee2-8f9a3158f89d', '75b22b2c-ee2e-454b-b96c-a9e888cc17a1',
  '9c4e9136-7c42-4bad-9ce0-fa158605d2f1', 'c37196a9-9afa-4d5d-99ab-dffab3a3b173', 'e27ce3b9-d4f6-4731-98ad-e79f4f2dc12e',
] as const
const CHERYL = '9b9eb718-4be6-4cf2-9ab6-017bba61f57a'
const CHERYL_NEW = { email: 'cheryl.lim@example.com', phone: '92407315', property: 'HDB 4-Room', budgetMinor: 62_000_00 }

/** Old name → the invented one, everywhere a row wrote it. */
export const STUDIO_RENAMES: readonly (readonly [string, string])[] = [
  ['Flo Design', 'Tembusu Loft Design'], ['Cove Interior', 'Kopi Lane Interiors'], ['Dyel', 'Ninefold Studio'],
]
/** The columns that named the other studio. */
const NAMED_IN: readonly (readonly [string, string])[] = [
  ['quote_comparisons', 'other_studio'], ['quote_comparisons', 'other_file'], ['quote_comparisons', 'result_json'], ['quote_comparisons', 'inputs_json'],
  ['quote_comparisons', 'sent_text'], ['stage_logs', 'payload'], ['lead_events', 'detail'], ['notifications', 'title'], ['notifications', 'body'],
]

const OLD_NOTE = /^<p>Prices are inclusive of GST at 9%\. Works are scheduled to start on about [^.]*? and run for about (\d+) weeks;/
const SPARE_SEATS = 9

async function tablesWith(client: Client, column: string): Promise<string[]> {
  const r = await rowsOf(client, `SELECT m.name AS t FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND p.name = ?`, [column])
  return r.map((x) => String(x.t))
}
async function hasColumn(client: Client, table: string, column: string): Promise<boolean> {
  return (await rowsOf(client, `SELECT 1 AS x FROM pragma_table_info(?) WHERE name = ?`, [table, column])).length > 0
}

export async function repairSalesDemo({ client, note }: Ctx): Promise<void> {
  /* a · no real people */
  const marks = TEST_LEADS.map(() => '?').join(', ')
  const there = await rowsOf(client, `SELECT id FROM leads WHERE id IN (${marks})`, [...TEST_LEADS])
  if (there.length) {
    for (const t of await tablesWith(client, 'lead_id')) await client.execute({ sql: `DELETE FROM "${t}" WHERE lead_id IN (${marks})`, args: [...TEST_LEADS] })
    await client.execute({ sql: `DELETE FROM leads WHERE id IN (${marks})`, args: [...TEST_LEADS] })
    note(`a · ${there.length} test leads with personal details removed, with their rows`)
  } else note('a · no test leads to remove')
  const taken = await rowsOf(client, `SELECT id FROM leads WHERE phone = ? AND id <> ?`, [CHERYL_NEW.phone, CHERYL])
  const cheryl = await client.execute({
    sql: `UPDATE leads SET email = ?, phone = CASE WHEN ? = 1 THEN phone ELSE ? END, property_type = CASE WHEN property_type = 'Others' THEN ? ELSE property_type END,
            budget_minor = CASE WHEN budget_minor = 0 THEN ? ELSE budget_minor END
          WHERE id = ? AND email LIKE '%@gmail.com'`,
    args: [CHERYL_NEW.email, taken.length ? 1 : 0, CHERYL_NEW.phone, CHERYL_NEW.property, CHERYL_NEW.budgetMinor, CHERYL],
  })
  note(cheryl.rowsAffected ? 'a · Cheryl Lim’s email and phone are invented ones; her flat and budget are on record' : 'a · Cheryl Lim already reads as a demo lead')

  /* b · no real studio as the competitor */
  let renamed = 0
  for (const [table, column] of NAMED_IN) {
    if (!(await hasColumn(client, table, column))) continue
    for (const [from, to] of STUDIO_RENAMES) {
      const r = await client.execute({ sql: `UPDATE "${table}" SET "${column}" = replace("${column}", ?, ?) WHERE instr("${column}", ?) > 0`, args: [from, to, from] })
      renamed += r.rowsAffected
    }
  }
  note(renamed ? `b · ${renamed} rows name the invented studios now` : 'b · no row names a real studio')

  /* c · a quote's Notes */
  let notes = 0
  for (const q of await rowsOf(client, `SELECT id, notes_html FROM quotes WHERE notes_html LIKE '<p>Prices are inclusive of GST at 9%. Works are scheduled to start on about %'`)) {
    const html = String(q.notes_html)
    const m = OLD_NOTE.exec(html)
    if (!m) continue
    const next = html.replace(OLD_NOTE, `<p>The total includes GST at 9%. Works start about 14 days after the contract is signed and run for about ${Number(m[1]) * 7} days;`)
    await client.execute({ sql: `UPDATE quotes SET notes_html = ? WHERE id = ?`, args: [next, String(q.id)] })
    notes++
  }
  note(notes ? `c · ${notes} quotes’ Notes say the total includes GST, and when works start by the signing` : 'c · every quote’s Notes read right')

  /* d · two seats to spare */
  const seats = await client.execute({ sql: `UPDATE subscriptions SET seats = ? WHERE status = 'active' AND plan_id = 'pro_studio' AND seats < ?`, args: [SPARE_SEATS, SPARE_SEATS] })
  note(seats.rowsAffected ? `d · the plan holds ${SPARE_SEATS} seats — two to spare` : 'd · the plan already has seats to spare')

  await repairCosts({ client, note })
  await repairFirstScreen({ client, note })
  await repairStories({ client, note })
  await repairOlivia({ client, note })
}

/* ── e · believable costs ── */
const DAY = 86400
/** The trades in the order a renovation runs them, and each one's share of the cost when a project has no priced quote. */
const TRADES: readonly (readonly [string, number])[] = [
  ['Hacking', 0.05], ['Masonry', 0.13], ['Plumbing', 0.04], ['Electrical', 0.07], ['Flooring', 0.11], ['Ceiling', 0.05], ['Carpentry', 0.39], ['Fittings', 0.09], ['Painting', 0.05], ['Logistics', 0.02],
]
/** Vendors the demo lacked for two trades every quote prices (invented names). */
const NEW_VENDORS: readonly { id: string; name: string; trade: string; contact: string; phone: string }[] = [
  { id: 'r208-vendor-hacking', name: 'Keng Huat Hacking & Dismantling', trade: 'Hacking', contact: 'Tan Keng Huat', phone: '90461872' },
  { id: 'r208-vendor-ceiling', name: 'Skyline Ceiling & Partition', trade: 'Ceiling', contact: 'Rizal Ahmad', phone: '82257390' },
]
/** The trades whose work is done on each project still running (its schedule's done stages); a completed project has done them all. */
const DONE_ON: Record<string, readonly string[]> = {
  'P-2026-001': ['Hacking', 'Masonry'], 'P-2026-002': ['Hacking', 'Masonry', 'Plumbing', 'Electrical', 'Flooring'], 'P-2026-003': ['Hacking'],
}
/** Orders placed late in a job, in days before today. */
const ORDERED_AGO: Record<string, Record<string, number>> = { 'P-2026-002': { Carpentry: 20, Fittings: 12 } }
/** A project on hold commits only what is on site. */
const ONLY_ON: Record<string, readonly string[]> = { 'P-2026-003': ['Hacking', 'Masonry'] }
const WORDS: Record<string, string> = {
  Hacking: 'Hacking and dismantling, as quoted', Masonry: 'Masonry and tiling works, as quoted', Plumbing: 'Plumbing works, as quoted', Electrical: 'Electrical works, as quoted',
  Flooring: 'Flooring, supply and install', Ceiling: 'False ceiling and partitions, as quoted', Carpentry: 'Carpentry, fabricated and installed', Fittings: 'Doors, glass and fittings, as quoted',
  Painting: 'Painting, whole unit', Logistics: 'Haulage and debris disposal',
}
const atDesk = (sec: number) => Math.floor(sec / DAY) * DAY + 12600   // 11:30 AM on the studio's clock, as the demo's other bills are stamped
const initials = (name: string) => name.split(/[^A-Za-z]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
const digits = (seed: string, n: number) => { let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 1_000_000_007; return String(h % 10 ** n).padStart(n, '0') }

async function repairCosts({ client, note }: Ctx): Promise<void> {
  const now = Math.floor(Date.now() / 1000)
  for (const v of NEW_VENDORS) {
    await client.execute({ sql: `INSERT OR IGNORE INTO vendors (id, name, trade, contact_name, phone, charges_gst, is_active, created_by, created_at, updated_by, updated_at, is_contractor, crew_capacity)
                                 SELECT ?, ?, ?, ?, ?, 0, 1, 'dane', ?, 'dane', ?, 1, 1 WHERE NOT EXISTS (SELECT 1 FROM vendors WHERE trade = ? AND is_active = 1 AND merged_into IS NULL)`,
                           args: [v.id, v.name, v.trade, v.contact, v.phone, now - 120 * DAY, now - 120 * DAY, v.trade] })
  }
  const vendorOf = new Map<string, { id: string; name: string }>()
  for (const [trade] of TRADES) {
    const [v] = await rowsOf(client, `SELECT id, name FROM vendors WHERE trade = ? AND is_active = 1 AND merged_into IS NULL ORDER BY created_at, id LIMIT 1`, [trade])
    if (v) vendorOf.set(trade, { id: String(v.id), name: String(v.name) })
  }
  const [poTemplate] = await rowsOf(client, `SELECT * FROM purchase_orders WHERE status = 'sent' AND deleted_at IS NULL ORDER BY created_at LIMIT 1`)
  const members = new Set((await rowsOf(client, `SELECT id FROM members`)).map((m) => String(m.id)))
  const payer = members.has('huimin') ? 'huimin' : 'dane'
  let poNo = Number((await rowsOf(client, `SELECT max(CAST(substr(number, -3) AS INTEGER)) AS n FROM purchase_orders WHERE number LIKE 'PO-2026-%'`))[0]?.n ?? 0)
  let bills = 0, pos = 0
  const projects = await rowsOf(client, `SELECT id, number, stage, quote_id, agreed_value_minor, start_date, started_at, completed_at, created_at, created_by FROM projects WHERE deleted_at IS NULL AND stage IN ('in_progress', 'completed')`)
  for (const p of projects) {
    const id = String(p.id), number = String(p.number), done = p.stage === 'completed'
    const by = members.has(String(p.created_by)) ? String(p.created_by) : 'dane'
    /* what each trade costs: the signed quote's own cost, else the house split of 72 % of the contract before GST */
    const quoted = p.quote_id ? await rowsOf(client, `SELECT category AS trade, CAST(round(sum(cost_minor * qty)) AS INTEGER) AS minor FROM quote_items WHERE quote_id = ? AND kind = 'item' AND optional = 0 AND category IS NOT NULL GROUP BY category`, [String(p.quote_id)]) : []
    const cost = new Map<string, number>(quoted.map((r) => [String(r.trade), Number(r.minor)]))
    if (!cost.size) for (const [trade, share] of TRADES) cost.set(trade, Math.round((Number(p.agreed_value_minor) / 1.09) * 0.72 * share / 100) * 100)
    const began = Number(p.started_at ?? p.start_date ?? p.created_at)
    const ended = done ? Number(p.completed_at ?? now) : now
    const span = Math.max(20 * DAY, ended - began)
    const only = ONLY_ON[number]
    let k = 0
    for (const [trade] of TRADES) {
      k++
      const minor = cost.get(trade) ?? 0, vendor = vendorOf.get(trade)
      if (!minor || !vendor || (only && !only.includes(trade))) continue
      const has = await rowsOf(client, `SELECT 1 AS x FROM supplier_bills WHERE project_id = ? AND vendor_id = ? AND deleted_at IS NULL UNION ALL SELECT 1 FROM purchase_orders WHERE project_id = ? AND vendor_id = ? AND deleted_at IS NULL AND status <> 'cancelled'`, [id, vendor.id, id, vendor.id])
      if (has.length) continue
      const key = `${number}-${trade.toLowerCase()}`
      if (done || (DONE_ON[number] ?? []).includes(trade)) {
        /* the trade's work is done: its bill, paid */
        const issued = atDesk(Math.min(began + Math.round((span * k) / (TRADES.length + 1)), now - 9 * DAY))
        const paid = atDesk(Math.min(issued + 7 * DAY, now - 2 * DAY))
        const ref = `${initials(vendor.name)}-${digits(key, 4)}`
        await client.batch([
          { sql: `INSERT OR IGNORE INTO supplier_bills (id, project_id, vendor_id, reference, issued_on, due_on, subtotal_minor, gst_minor, total_minor, lines_json, created_by, created_at, updated_by, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
            args: [`r208-bill-${key}`, id, vendor.id, ref, issued, issued + 14 * DAY, minor, minor, JSON.stringify([{ id: 'r1', description: WORDS[trade] ?? trade, qty: 1, unitMinor: minor }]), by, issued + 5400, by, issued + 5400] },
          { sql: `INSERT OR IGNORE INTO payments_out (id, kind, project_id, vendor_id, bill_id, amount_minor, advance, paid_on, method, reference, created_by, created_at)
                  VALUES (?, 'bill', ?, ?, ?, ?, 0, ?, 'bank_transfer', ?, ?, ?)`,
            args: [`r208-pay-${key}`, id, vendor.id, `r208-bill-${key}`, minor, paid, `DBS ${digits(`pay-${key}`, 5)}`, payer, paid + 7200] },
        ], 'write')
        bills++
      } else if (poTemplate) {
        /* the trade is still to come: its purchase order, sent — a copy of a sent PO's shape with this trade's own facts */
        /* committed in the project's first fortnight — but Benjamin's carpentry and fittings were ordered this month, once the masonry was done:
           the month's costs then read as a month's (the Dashboard's Profit this month) */
        const ago = ORDERED_AGO[number]?.[trade]
        const sent = atDesk(ago ? now - ago * DAY : Math.min(began + (2 + k) * DAY, now - 2 * DAY))
        const row: Row = { ...poTemplate, id: `r208-po-${key}`, project_id: id, vendor_id: vendor.id, number: `PO-2026-${String(++poNo).padStart(3, '0')}`, status: 'sent', title: trade,
          subtotal_minor: minor, gst_minor: 0, total_minor: minor, charges_gst: 0, gst_rate: 0, advance_kind: 'none', advance_value: 0, advance_minor: 0, expected_on: atDesk(now + (10 + k * 4) * DAY),
          vendor_note: null, created_by: by, created_at: sent - 3600, updated_by: by, updated_at: sent, submitted_by: null, submitted_at: null, review_note: null, reviewed_by: null, reviewed_at: null,
          approved_by: null, approved_at: null, sent_by: by, sent_at: sent, due_on: atDesk(now + (40 + k * 4) * DAY), vendor_token: `r208${digits(key, 9)}${digits(`t-${key}`, 9)}`, vendor_viewed_at: sent + 2 * 3600,
          vendor_answer: 'accepted', vendor_answer_note: null, vendor_answered_at: sent + 3 * 3600, answer_via: 'link', answer_marked_by: null, external: 0, external_ref: null, external_file_id: null }
        const cols = Object.keys(row)
        await client.batch([
          { sql: `INSERT OR IGNORE INTO purchase_orders (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, args: cols.map((c) => (row[c] ?? null) as string | number | null) },
          { sql: `INSERT OR IGNORE INTO purchase_order_lines (id, po_id, position, description, category, qty, unit, unit_minor, amount_minor) VALUES (?, ?, 0, ?, ?, 1, 'Lot', ?, ?)`, args: [`r208-pol-${key}`, `r208-po-${key}`, WORDS[trade] ?? trade, trade, minor, minor] },
        ], 'write')
        pos++
      }
    }
  }
  /* the two vendors' trades, as the directory keeps them (R148) */
  await client.execute(`UPDATE vendors SET trades_json = json_array(trade) WHERE id LIKE 'r208-vendor-%' AND (trades_json IS NULL OR json_valid(trades_json) = 0 OR json_array_length(trades_json) = 0)`)
  /* every cost R208 wrote has its Activity lines (R83's rule: a state needs its trail) — written for the rows, so a second run finds them */
  const sgd = (minor: number) => `S$${(minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayWords = (sec: number) => { const d = new Date((sec + 8 * 3600) * 1000); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ’${String(d.getUTCFullYear()).slice(2)}` }
  const event = (id: string, leadId: string, projectId: string, kind: string, actor: string | null, at: number, detail: Row) =>
    ({ sql: `INSERT OR IGNORE INTO lead_events (id, lead_id, kind, actor_id, at, detail, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [id, leadId, kind, actor, at, JSON.stringify(detail), projectId] as (string | number | null)[] })
  for (const b of await rowsOf(client, `SELECT b.id, b.reference, b.total_minor, b.due_on, b.created_by, b.created_at, b.project_id, p.lead_id, p.name AS project, v.name AS vendor, o.id AS pay_id, o.created_by AS paid_by, o.created_at AS paid_at
                                        FROM supplier_bills b JOIN projects p ON p.id = b.project_id JOIN vendors v ON v.id = b.vendor_id LEFT JOIN payments_out o ON o.bill_id = b.id WHERE b.id LIKE 'r208-bill-%'`)) {
    const base = { name: String(b.project), vendor: String(b.vendor), to: sgd(Number(b.total_minor)) }
    const stmts = [event(`r208-ev-${b.id}`, String(b.lead_id), String(b.project_id), 'project_bill_recorded', String(b.created_by), Number(b.created_at), { ...base, id: String(b.id), title: String(b.reference), due: dayWords(Number(b.due_on)) })]
    if (b.pay_id) stmts.push(event(`r208-ev-${b.pay_id}`, String(b.lead_id), String(b.project_id), 'project_payout_recorded', String(b.paid_by), Number(b.paid_at), { ...base, id: String(b.pay_id), title: `bill ${b.reference}`, method: 'Bank transfer', kind: 'bill' }))
    await client.batch(stmts, 'write')
  }
  for (const o of await rowsOf(client, `SELECT o.id, o.number, o.total_minor, o.due_on, o.created_by, o.created_at, o.sent_at, o.vendor_answered_at, o.project_id, p.lead_id, p.name AS project, v.name AS vendor
                                        FROM purchase_orders o JOIN projects p ON p.id = o.project_id JOIN vendors v ON v.id = o.vendor_id WHERE o.id LIKE 'r208-po-%'`)) {
    const base = { name: String(o.project), id: String(o.id), title: String(o.number), vendor: String(o.vendor) }
    await client.batch([
      event(`r208-ev-c-${o.id}`, String(o.lead_id), String(o.project_id), 'project_po_created', String(o.created_by), Number(o.created_at), { ...base, to: sgd(Number(o.total_minor)) }),
      event(`r208-ev-s-${o.id}`, String(o.lead_id), String(o.project_id), 'project_po_sent', String(o.created_by), Number(o.sent_at), { ...base, to: sgd(Number(o.total_minor)), due: dayWords(Number(o.due_on)) }),
      event(`r208-ev-a-${o.id}`, String(o.lead_id), String(o.project_id), 'project_po_answered', null, Number(o.vendor_answered_at), { ...base, answer: 'accepted', via: 'link', note: null }),
    ], 'write')
  }
  note(bills || pos ? `e · ${bills} paid supplier bills and ${pos} sent purchase orders put each project's trades on record at their quoted cost` : 'e · every project’s trades are on record')
}

/* ── f · the first screen ── */
/** What each open lead's member last heard, said the way a member writes a log (invented words — every one fits any renovation lead). */
const LAST_HEARD: readonly { channel: 'Call' | 'WhatsApp'; outcome: 'Connected' | 'Callback requested'; body: string }[] = [
  { channel: 'WhatsApp', outcome: 'Connected', body: 'Shared two layout options for the living room. They like the open one and will confirm after the weekend.' },
  { channel: 'Call', outcome: 'Connected', body: 'Keys are collected. Wants to start once the defects check is done — asked for our earliest site visit.' },
  { channel: 'Call', outcome: 'Callback requested', body: 'In a meeting — asked for a call back after 6 PM about the kitchen budget.' },
  { channel: 'WhatsApp', outcome: 'Connected', body: 'Sent the laminate samples list. They will drop by the studio to see them.' },
  { channel: 'Call', outcome: 'Connected', body: 'Comparing us with one other studio. Price is close; they want to see a finished kitchen of ours first.' },
  { channel: 'WhatsApp', outcome: 'Connected', body: 'Asked whether the wardrobe can run full height. Said yes and sent a photo of a past job.' },
  { channel: 'Call', outcome: 'Connected', body: 'Happy with the layout. Wants the electrical points marked on the plan before going further.' },
  { channel: 'WhatsApp', outcome: 'Callback requested', body: 'Travelling this week — asked us to call on Monday to go through the quote line by line.' },
  { channel: 'Call', outcome: 'Connected', body: 'Went through the quote. Fine with the carpentry; asked if the flooring can be done in stages.' },
  { channel: 'WhatsApp', outcome: 'Connected', body: 'Sent the 3D views. They love the feature wall and are checking the budget with family.' },
  { channel: 'Call', outcome: 'Connected', body: 'Loan approval came through. Ready to talk dates — prefers works to start after the school holidays.' },
  { channel: 'Call', outcome: 'Connected', body: 'Confirmed the bathroom tiles. Still deciding between two countertop options.' },
]
const RYAN = 'e920e218-7c5b-4ff9-a27b-e62d73c99367'

async function repairFirstScreen({ client, note }: Ctx): Promise<void> {
  const now = Math.floor(Date.now() / 1000)
  const say: string[] = []
  /* one overdue invoice, not two: Ryan's stage invoice (his transfer is waiting to be confirmed) falls due this week */
  const inv = await client.execute({ sql: `UPDATE project_invoices SET due_at = ? WHERE number = 'INV-2026-002' AND status = 'sent' AND due_at < ?`, args: [atDesk(now + 5 * DAY), now] })
  if (inv.rowsAffected) say.push('Ryan’s stage invoice falls due this week')
  /* …and Ryan's project carries no overdue bill: Woodcraft's, still being checked, falls due next week */
  const bill = await client.execute({ sql: `UPDATE supplier_bills SET due_on = ? WHERE reference = 'WC-2391' AND deleted_at IS NULL AND due_on < ?`, args: [atDesk(now + 6 * DAY), now] })
  if (bill.rowsAffected) say.push('Woodcraft’s bill on his project falls due next week')
  /* a lead that is Lost has no to-do weeks overdue */
  const stale = await client.execute({ sql: `UPDATE lead_tasks SET done = 1, updated_at = due_at + 7200 WHERE done = 0 AND due_at < ? AND lead_id IN (SELECT id FROM leads WHERE stage = 'Lost')`, args: [now - 14 * DAY] })
  if (stale.rowsAffected) say.push(`${stale.rowsAffected} to-dos weeks overdue on Lost leads are done`)
  /* a quote still in play is still valid */
  const valid = await client.execute({ sql: `UPDATE quotes SET valid_until = ? WHERE kind = 'quote' AND deleted_at IS NULL AND status IN ('Draft', 'Sent for Approval', 'Approved', 'Sent to Client') AND valid_until IS NOT NULL AND valid_until < ?`, args: [atDesk(now + 21 * DAY), now] })
  if (valid.rowsAffected) say.push(`${valid.rowsAffected} open quotes are valid for 21 more days`)
  /* Ryan's project is on track: the pressure test was signed off, and the stages still to come run from today */
  const blocked = await client.execute({ sql: `UPDATE project_milestones SET status = 'done', done_at = end_date + 2 * 86400, waiting_on = NULL, waiting_member_id = NULL, waiting_name = NULL, waiting_note = NULL, waiting_since = NULL, waiting_until = NULL
                                               WHERE project_id = ? AND status = 'blocked' AND deleted_at IS NULL`, args: [RYAN] })
  const ahead = await rowsOf(client, `SELECT id, start_date, end_date FROM project_milestones WHERE project_id = ? AND deleted_at IS NULL AND status IN ('in_progress', 'not_started') ORDER BY position`, [RYAN])
  const firstEnd = ahead.length ? Number(ahead[0]!.end_date) : null
  if (firstEnd !== null && firstEnd < now) {
    const push = Math.ceil((now + 8 * DAY - firstEnd) / DAY) * DAY   // the stage in progress ends in about 8 days; every later stage keeps its length and its gap
    for (const [i, m] of ahead.entries()) {
      await client.execute({ sql: `UPDATE project_milestones SET start_date = CASE WHEN ? = 1 THEN start_date ELSE start_date + ? END, end_date = end_date + ? WHERE id = ?`, args: [i === 0 ? 1 : 0, push, push, String(m.id)] })
    }
    await client.execute({ sql: `UPDATE projects SET target_end_date = (SELECT max(end_date) FROM project_milestones WHERE project_id = ? AND deleted_at IS NULL) WHERE id = ? AND target_end_date IS NOT NULL`, args: [RYAN, RYAN] })
    say.push('Ryan’s stages still to come run from today')
  }
  if (blocked.rowsAffected) say.push('his blocked stage is done')
  /* every open deal was spoken to in the last fortnight */
  const open = await rowsOf(client, `SELECT l.id, (SELECT member_id FROM lead_assignees a WHERE a.lead_id = l.id ORDER BY a.rowid LIMIT 1) AS member FROM leads l
                                     WHERE l.deleted_at IS NULL AND l.stage IN ('Contacted', 'Met', 'Quote Sent') AND NOT EXISTS (SELECT 1 FROM lead_notes n WHERE n.lead_id = l.id AND n.kind = 'contact' AND n.contacted_at > ?) ORDER BY l.created_at, l.id`, [now - 21 * DAY])
  let heard = 0
  for (const [i, l] of open.entries()) {
    const w = LAST_HEARD[i % LAST_HEARD.length]!
    const at = atDesk(now - (1 + ((i * 5) % 12)) * DAY) + (i % 6) * 3600   // one to twelve days ago, between 11:30 AM and 4:30 PM
    const next = atDesk(now + (2 + (i % 5)) * DAY)
    const id = `r208-contact-${String(l.id).slice(0, 8)}`
    const r = await client.execute({ sql: `INSERT OR IGNORE INTO lead_notes (id, lead_id, kind, body, channel, contacted_at, outcome, next_step_at, next_step_mode, author_id, created_at, updated_at) VALUES (?, ?, 'contact', ?, ?, ?, ?, ?, 'Call', ?, ?, ?)`,
                                     args: [id, String(l.id), w.body, w.channel, at, w.outcome, next, String(l.member ?? 'dane'), at + 300, at + 300] })
    if (r.rowsAffected) { heard++; await client.execute({ sql: `UPDATE leads SET updated_at = max(updated_at, ?) WHERE id = ?`, args: [at + 300, String(l.id)] }) }
  }
  if (heard) say.push(`${heard} open leads have a contact log from the last fortnight`)
  note(say.length ? `f · ${say.join(' · ')}` : 'f · the first screen reads as a studio on top of its work')
}

/* ── g · one story per project, and a team chat about the studio's own jobs ── */
/** [table, column, the words as they stood, the words now] — each a sentence that contradicted the records beside it. */
const REWORDS: readonly (readonly [string, string, string, string])[] = [
  /* Benjamin's kitchen: the countertop went in on Thursday 19 Nov (his messages say so) — the update, the issue and the lift agree */
  ['project_updates', 'body', 'the quartz top is templated — it arrives in about ten days.', 'the quartz top went in on Thursday — the sealant is clear, so it disappears against the stone.'],
  ['project_tickets', 'body', 'It started after the countertop went in.', 'It started after the hob went in.'],
  ['project_messages', 'body', 'Can the installer use the service lift? The main lift is being serviced that week.', 'Can the installer use lift B? Lift A is being serviced that week.'],
  ['project_messages', 'body', 'I’ve booked the service lift from 9 to 11 with the management office.', 'I’ve told the town council, and we’ll pad lift B from 9 to 11.'],
  ['ticket_replies', 'body', 'The side gate code is 4821.', 'I’ll be home to open the door.'],
  /* one Ah Seng — Woodcraft's: the plumber and the stone firm have their own names */
  ['ticket_replies', 'body', 'Asked Ah Seng (plumbing)', 'Asked Ravi (plumbing)'],
  ['ticket_replies', 'body', 'Booked — Ah Seng is coming', 'Booked — Ravi is coming'],
  ['notification_outbox', 'body', 'Booked — Ah Seng is coming', 'Booked — Ravi is coming'],
  ['notifications', 'body', 'Booked — Ah Seng is coming', 'Booked — Ravi is coming'],
  ['lead_tasks', 'external_name', 'Ah Seng Stone Works', 'Hup Lee Stone Works'],
  ['lead_events', 'detail', 'Ah Seng Stone Works', 'Hup Lee Stone Works'],
  /* the team chat talks about the studio's own jobs, on today's calendar */
  ['conversation_messages', 'body', 'check the carpentry margin on Benjamin’s quote before I send it', 'check the carpentry margin on Benjamin’s variation order before I send it'],
  ['conversation_messages', 'body', 'September timesheets', 'This month’s timesheets'],
  ['conversation_messages', 'body', 'site walk at the Tampines BTO on Thursday', 'site walk at Benjamin’s flat on Thursday'],
  ['conversation_messages', 'body', 'Tiler starts at the Bedok condo tomorrow', 'The carpenter is back at Ryan’s condo tomorrow'],
  /* Aisha's hold began on 18 Nov and runs to the new year */
  ['projects', 'on_hold_reason', 'Aisha is away until mid-November', 'Aisha is away until the new year'],
  ['purchase_orders', 'cancel_reason', 'Aisha is away until mid-November', 'Aisha is away until the new year'],
  ['lead_events', 'detail', 'Aisha is away until mid-November', 'Aisha is away until the new year'],
]
const BENJAMIN_LEAD = '2b6d6bfc-5d25-48c8-904a-6f7a7c85cec3'
/** The kitchen's to-dos, done — the cabinets and the countertop are in. */
const KITCHEN_DONE = ['Order the kitchen cabinets', 'Install the kitchen cabinets', 'Install the quartz countertop'] as const

async function repairStories({ client, note }: Ctx): Promise<void> {
  let reworded = 0
  for (const [table, column, from, to] of REWORDS) {
    if (!(await hasColumn(client, table, column))) continue
    reworded += (await client.execute({ sql: `UPDATE "${table}" SET "${column}" = replace("${column}", ?, ?) WHERE instr("${column}", ?) > 0`, args: [from, to, from] })).rowsAffected
  }
  const done = await client.execute({ sql: `UPDATE lead_tasks SET done = 1, updated_at = min(due_at, CAST(strftime('%s', 'now') AS INTEGER) - 3 * 86400) WHERE lead_id = ? AND done = 0 AND title IN (${KITCHEN_DONE.map(() => '?').join(', ')})`, args: [BENJAMIN_LEAD, ...KITCHEN_DONE] })
  note(reworded || done.rowsAffected ? `g · ${reworded} sentences agree with their records · ${done.rowsAffected} kitchen to-dos done on Benjamin’s project` : 'g · every project tells one story')
}

/* ── h · Olivia Martinez, a lead a studio would recognise ── */
const OLIVIA = '2bc08444-0409-47c3-9675-0750977c5838'
const OLIVIA_WAS = { phone: '91234567', email: 'demo@openmaison.com', address: '12 Marina Boulevard, Singapore 123456' }
const OLIVIA_IS = { phone: '96158204', email: 'olivia.martinez@example.com', address: 'Blk 271C Punggol Walk, #09-152, Singapore 823271' }
/** Her twelve drawings, named (they were all "Q-101"). */
const OLIVIA_FILES = [
  'Floor plan — existing', 'Floor plan — proposed', 'Floor plan — option B', 'Electrical points plan', 'Kitchen layout', 'Carpentry layout',
  'Tiling layout', 'Furniture layout', 'Site measurements', 'Ceiling plan', 'Bathroom layout', 'Wardrobe elevations',
] as const
const PLACEHOLDER = 'This is a length of a task title entered by the owner/admin/designer'
const OLIVIA_TASKS: Record<string, string> = {
  'Send the revised material board to the client': 'Swap the walnut laminate for the lighter oak she liked, and add the two countertop samples.',
  'Share portfolio deck and studio introduction': 'The deck with the three 4-room resale flats — she asked for kitchens like hers.',
  'Book the showroom visit slot': 'Saturday morning suits her best. Hold the 11 AM slot.',
}
const stampWords = (sec: number) => {
  const d = new Date((sec + 8 * 3600) * 1000), h = d.getUTCHours()
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

async function repairOlivia({ client, note }: Ctx): Promise<void> {
  const [lead] = await rowsOf(client, `SELECT stage, created_at FROM leads WHERE id = ? AND deleted_at IS NULL`, [OLIVIA])
  if (!lead) { note('h · no Olivia Martinez'); return }
  const say: string[] = []
  /* her own details, wherever a paper copied them */
  const free = (await rowsOf(client, `SELECT 1 AS x FROM leads WHERE phone = ? AND id <> ?`, [OLIVIA_IS.phone, OLIVIA])).length === 0
  const who = await client.execute({ sql: `UPDATE leads SET email = ?, phone = CASE WHEN ? = 1 THEN ? ELSE phone END, property_address = ? WHERE id = ? AND (email = ? OR property_address = ?)`,
                                     args: [OLIVIA_IS.email, free ? 1 : 0, OLIVIA_IS.phone, OLIVIA_IS.address, OLIVIA, OLIVIA_WAS.email, OLIVIA_WAS.address] })
  if (who.rowsAffected) {
    await client.execute({ sql: `UPDATE quotes SET site_address = ? WHERE lead_id = ? AND site_address = ?`, args: [OLIVIA_IS.address, OLIVIA, OLIVIA_WAS.address] })
    if (free) await client.execute({ sql: `UPDATE contracts SET recipient_phone = replace(recipient_phone, ?, ?) WHERE lead_id = ? AND instr(recipient_phone, ?) > 0`, args: [OLIVIA_WAS.phone, OLIVIA_IS.phone, OLIVIA, OLIVIA_WAS.phone] })
    say.push('her phone, email and flat are her own')
  }
  /* her drawings, named */
  const files = await rowsOf(client, `SELECT id FROM lead_files WHERE lead_id = ? AND kind <> 'folder' AND name = 'Q-101' ORDER BY created_at, id`, [OLIVIA])
  for (const [i, f] of files.entries()) await client.execute({ sql: `UPDATE lead_files SET name = ? WHERE id = ?`, args: [OLIVIA_FILES[i % OLIVIA_FILES.length]!, String(f.id)] })
  if (files.length) say.push(`${files.length} drawings named`)
  /* her to-dos and her note say something */
  let words = 0
  for (const [title, description] of Object.entries(OLIVIA_TASKS)) words += (await client.execute({ sql: `UPDATE lead_tasks SET description = ? WHERE lead_id = ? AND title = ? AND description = ?`, args: [description, OLIVIA, title, PLACEHOLDER] })).rowsAffected
  words += (await client.execute({ sql: `UPDATE lead_tasks SET description = NULL WHERE description = ?`, args: [PLACEHOLDER] })).rowsAffected
  words += (await client.execute({ sql: `UPDATE lead_notes SET title = 'Two cats at home', body = 'Wants scratch-resistant laminates and a hidden litter cabinet by the service yard.' WHERE lead_id = ? AND title = 'Customer has 10 cats'`, args: [OLIVIA] })).rowsAffected
  if (words) say.push('her to-dos and note read as a member wrote them')
  /* an owner, and the stage her records say: she was contacted twice — New → Contacted, with its log (REG-343: a state needs its trail) */
  const owned = await client.execute({ sql: `INSERT INTO lead_assignees (id, lead_id, member_id, assigned_at) SELECT 'r208-olivia-dane', ?, 'dane', ? WHERE NOT EXISTS (SELECT 1 FROM lead_assignees WHERE lead_id = ?)`, args: [OLIVIA, Number(lead.created_at) + 2 * 3600, OLIVIA] })
  if (owned.rowsAffected) say.push('Dane owns her')
  if (lead.stage === 'New') {
    const contacts = await rowsOf(client, `SELECT channel, contacted_at, outcome, next_step_at, next_step_mode, created_at FROM lead_notes WHERE lead_id = ? AND kind = 'contact' ORDER BY contacted_at`, [OLIVIA])
    const [shape] = await rowsOf(client, `SELECT payload FROM stage_logs WHERE from_stage = 'New' AND to_stage = 'Contacted' AND lead_id <> ? ORDER BY created_at LIMIT 1`, [OLIVIA])
    if (contacts.length && shape) {
      const payload = JSON.parse(String(shape.payload)) as Record<string, unknown>
      payload.assignees = ['dane']
      payload.logs = contacts.map((c) => ({ channel: String(c.channel), when: stampWords(Number(c.contacted_at)), outcome: String(c.outcome), nextStepWhen: c.next_step_at ? stampWords(Number(c.next_step_at)) : '', nextStepMode: String(c.next_step_mode ?? ''), files: [], notes: '', collapsed: false }))
      const at = Number(contacts[0]!.created_at)
      await client.batch([
        { sql: `INSERT OR IGNORE INTO stage_logs (id, lead_id, from_stage, to_stage, payload, created_at, moved_by) VALUES ('r208-olivia-contacted', ?, 'New', 'Contacted', ?, ?, 'dane')`, args: [OLIVIA, JSON.stringify(payload), at] },
        { sql: `UPDATE leads SET stage = 'Contacted', seen_at = coalesce(seen_at, ?) WHERE id = ?`, args: [at, OLIVIA] },
      ], 'write')
      say.push('she is in Contacted, with its log')
    }
  }
  note(say.length ? `h · Olivia Martinez — ${say.join(' · ')}` : 'h · Olivia Martinez reads as a lead a studio would recognise')
}

/** The checks the main repair prints: [label, a query that returns the offending rows]. */
export function salesDemoChecks(): [string, string][] {
  const named = NAMED_IN.filter(([t]) => t === 'quote_comparisons' || t === 'stage_logs')
    .map(([t, c]) => STUDIO_RENAMES.map(([from]) => `SELECT '${t}.${c}' FROM "${t}" WHERE instr("${c}", '${from}') > 0`).join(' UNION ALL ')).join(' UNION ALL ')
  return [
    ['the sales demo (R208 a): no lead carries a personal Gmail address from the test import', `SELECT name FROM leads WHERE delete_reason = 'Test data' OR id = '${CHERYL}' AND email LIKE '%@gmail.com'`],
    ['the sales demo (R208 b): no row names a real studio as the competitor', named],
    ['the sales demo (R208 c): no quote’s Notes say "inclusive of GST" above a GST line', `SELECT number FROM quotes WHERE notes_html LIKE '%Prices are inclusive of GST%'`],
    ['the sales demo (R208 h): no to-do carries the mock’s placeholder description', `SELECT title FROM lead_tasks WHERE description = '${PLACEHOLDER}'`],
    ['the sales demo (R208 h): Olivia Martinez has an owner and her stage’s log', `SELECT name FROM leads l WHERE l.id = '${OLIVIA}' AND l.deleted_at IS NULL AND (NOT EXISTS (SELECT 1 FROM lead_assignees a WHERE a.lead_id = l.id) OR (l.stage = 'Contacted' AND NOT EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Contacted')))`],
    ['the sales demo (R208 e): a completed project has its trades’ bills on record', `SELECT p.number FROM projects p WHERE p.deleted_at IS NULL AND p.stage = 'completed' AND (SELECT count(*) FROM supplier_bills b WHERE b.project_id = p.id AND b.deleted_at IS NULL) < 5`],
    ['the sales demo (R208 e): a bill R208 wrote is paid in full, once', `SELECT b.id FROM supplier_bills b WHERE b.id LIKE 'r208-bill-%' AND (SELECT coalesce(sum(o.amount_minor), 0) FROM payments_out o WHERE o.bill_id = b.id AND o.reversed_at IS NULL) <> b.total_minor`],
  ]
}
