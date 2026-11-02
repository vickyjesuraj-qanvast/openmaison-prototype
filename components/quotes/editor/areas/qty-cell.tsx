'use client'

import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from '@/components/om/icon'
import { Keys } from '@/components/om/keys'
import { Tooltip } from '@/components/om/tooltip'
import { Chips } from '@/components/om/chips'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownLabel } from '@/components/leads/dropdown'
import type { QuoteItem } from '@/lib/db/schema'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { evalArithmetic, filterNumeric, readNumber } from '@/lib/quotes/arith'
import { areaOptions, areaUnitOf, figure, filterOptions, parseRef, readExpr, refJson, refWords, resolveRef, round2, UNIT_LABEL, unitWordFor, type AreaUnit, type HomeAreas, type QtyRef } from '@/lib/areas/model'
import { NumberCell, useSelectOnPress } from '../items/cell-input'
import { useHomeAreas } from './areas-context'
import cells from '../items/items-table.module.css'
import styles from './qty-cell.module.css'

/** A quantity as the number cell shows it: whole, or its places trimmed ("611.45", "12"). */
const shownQty = (q: number) => (Number.isInteger(q) ? String(q) : q.toFixed(2).replace(/\.?0+$/, ''))
/** A line's link as the hover says it — and, while its quote keeps another figure (a sent quote, a version brought back), what the areas give now. */
export function linkHint(home: Pick<HomeAreas, 'rooms' | 'shape'>, item: Pick<QuoteItem, 'qty' | 'qtyRef'>): string | null {
  const ref = parseRef(item.qtyRef)
  if (!ref) return null
  const v = resolveRef(home, ref)
  const words = refWords(home, ref)
  if (v === null) return `${words} — that area is gone; the line keeps ${shownQty(item.qty)}`   // (invented copy)
  return round2(item.qty) === v ? `${words} — follows the home’s areas` : `${words} — kept at ${shownQty(item.qty)}; the areas give ${shownQty(v)} now`   // (invented copy)
}

/**
 * (UAT round 2026-11-01, wave B — item 2, rows 588 · 644: "Qty from areas, how do we refer back?" · "Simplify the flow for referencing an area.
 * Currently, it opens the add / edit item tray") The Items table's Qty cell, where the home has rooms: type = and the home's areas list right
 * there, in the line's own unit — ↓ ↑ walk it, Enter picks, + adds another, × 1.05 adds waste; Enter again (or leaving) keeps the link. The cell
 * then shows the figure with a link mark, and its hover says what it reads ("Living and dining floor + Kitchen floor × 1.05"). Typing a plain
 * number unlinks it; "=12*3.5" is still a sum (REG-477). A line whose unit is no area (Lot, ft run) picks the unit in the list's head, and takes
 * the studio's word for it. With no rooms — or outside the editor — it is the number cell it always was.
 */
export function QtyCell({ item, onPatch, signed, blankZero, onNote }: { item: QuoteItem; onPatch: (p: ItemPatch) => void; signed?: boolean; blankZero?: boolean; onNote?: (m: string) => void }) {
  const ctx = useHomeAreas()
  if (!ctx || !ctx.home.rooms.length) return <NumberCell value={item.qty} signed={signed} blankZero={blankZero} onCommit={(v) => onPatch(item.qtyRef ? { qty: v, qtyRef: null } : { qty: v })} ariaLabel={`Quantity of ${item.name}`} />
  return <AreaQtyCell item={item} home={ctx.home} units={ctx.units} onPatch={onPatch} signed={signed} blankZero={blankZero} onNote={onNote} />
}

