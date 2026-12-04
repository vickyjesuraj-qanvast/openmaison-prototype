/*
 * ── R211 · Urban Home Design's own facts (round 19, ST-07 — REG-8369) ──
 * Urban Home Design's Profile still carried Demo Studio's email, website, socials, review link, UEN and address (the persona is made from the demo's
 * rows), so a prospect shown the second studio saw one studio twice. Give it its own — invented, believable, no real firm: email · website · the
 * socials (website, Instagram, Facebook, WhatsApp) · the review link · UEN (and the PayNow that is the UEN) · address · and the same-copied phone, fax, HDB licence, GST number, tagline and bank account number. Only a value that still equals
 * Demo Studio's is replaced, so a fact the studio typed itself is kept; a second run finds nothing to do. The rest of the brand setting is untouched.
 * Runs on the persona's own file, beside the demo's (as R205 does) — to try it alone: `DATABASE_URL=file:<scratch>/base.db npm run db:repair`.
 * Tables that move: `settings` (keys `brand` and `studio`, the studio's phone) in the Urban Home Design file only.
 */
import { existsSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { BUSY_WAIT_MS, guardLocalFile } from '../lib/db/local-file'
import { URBAN_HOME_KEY } from '../lib/studios/personas'
import { demoFileOf, personaFile } from '../lib/studios/personas-make'
import { applyUrbanHomeFacts } from '../lib/studios/urban-home-facts'

type Ctx = { note: (s: string) => void; url: string }

/* (the landing) the facts and the swap live in lib/studios/urban-home-facts.ts — the persona's maker calls the same function on every reset */
export { URBAN_HOME_FACTS } from '../lib/studios/urban-home-facts'

export async function urbanHomeOwnFacts({ note, url }: Ctx): Promise<void> {
  const demoFile = demoFileOf(url)
  if (!demoFile) { note('a remote database — no studio beside it'); return }
  const file = personaFile(demoFile, URBAN_HOME_KEY)
  if (!existsSync(file)) { note('no Urban Home Design beside the demo — R204 makes it'); return }
  const c = guardLocalFile(createClient({ url: `file:${file}`, timeout: BUSY_WAIT_MS }), `file:${file}`)
  try {
    const did = await applyUrbanHomeFacts(c)
    note(did === 'changed' ? 'Urban Home Design has its own email, website, socials, review link, UEN and address'
      : did === 'kept' ? 'Urban Home Design already has its own facts — kept as they are'
      : 'Urban Home Design has no brand setting — kept as it is')
  } finally {
    c.close()
  }
}
