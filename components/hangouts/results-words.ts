import type { HangoutResults } from '@/lib/hangouts/queries'
import { wordsFor } from '@/lib/menu/model'

/** (pending modules S27) How a Hangout went — its tiles' words and the line under them, kept apart from the page (results-view.tsx) so each
    tile's rule reads beside its words. *(invented copy: the help lines, the line under the tiles)* */
export const resultTiles = (r: HangoutResults) => [
  { key: 'held', label: 'Chats held', value: `${r.held} of ${r.promised}`, help: r.inProgress ? `${r.inProgress} on now · ${r.waiting} waiting` : r.waiting ? `${r.waiting} still waiting` : 'Chats promised by Qanvast' },
  { key: 'converted', label: 'Converted', value: String(r.converted), help: r.rate === null ? 'None held yet' : `${r.rate}% of the chats held` },
  { key: 'follow', label: 'Follow-ups', value: String(r.followUp), help: `Each with its ${wordsFor('todo').one} on the lead` },
  { key: 'dropped', label: 'Dropped', value: String(r.dropped), help: 'Not a fit this time' },
]
/* (the bug-hunt 2026-11-21 — FX2's question 5) "source Hangout" went: a booked number already on a lead keeps that lead and its own source (`bookChat`) */
export const leadsLine = (r: Pick<HangoutResults, 'leads'>) => `${r.leads} ${r.leads === 1 ? 'person' : 'people'} booked a chat — each one a lead. `
export const LEADS_LINK = 'See them in Leads'
