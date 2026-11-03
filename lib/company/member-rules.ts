/**
 * (REG-646, settings parity Q-06) The rules for a studio's people — 1.0's Maison bot enforced them, its API did not (A-32, A-33):
 * Owners and Admins add, deactivate and reactivate members and set roles; only an Owner makes, unmakes or deactivates an Owner;
 * nobody changes their own role or deactivates themself; the studio keeps at least one active Owner. A member is deactivated, never
 * deleted — their records stay theirs and they leave every picker. Pure, client-safe: the actions and Company › Members read the same
 * words.
 */
import type { Role } from '@/lib/leads/enums'

type Actor = { id: string; role: string }
type Target = { id: string; role: string; isActive: boolean }
const runs = (role: string) => role === 'Owner' || role === 'Admin'

/** Why `actor` may not give `target` the role `to`, else null. */
export function roleChangeBlock(actor: Actor, target: Target, to: Role, activeOwners: number): string | null {
  if (!runs(actor.role)) return 'Only Owners and Admins set roles'
  if (actor.id === target.id) return 'Nobody changes their own role'
  if (!target.isActive) return 'Reactivate the member first'
  if ((to === 'Owner' || target.role === 'Owner') && actor.role !== 'Owner') return 'Only an Owner makes or unmakes an Owner'
  if (target.role === 'Owner' && to !== 'Owner' && activeOwners <= 1) return 'The studio keeps at least one Owner'
  return null
}

/** Why `actor` may not deactivate `target`, else null. */
export function deactivateBlock(actor: Actor, target: Target, activeOwners: number): string | null {
  if (!runs(actor.role)) return 'Only Owners and Admins deactivate members'
  if (actor.id === target.id) return 'You can’t deactivate yourself'
  if (!target.isActive) return 'Already deactivated'
  if (target.role === 'Owner' && actor.role !== 'Owner') return 'Only an Owner deactivates an Owner'
  if (target.role === 'Owner' && activeOwners <= 1) return 'The studio keeps at least one Owner'
  return null
}

/** Why `actor` may not reactivate `target`, else null. */
export function reactivateBlock(actor: Actor, target: Target): string | null {
  if (!runs(actor.role)) return 'Only Owners and Admins reactivate members'
  if (target.isActive) return 'Already active'
  if (target.role === 'Owner' && actor.role !== 'Owner') return 'Only an Owner reactivates an Owner'
  return null
}

/** Why `actor` may not add a member with `role`, else null. */
export function addBlock(actor: Actor, role: Role): string | null {
  if (!runs(actor.role)) return 'Only Owners and Admins add members'
  if (role === 'Owner' && actor.role !== 'Owner') return 'Only an Owner makes an Owner'
  return null
}

/**
 * (REG-4875, his pick on card p1-a5 — the pending calls build 2026-11-03; reverses REG-1780's "seats are said, never refused") **Add member is
 * refused once every seat on the plan is used**, as PLG enforces its seats (1.0's seat enforcement: additions blocked while used ≥ limit,
 * nobody removed). A seat is a member who uses the AI tools — Accounting and Marketing take none, so adding one is never refused for seats; a
 * cancelled invitation deactivates its member and frees the seat. The dialog and the server say the same words. *(invented copy: "All 7 seats
 * on your plan are used — add a seat for {first} first." · "Add a seat first" · the one-seat plan's "Your plan’s one seat is used — …")*
 */
/** The plan's seats: Pro — Freelance's one, Pro — Studio's and Max's bought seats; none counted on Free (2.0's rule since S19). */
export function seatLimitOf(plan: { id: string; maxMembers: number | null }, seats: number): number | null {
  return plan.maxMembers ?? (plan.id === 'pro_studio' || plan.id === 'max' ? seats : null)
}
/** The refusal's line, the dialog's and the server's alike. */
export const seatsFullLine = (limit: number, first: string): string =>
  `${limit === 1 ? 'Your plan’s one seat is used' : `All ${limit} seats on your plan are used`} — add a seat for ${first} first.`
/** What the resting Add member says on a hover or a tap. */
export const SEAT_FIRST = 'Add a seat first'
/** Why a member in `role` can't be added while `takers` members hold the plan's `limit` seats, else null. `takesSeat` is the role's rule
    (lib/settings/roles.ts `opensWorkspace`), passed in so this file stays free of the roles module. */
export function seatBlock(limit: number | null, takers: number, takesSeat: boolean, first: string): string | null {
  if (limit == null || !takesSeat || takers < limit) return null
  return seatsFullLine(limit, first)
}
/**
 * (REG-4965, his answer on sx6 — the Cut 3 follow-ups 2026-11-03, "As recommended") Two more ways a member comes to take a seat, refused past
 * the plan's seats in Add member's words: **Reactivate** (a deactivated member whose role takes one — and Invite again, which REG-4875 already
 * refused) and **a role change** from one that takes none (Accounting, Marketing) into one that does. A move between two roles that both take
 * a seat, or into Accounting / Marketing, changes no seat and is never refused for it. `fromTakes` / `toTakes` are the roles' rule
 * (lib/settings/roles.ts `opensWorkspace`), passed in as `seatBlock`'s is.
 */
