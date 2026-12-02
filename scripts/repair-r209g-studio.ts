/*
 * ── R209 g · The studio's own face and its lists (the sales demo, round 16) ──
 *   brand (tagline · links · review link) · phones for the four members without one (and the two WhatsApp alerts that had nowhere to go) ·
 *   a branded house style as the default quote (published, with its version) · task templates · Issues · Chat · Visualizer designs with their
 *   renders and credits · a flattering X-Ray recent. Every part is idempotent and keeps its trail (REG-343).
 */
import { PRESETS } from '../lib/templates/presets'
import { compareQuotes, ENGINE, type YourLine } from '../lib/xray/compare'
import { readOtherQuote } from '../lib/xray/reference'
import { yourLinesFrom } from '../lib/xray/lines'
import { D, H, one, rowsOf, type R209Ctx } from './r209-kit'

const PHONES: Record<string, string> = { dane: '92710384', james: '94185267', alex: '81936024', huimin: '90357418' }

/* ── chat ── */
type Msg = [string, string, number]   // author id · body · minutes after the conversation's first message
const NAME: Record<string, string> = { dane: 'Dane', james: 'James', sarah: 'Sarah', michelle: 'Michelle', germaine: 'Germaine', alex: 'Alex', huimin: 'Hui Min' }
const CHATS: { id: string; kind: 'group' | 'direct' | 'lead'; name?: string; lead?: string; by: string; members: string[]; daysAgo: number; msgs: Msg[]; unreadFor?: string }[] = [
  { id: 'r209-design-team', kind: 'group', name: 'Design team', by: 'james', members: ['dane', 'james', 'sarah', 'michelle', 'germaine', 'alex'], daysAgo: 6, unreadFor: 'alex', msgs: [
    ['james', 'Quick one for everyone: Friday’s design review is moved to 3 PM. Bring your boards for the open quotes.', 0],
    ['sarah', 'Will do. I’ll show the Harpreet scheme — she liked the oak and the white together.', 14],
    ['michelle', 'I have Vivien’s kitchen options ready. Two layouts, one with the island.', 22],
    ['dane', 'Good. Please keep each board to one page so we can go through them quickly.', 31],
    ['alex', 'Understood. I’ll bring the One Pearl Bank samples as well.', 55],
  ] },
  { id: 'r209-direct-ds', kind: 'direct', by: 'dane', members: ['dane', 'sarah'], daysAgo: 4, msgs: [
    ['dane', 'Sarah, Harpreet asked about the vinyl colour again. Can you send her the two swatches tonight?', 0],
    ['sarah', 'Yes, I’ll WhatsApp the photos after dinner. She prefers the lighter one.', 18],
    ['dane', 'Perfect. If she says yes, we can confirm the quote this week.', 25],
    ['sarah', 'I’ll tell you as soon as she replies.', 27],
  ] },
  { id: 'r209-lead-harpreet', kind: 'lead', lead: 'Harpreet Kaur', by: 'sarah', members: ['sarah', 'alex', 'dane'], daysAgo: 3, msgs: [
    ['sarah', 'Harpreet has the quote and likes it. She’s still comparing one other studio, so I’d follow up on Thursday.', 0],
    ['alex', 'I can drop by with the tile samples before then. She’s near the office.', 20],
    ['dane', 'Do that. Keep the kitchen as quoted — the carpentry margin is already thin.', 35],
  ] },
  { id: 'r209-lead-vivien', kind: 'lead', lead: 'Vivien Lee', by: 'sarah', members: ['sarah', 'dane', 'james'], daysAgo: 2, msgs: [
    ['sarah', 'Vivien’s husband saw the quote last night and asked for a phased option. Maybe the wardrobes in a second stage?', 0],
    ['james', 'That works. Price the second stage separately, so she can say yes to the first today.', 15],
    ['sarah', 'On it.', 17],
  ] },
]

