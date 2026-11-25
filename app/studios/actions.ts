'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { DEMO_STANDING_SESSION, safeStudioNext } from '@/lib/auth/paths'
import { clearStudioCookies, leaveThisStudio, startStudioSession } from '@/lib/auth/session'
import { freshStandingMemberId, sessionMemberId } from '@/lib/db/session'
import { isBaseStudio, openStudio, openStudioKey, prototypeStudios } from '@/lib/studios/registry'
import { readMenu } from '@/lib/menu/queries'
import { homeOfRole, reachesPath } from '@/lib/settings/roles'
import { menuOpens } from '@/lib/menu/model'

/**
 * (pending modules S31 — his "build all of them" 2026-10-11; card onboarding:studio-sign-up) The studio block's Studios group — demo only, as
 * View as is: open another of this prototype's studios (the demo's, or one started here) without a code. This browser leaves the open studio
 * (its session there ends) and becomes the other's own session — signed in as whoever that studio was last used as (its Owner, after
 * signing up). A real build has no such switch (`DEMO_STANDING_SESSION` false): a member signs in to their studio.
 *
 * (the studio switch 2026-11-24 — lane PU, Vicky: "switch to a studio and the whole thing changes as per the studio needs" · "you stay Dane;
 * View as works inside each") Between the demo and Urban Home Design — one set of records, two studios' settings — you stay who you are: the
 * member this browser is in the studio it leaves is this browser's member in the other (a session of this browser's own there, so nobody else
 * moves), unless that is the other's own standing member already; and you stay on the page you're on where the other studio opens it for
 * you, so the difference shows in place (else that studio's front door for you). A studio started here (other records, other people) opens
 * as before: its own member, its front door. Only this browser switches (lib/db/index.ts): another browser keeps the studio it has open.
 */
export async function openPrototypeStudio(input: string | { key: string; from?: string | null }): Promise<{ error: string } | { to: string; name: string }> {
  if (!DEMO_STANDING_SESSION) return { error: 'Sign in to your studio with its number' }
  const key = typeof input === 'string' ? input : input?.key
  const from = typeof input === 'string' ? null : safeStudioNext(input?.from)
  const all = await prototypeStudios()
  const s = all.find((x) => x.key === key)
  if (!s || typeof key !== 'string') return { error: 'That studio is no longer on this prototype' }
  const before = openStudioKey()
  if (key === before) return { to: '/', name: s.name }
  const me = await sessionMemberId()   // who this browser is in the studio it leaves
  await leaveThisStudio()
  if (!(await openStudio(key))) return { error: 'That studio is no longer on this prototype' }
  await clearStudioCookies()   // this browser is the studio's own session now (the demo's rule, DEMO_STANDING_SESSION)
  /* no revalidatePath: the page loads in full next (a new document — nothing cached of the studio before), and a refresh in place would draw
     the other studio's records under the old page for a moment (and take the sentence meant for the new one) */
  const copies = isBaseStudio(before) && isBaseStudio(key)
  if (!copies) return { to: '/', name: s.name }
  /* the same records on both sides: you stay who you are — read afresh, as this request asked who it was in the studio it left */
  const standingId = await freshStandingMemberId()
  const roleOf = async (id: string) => (await db.select({ id: members.id, role: members.role, isActive: members.isActive, phone: members.phone }).from(members).where(eq(members.id, id)).limit(1))[0] ?? null
  const [standing, mine] = await Promise.all([roleOf(standingId), roleOf(me)])
  const you = mine?.isActive ? mine : null
  if (you && you.id !== standing?.id) await startStudioSession(you.id, { remember: true, via: 'switch', channel: you.phone ? 'phone' : 'email' })
  /* …on the page you're on, where this studio's menu opens it for you; else its front door for you */
  const role = you?.role ?? standing?.role ?? 'Owner'
  const menu = await readMenu()
  const path = from?.split(/[?#]/)[0] ?? null
  return { to: from && path && menuOpens(role, path, menu) && reachesPath(role, path) ? from : homeOfRole(role, menu), name: s.name }
}
