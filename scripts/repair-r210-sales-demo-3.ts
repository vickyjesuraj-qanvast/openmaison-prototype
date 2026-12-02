/*
 * ── R210 · The sales demo, round 3 (round 17, 2026-12-01 — Vicky: "build all the pending items as recommended") ──
 * R209 made the base read as a studio a prospect would like to be; R210 settles what it left: a Monday the Dashboard can open on (the quotes the
 * studio waits on were sent last week, stale waiting records settled with their trail), members with their full names, project refs that move with
 * the restore day. One part per file, in order; each is idempotent (a second run finds nothing to do), keeps its trail (REG-343) and puts its moments
 * on the studio's clock. Run the repair twice when retaking the base. After R209: it reads what R209 leaves.
 */
import { repairSends, sendsChecks } from './repair-r210a-sends'
import { repairSettle, settleChecks } from './repair-r210b-settle'
import { repairLists, listsChecks } from './repair-r210c-lists'
import { repairNames, namesChecks } from './repair-r210d-names'
import type { R209Ctx } from './r209-kit'

export async function repairSalesDemo3(ctx: R209Ctx): Promise<void> {
  await repairSends(ctx)
  await repairSettle(ctx)
  await repairLists(ctx)
  await repairNames(ctx)
}

/** The checks the main repair prints: [label, a query that returns the offending rows]. */
export function salesDemo3Checks(): [string, string][] {
  return [
    ...sendsChecks(),
    ...settleChecks(),
    ...listsChecks(),
    ...namesChecks(),
  ]
}
