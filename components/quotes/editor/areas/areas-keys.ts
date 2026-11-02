/**
 * (UAT round 2026-11-01, wave B — item 2) Home & areas' keyboard, the Items table's model (grid-keys.ts, REG-475) on the rooms' own rows
 * (`[data-room-id]` — never the Items table's `[data-item-id]`, which the page's other readers count): Tab across a room's boxes and on to the next
 * room, Enter / ↓ ↑ down a column; past the last room is "add one" (`'add'`).
 */
const CONTROL = '[data-edit]'
const ROW = '[role="row"][data-room-id]'
const shown = (el: Element) => el instanceof HTMLElement && el.getClientRects().length > 0
const rowOf = (el: Element) => el.closest<HTMLElement>(ROW)
const rows = (table: HTMLElement) => [...table.querySelectorAll<HTMLElement>(ROW)]
const controls = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>(CONTROL)].filter(shown)

export function roomAcross(table: HTMLElement, el: HTMLElement, dir: 1 | -1): HTMLElement | null {
  const row = rowOf(el)
  if (!row) return null
  const list = controls(row)
  const n = list[list.indexOf(el) + dir]
  if (n) return n
  const rs = rows(table)
  const next = rs[rs.indexOf(row) + dir]
  if (!next) return null
  const c = controls(next)
  return (dir > 0 ? c[0] : c[c.length - 1]) ?? null
}
export function roomDown(table: HTMLElement, el: HTMLElement, dir: 1 | -1): HTMLElement | 'add' | null {
  const row = rowOf(el), col = el.getAttribute('data-col')
  if (!row || !col) return null
  const rs = rows(table)
  const next = rs[rs.indexOf(row) + dir]
  if (!next) return dir > 0 ? 'add' : null
  return next.querySelector<HTMLElement>(`${CONTROL}[data-col="${CSS.escape(col)}"]`)
}
