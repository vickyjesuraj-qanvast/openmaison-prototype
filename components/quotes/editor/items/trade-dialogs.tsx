'use client'

import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { useState } from 'react'
import { Button, Switch } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { HelpLink } from '@/components/company/help-link'
import { filterNumeric, readNumber } from '@/lib/quotes/arith'
import {
  ALSO_STUDIO, ALSO_STUDIO_HELP, alreadyOnQuote, amountText, LUMP_AMOUNT_RULE, LUMP_LABEL, lineTakesIt, lumpHelp, lumpPricedHelp, lumpTitle, mergeTradeMessage,
  mergeTradeTitle, RENAME_TITLE, sameTrade, TRADE_NAME_LABEL, tradeIn, tradeNameProblem, cleanTradeName, tradeNameLimit, tradeNameCount, TRADE_NAME_MAX,
} from '@/lib/quotes/trade-bucket'
import itemStyles from './items-section.module.css'
import styles from './trade-dialogs.module.css'

/**
 * (RBI1 — Yash's INV-110 · 114 · 116, built in 2.0 on Vicky's word 2026-11-05; REG-5140…) The trade bucket's dialogs, on the house form dialog
 * (400, as Set a value and the name dialogs): a lump sum for a trade, Add trade (also for the studio), Rename trade with its merge question.
 */

/** (B4) Lump sum for “Painting”: an amount (a sum like =12000/4 too) and the line's label; Remove lump sum at the foot's start once it has one. */
export function LumpSumDialog({ open, trade, current, pricedOwn, busy = false, onClose, onSave, onRemove }: {
  open: boolean
  trade: string
  /** the lump sum already there — its unit price and its name */
  current: { amountMinor: number; name: string } | null
  /** the trade's lines with a price of their own — they print "Packaged" and leave the total */
  pricedOwn: number
  busy?: boolean
  onClose: () => void
  onSave: (amountMinor: number, name: string) => void
  onRemove?: () => void
}) {
  const [amount, setAmount] = useState('')
  const [name, setName] = useState(LUMP_LABEL)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setAmount(current ? amountText(current.amountMinor) : ''); setName(current?.name || LUMP_LABEL) } }   // render-phase adjust: every opening starts from the lump sum as it is
  const n = readNumber(amount.trim())
  const valid = amount.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 1_000_000_000
  const save = () => { if (valid && !busy) onSave(Math.round(n * 100), name.trim() || LUMP_LABEL) }
  return (
    <Dialog open={open} onClose={onClose} title={lumpTitle(trade)} width={400} size="form"
            footer={<>
              {current && onRemove ? <FootStart><Button variant="secondary" appearance="text" onPress={onRemove} isDisabled={busy} data-testid="lump-remove">Remove lump sum</Button></FootStart> : null}
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              <Button onPress={save} isDisabled={!valid || busy} data-testid="lump-save">Save</Button>
            </>}>
      <div data-testid="lump-dialog">
        <TextField label="Amount (S$)" value={amount} autoFocus inputMode="decimal" placeholder="A number, or a sum like =1200/4"
                   onChange={(v) => setAmount(filterNumeric(v, ','))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }}
                   helper={amount.trim() !== '' && !valid ? LUMP_AMOUNT_RULE : undefined} error={amount.trim() !== '' && !valid} />
        <p className={itemStyles.descHint} data-testid="lump-help">{lumpHelp(trade)}</p>
        <div className={styles.field}>
          <TextField label="Label" value={name} onChange={setName} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }} />
        </div>
        {pricedOwn > 0 ? <p className={itemStyles.descHint} data-testid="lump-priced">{lumpPricedHelp(pricedOwn)}</p> : null}
      </div>
    </Dialog>
  )
}

/**
 * (B6 — INV-114) Add trade, from the toolbar (View by: Trade) or a line's Trade cell: a name this quote already has says so under the field
 * as it is typed — from the toolbar Save waits (one name per trade, S44I — M14); from a line the line takes that one. An Owner or an Admin
 * also adds it to the studio's trades (Settings › Quotes & pricing › Trades) — on to start; anyone else adds it to this quote, as before.
 */
