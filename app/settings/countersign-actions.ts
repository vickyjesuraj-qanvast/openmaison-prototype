'use server'

import { revalidatePath } from 'next/cache'
import { fetchViewer } from '@/lib/leads/visibility'
import { runsStudio } from '@/lib/leads/assign-policy'
import { saveCountersignRule } from '@/lib/contracts/countersign-server'
import type { CountersignRule } from '@/lib/contracts/countersign'

/**
 * (UAT round 2026-11-01, rows 621 · 623) Settings › Quotes & pricing › When the studio signs: Before it goes out (the default) or After the
 * client signs, and who countersigns. Owners and Admins only, as every studio setting (REG-624); a refusal answers the rule.
 */
export async function setCountersignRule(input: { when: string; who: string }): Promise<CountersignRule | { error: string }> {
  if (!runsStudio((await fetchViewer()).role)) return { error: 'Only an Owner or an Admin changes the studio’s settings' }
  const when = input?.when === 'after' ? 'after' : input?.when === 'before' ? 'before' : null
  const who = input?.who === 'runs-studio' ? 'runs-studio' : input?.who === 'preparer' ? 'preparer' : null
  if (!when || !who) return { error: 'Pick when the studio signs and who countersigns' }
  const next = await saveCountersignRule({ when, who })
  /* every paper prints its studio line by the rule — the quotes', the contracts', the client's pages and the lists' chips */
  revalidatePath('/', 'layout')
  return next
}
