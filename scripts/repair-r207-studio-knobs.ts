/*
 * ── R207 · A studio's knobs (the studio knobs, 2026-11-27 — REG-7009, Vicky: "control per studio is needed"; the plan's calls answered "All as
 * recommended") ──
 * A studio's own asks are knobs now (lib/studios/knobs.ts), kept in its `settings` row `knobs`; no row = OpenMaison's standard. Demo Studio shows
 * the standard, Urban Home Design keeps everything it had.
 *
 *   · **Urban Home Design made before the knobs** (its file has no `knobs` row): it gets its values (nine; ten since REG-7084) (lib/studios/personas.ts
 *     `URBAN_HOME_KNOBS`) — its saved menu's own `projectPage` / `listsOpenOn` win where the menu says one (a choice made on Settings › Menu is
 *     kept: `standard` / `open` there stay the standard) — and its menu is brought to this round's: the two fields leave it (they are knobs),
 *     `dashboardAuto` goes (call 3 — no ask of theirs on record; the Dashboard from the first day, the standard), and Designers stay unticked for
 *     Issues, Marketplace, Qanvast Ops and AI credits (call 6 — OpenMaison's menu shows them to Designers again; a tick the studio stored is kept).
 *   · **Urban Home Design of this round** (a `knobs` row is there, even an empty one — OpenMaison looked): every stored knob is kept and none is
 *     added; only a menu that still carries the two old fields has them retired (a knob already stored wins).
 *   · **The demo** gets nothing. A `knobs` row that holds nothing off the standard (only defaults, or unreadable) is cleaned, so the baseline never
 *     carries one; a knob set off the standard on purpose (Qanvast Ops › Studios) is kept, written in its read form.
 *
 * Repairs run on the demo's database: this one also opens the persona's file beside it, as R204 · R205 do. Idempotent: a second run finds the row.
 */
import { existsSync } from 'node:fs'
import { createClient, type Client } from '@libsql/client'
import { BUSY_WAIT_MS, guardLocalFile } from '../lib/db/local-file'
import { MENU_KEY } from '../lib/menu/model'
import { KNOBS_KEY, knobSet, parseKnobs, type KnobKey, type StudioKnobs } from '../lib/studios/knobs'
import { URBAN_HOME_DESIGNER_OFF, URBAN_HOME_KEY, URBAN_HOME_KNOBS } from '../lib/studios/personas'
import { demoFileOf, personaFile } from '../lib/studios/personas-make'

type Ctx = { client: Client; note: (s: string) => void; url: string }

const read = (v: unknown): unknown => { try { return JSON.parse(String(v)) as unknown } catch { return null } }
const record = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const nowSec = () => Math.floor(Date.now() / 1000)
const put = (c: Client, key: string, value: unknown) => c.execute({
  sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  args: [key, JSON.stringify(value), nowSec()],
})

/** The demo: no `knobs` row unless a knob is off the standard. */
async function cleanDemo({ client, note }: Ctx): Promise<void> {
  const [row] = (await client.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [KNOBS_KEY] })).rows
  if (!row) { note('the demo stores no knobs — OpenMaison’s standard'); return }
  /* only what is off the standard counts: a stored default says nothing (`knobSet`) */
  const knobs = Object.fromEntries(Object.entries(parseKnobs(read(row.value))).filter(([k]) => knobSet(parseKnobs(read(row.value)), k as KnobKey))) as StudioKnobs
  if (!Object.keys(knobs).length) {
    await client.execute({ sql: `DELETE FROM settings WHERE key = ?`, args: [KNOBS_KEY] })
    note('the demo’s knobs row held nothing off the standard — removed')
    return
  }
  const value = JSON.stringify(knobs)
  if (value !== String(row.value)) { await put(client, KNOBS_KEY, knobs); note('the demo’s knobs rewritten in their read form') }
  else note(`the demo keeps the knobs set on it by hand (${Object.keys(knobs).join(', ')})`)
}

/** A menu's old fields as knobs (a knob already stored wins), and the menu without them. */
function retire(menu: Record<string, unknown>, knobs: StudioKnobs): { menu: Record<string, unknown>; knobs: StudioKnobs; moved: boolean } {
  if (!('projectPage' in menu) && !('listsOpenOn' in menu)) return { menu, knobs, moved: false }
  const out: Record<string, string> = { ...knobs }
  if (menu.projectPage === 'schedule' && !('projects.page' in out)) out['projects.page'] = 'schedule_first'
  if (menu.listsOpenOn === 'all' && !('lists.open_on' in out)) out['lists.open_on'] = 'all'
  const rest = { ...menu }
  delete rest.projectPage
  delete rest.listsOpenOn
  return { menu: rest, knobs: parseKnobs(out), moved: true }
}

