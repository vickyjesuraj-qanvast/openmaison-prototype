import 'server-only'
import type { StudioRules } from '@/lib/settings/permissions'
import type { RoleTable } from '@/lib/settings/role-resolve'
import { loadRoleTable } from '@/lib/settings/role-table'

/**
 * (the pending calls build 2026-11-03, card p1-b1) What the roles editor reads on the server: the studio's rules the table's rows follow (the
 * same set Settings › Roles & access builds from its own state), and the roles table itself.
 */
export async function fetchStudioRules(): Promise<StudioRules> {
  const [{ fetchLeadVisibility, fetchQuoteApproval, fetchQuoteRules, fetchTemplateApproval, fetchCostVisibility }, { fetchInvoiceRules }, { fetchUpdateReview }, { fetchHandoverRules },
    { fetchPaymentRules }, { fetchScheduleRules }, { fetchCostRules }, { fetchCountersignRule }] = await Promise.all([
    import('@/lib/settings/queries'), import('@/lib/projects/money-queries'), import('@/lib/projects/updates'), import('@/lib/projects/handover'),
    import('@/lib/projects/payments'), import('@/lib/projects/schedule'), import('@/lib/finance/queries'), import('@/lib/contracts/countersign-server'),
  ])
  const [visibility, quoteApproval, quoteRules, templateApproval, costVisibility, invoices, updateReview, handover, payments, schedule, costs, countersign] = await Promise.all([
    fetchLeadVisibility(), fetchQuoteApproval(), fetchQuoteRules(), fetchTemplateApproval(), fetchCostVisibility(), fetchInvoiceRules(), fetchUpdateReview(),
    fetchHandoverRules(), fetchPaymentRules(), fetchScheduleRules(), fetchCostRules(), fetchCountersignRule(),
  ])
  return {
    visibility, quoteApproval, quoteApprover: quoteRules.approver, templateApproval, paymentLock: quoteRules.paymentLock, invoiceApproval: invoices.approval,
    updateReview, handoverReview: handover.review, paymentConfirmer: payments.confirmer, completionApproval: schedule.completionApproval, shareApproval: schedule.shareApproval,
    poApproval: costs.poApproval, expenseApproval: costs.expenseApproval, costVisibility, countersign,
  }
}

/** Company › Members' Role box: the studio's roles table, the rules its rows follow, and whether this member edits it (an Owner). */
export type MemberRolesData = { table: RoleTable; rules: StudioRules; owner: boolean }
export async function fetchMemberRoles(viewerRole: string): Promise<MemberRolesData> {
  const [table, rules] = await Promise.all([loadRoleTable(), fetchStudioRules()])
  return { table, rules, owner: viewerRole === 'Owner' }
}
