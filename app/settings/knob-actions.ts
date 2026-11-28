'use server'

import { revalidatePath } from 'next/cache'
import { fetchViewer } from '@/lib/leads/visibility'
import { runsStudio } from '@/lib/leads/assign-policy'
import { refreshMenu } from '@/lib/menu/queries'
import type { MenuState } from '@/lib/menu/model'
import { KNOB_RULES, isKnobKey, isKnobValue, knobDef } from '@/lib/studios/knobs'
import { saveKnob } from '@/lib/studios/knobs-store'

/*
 * (the studio knobs 2026-11-27, lane KP — REG-7003 · 7005) A STUDIO'S OWN KNOB WRITE — Settings › Menu's *Leads, Projects and Issues open on*.
 * Owners and Admins, as every Settings rule; it takes ONLY the knobs a studio sets itself (`setBy: 'owner'`, lib/studios/knobs.ts —
 * `lists.open_on` today). A knob OpenMaison sets per studio (`setBy: 'platform'`: a project's page, the To-dos' and the Schedule's options …)
 * is refused here with its rule, whoever asks — those are written only from Qanvast Ops › Studios (app/qanvast-ops/studios/actions.ts).
 * `value: null` puts the knob back to OpenMaison's standard. Undo is the page sending the value it had. Answers the studio's menu as it now
 * stands (the knobs ride with it), or `{ error: <rule> }`.
 */

export type KnobResult = { menu: MenuState } | { error: string }

export async function setOwnKnob(input: { key: string; value: string | null }): Promise<KnobResult> {
  const viewer = await fetchViewer()
  if (!runsStudio(viewer.role)) return { error: KNOB_RULES.studio }
  const key = typeof input?.key === 'string' ? input.key : ''
  if (!isKnobKey(key)) return { error: KNOB_RULES.unknown }
  if (knobDef(key).setBy !== 'owner') return { error: KNOB_RULES.platform }
  const value = input?.value ?? null
  if (value !== null && !isKnobValue(key, value)) return { error: KNOB_RULES.value }
  await saveKnob(key, value)
  revalidatePath('/', 'layout')
  return { menu: await refreshMenu() }
}
