// The pending pass 2026-11-03 · PH · B-H2 — the evidence that online every failure line reads exactly as before.
//  1 · Every user-facing string in components/ · app/ · lib/ that says "try again" (string literals, templates with their ${…}, JSX text) is
//      extracted with the TypeScript parser from this tree and — given a second root — from the base tree; the two lists are compared file by
//      file. Comments are not strings, so they never count.
//  2 · Online, the one rule (lib/offline-words.ts) gives every one of them back letter for letter: the snackbar host never rewrites online
//      (`offlineLine` returns at `!isOffline()`), and an inline line reads `connectionWords(line, true)` — checked for every string found.
//  3 · Offline, the house end "— please try again" reads "— you’re offline"; a copy's or a canvas draw's line keeps its words; a line with
//      no house end is as it was; and a line said offline reads the house words again once back online.
// Usage: npx tsx design-source/verify/uat-655/up-ph-pure.mts [<base tree root>] [<report.tsv>]
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { connectionWords, offlineWords, OFFLINE_REASON } from '../../../lib/offline-words'

const ROOT = path.resolve(new URL('../../..', import.meta.url).pathname)
const [baseRoot, report] = process.argv.slice(2)
let pass = 0, fail = 0
const ok = (cond: boolean, name: string, more = '') => { if (cond) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more) } }

/** Every "try again" string a file holds, in order: [line, text] — a template's ${…} kept as written. */
function stringsOf(file: string): string[] {
  const src = fs.readFileSync(file, 'utf8')
  if (!/try again/i.test(src)) return []
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const out: string[] = []
  const visit = (n: ts.Node) => {
    let text: string | null = null
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) text = n.text
    else if (ts.isTemplateExpression(n)) text = n.getText(sf).slice(1, -1)
    else if (ts.isJsxText(n)) text = n.text.replace(/\s+/g, ' ').trim()
    if (text !== null && /try again/i.test(text)) out.push(text)
    if (!ts.isTemplateExpression(n)) ts.forEachChild(n, visit)
  }
  visit(sf)
  return out
}
function walk(root: string): Map<string, string[]> {
  const found = new Map<string, string[]>()
  const go = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') go(p) }
      else if (/\.(ts|tsx|mts)$/.test(e.name)) { const s = stringsOf(p); if (s.length) found.set(path.relative(root, p), s) }
    }
  }
  for (const d of ['components', 'app', 'lib']) if (fs.existsSync(path.join(root, d))) go(path.join(root, d))
  return found
}

console.log('1 · the strings, before and after')
const now = walk(ROOT)
const all = [...now.values()].flat()
const total = all.length
console.log(`  · ${total} "try again" strings in ${now.size} files (components/ · app/ · lib/)`)
const rows: string[] = ['file\tstring\tonline (snackbar · inline)\toffline']
for (const [f, list] of now) for (const s of list) rows.push(`${f}\t${s}\t${connectionWords(s, true) === s ? 'same' : connectionWords(s, true)}\t${offlineWords(s)}`)
if (baseRoot) {
  const before = walk(path.resolve(baseRoot))
  /* the one rule's own words — new files of this pass, not messages */
  const OWN = new Set(['lib/offline-words.ts'])
  const added: string[] = [], gone: string[] = []
  for (const f of new Set([...before.keys(), ...now.keys()])) {
    if (OWN.has(f)) continue
    const a = [...(before.get(f) ?? [])].sort(), b = [...(now.get(f) ?? [])].sort()
    const left = [...b]
    for (const s of a) { const i = left.indexOf(s); if (i >= 0) left.splice(i, 1); else gone.push(`${f}: ${s}`) }
    for (const s of left) added.push(`${f}: ${s}`)
  }
  /* couldnt's offline branch hands its own house line to the rule — the same words the next line returns online */
  const expected = (l: string) => l === 'components/leads/tasks/use-run.ts: Couldn’t ${what} — please try again'
  ok(gone.length === 0, `no string was changed or removed (${[...before.values()].flat().length} before)`, gone.join(' | '))
  ok(added.every(expected), `nothing new but couldnt’s own line handed to the rule (${added.length})`, added.filter((l) => !expected(l)).join(' | '))
}

console.log('2 · online, every one reads exactly as before')
const changed = all.filter((s) => connectionWords(s, true) !== s)
ok(changed.length === 0, `connectionWords(line, online) gives back all ${total} letter for letter`, changed.join(' | '))

console.log('3 · offline, the house words')
const cases: [string, string][] = [
  ['Couldn’t save the markup — please try again', `Couldn’t save the markup — ${OFFLINE_REASON}`],
  ['Couldn’t render this one — please try again.', `Couldn’t render this one — ${OFFLINE_REASON}`],
  ['The floor plan didn’t read — please try again', `The floor plan didn’t read — ${OFFLINE_REASON}`],
  ['photo.jpg didn’t send — please try again', `photo.jpg didn’t send — ${OFFLINE_REASON}`],
  ['This page didn’t load. Please try again in a moment.', 'This page didn’t load. You’re offline.'],
  ['Couldn’t copy the link — please try again', 'Couldn’t copy the link — please try again'],
  ['Couldn’t draw the picture — please try again', 'Couldn’t draw the picture — please try again'],
  ['Couldn’t delete it — only its maker, an Owner or an Admin can', 'Couldn’t delete it — only its maker, an Owner or an Admin can'],
  ['Moved to Contacted', 'Moved to Contacted'],
  ['Couldn’t send your message — please try again, or email hello@openmaison.ai directly', 'Couldn’t send your message — please try again, or email hello@openmaison.ai directly'],
]
for (const [line, want] of cases) ok(offlineWords(line) === want && connectionWords(line, false) === want, `offline: “${line}” → “${want}”`, offlineWords(line))
ok(connectionWords(`Couldn’t save — ${OFFLINE_REASON}`, true) === 'Couldn’t save — please try again', 'back online: a line said offline reads “— please try again” again')
ok(connectionWords('Couldn’t save — please try again', true) === 'Couldn’t save — please try again', 'online: the house line as it is')
const offline = all.filter((s) => offlineWords(s) !== s)
console.log(`  · offline, ${offline.length} of ${total} read “— you’re offline” (the rest: copies, drawings, a rule's words, a “try again” that is an instruction)`)
if (report) { fs.writeFileSync(report, rows.join('\n') + '\n'); console.log(`  · the table: ${report}`) }

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
