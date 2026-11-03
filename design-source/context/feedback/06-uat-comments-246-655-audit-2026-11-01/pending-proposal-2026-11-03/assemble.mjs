// Builds the review page from the lanes' items ($P/items/*.json), the ledgers ($P/ledger/*.json) and $P/sections.json.
// Usage: node assemble.mjs   → writes $P/site/index.html and copies the pictures to $P/site/img/
import fs from 'node:fs'
import path from 'node:path'

const P = path.dirname(new URL(import.meta.url).pathname)
const SITE = path.join(P, 'site')
fs.mkdirSync(path.join(SITE, 'img'), { recursive: true })

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** Plain text with `code` and **bold** — nothing else is markup. */
const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s.,;:!?)]|$)/g, '$1<i>$2</i>')

const items = fs.readdirSync(path.join(P, 'items')).filter((f) => f.endsWith('.json')).map((f) => {
  try { return JSON.parse(fs.readFileSync(path.join(P, 'items', f), 'utf8')) } catch (e) { console.error('bad json', f, e.message); return null }
}).filter(Boolean)
const byId = new Map(items.map((i) => [i.id, i]))
const sections = JSON.parse(fs.readFileSync(path.join(P, 'sections.json'), 'utf8'))
const readJson = (f) => (fs.existsSync(path.join(P, f)) ? JSON.parse(fs.readFileSync(path.join(P, f), 'utf8')) : [])
const ledger = readJson('ledger/v1-ledger.json')
const p1 = readJson('ledger/p1-ledger.json')

const REC_CLASS = { 'Build': 'build', 'Keep as is': 'keep', 'Hold': 'hold', "Developers'": 'dev', 'Studio setup': 'studio' }
const placed = new Set()
let missingImgs = 0

/** A JPEG's or PNG's pixel size, read from its header. */
function dims(file) {
  const b = fs.readFileSync(file)
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  let i = 2
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1]
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return null
}

function figure(img) {
  const src = img.src.replace(/^\.?\/?/, '')
  const from = path.join(P, src)
  if (!fs.existsSync(from)) { missingImgs++; return `<figure class="missing"><div>Picture missing: ${esc(src)}</div></figure>` }
  fs.copyFileSync(from, path.join(SITE, src))
  const d = dims(from)
  const narrow = d && d.w <= 820
  const kind = img.kind === 'proposed' ? 'prop' : img.kind === 'today' ? 'today' : ''
  return `<figure class="${kind}${narrow ? ' narrow' : ''}"><button class="zoom" type="button" data-src="${esc(src)}" aria-label="Open the picture full size"><img src="${esc(src)}" alt="${esc(img.caption)}" loading="lazy"${d ? ` width="${d.w}" height="${d.h}"` : ''}></button><figcaption><span class="k">${esc(img.kind === 'proposed' ? 'Proposed' : img.kind === 'today' ? 'Today' : img.kind ?? '')}</span> ${esc((img.caption ?? '').replace(/^(Today|Proposed)\s*·\s*/i, ''))}</figcaption></figure>`
}

