/*
 * ── R202 · The demo kept its Leads-first menu (the menu default, 2026-11-23 — Vicky: "let our old menu be for the new studio by default") ──
 * OpenMaison's own menu is the rail as it was before the menu round again (lib/menu/model.ts `DEFAULT_TOP` · `DEFAULT_MENU`: Dashboard · To-dos ·
 * Issues · Projects · Leads · Marketplace · Company › · Qanvast Ops, Quotes in Apps, the Dashboard from the first day). The menu round's B2 —
 * Leads · Quotes · Projects · To-dos | Dashboard · Contractors · Issues | Company › · Marketplace · Qanvast Ops, the Dashboard in with the first
 * project — is a studio's own choice now. On 23 Nov this rule wrote B2 as the demo's saved menu.
 *
 * ── (the studio switch 2026-11-24 — lane PU, Vicky: "Demo Studio = OpenMaison's default; Urban Home Design = their settings") ──
 * R202 no longer writes anything: the Leads-first menu moved to Urban Home Design, the prototype's second studio (lib/studios/personas.ts).
 * R203 takes the demo's saved menu away ONLY when it reads exactly as R202's — a menu changed by hand (a tick, an order, a name) is kept — so
 * the demo shows OpenMaison's menu. R204 makes Urban Home Design beside the demo's database when it is missing (lib/studios/personas-make.ts;
 * one there, changed by hand or not, is kept). Each is idempotent: a second run finds nothing to do.
 */
import type { Client } from '@libsql/client'
import { MENU_KEY, parseMenu } from '../lib/menu/model'
import { LEADS_FIRST_MENU } from '../lib/studios/personas'
import { makePersonaStudios } from '../lib/studios/personas-make'

export { LEADS_FIRST_MENU }

type Ctx = { client: Client; note: (s: string) => void }

/** R202 (23 Nov) — kept by its number: it writes nothing now (the Leads-first menu is Urban Home Design's). */
export async function repairDemoMenu({ note }: Ctx): Promise<void> {
  note('nothing to write — the Leads-first menu is Urban Home Design’s now (R203 · R204)')
}

/** The saved menu as the model reads it — two menus are the same when they read the same. */
const asRead = (v: unknown): string => JSON.stringify(parseMenu(v))
/** Whether a stored `menu` value reads exactly as R202's Leads-first menu. */
export function isLeadsFirst(raw: string | null | undefined): boolean {
  if (raw == null) return false
  let stored: unknown = null
  try { stored = JSON.parse(raw) } catch { return false }
  return asRead(stored) === asRead(LEADS_FIRST_MENU)
}
/** The demo's saved menu, as stored (null = none). */
export async function storedMenu(client: Client): Promise<string | null> {
  const [row] = (await client.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [MENU_KEY] })).rows as unknown as { value: string }[]
  return row ? String(row.value) : null
}

/** R203 — the demo's saved menu goes when it reads exactly as R202's Leads-first menu; any other (changed by hand) is kept. */
export async function dropDemoLeadsFirst({ client, note }: Ctx): Promise<void> {
  const raw = await storedMenu(client)
  if (raw === null) { note('no saved menu — the demo shows OpenMaison’s menu'); return }
  if (!isLeadsFirst(raw)) { note('the studio’s own saved menu (changed by hand) — kept as it is'); return }
  await client.execute({ sql: `DELETE FROM settings WHERE key = ?`, args: [MENU_KEY] })
  note('R202’s Leads-first menu taken away — the demo shows OpenMaison’s menu')
}

/** R204 — Urban Home Design beside the demo's database, made from it when missing (a remote database has no folder beside it). */
export async function makeUrbanHomeWhenMissing({ client, note, url }: Ctx & { url: string }): Promise<void> {
  const r = await makePersonaStudios({ demo: client, demoUrl: url, mode: 'missing' })
  if (!r.length) { note('a remote database — no studio beside it'); return }
  for (const p of r) note(p.did === 'kept' ? `${p.key}: there — kept as it is` : `${p.key}: made from the demo’s database as it is now, with its own settings`)
}

/** The menu reads as a menu: a saved one is JSON the model takes whole (every place once, its top and foot). (the studio switch 2026-11-24)
    No saved menu is right now — the demo shows OpenMaison's — and R202's Leads-first menu is never the demo's (`raw`: the stored value,
    read before the checks). */
export function demoMenuChecks(raw: string | null): [string, string][] {
  return [
    ['saved menu that isn’t a menu (the menu default, R202)', `SELECT key FROM settings WHERE key = '${MENU_KEY}' AND (json_valid(value) = 0 OR json_type(value, '$.top') IS NOT 'array' OR json_type(value, '$.foot') IS NOT 'array')`],
    ['the demo still on R202’s Leads-first menu (the studio switch, R203)', isLeadsFirst(raw) ? `SELECT '${MENU_KEY}'` : `SELECT 1 WHERE 0`],
  ]
}
