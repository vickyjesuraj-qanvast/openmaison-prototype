// The regression's probe picker (2026-11-26) — which probes does a change need, so a landing runs those plus the smoke set instead of all of them.
//   node design-source/verify/regression/select.cjs smoke                       the smoke set (a fast probe for each part of the app)
//   node design-source/verify/regression/select.cjs affected <file…>            the probes that reach the changed files
//   node design-source/verify/regression/select.cjs affected --from <list.txt>  (a lane's files.txt, a landing's union.txt; several --from allowed)
//   node design-source/verify/regression/select.cjs affected --git [<ref>]      what differs from <ref> (default HEAD), untracked files included
//   node design-source/verify/regression/select.cjs landing --from …|--git      smoke ∪ affected — what a landing runs
//   node design-source/verify/regression/select.cjs commit [<file…>|--from …|--git [ref]]   the commit set (2026-11-30): the smoke set and the
//        probes closest to the change, capped at about 20 minutes on four workers — what runs before every commit, no yes needed. It exits 3
//        (SHARED) when a shared piece changed: then the full regression is due, on Vicky's yes. commit-set.sh runs it.
//   … --why                                                                    each probe's reason, on stderr
// The ids go to stdout, space-separated: feed them to run.cjs or a landing's `reg.sh probes`. A change to something every page or every
// probe stands on (see GLOBAL) — or one that reaches more than 60% of the probes — prints every id and says FULL on stderr.
//
// A probe REACHES a changed file when (a) a page it opens imports the file, directly or through other files (the import graph of app/,
// components/ and lib/ — a layout counts for every page below it), or (b) one of its own helper files (a *-pure.mts it runs) imports it,
// or (c) the file is the probe itself or its entry in probes.cjs. It reads the code only; nothing is run. When unsure it includes a probe.
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process')
const HERE = __dirname, REPO = path.resolve(HERE, '../../..'), V = `${REPO}/design-source/verify`
const CFG = require(`${HERE}/probes.cjs`)
const IDS = Object.keys(CFG)

// One probe for each part of the app (chosen 2026-11-26 from rounds 12–13's timings: 36 min of probe time, about 10 min on four workers).
// Keep it short: it runs after every small fix, on top of the probes the change reaches.
const SMOKE = [
  'overlays',          // the house dialogs, drawers and sheets
  'ghosts-same',       // every page's ghost draws the page (1440)
  'search',            // ⌘K across the studio
  'kb-r1',             // the keys layer
  'menu-default',      // the rail / menu for both studios
  'rl-l3',             // Leads listing (cards, columns, stages)
  'pm2-s05',           // a lead's page
  'tc-p1',             // to-dos and their templates
  'qe-r1',             // the quote editor
  'rq-k3',             // the quote's preview and paper
  'ct-r1',             // contracts and signing
  'pj-r1',             // projects: listing, page, schedule
  'pj-gap-b',          // money in: invoices and payments
  'pm2-s22',           // the Dashboard
  'st-r1',             // Settings
  'sw-r4',             // Company pages
  'pb-r2',             // the Price book
  'pm2-s30',           // sign-in and the studio switch
  'pm-d',              // the client portal
  'rwd-w1',            // the shell at every width
]

const GLOBAL = [
  /^package(-lock)?\.json$/, /^next\.config\./, /^tsconfig\.json$/, /^(proxy|middleware|instrumentation)\.ts$/, /^postcss\.config\./,
  /^app\/layout\.tsx$/, /^app\/globals\.css$/, /^drizzle\//, /^fixtures\/baseline\.json$/, /^vendor\//, /^public\/fonts\//,
  /^scripts\/(repair-demo-data|repair-r\d+[\w-]*|restore-baseline|migrate|ensure-db|make-personas|env)\.ts$/,
  /^lib\/db\/(baseline|schema|index|local-file|demo-day|time-columns|session)\.ts$/,
  /^design-source\/verify\/regression\/(empty\.sql|run\.cjs|run-probe\.cjs)$/,
]

