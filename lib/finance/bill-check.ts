/**
 * (UAT round 4 — rows 561 · 361, his pick 2026-11-01, as recommended: "a check, not a second approval") A supplier bill checked by the project's
 * person in charge. Style ID: "Management/admin … upload vendor invoices and send each one to the respective person in charge (designer/project
 * ID) for verification and acknowledgement. The recipient should be able to amend the price and add remarks on their end … from one central
 * page." 1.0 had no such step (its bill review is the upload's own, `bill-review-dialog.tsx`; 2.0's S44R C8 added an Owner's or an Admin's OK
 * over the limit). Pure and client-safe — the server (app/finance/bill-check-actions.ts) and the screens read the same rules and words.
 *
 * - **Who asks:** whoever records the project's bills (its team, Owners, Admins, Accounting — `recordsBill`); the studio's overhead: Owners,
 *   Admins and Accounting. Marketing never (no project, no money).
 * - **Who is asked:** a member of the project (the first one, its person in charge, by default) — never the asker. An overhead bill: any active
 *   member who works on projects.
 * - **The answer:** only the member asked. They may change the amount (the total before it stays on the record, struck) and add a remark, then
 *   **Checked**, or **Not right** with a remark — back to the asker, who changes the bill and asks again, or clears the check.
 * - **The order with C8:** the check comes first; when the checked amount is over the PO approval limit (or its PO's tolerance), an Owner's or an
 *   Admin's OK follows, as for any bill (`billWaitWhy`), and only then is it paid. A check that waits holds Pay back from being the bill's next
 *   step; Pay stays in its ⋮, saying who it waits on — the check is not an approval.
 */
import { onProject, worksOn } from '@/lib/projects/policy'
import { isAccounting, isMarketing, runsMoney, runsStudio } from '@/lib/settings/roles'
import type { Viewer } from '@/lib/leads/assign-policy'

export type BillCheckState = 'asked' | 'checked' | 'not_right'
/** One step of a bill's check, as its history lists it. */
export type BillCheckEntry = {
  at: number; by: string | null
  kind: 'asked' | 'changed' | 'checked' | 'not_right' | 'cleared'
  /** asked: the member asked */ of?: string | null
  /** changed: the total before and after */ fromMinor?: number; toMinor?: number
  /** asked: its note · answered: the remark · cleared: nothing */ note?: string | null
  /** changed: the bill as it was before the change — its split and its OK — so an Undo puts back the server's own record, never a token's */
  was?: { subtotalMinor: number; gstMinor: number; approvalWhy: string | null; approvedBy: string | null; approvedAt: number | null }
}
/** A bill's check as the records carry it — null on a bill nobody was asked to check. */
export type BillCheck = {
  of: string; askedBy: string | null; askedAt: number; note: string | null
  state: BillCheckState; answeredAt: number | null; remark: string | null
  /** the total before the member asked changed it — null when it was never changed */ fromMinor: number | null
  log: BillCheckEntry[]
}

export const CHECK_NOTE_MAX = 300
/* invented copy (UAT round 4, row 561) — the rules in the words the screens and the server say */
export const CHECK_ASK_RULE = 'Only the project’s team, Owners, Admins and Accounting ask for a bill to be checked'
export const CHECK_OVERHEAD_RULE = 'Only an Owner, an Admin or Accounting asks for an overhead bill to be checked'
export const CHECK_ANSWER_RULE = 'Only the member asked to check it answers'
export const CHECK_CLEAR_RULE = 'Only whoever asked, an Owner, an Admin or Accounting takes a check back'
export const CHECK_PAID_RULE = 'Something is paid on it — a bill is checked before it is paid'
export const CHECK_WHO_RULE = 'Ask a member who works on this project'
export const CHECK_NOBODY = 'Nobody else works on this project — add a member to it first'

const KINDS = new Set<BillCheckEntry['kind']>(['asked', 'changed', 'checked', 'not_right', 'cleared'])
/** The history column, read safely. */
export function parseCheckLog(json: string | null | undefined): BillCheckEntry[] {
  if (!json) return []
  try {
    const v = JSON.parse(json) as unknown
    if (!Array.isArray(v)) return []
    return v.filter((x): x is BillCheckEntry => !!x && typeof x === 'object' && typeof (x as BillCheckEntry).at === 'number' && KINDS.has((x as BillCheckEntry).kind))
      .map((x) => ({ at: x.at, by: typeof x.by === 'string' ? x.by : null, kind: x.kind, ...(x.of !== undefined ? { of: x.of } : {}), ...(typeof x.fromMinor === 'number' ? { fromMinor: x.fromMinor } : {}),
        ...(typeof x.toMinor === 'number' ? { toMinor: x.toMinor } : {}), ...(typeof x.note === 'string' ? { note: x.note } : {}),
        ...(x.was && typeof x.was === 'object' && typeof x.was.subtotalMinor === 'number' && typeof x.was.gstMinor === 'number' ? { was: { subtotalMinor: x.was.subtotalMinor, gstMinor: x.was.gstMinor,
          approvalWhy: typeof x.was.approvalWhy === 'string' ? x.was.approvalWhy : null, approvedBy: typeof x.was.approvedBy === 'string' ? x.was.approvedBy : null, approvedAt: typeof x.was.approvedAt === 'number' ? x.was.approvedAt : null } } : {}) }))
  } catch { return [] }
}
export const isCheckState = (v: unknown): v is BillCheckState => v === 'asked' || v === 'checked' || v === 'not_right'
/** The check a history leaves — its columns as they stood after its last step (null = nobody asked, or the check was taken back). An Undo reads
    the record before its own step from here. */
