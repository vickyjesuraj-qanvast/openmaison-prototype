/**
 * (UAT round 2026-11-01 — row 491, Urban Home: "bring back search in the right pane when editing layout"; 1.0's "Find a block…", 1.0's
 * `search-blocks.ts`) Which parts of a template answer a few typed words: a part's own name ("Bank details"), what the outline says under it,
 * or any words it prints — a Text block's paragraph, a heading, a Details row, a signature's lines, a header's text — with each field read by
 * its plain name ("{client_name}" is "Client name"), so typing "NB", "bank" or "client" lands on the part. Pure: no DOM.
 */
import { BLOCK_LABEL, type Block } from './model'
import { FIELD_LABEL } from './fields'

/** Words with their markup gone and each field as its plain name. */
const plain = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\{([a-z_]+)\}/g, (m, k: string) => FIELD_LABEL[k] ?? m).replace(/\s+/g, ' ').trim()

/** Every piece of words a block prints or carries, in the order it reads. */
export function blockWords(b: Block): string[] {
  const out: string[] = []
  const add = (...v: (string | null | undefined)[]) => { for (const x of v) if (x && x.trim()) out.push(plain(x)) }
  switch (b.kind) {
    case 'header': case 'footer': case 'cover':
      for (const e of b.elements) {
        if (e.kind === 'text') add(e.text)
        else if (e.kind === 'kv') for (const r of e.rows) add(r.label, r.value)
        else if (e.kind === 'signature') { add(e.preamble); for (const c of e.columns) add(c.heading, ...c.lines, c.caption) }
        else if (e.kind === 'pageno') add(e.format)
      }
      break
    case 'details': for (const r of [...b.left, ...b.right]) add(r.label, r.value); break
    case 'title': add(b.title, b.subject, b.intro); break
    case 'items': add(b.subtotalLabel, b.optionalTitle, b.afterTitle, ...b.columns.filter((c) => c.on).map((c) => c.label)); break
    case 'totals': add(...b.lines.filter((l) => l.on).map((l) => l.label)); break
    case 'payments': add(b.title, b.footnote, b.paidLabel); break
    case 'bank': add(b.title, ...Object.values(b.labels ?? {})); break
    case 'terms': case 'notes': add(b.title); break
    case 'signature': add(b.preamble); for (const c of b.columns) add(c.heading, ...c.lines, c.caption); break
    case 'text': add(b.html); break
    case 'image': add(b.caption); break
    default: break
  }
  return out
}

export type BlockHit = { id: string; /** where it matched: its words around the match, or null when its name did */ snippet: string | null }

/** The blocks whose name or words hold every typed word (any case), in the template's order — the name's matches first. */
export function findBlocks(blocks: Block[], query: string): BlockHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const byName: BlockHit[] = [], byWords: BlockHit[] = []
  for (const b of blocks) {
    const name = BLOCK_LABEL[b.kind].toLowerCase()
    if (terms.every((t) => name.includes(t))) { byName.push({ id: b.id, snippet: null }); continue }
    const words = blockWords(b)
    const all = `${name} ${words.join(' · ')}`.toLowerCase()
    if (!terms.every((t) => all.includes(t))) continue
    const line = words.find((w) => terms.some((t) => w.toLowerCase().includes(t))) ?? words[0] ?? ''
    const at = Math.max(0, line.toLowerCase().indexOf(terms.find((t) => line.toLowerCase().includes(t)) ?? ''))
    const from = Math.max(0, at - 20)
    byWords.push({ id: b.id, snippet: `${from > 0 ? '…' : ''}${line.slice(from, from + 60)}${from + 60 < line.length ? '…' : ''}` })
  }
  return [...byName, ...byWords]
}