/* ── Issues ── */
const TICKETS: { project: string; category: string; subject: string; body: string; status: string; by: string; who: string; daysAgo: number; reply: string; resolvedAfter?: number }[] = [
  { project: 'P-2026-001', category: 'Site cleanliness', subject: 'Dust left on the new vinyl floor', body: 'The floor in the corridor is covered in a thin layer of plaster dust after the ceiling work.', status: 'in_progress', by: 'michelle', who: 'Ryan D’Souza', daysAgo: 4, reply: 'Sorry about that, Ryan. Our cleaner will do a full wipe-down on Wednesday morning, before the painter arrives.' },
  { project: 'P-2026-002', category: 'Timeline', subject: 'Can the tiler start a day earlier?', body: 'We will be away from the 14th. If the tiler can start on the 11th, the bathroom could be finished before we leave.', status: 'in_progress', by: 'germaine', who: 'Benjamin Han', daysAgo: 5, reply: 'We have asked the tiler. He can start on the 11th if the waterproofing test passes on Monday. We will confirm by Tuesday.' },
  { project: 'P-2025-001', category: 'Quality of work', subject: 'Wardrobe hinge is loose', body: 'The top hinge of the left wardrobe door has come loose.', status: 'resolved', by: 'sarah', who: 'Shalini Menon', daysAgo: 12, reply: 'Our carpenter tightened and re-aligned the hinge on his visit. It is covered by the 12-month warranty, so there is no charge.', resolvedAfter: 3 },
  { project: 'P-2026-006', category: 'Quality of work', subject: 'Balcony door lock is stiff', body: 'The lock on the balcony sliding door takes two tries to turn.', status: 'closed', by: 'sarah', who: 'Lionel Tay', daysAgo: 20, reply: 'The lock has been oiled and adjusted. Please tell us here if it sticks again.', resolvedAfter: 2 },
]

