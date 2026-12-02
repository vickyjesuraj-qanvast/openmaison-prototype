// Lane D of the sales demo, round 17 (2026-12-01): the demo data, wave 2 — R210. Asserts RULES on a restored base through sqlite3 (no server):
//   node verify-sd2-d.cjs <port, unused> <db> <shots, unused>
// It reads the records and the repo's files only and writes nothing; it fails on the previous base for what it tests.
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const [,, , DB] = process.argv
const ROOT = path.resolve(__dirname, '../../..')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const n = (q) => Number(sql(q) || 0)
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const NOW = `strftime('%s','now')`
const D = 86400

// 1 · the quotes the studio waits on went out last week, in order with their own story
const sent = sql(`SELECT l.name || '|' || q.number || '|' || ((${NOW} - q.client_sent_at) / 86400.0) FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND q.deleted_at IS NULL`).split('\n').filter(Boolean).map((r) => r.split('|'))
ok(sent.length === 3, `three leads wait on a quote (${sent.map((s) => s[0]).join(', ')})`)
ok(sent.every((s) => Number(s[2]) >= 3 && Number(s[2]) <= 9.7), `each quote went out 3 to 9 days ago (${sent.map((s) => Number(s[2]).toFixed(1)).join(' · ')})`)
ok(new Set(sent.map((s) => Math.floor(Number(s[2])))).size === sent.length, 'no two went out on the same day')
ok(n(`SELECT count(*) FROM quotes q JOIN leads l ON l.id = q.lead_id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND q.deleted_at IS NULL AND (q.client_sent_at < (SELECT max(g.created_at) FROM stage_logs g WHERE g.lead_id = l.id AND g.to_stage = 'Met') OR q.created_at < (SELECT max(g.created_at) FROM stage_logs g WHERE g.lead_id = l.id AND g.to_stage = 'Met') - 2 * 86400)`) === 0, 'the quote is made after the Met step and sent after it was made')
ok(n(`SELECT count(*) FROM leads l JOIN quotes q ON q.lead_id = l.id WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND q.kind = 'quote' AND (EXISTS (SELECT 1 FROM lead_messages m WHERE m.lead_id = l.id AND m.created_at / 1000 < q.client_sent_at) OR EXISTS (SELECT 1 FROM lead_notes x WHERE x.lead_id = l.id AND x.kind = 'contact' AND x.contacted_at < q.client_sent_at))`) === 0, 'the client’s chat and the contact notes come after the quote went out')
ok(n(`SELECT count(*) FROM leads l WHERE l.stage = 'Quote Sent' AND l.deleted_at IS NULL AND (SELECT min(created_at) FROM stage_logs g WHERE g.lead_id = l.id AND g.to_stage = 'Contacted') > (SELECT min(created_at) FROM stage_logs g WHERE g.lead_id = l.id AND g.to_stage = 'Met')`) === 0, 'Contacted comes before Met for each')
// the first screen's figures stand (the leads stay outside the 90 days; the win rate reads the same inputs)
ok(n(`SELECT count(*) FROM leads WHERE stage = 'Quote Sent' AND deleted_at IS NULL AND created_at >= ${NOW} - 90*86400`) === 0, 'the Quote Sent leads still came in before the 90 days')
const cohort = `deleted_at IS NULL AND direct = 0 AND created_at >= ${NOW} - 90*86400`
const total = n(`SELECT count(*) FROM leads WHERE ${cohort}`), won = n(`SELECT count(*) FROM leads WHERE ${cohort} AND EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = leads.id AND s.to_stage = 'Won')`)
ok(total >= 10 && won / total >= 0.22 && won / total <= 0.3, `the win rate reads ${won} of ${total} = ${Math.round((100 * won) / total)}% (as Vicky left it)`)

