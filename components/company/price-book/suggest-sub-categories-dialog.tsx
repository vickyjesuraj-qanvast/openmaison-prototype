'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { cleanSubName } from '@/lib/company/subcategory-suggest'
import { suggestPriceBookSubCategories, type SubSuggestRow, type SubSuggestion } from '@/app/company/price-book-actions'
import { SubCategoryField } from './sub-category-field'
import styles from './suggest-sub-categories-dialog.module.css'

type Row = SubSuggestRow & { sub: string; on: boolean }
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * (sub-categories 2026-11-04 — 1.0's `SubcategorySuggestDialog`, Casantro's ask; Vicky's l1 "A — a review dialog, you approve its words")
 * **Suggest sub-categories**, from the Items list's bulk bar: the ticked items that have a trade and no sub-category, each with the name the rule
 * proposes from its own trade (`suggestPriceBookSubCategories` — a model plugged in answers through the same action), in a box that offers
 * the trade's names and takes a new one (it then says it joins the trade's list). A row with a proposal starts ticked; one with none waits
 * for a name (typing one ticks it). The ones it left alone are counted in the head. Nothing is written until Apply — the house Dialog (a sheet
 * on a phone) in the pattern of the quote editor's Match lines review; it closes once the server has it, and the page's snackbar carries Undo.
 */
export function SuggestSubCategoriesDialog({ open, ids, busy, onClose, onApply }: {
  open: boolean
  /** the ticked items */ ids: string[]
  busy: boolean
  onClose: () => void
  onApply: (picks: { id: string; subCategory: string }[]) => void
}) {
  const [rows, setRows] = useState<Row[]>([])
  const [skipped, setSkipped] = useState<SubSuggestion['skipped']>({ filed: 0, noTrade: 0, blocked: 0 })
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [why, setWhy] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  /* every opening reads the items again (render-phase adjust); the read itself runs after paint */
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setRows([]); setState('loading'); setWhy(null) } }
  const key = ids.join(',')
  useEffect(() => {
    if (!open) return
    let live = true
    void suggestPriceBookSubCategories(key ? key.split(',') : []).then((r) => {
      if (!live) return
      if ('error' in r) { setWhy(refusalOf(r.error)); setState('failed'); return }
      setRows(r.rows.map((x) => ({ ...x, sub: x.subCategory ?? '', on: !!x.subCategory })))
      setSkipped(r.skipped); setState('ready')
    }).catch(() => { if (live) { setWhy(null); setState('failed') } })
    return () => { live = false }
  }, [open, key, attempt])
  const patch = (id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const ready = rows.filter((r) => r.on && cleanSubName(r.sub))
  const n = ready.length
  const apply = () => { if (!busy && n) onApply(ready.map((r) => ({ id: r.id, subCategory: cleanSubName(r.sub) }))) }
  const onRow = (r: Row) => (e: MouseEvent) => { if ((e.target as HTMLElement).closest('label, input, button, a, [data-om-menu]')) return; patch(r.id, { on: !r.on && !!cleanSubName(r.sub) }) }
  const all = rows.length > 0 && rows.every((r) => r.on || !cleanSubName(r.sub))
  const some = rows.some((r) => r.on)
  const left = skipped.filed + skipped.noTrade + skipped.blocked
  /* (invented copy, 1.0's "n items without a subcategory · m skipped (already set or no category)") */
  const leftWords = [skipped.filed ? 'already filed' : null, skipped.noTrade ? 'no trade' : null, skipped.blocked ? 'not yours to change' : null].filter(Boolean).join(', ')
  const subtitle = state !== 'ready' ? 'Each item with the sub-category it reads like in its own trade. Nothing changes until you apply.'
    : `${plural(rows.length, 'item', 'items')} without a sub-category${left ? ` · ${left} skipped (${leftWords})` : ''}. Nothing changes until you apply.`
  return (
    <Dialog open={open} onClose={onClose} title="Suggest sub-categories" size="modal" width={800} portal subtitle={subtitle}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button><Button onPress={apply} isDisabled={busy || !n || state !== 'ready'} data-testid="sub-apply">{busy ? 'Applying…' : n ? `Apply to ${plural(n, 'item', 'items')}` : 'Apply'}</Button></>}>
      <div className={styles.body} data-testid="sub-dialog">
        {state === 'loading' ? <p className={styles.status} role="status">Reading your items…</p>
          : state === 'failed' ? (
            <p className={styles.status} role="alert">{couldnt('read the items', why)} <Button appearance="text" onPress={() => { setState('loading'); setAttempt((a) => a + 1) }}>Try again</Button></p>
          ) : rows.length === 0 ? (
            <div className={styles.empty} role="status" data-testid="sub-empty">
              <span className={styles.emptyGlyph} aria-hidden><Icon name="list_alt" size={40} weight={300} /></span>
              <span className={styles.emptyTitle}>Nothing to suggest</span>
              <span className={styles.emptyHelp}>{skipped.noTrade && !skipped.filed ? 'The items you ticked have no trade yet — set their trade first.' : 'Every item you ticked already has a sub-category, or has no trade.'}</span>
            </div>
          ) : (
            <div className={styles.list} role="list" aria-label="Items and their sub-categories">
              <div className={styles.groupHead} role="presentation">
                <Checkbox isSelected={all && some} isIndeterminate={some && !all} onChange={() => setRows((rs) => rs.map((r) => ({ ...r, on: !(all && some) && !!cleanSubName(r.sub) })))} aria-label="Tick every item with a sub-category" />
                <span>{`Items (${rows.length})`}</span>
              </div>
              {rows.map((r) => {
                const has = !!cleanSubName(r.sub)
                return (
                  <div key={r.id} className={styles.row} role="listitem" data-selected={r.on || undefined} data-testid="sub-row" data-item={r.id} onClick={onRow(r)}>
                    <Checkbox isSelected={r.on} isDisabled={!has} onChange={(on: boolean) => patch(r.id, { on })} aria-label={`File ${r.name} under ${has ? cleanSubName(r.sub) : 'a sub-category'}`} />
                    <span className={styles.text}>
                      <span className={styles.name}>{r.name}</span>
                      <span className={styles.meta}>{[r.trade, r.vendor ? `by ${r.vendor}` : null].filter(Boolean).join(' · ')}</span>
                      {/* (invented copy) what the proposal read — an item already under it, or the trade's list — or that nothing in the trade did */}
                      <span className={styles.meta} data-none={r.basis ? undefined : ''} data-testid="sub-why">{r.basis === 'items' ? `Reads like “${r.like}”` : r.basis === 'list' ? `Its name matches ${r.trade}’s list` : `Nothing in ${r.trade} reads like it — type one, or leave it`}</span>
                    </span>
                    <span className={styles.field}>
                      <SubCategoryField value={r.sub} onChange={(v) => patch(r.id, { sub: v, on: !!cleanSubName(v) })} trade={r.trade} options={r.options} list={r.list} joins="apply" testId="sub-field" />
                    </span>
                  </div>
                )
              })}
            </div>
          )}
      </div>
    </Dialog>
  )
}
