/**
 * (One Settings 2026-11-27 — Vicky's marks C2 · C3, "as recommended") The door to Settings, the one place for everything a studio sets up
 * (Company's pages and Settings' modules, one list — lib/company/sections.ts `SETTINGS_GROUPS`): on a desk it opens the row this browser last
 * opened, else Profile; on a phone (≤767) it opens Settings' list (`/settings` with no `section`). Every Settings row page remembers itself here
 * (CompanyShell). Client-safe; browser storage may be missing (a private window) — then Profile.
 *
 * A row is any page of the list: `/company/*` but Finance and Reports (places of their own), and `/settings?section=*`. `from` is never stored.
 */
export const SETTINGS_LAST_KEY = 'om.settings.last'
/** Where a desk lands when this browser has opened no row yet. */
export const SETTINGS_FIRST_ROW = '/company/profile'
/** The list's own address on a phone: Settings with no section. */
export const SETTINGS_LIST = '/settings'

/** Whether an address is a page of Settings' list (not Finance, not Reports, not an editor). */
export function isSettingsRow(href: unknown): href is string {
  if (typeof href !== 'string') return false
  const path = href.split('#')[0]!.split('?')[0]!.replace(/\/+$/, '')
  if (path === '/settings') return true
  if (!/^\/company(\/|$)/.test(path)) return false
  return !/^\/company\/(finance|reports)(\/|$)/.test(path)
}

/** The address without `from` (a door's way back is not part of the row). */
function rowOf(href: string): string {
  const [pathAndQuery, hash] = href.split('#')
  const [path, query] = pathAndQuery!.split('?')
  const q = new URLSearchParams(query ?? '')
  q.delete('from')
  const s = q.toString()
  return `${path}${s ? `?${s}` : ''}${hash ? `#${hash}` : ''}`
}

/** A row page calls this as it opens, so the desk's door returns to it. */
export function rememberSettingsRow(href: string): void {
  if (!isSettingsRow(href)) return
  const path = href.split('#')[0]!.split('?')[0]!.replace(/\/+$/, '')
  const q = new URLSearchParams(href.split('#')[0]!.split('?')[1] ?? '')
  if (path === '/settings' && !q.get('section')) return   // the phone's list is not a row
  try { window.localStorage.setItem(SETTINGS_LAST_KEY, rowOf(href).split('#')[0]!) } catch { /* storage refused — the door opens Profile */ }
}

/** The row this browser last opened, if any. */
export function lastSettingsRow(): string | null {
  try {
    const v = window.localStorage.getItem(SETTINGS_LAST_KEY)
    return isSettingsRow(v) ? v : null
  } catch { return null }
}

/** Where Settings' door goes: the list on a phone; on a desk the last row, else Profile. Call it at the press (it reads browser storage). */
export function settingsDoorHref(phone: boolean): string {
  return phone ? SETTINGS_LIST : lastSettingsRow() ?? SETTINGS_FIRST_ROW
}
