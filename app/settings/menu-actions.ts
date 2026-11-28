'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'
import { fetchViewer } from '@/lib/leads/visibility'
import { runsStudio } from '@/lib/leads/assign-policy'
import { readMenu, refreshMenu } from '@/lib/menu/queries'
import { MENU_KEY, menuRefusal, parseMenu, type MenuState } from '@/lib/menu/model'
import { reachesPath } from '@/lib/settings/roles'

/*
 * (the menu, 2026-11-19 — REG-5460…) Settings › Menu's one write: the studio's whole menu, as the page shows it after a change — who sees each
 * place, its order and lines, each role's home page, the dots, the Dashboard's switch. Owners and Admins only (every studio rule's gate); the
 * server reads it through `parseMenu` (anything unknown dropped) and asks `menuRefusal` again — a role keeps its home page and at least one page.
 * Undo is the page sending the menu it had before. Every page re-reads it: the rail, the phone's dock, the gate and the front door.
 * (the studio knobs 2026-11-27, lane KP — REG-7004) **A project's page and where the lists open are no longer the menu's to write.** They are
 * knobs (lib/studios/knobs.ts): the page OpenMaison's (`projects.page`, Qanvast Ops › Studios), the lists the Owner's (`lists.open_on`,
 * app/settings/knob-actions.ts). The menu's old fields stay readable as a fallback (`projectPageOf` · `listsOpenOnOf`), so this write never
 * takes them from what it is sent: a stored menu that carries them keeps them exactly, one that doesn't gets none — a call made by hand can't
 * change the studio's project page through the menu.
 */

export type MenuResult = { menu: MenuState } | { error: string }

const MENU_RULE = 'Only an Owner or an Admin changes the menu'   // *(invented copy)*

export async function saveMenu(input: { config: unknown }): Promise<MenuResult> {
  const viewer = await fetchViewer()
  if (!runsStudio(viewer.role)) return { error: MENU_RULE }
  const { facts, knobs } = await readMenu()
  /* the two fields that became knobs: the stored menu's own, never the caller's */
  const [row] = await db.select().from(settings).where(eq(settings.key, MENU_KEY)).limit(1)
  let was: Record<string, unknown> = {}
  try { const v: unknown = row ? JSON.parse(row.value) : null; if (v && typeof v === 'object' && !Array.isArray(v)) was = v as Record<string, unknown> } catch { was = {} }
  const sent = (input?.config && typeof input.config === 'object' ? input.config : {}) as Record<string, unknown>
  const config = parseMenu({ ...sent, projectPage: was.projectPage, listsOpenOn: was.listsOpenOn })
  const no = menuRefusal(config, facts, reachesPath, knobs)   // (the bug-hunt 2026-11-21, R3-4) Marketing's home page and opening tab: pages it opens
  if (no) return { error: no }
  const stored: Record<string, unknown> = { ...config }
  if (!('projectPage' in was)) delete stored.projectPage
  if (!('listsOpenOn' in was)) delete stored.listsOpenOn
  const value = JSON.stringify(stored), now = new Date()
  await db.insert(settings).values({ key: MENU_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/', 'layout')
  return { menu: await refreshMenu() }
}