// ── the import graph ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const EXT = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.css']
const exists = new Map()
const isFile = (p) => { if (!exists.has(p)) { let ok = false; try { ok = fs.statSync(p).isFile() } catch {} exists.set(p, ok) } return exists.get(p) }
function resolve(spec, from) {
  let base
  if (spec.startsWith('@/')) base = path.join(REPO, spec.slice(2))
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
  else if (spec === '@openmaison/react' || spec.startsWith('@openmaison/react/')) return `${REPO}/vendor/openmaison-react`   // the vendored DS (GLOBAL)
  else return null
  for (const c of [base, ...EXT.map((e) => base + e), ...EXT.map((e) => `${base}/index${e}`)]) if (isFile(c)) return c
  return null
}
const JS_IMPORT = /(?:import|export)\s[^'"`;]*?\sfrom\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g
const CSS_IMPORT = /composes:[^;]*?\sfrom\s+['"]([^'"]+)['"]|@import\s+(?:url\()?['"]([^'"]+)['"]/g
function importsOf(file) {
  let src; try { src = fs.readFileSync(file, 'utf8') } catch { return [] }
  const re = file.endsWith('.css') ? CSS_IMPORT : JS_IMPORT
  const out = []
  for (const m of src.matchAll(re)) { const spec = m.slice(1).find(Boolean); const r = spec && resolve(spec, file); if (r) out.push(r) }
  return out
}
function walk(dir, out = []) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of ents) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out); else if (EXT.some((x) => e.name.endsWith(x))) out.push(p)
  }
  return out
}
const SOURCES = [...['app', 'components', 'lib'].flatMap((d) => walk(`${REPO}/${d}`)), ...['proxy.ts', 'instrumentation.ts'].map((f) => `${REPO}/${f}`).filter(isFile)]
const reverse = new Map()   // file → the files that import it
const addEdge = (from, to) => { if (!reverse.has(to)) reverse.set(to, new Set()); reverse.get(to).add(from) }
for (const f of SOURCES) for (const t of importsOf(f)) addEdge(f, t)

// ── pages and their addresses ────────────────────────────────────────────────────────────────────────────────────────────────
const ENTRY = /^(page|layout|loading|error|not-found|template|default|route|global-error)\.(tsx|ts|jsx|js)$/
const PAGE = /^(page|route)\.(tsx|ts|jsx|js)$/
const patternOf = (dir) => '/' + path.relative(`${REPO}/app`, dir).split(path.sep)
  .filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith('@')).map((s) => (/^\[.*\]$/.test(s) ? ':p' : s)).join('/')
const pages = SOURCES.filter((f) => f.startsWith(`${REPO}/app/`) && PAGE.test(path.basename(f)))
const patternsFor = (entry) => PAGE.test(path.basename(entry))
  ? [patternOf(path.dirname(entry))]
  : pages.filter((p) => p.startsWith(path.dirname(entry) + path.sep)).map((p) => patternOf(path.dirname(p)))   // a layout, ghost or error covers every page below it
const TOP = new Set(pages.map((p) => patternOf(path.dirname(p)).split('/')[1]).filter((s) => s && s !== ':p'))

