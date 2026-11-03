/**
 * (the pending pass 2026-11-03, B-H2 — SH's held question 2: "inline errors written by hand inside dialogs still say 'please try again' while
 * offline … Recommend a later sweep moving them onto `couldnt`") The house words for a failure said while the browser has no connection.
 *
 * Every hand-written failure line in 2.0 ends the house way — "<what failed> — please try again" (`couldnt` in
 * components/leads/tasks/use-run.ts writes the same end). While the browser is offline "please try again" is not the reason, so the line says
 * "— you’re offline" in its place; the client links' page notices ("This page didn’t load. Please try again in a moment.") say "You’re offline."
 * **Online nothing changes, letter for letter** — `offlineWords` is only ever asked while offline, and `connectionWords` online touches only a
 * line that was itself said offline.
 *
 * Pure and server-safe, one rule for every place a failure is said:
 *  · every snackbar — the host applies it as the snackbar shows (components/om/snackbar.tsx `offlineLine`);
 *  · every inline line (a dialog's or a page's) — `ConnectionWords` / `useConnectionWords` (components/om/connection-words.tsx), which read it
 *    on render and read it again when the connection comes back.
 */

/** Why a save failed while the browser was offline — the end of "Couldn’t <what> — you’re offline". *(invented copy, row 416)* */
export const OFFLINE_REASON = 'you’re offline'

/** "<what> — please try again" — the house end, with or without its full stop. */
const DASHED = /^([\s\S]+?) — please try again\.?$/
/** "<what>. Please try again." / "… Please try again in a moment." — the client links' page notices (app/hangout · app/meeting error pages). */
const SENTENCE = /^([\s\S]+?\.) Please try again(?: in a moment)?\.$/
/** A line said while offline — `couldnt`'s, or this file's — read again once the connection is back. */
const SAID_OFFLINE = /^([\s\S]+?) — you’re offline$/
/** Work done on this device alone never fails for want of a connection, so its line keeps its words offline: a copy to the clipboard
    ("Couldn’t copy the link — please try again") and a picture drawn from the page (the 3D Space Planner's "Couldn’t draw the picture —
    please try again", a canvas that gave nothing back). */
const LOCAL = /^Couldn’t (copy|draw)\b/

/** The line as it reads while the browser is offline. Any other message — a rule's refusal, a success, a line with no house end, work done
    on this device alone (`LOCAL`) — is returned as it is. */
export function offlineWords(message: string): string {
  if (LOCAL.test(message)) return message
  const d = DASHED.exec(message)
  if (d) return `${d[1]} — ${OFFLINE_REASON}`
  const s = SENTENCE.exec(message)
  if (s) return `${s[1]} You’re offline.`
  return message
}

/** The line as it reads now, for a line that stays on screen (an inline error): offline, `offlineWords`; online, a line that was said while
    offline ("Couldn’t save — you’re offline", `couldnt` at the moment it failed) reads the house "— please try again" again; every other line
    is returned as it is. */
export function connectionWords(message: string, online: boolean): string {
  if (!online) return offlineWords(message)
  const o = SAID_OFFLINE.exec(message)
  return o ? `${o[1]} — please try again` : message
}
