import { onLeads } from '@/lib/settings/roles'
import type { QuoteApprover } from '@/lib/settings/types'

/**
 * (UAT round 2026-11-01, item 7 — rows 618 · 651 and Urban Home's owner note Q-B5, "a second pair of eyes before sending"; his call: keep the
 * word "approval", build who checks it; answer d: "Another member on the lead", Owners and Admins still approve any quote) WHO APPROVES A
 * QUOTE — pure and client-safe: the Send for approval dialog, the approval bar, the Quote screen's Next line, the lists' Approvals chip, the
 * Dashboard's Approvals and the server's send and approve all read it, so they never disagree.
 *
 *   'studio' (Settings › Quotes & pricing › Quote approval › Who approves — the default, today's rule): the Owners, the Admins and the backup
 *            approver (REG-590); the quote's `approver_id` stays null.
 *   'lead'   another member on the quote's lead (1.0 had no peer routing; Urban Home's 651 asked for it):
 *            · one other member — they approve it ("Alex, the other member on Harpreet Kaur's lead"), named on `approver_id`;
 *            · two or more — whoever sends it picks one (651: "a dropdown of the other assigned IDs");
 *            · nobody else — a red warning, then the sender approves it themselves (`approver_id` = their own id: "approved by Sarah, alone on
 *              the lead") or sends it to an Owner or an Admin (null). 618: "a clear red warning … they are solo-verifying".
 *            Either way the sender may send it to an Owner or an Admin instead.
 * A member "on the lead" is an active member on its team who works leads (`onLeads` — never Accounting or Marketing, who are never put on one);
 * the studio's open question ("designers only, or any member assigned?") is answered as the page recommends: any member on the lead.
 * Owners, Admins and the backup approver approve any quote whatever it names (`mayApprove`); their own send approves on the way, as always
 * (REG-624, parity Q-23).
 */

export type RouteMember = { id: string; name: string; role: string; isActive?: boolean | null }
export type RoutePerson = { id: string; name: string }
export type ApprovalRoute =
  /** the studio's approvers — Owners, Admins, the backup approver */
  | { kind: 'studio' }
  /** the one other member on the lead */
  | { kind: 'one'; member: RoutePerson; senderOnLead: boolean }
  /** two or more others: the sender picks */
  | { kind: 'pick'; members: RoutePerson[] }
  /** nobody else on the lead: approve it yourself, or send it to an Owner or Admin */
  | { kind: 'alone'; senderOnLead: boolean }

/** Who may be named to approve: an active member who works leads, other than the sender. */
const eligible = (m: RouteMember, senderId: string | null) => m.id !== senderId && m.isActive !== false && onLeads(m.role)

export function approvalRoute(o: { mode: QuoteApprover; senderId: string | null; leadMemberIds: string[]; members: RouteMember[] }): ApprovalRoute {
  if (o.mode !== 'lead') return { kind: 'studio' }
  const onLead = new Set(o.leadMemberIds)
  const others = o.members.filter((m) => onLead.has(m.id) && eligible(m, o.senderId)).map((m) => ({ id: m.id, name: m.name }))
  const senderOnLead = !!o.senderId && onLead.has(o.senderId)
  if (others.length === 1) return { kind: 'one', member: others[0]!, senderOnLead }
  if (others.length > 1) return { kind: 'pick', members: others.sort((a, b) => a.name.localeCompare(b.name)) }
  return { kind: 'alone', senderOnLead }
}

/** What the sender chose in the dialog: a member on the lead, the studio's approvers, or (alone) themselves. */
export type ApprovalChoice = { to: 'member'; memberId: string } | { to: 'studio' } | { to: 'self' }

/** The route's own choice when the sender makes none (a status menu's "Waiting for approval", an older caller): the one other member, else
    the studio's approvers — never a pick made for them, never a self-approval (that needs the warning first). */
export const defaultChoice = (r: ApprovalRoute): ApprovalChoice => (r.kind === 'one' ? { to: 'member', memberId: r.member.id } : { to: 'studio' })

/** The rules a choice can break, in the rule's own words (invented copy). */
export const PICK_RULE = 'Pick who approves it — one of the other members on the lead'
export const SELF_RULE = 'Another member is on the lead — send it to them, or to an Owner or an Admin'
export const NOT_ON_LEAD_RULE = 'That member isn’t on the lead any more — pick another'

/**
 * Whether a choice holds for this route: the member it names is one the route offers, self only when alone. `null` = it holds; else the rule.
 * The studio's approvers are always a choice (his answer d: Owners and Admins approve any quote).
 */
