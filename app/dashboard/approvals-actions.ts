'use server'

import { countApprovalsWaiting } from '@/lib/leads/tasks'

/**
 * (Round 19 — the whole-app audit 2026-12-03, ASK-C; REG-8200) How many approvals wait on the signed-in member — the Dashboard's own count
 * (`countApprovalsWaiting`: Needs your attention's Your OK rows, set-aside ones out), so the bell's badge, the Dashboard's rail item, the phone dock's
 * home slot and the bell's Waiting-on-you chip never say another figure than the card they open.
 */
export async function approvalsWaitingAction(): Promise<number> {
  return countApprovalsWaiting()
}
