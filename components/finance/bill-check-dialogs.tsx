'use client'

import { useState } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { displayDate, possessive } from '@/lib/format'
import { money2 } from '@/lib/quotes/math'
import { CHECK_NOTE_MAX, type BillCheck } from '@/lib/finance/bill-check'
import type { BillView } from '@/lib/finance/costs'
import money from '@/components/projects/money/money.module.css'
import fin from './finance.module.css'

/*
 * (UAT round 4 — rows 561 · 361, his pick 2026-11-01, as recommended) A supplier bill's check, its two dialogs on the house Dialog (a sheet on a
 * phone):
 *  - **Ask to check** — one bill (its ⋮ and its panel: who checks it, the project's person in charge by default, and a note), or the central page's
 *    checklist (Finance › Money out › Supplier bills › Ask for checks): every bill not checked yet and nothing paid on, each ticked and going to
 *    its own project's person in charge — anyone on the project picked in its row.
 *  - **Check the bill** — for the member asked: the amount as it should be (the bill's own, to start), a remark, and Checked or Not right (a
 *    remark then, for whoever asked). The bill's file opens from it.
 * Invented copy throughout (register REG-4458…).
 */
export type CheckCandidate = { bill: BillView; vendor: string; project: string; checkers: { id: string; name: string }[]; preset: string | null }


export function AskCheckDialog({ open, candidates, single, busy, onClose, onSave }: {
  open: boolean
  /** The bills to ask about, each with who may check it and who checks it by default. */
  candidates: CheckCandidate[]
  /** One bill from its ⋮ or panel — a picker, no checklist. */
  single: boolean
  busy: boolean
  onClose: () => void
  onSave: (o: { asks: { billId: string; memberId: string }[]; note: string | null }) => void
}) {
  const [picked, setPicked] = useState<Record<string, string | null>>({})
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setPicked(Object.fromEntries(candidates.map((c) => [c.bill.id, c.preset ?? c.checkers[0]?.id ?? null])))
      setTicked(new Set(candidates.filter((c) => c.checkers.length).map((c) => c.bill.id)))
      setNote(''); setTried(false)
    }
  }
  const nameIn = (c: CheckCandidate, id: string | null) => c.checkers.find((m) => m.id === id)?.name ?? ''
  const asks = candidates.filter((c) => (single || ticked.has(c.bill.id)) && picked[c.bill.id]).map((c) => ({ billId: c.bill.id, memberId: picked[c.bill.id]! }))
  const one = single ? candidates[0] ?? null : null
  const oneName = one ? nameIn(one, picked[one.bill.id] ?? null) : ''
  const why = !asks.length ? (single ? 'Pick who checks it' : 'Tick a bill to send') : undefined
  const save = () => { setTried(true); if (why) return; onSave({ asks, note: note.trim() || null }) }
  const label = single ? (oneName ? `Ask ${oneName}` : 'Ask') : `Send ${asks.length || ''} ${asks.length === 1 ? 'bill' : 'bills'} to check`.replace('  ', ' ')
  return (
    <Dialog open={open} onClose={onClose} title={single ? 'Ask to check the bill' : 'Ask for checks'} size="form" width={single ? 600 : 800}
            subtitle={single ? 'They check the amount, change it if it’s wrong and add a remark — then say it’s checked or not right. It’s paid after that.'
              : 'Each bill goes to the person in charge of its project — pick someone else in its row. They check the amount, change it if it’s wrong and add a remark.'}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button><Button onPress={save} isDisabled={busy} data-testid="bill-check-ask-save">{busy ? 'Sending…' : label}</Button></>}>
      <div className={money.fields} data-testid="bill-check-ask-dialog">
        {one ? (
          <>
            <div className={money.stack}>
              <span className={money.text}>{one.vendor} · {one.bill.reference} · {money2(one.bill.totalMinor)}</span>
              <span className={money.sub}>{one.project}</span>
            </div>
            {one.checkers.length
              ? <TextField label="Who checks it" mode="select" options={one.checkers.map((m) => m.name)} value={oneName} onChange={(v) => setPicked((p) => ({ ...p, [one.bill.id]: one.checkers.find((m) => m.name === v)?.id ?? null }))}
                           required error={tried ? why : undefined} helper={one.preset && picked[one.bill.id] === one.preset ? 'The project’s person in charge' : undefined} inputProps={{ 'data-testid': 'bill-check-who' } as never} />
              : <p className={money.sub} data-testid="bill-check-nobody">Nobody else works on this project — add a member to it first.</p>}
          </>
        ) : (
          <ul className={fin.checkList} data-testid="bill-check-list">
            {candidates.map((c) => {
              const on = ticked.has(c.bill.id)
              const none = !c.checkers.length
              return (
                <li key={c.bill.id} className={fin.checkRow} data-bill-check={c.bill.id} data-off={none || undefined}>
                  <Checkbox isSelected={on && !none} isDisabled={none} onChange={(v: boolean) => setTicked((s) => { const n = new Set(s); if (v) n.add(c.bill.id); else n.delete(c.bill.id); return n })}
                            aria-label={`${c.vendor} · ${c.bill.reference}`} />
                  <span className={fin.checkWords}>
                    <span className={fin.pickName}>{c.vendor} · {c.bill.reference}</span>
                    <span className={fin.pickMeta}>{none ? 'Nobody else works on this project' : c.project}</span>
                  </span>
                  <span className={fin.pickAmt}>{money2(c.bill.totalMinor)}</span>
                  {none ? <span /> : <TextField label={`Who checks ${c.bill.reference}`} hideLabel size="s" mode="select" options={c.checkers.map((m) => m.name)} value={nameIn(c, picked[c.bill.id] ?? null)} disabled={!on}
                                               onChange={(v) => setPicked((p) => ({ ...p, [c.bill.id]: c.checkers.find((m) => m.name === v)?.id ?? null }))} className={fin.checkWho} />}
                </li>
              )
            })}
            {tried && why ? <li className={fin.checkError} role="alert">{why}</li> : null}
          </ul>
        )}
        <div data-testid="bill-check-note">
          <TextField label={single && oneName ? `A note for ${oneName} (optional)` : 'A note for them (optional)'} value={note} onChange={setNote} maxLength={CHECK_NOTE_MAX} multiline={2}
                     helper="What to look at — “the tile count looks high”" />
        </div>
      </div>
    </Dialog>
  )
}

