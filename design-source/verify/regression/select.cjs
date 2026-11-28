// The regression's probe picker (2026-11-26) — which probes does a change need, so a landing runs those plus the smoke set instead of all of them.
//   node design-source/verify/regression/select.cjs smoke                       the smoke set (a fast probe for each part of the app)
//   node design-source/verify/regression/select.cjs affected <file…>            the probes that reach the changed files
//   node design-source/verify/regression/select.cjs affected --from <list.txt>  (a lane's files.txt, a landing's union.txt; several --from allowed)
//   node design-source/verify/regression/select.cjs affected --git [<ref>]      what differs from <ref> (default HEAD), untracked files included
//   node design-source/verify/regression/select.cjs landing --from …|--git      smoke ∪ affected — what a landing runs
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
function probesCjsChanges() {
  try {
    const old = path.join(os.tmpdir(), `probes-head-${process.pid}.cjs`)
    fs.writeFileSync(old, execSync('git show HEAD:design-source/verify/regression/probes.cjs', { cwd: REPO, encoding: 'utf8' }).replace(/__dirname/g, JSON.stringify(HERE)))
    const before = require(old); fs.rmSync(old, { force: true })
    const key = (c) => JSON.stringify({ file: c.file, args: c.args, env: c.env, db: c.db, prep: c.prep, timeout: c.timeout })
    return IDS.filter((id) => !before[id] || key(before[id]) !== key(CFG[id]))
  } catch { return IDS }   // can't tell what changed in the registry: run it all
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

// ── the command ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const [cmd, ...rest] = process.argv.slice(2)
const wantWhy = rest.includes('--why')
const smoke = SMOKE.filter((id) => CFG[id])
if (cmd === 'smoke') { console.log(smoke.join(' ')); process.exit(0) }
if (cmd !== 'affected' && cmd !== 'landing') { console.error('usage: select.cjs smoke | affected <files…|--from list|--git [ref]> | landing <…>  [--why]'); process.exit(2) }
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
