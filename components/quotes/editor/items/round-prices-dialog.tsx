'use client'

import { useMemo, useState } from 'react'
import { Button, SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import type { QuoteItem } from '@/lib/db/schema'
import { money2, roundTotalMinor, roundingFigure, unitPriceMinor } from '@/lib/quotes/math'
import styles from './round-prices-dialog.module.css'

export const ROUND_STEPS = [1, 5, 10, 50, 100] as const
export type RoundMode = 'nearest' | 'up' | 'down'
export type RoundChange = { id: string; name: string; fromMinor: number; toMinor: number }

/**
 * The rounding plan (REG-479): every line with a chargeable unit price, rounded to the step (S$) by the mode. A line with no
 * chargeable price — S$0, or declined — is skipped and counted; a line that would round down to nothing keeps its price.
 */
export function planRounding(items: QuoteItem[], stepDollars: number, mode: RoundMode): { changes: RoundChange[]; skipped: number } {
  const step = Math.round(stepDollars * 100)
  const changes: RoundChange[] = []
  let skipped = 0
  for (const i of items) {
    if (i.kind !== 'item') continue
    const from = unitPriceMinor(i)
    if (from <= 0 || i.status === 'Declined') { skipped++; continue }
    const q = from / step
    let to = Math.round((mode === 'up' ? Math.ceil(q) : mode === 'down' ? Math.floor(q) : Math.round(q)) * step)
    if (to <= 0) to = from
    if (to !== from) changes.push({ id: i.id, name: i.name, fromMinor: from, toMinor: to })
  }
  return { changes, skipped }
}

/**
 * Round selling prices (REG-479, the owner's reference, 2026-09-17): NEAREST 1 · 5 · 10 · 50 · 100 and Nearest / Round up / Round
 * down as two DS Segmented Buttons, a caption that counts what would change and what is skipped, a preview of the lines
 * (name · old → new · ±delta), Cancel · Apply (disabled with nothing to round). The plan is live as the controls change; Apply
 * hands the changes to the section, which writes them into the markups under one snapshot. The form dialog shell at L 800.
 */
/*
 * (the pending calls build 2026-11-03 — card p1-c13, PLG's round-off; his "As recommended") The same dialog, titled Round prices, first asks what
 * to round: Each line's price (today's, above) or The grand total — to the step and the way, as its own "Rounding" line above the Total; line
 * prices never move and the payments split the rounded total. `total`: the quote's total before any rounding, and the rounding it holds now.
 */
export type RoundWhat = 'lines' | 'total'
export function RoundPricesDialog({ open, items, total, onClose, onApply, onApplyTotal }: {
  open: boolean
  items: QuoteItem[]
  /** (card p1-c13) the total as the lines make it (before any rounding), and the step / way the quote rounds it to now (null = none) */
  total?: { minor: number; step: number | null; mode: string | null }
  onClose: () => void
  onApply: (changes: RoundChange[]) => void
  onApplyTotal?: (step: number, mode: RoundMode) => void
}) {
  const [step, setStep] = useState<number>(1)
  const [mode, setMode] = useState<RoundMode>('nearest')
  const [what, setWhat] = useState<RoundWhat>('lines')
  const [wasOpen, setWasOpen] = useState(false)
  /* render-phase adjust: every opening starts at 1 · Nearest on the lines — or, on a quote that rounds its total, on that rounding */
  if (open !== wasOpen) { setWasOpen(open); if (open) { const t = total?.step ? total : null; setWhat(t ? 'total' : 'lines'); setStep(t?.step ?? 1); setMode(t && (t.mode === 'up' || t.mode === 'down') ? t.mode : 'nearest') } }
  const plan = useMemo(() => planRounding(items, step, mode), [items, step, mode])
  const n = plan.changes.length
  const caption = (n === 0 ? 'No line prices would change at this step.' : `${n} line ${n === 1 ? 'price' : 'prices'} would change.`) + (plan.skipped ? ` ${plan.skipped} skipped (no chargeable price).` : '')
  const byTotal = what === 'total' && !!total && !!onApplyTotal
  const after = total ? roundTotalMinor(total.minor, step, mode) : 0
  /* (invented copy, the card's) what the grand total becomes, and the line that prints */
  const totalWords = total ? (after === total.minor
    ? `The total ${money2(total.minor)} is already on S$${step} — a ‘Rounding’ line prints once a change moves it. Line prices don’t change.`
    : `The total ${money2(total.minor)} becomes ${money2(after)} — a ‘Rounding ${roundingFigure(after - total.minor)}’ line prints above the Total. Line prices don’t change.`) : ''

  return (
    <Dialog open={open} onClose={onClose} title={total && onApplyTotal ? 'Round prices' : 'Round selling prices'} width={800} size="modal"
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              {byTotal ? <Button onPress={() => onApplyTotal!(step, mode)} data-testid="round-total-apply">Apply</Button> : <Button onPress={() => onApply(plan.changes)} isDisabled={n === 0}>Apply</Button>}
            </>}>
      {total && onApplyTotal ? (
        <div className={styles.controls} data-testid="round-what">
          <span className={styles.field}>
            <span className={styles.eyebrow}>Round</span>
            <SegmentedButton aria-label="Round" selectedKeys={[what]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k === 'lines' || k === 'total') setWhat(k) }}>
              <SegmentedButtonItem id="lines">Each line’s price</SegmentedButtonItem>
              <SegmentedButtonItem id="total">The grand total</SegmentedButtonItem>
            </SegmentedButton>
          </span>
        </div>
      ) : null}
      <div className={styles.controls} data-second={total && onApplyTotal ? '' : undefined}>
        <span className={styles.field}>
          <span className={styles.eyebrow}>Nearest</span>
          <SegmentedButton aria-label="Nearest" selectedKeys={[String(step)]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k !== undefined) setStep(Number(k)) }}>
            {ROUND_STEPS.map((s) => <SegmentedButtonItem key={s} id={String(s)}>{s}</SegmentedButtonItem>)}
          </SegmentedButton>
        </span>
        <SegmentedButton aria-label="Rounding" selectedKeys={[mode]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k === 'nearest' || k === 'up' || k === 'down') setMode(k) }}>
          <SegmentedButtonItem id="nearest">Nearest</SegmentedButtonItem>
          <SegmentedButtonItem id="up">Round up</SegmentedButtonItem>
          <SegmentedButtonItem id="down">Round down</SegmentedButtonItem>
        </SegmentedButton>
      </div>
      {byTotal ? <p className={styles.caption} data-testid="round-total-words">{totalWords}</p> : <>
      <p className={styles.caption}>{caption}</p>
      <div className={styles.preview} role="list" aria-label="Lines to round">
        {n === 0 ? <span className={styles.empty}>Nothing to round.</span> : plan.changes.map((c) => (
          <div key={c.id} className={styles.line} role="listitem">
            <span className={styles.name}>{c.name}</span>
            <span className={styles.from}>{money2(c.fromMinor)}</span>
            <span className={styles.arrow} aria-hidden>→</span>
            <span className={styles.to}>{money2(c.toMinor)}</span>
            <span className={styles.delta}>{c.toMinor > c.fromMinor ? '+' : '−'}{money2(Math.abs(c.toMinor - c.fromMinor))}</span>
          </div>
        ))}
      </div>
      </>}
    </Dialog>
  )
}
