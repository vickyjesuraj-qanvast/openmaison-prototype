import 'server-only'
import { and, eq, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { purchaseOrders, supplierBills } from '@/lib/db/schema'
import { notify } from '@/lib/notifications/emit'
import { studioRunnerIds } from '@/lib/notifications/queries'
import type { Viewer } from '@/lib/leads/assign-policy'
import { fetchCostRules } from './queries'
import { billWaitWhy, billWaitWords, type BillWaitWhy } from './rules'
import { moneyWords, type ProjectCtx } from './server'
import { todoHref } from './sections'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/*
 * (S44R — UAT row 361, call C8, as recommended — his UAT ask 2026-10-15; REVERSES F1-Q10 "bills: no approval") A bill's OK, as the server reads it
 * — moved here from app/finance/cost-actions.ts (UAT round 4, row 561) so a bill's check reads the same rule when its member changes the amount:
 * a bill recorded or changed by someone who approves nothing waits for an Owner's or an Admin's OK when it is over the PO approval limit on no PO,
 * or takes its PO's bills over the PO by more than the studio's tolerance (lib/finance/rules.ts `billWaitWhy`). The approvers hear it in their
 * bell and find it in Finance › To do › To approve; nobody pays it until it is approved (`recordPayout`).
 */
export type BillWait = { why: BillWaitWhy; words: string; po: { number: string; totalMinor: number; billedMinor: number } | null }
export async function billWaitFor(viewer: Pick<Viewer, 'role'>, i: { poId: string | null; totalMinor: number }, except?: string): Promise<BillWait | null> {
  const rules = await fetchCostRules()
  let po: BillWait['po'] = null
  if (i.poId) {
    const [o] = await db.select({ number: purchaseOrders.number, total: purchaseOrders.totalMinor }).from(purchaseOrders).where(eq(purchaseOrders.id, i.poId)).limit(1)
    const others = (await db.select({ t: supplierBills.totalMinor }).from(supplierBills).where(and(eq(supplierBills.poId, i.poId), isNull(supplierBills.deletedAt), except ? ne(supplierBills.id, except) : undefined))).reduce((x, r) => x + r.t, 0)
    po = { number: o?.number ?? 'its PO', totalMinor: o?.total ?? 0, billedMinor: others + Math.round(i.totalMinor) }
  }
  const why = billWaitWhy(viewer, rules, { totalMinor: Math.round(i.totalMinor) }, po ? { totalMinor: po.totalMinor, otherBilledMinor: po.billedMinor - Math.round(i.totalMinor) } : null)
  return why ? { why, words: billWaitWords(why, { limitMinor: rules.poLimitMinor, po }, moneyWords), po } : null
}
/** The approvers hear that a bill waits for them — To do opens on it. `actorId` = whoever made it wait (they never hear their own). */
export async function askBillApproval(s: { ctx: ProjectCtx | null }, billId: string, reference: string, vendor: string, totalMinor: number, wait: BillWait, actorId: string | null) {
  const runners = (await studioRunnerIds()).filter((id) => id !== actorId)
  await notify('bill_review', runners, { title: `${possessive(vendor)} bill ${reference} needs your OK before it is paid`, body: `${moneyWords(totalMinor)} · ${wait.words}${s.ctx ? ` · ${s.ctx.p.name}` : ''}`, href: todoHref(billId), leadId: s.ctx?.p.leadId ?? null, actorId,
    fields: { '{bill}': reference, '{vendor}': vendor, '{amount}': moneyWords(totalMinor), '{note}': wait.words } })
}
