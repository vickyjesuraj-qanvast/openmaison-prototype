import 'server-only'
import { cache } from 'react'
import { eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { projects, settings } from '@/lib/db/schema'
import { DEFAULT_STATE, MENU_KEY, installMenu, parseMenu, type MenuState } from '@/lib/menu/model'

/**
 * (the menu, 2026-11-19 — REG-5460…) The studio's menu, read once a request and put in place for every rule that asks it (lib/menu/model.ts):
 * the shell's gate, the front door, the rail. Its one fact: whether the studio has a project yet (the Dashboard comes in with the first one).
 * A database that predates the setting reads as OpenMaison's menu.
 */
export async function readMenu(): Promise<MenuState> {
  try {
    const [[row], [n]] = await Promise.all([
      db.select().from(settings).where(eq(settings.key, MENU_KEY)).limit(1),
      db.select({ n: sql<number>`count(*)` }).from(projects).where(isNull(projects.deletedAt)),
    ])
    let stored: unknown = null
    try { stored = row ? JSON.parse(row.value) : null } catch { stored = null }
    return { config: parseMenu(stored), facts: { hasProject: Number(n?.n ?? 0) > 0 } }
  } catch {
    return DEFAULT_STATE
  }
}

/* the request's own copy — a holder, so a change puts the fresh menu in place for the page it then draws */
const requestBox = cache((): { s: MenuState | null } => ({ s: null }))

/** Read and install — once a request (React's `cache`); outside a request every call reads afresh. */
export async function loadMenu(): Promise<MenuState> {
  const box = requestBox()
  box.s ??= await readMenu()
  installMenu(box.s)
  return box.s
}

/** After a change: read again and put it in place for the rest of this request. */
export async function refreshMenu(): Promise<MenuState> {
  const box = requestBox()
  box.s = await readMenu()
  installMenu(box.s)
  return box.s
}
