'use server'

import { revalidatePath } from 'next/cache'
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
 */

export type MenuResult = { menu: MenuState } | { error: string }

const MENU_RULE = 'Only an Owner or an Admin changes the menu'   // *(invented copy)*

export async function saveMenu(input: { config: unknown }): Promise<MenuResult> {
  const viewer = await fetchViewer()
  if (!runsStudio(viewer.role)) return { error: MENU_RULE }
  const config = parseMenu(input?.config)
  const { facts } = await readMenu()
  const no = menuRefusal(config, facts, reachesPath)   // (the bug-hunt 2026-11-21, R3-4) Marketing's home page and opening tab: pages it opens
  if (no) return { error: no }
  const value = JSON.stringify(config), now = new Date()
  await db.insert(settings).values({ key: MENU_KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
  revalidatePath('/', 'layout')
  return { menu: await refreshMenu() }
}