async function urbanHome({ note, url }: Ctx): Promise<void> {
  const demoFile = demoFileOf(url)
  if (!demoFile) { note('a remote database — no studio beside it'); return }
  const file = personaFile(demoFile, URBAN_HOME_KEY)
  if (!existsSync(file)) { note('no Urban Home Design beside the demo — R204 makes it with its knobs'); return }
  const c = guardLocalFile(createClient({ url: `file:${file}`, timeout: BUSY_WAIT_MS }), `file:${file}`)
  try {
    const rows = (await c.execute({ sql: `SELECT key, value FROM settings WHERE key IN (?, ?)`, args: [KNOBS_KEY, MENU_KEY] })).rows
    const knobRow = rows.find((r) => r.key === KNOBS_KEY), menuRow = rows.find((r) => r.key === MENU_KEY)
    const menu = menuRow ? record(read(menuRow.value)) : null

    if (knobRow) {
      /* this round's file: its knobs are kept as they are; only leftover menu fields are retired */
      const knobs = parseKnobs(read(knobRow.value))
      if (!menu) { note('Urban Home Design already has its knobs — kept as they are'); return }
      const r = retire(menu, knobs)
      if (!r.moved) { note('Urban Home Design already has its knobs — kept as they are'); return }
      await put(c, MENU_KEY, r.menu)
      await put(c, KNOBS_KEY, r.knobs)
      note('Urban Home Design’s menu no longer carries its project page and lists — they are its knobs')
      return
    }

    /* a file made before the knobs: its values (ten since REG-7084), the menu's own page and lists winning where the menu says one */
    const knobs: Record<string, string> = { ...URBAN_HOME_KNOBS }
    if (menu && 'projectPage' in menu && menu.projectPage !== 'schedule') delete knobs['projects.page']
    if (menu && 'listsOpenOn' in menu && menu.listsOpenOn !== 'all') delete knobs['lists.open_on']
    await put(c, KNOBS_KEY, parseKnobs(knobs))
    if (!menu) { note('Urban Home Design gets its knobs; it has no saved menu (OpenMaison’s, put back by hand) — the menu kept as it is'); return }
    const next: Record<string, unknown> = { ...menu }
    delete next.projectPage
    delete next.listsOpenOn
    /* call 3: the Dashboard from the first day — as Settings › Menu's switch writes its off (`withDashboardAuto(c, false)`) */
    if (next.dashboardAuto === true) { next.dashboardAuto = false; next.on = { ...(record(next.on) ?? {}), dashboard: true } }
    /* call 6: Designers keep today's reach of the four places — a tick the studio stored (either way) is kept */
    const roles: Record<string, unknown> = { ...(record(next.roles) ?? {}) }
    for (const k of URBAN_HOME_DESIGNER_OFF) {
      const r = record(roles[k]) ?? {}
      if (typeof r.Designer !== 'boolean') roles[k] = { ...r, Designer: false }
    }
    next.roles = roles
    await put(c, MENU_KEY, next)
    note(`Urban Home Design gets its knobs (${Object.keys(parseKnobs(knobs)).length}) and keeps its Designers’ menu`)
  } finally {
    c.close()
  }
}

export async function repairStudioKnobs(ctx: Ctx): Promise<void> {
  await cleanDemo(ctx)
  await urbanHome(ctx)
}

/** The demo carries a `knobs` row only for a knob off the standard, and it reads as an object. */
export function studioKnobChecks(): [string, string][] {
  return [
    ['R207 the demo’s knobs row, when there is one, holds a knob off the standard',
      `SELECT key FROM settings WHERE key = '${KNOBS_KEY}' AND (NOT json_valid(value) OR json_type(value) <> 'object' OR value = '{}')`],
    ['R207 the demo’s saved menu, when it holds knobs, no longer carries a project page or lists of its own',
      `SELECT m.key FROM settings m JOIN settings k ON k.key = '${KNOBS_KEY}' WHERE m.key = '${MENU_KEY}' AND json_valid(m.value) AND (json_extract(m.value, '$.projectPage') = 'schedule' OR json_extract(m.value, '$.listsOpenOn') = 'all') AND json_valid(k.value) AND json_extract(k.value, '$."projects.page"') IS NULL AND json_extract(k.value, '$."lists.open_on"') IS NULL`],
  ]
}