export function choiceBlock(r: ApprovalRoute, c: ApprovalChoice): string | null {
  if (c.to === 'studio') return null
  if (c.to === 'self') return r.kind === 'alone' ? null : SELF_RULE
  if (r.kind === 'one') return c.memberId === r.member.id ? null : NOT_ON_LEAD_RULE
  if (r.kind === 'pick') return r.members.some((m) => m.id === c.memberId) ? null : NOT_ON_LEAD_RULE
  return NOT_ON_LEAD_RULE
}

/** The quote's `approver_id` for a choice: the member, the sender (alone), or null (the studio's approvers). */
export const approverIdOf = (c: ApprovalChoice, senderId: string | null): string | null => (c.to === 'member' ? c.memberId : c.to === 'self' ? senderId : null)

/** A quote as these rules read it. */
export type RoutedQuote = { status: string; approverId?: string | null; submittedBy?: string | null; approvedBy?: string | null }
/** The viewer as these rules read them: their id, and whether they approve any quote (an Owner, an Admin, the backup approver — `isApprover`). */
export type ApprovalViewer = { id: string | null; approver: boolean }

/** Whether this viewer may approve (or send back) this quote now: a studio approver always; the member it was sent to while it waits. */
export const mayApprove = (v: ApprovalViewer, q: RoutedQuote) => v.approver || (q.status === 'Sent for Approval' && !!v.id && !!q.approverId && q.approverId === v.id)

/** Whether this quote waits on this viewer — what the Approvals chip, the Dashboard and the rail count: a quote sent to a member waits on that
    member alone; one sent to the studio's approvers waits on each of them. (An Owner still sees a quote sent to Alex as Waiting for approval,
    and may approve it; it isn't counted as theirs to do.) */
export const waitsOn = (v: ApprovalViewer, q: RoutedQuote) => q.status === 'Sent for Approval' && (q.approverId ? !!v.id && q.approverId === v.id : v.approver)

/** Approved by its sender, alone on the lead (the self-approval the warning asks about): named to themselves, and approved by them. */
export const approvedAlone = (q: RoutedQuote) => !!q.approverId && q.approverId === q.submittedBy && q.approvedBy === q.approverId

/** "Dane or Hui Min" — the studio's approvers by name, as the dialog and the bar say them (the backup approver last). */
export function studioApproverNames(members: RouteMember[], backupApproverId: string | null): string {
  const names = members.filter((m) => m.isActive !== false && (m.role === 'Owner' || m.role === 'Admin')).map((m) => m.name)
  const backup = backupApproverId ? members.find((m) => m.id === backupApproverId && m.isActive !== false)?.name : null
  const all = [...names, ...(backup && !names.includes(backup) ? [backup] : [])]
  if (!all.length) return 'an Owner or an Admin'
  return all.length === 1 ? all[0]! : `${all.slice(0, -1).join(', ')} or ${all[all.length - 1]}`
}

/** A member's first name, as the dialog and the bar say it ("Note for Alex"). */
export const firstOf = (name: string) => name.trim().split(/\s+/)[0] ?? name

/** The words under a named approver's name (invented copy): "the other member on Harpreet Kaur’s lead", "the member on …". */
export const memberOnWords = (senderOnLead: boolean, where: string) => `${senderOnLead ? 'the other member' : 'the member'} on ${where}`

/** (item 7) What a page's Send for approval needs beside the quote's own lines: the studio's rule, the lead's members, the margin floor and who is
    asking — the Preview builds the same route and checks the editor does (lib/quotes/approval-route-server.ts `fetchApprovalAskInput`). */
export type ApprovalAskInput = {
  mode: QuoteApprover; floorPct: number; backupApproverId: string | null; meId: string | null
  members: RouteMember[]
  leadMemberIds: string[]
  /** (item 6b, the wave's landing) the studio's default markup per trade and its trades — "markups changed from the trade's default"; the page
      passes them only to a member who sees costs */
  tradeMarkups?: Record<string, number> | null; trades?: string[]
}

/** (item 7) A version's approval, as Version History says it (invented copy): "Approved by Alex" · "Approved by Sarah, alone on the lead" — null
    when it was never approved (or approved before the record named who). `who` turns an id into a name. */
export function approvalWords(q: RoutedQuote & { approvedAt?: unknown }, who: (id: string) => string, place: 'lead' | 'project' = 'lead'): string | null {
  if (!q.approvedBy || !q.approvedAt) return null
  return approvedAlone(q) ? `Approved by ${who(q.approvedBy)}, alone on the ${place}` : `Approved by ${who(q.approvedBy)}`
}
