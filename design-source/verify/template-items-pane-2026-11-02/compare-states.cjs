// The canvas each state prints: the old controls' (dev, unchanged code) against the new controls' (production build) — text and counts.
// Usage: node compare-states.cjs <the OUT folder both runs of states-v1-items-pane.cjs wrote old-states.json / new-states.json into>
const fs = require('fs')
const D = process.argv[2] || process.env.OUT
const o = JSON.parse(fs.readFileSync(`${D}/old-states.json`, 'utf8')), n = JSON.parse(fs.readFileSync(`${D}/new-states.json`, 'utf8'))
let bad = 0
for (const k of Object.keys(o)) {
  const a = o[k], b = n[k]
  const same = a.text === b.text && ['pages', 'sums', 'bandAmounts', 'optHead', 'optBand', 'limewash'].every((x) => a[x] === b[x])
  if (!same) bad++
  console.log(`${same ? 'SAME' : 'DIFF'}  ${k.padEnd(12)} text ${a.text.length} / ${b.text.length} chars`)
  if (!same) { const al = a.text.split('\n'), bl = b.text.split('\n'); for (let i = 0; i < Math.max(al.length, bl.length); i++) if (al[i] !== bl[i]) { console.log(`   line ${i}: old ${JSON.stringify(al[i])} · new ${JSON.stringify(bl[i])}`); break } }
}
console.log(bad ? `${bad} state(s) differ` : 'every state prints the same canvas')
process.exit(bad ? 1 : 0)
