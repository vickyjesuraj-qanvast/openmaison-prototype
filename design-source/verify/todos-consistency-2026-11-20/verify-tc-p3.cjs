// The to-do consistency round · lane P3 — proposed to-dos, the listing's popover, A13 (his word 2026-11-20: "please make sure all the task
// related are absolutely consistent across the prototype" · "take care of them as it is recommended"). One block per finding:
//  #6  Move stage › Suggested to-dos and Notes › Add to-dos (`SuggestedTasksDialog`): one look — the box at the LEFT (a square = choose), the
//      title, a caption; the auto row ticked and locked, "Auto added · <its due in the standard's words>" (no filled square, no tinted row)
//  #7  Schedule › Suggest to-dos and Suggest to-dos from the quote (`suggest-tasks-dialog.tsx`): the same rows (one stylesheet); the quote's rows
//      say their due in the standard's words ("In Carpentry fabrication · Sun 6 Dec · 5:00 PM", "· late" in red)
//  #9  the Leads listing's to-dos popover: the due in the standard's words ("Today · 4:30 PM", "Thu 19 Nov · 10:00 AM · late" in red — no
//      "(Overdue)", no amber "Due today"), "General" dropped and any other kind first ("Follow-up · …"), "Set due date" in sentence case; the
//      full day one hover away; every action kept (tick + Undo, Set due date's picker, the chevron, the whole card opens, Add to-do)
//  A13 a touch tablet held upright (768): a row with a member, an outside person and "+1" keeps its person_add inside the Members cell
// Run against `next start` on lane P3's scratch DB — never local.db. The tables it writes are put back from a copy taken at the start.
// Usage: NODE_PATH=<worktree>/node_modules node verify-tc-p3.cjs <port> <scratch.db> [shotDir] [--count before|after]
//   --count: only the Calm rule 8 count (things to press · purple accents · words) on each surface, at 1440 at rest as Germaine and Dane, with a
//   shot of each — run once on the base build (before) and once on this lane's (after); the table goes in the outcome.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execSync } = require('child_process')
const args = process.argv.slice(2)
const countAt = args.indexOf('--count')
const COUNT = countAt >= 0 ? args[countAt + 1] : null
const [PORT, DB, dirArg] = args.filter((a, i) => !(countAt >= 0 && (i === countAt || i === countAt + 1)))
/* (the studio knobs 2026-11-27, a deliberate change) this probe was written on To-dos round 2's defaults — grouped by due date · a Designer on My to-dos · Lead or project in Filters · Creator and Status resting — which are a studio's own knobs now (Urban Home Design's; lib/studios/knobs.ts): it sets the four for its run and puts the studio's `knobs` row back as found on exit. OpenMaison's standard is verify-kn-kb.cjs's. */
;(() => { if (!DB || /local\.db$/.test(DB)) return; const x = require('child_process').execSync; const q = (s) => x(`sqlite3 -cmd ".timeout 30000" "${DB}" "${s.replace(/(["$`\\])/g, '\\$1')}"`).toString().trim(); let was = null; try { was = q(`select value from settings where key = 'knobs'`) || null } catch { return } let cur = {}; try { cur = was ? JSON.parse(was) : {} } catch {} const put = (v) => q(v === null ? `delete from settings where key = 'knobs'` : `insert into settings (key, value, updated_at) values ('knobs', '${v.replace(/'/g, "''")}', strftime('%s','now')) on conflict(key) do update set value = excluded.value`); put(JSON.stringify({ ...cur, 'todos.group_by': 'due', 'todos.designer_scope': 'mine', 'todos.source_control': 'filters', 'todos.columns_at_rest': 'calm' })); process.on('exit', () => { try { put(was) } catch {} }) })()
if (!PORT || !DB || /local\.db$/.test(DB)) { console.error('Usage: verify-tc-p3.cjs <port> <scratch.db> [shotDir] [--count before|after] — never local.db'); process.exit(2) }
const BASE = /^https?:/.test(PORT) ? PORT.replace(/\/$/, '') : `http://localhost:${PORT}`
const dir = dirArg || path.join(__dirname, 'shots-p3')
fs.mkdirSync(dir, { recursive: true })
const shq = (q) => q.replace(/(["$`\\])/g, '\\$1')
const sql = (q) => execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" "${shq(q)}"`, { maxBuffer: 64 * 1024 * 1024 }).toString().trim()
const one = (q) => sql(q).split('\n')[0] ?? ''
let pass = 0, fail = 0
const ok = (cond, name, more) => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn() } catch (e) { fail++; console.log('  ✗ threw:', e.message.split('\n').slice(0, 3).join(' | ')) } }
const settle = async (page, ms = 700) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms) }
const go = async (page, url, ms = 1200) => { await page.goto(BASE + url, { waitUntil: 'networkidle' }); await settle(page, ms) }
const shot = (page, name, o = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...o }).catch(() => {})
const words = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
const snack = async (page) => (await page.locator('[role="status"]').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ')
const until = async (fn, test, ms = 8000) => { const t = Date.now(); let v = await fn(); while (!test(v) && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, 200)); v = await fn() } return v }
const as = (member) => sql(`update members set is_you = (id = '${member}')`)
const colorOf = (loc, prop = 'color') => loc.first().evaluate((el, p) => getComputedStyle(el)[p], prop).catch(() => '')

