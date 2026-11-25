/*
 * ── R205 · Urban Home Design keeps Schedule first and its lists on All (the standard page, 2026-11-25 — REG-6460, Vicky: "our default should have
 * default what we had earlier" — his pick "Demo back to earlier") ──
 * A project's page and where the Leads and Projects listings open are studio settings now, in the menu's value (lib/menu/model.ts `projectPage` ·
 * `listsOpenOn`; a value without them reads as OpenMaison's standard: the Overview first, the open ones). The demo has no saved menu (R203), so it
 * shows the standard. Urban Home Design keeps what it had: a persona made from now on carries both (lib/studios/personas.ts `URBAN_HOME_MENU`,
 * written by R204 and every restore); one made before them — a saved menu without the two fields — gets `projectPage: 'schedule'` and
 * `listsOpenOn: 'all'` written into it, nothing else changed. A menu that already says either (a choice made on Settings › Menu) is kept, and so is
 * a studio with no saved menu (Put back OpenMaison's menu). Repairs run on the demo's database: this one opens the persona's file beside it, as R204
 * does. Idempotent: a second run finds the fields there.
 */
import { existsSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { BUSY_WAIT_MS, guardLocalFile } from '../lib/db/local-file'
import { MENU_KEY } from '../lib/menu/model'
import { URBAN_HOME_KEY } from '../lib/studios/personas'
import { demoFileOf, personaFile } from '../lib/studios/personas-make'

type Ctx = { note: (s: string) => void; url: string }

export async function urbanHomeKeepsItsPage({ note, url }: Ctx): Promise<void> {
  const demoFile = demoFileOf(url)
  if (!demoFile) { note('a remote database — no studio beside it'); return }
  const file = personaFile(demoFile, URBAN_HOME_KEY)
  if (!existsSync(file)) { note('no Urban Home Design beside the demo — R204 makes it with its page and lists'); return }
  const c = guardLocalFile(createClient({ url: `file:${file}`, timeout: BUSY_WAIT_MS }), `file:${file}`)
  try {
    const [row] = (await c.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [MENU_KEY] })).rows
    if (!row) { note('Urban Home Design has no saved menu (OpenMaison’s, put back by hand) — kept as it is'); return }
    let stored: Record<string, unknown> | null = null
    try { const v = JSON.parse(String(row.value)); stored = v && typeof v === 'object' ? (v as Record<string, unknown>) : null } catch { stored = null }
    if (!stored) { note('Urban Home Design’s saved menu doesn’t read as a menu — kept as it is'); return }
    if ('projectPage' in stored || 'listsOpenOn' in stored) { note('Urban Home Design’s menu already says its project page and lists — kept as it is'); return }
    const value = JSON.stringify({ ...stored, projectPage: 'schedule', listsOpenOn: 'all' })
    await c.execute({ sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = ?`, args: [value, Math.floor(Date.now() / 1000), MENU_KEY] })
    note('Urban Home Design keeps Schedule first and its lists on All')
  } finally {
    c.close()
  }
}