// ── what each probe opens and runs ───────────────────────────────────────────────────────────────────────────────────────────
const urlRe = new RegExp(`(?<![A-Za-z_.\\-])\\/(${[...TOP].map((s) => s.replace(/[-.]/g, '\\$&')).join('|')})(?=[/'"\`?#\\s)+$]|$)[^'"\`\\s)]*`, 'g')
const probeInfo = {}
for (const id of IDS) {
  const file = `${V}/${CFG[id].file}`
  let src = ''; try { src = fs.readFileSync(file, 'utf8') } catch {}
  const urls = new Set()
  for (const m of src.matchAll(urlRe)) urls.add(m[0].split(/[?#]/)[0].replace(/\$\{[^}]*\}/g, ':x'))
  const parts = new Set([file])
  for (const m of src.matchAll(/['"`/]([\w.-]+\.(?:mts|ts|mjs|cjs|sql))['"`]/g)) { const p = path.join(path.dirname(file), m[1]); if (isFile(p)) parts.add(p) }
  if (CFG[id].prep) parts.add(path.join(HERE, CFG[id].prep))
  for (const p of parts) for (const t of importsOf(p)) addEdge(p, t)
  probeInfo[id] = { urls: [...urls], parts: [...parts] }
}
const segs = (u) => u.split('/').slice(1)
function urlHits(u, pattern) {
  const U = segs(u), P = segs(pattern)
  if (U[U.length - 1] === '') { const pre = U.slice(0, -1); return pre.length <= P.length && pre.every((s, i) => s === ':x' || P[i] === ':p' || s === P[i]) }
  return U.length === P.length && U.every((s, i) => s === ':x' || P[i] === ':p' || s === P[i])
}

// ── what changed ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
function changedFiles(args) {
  const files = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--from') { for (const l of fs.readFileSync(args[++i], 'utf8').split('\n')) if (l.trim()) files.push(l.trim()) }
    else if (args[i] === '--git') {
      const ref = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : 'HEAD'
      const out = execSync(`git diff --name-only ${ref} -- . && git ls-files --others --exclude-standard`, { cwd: REPO, encoding: 'utf8' })
      files.push(...out.split('\n').filter(Boolean))
    } else if (!args[i].startsWith('--')) files.push(args[i])
  }
  return [...new Set(files.map((f) => path.relative(REPO, path.resolve(REPO, f))))]
}
/* (2026-11-30, bug fix) the old registry is loaded from this folder as it was written: rewriting `__dirname` as text broke the line that quotes
   it (ROOTED), so every call fell to the catch and every probe counted as changed. Read once per ref. */
const registryAt = new Map()
function probesCjsChanges(ref = 'HEAD') {
  if (registryAt.has(ref)) return registryAt.get(ref)
  const old = path.join(HERE, `.probes-at-${process.pid}.cjs`)
  try {
    fs.writeFileSync(old, execSync(`git show ${ref}:design-source/verify/regression/probes.cjs`, { cwd: REPO, encoding: 'utf8' }))
    const before = require(old)
    const key = (c) => JSON.stringify({ file: c.file, args: c.args, env: c.env, db: c.db, prep: c.prep, timeout: c.timeout })
    const out = IDS.filter((id) => !before[id] || key(before[id]) !== key(CFG[id]))
    registryAt.set(ref, out); return out
  } catch { registryAt.set(ref, IDS); return IDS }   // can't tell what changed in the registry: run it all
  finally { fs.rmSync(old, { force: true }) }
}

function affected(files, why) {
  const out = new Map()   // id → reason
  const add = (id, reason) => { if (!out.has(id)) out.set(id, reason) }
  const global = files.filter((f) => GLOBAL.some((re) => re.test(f)))
  if (global.length) { for (const id of IDS) add(id, `everything stands on ${global[0]}`); return { ids: [...out.keys()], full: `${global.join(', ')}`, why: out } }
  for (const f of files) {
    if (f === 'design-source/verify/regression/probes.cjs') { for (const id of probesCjsChanges()) add(id, 'its entry in probes.cjs changed'); continue }
    if (f.startsWith('design-source/verify/')) { for (const id of IDS) if (probeInfo[id].parts.includes(`${REPO}/${f}`)) add(id, 'the probe itself changed'); continue }
  }
  // everything that depends on a changed file
  const seen = new Set(), queue = files.map((f) => `${REPO}/${f}`)
  for (const q of queue) seen.add(q)
  while (queue.length) { const f = queue.shift(); for (const p of reverse.get(f) || []) if (!seen.has(p)) { seen.add(p); queue.push(p) } }
  const reached = new Map()   // route pattern → the changed file that reaches it (first found)
  for (const f of seen) if (f.startsWith(`${REPO}/app/`) && ENTRY.test(path.basename(f))) for (const p of patternsFor(f)) if (!reached.has(p)) reached.set(p, f)
  for (const id of IDS) {
    const info = probeInfo[id]
    const part = info.parts.find((p) => seen.has(p) && !files.includes(path.relative(REPO, p)))
    if (part) { add(id, `its helper ${path.relative(REPO, part)} imports a changed file`); continue }
    for (const u of info.urls) { const hit = [...reached.keys()].find((p) => urlHits(u, p)); if (hit) { add(id, `opens ${u} (page ${hit})`); break } }
  }
  const ids = [...out.keys()]
  return { ids, full: ids.length > 0.6 * IDS.length ? `${ids.length} of ${IDS.length} probes reach the change` : null, why: out, reachedPages: reached.size }
}

// ── the commit set (Vicky 2026-11-30: "ok go ahead and do it" on the lighter rule — a change's own probe always, a small set closest to the
//    change before each commit, the full regression only before a handoff or after a shared piece changed, still on his yes) ──────────
// The import graph alone reaches nearly everything from a widely read file (lib/notifications/model.ts reaches all 302 through the bell), so
// the commit set ranks the probes that reach the change by how near they are — a changed probe or helper 0, else the fewest import steps from a
// changed file to a page the probe opens — and keeps the nearest after the smoke set, up to COMMIT_CAP. A tie goes to the newer probe (later
// in probes.cjs: it reads the screens as they are now). A changed probe always runs, past the cap if it must.
const COMMIT_CAP = 40   // the smoke set (20, about 10 min on four workers) + the 20 nearest: about 20 minutes
const MIN_PER_PROBE = 1.8   // rounds 12–13's timings: 36 min of probe time for the 20 of the smoke set
/* what every page or many pages stand on: the GLOBAL files, the house pieces, the shell, the data layer */
const SHARED = [...GLOBAL, /^components\/(om|shell|ds)\//, /^app\/\(shell\)\/layout\.tsx$/, /^lib\/db\//, /^lib\/auth\//]
/* the words a change is known by: its files' names, less the generic ones — a probe that says them tests it (a tie within one step) */
const GENERIC = new Set(['settings', 'model', 'actions', 'index', 'page', 'copy', 'view', 'layout', 'loading', 'queries', 'types', 'module', 'utils', 'helpers', 'client', 'server', 'verify', 'regression', 'probes'])
const wordsOf = (files) => [...new Set(files.flatMap((f) => path.basename(f).replace(/\.[^.]+$/, '').split(/[-_.]/)).filter((w) => w.length >= 5 && !GENERIC.has(w)).map((w) => w.toLowerCase()))]
function nearest(files, ref = 'HEAD') {
  const depth = new Map(), queue = []
  for (const f of files) { const p = `${REPO}/${f}`; depth.set(p, 0); queue.push(p) }
  for (let i = 0; i < queue.length; i++) { const f = queue[i], d = depth.get(f); for (const p of reverse.get(f) || []) if (!depth.has(p)) { depth.set(p, d + 1); queue.push(p) } }
  const pageDepth = new Map()
  for (const [f, d] of depth) if (f.startsWith(`${REPO}/app/`) && ENTRY.test(path.basename(f))) for (const p of patternsFor(f)) if (!pageDepth.has(p) || pageDepth.get(p) > d) pageDepth.set(p, d)
  const words = wordsOf(files.filter((f) => !f.startsWith('design-source/') && /\.(tsx?|css|mts|cjs)$/.test(f)))
  const changed = new Set(), rank = new Map(), says = new Map(), why = new Map()
  const regChanged = files.includes('design-source/verify/regression/probes.cjs') ? probesCjsChanges(ref) : []
  for (const id of IDS) {
    const info = probeInfo[id]
    if (files.some((f) => info.parts.includes(`${REPO}/${f}`)) || regChanged.includes(id)) { changed.add(id); why.set(id, 'the probe itself changed'); continue }
    let best = Infinity, by = ''
    for (const p of info.parts) if (depth.has(p) && depth.get(p) < best) { best = depth.get(p); by = `its helper ${path.relative(REPO, p)}` }
    for (const u of info.urls) for (const [pat, d] of pageDepth) if (d < best && urlHits(u, pat)) { best = d; by = `opens ${u}` }
    if (best === Infinity) continue
    let src = ''; try { src = info.parts.map((p) => fs.readFileSync(p, 'utf8')).join('\n').toLowerCase() } catch {}
    const n = words.reduce((a, w) => a + src.split(w).length - 1, 0)
    rank.set(id, best + 1); says.set(id, n)
    why.set(id, `${by} — ${best + 1} ${best ? 'steps' : 'step'} from the change${n ? ` · says its words ${n}×` : ''}`)
  }
  return { changed, rank, says, why, words }
}

// ── the command ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const [cmd, ...rest] = process.argv.slice(2)
const wantWhy = rest.includes('--why')
const smoke = SMOKE.filter((id) => CFG[id])
if (cmd === 'smoke') { console.log(smoke.join(' ')); process.exit(0) }
if (cmd === 'commit') {
  const args = rest.filter((a) => a !== '--why')
  const files = changedFiles(args)
  const g = args.indexOf('--git'), ref = g >= 0 && args[g + 1] && !args[g + 1].startsWith('--') ? args[g + 1] : 'HEAD'
  const { changed: changedSet, rank, says, why, words } = nearest(files, ref)
  /* nearest first; within one step, the probe that says the change's words most; then the newer probe */
  const order = IDS.map((id, i) => [id, i]).filter(([id]) => rank.has(id) && !smoke.includes(id) && !changedSet.has(id))
    .sort((a, b) => rank.get(a[0]) - rank.get(b[0]) || says.get(b[0]) - says.get(a[0]) || b[1] - a[1]).map(([id]) => id)
  const changed = IDS.filter((id) => changedSet.has(id))
  const near = order.slice(0, Math.max(0, COMMIT_CAP - smoke.length - changed.length))
  const ids = [...new Set([...changed, ...smoke, ...near])]
  if (wantWhy) console.error(`the change's words: ${words.join(' ') || '—'}`)
  const shared = files.filter((f) => SHARED.some((re) => re.test(f)))
  console.error(`commit set: ${ids.length} probes — ${changed.length ? `${changed.length} changed, ` : ''}the smoke set ${smoke.length}, the ${near.length} nearest of the ${order.length} that reach the ${files.length} changed files — about ${Math.max(1, Math.round(ids.length * MIN_PER_PROBE / 4))} min on four workers`)
  if (wantWhy) for (const id of ids) console.error(`  ${id.padEnd(16)} ${why.get(id) && !smoke.includes(id) ? why.get(id) : 'smoke set'}`)
  console.log(ids.join(' '))
  if (shared.length) {
    console.error(`SHARED — ${shared.slice(0, 3).join(', ')}${shared.length > 3 ? ` and ${shared.length - 3} more` : ''}: a shared piece changed, so the full regression is due before this commit — ask Vicky first (which, how many, how long).`)
    process.exit(3)
  }
  process.exit(0)
}
if (cmd !== 'affected' && cmd !== 'landing') { console.error('usage: select.cjs smoke | affected <files…|--from list|--git [ref]> | landing <…> | commit <…>  [--why]'); process.exit(2) }
const files = changedFiles(rest.filter((a) => a !== '--why'))
const r = affected(files, wantWhy)
if (r.full) {
  console.error(`FULL — ${r.full}: run every probe (${IDS.length}).`)
  console.log(IDS.join(' '))
  process.exit(0)
}
const ids = cmd === 'landing' ? [...new Set([...smoke, ...r.ids])] : r.ids
console.error(`${files.length} changed files → ${r.reachedPages} pages reached → ${r.ids.length} probes reach the change${cmd === 'landing' ? ` + the smoke set = ${ids.length} of ${IDS.length}` : ` (of ${IDS.length})`}`)
const unmapped = IDS.filter((id) => !probeInfo[id].urls.length && probeInfo[id].parts.length === 1)
if (unmapped.length && wantWhy) console.error(`(probes with no page or helper the picker can read, so only a change to the probe itself picks them: ${unmapped.join(' ')})`)
if (wantWhy) for (const id of ids) console.error(`  ${id.padEnd(16)} ${r.why.get(id) || 'smoke set'}`)
console.log(ids.join(' '))