export function AddTradeDialog({ open, forLine, onQuote, studioTrades, runsStudio, onClose, onSave }: {
  open: boolean
  /** opened from a line's Trade cell — a name already here is the one the line takes */
  forLine: boolean
  /** the trades this quote shows (its buckets) */
  onQuote: readonly string[]
  studioTrades: readonly string[]
  runsStudio: boolean
  onClose: () => void
  /** the name to take (the quote's own spelling when it has it), and whether to add it to the studio's trades too */
  onSave: (name: string, alsoStudio: boolean) => void
}) {
  const [name, setName] = useState('')
  const [also, setAlso] = useState(true)
  const [tried, setTried] = useState(false)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setName(''); setAlso(true); setTried(false) } }
  const typed = cleanTradeName(name)
  const hit = typed ? tradeIn(onQuote, typed) : null
  const problem = tradeNameProblem(name)
  const waits = !typed || !!problem || (!!hit && !forLine)
  const listed = !!(hit && tradeIn(studioTrades, hit))
  const save = () => { setTried(true); if (!waits) onSave(hit ?? typed, runsStudio && also && !listed) }
  return (
    <Dialog open={open} onClose={onClose} title="Add trade" width={400} size="form"
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              <Button onPress={save} isDisabled={waits} data-testid="add-trade-save">Save</Button>
            </>}>
      <div data-testid="add-trade-dialog">
        <TextField label={TRADE_NAME_LABEL} required value={name} onChange={setName} autoFocus error={(tried || name.length > 0) && problem ? problem : undefined}
                   helper={hit && !problem ? (forLine ? lineTakesIt(hit) : alreadyOnQuote(hit)) : undefined}
                   onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }} />
        {runsStudio && !listed ? (
          <label className={styles.switchRow} data-testid="add-trade-studio">
            <span className={styles.switchText}><span>{ALSO_STUDIO}</span><span className={styles.switchHelp}>{ALSO_STUDIO_HELP}</span></span>
            <Switch size="sm" isSelected={also} onChange={setAlso} aria-label={ALSO_STUDIO} />
          </label>
        ) : null}
      </div>
    </Dialog>
  )
}

/**
 * (B7 — INV-116) Rename trade, on this quote. A trade the studio lists says where to rename it for every quote (a link for an Owner or an Admin,
 * who may). A name the quote already has asks first: the two become one.
 */
export function RenameTradeDialog({ open, trade, onQuote, listed, runsStudio, countOf, busy = false, onClose, onSave }: {
  open: boolean
  trade: string
  /** the trades this quote shows (its buckets) */
  onQuote: readonly string[]
  /** the studio lists the trade */
  listed: boolean
  runsStudio: boolean
  /** how many items the two trades hold together — the merge's question says it */
  countOf: (a: string, b: string) => number
  busy?: boolean
  onClose: () => void
  /** the new name, and the trade it merges into (its own spelling) when it is one the quote has */
  onSave: (to: string, into: string | null) => void
}) {
  const [name, setName] = useState(trade)
  const [merge, setMerge] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setName(trade); setMerge(null) } }
  const typed = cleanTradeName(name)
  const problem = tradeNameProblem(name, trade)   // (Cut 8 — rbi1-12) a trade already longer than 40 keeps its own length
  const limit = tradeNameLimit(trade)
  const same = typed === trade
  const waits = !typed || !!problem || same || busy
  const save = () => {
    if (waits) return
    const into = sameTrade(typed, trade) ? null : tradeIn(onQuote, typed, trade)
    if (into) setMerge(into); else onSave(typed, null)
  }
  const settings = `Settings › ${moduleLabel('quotes')} › Trades`
  return (
    <>
      <Dialog open={open} onClose={onClose} title={RENAME_TITLE} width={400} size="form"
              footer={<>
                <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
                <Button onPress={save} isDisabled={waits} data-testid="rename-trade-save">Save</Button>
              </>}>
        <div data-testid="rename-trade-dialog">
          {/* (Cut 8 — rbi1-12) a name longer than 40 shows its count against its own length; never cut short */}
          <TextField label={TRADE_NAME_LABEL} required value={name} onChange={setName} autoFocus error={problem ?? undefined}
                     helper={!problem && limit > TRADE_NAME_MAX ? tradeNameCount(name, limit) : undefined}
                     onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }} />
          {listed ? (
            <p className={itemStyles.descHint} data-testid="rename-trade-help">
              {'This renames it on this quote. To rename it for every quote, use '}
              {runsStudio ? <HelpLink href="/settings?section=quotes#trades" testId="rename-trade-settings">{settings}</HelpLink> : settings}
              {'.'}
            </p>
          ) : null}
        </div>
      </Dialog>
      <ConfirmDialog open={!!merge} nested tone="primary" title={merge ? mergeTradeTitle(merge) : ''} message={merge ? mergeTradeMessage(trade, merge, countOf(trade, merge)) : undefined}
                     confirmLabel="Merge" confirmTestId="merge-trade" confirmDisabled={busy}
                     onConfirm={() => { const into = merge; setMerge(null); if (into) onSave(into, into) }} onCancel={() => setMerge(null)} />
    </>
  )
}
