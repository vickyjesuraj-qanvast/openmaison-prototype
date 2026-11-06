'use client'

import { useState, type MouseEvent } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { money2 } from '@/lib/quotes/math'
import type { QuoteItem } from '@/lib/db/schema'
import { impossibleWords, LINE_TOTAL_CAPTION, lineTotalCosts, type LineTotalCosts } from '@/lib/quotes/line-total-cost'
import styles from './cost-totals-dialog.module.css'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const qtyText = (q: number) => (Number.isInteger(q) ? String(q) : String(Number(q.toFixed(2))))

/**
 * (Cut 8 — c1, Yash's INV-105 on the Cut 7 page, built on Vicky's word 2026-11-05) **Fix line-total costs** — the review the Items card's note
 * and Maison AI open, for a member who sees costs. Match lines' pattern (match-book-dialog.tsx — the tick rows, the caption group heads, the
 * house Dialog, a bottom sheet on a phone): every line whose cost reads as the line's total, ticked, "S$1,200.00 → S$300.00 · ÷ 4" and the margin
 * it would leave; untick a line to keep it. **Divide by quantity** writes the ticked ones — the client's price stays, the markup is the rest —
 * one Undo step (the section's snackbar). The lines no reading saves (a cost above the whole line's price) are named apart, never changed, with
 * *Show lines* to look at them in the table. Read once on opening, so nothing moves while the member ticks.
 */
export function CostTotalsDialog({ open, items, onClose, onApply, onShow }: {
  open: boolean
  items: QuoteItem[]
  onClose: () => void
  /** the ticked lines, divided */ onApply: (ids: string[]) => void
  /** Show lines: the table narrowed to these, under these words */ onShow: (ids: string[], label: string) => void
}) {
  const [plan, setPlan] = useState<LineTotalCosts>({ fixable: [], impossible: [] })
  const [ticked, setTicked] = useState<Set<string>>(() => new Set())
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {   // render-phase adjust: the plan is read once, on opening
    setWasOpen(open)
    if (open) { const p = lineTotalCosts(items); setPlan(p); setTicked(new Set(p.fixable.map((f) => f.id))) }
  }
  const flip = (id: string) => setTicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const n = plan.fixable.filter((f) => ticked.has(f.id)).length
  const all = plan.fixable.length > 0 && n === plan.fixable.length
  const apply = () => { if (n) onApply(plan.fixable.filter((f) => ticked.has(f.id)).map((f) => f.id)) }
  const onRow = (fn: () => void) => (e: MouseEvent) => { if ((e.target as HTMLElement).closest('label, input, button, a')) return; fn() }
  const odd = plan.impossible
  return (
    <Dialog open={open} onClose={onClose} title="Fix line-total costs" size="modal" width={800} portal subtitle={LINE_TOTAL_CAPTION}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button onPress={apply} isDisabled={!n} data-testid="cost-totals-apply">{n ? `Divide ${plural(n, 'cost', 'costs')} by quantity` : 'Divide by quantity'}</Button></>}>
      <div className={styles.body} data-testid="cost-totals-dialog">
        <div className={styles.list} role="list" aria-label="Costs that look like line totals">
          {plan.fixable.length ? (
            <div role="presentation">
              <div className={styles.groupHead} role="presentation">
                <Checkbox isSelected={all} isIndeterminate={!all && n > 0} onChange={() => setTicked(all ? new Set() : new Set(plan.fixable.map((f) => f.id)))} aria-label="Tick every line" />
                <span>{`Look like line totals (${plan.fixable.length})`}</span>
              </div>
              {plan.fixable.map((f) => {
                const on = ticked.has(f.id)
                return (
                  <div key={f.id} className={styles.row} role="listitem" data-selected={on || undefined} data-testid="cost-totals-row" data-line={f.id} onClick={onRow(() => flip(f.id))}>
                    <Checkbox isSelected={on} onChange={() => flip(f.id)} aria-label={`Divide the cost of ${f.name} by its quantity`} />
                    <span className={styles.text}>
                      <span className={styles.name}>{f.name}</span>
                      <span className={styles.meta} data-testid="cost-totals-change">{`Cost ${money2(f.fromMinor)} → ${money2(f.toMinor)} · ÷ ${qtyText(f.qty)}`}</span>
                      <span className={styles.meta}>{`Sells for ${money2(f.priceMinor)} each — stays as it is`}</span>
                    </span>
                    <span className={styles.price}>{`${f.marginPct}% margin`}</span>
                  </div>
                )
              })}
            </div>
          ) : null}
          {odd.length ? (
            <div role="presentation">
              <div className={styles.groupHead} role="presentation"><span className={styles.gap} aria-hidden /><span>{`Cost more than they sell (${odd.length})`}</span></div>
              <p className={styles.note} data-testid="cost-totals-odd">
                <span>{impossibleWords(odd.length)}</span>
                <Button appearance="text" onPress={() => onShow(odd.map((o) => o.id), `${plural(odd.length, 'line costs', 'lines cost')} more than ${odd.length === 1 ? 'it sells' : 'they sell'}`)} data-testid="cost-totals-show">Show lines</Button>
              </p>
              {odd.map((o) => (
                <div key={o.id} className={styles.row} role="listitem" data-odd="" data-line={o.id}>
                  <span className={styles.gap} aria-hidden />
                  <span className={styles.text}>
                    <span className={styles.name}>{o.name}</span>
                    <span className={styles.meta}>{`Costs ${money2(o.costMinor)} a unit · the whole line sells for ${money2(o.sellsMinor)}`}</span>
                  </span>
                  <span className={styles.price} data-tone="below">Below cost</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}
