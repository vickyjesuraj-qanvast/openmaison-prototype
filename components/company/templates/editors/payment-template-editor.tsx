'use client'

import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { MetaChip } from '@/components/om/meta-chip'
import { paymentScheduleName } from '@/lib/templates/payment-name'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { useSnackbar } from '@/components/om/snackbar'
import { PageReveal } from '@/components/shell/page-reveal'
import { LibraryEditorGhost } from './library-editor-ghost'
import { MaisonFab } from '@/components/shell/maison-fab'
import { MaisonAiSheet } from '@/components/shell/maison-ai'
import type { MaisonSuggestion } from '@/lib/maison-ai'
import { DropdownDivider, DropdownItem } from '@/components/leads/dropdown'
import { savedLabel } from '@/lib/contracts/model'
import { DEFAULT_SPLIT_ID, isFixedRow, paymentAmounts, ruleWords, splitWord, sumPct, type SplitBasis, type SplitRow, type SplitRule } from '@/lib/quotes/payments'
import { Chips } from '@/components/om/chips'
import { ReadOnlyScope } from '@/components/om/read-only'
import { ReadOnlyNote } from '@/components/company/read-only-note'
import { MSG } from '@/lib/forms'
import type { PaymentTemplateEditorData } from '@/lib/company/payment-templates'
import { deletePaymentTemplate, duplicatePaymentTemplate, savePaymentTemplate } from '@/app/company/payment-templates-actions'
import { LibraryHeader } from '../library-header'
import { isRefusal } from '@/lib/company/template-rules'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import page from '@/components/contracts/editor/contract-editor.module.css'
import styles from './library-editor.module.css'
import { orThrow } from '@/lib/company/template-rules'   // (S45C) a refused action's rule becomes the caller's "Couldn’t …"

const AUTOSAVE_MS = 600
const fmtPct = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100))

/**
 * The payment template editor (REG-538): the split's milestones — name · description · share · when it falls due (the first is
 * due on approval, the rest are estimated across the renovation, as the Payment Schedule does) — with a total row that says
 * when the shares stop adding up to 100. Header: "Company / Templates / Payments" · Done · kebab (Duplicate · Delete).
 */
