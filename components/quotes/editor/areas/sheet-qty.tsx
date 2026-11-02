'use client'

import { useState } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Chips } from '@/components/om/chips'
import { Dialog } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import type { QuoteItem } from '@/lib/db/schema'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { areaOptions, areaUnitOf, figure, parseRef, refJson, resolveRef, UNIT_LABEL, unitWordFor, type AreaUnit, type QtyPart } from '@/lib/areas/model'
import { useHomeAreas } from './areas-context'
import { linkHint } from './qty-cell'
import styles from './sheet-qty.module.css'

/**
 * (UAT round 2026-11-01, wave B — item 2; the drawing's phone: "On the line sheet, Qty offers the same list of areas") Under Quantity × Unit in
 * a line's sheet (a phone, an upright tablet's pane): "From the home's areas" — what the quantity reads, or how to make it follow; a press opens
 * the home's areas as ticks in the line's unit, with Waste (%) — the desk's "× 1.05" — and Done. Typing a quantity in the box above unlinks it.
 * Nothing shows while the home has no rooms.
 */
export function SheetAreasRow({ item, onPatch }: { item: QuoteItem; onPatch: (p: ItemPatch) => void }) {
  const ctx = useHomeAreas()
  const [open, setOpen] = useState(false)
  if (!ctx || !ctx.home.rooms.length || item.kind === 'group') return null   // (wave B landing) a part's quantity may follow an area too
  const ref = parseRef(item.qtyRef)
  const hint = linkHint(ctx.home, item)
  return (
    <>
      <button type="button" className={styles.row} onClick={() => setOpen(true)} data-testid="sheet-areas">
        <span className={styles.label}>From the home’s areas</span>
        <span className={styles.text} data-empty={ref ? undefined : ''}>{ref ? hint : 'Pick areas — the quantity follows them'}</span>
        <Icon name="chevron_right" size={20} />
      </button>
      {open ? <AreasPick item={item} onClose={() => setOpen(false)} onPatch={(p) => { setOpen(false); onPatch(p) }} /> : null}
    </>
  )
}

function AreasPick({ item, onClose, onPatch }: { item: QuoteItem; onClose: () => void; onPatch: (p: ItemPatch) => void }) {
  const ctx = useHomeAreas()!
  const ref = parseRef(item.qtyRef)
  const own = areaUnitOf(item.unit)
  const [unit, setUnit] = useState<AreaUnit>(own ?? ref?.unit ?? 'ft2')
  const [parts, setParts] = useState<QtyPart[]>(ref?.parts ?? [])
  const [waste, setWaste] = useState(ref && ref.factor !== 1 ? String(Number(((ref.factor - 1) * 100).toFixed(2))) : '')
  const options = areaOptions(ctx.home)
  const has = (p: QtyPart) => parts.some((x) => x.room === p.room && x.m === p.m)
  const factor = 1 + (Number(waste) || 0) / 100
  const qty = parts.length ? resolveRef(ctx.home, { parts, factor, unit }) : null
  const done = () => {
    if (!parts.length) { if (ref) onPatch({ qty: item.qty, qtyRef: null }); else onClose(); return }
    const link = { parts, factor, unit }
    const q = resolveRef(ctx.home, link)
    if (q === null) { onClose(); return }
    onPatch({ qty: q, qtyRef: refJson(link), ...(own ? {} : { unit: unitWordFor(unit, ctx.units) }) })
  }
  return (
    <Dialog open onClose={onClose} title="Quantity from the home’s areas" size="form" width={400} nested portal
            subtitle={qty !== null ? `${qty.toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${UNIT_LABEL[unit]}${factor !== 1 ? ` with ${waste}% waste` : ''}` : 'Tick the areas this line covers'}
            footer={<>{ref ? <Button variant="secondary" appearance="text" onPress={() => onPatch({ qty: item.qty, qtyRef: null })} data-testid="sheet-areas-unlink">Type a quantity instead</Button> : null}<Button onPress={done} data-testid="sheet-areas-done">Done</Button></>}>
      <div className={styles.body} data-testid="sheet-areas-pick">
        {own ? null : <Chips label="The areas in" value={unit} options={(['ft2', 'm2'] as AreaUnit[]).map((u) => ({ value: u, label: UNIT_LABEL[u] }))} onChange={(u) => setUnit(u as AreaUnit)} />}
        <ul className={styles.list}>
          {options.map((o) => {
            const p = { room: o.room, m: o.m }
            return (
              <li key={`${o.room}:${o.m}`} className={styles.option}>
                <Checkbox isSelected={has(p)} onChange={(on: boolean) => setParts((xs) => (on ? [...xs, p] : xs.filter((x) => !(x.room === p.room && x.m === p.m))))}>
                  <span className={styles.optionText}>{o.label}</span>
                </Checkbox>
                <span className={styles.optionValue}>{figure(o.m2, unit)} {UNIT_LABEL[unit]}</span>
              </li>
            )
          })}
        </ul>
        <TextField label="Waste (%)" value={waste} numeric="decimal" onChange={setWaste} helper="Adds to the areas ticked — 5% for tiles cut to fit" />
      </div>
    </Dialog>
  )
}
