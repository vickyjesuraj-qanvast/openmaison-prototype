import 'server-only'
import { headers } from 'next/headers'

/**
 * (the menu's tabs, REG-5470) Whether this request arrives at a record from outside it — a list, the bell, ⌘K, a link, a fresh load — rather
 * than from one of the record's own pages (its Overview tab pressed from Schedule, the Overview tidying its own address after `?edit=1`). Only an
 * arrival opens on the role's tab; inside the record the Overview stays the Overview. Read from the request's referrer, which a browser sends with
 * every same-origin page and navigation request.
 */
export async function arrivesFromOutside(recordBase: string): Promise<boolean> {
  const ref = (await headers()).get('referer')
  if (!ref) return true
  try {
    const p = new URL(ref).pathname.replace(/\/+$/, '')
    return !(p === recordBase || p.startsWith(`${recordBase}/`))
  } catch { return true }
}