/* ── Visualizer ── */
const DESIGNS: { id: string; kind: 'lead' | 'personal'; lead?: string; name: string; by: string; daysAgo: number; folder?: string; rooms: { name: string; key: 'living-room' | 'bedroom' | 'kitchen'; jobs: { style: string; q: 'fast' | 'high' }[] }[] }[] = [
  { id: 'r209-vis-benjamin', kind: 'lead', lead: 'Benjamin Han', name: 'Benjamin Han', by: 'germaine', daysAgo: 24, rooms: [{ name: 'Living room', key: 'living-room', jobs: [{ style: 'Scandinavian', q: 'fast' }, { style: 'Modern', q: 'fast' }] }, { name: 'Kitchen', key: 'kitchen', jobs: [{ style: 'Japandi', q: 'high' }] }] },
  { id: 'r209-vis-showflat', kind: 'personal', name: 'Showflat — bedroom ideas', by: 'dane', daysAgo: 9, folder: 'lf-visualizer-showroom', rooms: [{ name: 'Master bedroom', key: 'bedroom', jobs: [{ style: 'Japandi', q: 'fast' }, { style: 'Minimalist', q: 'fast' }, { style: 'Wabi-sabi', q: 'high' }] }] },
]
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export async function repairStudio({ client, sid, note, S0 }: R209Ctx): Promise<void> {
  const say: string[] = []
  /* brand: a tagline, links and the review link — on the studio's own record, never invented figures */
  const [brand] = await rowsOf(client, `SELECT value FROM settings WHERE key = 'brand'`)
  if (brand) {
    const b = JSON.parse(String(brand.value)) as { details: Record<string, unknown> }
    const d = b.details
    const want: Record<string, unknown> = { tagline: 'Homes that still work ten years on', socials: { website: 'https://www.demostudio.sg', instagram: 'https://www.instagram.com/demostudio.sg', facebook: 'https://www.facebook.com/demostudio.sg', whatsapp: 'https://wa.me/6580305129' }, reviewLink: 'https://g.page/r/demo-studio/review' }
    let changed = false
    for (const [k, v] of Object.entries(want)) if (!d[k] || (typeof d[k] === 'object' && !Object.keys(d[k] as object).length)) { d[k] = v; changed = true }
    if (changed) { await client.execute({ sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'brand'`, args: [JSON.stringify(b), S0] }); say.push('a tagline, links and a review link') }
  }
  /* phones, and the two WhatsApp alerts that had nowhere to go now went to them */
  let ph = 0
  for (const [id, phone] of Object.entries(PHONES)) ph += (await client.execute({ sql: `UPDATE members SET phone = ? WHERE id = ? AND (phone IS NULL OR phone = '')`, args: [phone, id] })).rowsAffected
  for (const o of await rowsOf(client, `SELECT id, member_id FROM notification_outbox WHERE status = 'no_address'`)) {
    const p = PHONES[String(o.member_id)]
    if (p) { await client.execute({ sql: `UPDATE notification_outbox SET to_address = ?, status = 'sent', error = NULL WHERE id = ?`, args: [`65${p}`, String(o.id)] }); ph++ }
  }
  if (ph) say.push(`${ph} phone numbers`)

  /* the default quote: the Scope house style in the studio's brand — published as v1, the plain Default Quote PDF stays beside it */
  const scope = PRESETS.find((p) => p.key === 'scope')!
  const tid = sid('Demo Studio Quotation', 'quote_template_r209')
  if (!(await one(client, `SELECT 1 AS x FROM quote_templates WHERE id = ?`, [tid]))) {
    const at = S0 - 20 * D + 10 * H
    const design = JSON.stringify({ design: scope.design(), defaults: scope.defaults })
    await client.execute({ sql: `UPDATE quote_templates SET is_default = 0 WHERE is_default = 1`, args: [] })
    await client.execute({ sql: `INSERT INTO quote_templates (id, name, kind, is_default, last_used_at, created_at, status, version, published_at, updated_at, updated_by, paper, design_json, defaults_json, note) VALUES (?, 'Demo Studio Quotation', 'design', 1, NULL, ?, 'published', 1, ?, ?, 'dane', ?, ?, ?, 'The studio’s own quotation: the letterhead, client and quote details, a unit column, the payment terms and the accreditation badges.')`,
      args: [tid, at, at, at, scope.paper, JSON.stringify(scope.design()), JSON.stringify(scope.defaults)] })
    await client.execute({ sql: `INSERT INTO quote_template_versions (id, template_id, version, design_json, defaults_json, note, published_at, published_by) VALUES (?, ?, 1, ?, ?, 'First published', ?, 'dane')`, args: [sid(tid, 'quote_template_version_r209'), tid, JSON.stringify(scope.design()), JSON.stringify(scope.defaults), at] })
    void design
    say.push('Demo Studio Quotation is the default quote')
  }
  /* (the sales demo 2026-12-02 — rq-k3) The studio's "Default Quote PDF" (the Letter house style's copy) sets its Notes block in 7.5 pt
     (10 px) and the note prints under the quote's total at that size. No printed text is smaller than 10.5 px at 1:1 (8 pt = 10.67 px), so
     the studio's own templates take a Notes block that is set smaller at 8 pt — here, on the studio's rows; the Letter house style is a
     pixel copy of a real paper and stays as drawn. Idempotent: only a Notes block set under 8 is raised; each template's published versions
     and open draft keep in step. */
  {
    const raise = (json: string | null): string | null => {
      if (!json) return null
      let hit = false
      const walk = (n: unknown): void => {
        if (Array.isArray(n)) { n.forEach(walk); return }
        if (!n || typeof n !== 'object') return
        const o = n as Record<string, unknown>
        const st = o.style as Record<string, unknown> | undefined
        if (o.kind === 'notes' && st && typeof st.size === 'number' && st.size < 8) { st.size = 8; hit = true }
        Object.values(o).forEach(walk)
      }
      const parsed = JSON.parse(json) as unknown
      walk(parsed)
      return hit ? JSON.stringify(parsed) : null
    }
    let raised = 0
    for (const col of ['design_json', 'draft_json'] as const) {
      for (const t of await rowsOf(client, `SELECT id, ${col} AS j FROM quote_templates WHERE ${col} IS NOT NULL`)) {
        const next = raise(String(t.j))
        if (next) { await client.execute({ sql: `UPDATE quote_templates SET ${col} = ? WHERE id = ?`, args: [next, String(t.id)] }); raised++ }
      }
    }
    for (const v of await rowsOf(client, `SELECT id, design_json AS j FROM quote_template_versions`)) {
      const next = raise(String(v.j))
      if (next) { await client.execute({ sql: `UPDATE quote_template_versions SET design_json = ? WHERE id = ?`, args: [next, String(v.id)] }); raised++ }
    }
    if (raised) say.push(`${raised} quote template design(s) given Notes at 8 pt (no printed text under 10.5 px)`)
  }

  /* task templates */
  const TT: [string, string, string, [string, number][]][] = [
    ['Site visit checklist', 'lf-tasks-meetings', 'dane', [['Confirm the visit time with the client', 0], ['Measure every room and the ceiling heights', 1], ['Photograph the wet areas and the service yard', 1], ['Note what the client wants to keep', 1], ['Send the summary within a day', 2]]],
    ['Quote follow-up', 'lf-tasks-followup', 'dane', [['Send the quote and a short cover note', 0], ['Check the client has opened it', 2], ['Call to answer questions', 4], ['Offer a phased option if the price is a worry', 6]]],
    ['Handover checklist', 'lf-tasks-followup', 'james', [['Walk the unit with the client and list defects', 0], ['Fix every defect on the list', 5], ['Final clean and photographs', 7], ['Hand over the keys and the warranty card', 8], ['Ask for a review', 12]]],
  ]
  let tmpl = 0
  for (const [name, folder, by, tasks] of TT) {
    const id = sid(name, 'task_template_r209')
    const r = await client.execute({ sql: `INSERT OR IGNORE INTO task_templates (id, name, keep_members, keep_description, created_at, created_by, updated_at, folder_id) VALUES (?, ?, 1, 1, ?, ?, ?, ?)`, args: [id, name, S0 - 30 * D + 9 * H, by, S0 - 30 * D + 9 * H, folder] })
    if (r.rowsAffected) { tmpl++; for (const [i, [title, due]] of tasks.entries()) await client.execute({ sql: `INSERT OR IGNORE INTO template_tasks (id, template_id, title, description, kind, sort_order, member_ids, tag_ids, due_days) VALUES (?, ?, ?, NULL, 'General', ?, '[]', '[]', ?)`, args: [sid(`${id}:${i}`, 'template_task_r209'), id, title, i, due] }) }
  }
  if (tmpl) say.push(`${tmpl} task templates`)

  /* Issues */
  let tk = 0
  const year = new Date(S0 * 1000).getFullYear()
  let seq = Number((await one(client, `SELECT count(*) AS n FROM project_tickets`))?.n ?? 0)
  for (const t of TICKETS) {
    const id = sid(t.subject, 'ticket_r209')
    if (await one(client, `SELECT 1 AS x FROM project_tickets WHERE id = ?`, [id])) continue
    const p = await one(client, `SELECT id, lead_id, name FROM projects WHERE number = ? AND deleted_at IS NULL`, [t.project])
    if (!p) continue
    const client_ = await one(client, `SELECT id FROM homeowner_profiles WHERE name = ?`, [t.who]).catch(() => undefined)
    const at = (S0 - t.daysAgo * D + 10 * H) * 1000, rep = at + 3 * 3_600_000
    const done = t.resolvedAfter ? rep + t.resolvedAfter * 86_400_000 : null
    seq++
    await client.execute({ sql: `INSERT INTO project_tickets (id, project_id, lead_id, number, category, subject, body, photos, status, priority, assignee_id, raised_kind, raised_by_id, raised_by_name, resolved_at, resolved_by, closed_at, closed_by, last_client_at, last_studio_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 'normal', ?, 'client', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, String(p.id), String(p.lead_id), `T-${year}-${String(100 + seq).slice(1).padStart(3, '0')}`, t.category, t.subject, t.body, t.status, t.by, client_?.id ? String(client_.id) : null, t.who, done, done ? NAME[t.by]! : null, t.status === 'closed' ? done : null, t.status === 'closed' ? t.who : null, at, done ?? rep, at, done ?? rep] })
    await client.execute({ sql: `INSERT INTO ticket_replies (id, ticket_id, author_kind, author_id, author_name, body, photos, internal, event, created_at) VALUES (?, ?, 'studio', ?, ?, ?, NULL, 0, NULL, ?)`, args: [sid(id, 'ticket_reply_r209'), id, t.by, NAME[t.by]!, t.reply, rep] })
    if (done) await client.execute({ sql: `INSERT INTO ticket_replies (id, ticket_id, author_kind, author_id, author_name, body, photos, internal, event, created_at) VALUES (?, ?, 'studio', ?, ?, '', NULL, 0, 'resolved', ?)`, args: [sid(id, 'ticket_resolved_r209'), id, t.by, NAME[t.by]!, done] })
    if (done && t.status === 'closed') await client.execute({ sql: `INSERT INTO ticket_replies (id, ticket_id, author_kind, author_id, author_name, body, photos, internal, event, created_at) VALUES (?, ?, 'client', ?, ?, '', NULL, 0, 'closed', ?)`, args: [sid(id, 'ticket_closed_r209'), id, client_?.id ? String(client_.id) : null, t.who, done + 3_600_000] })
    await client.execute({ sql: `INSERT OR IGNORE INTO lead_events (id, lead_id, kind, actor_id, at, detail, project_id) VALUES (?, ?, 'project_ticket_raised', NULL, ?, ?, ?)`, args: [sid(id, 'ticket_event_r209'), String(p.lead_id), Math.floor(at / 1000), JSON.stringify({ name: String(p.name), number: t.project, id, title: t.subject, kind: `T-${year}-${String(100 + seq).slice(1).padStart(3, '0')}`, by: 'client', person: t.who }), String(p.id)] })
    tk++
  }
  if (tk) say.push(`${tk} issues with their replies`)

  /* Chat */
  let ch = 0
  for (const c of CHATS) {
    const first = (S0 - c.daysAgo * D + 9 * H) * 1000
    const lead = c.lead ? await one(client, `SELECT id FROM leads WHERE name = ? AND deleted_at IS NULL`, [c.lead]) : undefined
    if (c.lead && !lead) continue
    const pair = c.kind === 'direct' ? [...c.members].sort().join('|') : null
    const r = await client.execute({ sql: `INSERT OR IGNORE INTO conversations (id, kind, name, lead_id, pair_key, created_by, created_at, last_message_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, args: [c.id, c.kind, c.name ?? null, lead ? String(lead.id) : null, pair, c.by, first, first + c.msgs[c.msgs.length - 1]![2] * 60_000] })
    if (!r.rowsAffected) continue
    ch++
    for (const m of c.members) await client.execute({ sql: `INSERT OR IGNORE INTO conversation_participants (conversation_id, member_id, added_by, added_at) VALUES (?, ?, ?, ?)`, args: [c.id, m, c.by, first] })
    for (const [i, [who, body, min]] of c.msgs.entries()) await client.execute({ sql: `INSERT OR IGNORE INTO conversation_messages (id, conversation_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`, args: [`${c.id}-${i + 1}`, c.id, who, NAME[who]!, body, first + min * 60_000] })
    const last = first + c.msgs[c.msgs.length - 1]![2] * 60_000
    for (const m of c.members) await client.execute({ sql: `INSERT OR IGNORE INTO chat_reads (reader_kind, reader_id, project_id, read_at) VALUES ('member', ?, ?, ?)`, args: [m, `chat:${c.id}`, m === c.unreadFor ? first : last + 5 * 60_000] })
  }
  if (ch) say.push(`${ch} conversations`)

  /* Visualizer: designs with finished renders, each paid for from the credits — the ledger's sum still equals the balance */
  let designs = 0, jobs = 0
  const lastAt = Number((await one(client, `SELECT max(created_at) AS t FROM credit_ledger`))?.t ?? 0)
  const afterLast = S0 + Math.ceil((lastAt - S0) / D) * D
  let balance = Number((await one(client, `SELECT balance_after AS b FROM credit_ledger ORDER BY created_at DESC, rowid DESC LIMIT 1`))?.b ?? 0)
  let spent = 0
  for (const [gi, g] of DESIGNS.entries()) {
    const lead = g.lead ? await one(client, `SELECT id FROM leads WHERE name = ? AND deleted_at IS NULL`, [g.lead]) : undefined
    if (g.lead && !lead) continue
    const at = Math.min(S0 - 2 * D, afterLast + (1 + gi * 5) * D) + 11 * H   // after the last charge, so the ledger's order and its balances agree
    const added = (await client.execute({ sql: `INSERT OR IGNORE INTO visualizer_designs (id, kind, lead_id, name, folder_id, custom_json, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)`, args: [g.id, g.kind, lead ? String(lead.id) : null, g.name, g.folder ?? null, g.by, at, at + 3600] })).rowsAffected
    if (!added) continue
    designs++
    for (const [ri, room] of g.rooms.entries()) {
      const rid = sid(`${g.id}:${room.name}`, 'project_room_r209')
      await client.execute({ sql: `INSERT OR IGNORE INTO project_rooms (id, design_id, lead_id, project_id, name, original_image_url, sample_key, source_file_id, detection_json, state_json, position, created_by, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, ?, NULL, ?, NULL, ?, ?, ?, ?)`,
        args: [rid, g.id, lead ? String(lead.id) : null, room.name, `/visualizer/samples/${room.key}/original.jpg`, room.key, JSON.stringify({ kind: 'photo', source: 'sample', context: `a ${room.name.toLowerCase()} photographed on site`, surfaces: [], furniture: [] }), ri, g.by, at + 120, at + 3600] })
      for (const [ji, job] of room.jobs.entries()) {
        const jid = sid(`${rid}:${ji}`, 'render_job_r209')
        const when = at + 600 * (ji + 1) + ri * 3600
        const variant = [{ id: 1, n: ji + 1, imageUrl: `/visualizer/samples/${room.key}/${slug(job.style)}.jpg`, materials: [], parentKey: '__original__', applied: { kind: 'restyle', surfaces: [], furniture: [], style: job.style, lighting: null, note: null, palette: null, scope: null, caveat: null }, finishes: { surfaces: {}, removed: [], customized: {}, reshaped: false, emptied: false, fromSketch: false, style: job.style, lighting: null }, deletedAt: null }]
        const ok = (await client.execute({ sql: `INSERT OR IGNORE INTO render_jobs (id, room_id, lead_id, project_id, model, status, kind, style, variants_json, created_by, created_at, completed_at) VALUES (?, ?, ?, NULL, ?, 'completed', 'restyle', ?, ?, ?, ?, ?)`, args: [jid, rid, lead ? String(lead.id) : null, job.q, job.style, JSON.stringify(variant), g.by, when, when + 40] })).rowsAffected
        if (!ok) continue
        jobs++
        const cost = job.q === 'high' ? 20 : 10
        balance -= cost; spent += cost
        await client.execute({ sql: `INSERT OR IGNORE INTO credit_ledger (id, member_id, action_key, credits, balance_after, reason, ref_id, created_at) VALUES (?, ?, ?, ?, ?, 'spend', ?, ?)`, args: [sid(jid, 'credit_r209'), g.by, job.q === 'high' ? 'render_pro' : 'render_fast', -cost, balance, `render:${jid}`, when] })
      }
    }
  }
  if (spent) await client.execute({ sql: `UPDATE studio_credit_balances SET plan_credits = plan_credits - ?, updated_at = ? WHERE id = 'studio'`, args: [spent, S0] })
  if (designs) say.push(`${designs} Visualizer designs with ${jobs} renders (${spent} credits)`)

  /* X-Ray: a recent that flatters — the studio's small kitchen-and-baths quote against Ninefold's, which comes out cheaper there */
  const q = await one(client, `SELECT id, lead_id, title, amount_minor FROM quotes WHERE number = 'OM-10001' AND deleted_at IS NULL`)
  const other = readOtherQuote('Ninefold Studio Sales Contract.pdf')
  if (q && other) {
    const id = sid('xray-3', 'quote_comparison_r209')
    if (!(await one(client, `SELECT 1 AS x FROM quote_comparisons WHERE id = ?`, [id]))) {
      const rows = await rowsOf(client, `SELECT id, parent_id, kind, status, position, optional, print_as, print_as_text, name, description, category, room, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct FROM quote_items WHERE quote_id = ?`, [String(q.id)])
      const yours: YourLine[] = yourLinesFrom(rows.map((r) => ({ id: String(r.id), parentId: (r.parent_id as string | null) ?? null, kind: String(r.kind), status: String(r.status), position: Number(r.position), optional: Number(r.optional) === 1, printAs: (r.print_as as string | null) ?? null, printAsText: (r.print_as_text as string | null) ?? null, name: String(r.name ?? ''), description: (r.description as string | null) ?? null, category: (r.category as string | null) ?? null, room: (r.room as string | null) ?? null, qty: Number(r.qty), unit: (r.unit as string | null) ?? null, costMinor: Number(r.cost_minor), markupMinor: Number(r.markup_minor), discountPct: Number(r.discount_pct), gstPct: Number(r.gst_pct) })) as never)
      const lead = await one(client, `SELECT name FROM leads WHERE id = ?`, [String(q.lead_id)])
      const studio = String(JSON.parse(String((await one(client, `SELECT value FROM settings WHERE key = 'brand'`))?.value ?? '{}')).details?.name ?? 'Demo Studio Pte Ltd')
      const label = `OM-10001 · ${String(q.title)}`
      const result = compareQuotes(yours, other, { yourLabel: label, yourStudio: studio, clientName: lead ? String(lead.name) : null, quoteTotalMinor: Number(q.amount_minor) })
      await client.execute({ sql: `INSERT INTO quote_comparisons (id, lead_id, quote_id, your_label, other_studio, other_file, result_json, created_by, created_at, inputs_json, engine) VALUES (?, ?, ?, ?, ?, 'Ninefold Studio Sales Contract.pdf', ?, 'dane', ?, ?, ?)`,
        args: [id, String(q.lead_id), String(q.id), label, other.studio, JSON.stringify(result), S0 - 1 * D + 15 * H, JSON.stringify({ yours, theirs: other.lines }), ENGINE] })
      say.push('a like-for-like X-Ray recent that comes out in the studio’s favour')
    }
  }
  /* a reading kept from before a quote's lines changed is read again from the quote as it is now (the same two quotes, the same date and maker) */
  let reread = 0
  for (const c of await rowsOf(client, `SELECT c.id, c.quote_id, c.your_label, c.other_file, q.amount_minor, q.number, q.title, l.name AS lead_name, json_extract(c.result_json, '$.quoteTotalMinor') AS was FROM quote_comparisons c JOIN quotes q ON q.id = c.quote_id LEFT JOIN leads l ON l.id = c.lead_id WHERE c.deleted_at IS NULL`)) {
    const label = `${String(c.number)} · ${String(c.title)}`
    if (Number(c.was) === Number(c.amount_minor) && String(c.your_label) === label) continue
    const o = readOtherQuote(String(c.other_file))
    if (!o) continue
    const rows = await rowsOf(client, `SELECT id, parent_id, kind, status, position, optional, print_as, print_as_text, name, description, category, room, qty, unit, cost_minor, markup_minor, discount_pct, gst_pct FROM quote_items WHERE quote_id = ?`, [String(c.quote_id)])
    const yours: YourLine[] = yourLinesFrom(rows.map((r) => ({ id: String(r.id), parentId: (r.parent_id as string | null) ?? null, kind: String(r.kind), status: String(r.status), position: Number(r.position), optional: Number(r.optional) === 1, printAs: (r.print_as as string | null) ?? null, printAsText: (r.print_as_text as string | null) ?? null, name: String(r.name ?? ''), description: (r.description as string | null) ?? null, category: (r.category as string | null) ?? null, room: (r.room as string | null) ?? null, qty: Number(r.qty), unit: (r.unit as string | null) ?? null, costMinor: Number(r.cost_minor), markupMinor: Number(r.markup_minor), discountPct: Number(r.discount_pct), gstPct: Number(r.gst_pct) })) as never)
    const studio = String(JSON.parse(String((await one(client, `SELECT value FROM settings WHERE key = 'brand'`))?.value ?? '{}')).details?.name ?? 'Demo Studio Pte Ltd')
    const result = compareQuotes(yours, o, { yourLabel: label, yourStudio: studio, clientName: c.lead_name ? String(c.lead_name) : null, quoteTotalMinor: Number(c.amount_minor) })
    await client.execute({ sql: `UPDATE quote_comparisons SET result_json = ?, inputs_json = ?, engine = ?, your_label = ? WHERE id = ?`, args: [JSON.stringify(result), JSON.stringify({ yours, theirs: o.lines }), ENGINE, label, String(c.id)] })
    reread++
  }
  if (reread) say.push(`${reread} X-Ray readings read again from their quotes`)
  note(say.length ? `g · ${say.join(' · ')}` : 'g · the studio’s face and lists already read as its own')
}

export function studioChecks(): [string, string][] {
  return [
    ['the sales demo (R209 g): every member has a mobile number, and no WhatsApp alert is left without an address', `SELECT id FROM members WHERE phone IS NULL OR phone = '' UNION ALL SELECT id FROM notification_outbox WHERE status = 'no_address'`],
    ['the sales demo (R209 g): the credits balance equals the ledger’s sum (plan + top-up = the last balance after)', `SELECT 'balance' FROM studio_credit_balances b WHERE b.id = 'studio' AND b.plan_credits + b.topup_credits <> (SELECT balance_after FROM credit_ledger ORDER BY created_at DESC, rowid DESC LIMIT 1)`],
    ['the sales demo (R209 g): the studio has at least eight conversations, four Visualizer designs, five task templates and eight issues; one published default quote template carries its version', `SELECT 'few' WHERE (SELECT count(*) FROM conversations) < 8 OR (SELECT count(*) FROM visualizer_designs WHERE deleted_at IS NULL) < 4 OR (SELECT count(*) FROM task_templates WHERE deleted_at IS NULL) < 5 OR (SELECT count(*) FROM project_tickets) < 8 UNION ALL SELECT 'default' WHERE (SELECT count(*) FROM quote_templates WHERE is_default = 1 AND deleted_at IS NULL AND status = 'published') <> 1 OR NOT EXISTS (SELECT 1 FROM quote_templates t JOIN quote_template_versions v ON v.template_id = t.id AND v.version = t.version WHERE t.is_default = 1)`],
    ['the sales demo (R209 g): an X-Ray recent comes out in the studio’s favour or level, and the studio has a tagline', `SELECT 'xray' WHERE NOT EXISTS (SELECT 1 FROM quote_comparisons WHERE json_extract(result_json, '$.realDiffMinor') <= 0 AND deleted_at IS NULL) UNION ALL SELECT 'tagline' WHERE coalesce(json_extract((SELECT value FROM settings WHERE key = 'brand'), '$.details.tagline'), '') = ''`],
  ]
}