export function CheckBillDialog({ open, bill, check, vendor, asker, busy, onOpenFile, onClose, onAnswer }: {
  open: boolean; bill: BillView | null; check: BillCheck | null; vendor: string
  /** whoever asked, by name */ asker: string
  busy: boolean
  onOpenFile?: (() => void) | null
  onClose: () => void
  onAnswer: (o: { answer: 'checked' | 'not_right'; totalMinor: number; remark: string | null }) => void
}) {
  const [amount, setAmount] = useState('')
  const [remark, setRemark] = useState('')
  const [tried, setTried] = useState<'checked' | 'not_right' | null>(null)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) { setWasOpen(open); if (open && bill) { setAmount((bill.totalMinor / 100).toFixed(2)); setRemark(''); setTried(null) } }
  const minor = Math.round(Number(amount.replace(/,/g, '')) * 100)
  const amountWhy = amount.trim() === '' || !(minor > 0) ? 'Enter the bill’s total' : undefined
  const remarkWhy = tried === 'not_right' && !remark.trim() ? 'Say what isn’t right' : undefined
  const changed = !!bill && !amountWhy && minor !== bill.totalMinor
  const answer = (a: 'checked' | 'not_right') => {
    setTried(a)
    if (amountWhy || (a === 'not_right' && !remark.trim())) return
    onAnswer({ answer: a, totalMinor: minor, remark: remark.trim() || null })
  }
  const asked = check ? `${asker} asked on ${displayDate(new Date(check.askedAt))}${check.note ? `: “${check.note}”` : ''}` : undefined
  return (
    <Dialog open={open} onClose={onClose} title={bill ? `Check ${possessive(vendor)} bill ${bill.reference}` : 'Check the bill'} size="form" width={600} subtitle={asked}
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button>
              <Button variant="secondary" appearance="outlined" onPress={() => answer('not_right')} isDisabled={busy} data-testid="bill-check-not-right">Not right</Button>
              <Button onPress={() => answer('checked')} isDisabled={busy} data-testid="bill-check-checked">{busy ? 'Saving…' : 'Checked'}</Button>
            </>}>
      <div className={money.fields} data-testid="bill-check-dialog">
        {bill ? (
          <div className={money.stack}>
            <span className={money.text}>{vendor} · {bill.reference} · issued {displayDate(new Date(bill.issuedOn))}</span>
            <span className={money.sub}>{money2(bill.totalMinor)} on the bill{bill.gstMinor ? `, GST ${money2(bill.gstMinor)} inside` : ''}{bill.lines.length ? ` · ${bill.lines.length} line${bill.lines.length === 1 ? '' : 's'}` : ''}</span>
          </div>
        ) : null}
        {onOpenFile ? <span><Button appearance="text" onPress={onOpenFile} data-testid="bill-check-file">Open the bill’s file</Button></span> : null}
        <TextField label="The amount, as it should be (S$)" value={amount} numeric="money" onChange={setAmount} required error={tried ? amountWhy : undefined}
                   helper={changed && bill ? `Was ${money2(bill.totalMinor)} — the bill keeps it on its record` : 'Change it only if the bill is wrong'} inputProps={{ 'data-testid': 'bill-check-amount' } as never} />
        <div data-testid="bill-check-remark">
          <TextField label={`Remark for ${asker}`} value={remark} onChange={setRemark} maxLength={CHECK_NOTE_MAX} multiline={3} error={remarkWhy}
                     helper={tried === 'not_right' ? undefined : 'Needed when it isn’t right'} />
        </div>
      </div>
    </Dialog>
  )
}