export type CheckCols = { of: string; askedBy: string | null; askedAt: number; note: string | null; state: BillCheckState; answeredAt: number | null; remark: string | null; fromMinor: number | null }
export function checkFromLog(entries: BillCheckEntry[]): CheckCols | null {
  return entries.reduce<CheckCols | null>((c, e) => {
    if (e.kind === 'asked' && e.of) return { of: e.of, askedBy: e.by, askedAt: e.at, note: e.note ?? null, state: 'asked', answeredAt: null, remark: null, fromMinor: null }
    if (e.kind === 'cleared') return null
    if (c && e.kind === 'changed') return { ...c, fromMinor: c.fromMinor ?? e.fromMinor ?? null }
    if (c && (e.kind === 'checked' || e.kind === 'not_right')) return { ...c, state: e.kind, answeredAt: e.at, remark: e.note ?? null }
    return c
  }, null)
}

/** Whether this member may ask for a check on a bill of a project with `teamIds` (null = the studio's overhead). Marketing never. */
export const asksCheck = (v: Pick<Viewer, 'id' | 'role' | 'teamIds'>, teamIds: readonly string[] | null): boolean =>
  !isMarketing(v.role) && onProject(v, 'bill-check', teamIds ?? [], runsMoney(v.role) || (teamIds !== null && worksOn(v, teamIds)))   // (ro2) through the row's tick — never the overhead by a tick
/** Who may be asked: a project's members, its person in charge first — the first designer to join it (a Designer or a Manager; Style ID's
    "designer / project ID"), then the rest in the order they joined — never the asker; the overhead: every active member who works on projects
    (Owners, Admins, Managers, Designers — never Accounting or Marketing), never the asker. */
export function checkersFor(o: { teamIds: readonly string[] | null; askerId: string; people: { id: string; role: string; active: boolean }[] }): string[] {
  const person = (id: string) => o.people.find((x) => x.id === id)
  const live = (id: string) => { const p = person(id); return !!p && p.active && !isMarketing(p.role) && !isAccounting(p.role) }
  if (!o.teamIds) return o.people.filter((p) => p.id !== o.askerId && live(p.id)).map((p) => p.id)
  const team = o.teamIds.filter((id) => id !== o.askerId && live(id))
  const designs = (id: string) => !runsStudio(person(id)?.role)
  return [...team.filter(designs), ...team.filter((id) => !designs(id))]
}
/** The default: the project's person in charge — its first member who isn't the asker. */
export const defaultChecker = (o: Parameters<typeof checkersFor>[0]): string | null => checkersFor(o)[0] ?? null
/** A check that waits on its member. */
export const checkWaits = (c: BillCheck | null | undefined): boolean => c?.state === 'asked'
/** Whether this viewer answers the check (the member asked, while it waits). */
export const answersCheck = (viewerId: string, c: BillCheck | null | undefined): boolean => !!c && c.state === 'asked' && c.of === viewerId
/** Whether this viewer may take the check back (or clear a "Not right"): whoever asked, Owners, Admins, Accounting. */
export const clearsCheck = (v: Pick<Viewer, 'id' | 'role'>, c: BillCheck | null | undefined): boolean => !!c && c.state !== 'checked' && (c.askedBy === v.id || runsMoney(v.role))

/** The amount changed in the check: the GST keeps its share of the bill (as read), the subtotal is the rest. */
export function splitChanged(totalMinor: number, was: { totalMinor: number; gstMinor: number }): { subtotalMinor: number; gstMinor: number } {
  const gst = was.totalMinor > 0 && was.gstMinor > 0 ? Math.round((totalMinor * was.gstMinor) / was.totalMinor) : 0
  return { subtotalMinor: totalMinor - gst, gstMinor: gst }
}

/* ── Words (invented copy, UAT round 4 row 561) ──────────────────────────────────────────────────────────────────────────────────── */

/** A bill's check in a few words, for its row and its card: "Waiting on Germaine’s check" · "Checked by Germaine" · "Not right — Germaine". */
export function checkStatusWords(c: BillCheck | null | undefined, name: (id: string | null) => string, meId?: string | null): string | null {
  if (!c) return null
  const me = !!meId && c.of === meId
  const who = me ? 'you' : name(c.of)
  if (c.state === 'asked') return me ? 'Waiting on your check' : `Waiting on ${who}’s check`
  if (c.state === 'checked') return `Checked by ${who}${c.fromMinor !== null ? ' · amount changed' : ''}`
  return `Not right — ${who}${c.remark ? `: “${c.remark}”` : ''}`
}
/** A history line: "Hui Min asked Germaine to check it — “the tiles count looks off”" · "Germaine changed it from S$7,630.00 to S$7,500.00". */
export function checkEntryWords(e: BillCheckEntry, name: (id: string | null) => string, money: (m: number) => string): string {
  const by = name(e.by)
  const note = e.note ? ` — “${e.note}”` : ''
  switch (e.kind) {
    case 'asked': return `${by} asked ${name(e.of ?? null)} to check it${note}`
    case 'changed': return `${by} changed the amount from ${money(e.fromMinor ?? 0)} to ${money(e.toMinor ?? 0)}`
    case 'checked': return `${by} checked it${note}`
    case 'not_right': return `${by} said it isn’t right${note}`
    case 'cleared': return `${by} took the check back`
  }
}
