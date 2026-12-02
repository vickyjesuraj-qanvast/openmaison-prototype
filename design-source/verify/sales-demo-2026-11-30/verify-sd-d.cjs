// Lane D of the sales demo (round 16, 2026-11-30): the demo data reads as a studio's. Asserts RULES on a restored base through sqlite3 (no server):
//   node verify-sd-d.cjs <port, unused> <db> <shots, unused>
// It reads the records only and writes nothing. Reads the studio's own numbers from the records (a figure needs 10 or more decided leads).
const { execSync } = require('child_process')
const [,, , DB] = process.argv
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${q.replace(/"/g, '\\"')}"`).toString().trim()
const n = (q) => Number(sql(q) || 0)
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`) }
const NOW = `strftime('%s','now')`

// 1 · the first screen's two figures
const cohort = `deleted_at IS NULL AND direct = 0 AND created_at >= ${NOW} - 90*86400`
const total = n(`SELECT count(*) FROM leads WHERE ${cohort}`)
const won = n(`SELECT count(*) FROM leads WHERE ${cohort} AND EXISTS (SELECT 1 FROM stage_logs s WHERE s.lead_id = leads.id AND s.to_stage = 'Won')`)
ok(total >= 10, `the 90-day cohort has ${total} leads (10 or more)`)
ok(won / total >= 0.22 && won / total <= 0.38, `win rate near 30%: ${won} of ${total} = ${Math.round((100 * won) / total)}%`)
const legs = sql(`SELECT l.id || '|' || ((SELECT min(g.created_at) FROM stage_logs g WHERE g.lead_id = l.id AND g.to_stage = 'Contacted') - (SELECT min(a.assigned_at) FROM lead_assignees a WHERE a.lead_id = l.id AND a.assigned_at IS NOT NULL)) FROM leads l WHERE ${cohort}`).split('\n').map((r) => Number(r.split('|')[1])).filter((x) => Number.isFinite(x) && x >= 0).sort((a, b) => a - b)
const med = legs.length ? legs[Math.floor(legs.length / 2)] / 3600 : null
ok(med !== null && med < 8, `first contact's median ${med === null ? '—' : med.toFixed(1)} hours (under 8)`)

// 2 · Benjamin Han, the hero
const BEN = `(SELECT id FROM leads WHERE name = 'Benjamin Han' AND deleted_at IS NULL)`
ok(n(`SELECT count(*) FROM stage_logs WHERE lead_id = ${BEN} AND to_stage IN ('Contacted','Met','Quote Sent','Won') AND json_extract(payload,'$.notes') IS NOT NULL AND trim(json_extract(payload,'$.notes')) = '' AND json_extract(payload,'$.logs[0].notes') IS NULL AND json_extract(payload,'$.meetings[0].notes') IS NULL`) === 0, 'every Benjamin stage log carries words')
ok(n(`SELECT count(*) FROM lead_notes WHERE lead_id = ${BEN}`) >= 2 && n(`SELECT count(*) FROM lead_questionnaires WHERE lead_id = ${BEN}`) >= 1, 'Benjamin has Notes and a Questionnaire')
ok(n(`SELECT count(*) FROM lead_files WHERE lead_id = ${BEN} AND deleted_at IS NULL`) >= 8, 'Benjamin’s Files hold something')
ok(n(`SELECT count(*) FROM project_updates u JOIN projects p ON p.id = u.project_id WHERE p.lead_id = ${BEN} AND CAST(strftime('%H', u.created_at + 8*3600, 'unixepoch') AS INT) < 8`) === 0, 'no Benjamin update is stamped before 8 AM')

// 3 · no real brand, no placeholder, no look-alike
const words = ['Hafary', 'Soon Bee Huat', 'Lamitak', 'Floor Xpert', 'QANVAST12', 'Template 1', 'Leads Template', 'localhost:3000']
const cols = sql(`SELECT m.name || '.' || p.name FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND m.name NOT IN ('lead_file_images','render_images','studio_pictures','cost_documents','import_rows','floor_plan_pictures') AND p.type LIKE '%TEXT%' AND p.pk = 0`).split('\n').map((x) => x.split('.'))
for (const w of words) {
  let hits = []
  for (const [t, c] of cols) { try { if (n(`SELECT count(*) FROM "${t}" WHERE instr("${c}", '${w}') > 0`)) hits.push(`${t}.${c}`) } catch {} }
  ok(!hits.length, `no record says "${w}"${hits.length ? ' — ' + hits.slice(0, 3).join(', ') : ''}`)
}

// 4 · the thin lists
ok(n(`SELECT count(*) FROM price_book_items WHERE deleted_at IS NULL AND status = 'live'`) >= 95, 'the Price book holds about 100 live items')
ok(n(`SELECT count(DISTINCT category) FROM price_book_items WHERE deleted_at IS NULL`) >= 8, 'the Price book spans eight trades or more')
ok(n(`SELECT count(*) FROM price_book_items i WHERE deleted_at IS NULL AND (cost_minor <= 0 OR markup_minor <= 0 OR NOT EXISTS (SELECT 1 FROM price_book_changes c WHERE c.item_id = i.id))`) === 0, 'every Price book item has a cost, a markup and a History row')
ok(n(`SELECT count(*) FROM conversations`) >= 8, 'Chat holds eight conversations or more')
ok(n(`SELECT count(*) FROM visualizer_designs WHERE deleted_at IS NULL`) >= 4, 'the Visualizer holds four designs')
ok(n(`SELECT count(*) FROM render_jobs j JOIN credit_ledger l ON l.ref_id = 'render:' || j.id`) >= 6, 'the renders are paid for in the credits ledger')
ok(n(`SELECT plan_credits + topup_credits FROM studio_credit_balances WHERE id = 'studio'`) === n(`SELECT balance_after FROM credit_ledger ORDER BY created_at DESC, rowid DESC LIMIT 1`), 'the credits balance equals the ledger’s last balance')
ok(n(`SELECT count(*) FROM meetings WHERE source = 'live' AND status = 'held' AND ended_at > started_at AND brief_saved_at IS NOT NULL`) >= 3, 'three meetings or more were run with the Copilot, with a saved summary')
ok(n(`SELECT count(DISTINCT strftime('%H:%M', starts_at/1000 + 8*3600, 'unixepoch')) FROM meetings`) >= 5, 'meetings start at different times of day')
ok(n(`SELECT count(*) FROM task_templates WHERE deleted_at IS NULL`) >= 5, 'five task templates or more')
ok(n(`SELECT count(*) FROM project_tickets`) >= 8, 'eight issues or more')
ok(n(`SELECT count(*) FROM quote_comparisons WHERE json_extract(result_json,'$.realDiffMinor') <= 0`) >= 1, 'an X-Ray recent comes out in the studio’s favour or level')

// 5 · the studio's face
ok(n(`SELECT count(*) FROM members WHERE phone IS NULL OR phone = ''`) === 0, 'every member has a mobile number')
ok(n(`SELECT count(*) FROM members WHERE phone IS NOT NULL AND phone NOT GLOB '[689][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'`) === 0, 'every member’s number is eight digits starting 6, 8 or 9')
ok(n(`SELECT count(*) FROM notification_outbox WHERE status = 'no_address'`) === 0, 'no alert is left without an address')
ok(sql(`SELECT json_extract(value, '$.details.tagline') FROM settings WHERE key = 'brand'`).length > 0, 'the studio has a tagline')
ok(n(`SELECT count(*) FROM quote_templates WHERE is_default = 1 AND deleted_at IS NULL AND status = 'published' AND name <> 'Default Quote PDF'`) === 1 && n(`SELECT count(*) FROM quote_templates t JOIN quote_template_versions v ON v.template_id = t.id AND v.version = t.version WHERE t.is_default = 1`) === 1, 'a branded published default quote template carries its version')
ok(n(`SELECT count(*) FROM quotes WHERE deleted_at IS NULL AND kind = 'quote' GROUP BY title HAVING count(*) > 1`) === 0, 'no two quotes share a title')

// 6 · the presenter's files
const fs = require('fs'), path = require('path')
/* (the sales demo 2026-12-01, a deliberate change) the regression runner runs a copy of this file from its lane folder, so `__dirname` is not the repo there: the repo is the folder the probe is started in (the runner's cwd) when the file's own place has no `public/` three levels up */
const repoRoot = fs.existsSync(path.join(__dirname, '..', '..', '..', 'public', 'uat-files')) ? path.join(__dirname, '..', '..', '..') : process.cwd()
const dir = path.join(repoRoot, 'public', 'uat-files')
for (const f of ['signed-quotation-hui-ling-ong.pdf', 'signed-agreement-hui-ling-ong.pdf', 'kopi-lane-interiors-quotation.pdf', 'whatsapp-chat-joanne-pereira.png', 'cove-interior-quotation.pdf']) ok(fs.existsSync(path.join(dir, f)), `presenter file ${f} is there`)

console.log(`\n${pass} ok · ${fail} fail`)
process.exit(fail ? 1 : 0)
