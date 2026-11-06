'use client'

import { createContext, useContext } from 'react'

/**
 * (Yash's designs 2026-11-05, B1 — his "Already built 1": "Saving…" and the failure state in the header, as the template editor has) What a page
 * says about its writes: one is out (the header's "Saving…"), or an edit kept on the screen didn't reach the server and is being sent again
 * ("Not saved — retrying"). A page that says it (the quote editor) provides a tracker around its sections; every `run` from
 * `components/leads/tasks/use-run.ts` inside reports its write through it, and an autosave that keeps the typed value on a failure (General
 * info, the Items cells, Terms and Notes) says it waits — with the retry to press when the connection is back. Outside a provider nothing is
 * tracked and nothing changes.
 * (Cut 8 2026-11-05 — Yash's condition on rbh2) Only a network failure or a server error is retried. A refusal — the server's `{ error: <the
 * rule> }`: the quote locked, deleted, archived or out of reach since the page opened — is never retried: the autosave keeps what was typed on
 * the screen and says `refused(key, <the rule>)`, and the header reads "Not saved — <the rule>" until that edit lands (typed again and taken) or
 * goes (Undo, the line removed, the page left).
 */
export type WriteTracker = {
  /** A write leaves — call what it returns once, when it lands or fails. */
  begin: () => () => void
  /** `key`'s edit is kept on screen but not saved: `retry` sends it again (also when the browser is back online); null once it lands, or is given up. */
  waiting: (key: string, retry: (() => void) | null) => void
  /** (Cut 8) `key`'s edit is kept on screen but the server refused it — `reason` is its rule; null once that edit lands or is put back. */
  refused: (key: string, reason: string | null) => void
}
export const WriteTrackContext = createContext<WriteTracker | null>(null)
export const useWriteTrack = () => useContext(WriteTrackContext)
/** How long an autosave waits before it sends a failed edit again. */
export const RETRY_MS = 5000
