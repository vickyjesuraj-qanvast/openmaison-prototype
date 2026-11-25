import { createClient } from '@libsql/client'
import { BUSY_WAIT_MS } from '../lib/db/local-file'
import { makePersonaStudios } from '../lib/studios/personas-make'
import { DATABASE_AUTH_TOKEN, DATABASE_URL } from './env'

/**
 * (the studio switch 2026-11-24 — lane PU) The prototype's persona studios beside the demo's database — Urban Home Design (lib/studios/personas.ts)
 * — made from the demo's database as it is now, when missing (`--all`: made again over the one there, back to the demo's records with their
 * settings). What `npm run db:repair` (R204) and every restore do; a probe or a fresh copy of a database runs it alone:
 *   DATABASE_URL=file:<scratch.db> npx tsx scripts/make-personas.ts [--all]
 */
const client = createClient({ url: DATABASE_URL, authToken: DATABASE_AUTH_TOKEN, timeout: BUSY_WAIT_MS })
const r = await makePersonaStudios({ demo: client, demoUrl: DATABASE_URL, mode: process.argv.includes('--all') ? 'all' : 'missing' })
console.log(r.length ? r.map((p) => `${p.key} ${p.did}`).join(' · ') : 'a remote database — no studio beside it')
client.close()
