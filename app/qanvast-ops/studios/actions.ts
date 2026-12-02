'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { fetchPlatform, savePlatform, type PlatformSettings } from '@/lib/platform'
import { THIS_STUDIO } from '@/lib/platform-studios'
import { workspaceRefusal } from '@/lib/settings/desk'   // (S45C) the workspace's role rule
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'
import { roleGate } from '@/lib/settings/roles'
import { KNOB_RULES, isKnobKey, isKnobValue, knobDef, type StudioKnobs } from '@/lib/studios/knobs'
import { saveKnob } from '@/lib/studios/knobs-store'
import { QANVAST_OPERATOR } from '@/components/qanvast/qanvast-tabs'   // (the sales demo 2026-12-01, A1-12)

/*
 * (parity map, CP-148 · UC-082's operator pause) Qanvast Ops › Studios' two switches, OpenMaison's — not the studio's: the studio's portal On /
 * Off and Pause the studio's messages. Each answers the switches as they now stand, or `{ error: <why> }`; each write is one settings row
 * (`platform`, lib/platform.ts), and Undo is the same action with the old value.
 *
 * A stand-in: in the prototype whoever opens Qanvast Ops acts as OpenMaison's operator (the rail carries it for the demo) and is recorded by
 * name; OpenMaison's real console signs in its own people and checks them here.
 */

type Refusal = { error: string }

async function operatorName(): Promise<string> {
  const id = await sessionMemberId()
  const [m] = await db.select({ name: members.name }).from(members).where(eq(members.id, id)).limit(1)
  return m?.name ?? 'Qanvast Ops'
}
const touch = () => {
  revalidatePath('/qanvast-ops', 'layout')
  revalidatePath('/company/portal', 'layout')   // "Closed by OpenMaison" on the studio's own page
  revalidatePath('/my', 'layout')               // every portal page reads the switch on its next request
  revalidatePath('/settings')                   // Settings › Notifications › Sent messages tells a hold
}

/** (CP-148) Close or open the studio's client portal for every client. */
export async function setStudioPortalOff(studioId: string, off: boolean): Promise<PlatformSettings | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  if (!QANVAST_OPERATOR) return { error: 'Only OpenMaison’s own team runs the Studios console' }   // (the sales demo 2026-12-01, A1-12) the console is the operator's
  if (studioId !== THIS_STUDIO) return { error: 'That studio isn’t one OpenMaison runs here' }
  const cur = await fetchPlatform()
  if (cur.portalOff === off) return cur
  const next: PlatformSettings = off
    ? { ...cur, portalOff: true, portalOffAt: Date.now(), portalOffBy: await operatorName() }
    : { ...cur, portalOff: false, portalOffAt: null, portalOffBy: null }
  await savePlatform(next)
  touch()
  return next
}

/** (UC-082) Hold every message the studio sends (email and WhatsApp) until this is turned off — P-G's delivery layer reads it. */
export async function setStudioMessagesPaused(studioId: string, paused: boolean): Promise<PlatformSettings | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }   // (S45C) the workspace's role rule — before anything is read
  if (!QANVAST_OPERATOR) return { error: 'Only OpenMaison’s own team runs the Studios console' }   // (the sales demo 2026-12-01, A1-12) the console is the operator's
  if (studioId !== THIS_STUDIO) return { error: 'That studio isn’t one OpenMaison runs here' }
  const cur = await fetchPlatform()
  if (cur.messagesPaused === paused) return cur
  const next: PlatformSettings = paused
    ? { ...cur, messagesPaused: true, messagesPausedAt: Date.now(), messagesPausedBy: await operatorName() }
    : { ...cur, messagesPaused: false, messagesPausedAt: null, messagesPausedBy: null }
  await savePlatform(next)
  touch()
  return next
}

/*
 * (the studio knobs 2026-11-27, lane KP, call 1 "All as recommended" — REG-7001 · 7002) THE KNOB CONSOLE'S ONE WRITE. Qanvast Ops › Studios lists
 * every per-studio knob (lib/studios/knobs.ts) for the studio it shows; this sets one — `value: null` or the knob's first value puts it back to
 * OpenMaison's standard — and answers the studio's knobs as they now stand, or `{ error: <rule> }`. Undo is the same action with the old value.
 * The prototype's stand-in for PLG's admin console (there a knob is `studios.settings.knobs.<key>`); here it is the open studio's `settings` row
 * `knobs` — the demo's own database, or the studio's file beside it.
 *
 * Who: whoever the page's own gate lets in (the workspace's rule, then the studio's menu and the role's reach of `/qanvast-ops/studios`) AND an
 * Owner — Admins and everyone else read. The knobs a studio sets itself (`setBy: 'owner'`, `lists.open_on`) are read here and written in the
 * studio's Settings: this refuses them with where they are set.
 */
export async function setStudioKnob(input: { studioId: string; key: string; value: string | null }): Promise<{ knobs: StudioKnobs } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }
  if (!QANVAST_OPERATOR) return { error: 'Only OpenMaison’s own team runs the Studios console' }   // (the sales demo 2026-12-01, A1-12) the console is the operator's
  const viewer = await fetchViewer()
  if (await refusesPath('/qanvast-ops/studios', viewer)) return { error: roleGate(viewer.role, { path: '/qanvast-ops/studios' }).help }
  if (viewer.role !== 'Owner') return { error: KNOB_RULES.operator }
  if (input?.studioId !== THIS_STUDIO) return { error: 'That studio isn’t one OpenMaison runs here' }
  const key = typeof input?.key === 'string' ? input.key : ''
  if (!isKnobKey(key)) return { error: KNOB_RULES.unknown }
  if (knobDef(key).setBy !== 'platform') return { error: KNOB_RULES.owner }
  const value = input?.value ?? null
  if (value !== null && !isKnobValue(key, value)) return { error: KNOB_RULES.value }
  const knobs = await saveKnob(key, value)
  revalidatePath('/', 'layout')   // every page reads the studio's knobs with its menu
  return { knobs }
}