/* the tables an Auto fill, a tick, a due or an add writes — copied now, put back at the end */
const TABLES = ['leads', 'lead_assignees', 'stage_logs', 'lead_tasks', 'task_assignees', 'task_tags', 'task_attachments', 'lead_events', 'notifications', 'notification_outbox',
  'lead_files', 'lead_file_images', 'lead_file_thumbs', 'lead_notes', 'note_attachments']
const BACKUP = DB.replace(/\.db$/, '') + `.tc-p3-${process.pid}.bak`
const you0 = one(`select id from members where is_you = 1`)
fs.copyFileSync(DB, BACKUP)
function putBack() {
  const stmts = ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;', ...TABLES.flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]), `UPDATE members SET is_you = (id = '${you0}');`, 'COMMIT;', 'DETACH b;']
  const f = path.join(path.dirname(DB), `tc-p3-${process.pid}.sql`)
  fs.writeFileSync(f, stmts.join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f); fs.unlinkSync(BACKUP)
}
const sig = () => sql(`select (select count(*) from lead_tasks) || ':' || (select ifnull(sum(done),0) from lead_tasks) || ':' || (select count(*) from stage_logs) || ':' || (select group_concat(stage, ',') from (select stage from leads order by id))`)
const sig0 = sig()

const lead = (name) => one(`select id from leads where name = '${name}' and deleted_at is null`)
const KELVIN = lead('Kelvin Goh'), FARAH = lead('Farah Ahmad'), KEVIN = lead('Kevin Ng'), CHERYL = lead('Cheryl Lim')
const BEN_P = one(`select p.id from projects p join leads l on l.id = p.lead_id where l.name = 'Benjamin Han' and p.deleted_at is null`)
const CARPENTRY = one(`select id from project_milestones where project_id = '${BEN_P}' and title like 'Carpentry%'`)

/* ── the standard's due words (components/leads/tasks/task-card-words.ts `dueChip`, restated here so the probe reads the rule, not a count) ── */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const timeOf = (d) => { const h = d.getHours(), m = d.getMinutes(); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
/* (Vicky's fixes 2026-11-26, a deliberate change — one clock) a moment's day and time are the studio's (Singapore) wall, a date with no time its own:
   `wall` hands back a Date whose local getters read that wall */
const wall = (d) => (d.getHours() || d.getMinutes() ? new Date(d.getTime() + (480 + d.getTimezoneOffset()) * 60_000) : d)
/* (Vicky’s pending calls 2026-11-25, a deliberate change: R10-7 — today is the studio’s day, a due with a time falls on the studio’s day it happens in) */
const dayNo = (d) => (d.getHours() || d.getMinutes() ? Math.floor((d.getTime() + 8 * 3_600_000) / 86_400_000) : Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000))
const todayNo = (now) => Math.floor((now + 8 * 3_600_000) / 86_400_000)
function dueWords(d, now = Date.now()) {
  const n = new Date(now + (480 + new Date(now).getTimezoneOffset()) * 60_000)   // the studio's wall clock (its year)
  const w = wall(d)   // (Vicky's fixes 2026-11-26, a deliberate change)
  const yr = w.getFullYear() !== n.getFullYear() ? ` ’${String(w.getFullYear()).slice(2)}` : ''
  const day = `${DAYS[w.getDay()]} ${w.getDate()} ${MONTHS[w.getMonth()]}${yr}`
  const time = d.getHours() || d.getMinutes() ? ` · ${timeOf(w)}` : ''
  const k = dayNo(d) - todayNo(now)
  const late = k < 0   // the house's one overdue clock (lib/format.ts `isOverdue`): a due today is never late, its hour passed or not
  if (late) return `${day}${time} · overdue`   // (Overdue again 2026-11-25, a deliberate change)
  if (k === 0) return `Today${time}`
  if (k === 1) return `Tomorrow${time}`
  return `${day}${time}`
}

/* a WhatsApp export the house reader understands (lib/leads/contact-fill.ts): the last message an hour and a half ago, "call me back tomorrow at
   7pm" — so the auto-added reminder is tomorrow at 7:00 PM (or today's, just after midnight) */
