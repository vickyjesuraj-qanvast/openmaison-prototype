import { currentMenu, placeOfPath, placeShows } from '@/lib/menu/model'
import { opensPath } from '@/lib/settings/roles'
import { signedInNow } from '@/components/shell/access-gate'
import { toolOf } from '@/components/shell/tools-popover'

/** (the consistency round 2026-11-25 — REG-6383, A2-03: a Urban Home Designer's hint listed 14 places, she sees 4) A G then … key the hint lists:
    its place opens for the member (the studio's menu and the role's reach, `opensPath`) — and an Apps tool only while Apps is on the member's
    menu (its key still goes there, unlisted, as G then I does). */
export function goListed(g: { href?: string }): boolean {
  const me = signedInNow()
  if (!g.href || !me) return true
  if (!opensPath(me.role, g.href)) return false
  return !!placeOfPath(g.href) || !toolOf(g.href) || placeShows(currentMenu(), 'tools', me.role)   // a menu place (Quotes) is judged as a place
}