// 2 · stale waiting records settled with their trail (nothing deleted to shrink them)
ok(n(`SELECT count(*) FROM quotes q WHERE q.status = 'Sent to Client' AND q.deleted_at IS NULL AND q.kind IN ('quote','variation') AND ${NOW} - q.client_sent_at > 3 * 86400 AND NOT EXISTS (SELECT 1 FROM lead_events e WHERE e.lead_id = q.lead_id AND e.kind = 'portal_reminded' AND json_extract(e.detail, '$.id') = 'quote:' || q.id AND e.at > ${NOW} - 2 * 86400) AND q.client_viewed_at IS NULL AND q.number NOT LIKE 'OM-10008' AND q.number <> 'VO-1'`) <= 1, 'a quote that waited more than three days has been reminded (at most one still waits, for the Dashboard to show)')
ok(n(`SELECT count(*) FROM meetings WHERE deleted_at IS NULL AND status = 'held' AND brief_at IS NOT NULL AND brief_saved_at IS NULL AND starts_at < (${NOW} - 30*86400) * 1000`) === 0, 'no held meeting from before last month waits for its summary to be saved')
ok(n(`SELECT count(*) FROM leads WHERE stage = 'New' AND deleted_at IS NULL AND direct = 0 AND created_at < ${NOW} - 30*86400`) === 0, 'no lead sits in New for over a month')
ok(n(`SELECT count(*) FROM leads l WHERE l.stage = 'Lost' AND l.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = l.id AND s.to_stage = 'Lost' AND json_extract(s.payload, '$.reason') IS NOT NULL)`) === 0, 'every lead in Lost has its stage log and a reason')
ok(n(`SELECT count(*) FROM projects p WHERE p.stage = 'in_progress' AND NOT EXISTS (SELECT 1 FROM project_updates u WHERE u.project_id = p.id AND u.status = 'published' AND u.deleted_at IS NULL AND u.published_at > ${NOW} - 14*86400)`) <= 1, 'at most one running project has gone a fortnight without a published update')
ok(n(`SELECT count(*) FROM lead_events e JOIN project_updates u ON e.detail LIKE '%"' || u.id || '"%' WHERE (e.kind IN ('project_update_posted','project_update_approved') AND e.at <> u.published_at) OR (e.kind = 'project_update_submitted' AND e.at <> u.submitted_at)`) === 0, 'an update’s Activity lines sit on its own moments')

