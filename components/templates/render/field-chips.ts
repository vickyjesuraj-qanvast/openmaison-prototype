/**
 * (UAT round 2026-11-01 — row 479, Urban Home: "Placeholders inside curly brackets aren't understood by the layperson") A template's words
 * with their fields drawn as chips that read the field's plain name — "Client name", not "{client_name}" — wherever the studio types them:
 * the editor pane's boxes (`FieldBox`) and the words typed straight onto the page (a header's text, the title and introduction). What is
 * stored stays the words with `{key}` in them; these turn one into the other. A key no field has stays as typed, so a typo still shows.
 */
import { FIELD_LABEL } from '@/lib/templates/fields'
import chips from './field-chips.module.css'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A field's chip as it sits in an editable box: not editable itself, so a Backspace takes it whole; its key on `data-field`. */
export const chipFor = (key: string) => `<span class="${chips.chip}" contenteditable="false" data-field="${key}">${esc(FIELD_LABEL[key] ?? key)}</span>`

/** The stored words → the box's HTML: words escaped, each known field a chip, each line break a `<br>` (one more after a last empty line). */
export function chipHtml(text: string): string {
  const line = (l: string) => esc(l).replace(/\{([a-z_]+)\}/g, (m, k: string) => (FIELD_LABEL[k] ? chipFor(k) : m))
  return text.split('\n').map(line).join('<br>') + (text.endsWith('\n') ? '<br>' : '')
}

/** The box's content → the stored words: a chip is its `{key}`, a `<br>` or a new block a line break, a no-break space a space. */
export function readChips(root: HTMLElement): string {
  let out = ''
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) { out += (n.textContent ?? '').replace(/ /g, ' '); return }
    if (!(n instanceof HTMLElement)) return
    const key = n.dataset.field
    if (key) { out += `{${key}}`; return }
    if (n.tagName === 'BR') { out += '\n'; return }
    if ((n.tagName === 'DIV' || n.tagName === 'P') && out && !out.endsWith('\n')) out += '\n'
    n.childNodes.forEach(walk)
  }
  root.childNodes.forEach(walk)
  /* the browser keeps a last <br> so an empty last line can hold the caret: it is not a line of its own */
  const last = root.lastChild
  if (last instanceof HTMLElement && last.tagName === 'BR' && out.endsWith('\n')) out = out.slice(0, -1)
  /* …and the no-break space a chip at the very end keeps after it, so the caret can stand there, is not the studio's */
  else if (last?.nodeType === Node.TEXT_NODE && last.textContent === '\u00a0' && last.previousSibling instanceof HTMLElement && last.previousSibling.dataset.field && out.endsWith(' ')) out = out.slice(0, -1)
  return out
}

/** Whether the box holds a field typed in braces (or pasted) that is not a chip yet. */
export const hasLooseField = (root: HTMLElement) => Array.from(root.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && /\{([a-z_]+)\}/.test(n.textContent ?? '') && [...(n.textContent ?? '').matchAll(/\{([a-z_]+)\}/g)].some((m) => !!FIELD_LABEL[m[1]!]))

/** Puts a field's chip where the caret was in `root` (or at the end), a space before it after a word and after it before one, then the
    caret after it. Returns false when there is no box. */
export function insertChip(root: HTMLElement | null, key: string, at: Range | null): boolean {
  if (!root) return false
  root.focus()
  const sel = window.getSelection()
  if (!sel) return false
  let r: Range
  if (at && root.contains(at.startContainer) && root.contains(at.endContainer)) r = at.cloneRange()
  else { r = document.createRange(); r.selectNodeContents(root); r.collapse(false); if (root.lastChild instanceof HTMLElement && root.lastChild.tagName === 'BR') r.setStartBefore(root.lastChild) }
  r.deleteContents()
  const node = r.startContainer, off = r.startOffset
  const before = node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '').slice(0, off) : ''
  const after = node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '').slice(off) : ''
  const tpl = document.createElement('template')
  tpl.innerHTML = `${before && /\S$/.test(before) ? ' ' : ''}${chipFor(key)}${!after || /^[\p{L}\p{N}]/u.test(after) ? ' ' : ''}`
  const frag = tpl.content
  const lastNode = frag.lastChild
  r.insertNode(frag)
  if (lastNode) { const c = document.createRange(); c.setStartAfter(lastNode); c.collapse(true); sel.removeAllRanges(); sel.addRange(c) }
  return true
}
