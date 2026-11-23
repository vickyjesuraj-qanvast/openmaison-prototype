/*
 * ── R202 · The demo keeps its Leads-first menu (the menu default, 2026-11-23 — Vicky: "let our old menu be for the new studio by default") ──
 * OpenMaison's own menu is the rail as it was before the menu round again (lib/menu/model.ts `DEFAULT_TOP` · `DEFAULT_MENU`: Dashboard · To-dos ·
 * Issues · Projects · Leads · Marketplace · Company › · Qanvast Ops, Quotes in Apps, the Dashboard from the first day). The menu round's B2 —
 * Leads · Quotes · Projects · To-dos | Dashboard · Contractors · Issues | Company › · Marketplace · Qanvast Ops, the Dashboard in with the first
 * project — is a studio's own choice now (Urban Home's, on their Settings › Menu). The demo studio showed B2 because it had no saved menu; it
 * keeps it as its own saved menu: this rule writes B2 as the studio's `menu` setting, the whole of it, as Settings › Menu saves one.
 * Only when the studio has no saved menu — a menu someone chose (Vicky's local.db has one) is never touched. A new studio (sign-up,
 * lib/studios/create.ts) has no menu row and starts on OpenMaison's. Idempotent: a second run finds the row and writes nothing.
 */
import type { Client } from '@libsql/client'
import { MENU_KEY, parseMenu, type MenuConfig } from '../lib/menu/model'

type Ctx = { client: Client; note: (s: string) => void }

/** The menu round's B2 (REG-5460) as OpenMaison's menu was until 23 Nov — every place on that the studio didn't turn off (Quotes among them),
    Contractors off, the Dashboard in with the first project, the roles' defaults. */
export const LEADS_FIRST_MENU: MenuConfig = {
  top: ['leads', 'quotes', 'projects', 'todo', 'line:1', 'dashboard', 'contractors', 'issues', 'line:2', 'company', 'marketplace', 'qanvast-ops'],
  foot: ['credits', 'tools', 'messages', 'notifications', 'settings'],
  roles: {}, on: {}, dashboardAuto: true, homes: {}, noDot: [], names: {}, tabs: { lead: {}, project: {} }, opensOn: { lead: {}, project: {} },
}

export async function repairDemoMenu({ client, note }: Ctx): Promise<void> {
  const [row] = (await client.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [MENU_KEY] })).rows as unknown as { value: string }[]
  if (row) { note('the studio has its own saved menu — kept as it is'); return }
  const value = JSON.stringify(parseMenu(LEADS_FIRST_MENU))
  await client.execute({ sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)`, args: [MENU_KEY, value, Math.floor(Date.now() / 1000)] })
  note('the demo’s Leads-first menu saved as its own (Leads · Quotes · Projects · To-dos | Dashboard · Contractors · Issues | Company › · Marketplace · Qanvast Ops)')
}

/** The menu reads as a menu: a saved one is JSON the model takes whole (every place once, its top and foot) — R202 writes one when there was none. */
export function demoMenuChecks(): [string, string][] {
  return [
    ['no saved menu, or one that isn’t a menu (the menu default, R202)', `SELECT 'none' WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key = '${MENU_KEY}') UNION ALL SELECT key FROM settings WHERE key = '${MENU_KEY}' AND (json_valid(value) = 0 OR json_type(value, '$.top') IS NOT 'array' OR json_type(value, '$.foot') IS NOT 'array')`],
  ]
}