function card(it) {
  placed.add(it.id)
  const rc = REC_CLASS[it.recommendation] ?? 'keep'
  const today = (it.images ?? []).filter((i) => i.kind !== 'proposed')
  const prop = (it.images ?? []).filter((i) => i.kind === 'proposed')
  const facts = [
    ['Size', it.size], ['Data', it.schema && it.schema !== 'none' ? it.schema : 'no change'],
    ['Reverses', it.reverses && it.reverses !== 'none' ? it.reverses : 'nothing'], ['New words', it.copy && it.copy !== 'none' ? it.copy : 'none'],
  ]
  return `<article class="item" id="${esc(it.id)}" data-rec="${rc}" data-id="${esc(it.id)}">
  <header class="ihead">
    <div class="ids">${it.call ? `<span class="num">${esc(it.call)}</span>` : ''}<span class="grp">${esc(it.group)}</span><span class="iid">${esc(it.id)}</span></div>
    <h3>${rich(it.title)}</h3>
    <div class="recline"><span class="rec ${rc}">${esc(it.recommendation)}</span><span class="why">${rich(it.why)}</span></div>
    ${it.changed ? `<p class="changed"><b>Recommendation changed after looking:</b> ${rich(it.changed)}</p>` : ''}
    <p class="src">${rich(it.source)}</p>
  </header>
  ${it.v1 ? `<div class="v1"><span class="lab">1.0 does</span><p>${rich(it.v1)}</p></div>` : ''}
  <div class="cols">
    <section class="side"><h4>Today</h4><p>${rich(it.today)}</p>${today.map(figure).join('')}</section>
    <section class="side p"><h4>Proposed</h4><p>${rich(it.proposal)}</p>${prop.map(figure).join('')}</section>
  </div>
  <div class="foot">
    ${(it.alternatives ?? []).filter(Boolean).length ? `<div class="alts"><span class="lab">Other ways</span><ul>${it.alternatives.filter(Boolean).map((a) => `<li>${rich(a)}</li>`).join('')}</ul></div>` : ''}
    ${it.keeps ? `<p class="keeps"><span class="lab">Never lost</span> ${rich(it.keeps)}</p>` : ''}
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${rich(v)}</dd></div>`).join('')}</dl>
  </div>
  <div class="pick" data-for="${esc(it.id)}">
    <span class="lab">Your call</span>
    <div class="seg" role="radiogroup" aria-label="Your call on ${esc(it.id)}">
      <button type="button" role="radio" aria-checked="false" data-v="rec">As recommended</button>
      <button type="button" role="radio" aria-checked="false" data-v="diff">Differently</button>
      <button type="button" role="radio" aria-checked="false" data-v="later">Not now</button>
    </div>
    <label class="note"><span>Note</span><textarea id="note-${esc(it.id)}" rows="1" placeholder="What you want instead, or anything to add"></textarea></label>
    <span class="saved" aria-live="polite"></span>
  </div>
</article>`
}

function ledgerTable() {
  if (!ledger.length) return '<p class="empty">The line-by-line check is still running.</p>'
  const counts = {}
  for (const r of ledger) counts[r.status] = (counts[r.status] ?? 0) + 1
  const order = ['Gap', 'Built in another form', 'Decided', 'Studio setup', 'Built', 'Excluded']
  const chips = order.filter((s) => counts[s]).map((s) => `<button type="button" class="fchip" data-f="${esc(s)}" aria-pressed="false">${esc(s)} <b>${counts[s]}</b></button>`).join('')
  const rows = ledger.map((r) => `<tr data-s="${esc(r.status)}"><td class="n">${esc(r.n)}</td><td><div class="job">${rich(r.job)}</div><div class="meta">${esc(r.studio)}${r.row ? ` · row ${esc(r.row)}` : ''} · <code>${esc(r.commits)}</code></div></td><td><span class="st s-${esc(String(r.status).toLowerCase().replace(/[^a-z]+/g, '-'))}">${esc(r.status)}</span>${r.verified && r.verified !== 'yes' ? `<div class="ver">checked: ${esc(r.verified)}</div>` : ''}</td><td>${rich(r.home)}${r.note ? `<div class="meta">${rich(r.note)}</div>` : ''}</td><td>${r.item ? `<a href="#${esc(r.item)}">${esc(r.item)}</a>` : ''}</td></tr>`).join('')
  return `<div class="fbar" data-table="ledger"><button type="button" class="fchip" data-f="" aria-pressed="true">All <b>${ledger.length}</b></button>${chips}</div>
  <div class="tscroll"><table class="ledger" id="ledger"><thead><tr><th>#</th><th>What 1.0 built</th><th>Status</th><th>Where it is in 2.0</th><th>Card</th></tr></thead><tbody>${rows}</tbody></table></div>`
}

