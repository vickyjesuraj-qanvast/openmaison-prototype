import { restoreBaseline } from '../lib/db/baseline'
/** Put local.db back to fixtures/baseline.json (what Maison AI › "Reset prototype to base" does), from the terminal. (the studio switch
    2026-11-24) …with the prototype's persona studios beside it (Urban Home Design, lib/studios/personas.ts). */
const r = await restoreBaseline()
console.log(`restored ${r.tables} tables, ${r.rows} rows${r.personas.length ? ` · ${r.personas.map((p) => `${p.key} ${p.did}`).join(' · ')}` : ''}`)