// 3 · the presenter's signed files, for a lead that exists
const pdfText = (f) => { const b = fs.readFileSync(path.join(ROOT, 'public/uat-files', f), 'latin1'); return [...b.matchAll(/\(((?:[^()\\]|\\.)*)\) Tj/g)].map((m) => m[1].replace(/\\([()\\])/g, '$1').replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))) }
const serena = sql(`SELECT phone || '|' || property_address || '|' || property_type FROM leads WHERE name = 'Serena Koh' AND deleted_at IS NULL`).split('|')
const quote = sql(`SELECT number || '|' || amount_minor FROM quotes WHERE number = 'OM-10007' AND kind = 'quote' AND deleted_at IS NULL`).split('|')
ok(serena[0] && quote[1], 'Serena Koh and her quote OM-10007 exist')
for (const f of ['signed-quotation-hui-ling-ong.pdf', 'signed-agreement-hui-ling-ong.pdf', 'kopi-lane-interiors-quotation.pdf', 'cove-interior-quotation.pdf']) ok(fs.existsSync(path.join(ROOT, 'public/uat-files', f)), `${f} is kept`)
let q, a
try { q = pdfText('signed-quotation-serena-koh.pdf'); a = pdfText('signed-agreement-serena-koh.pdf') } catch { q = []; a = [] }
ok(q.length > 20 && a.length > 5, 'a signed quotation and a signed agreement for Serena Koh are in the presenter’s files')
const money = (s) => Math.round(Number(s.replace(/,/g, '')) * 100)
const totalLine = q.find((l) => /^Total S\$/.test(l))
ok(!!totalLine && money(totalLine.replace('Total S$', '')) === Number(quote[1]), `the signed quotation’s total is the quote’s amount to the cent (${totalLine} vs ${(Number(quote[1]) / 100).toFixed(2)})`)
const amounts = q.filter((l) => /^\d{1,3}(,\d{3})*\.\d{2}$/.test(l)).map(money)
ok(amounts.length >= 10 && amounts.reduce((s, x) => s + x, 0) === Number(quote[1]), `its lines add up to the total (${amounts.length} lines)`)
const both = [...q, ...a].join(' | ')
ok(both.includes('OM-10007') && both.includes('Serena Koh') && both.includes(serena[0].replace(/(\d{4})(\d{4})/, '$1 $2')), 'both name her, her quote and her phone as the records hold them')
ok(serena[1].split(',')[0].split(' ').slice(0, 2).every((w) => both.includes(w)) || both.includes(serena[1].replace(/'/g, "'")), 'both name her property')
ok(!/\b(19|20)\d\d\b|\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(both.replace(/9% GST/g, '')), 'no calendar date is printed (the demo’s days move)')
ok(read('design-source/uat/gen_files.py').includes("signed-quotation-serena-koh.pdf"), 'the generator writes the two files')

// 4 · the code lanes' data rows
ok(n(`SELECT count(*) FROM import_rows r JOIN imports i ON i.id = r.import_id WHERE i.file_name = 'import-leads.csv' AND r.status = 'pending'`) <= 6, 'Review imported leads: a handful waiting')
ok(n(`SELECT count(*) FROM import_rows WHERE status = 'duplicate' AND duplicate_of_lead_id IS NOT NULL AND matched_on IS NOT NULL`) >= 2, 'Review imported leads: collisions name the lead they collided with')
ok(n(`SELECT count(*) FROM imports i WHERE i.total_rows <> (SELECT count(*) FROM import_rows r WHERE r.import_id = i.id) AND i.id NOT IN (SELECT id FROM imports WHERE file_name = 'aug-leads.csv' OR id LIKE 'imp-%')`) === 0, 'the import file’s counts agree with its rows')
ok(n(`SELECT count(*) FROM meetings WHERE brief_json GLOB '*[.!?] They *'`) === 0, 'no stored meeting summary says "They" for one named client')
ok(n(`SELECT count(*) FROM commission_payouts WHERE reference GLOB '*[0-9][0-9][0-9][0-9]*'`) === 0, 'no commission reference carries a date')

// 5 · members, and a ref that moves with the day
ok(n(`SELECT count(*) FROM members WHERE instr(trim(name), ' ') = 0`) === 0, 'every member has a first and a last name')
ok(n(`SELECT count(*) FROM members WHERE signature_kind = 'type' AND signature_name IS NOT NULL AND instr(trim(signature_name), ' ') = 0`) === 0, 'a typed signature is the full name')
ok(sql(`SELECT name FROM members WHERE id = 'dane'`).split(' ').length === 2, 'Dane has one surname')
ok(/table: 'quotes', column: 'project_ref', kind: 'refDay'/.test(read('lib/db/demo-day.ts')) && /export function shiftRefDay/.test(read('lib/db/demo-day.ts')), 'a project ref’s day rides with the restore day (EMBEDDED › refDay)')
ok(n(`SELECT count(*) FROM quotes q WHERE q.project_ref GLOB '*/[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]/*' AND substr(q.project_ref, instr(q.project_ref, '/') + 1, 8) > strftime('%Y%m%d', q.created_at + 8*3600, 'unixepoch')`) === 0, 'a ref’s day is never after the day its quote was made')

// 6 · no real brand in the code's demo words or the stored readings
const BRAND = /\b(Nippon|Dulux|Hafele|Häfele|Blum|KDK|Hafary|Soon Bee Huat|Floor Xpert|FloorXpert|renotalk|hardwarezone|uchify)\b/i
const real = (f) => read(f).split('\n').filter((l) => BRAND.test(l) && !/match: /.test(l) && !/^\s*(\*|\/\*|\/\/)/.test(l) && !/R209|REG-7468|R208|keys? stay|'pb-tiles-hafary'/.test(l))
for (const f of ['lib/marketplace/demo.ts', 'lib/market-insights/demo.ts', 'lib/xray/reference.ts', 'lib/xray/brands.ts']) { const r = real(f); ok(r.length === 0, `${f} names no real brand${r.length ? ' — ' + r[0].trim().slice(0, 80) : ''}`) }
{ const r = real('scripts/repair-r200-subcategories.ts').concat(real('scripts/repair-r201-volume-tiers.ts')); ok(r.length === 0, `the r200 / r201 repairs name no real brand${r.length ? ' — ' + r[0].trim().slice(0, 80) : ''}`) }
ok(n(`SELECT count(*) FROM quote_comparisons WHERE result_json || inputs_json LIKE '%Nippon%' OR result_json || inputs_json LIKE '%Dulux%' OR result_json || inputs_json LIKE '%Blum%' OR result_json || inputs_json LIKE '%Hafele%' OR result_json || inputs_json LIKE '%KDK%' OR result_json || inputs_json LIKE '%hardwarezone%'`) === 0, 'X-Ray’s stored readings name no real brand')
// both old and new words are still recognised (the owner's own files say the old ones)
{
  const src = read('lib/xray/brands.ts')
  const notes = [...src.matchAll(/brand: '([^']+)', match: (\/(?:\\\/|[^/])+\/[a-z]*)/g)].map((m) => ({ brand: m[1], re: eval(m[2]) }))
  ok(notes.length >= 7, `the brand notes keep their shape (${notes.length})`)
  const pairs = [['Nippon', 'Brightcoat'], ['Blum', 'Hingewell'], ['Aventos', 'Hingewell Lift'], ['KDK', 'Windhaven'], ['Hafele', 'Marlowe'], ['Hafary', 'Tanglin Tile'], ['Dulux', 'Evercoat']]
  ok(pairs.every(([o, nw]) => notes.some((x) => x.re.test(o)) && notes.some((x) => x.re.test(nw))), 'each brand note matches both the old word and the new one')
  ok(!notes.some((x) => x.re.test('Hingewell Lift') && x.brand === 'Hingewell'), 'the lift-up system is not read as the hinge brand')
}
ok(/Underfoot Flooring/.test(read('lib/marketplace/demo.ts')) && /Kopi Lane Interiors/.test(read('lib/xray/reference.ts')), 'the invented names stand')

// 7 · the base answers to its own facts
ok(n(`SELECT count(*) FROM quotes WHERE kind = 'quote' AND deleted_at IS NULL`) === n(`SELECT count(DISTINCT title) FROM quotes WHERE kind = 'quote' AND deleted_at IS NULL`), 'no two quotes share a title')
console.log(`\n${pass} ok · ${fail} fail`)
process.exit(fail ? 1 : 0)
