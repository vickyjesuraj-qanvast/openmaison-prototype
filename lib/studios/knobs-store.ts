import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'
import { MENU_KEY } from '@/lib/menu/model'
import { DEMO_KEY } from './model'
import { openStudioKey } from './registry'
import { KNOBS_KEY, parseKnobs, withKnob, type KnobKey, type KnobValue, type StudioKnobs } from './knobs'

/*
 * (the studio knobs 2026-11-27, lane KP — REG-7001) THE ONE WRITE OF A STUDIO'S KNOBS. A studio's knobs are its `settings` row `knobs`
 * (lib/studios/knobs.ts) — the open studio's: the demo's own database, or the studio's file beside it (lib/db/index.ts picks it per request).
 * Two actions reach it and each asks its own rule first: Qanvast Ops › Studios (OpenMaison's knobs — app/qanvast-ops/studios/actions.ts) and
 * Settings › Menu (the Owner's — app/settings/knob-actions.ts). Pages never read the row: they ask `knobOf` (lib/menu/model.ts).
 *
 *   · Only what differs from OpenMaison's standard is kept (`withKnob`): a knob put back to its first value leaves the row.
 *   · **The demo stores no `knobs` row** — when its last knob goes, the row goes (the baseline never carries one). Any other studio keeps an
 *     empty row: "OpenMaison looked, and it follows the standard" — which is how repair R207 tells a studio of this round from an older file.
 *   · The two settings that became knobs leave the menu with the first write: a saved menu that still says `projectPage: 'schedule'` or
 *     `listsOpenOn: 'all'` (a file older than the knobs, or a probe's) has them moved into the knobs — a knob already stored wins — and taken
 *     out of the menu, so a knob put back to the standard is never answered by the old field (`projectPageOf` · `listsOpenOnOf` fall back to it).
 */

const parse = (v: string | undefined): unknown => { if (v === undefined) return null; try { return JSON.parse(v) as unknown } catch { return null } }

/** The old menu fields as knobs, and the menu without them — null when the menu carries neither. Pure. */
export function retireMenuFields(menu: unknown, knobs: StudioKnobs): { knobs: StudioKnobs; menu: Record<string, unknown> } | null {
  if (!menu || typeof menu !== 'object' || Array.isArray(menu)) return null
  const m = menu as Record<string, unknown>
  if (!('projectPage' in m) && !('listsOpenOn' in m)) return null
  const has = (k: KnobKey) => Object.prototype.hasOwnProperty.call(knobs, k)
  let out = knobs
  if (m.projectPage === 'schedule' && !has('projects.page')) out = withKnob(out, 'projects.page', 'schedule_first')
  if (m.listsOpenOn === 'all' && !has('lists.open_on')) out = withKnob(out, 'lists.open_on', 'all')
  const rest = { ...m }
  delete rest.projectPage
  delete rest.listsOpenOn
  return { knobs: out, menu: rest }
}

/** Set one knob for the open studio (`null` or its first value = back to OpenMaison's standard) and answer the knobs as they now stand. The
    caller has asked its rule; the key and value are the list's (typed). */
export async function saveKnob<K extends KnobKey>(key: K, value: KnobValue<K> | null): Promise<StudioKnobs> {
  const rows = await db.select().from(settings).where(inArray(settings.key, [KNOBS_KEY, MENU_KEY]))
  const menuRow = rows.find((r) => r.key === MENU_KEY)
  let knobs = parseKnobs(parse(rows.find((r) => r.key === KNOBS_KEY)?.value))
  const now = new Date()
  const retired = retireMenuFields(parse(menuRow?.value), knobs)
  if (retired) {
    knobs = retired.knobs
    await db.update(settings).set({ value: JSON.stringify(retired.menu), updatedAt: now }).where(eq(settings.key, MENU_KEY))
  }
  const next = withKnob(knobs, key, value)
  if (!Object.keys(next).length && openStudioKey() === DEMO_KEY) await db.delete(settings).where(eq(settings.key, KNOBS_KEY))
  else {
    const v = JSON.stringify(next)
    await db.insert(settings).values({ key: KNOBS_KEY, value: v, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: v, updatedAt: now } })
  }
  return next
}
