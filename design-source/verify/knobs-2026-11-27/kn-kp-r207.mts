// (the studio knobs 2026-11-27, lane KP) Repair R207 alone, on the database DATABASE_URL names (a scratch copy — never local.db), for the probe
// verify-kn-kp.cjs: `DATABASE_URL=file:<copy> npx tsx design-source/verify/knobs-2026-11-27/kn-kp-r207.mts`. Prints each note the rule says.
import { createClient } from '@libsql/client'
import { repairStudioKnobs } from '../../../scripts/repair-r207-studio-knobs'

const url = process.env.DATABASE_URL ?? ''
if (!/^file:/.test(url) || /local\.db$/.test(url)) { console.error('DATABASE_URL=file:<scratch copy> — never local.db'); process.exit(2) }
const client = createClient({ url })
await repairStudioKnobs({ client, note: (s) => console.log(`note: ${s}`), url })
client.close()