function AreaQtyCell({ item, home, units, onPatch, signed, blankZero, onNote }: { item: QuoteItem; home: HomeAreas; units: readonly string[]; onPatch: (p: ItemPatch) => void; signed?: boolean; blankZero?: boolean; onNote?: (m: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [lit, setLit] = useState(0)
  const [shut, setShut] = useState(false)
  const [pickUnit, setPickUnit] = useState<AreaUnit>('ft2')
  const cancelled = useRef(false)
  const start = useRef('')
  const wrap = useRef<HTMLSpanElement>(null)
  const listId = useId()
  const press = useSelectOnPress()
  const ref = parseRef(item.qtyRef)
  const own = areaUnitOf(item.unit)
  const unit: AreaUnit = own ?? ref?.unit ?? pickUnit   // the line's own unit, else the link's, else the one picked in the list's head
  const options = areaOptions(home)
  const expr = draft !== null && draft.trimStart().startsWith('=') && !/^=\s*[\d.(\-+]/.test(draft.trim()) ? draft : null   // "=12*3.5" stays a sum
  const read = expr !== null ? readExpr(expr, options) : null
  const shown = read ? filterOptions(options, read.typing) : []
  const listOpen = !!read && !shut && (read.typing !== '' || read.parts.length === 0 || /\+\s*$/.test(expr ?? ''))
  const rest = blankZero && item.qty === 0 ? '' : shownQty(item.qty)
  const hint = linkHint(home, item)

  const pick = (i: number) => {
    const o = shown[i]
    if (!o || expr === null) return
    const cut = expr.lastIndexOf('+')
    const head = cut >= 0 ? `${expr.slice(0, cut + 1)} ` : '= '
    setDraft(`${head}${o.words}`); setLit(0); setShut(true)
  }
  const commit = () => {
    const c = cancelled.current; cancelled.current = false
    const d = draft; setDraft(null); setShut(false); setLit(0)
    if (c || d === null || d === start.current) return
    if (d.trim().startsWith('=') && expr !== null) {
      const r = readExpr(d, options)
      const parts = r.typing ? (() => { const f = filterOptions(options, r.typing); return f.length === 1 ? [...r.parts, { room: f[0]!.room, m: f[0]!.m }] : null })() : r.parts
      if (!parts || !parts.length || r.unknown) { onNote?.(`Couldn’t read “${d.replace(/^=\s*/, '')}” — pick the areas from the list, or type a number`); return }   // (invented copy)
      const link: QtyRef = { parts, factor: r.factor, unit }
      const qty = resolveRef(home, link)
      if (qty === null) return
      onPatch({ qty, qtyRef: refJson(link), ...(own ? {} : { unit: unitWordFor(unit, units) }) })
      return
    }
    const n = d.trim().startsWith('=') ? evalArithmetic(d) : readNumber(d)
    if (n === null || !Number.isFinite(n) || (!signed && n < 0) || Math.abs(n) > 1_000_000) return
    if (n !== item.qty || ref) onPatch(ref ? { qty: n, qtyRef: null } : { qty: n })   // a plain number unlinks (the page: "Type a plain number to unlink")
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (listOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); e.stopPropagation(); const n = shown.length; if (n) setLit((l) => (l + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); return }
    if (listOpen && e.key === 'Enter' && shown.length) { e.preventDefault(); e.stopPropagation(); pick(Math.min(lit, shown.length - 1)); return }
    if (listOpen && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setShut(true); return }
    if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() }
  }
  return (
    <span ref={wrap} className={styles.wrap}>
      {draft === null && ref ? (
        <Tooltip label={hint ?? ''}>
          <span className={styles.mark} data-drift={hint && !hint.includes('follows') ? '' : undefined} data-testid="qty-link" aria-label={hint ?? undefined}><Icon name="link" size={16} /></span>
        </Tooltip>
      ) : null}
      <input className={`${cells.input} ${styles.input}`} data-edit="" data-money data-expr={expr !== null ? '' : undefined} inputMode={expr !== null ? 'text' : signed ? 'text' : 'decimal'} aria-label={`Quantity of ${item.name}`}
             data-dirty={draft !== null && draft !== rest ? '' : undefined}
             role="combobox" aria-expanded={listOpen} aria-controls={listOpen ? listId : undefined} aria-autocomplete="list" aria-activedescendant={listOpen && shown.length ? `${listId}-${Math.min(lit, shown.length - 1)}` : undefined}
             value={draft ?? rest}
             onMouseDown={press.onMouseDown} onMouseUp={press.onMouseUp}
             onFocus={(e) => { start.current = rest; setDraft(rest); press.onFocused(e) }}
             onChange={(e) => {
               const v = e.target.value
               const isExpr = v.trimStart().startsWith('=') && !/^=\s*[\d.(\-+]/.test(v.trim())
               setDraft(isExpr ? v : signed && /^\s*[-−–]/.test(v) ? `-${filterNumeric(v)}` : filterNumeric(v)); setLit(0); setShut(false)
             }}
             onBlur={commit} onKeyDown={onKey} data-testid="qty-cell" />
      <PortalMenu open={listOpen} anchor={wrap} onClose={() => setShut(true)} role="listbox" width={320} id={listId} autoFocus={false} align="right">
        <div data-testid="areas-list" onMouseDown={(e) => e.preventDefault()}>
          <DropdownLabel>Areas of this home, in {UNIT_LABEL[unit]}</DropdownLabel>
          {own ? null : (
            <div className={styles.unitPick}>
              <Chips label="The areas in" value={pickUnit} options={(['ft2', 'm2'] as AreaUnit[]).map((u) => ({ value: u, label: UNIT_LABEL[u] }))} onChange={(u) => setPickUnit(u as AreaUnit)} />
            </div>
          )}
          {shown.length ? shown.map((o, i) => (
            <button key={`${o.room}:${o.m}`} id={`${listId}-${i}`} type="button" role="option" aria-selected={i === lit} data-active={i === lit || undefined} className={styles.option} onClick={() => pick(i)}>
              <span>{o.label}</span><span className={styles.optionValue}>{figure(o.m2, unit)}</span>
            </button>
          )) : <p className={styles.none}>No area matches “{read?.typing}”</p>}
          <p className={styles.keys}><Keys spec="enter" /> picks · + adds another · × 1.05 adds waste</p>
        </div>
      </PortalMenu>
    </span>
  )
}