function p1Table() {
  if (!p1.length) return '<p class="empty">The left-out list is still being read.</p>'
  const counts = {}
  for (const r of p1) counts[r.rec] = (counts[r.rec] ?? 0) + 1
  const chips = Object.keys(counts).map((s) => `<button type="button" class="fchip" data-f="${esc(s)}" aria-pressed="false">${esc(s)} <b>${counts[s]}</b></button>`).join('')
  const rows = p1.map((r) => `<tr data-s="${esc(r.rec)}"><td class="n">${esc(r.scope)}${esc(r.n)}</td><td><div class="job">${rich(r.plg)}</div><div class="meta">Left out by ${rich(r.left_out_by)}</div></td><td>${rich(r.today)}</td><td><span class="st s-${esc(String(r.rec).toLowerCase().replace(/[^a-z]+/g, '-'))}">${esc(r.rec)}</span>${r.size ? ` <span class="meta">${esc(r.size)}</span>` : ''}</td><td>${rich(r.home)}${r.note ? `<div class="meta">${rich(r.note)}</div>` : ''}${r.item ? ` <a href="#${esc(r.item)}">${esc(r.item)}</a>` : ''}</td></tr>`).join('')
  return `<div class="fbar" data-table="p1"><button type="button" class="fchip" data-f="" aria-pressed="true">All <b>${p1.length}</b></button>${chips}</div>
  <div class="tscroll"><table class="ledger" id="p1"><thead><tr><th>#</th><th>What PLG users have</th><th>2.0 today</th><th>Recommendation</th><th>Its home in 2.0</th></tr></thead><tbody>${rows}</tbody></table></div>`
}

// sections.json: [{ id, title, lede, ids: [...] | "rest:<prefix>" , ledger?: 'v1' | 'p1' }]
let body = ''
const nav = []
for (const s of sections) {
  let list = []
  if (Array.isArray(s.ids)) list = s.ids.map((id) => byId.get(id)).filter(Boolean)
  if (s.rest) list = list.concat(items.filter((i) => !placed.has(i.id) && !list.includes(i) && i.id.startsWith(s.rest)))
  const html = list.map(card).join('')
  nav.push(`<a href="#${s.id}">${esc(s.short ?? s.title)}${list.length ? ` <span>${list.length}</span>` : ''}</a>`)
  body += `<section class="part" id="${s.id}"><h2>${esc(s.title)}</h2>${s.lede ? `<p class="lede">${rich(s.lede)}</p>` : ''}${html}${s.ledger === 'v1' ? ledgerTable() : ''}${s.ledger === 'p1' ? p1Table() : ''}</section>`
}
const leftover = items.filter((i) => !placed.has(i.id))
if (leftover.length) { body += `<section class="part" id="more"><h2>More</h2>${leftover.map(card).join('')}</section>`; nav.push('<a href="#more">More</a>') }

function changedList() {
  const ch = items.filter((i) => i.changed && i.changed.trim())
  if (!ch.length) return ''
  const order = new Map(sections.flatMap((s) => (Array.isArray(s.ids) ? s.ids : [])).map((id, n) => [id, n]))
  ch.sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999))
  return `<div class="howto"><span class="lab">Where looking changed my recommendation</span><ul class="chlist">${ch.map((i) => `<li><a href="#${esc(i.id)}">${i.call ? `${esc(i.call)} · ` : ''}${rich(i.title)}</a> <span class="rec ${REC_CLASS[i.recommendation] ?? 'keep'}">${esc(i.recommendation)}</span><div class="meta">${rich(i.changed)}</div></li>`).join('')}</ul></div>`
}

const recCounts = {}
for (const i of items) recCounts[i.recommendation] = (recCounts[i.recommendation] ?? 0) + 1
const tpl = fs.readFileSync(path.join(P, 'page.tpl.html'), 'utf8')
const out = tpl
  .replace('<!--NAV-->', nav.join(''))
  .replace('<!--BODY-->', body)
  .replace('<!--COUNT-->', String(items.length))
  .replace('<!--RECS-->', Object.entries(recCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="rec ${REC_CLASS[k] ?? 'keep'}">${esc(k)} ${v}</span>`).join(' '))
  .replace('<!--LEDGERN-->', String(ledger.length))
  .replace('<!--P1N-->', String(p1.length))
  .replace('<!--IDS-->', JSON.stringify(items.map((i) => i.id)))
  .replace('<!--CHANGED-->', changedList())
fs.writeFileSync(path.join(SITE, 'index.html'), out)
console.log(`items ${items.length} · ledger ${ledger.length} · p1 ${p1.length} · missing pictures ${missingImgs} · size ${(out.length / 1024).toFixed(0)} KB`)
