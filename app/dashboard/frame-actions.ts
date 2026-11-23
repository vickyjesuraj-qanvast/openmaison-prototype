'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'   // (pending modules S43A) this browser's member, never the standing flag
import { HIDEABLE, cardsFor, parsePrefs, prefsJson, switchesScope, type DashCardKey, type DashPrefs, type DashScope } from '@/lib/dashboard/frame'
import { orderRefusal, type DashColumns } from '@/lib/dashboard/arrange'
import { visitOf } from '@/lib/dashboard/since'

/*
 * (the Dashboard redesigned, 2026-10-26 — his marks P-02 · Q-06 · Q-07 · lane D1) The page's frame on the member's own record: the visit's
 * mark ("Since you were last here") and their own page — the cards they hid, an Owner's or Admin's Studio / Mine. Each answers `{ error }`
 * when refused (the house rule); nothing here revalidates the page under the member's cursor (his "the page refreshes when you come back to
 * it, never under your cursor") — the page asks for its own refresh where it needs one.
 */

/** Once the page has drawn: the latest view is now, and the sitting's mark moves when a new sitting begins (lib/dashboard/since.ts `visitOf`).
    Idempotent within a sitting — a reload, a Back, a second tab keep the same mark. */
export async function markDashboardVisit(): Promise<{ ok: true } | { error: string }> {
  const id = await sessionMemberId()
  const [m] = await db.select({ seenAt: members.dashboardSeenAt, sinceAt: members.dashboardSinceAt }).from(members).where(eq(members.id, id)).limit(1)
  if (!m) return { error: 'Your member record isn’t there any more' }
  const next = visitOf(m.seenAt?.getTime() ?? null, m.sinceAt?.getTime() ?? null, Date.now())
  await db.update(members).set({ dashboardSeenAt: new Date(next.seenAt), dashboardSinceAt: new Date(next.sinceAt) }).where(eq(members.id, id))
  return { ok: true }
}

/** The member's own page (his Q-06 · Q-07): `hidden` = the cards they hid (Needs you never hides), `scope` = Studio or Mine (an Owner's or an
    Admin's switch). (the calm Dashboard 2026-11-21 — Arrange cards) `columns` · `line` = the order they gave the cards, the two columns and the
    one column (lib/dashboard/arrange.ts), null = the studio's own again (Reset) — only their role's cards, each once. Returns the page as stored,
    so a caller can put its view back when a write is refused. */
export async function setDashboardPrefs(patch: { hidden?: string[]; scope?: string | null; columns?: { act: string[]; glance: string[] } | null; line?: string[] | null }): Promise<{ ok: true; prefs: DashPrefs } | { error: string }> {
  const id = await sessionMemberId()
  const [m] = await db.select({ role: members.role, prefs: members.dashboardPrefs }).from(members).where(eq(members.id, id)).limit(1)
  if (!m) return { error: 'Your member record isn’t there any more' }
  const was = parsePrefs(m.prefs)
  let hidden = was.hidden
  if (patch.hidden !== undefined) {
    if (!Array.isArray(patch.hidden) || patch.hidden.some((k) => !(HIDEABLE as readonly string[]).includes(k))) return { error: 'Needs you always stays on the page' }
    hidden = [...new Set(patch.hidden as DashCardKey[])]
  }
  let scope: DashScope | null = was.scope
  if (patch.scope !== undefined) {
    if (patch.scope !== null && patch.scope !== 'studio' && patch.scope !== 'mine') return { error: 'The page shows the studio or your own work' }
    if (patch.scope === 'mine' && !switchesScope(m.role)) return { error: 'Your page is already your own work — Studio and Mine are for Owners and Admins' }
    scope = patch.scope
  }
  let columns = was.columns, line = was.line
  if (patch.columns !== undefined) {
    if (patch.columns !== null) {
      const c = patch.columns
      if (!c || typeof c !== 'object' || !Array.isArray(c.act) || !Array.isArray(c.glance)) return { error: 'Your page has two columns' }
      const why = orderRefusal([...c.act, ...c.glance], cardsFor(m.role))
      if (why) return { error: why }
    }
    columns = patch.columns as DashColumns | null
  }
  if (patch.line !== undefined) {
    if (patch.line !== null) {
      if (!Array.isArray(patch.line)) return { error: 'Your page reads in one order' }
      const why = orderRefusal(patch.line, cardsFor(m.role))
      if (why) return { error: why }
    }
    line = patch.line as DashCardKey[] | null
  }
  const prefs: DashPrefs = { hidden, scope, columns, line }
  await db.update(members).set({ dashboardPrefs: prefsJson(prefs) }).where(eq(members.id, id))
  return { ok: true, prefs }
}