export const takesNewSeat = (fromTakes: boolean, toTakes: boolean): boolean => !fromTakes && toTakes
/** (REG-4965) An Undo is not a Reactivate: the snackbar's Undo after Deactivate (or Cancel invitation) puts back what was let go a moment ago,
    so it is never refused for seats — a studio already past its seats (REG-4875 removes nobody) gets back the member it just let go, as it
    had them. It counts as an Undo within this window from the deactivation (the snackbar's life, a pointer holding its clock included); a
    Reactivate pressed on the Deactivated list, or an Undo past the window, asks the seats. 1.0 never refused either. */
export const UNDO_SEAT_WINDOW_MS = 10 * 60 * 1000
export const undoesDeactivation = (restore: unknown, deactivatedAt: Date | number | null | undefined, now: number): boolean => {
  const at = deactivatedAt instanceof Date ? deactivatedAt.getTime() : typeof deactivatedAt === 'number' ? deactivatedAt : null
  return !!restore && typeof restore === 'object' && at !== null && now - at >= 0 && now - at < UNDO_SEAT_WINDOW_MS
}
/**
 * (REG-4965) What a seat refusal says after its line, wherever the viewer reads it — Add member's dialog, Hangouts' Invite someone new, a
 * resting Reactivate, a refused role change: who changes the seats (an Admin reads the Owner's name), the price of one more on Pro — Studio
 * (where the Owner changes them here, with Change seats), else that Plans changes them. Add member's own words since REG-4875, now one rule.
 */
export const seatTail = (s: { who: string | null; here: boolean }): string =>
  s.who ? `${s.who} changes the plan’s seats.` : s.here ? 'A seat more is S$35 a month.' : 'Seats are changed in Plans.'
/** (REG-4965) A member's first name, as the seat line names them ("add a seat for Nadia first"). */
export const firstNameOf = (name: string, fallback = 'them'): string => name.trim().split(/\s+/)[0] || fallback

/** (pending modules S01 — his "build all of them" 2026-10-11; 1.0's Settings › Your Profile) Why `actor` may not change `target`'s name, email,
    phone and photo, else null: everyone changes their own (Your profile); Owners and Admins change anyone's on Company › Members — but an Owner's
    only an Owner (the Owner rules above; a phone is how a member will sign in). */
export function detailsBlock(actor: Actor, target: { id: string; role: string }): string | null {
  if (actor.id === target.id) return null
  if (!runs(actor.role)) return 'Only Owners and Admins change another member’s details'
  if (target.role === 'Owner' && actor.role !== 'Owner') return 'Only an Owner changes an Owner’s details'
  return null
}

/** (simplify round 2 · F1 §6.9.3) Why `actor` may not set `targetId`'s PayNow, else null: everyone sets their own (Your profile, their row on
    Members), Owners and Admins anyone's. (pending modules S14) One rule for the action and Who may do what's row. */
export function payNowBlock(actor: Actor, targetId: string): string | null {
  return actor.id === targetId || runs(actor.role) ? null : 'Only Owners and Admins change another member’s PayNow'
}

/** (pending modules S01) Why these details can't be a member's — 1.0's checks: another member already has the name, the email or the phone
    (2.0 checked only the email, only at Add member). `team` is everyone else, deactivated members too: a number or an address stays theirs. */
export function detailsClash(d: { name: string; email: string; phone: string }, team: { name: string; email: string | null; phone: string | null }[]): string | null {
  if (d.name && team.some((m) => m.name.toLowerCase() === d.name.toLowerCase())) return `${d.name} is already a member`
  if (d.email && team.some((m) => (m.email ?? '').toLowerCase() === d.email.toLowerCase())) return 'Another member has that email'
  if (d.phone && team.some((m) => (m.phone ?? '') === d.phone)) return 'Another member has that phone number'
  return null
}

/** The avatar tints a new member takes, in order, skipping those in use (the seeded team's palette, REG-329). */
export const MEMBER_TINTS = ['#5B7FD7', '#3E9B63', '#E8A33D', '#B07B2E', '#2F3B8F', '#C2549A', '#2B8A8A', '#8A5CD1', '#D0663A', '#4C6B2E'] as const
export const nextTint = (used: string[]) => MEMBER_TINTS.find((t) => !used.includes(t)) ?? MEMBER_TINTS[used.length % MEMBER_TINTS.length]!   // `used`: the looks under any photos (lookUnder)
