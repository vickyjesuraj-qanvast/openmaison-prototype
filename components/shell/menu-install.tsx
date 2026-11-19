'use client'

import { installMenu, type MenuState } from '@/lib/menu/model'

/**
 * (the menu, 2026-11-19 — REG-5460…) The studio's menu, put in place for this browser — the shell and the editors' frame render it first, so the
 * rail, the phone's dock, the gate and ⌘K answer as the server does. It draws nothing; installing while rendering keeps the server's render and
 * the browser's first render on the same menu (as `RoleTableInstall`).
 */
export function MenuInstall({ menu }: { menu: MenuState | null }) {
  installMenu(menu)
  return null
}
