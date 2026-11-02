'use client'

import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { MetaChip } from '@/components/om/meta-chip'
import { Tooltip } from '@/components/om/tooltip'
import { displayDate, displayTime } from '@/lib/format'
import type { CountersignView } from '@/lib/contracts/countersign-server'
import bar from '@/components/quotes/editor/template-bar.module.css'

/**
 * (UAT round 2026-11-01, rows 621 · 623 — the proposal's drawing) The editor's line while a paper waits for the studio's countersign: "Ryan
 * D'Souza signed this quote on 12 Aug 2026 at 2:30 pm. Countersign it to send Ryan the signed copy." with Countersign — the house banner (the
 * sent banner's own stylesheet, one rule for every bar under the editor's head). Once done it says who countersigned and when. A member the
 * rule doesn't name reads who it waits on; the press still opens the dialog, which says why. *(invented copy)*
 */
export function CountersignBar({ view, noun, onCountersign }: { view: CountersignView; noun: string; onCountersign: () => void }) {
  if (view.done && !view.waiting) {
    const at = new Date(view.done.at)
    return (
      <div className={bar.banner} role="status" data-testid="countersign-bar" data-state="done" data-tone="sent">
        <span className={bar.bannerIcon}><Icon name="signature" size={20} weight={300} /></span>
        <span className={bar.bannerText}><b>{view.done.name}</b> countersigned this {noun} on {displayDate(at)} at {displayTime(at)} — the signed copy is in Files › Contract &amp; VOs.</span>
      </div>
    )
  }
  const at = view.client.at ? new Date(view.client.at) : null
  const waitsOn = view.rule.who === 'preparer' && view.preparerName ? view.preparerName : 'an Owner or an Admin'
  return (
    <div className={bar.banner} role="status" data-testid="countersign-bar" data-state="waiting" data-tone="sent">
      <span className={bar.bannerIcon}><Icon name="signature" size={20} weight={300} /></span>
      <span className={bar.bannerText}>
        <b>{view.client.name}</b> {view.client.word} this {noun}{at ? ` on ${displayDate(at)} at ${displayTime(at)}` : ''}. {view.mine || view.me.may ? `Countersign it to send ${view.client.first} the signed copy.` : `It waits for ${waitsOn} to countersign it.`}
      </span>
      <span className={bar.bannerActions}>
        <Button onPress={onCountersign} data-testid="countersign-open">Countersign</Button>
      </span>
    </div>
  )
}

/** The "To countersign" chip beside a status — a chip, never a status (answer e). */
export function ToCountersignChip({ waitsOn }: { waitsOn?: string | null }) {
  const chip = <span data-testid="to-countersign"><MetaChip color="yellow" kind="fact">To countersign</MetaChip></span>
  return waitsOn ? <Tooltip label={`The client signed first — it waits for ${waitsOn} to countersign it`}><span tabIndex={0}>{chip}</span></Tooltip> : chip
}