export function PaymentTemplateEditor({ data, from }: { data: PaymentTemplateEditorData; from?: string }) {
  const { template, now, readOnly, setsRule, feeFirst } = data
  const router = useRouter()
  const snackbar = useSnackbar()
  const isDefault = template.id === DEFAULT_SPLIT_ID
  /* (the calm UI build 2026-10-27, W-509) the seeded default reads "10/30/30/30"; its stored name is only written once someone renames it */
  const [name, setName] = useState(paymentScheduleName(template.id, template.name))
  const named = useRef(false)
  const [rows, setRows] = useState<SplitRow[]>(template.rows.length ? template.rows : [{ name: 'Deposit', description: 'Upon signing', pct: 50 }, { name: 'Completion', description: 'Handover', pct: 50 }])
  const [draftPct, setDraftPct] = useState<{ i: number; text: string } | null>(null)
  const [updatedAt, setUpdatedAt] = useState(template.updatedAt.getTime())
  const [clock, setClock] = useState(now)
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 30_000); return () => clearInterval(t) }, [])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  /* (UAT round 2026-11-01, row 414) "Use it when the quote's total is under S$ X" — the amount, and what it is measured on, picked here: no
     basis is assumed, and a rule without one is not used (it waits, and says so). An Owner's or an Admin's to set. */
  const [rule, setRule] = useState<{ on: boolean; amount: string; basis: SplitBasis | null }>(() => ({ on: !!template.rule, amount: template.rule ? String(Math.round(template.rule.underMinor / 100)) : '', basis: template.rule?.basis ?? null }))
  const ruleMinor = Math.round(Number(rule.amount.replace(/,/g, '')) * 100)
  const ruleOut: SplitRule | null | undefined = !rule.on ? null : Number.isFinite(ruleMinor) && ruleMinor > 0 && rule.basis ? { underMinor: ruleMinor, basis: rule.basis } : undefined   // undefined: not complete — the stored rule stays
  const [ruleTouched, setRuleTouched] = useState(false)
  const dirty = useRef(false)
  const latest = useRef<{ name: string; rows: SplitRow[]; rule?: SplitRule | null }>({ name, rows })
  useEffect(() => { latest.current = { name: named.current ? name : template.name, rows, ...(setsRule && ruleTouched && ruleOut !== undefined ? { rule: ruleOut } : {}) } })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    if (!dirty.current) return
    dirty.current = false
    try { setUpdatedAt(await orThrow(savePaymentTemplate(template.id, latest.current))) } catch { snackbar({ message: 'Couldn’t save the template — please try again' }) }
  }, [template.id, snackbar])
  const flushRef = useRef(flush); useEffect(() => { flushRef.current = flush })
  const queue = useCallback(() => { dirty.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void flushRef.current() }, AUTOSAVE_MS) }, [])
  useEffect(() => () => { void flushRef.current() }, [])
  /* (pending calls 2026-11-03 — card p1-c7, his "As recommended"; reverses REG-1563's "a template holds shares only") The first payment takes
     the quote's own "Bill {payment} as  % · S$" (MI-021): S$ makes its Share a Fixed fee (S$) and the others share what it leaves — 20/40/40
     becomes the fee + 50/50 — and % puts the shares back as they were. Offered while Settings › Finance › Invoices lets a schedule open with
     a fee, or while the template holds one (the record wins). A fee not typed yet is not saved: the stored split stays as it was. */
  const [feeOn, setFeeOn] = useState(() => isFixedRow(rows[0] ?? {}, 0))
  const feeWords = (minor: number) => (minor / 100).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const [feeText, setFeeText] = useState(() => (rows[0]?.fixedMinor ? feeWords(rows[0].fixedMinor) : ''))
  const sharesBefore = useRef<number[] | null>(null)
  const feeMinor = Math.round(Number(feeText.replace(/,/g, '')) * 100)
  const feeReady = !feeOn || (Number.isFinite(feeMinor) && feeMinor > 0)
  const offersFee = rows.length > 1 && (feeFirst || feeOn)
  const setFee = (on: boolean) => {
    if (on === feeOn || readOnly) return
    if (on) {
      sharesBefore.current = rows.map((r) => r.pct)
      const rest = rows.slice(1).map((r) => r.pct), sum = rest.reduce((a, b) => a + b, 0)
      const shares = rest.map((p) => Math.round((sum > 0 ? (p / sum) * 100 : 100 / rest.length) * 100) / 100)
      if (shares.length) shares[shares.length - 1] = Math.round((100 - shares.slice(0, -1).reduce((a, b) => a + b, 0)) * 100) / 100
      setFeeOn(true)
      setRows((rs) => rs.map((r, k) => (k === 0 ? { ...r, pct: 0, fixedMinor: feeReady && feeMinor > 0 ? feeMinor : null } : { ...r, pct: shares[k - 1] ?? r.pct })))
      if (feeText && feeMinor > 0) queue()
    } else {
      const was = sharesBefore.current
      setFeeOn(false)
      setRows((rs) => rs.map((r, k) => ({ ...r, pct: was && was.length === rs.length ? was[k]! : k === 0 ? 0 : r.pct, fixedMinor: null, fixedLabel: null })))
      queue()
    }
  }
  const typeFee = (v: string) => {
    setFeeText(v)
    const n = Math.round(Number(v.replace(/,/g, '')) * 100)
    if (v.trim() !== '' && Number.isFinite(n) && n > 0) { setRows((rs) => rs.map((r, k) => (k === 0 ? { ...r, pct: 0, fixedMinor: n } : r))); queue() }
  }
  const patch = (i: number, p: Partial<SplitRow>) => { setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r))); if (feeReady) queue() }
  const remove = (i: number) => {
    /* (card p1-c7) a fee is the first payment's alone and leaves the rest to share — removing it, or the last payment it leaves, puts shares back */
    if (feeOn && (i === 0 || rows.length <= 2)) { setFeeOn(false); setRows((rs) => rs.filter((_, k) => k !== i).map((r) => ({ ...r, fixedMinor: null, fixedLabel: null }))); queue(); return }
    setRows((rs) => rs.filter((_, k) => k !== i)); queue()
  }
  const add = () => { setRows((rs) => [...rs, { name: 'New payment', description: null, pct: 0 }]); queue() }
  const changeRule = (p: Partial<typeof rule>) => { setRuleTouched(true); setRule((r) => ({ ...r, ...p })); queue() }
  const total = sumPct(rows)
  const over = total > 100.005, under = total < 99.995
  const backHref = from ?? '/company/templates/payments'
  const close = () => { void flushRef.current(); router.push(backHref) }

  /* (pending modules S10 — card held:maison-ai, "eight editors open an empty Maison AI sheet") The split's Maison AI, by rule from the page:
     whether the shares add up — and, when they don't, the fix shown first with one button (the last milestone takes the difference; Undo puts
     it back) —, what a S$100,000 quote asks at each step, and where the split is a default. *(invented copy: the answers' titles and lines)* */
  const aiFabRef = useRef<HTMLSpanElement>(null)
  const EXAMPLE = 100_000
  const shareRows = rows.map((r, i) => ({ id: `m-${i}`, label: `${r.name || `Payment ${i + 1}`} · ${fmtPct(r.pct)}%`, meta: i === 0 ? 'On signing' : r.description ?? 'Estimated', share: Math.max(0, Math.min(1, r.pct / 100)) }))
  const last = rows[rows.length - 1]
  const diff = Math.round((100 - total) * 100) / 100
  const maison: MaisonSuggestion[] = [
    (over || under) && !readOnly   /* (UAT rows 554 · 642) a split the lock keeps is read, never fixed from here */
      ? { label: 'Does the split add up?', propose: () => Promise.resolve(!last || last.pct + diff < 0
          ? { title: `It comes to ${fmtPct(total)}%`, text: `${over ? 'Over' : 'Short of'} 100% by ${fmtPct(Math.abs(diff))}% — change the shares so they add up to the quote.`, rows: shareRows }
          : { title: `It comes to ${fmtPct(total)}%`, text: `${over ? `${fmtPct(-diff)}% over` : `${fmtPct(diff)}% short`} — ${last.name || 'the last payment'} can take the difference, so the schedule closes the quote exactly.`,
              lines: [`${last.name || 'The last payment'}: ${fmtPct(last.pct)}% → ${fmtPct(last.pct + diff)}%`, 'Undo puts it back'], confirm: `Make it ${fmtPct(last.pct + diff)}%`,
              run: async () => {
                const was = rows
                setRows((rs) => rs.map((r, k) => (k === rs.length - 1 ? { ...r, pct: Math.round((r.pct + diff) * 100) / 100 } : r))); queue()
                snackbar({ message: `${last.name || 'The last payment'} is ${fmtPct(last.pct + diff)}% — the split adds up to 100%`, actionLabel: 'Undo', onAction: () => { setRows(was); queue() } })
                return true
              } }) }
      : { label: 'Does the split add up?', answer: over || under ? { title: `It comes to ${fmtPct(total)}%`, text: `${over ? 'Over' : 'Short of'} 100% by ${fmtPct(Math.abs(diff))}%.`, rows: shareRows } : { title: 'It adds up to 100%', text: 'The schedule closes the quote exactly.', rows: shareRows } },
    { label: 'What a S$100,000 quote asks at each step', answer: { title: 'On a S$100,000 quote', text: 'Each payment’s share of the total — the first on signing, the rest across the renovation.',
      /* (card p1-c7) a fixed fee first bills its amount and the shares split what it leaves — the quote's own rule (`paymentAmounts`) */
      rows: rows.map((r, i) => { const a = (paymentAmounts(rows, EXAMPLE * 100)[i] ?? 0) / 100; const fee = isFixedRow(r, i); return { id: `x-${i}`, label: `${r.name || `Payment ${i + 1}`} · S$${Math.round(a).toLocaleString('en-SG')}`, meta: `${fee ? 'Fixed fee' : `${fmtPct(r.pct)}%`} · ${i === 0 ? 'on signing' : (r.description ?? 'estimated').toLowerCase()}`, share: Math.max(0, Math.min(1, a / EXAMPLE)) } }) } },
    { label: 'Where is it used?', answer: { title: isDefault ? 'The studio’s default split' : template.usedBy ? `The default on ${template.usedBy === 1 ? '1 quote template' : `${template.usedBy} quote templates`}` : 'Not a default yet',
      text: isDefault ? 'A quote whose template names no split starts with this one.' : template.usedBy ? 'New quotes from them start with this split. Quotes already on it keep their schedule when you change it.' : 'Pick it on a quote template’s Quote settings tab and new quotes from it start with this split.'   /* (the calm UI build 2026-10-27, W-274) the tab is "Quote settings" */ } },
  ]

  return (
    <PageReveal skeleton={<LibraryEditorGhost kind="payments" />}>
      <div className={page.page} data-testid="payment-template-editor">
        <LibraryHeader crumbs={[{ label: 'Settings', href: '/company/profile' }, { label: 'Templates', href: '/company/templates/quotes' }, { label: 'Payment schedules', href: '/company/templates/payments' }]} title={name.trim() || 'Untitled split'}
                       /* (the close-out round 2026-10-31, C-123 · 4-17) the name once, renamed in the header — the second row that repeated it is gone.
                          Typing the seeded default's shown name back ("10/30/30/30") leaves its stored name as it was (W-509) */
                       titleEdit={readOnly ? undefined : { value: name, label: 'Split name', placeholder: 'Split name', maxLength: 80, onDone: () => { void flushRef.current() },
                                    onChange: (v) => { named.current = v !== paymentScheduleName(template.id, template.name); setName(v); queue() } }}
                       /* (the restore 2026-10-31, R-231 · R-232) the header's tags as before the calm build — the split, Studio default, where it is a default —
                          and the old name row's count (its "n milestones · split" note; the close-out round took that row, REG-3438) as a tag before them */
                       chips={<><MetaChip kind="fact">{rows.length} {rows.length === 1 ? 'payment' : 'payments'}</MetaChip><MetaChip kind="fact">{splitWord(rows)}</MetaChip>{isDefault ? <MetaChip kind="fact">Studio default</MetaChip> : null}{template.usedBy ? <MetaChip kind="fact">Default on {template.usedBy} quote {template.usedBy === 1 ? 'template' : 'templates'}</MetaChip> : null}</>}
                       savedLabel={savedLabel(updatedAt, clock)} primary={{ label: 'Done', onPress: close }} primaryCloses
                       menu={<>
                         <DropdownItem onSelect={() => { void flushRef.current().then(() => duplicatePaymentTemplate(template.id)).then((id) => { snackbar({ message: 'Template duplicated' }); router.push(`/templates/payments/${id}${from ? `?from=${encodeURIComponent(from)}` : ''}`) }, () => snackbar({ message: 'Couldn’t duplicate the template — please try again' })) }}>Duplicate</DropdownItem>
                         <DropdownDivider />
                         <DropdownItem tone="danger" disabled={isDefault} help={isDefault ? 'The studio default cannot be deleted' : undefined} onSelect={() => setDeleteOpen(true)}>Delete</DropdownItem>   {/* (REG-728) the reason in the row */}
                       </>} onClose={close} />
        <div className={styles.body}>
          {/* (UAT round 2026-11-01, rows 554 · 642) while the studio locks the schedule, its own splits are an Owner's or an Admin's to change */}
          {readOnly ? <div className={styles.lockNote}><ReadOnlyNote text={`${readOnly}. Duplicate it to make your own.`} /></div> : null}
          <ReadOnlyScope readOnly={!!readOnly}>
          <div className={styles.card}>
            <div className={styles.cardHead}><span className={styles.cardTitle}>Payments</span><span className={styles.cardHelp}>{offersFee ? 'Shares of the quote’s total — or a fixed fee first, then shares of what it leaves.' : 'Shares of the quote’s total. The first is due on signing; the rest are estimated across the renovation.'}</span></div>
            <div className={styles.cardBody}>
              <span className={styles.bar} aria-hidden>{rows.map((r, i) => <span key={i} className={styles.seg} style={{ flex: `${i === 0 && feeOn ? 12 : Math.max(r.pct, 1)} 0 0` }} />)}</span>   {/* (card p1-c7) the fee a short step before the shares */}
              <div className={styles.milestones} role="table" aria-label="Payments" data-fee={feeOn || undefined}>
                <span className={styles.mHead} /><span className={styles.mHead}>Payment</span><span className={styles.mHead}>Description</span><span className={styles.mHead}>Share</span><span className={styles.mHead}>Due</span><span className={styles.mHead} />
                {rows.map((r, i) => (
                  <div key={i} className={styles.mRow} role="row" data-testid="milestone-row">
                    <span className={styles.stepNo}>{i + 1}</span>
                    {/* (the close-out round 2026-10-31, C-123 · 4-17) a cell under its column's head draws no label of its own (`hideLabel`) — its name stays */}
                    {i === 0 && offersFee ? (
                      /* (card p1-c7) the quote's own words and chips (REG-1563): "Bill Deposit as  % · S$" */
                      <div className={styles.feeCell}>
                        <TextField label="Payment" hideLabel size="s" value={r.name} onChange={(v) => patch(i, { name: v })} />
                        <span className={styles.feeRow}>Bill {r.name.trim() || 'it'} as<Chips className={styles.feeChips} label={`Bill ${r.name.trim() || 'the first payment'} as`} testId="template-fee-switch" value={feeOn ? 'fixed' : 'pct'} onChange={(v) => setFee(v === 'fixed')} disabled={!!readOnly}
                                options={[{ value: 'pct', label: '%' }, { value: 'fixed', label: 'S$', disabled: !feeFirst && !feeOn }]} /></span>
                      </div>
                    ) : <TextField label="Payment" hideLabel size="s" value={r.name} onChange={(v) => patch(i, { name: v })} />}
                    <TextField label="Description" hideLabel size="s" value={r.description ?? ''} onChange={(v) => patch(i, { description: v || null })} />
                    {i === 0 && feeOn ? (
                      <TextField label="Fixed fee (S$)" size="s" numeric="money" maxLength={14} value={feeText} onChange={typeFee} inputProps={{ "data-testid": "template-fee" } as InputHTMLAttributes<HTMLInputElement>}
                                 error={!feeReady && feeText !== '' ? MSG.required : undefined}
                                 onBlur={() => { if (feeMinor > 0) setFeeText(feeWords(feeMinor)) }} />
                    ) : (
                    <TextField label="Share (%)" hideLabel size="s" numeric="amount" maxLength={6} value={draftPct?.i === i ? draftPct.text : fmtPct(r.pct)}
                               onChange={(v) => { setDraftPct({ i, text: v }); const n = Number(v); if (v.trim() !== '' && Number.isFinite(n)) patch(i, { pct: Math.max(0, Math.min(100, n)) }) }}
                               onBlur={() => setDraftPct(null)} />
                    )}
                    <span className={styles.mDue}>{i === 0 ? 'On signing' : 'Estimated'}</span>
                    {readOnly ? <span /> : <Tooltip label="Remove"><IconButton icon="delete" label={`Remove ${r.name}`} onClick={() => remove(i)} /></Tooltip>}   {/* (UAT rows 554 · 642) read-only hides the remove, as the house scope hides its actions */}
                  </div>
                ))}
                <span /><span className={styles.mTotal}>Total</span><span className={styles.mTotalPct} data-over={over || undefined} data-under={under || undefined} data-testid="template-total-pct">{feeOn ? `Fee + ${fmtPct(total)}%` : `${fmtPct(total)}%`}</span>
                <span className={styles.mTotalNote} data-over={over || undefined}>{over ? `${fmtPct(total - 100)}% over — the schedule would ask for more than the quote` : under ? `${fmtPct(100 - total)}% short — the last payment will not close the quote` : feeOn ? 'The fee, then the rest of the quote' : 'Adds up to the quote'}</span>
              </div>
              {readOnly ? null : <Button variant="secondary" appearance="outlined" className={styles.addRow} iconStart={<Icon name="add" size={20} />} onPress={add}>Add a payment</Button>}
            </div>
          </div>
          </ReadOnlyScope>
          {/* (UAT round 2026-11-01, row 414) When it's used: "under S$ X", before or with GST — the studio's rule, said plainly (invented copy) */}
          <div className={styles.card} data-testid="split-rule">
            <div className={styles.cardHead}><span className={styles.cardTitle}>When it’s used</span><span className={styles.cardHelp}>Picked by the quote’s total</span></div>
            <div className={styles.cardBody}>
              {setsRule ? (
                <>
                  <label className={styles.switchRow}><Switch size="sm" isSelected={rule.on} onChange={(v: boolean) => changeRule({ on: v })} aria-label="Use it for quotes under an amount" /><span>Use it for quotes under an amount</span></label>
                  {rule.on ? (
                    <div className={styles.ruleFields}>
                      <TextField label="Quote total under (S$)" required numeric="amount" maxLength={11} value={rule.amount} onChange={(v) => changeRule({ amount: v })} error={ruleTouched && !(ruleMinor > 0) ? MSG.required : undefined} />
                      <Chips label="Measured" testId="split-rule-basis" value={rule.basis} onChange={(v) => changeRule({ basis: v === 'gross' ? 'gross' : 'net' })}
                             options={[{ value: 'net', label: 'Before GST' }, { value: 'gross', label: 'With GST' }]} />
                    </div>
                  ) : null}
                  <span className={styles.note} data-testid="split-rule-line" data-waiting={rule.on && ruleOut === undefined ? '' : undefined}>
                    {!rule.on ? 'Not used on its own — a quote takes it when someone picks it.' : ruleOut ? `Used for quotes ${ruleWords(ruleOut)}.` : !rule.basis ? 'Pick whether the amount is before or with GST — the rule isn’t used until you do.' : 'Type the amount — the rule isn’t used until you do.'}
                  </span>
                  {rule.on ? <span className={styles.note}>A new quote under the amount starts on this schedule; a quote whose total crosses it moves to or from it, and says so with Undo. A schedule someone changed by hand stays as it is.</span> : null}
                </>
              ) : (
                <>
                  <ReadOnlyNote text="Only an Owner or an Admin sets when a payment schedule is used." />
                  <span className={styles.note} data-testid="split-rule-line">{template.rule ? `Used for quotes ${ruleWords(template.rule)}.` : 'Not used on its own — a quote takes it when someone picks it.'}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <ConfirmDialog open={deleteOpen} title={`Delete ${name.trim() || 'this split'}?`} confirmLabel="Delete" tone="danger"
                       message={template.usedBy ? `${template.usedBy} quote ${template.usedBy === 1 ? 'template names' : 'templates name'} it — new quotes from them fall back to the studio default. Quotes already on this split keep their schedule.` : 'Quotes already on this split keep their schedule. You can restore it from Deleted templates.'}
                       onCancel={() => setDeleteOpen(false)} onConfirm={() => { setDeleteOpen(false); void deletePaymentTemplate(template.id).then((r) => { if (isRefusal(r)) { snackbar({ message: couldnt('delete the template', refusalOf(r.error)) }); return } snackbar({ message: 'Template deleted' }); router.push('/company/templates/payments') }, () => snackbar({ message: 'Couldn’t delete the template — please try again' })) }} />
        <MaisonAiSheet open={aiOpen} suggestions={maison} onClose={() => setAiOpen(false)} anchorRef={aiFabRef} />   {/* (pending modules S10) the shell's one sheet; the FAB's own press toggles it (REG-153) */}
        <span ref={aiFabRef} style={{ display: 'contents' }}><MaisonFab onPress={() => setAiOpen((o) => !o)} /></span>
      </div>
    </PageReveal>
  )
}