const FILES = fs.mkdtempSync(path.join(os.tmpdir(), 'tc-p3-'))
const at = new Date(Date.now() - 90 * 60_000)
/* (Vicky's fixes 2026-11-26, a deliberate change) a chat's times are Singapore's wall times — the reader reads them so */
const stamp = (d0) => { const d = wall(d0); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}` }
const CHAT = path.join(FILES, 'chat.txt')
fs.writeFileSync(CHAT, [
  `${stamp(new Date(at.getTime() - 120_000))} - Germaine: Hi Kelvin, this is Germaine from Demo Studio — thanks for your enquiry.`,
  `${stamp(new Date(at.getTime() - 60_000))} - Kelvin Goh: Hi! Busy now, can you call me back tomorrow at 7pm?`,
  `${stamp(at)} - Germaine: Sure, will call you then`,
].join('\n'))
const REMINDER_DUE = (() => { const w = wall(at); return new Date(Date.UTC(w.getFullYear(), w.getMonth(), w.getDate() + 1, 19, 0) - 8 * 3_600_000) })()   // (Vicky's fixes 2026-11-26, a deliberate change) 7 PM in Singapore

/* ── Calm rule 8's count, in the page: things to press (visible, enabled buttons / links / inputs / a DS checkbox's label), purple accents
   (an element drawing text or a glyph in a --om-color-primary* colour, or filled with one), words (visible text) ── */
async function countIn(loc) {
  return loc.first().evaluate((root) => {
    const probe = document.createElement('span'); document.body.appendChild(probe)
    const purple = new Set(['default', 'hover', 'variant', 'variant-hover'].map((k) => { probe.style.color = `var(--om-color-primary-${k})`; return getComputedStyle(probe).color }))
    probe.remove()
    const shown = (el) => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const s = getComputedStyle(e)
        if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false
      }
      const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1
    }
    const all = [root, ...root.querySelectorAll('*')]
    const PRESS = 'button, a[href], [role="button"], [role="link"], [role="checkbox"]:not(input), [role="radio"]:not(input), [role="menuitem"], [role="tab"], textarea, select, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), label:has(input[type="checkbox"]), label:has(input[type="radio"])'
    const presses = all.filter((el) => el.matches(PRESS) && !el.closest('[aria-hidden="true"]') && shown(el) && !el.matches(':disabled, [aria-disabled="true"]') && !(el.parentElement && el.parentElement.closest(PRESS) && el.parentElement.closest(PRESS) !== el && root.contains(el.parentElement.closest(PRESS))))
    let accents = 0
    for (const el of all) {
      if (!shown(el)) continue
      const s = getComputedStyle(el)
      const draws = [...el.childNodes].some((n) => (n.nodeType === 3 && n.textContent.trim()) || n.nodeName === 'svg')
      if ((draws && purple.has(s.color)) || purple.has(s.backgroundColor)) accents++
    }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let words = 0
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (n.parentElement && shown(n.parentElement) && !n.parentElement.closest('.msr, .mso, [class*="material-symbols"]')) words += (n.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}’'.,:/-]*/gu) ?? []).length }
    return { press: presses.length, purple: accents, words }
  })
}

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  const ctx = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1440, height: 1024 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', (e) => errors.push(`${o.viewport?.width ?? 1440}: ${e.message}`)); return { c, p } }
  const autoFillDialog = (p) => p.locator('[role="dialog"]').filter({ hasText: 'Drop in the conversation' }).last()
  const pickIn = async (p, scope, f) => { await scope.getByRole('button', { name: 'Auto Fill' }).first().click(); await settle(p, 500); await autoFillDialog(p).getByTestId('auto-fill-input').setInputFiles(f); await settle(p, 2500) }
  const pickOutcome = async (p, scope, name) => { await scope.getByRole('radiogroup', { name: 'How it went', exact: true }).getByRole('radio', { name, exact: true }).first().click(); await settle(p, 300) }

  /* each surface, opened at rest — returns the locator of its surface */
  const openMoveSuggested = async (p) => {
    await go(p, `/leads/${KELVIN}?move=contacted`, 1500)
    const w = p.getByRole('dialog', { name: 'Move stage' })
    await pickIn(p, w, CHAT)
    await pickOutcome(p, w, 'Callback requested')
    await w.getByTestId('move-primary').click() /* (r19 2026-12-03, a deliberate change — REG-8137: "Save & move") */; await settle(p, 900)
    const d = p.getByRole('dialog', { name: 'Suggested to-dos' })
    await d.waitFor({ timeout: 8000 }); await p.mouse.move(2, 2); await settle(p, 400)
    return d
  }
  const openNotesAdd = async (p) => {
    await go(p, `/leads/${KELVIN}/notes`, 1500)
    await p.getByRole('button', { name: /^New/ }).first().click(); await settle(p, 300)
    await p.getByRole('menuitem', { name: 'Contact log', exact: true }).last().click(); await settle(p, 800)
    await pickIn(p, p.locator('main'), CHAT)
    const d = p.getByRole('dialog', { name: 'Add to-dos' })
    await d.waitFor({ timeout: 8000 }); await p.mouse.move(2, 2); await settle(p, 400)
    return d
  }
  const openMilestoneSuggest = async (p) => {
    await go(p, `/projects/${BEN_P}/schedule?open=${CARPENTRY}`, 1800)
    await p.getByTestId('panel-suggest-tasks').first().click(); await settle(p, 700)
    const d = p.locator('[role="dialog"]').filter({ has: p.getByTestId('suggest-dialog') }).last()
    await d.waitFor({ timeout: 8000 }); await p.mouse.move(2, 2); await settle(p, 400)
    return d
  }
  const openQuoteSuggest = async (p) => {
    await go(p, `/projects/${BEN_P}/tasks`, 1800)
    await p.locator('main button[aria-haspopup="menu"]').filter({ hasText: /New to-do/ }).last().click(); await settle(p, 400)   // (the consistency round 2026-11-25, a deliberate change) the group heads' adds say "New to-do" now (R10) — the toolbar's is the one with a menu, its words after the plus glyph's ligature ("add"), so no ^
    await p.getByRole('menuitem', { name: /Suggest to-dos from the quote/ }).click(); await settle(p, 400)
    const d = p.locator('[role="dialog"]').filter({ has: p.getByTestId('quote-tasks-dialog') }).last()
    await d.getByTestId('quote-tasks-row').first().waitFor({ timeout: 10000 }); await p.mouse.move(2, 2); await settle(p, 400)
    return d
  }
  const openPopover = async (p, leadId, name) => {
    await go(p, `/leads?view=table&q=${encodeURIComponent(name.split(' ')[0])}`, 1500)
    const row = p.locator(`[role="row"][data-kb-id="${leadId}"]`)
    await row.locator('button[class*="taskBox"]').first().click(); await settle(p, 600)
    const pop = p.getByRole('dialog', { name: `To-dos for ${name}` })
    await pop.waitFor({ timeout: 8000 }); await p.mouse.move(2, 2); await settle(p, 300)
    return pop
  }

  try {
    if (COUNT) {
      /* ── the count, before (8c29e0d9) or after: each surface at 1440 at rest, as Germaine and as Dane ── */
      const out = {}
      for (const who of ['germaine', 'dane']) {
        as(who)
        const surfaces = [
          ['move-suggested', openMoveSuggested], ['notes-add', openNotesAdd], ['milestone-suggest', openMilestoneSuggest], ['quote-suggest', openQuoteSuggest],
          ['popover', (p) => openPopover(p, FARAH, 'Farah Ahmad')],
        ]
        for (const [key, open] of surfaces) {
          const { c, p } = await ctx()
          try {
            const d = await open(p)
            out[`${key}:${who}`] = await countIn(d)
            await shot(p, `${COUNT}-${key}-${who}-1440`)
            console.log(key, who, JSON.stringify(out[`${key}:${who}`]))
          } catch (e) { out[`${key}:${who}`] = { error: e.message.split('\n')[0] }; console.log(key, who, 'could not open:', e.message.split('\n')[0]) }
          await c.close()
        }
      }
      fs.writeFileSync(path.join(dir, `count-${COUNT}.json`), JSON.stringify(out, null, 2))
      /* A13's row at 768 upright, touch, as Dane — the Members cell's content against its own box */
      as('dane')
      const { c, p } = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      await go(p, '/tasks?scope=all', 1800)
      const row = p.locator('[data-testid="task-row"]').filter({ hasText: 'Wardrobe laminate delivered' }).first()
      await row.scrollIntoViewIfNeeded()
      const m = await row.locator('[data-col="assignees"]').evaluate((cell) => { const r = cell.getBoundingClientRect(); const kids = [...cell.querySelectorAll('*')].map((k) => k.getBoundingClientRect()).filter((b) => b.width > 0); return { cellRight: Math.round(r.right), contentRight: Math.round(Math.max(...kids.map((b) => b.right))) } })
      console.log('A13 768', JSON.stringify(m))
      await row.screenshot({ path: path.join(dir, `${COUNT}-a13-row-768.png`) }).catch(() => {})
      await c.close()
      return
    }

    // ───────────────────────────────────────────────── #6 · the Move stage window's Suggested to-dos ─────────────────────────────────────────
    as('germaine')
    await step('#6 · Move stage › Suggested to-dos: the box at the left, the auto row ticked, locked and dated in words', async () => {
      const { c, p } = await ctx()
      const d = await openMoveSuggested(p)
      await shot(p, 'p3-move-suggested-1440')
      const rows = d.locator('[data-testid="suggested-row"]')
      ok(await rows.count() === 2, 'two rows: the auto-added reminder, then the suggestion', await rows.count())
      const auto = d.locator('[data-testid="suggested-row"][data-auto]')
      ok(await auto.count() === 1, 'the auto row is the first row', await auto.count())
      const autoBox = auto.getByRole('checkbox')
      ok(await autoBox.isChecked() && (await autoBox.getAttribute('aria-readonly')) === 'true', 'its box is ticked and locked (read-only, never disabled-grey)')
      const caption = await words(auto.getByTestId('suggested-caption'))
      ok(caption === `Auto added · ${dueWords(REMINDER_DUE)}`, 'its caption: “Auto added · <the call back in the standard’s words>”', caption)
      ok(await d.locator('.msr, .mso').filter({ hasText: /^check_box$/ }).count() === 0, 'no filled square glyph')
      const bg = await colorOf(auto, 'backgroundColor')
      ok(bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent', 'no tinted row', bg)
      /* the box leads: its left edge is left of the title's */
      const geo = await d.locator('[data-testid="suggested-row"]').nth(1).evaluate((li) => {
        const svg = li.querySelector('svg')
        const tw = document.createTreeWalker(li, NodeFilter.SHOW_TEXT); let tn = tw.nextNode(); while (tn && tn.textContent.trim().length < 10) tn = tw.nextNode()
        const r = document.createRange(); if (tn) r.selectNodeContents(tn)
        return { box: Math.round(svg?.getBoundingClientRect().left ?? 0), text: Math.round(tn ? r.getBoundingClientRect().left : 0) }
      })
      ok(geo.box > 0 && geo.box < geo.text, 'the box leads the title (the left, as the Notes mock and every proposed list)', JSON.stringify(geo))
      /* tick: a press on the suggestion's title ticks it; the locked one never unticks */
      const sug = d.locator('[data-testid="suggested-row"]:not([data-auto])')
      ok(!(await sug.getByRole('checkbox').isChecked()), 'the suggestion starts unticked (REG-553)')
      await sug.locator('label').first().click(); await p.waitForTimeout(200)
      ok(await sug.getByRole('checkbox').isChecked(), 'a press on its title ticks it')
      await sug.locator('label').first().click(); await p.waitForTimeout(200)
      ok(!(await sug.getByRole('checkbox').isChecked()), '…and again unticks it')
      await auto.locator('label').first().click({ force: true }); await p.waitForTimeout(200)
      ok(await autoBox.isChecked(), 'the auto row stays ticked (its lock kept)')
      ok(await d.getByRole('button', { name: 'Move without to-dos' }).isVisible() && /^Add \d+ to-dos? and move$/.test((await d.getByTestId('suggested-primary').innerText()).trim()), 'the foot keeps Move without to-dos · the primary that says what it does (r19 2026-12-03, a deliberate change — REG-8139: "Add n to-dos and move")')
      /* ✕ goes back to the log, nothing moved */
      await d.getByRole('button', { name: /close/i }).first().click(); await settle(p, 500)
      ok(await p.getByRole('dialog', { name: 'Suggested to-dos' }).count() === 0 && await p.getByRole('dialog', { name: 'Move stage' }).isVisible(), '✕ goes back to the log')
      ok(one(`select stage from leads where id = '${KELVIN}'`) === 'New', '…and nothing moved')
      await c.close()
    })

    await step('#6 · Save adds the reminder (dated, Follow-up) and the ticked suggestion — the capability kept', async () => {
      const { c, p } = await ctx()
      const tasks0 = Number(one(`select count(*) from lead_tasks where lead_id = '${KELVIN}'`))
      const d = await openMoveSuggested(p)
      await d.locator('[data-testid="suggested-row"]:not([data-auto]) label').first().click(); await p.waitForTimeout(200)
      await d.getByTestId('suggested-primary').click() /* (r19 2026-12-03, a deliberate change — REG-8139) */; await settle(p, 2500)
      const added = sql(`select kind || '|' || (due_at is not null) from lead_tasks where lead_id = '${KELVIN}' order by created_at desc limit 2`).split('\n').sort()
      ok(Number(one(`select count(*) from lead_tasks where lead_id = '${KELVIN}'`)) === tasks0 + 2 && added.join(',') === 'Follow-up|1,General|0', 'two to-dos: the dated Follow-up and the plain suggestion', added.join(','))
      ok(one(`select stage from leads where id = '${KELVIN}'`) === 'Contacted', 'the move completed')
      await c.close()
      putBackKelvin()
    })

    // ───────────────────────────────────────────────── #6 · Notes › Add to-dos ──────────────────────────────────────────────────────────────
    await step('#6 · Notes › Add to-dos: the same rows as the window', async () => {
      const { c, p } = await ctx()
      const d = await openNotesAdd(p)
      await shot(p, 'p3-notes-add-1440')
      const auto = d.locator('[data-testid="suggested-row"][data-auto]')
      ok(await auto.count() === 1 && await d.locator('[data-testid="suggested-row"]').count() === 2, 'the auto row, then the suggestion')
      ok((await words(auto.getByTestId('suggested-caption'))) === `Auto added · ${dueWords(REMINDER_DUE)}`, 'the same caption', await words(auto.getByTestId('suggested-caption')))
      const geo = async (loc) => loc.evaluate((li) => { const r = li.getBoundingClientRect(); const s = getComputedStyle(li); return { pad: s.paddingTop, border: s.borderTopWidth + ' ' + s.borderTopStyle, font: getComputedStyle(li.querySelector('label')).font } })
      const n = await geo(d.locator('[data-testid="suggested-row"]').nth(1))
      await d.getByRole('button', { name: 'Cancel' }).click(); await settle(p, 400)
      ok(await p.getByRole('dialog', { name: 'Add to-dos' }).count() === 0, 'Cancel closes it')
      await c.close()
      /* the window's twin row reads the same box model and type */
      const w = await ctx(); const d2 = await openMoveSuggested(w.p)
      const m = await geo(d2.locator('[data-testid="suggested-row"]').nth(1))
      ok(JSON.stringify(m) === JSON.stringify(n), 'one row anatomy: the window’s row and the Notes row have the same padding, rule and type', `${JSON.stringify(m)} vs ${JSON.stringify(n)}`)
      await w.c.close()
    })

    // ───────────────────────────────────────────────── #7 · Schedule › Suggest to-dos · from the quote ───────────────────────────────────────
    let milestoneRow = null
    await step('#7 · Schedule › Suggest to-dos: the same row look (one stylesheet)', async () => {
      const { c, p } = await ctx()
      const d = await openMilestoneSuggest(p)
      await shot(p, 'p3-milestone-suggest-1440')
      const rows = d.getByTestId('suggest-row')
      ok(await rows.count() >= 3 && await d.locator('[data-testid="suggest-row"][data-source="quote"]').count() >= 1, 'the quote’s lines first, then the usual ones (testids kept)')
      ok(await d.getByTestId('suggest-add').isDisabled(), 'nothing ticked until you tick it')
      ok(/^From the quote · /.test(await words(rows.first().getByTestId('suggested-caption'))), 'the caption says where it comes from', await words(rows.first().getByTestId('suggested-caption')))
      milestoneRow = await rows.first().evaluate((li) => { const s = getComputedStyle(li); const cap = li.querySelector('[data-testid="suggested-caption"]'); return { pad: s.paddingTop, border: s.borderTopWidth, font: getComputedStyle(li.querySelector('label')).font, cap: cap ? getComputedStyle(cap).font + ' ' + getComputedStyle(cap).paddingLeft : '' } })
      await rows.first().locator('label').click(); await p.waitForTimeout(200)
      ok(/^Add 1 to-do$/.test(await words(d.getByTestId('suggest-add'))), 'a tick counts in the button: “Add 1 to-do”', await words(d.getByTestId('suggest-add')))
      await d.getByRole('button', { name: 'Cancel' }).click(); await settle(p, 300)
      await c.close()
      /* the window's auto row's caption in the same type and indent */
      const w = await ctx(); const d2 = await openMoveSuggested(w.p)
      const capW = await d2.locator('[data-testid="suggested-row"][data-auto]').evaluate((li) => { const cap = li.querySelector('[data-testid="suggested-caption"]'); return getComputedStyle(cap).font + ' ' + getComputedStyle(cap).paddingLeft })
      ok(capW === milestoneRow.cap, 'the caption is the same type and indent in the window and the milestone’s list', `${capW} vs ${milestoneRow.cap}`)
      await w.c.close()
    })

    await step('#7 · Suggest to-dos from the quote: each row’s due in the standard’s words', async () => {
      as('dane')
      const { c, p } = await ctx()
      const d = await openQuoteSuggest(p)
      await shot(p, 'p3-quote-suggest-1440')
      const rows = d.getByTestId('quote-tasks-row')
      const caps = await rows.evaluateAll((els) => els.map((el) => (el.querySelector('[data-testid="suggested-caption"]')?.textContent ?? '').trim()))
      const ends = sql(`select title || '|' || end_day from (select title, cast(round((julianday(datetime(\"end\", 'unixepoch')) - 2440587.5)) as integer) as end_day from project_milestones where project_id = '${BEN_P}')`).split('\n')
      void ends
      const dated = caps.filter((t) => /^In .+ · /.test(t))
      ok(dated.length >= 1, 'a row in a milestone says it and its due', caps.slice(0, 3).join(' | '))
      ok(dated.every((t) => /^In .+ · ((Today|Tomorrow) · 5:00 PM|[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( ’\d\d)? · 5:00 PM( · overdue)?)$/.test(t)), 'the due in the standard’s words (“Sun 6 Dec · 5:00 PM”, “· overdue”) — not “due Sun 6 Dec”', dated.join(' | '))   // (Overdue again 2026-11-25, a deliberate change)
      const late = rows.locator('[data-testid="suggested-caption"] [data-tone="late"]')
      if (await late.count()) ok((await colorOf(late)) !== (await colorOf(rows.locator('[data-testid="suggested-caption"]').first())), 'a late one in red words')
      const r = await rows.first().evaluate((li) => { const s = getComputedStyle(li); const cap = li.querySelector('[data-testid="suggested-caption"]'); return { pad: s.paddingTop, border: s.borderTopWidth, font: getComputedStyle(li.querySelector('label')).font, cap: cap ? getComputedStyle(cap).font + ' ' + getComputedStyle(cap).paddingLeft : '' } })
      ok(milestoneRow && r.font === milestoneRow.font && r.cap === milestoneRow.cap && r.pad === milestoneRow.pad, 'the same row as the milestone’s list', `${JSON.stringify(r)} vs ${JSON.stringify(milestoneRow)}`)
      const sec = d.getByTestId('quote-tasks-section').first()
      await sec.getByRole('button', { name: 'Tick all' }).click(); await p.waitForTimeout(200)
      ok(await sec.getByRole('button', { name: 'Untick all' }).isVisible(), 'Tick all · Untick all kept')
      await sec.getByRole('button', { name: 'Untick all' }).click(); await p.waitForTimeout(200)
      await d.getByRole('button', { name: 'Cancel' }).click(); await settle(p, 300)
      await c.close()
    })

    // ───────────────────────────────────────────────── #9 · the listing's to-dos popover ────────────────────────────────────────────────────
    await step('#9 · the popover: the standard’s due words, the kind rule, “Set due date”', async () => {
      as('dane')
      const { c, p } = await ctx()
      const pop = await openPopover(p, FARAH, 'Farah Ahmad')
      await shot(p, 'p3-popover-1440')
      const rowOf = (title) => pop.locator('[data-task-id]').filter({ hasText: title })
      const tasks = sql(`select title || '|' || kind || '|' || ifnull(due_at, '') from lead_tasks where lead_id = '${FARAH}' and done = 0`).split('\n').map((l) => { const [title, kind, due] = l.split('|'); return { title, kind, due: due ? new Date(Number(due) * 1000) : null } })
      for (const t of tasks) {
        const meta = await words(rowOf(t.title).getByTestId('tasks-pop-due'))
        if (!t.due) { ok(await rowOf(t.title).getByRole('button', { name: 'Set due date', exact: true }).isVisible(), `“${t.title}”: no date — “Set due date” in sentence case`); continue }
        const want = `${t.kind === 'General' ? '' : `${t.kind} · `}${dueWords(t.due)}`
        ok(meta === want, `“${t.title}”: “${want}”`, meta)
      }
      ok(!/General/.test(await words(pop)), '“General” is never said')
      /* the full day one hover away */
      const dated = tasks.find((t) => t.due)
      if (dated) {
        await rowOf(dated.title).getByTestId('tasks-pop-due').locator('[data-due]').hover(); await p.waitForTimeout(700)
        ok(/[A-Z][a-z]{2}, \d{1,2} [A-Z][a-z]{2} ’\d\d/.test(await words(p.locator('[role="tooltip"]'))), 'the full day and year one hover away (the house Tooltip)', await words(p.locator('[role="tooltip"]')))
      }
      ok(await pop.locator('[data-task-id]').first().getByRole('button', { name: /^Open "/ }).count() === 1, 'the chevron to open is kept')
      ok(/Open to-dos\s*·\s*\d/.test(await words(pop)), 'the “Open to-dos · n” label kept')
      /* the undated one's picker still opens */
      const undated = tasks.find((t) => !t.due)
      if (undated) {
        await rowOf(undated.title).getByRole('button', { name: 'Set due date', exact: true }).click(); await p.waitForTimeout(500)
        ok(await p.locator('#om-date-picker').isVisible(), 'Set due date opens the house date picker')
        await p.keyboard.press('Escape'); await p.waitForTimeout(300)
      }
      await c.close()
    })

    await step('#9 · late in red words, today in the row’s ink — no amber, no “(Overdue)”', async () => {
      const { c, p } = await ctx()
      const pop = await openPopover(p, KEVIN, 'Kevin Ng')
      const meta = pop.getByTestId('tasks-pop-due').first()
      ok(/ · overdue$/.test(await words(meta)) && !/Overdue/.test(await words(pop)), 'Kevin’s overdue call: “… · overdue”, no “(Overdue)”', await words(meta))   // (Overdue again 2026-11-25, a deliberate change)
      const red = await colorOf(meta.locator('[data-tone="late"]'))
      ok(/^rgb\((2[0-9]{2}|1[5-9][0-9]), /.test(red), '…in red', red)
      await shot(p, 'p3-popover-late-1440')
      await c.close()
      const t2 = await ctx()
      const pop2 = await openPopover(t2.p, CHERYL, 'Cheryl Lim')
      const due = new Date(Number(one(`select due_at from lead_tasks where lead_id = '${CHERYL}' and done = 0 order by due_at limit 1`)) * 1000)
      const m2 = pop2.getByTestId('tasks-pop-due').first()
      ok(await words(m2) === `Call · ${dueWords(due)}`, 'Cheryl’s call: “Call · Today · 4:30 PM” — the kind, then the day', await words(m2))
      ok(!/Due today/.test(await words(pop2)), 'no “Due today”')
      const amber = await t2.p.locator('[data-amber]').count()
      ok(amber === 0, 'no amber words')
      await t2.c.close()
    })

    await step('#9 · the tick, its Undo, the card that opens — every action kept', async () => {
      const { c, p } = await ctx()
      const pop = await openPopover(p, FARAH, 'Farah Ahmad')
      const row = pop.locator('[data-task-id]').first()
      const id = await row.getAttribute('data-task-id')
      await row.getByTestId('tasks-pop-tick').click()
      await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '1')
      ok(one(`select done from lead_tasks where id = '${id}'`) === '1' && (await row.getByTestId('tasks-pop-tick').getAttribute('aria-pressed')) === 'true', 'the ring ticks it and it keeps its place')
      await p.getByRole('button', { name: 'Undo' }).last().click()
      await until(() => one(`select done from lead_tasks where id = '${id}'`), (v) => v === '0')
      ok(one(`select done from lead_tasks where id = '${id}'`) === '0', 'Undo opens it again')
      /* the snackbar's Undo is a press outside the popover — it closed; open it again */
      const pop2 = await openPopover(p, FARAH, 'Farah Ahmad')
      /* (the to-do consistency round 2026-11-20 — the landing, REG-5655: P3's question 2 built as recommended) the to-do opens its own panel HERE, over
         the listing; its head's Open in To-dos still goes to the tab with ?open= */
      const url0 = p.url()
      await pop2.locator(`[data-task-id="${id}"]`).getByTestId('tasks-pop-due').click(); await p.waitForTimeout(1800)
      const tp = p.locator('aside[role="dialog"]').filter({ has: p.locator('[data-testid="panel-title"]') }).last()
      ok(p.url() === url0 && await tp.isVisible() && (await tp.getByTestId('panel-title').inputValue().catch(() => '')).length > 0, 'a press on the card’s words opens the to-do’s own panel, in place', p.url())
      await tp.getByRole('button', { name: /^Open in / }).click(); await p.waitForURL(/\/tasks\?/, { timeout: 8000 }).catch(() => {})
      ok(new RegExp(`/leads/${FARAH}/tasks\\?.*open=${id}`).test(p.url()), '…and its Open in To-dos goes to its tab (?open=)', p.url())
      await c.close()
    })

    await step('#9 · 390 touch: the sheet says the same words', async () => {
      const { c, p } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(p, `/leads?q=Farah`, 1500)
      await p.locator('button[class*="taskBox"]').filter({ hasText: /Follow up on WhatsApp|Send moodboard|Prepare space/ }).first().click(); await settle(p, 900)
      const metas = (await p.getByTestId('tasks-pop-due').allInnerTexts()).map((m) => m.replace(/\s+/g, ' ').trim())
      ok(metas.length === 2 && metas.some((m) => /^Follow-up · /.test(m)) && metas.every((m) => !/Overdue|General|Due today/.test(m)), 'the phone’s to-dos sheet: the same words (the kind first, no “General”)', metas.join(' | '))
      ok(await p.getByRole('button', { name: 'Set due date', exact: true }).count() === 1, '…and “Set due date”')
      await shot(p, 'p3-popover-390')
      ok(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), 'no sideways scroll at 390')
      await c.close()
    })

    // ───────────────────────────────────────────────── 390 · the proposed lists under a finger ─────────────────────────────────────────────
    await step('#6 · #7 · 390 touch: the rows are 44 tall at least, the box leads', async () => {
      as('germaine')
      const { c, p } = await ctx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      await go(p, `/projects/${BEN_P}/schedule?open=${CARPENTRY}`, 1800)
      const link = p.getByTestId('panel-suggest-tasks').first()
      if (await link.count()) {
        await link.click(); await settle(p, 800)
        const labels = p.getByTestId('suggest-row').locator('label')
        const hs = await labels.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))
        ok(hs.length >= 3 && hs.every((h) => h >= 44), 'each choice is a 44 target under a finger', hs.join(','))
        const clash = await p.getByTestId('suggest-row').evaluateAll((els) => els.filter((li) => { const l = li.querySelector('label'), c = li.querySelector('[data-testid="suggested-caption"]'); return l && c && c.getBoundingClientRect().top < l.getBoundingClientRect().bottom - 0.5 }).length)
        ok(clash === 0, 'a title that wraps never runs into its caption', clash)
        await shot(p, 'p3-milestone-suggest-390')
        ok(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), 'no sideways scroll')
      } else ok(true, 'the phone milestone has no Suggest link at 390 (P2’s lane owns the panel)')
      await c.close()
    })

    // ───────────────────────────────────────────────── A13 · a touch tablet's Members cell ─────────────────────────────────────────────────
    await step('A13 · 768 upright touch: a member, an outside person and “+1” keep the person_add inside the cell', async () => {
      as('dane')
      const { c, p } = await ctx({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true })
      await go(p, '/tasks?scope=all', 1800)
      /* (r19 2026-12-03, a deliberate change — REG-8152) To-dos opens on Open to-dos; the done one is under All to-dos, one press away */
      await p.getByRole('button', { name: /^Open to-dos/ }).first().click(); await settle(p, 500); await p.getByTestId('task-whole-all').click(); await settle(p, 1200)
      for (const title of ['Wardrobe laminate delivered', 'Install the quartz countertop']) {
        const row = p.locator('[data-testid="task-row"]').filter({ hasText: title }).first()
        if (!(await row.count())) { ok(false, `“${title}” listed`); continue }
        await row.scrollIntoViewIfNeeded()
        const m = await row.locator('[data-col="assignees"]').evaluate((cell) => {
          const r = cell.getBoundingClientRect(), s = getComputedStyle(cell)
          const inner = r.right - parseFloat(s.paddingRight)
          const add = cell.querySelector('[data-testid="task-row-assign-more"]')?.getBoundingClientRect()
          const stack = [...cell.querySelectorAll('[class*="memberStack"] [role="img"], [class*="memberStack"] [class*="plusBox"]')].map((k) => k.getBoundingClientRect())
          return { inner: Math.round(inner), add: add ? Math.round(add.right) : -1, faces: stack.length, stackLeft: Math.round(Math.min(...stack.map((b) => b.left))), cellLeft: Math.round(r.left + parseFloat(s.paddingLeft)), overlap: stack.slice(1).map((b, i) => Math.round(stack[i].right - b.left)) }
        })
        ok(m.faces === 3 && m.add > 0 && m.add <= m.inner + 0.5 && m.stackLeft >= m.cellLeft, `“${title}”: one face, the outside badge and “+1”, the person_add inside the cell`, JSON.stringify(m))
        ok(m.overlap.every((o) => o === 6), '…the faces overlap 6 as a stack (an initial stays whole)', m.overlap.join(','))
        await row.screenshot({ path: path.join(dir, `p3-a13-${title.split(' ')[0].toLowerCase()}-768.png`) }).catch(() => {})
      }
      ok(await p.getByTestId('outside-badge').first().isVisible(), 'the outside badge stays in the stack')
      await c.close()
    })
    await step('A13 · ≥1025 the Members cell is the desk’s (no overlap at 1440)', async () => {
      const { c, p } = await ctx()
      await go(p, '/tasks?scope=all', 1800)
      const row = p.locator('[data-testid="task-row"]').filter({ hasText: 'Wardrobe laminate delivered' }).first()
      await row.scrollIntoViewIfNeeded()
      const gaps = await row.locator('[data-col="assignees"] [class*="memberStack"]').evaluate((s) => { const k = [...s.querySelectorAll('[role="img"], [class*="plusBox"]')].map((e) => e.getBoundingClientRect()); return k.slice(1).map((b, i) => Math.round(b.left - k[i].right)) })
      ok(gaps.every((g) => g === 8), 'the faces stand 8 apart at a desk, as before', gaps.join(','))
      await c.close()
    })

    ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close()
    putBack()
    fs.rmSync(FILES, { recursive: true, force: true })
    const s = sig()
    if (!COUNT) ok(s === sig0, 'the scratch DB is as it was (to-dos, stage logs, stages)', `${sig0} → ${s}`)
    if (!COUNT) { console.log(`\n${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0 }
  }
})()

/* the one move this probe makes on purpose (#6's Save) is put back right away, so the later blocks find Kelvin in New */
function putBackKelvin() {
  const f = path.join(path.dirname(DB), `tc-p3-k-${process.pid}.sql`)
  fs.writeFileSync(f, ['PRAGMA foreign_keys = OFF;', `ATTACH '${BACKUP}' AS b;`, 'BEGIN;',
    ...['leads', 'stage_logs', 'lead_tasks', 'task_assignees', 'lead_events', 'notifications', 'notification_outbox', 'lead_files', 'lead_file_images', 'lead_file_thumbs', 'lead_notes', 'note_attachments'].flatMap((t) => [`DELETE FROM main.${t};`, `INSERT INTO main.${t} SELECT * FROM b.${t};`]),
    'COMMIT;', 'DETACH b;'].join('\n'))
  execSync(`sqlite3 -cmd ".timeout 30000" "${DB}" < "${f}"`)
  fs.unlinkSync(f)
}
