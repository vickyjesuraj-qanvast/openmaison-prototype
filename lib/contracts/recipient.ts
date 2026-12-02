/**
 * (the pending calls build 2026-11-03, card c33 — 1.0's 3ba78f542, the 1.0 sweep G-9) **The client's number changed after the contract was
 * made.** A contract keeps its own recipient number from when it was made (Edit recipient, the send); the one-time code on its signing page goes
 * to that number. When the lead's number is now another one, the moment of sending says so — "Olivia’s number on the lead is now 8812 3456. This
 * contract still sends the code to 9123 4567." — with one press, "Use 8812 3456". Nothing changes unless pressed: the contract's own recipient,
 * the link and the message stay. Pure and client-safe; the server's own read is `takeLeadNumber` (app/contracts/actions.ts).
 */
import { isSgPhone, phoneDigits, phoneTyped, possessive } from '@/lib/format'
import { firstName } from './model'

/** The two numbers, when they differ: `now` the lead's, `was` the contract's (8 digits each), and the client's first name for the line. */
export type NumberChange = { first: string; now: string; was: string }

/** The change, or null — both must be Singapore numbers and differ; a contract with no number of its own (it reads the lead's) has none. */
export function numberChangeOf(o: { recipientPhone: string | null | undefined; leadPhone: string | null | undefined; name: string }): NumberChange | null {
  const was = phoneDigits(o.recipientPhone ?? '').slice(-8)
  const now = phoneDigits(o.leadPhone ?? '').slice(-8)
  if (!isSgPhone(was) || !isSgPhone(now) || was === now) return null
  return { first: firstName(o.name), now, was }
}
/** What sends the code, as the second sentence opens: a contract's own dialogs, and Send together's set (Cut 3 follow-ups 2026-11-03, question
    px1 — invented copy: "These documents still send the code to …"). */
export type NumberChangeWho = 'contract' | 'documents'
const STILL_SENDS: Record<NumberChangeWho, string> = { contract: 'This contract still sends', documents: 'These documents still send' }
/** The line's two sentences, the new number apart so a screen can set it in bold. *(invented copy — card c33)* */
export const numberChangeParts = (c: NumberChange, who: NumberChangeWho = 'contract') => {
  const still = `. ${STILL_SENDS[who]} the code to `, was = phoneTyped(c.was)
  /* `still` + `was` + "." = `rest` — a screen keeps each number whole on its line (Cut 3 follow-ups, px1: it broke at its space on a phone) */
  return { lead: `${possessive(c.first)} number on the lead is now `, now: phoneTyped(c.now), still, was, rest: `${still}${was}.` }
}
export const numberChangeLine = (c: NumberChange, who?: NumberChangeWho) => { const p = numberChangeParts(c, who); return `${p.lead}${p.now}${p.rest}` }
/** The press. *(invented copy — card c33)* */
export const numberUseLabel = (c: NumberChange) => `Use ${phoneTyped(c.now)}`
