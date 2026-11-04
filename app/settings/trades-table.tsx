'use client'

import { useState } from 'react'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { markupPctText } from '@/lib/quotes/markup'
import { tradeKey } from '@/lib/settings/types'
import { tradeNotePlain } from '@/lib/settings/trade-notes'   // (pending calls 2026-11-03, card c30)
import { setTradeMarkup } from './trade-markup-actions'
import { Button } from '@/components/ds'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { MSG } from '@/lib/forms'
import { SUB_NAME_MAX, cleanSubName, subNameProblem, subsFor, type TradeSubs } from '@/lib/company/subcategory-suggest'
import { addTradeSubCategory, putBackTradeSubCategory, removeTradeSubCategory } from './trade-subcategories-actions'
import base from './settings.module.css'
import own from './trades-table.module.css'

/**
 * (UAT round 2026-11-01 — item 6b, rows 349 · 613 · Urban Home's Q-B3 "a default per category, applied automatically … still overridable"; the
 * proposal's drawing, his "Go with all your recommendations") The studio's trades as the card table: the trade (a press opens its dialog — name,
 * place, note — as the chip did), its default markup, its note, its remove. A default markup is typed "33%", "33" or "×1.33"; empty is none. New
 * lines filed under the trade start at it, and a section or a line can change it. `markups` is absent for a member who doesn't see costs.
 */
export function TradesTable({ list, notes, markups, subs, readOnly, canManage, match, onEdit, onRemove }: {
  list: string[]; notes: Record<string, string>; markups?: Record<string, number>; readOnly: boolean; canManage: boolean; match: string | null
  /** (sub-categories 2026-11-04) each trade's sub-categories, by its key */ subs?: TradeSubs
  onEdit: (trade: string, index: number) => void; onRemove: (trade: string) => void
}) {
  const [kept, setKept] = useState(markups ?? {})
  /* the page read again (a rename moved a default to the new name) — the boxes follow (render-phase adjust) */
  const [seen, setSeen] = useState(markups)
  if (markups !== seen) { setSeen(markups); setKept(markups ?? {}) }
  /* (sub-categories 2026-11-04) the lists as last written — the page read again (a rename carried one, a merge joined two) follows */
  const [subsKept, setSubsKept] = useState<TradeSubs>(subs ?? {})
  const [subsSeen, setSubsSeen] = useState(subs)
  if (subs !== subsSeen) { setSubsSeen(subs); setSubsKept(subs ?? {}) }
  const putSubs = (trade: string, names: string[]) => setSubsKept((m) => ({ ...m, [tradeKey(trade)]: names }))
  /* the trade whose add box is open — a trade with none shows its line only then */
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const withMarkup = !!markups
  return (
    <>
      <div className={`${base.eventTable} ${own.table}`} role="table" aria-label="Trades" data-card-table="" data-no-markup={withMarkup ? undefined : ''} data-testid="trades-table">
        <div className={base.eventHead} role="row">
          <span role="columnheader">Trade</span>
          {withMarkup ? <span role="columnheader">Default markup</span> : null}
          <span role="columnheader" className={own.noteHead}>Trade note</span>
          <span role="columnheader" aria-label="Remove" />
        </div>
        {list.map((t, i) => {
          const note = notes[tradeKey(t)]
          const subNames = subsFor(subsKept, t)
          return (
            <div key={t} className={`${base.eventRow} ${own.row}`} role="row" data-testid="trade" data-noted={note ? '' : undefined} data-match={match === t || undefined}>
              <span role="cell" className={own.nameCell}>
                {readOnly ? <span className={own.name} data-read="">{note ? <Icon name="sticky_note_2" size={16} weight={300} /> : null}<span>{t}</span></span> : (
                  <Tooltip label={`Edit ${t} — its name, place or note`}>
                    <button type="button" className={own.name} onClick={() => onEdit(t, i)}>{note ? <Icon name="sticky_note_2" size={16} weight={300} /> : null}<span>{t}</span></button>
                  </Tooltip>
                )}
                {/* (sub-categories 2026-11-04) a trade with none: its add sits beside its name — quiet at a desk until the row is under the pointer
                    or holds the focus (the leads listing's "+ Add task" rule, the simplify pass) — so the table keeps one line a trade */}
                {canManage && !subNames.length && addingTo !== t ? <Button appearance="text" variant="secondary" className={own.subsOpen} iconStart={<Icon name="add" size={20} />} onPress={() => setAddingTo(t)} data-testid="trade-sub-open" aria-label={`Add a sub-category to ${t}`}>Sub-category</Button> : null}
              </span>
              {withMarkup ? <span role="cell"><MarkupBox trade={t} value={kept[tradeKey(t)]} readOnly={readOnly} onSaved={setKept} /></span> : null}
              <span role="cell" className={own.noteCell} data-empty={note ? undefined : ''}>{note ? <Tooltip label={tradeNotePlain(note)}><span className={own.note} data-on="" tabIndex={0}>On the print</span></Tooltip> : <span className={own.note}>None</span>}</span>
              <span role="cell">{canManage ? <Tooltip label={`Remove ${t}`}><IconButton icon="close" label={`Remove ${t}`} size={24} variant="bare" iconSize={16} onClick={() => onRemove(t)} /></Tooltip> : null}</span>
              {subNames.length || addingTo === t ? <SubCategories trade={t} names={subNames} canManage={canManage} adding={addingTo === t} onAdding={(on) => setAddingTo(on ? t : null)} onSaved={(names) => putSubs(t, names)} /> : null}
            </div>
          )
        })}
        {list.length === 0 ? <div className={base.eventRow} role="row"><span role="cell" className={base.settingHelp}>No trades yet.</span></div> : null}
      </div>
      {withMarkup ? <p className={own.foot}>New lines in a trade start with its markup. A section or a line can change it.</p> : null}
    </>
  )
}

/** One trade's default markup: typed and kept on leaving the box (or Enter); the rule said under it when it isn't a markup. */
function MarkupBox({ trade, value, readOnly, onSaved }: { trade: string; value: number | undefined; readOnly: boolean; onSaved: (m: Record<string, number>) => void }) {
  const snackbar = useSnackbar()
  const shown = typeof value === 'number' ? markupPctText(value).replace('−', '-') : ''
  const [draft, setDraft] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (draft === null || draft.trim() === shown || busy) { setDraft(null); return }
    setBusy(true)
    try {
      const r = await setTradeMarkup(trade, draft)
      if ('error' in r) { setErr(r.error); return }
      setErr(null); setDraft(null); onSaved(r.markups)
      const now = r.markups[tradeKey(trade)]
      /* (invented copy) what changed, and that only new lines take it */
      snackbar({ message: typeof now === 'number' ? `${trade}: new lines start at ${markupPctText(now)}` : `${trade} has no default markup now` })
    } catch { setErr('Couldn’t save the markup — please try again') }
    finally { setBusy(false) }
  }
  return (
    <TextField label={`Default markup for ${trade}`} hideLabel value={draft ?? shown} placeholder="None" size="s" inputMode="text" disabled={readOnly} error={err ?? undefined}
               onChange={(v) => { setDraft(v); setErr(null) }} onBlur={() => { void save() }}
               onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur() } }} inputProps={{ 'data-testid': 'trade-markup' } as never} />
  )
}

/**
 * (sub-categories 2026-11-04 — 1.0's Accounts › Quote Categories: the chips under each category, add and remove, no duplicates ignoring case)
 * A trade's sub-categories, under its row: the house tokens (Units' and the lead sources' — `settings.module.css` .trades / .trade), each with
 * its remove (Undo puts it back where it was), then *Add* opening a box (a trade with none opens it from *Sub-category* beside its name) —
 * Enter adds and keeps it open for the next, Esc or an empty box left closes it; a name already there names the entry (`listedAs`), a full list says so. The Price book's items offer these, and
 * a name typed new on an item, or applied from Suggest sub-categories, joins them. Whoever changes the trades changes them (an Owner or an
 * Admin); anyone else reads them, and a trade with none shows nothing.
 */
function SubCategories({ trade, names, canManage, adding, onAdding, onSaved }: { trade: string; names: string[]; canManage: boolean; adding: boolean; onAdding: (on: boolean) => void; onSaved: (names: string[]) => void }) {
  const snackbar = useSnackbar()
  const setAdding = onAdding
  const [typed, setTyped] = useState('')
  const [tried, setTried] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const problem = subNameProblem(names, typed)
  const error = (tried && !cleanSubName(typed) ? MSG.required : null) ?? refused ?? problem ?? undefined
  const close = () => { setAdding(false); setTyped(''); setTried(false); setRefused(null) }
  const add = async () => {
    setTried(true)
    const name = cleanSubName(typed)
    if (!name || problem || busy) return
    setBusy(true)
    try {
      const r = await addTradeSubCategory(trade, name)
      if ('error' in r) { setRefused(r.error); return }
      onSaved(r.subs); setTyped(''); setTried(false); setRefused(null)
      snackbar({ key: 'trade-subs', message: `${r.name} added to ${trade}’s sub-categories` })   // (invented copy, the trades' "{name} added to the trades")
    } catch (e) { setRefused(couldnt('add the sub-category', refusalOf(e))) }
    finally { setBusy(false) }
  }
  const remove = async (name: string) => {
    try {
      const r = await removeTradeSubCategory(trade, name)
      if ('error' in r) { snackbar({ message: couldnt(`remove ${name}`, refusalOf(r.error)) }); return }
      onSaved(r.subs)
      /* (invented copy) what stays — the items filed under it keep it, as a removed trade's lines keep their label */
      snackbar({ key: 'trade-subs', message: `${name} removed from ${trade} — items filed under it keep it`, ...(r.at >= 0 ? { actionLabel: 'Undo', onAction: () => { void (async () => {
        try { const b = await putBackTradeSubCategory({ trade, name, at: r.at }); if ('error' in b) { snackbar({ key: 'trade-subs', message: couldnt('put it back', refusalOf(b.error)) }); return } onSaved(b.subs); snackbar({ key: 'trade-subs', message: `${name} is back` }) }
        catch { snackbar({ key: 'trade-subs', message: couldnt('put it back') }) }
      })() } } : {}) })
    } catch { snackbar({ message: couldnt(`remove ${name}`) }) }
  }
  if (!names.length && !adding) return null
  return (
    <div role="cell" className={own.subs} data-testid="trade-subs">
      {names.length ? <span className={own.subsLabel}>Sub-categories</span> : null}
      {names.length ? (
        <ul className={base.trades} aria-label={`${trade}’s sub-categories`}>
          {names.map((n) => (
            <li key={n} className={base.trade} data-testid="trade-sub">
              <span>{n}</span>
              {canManage ? <Tooltip label={`Remove ${n}`}><IconButton icon="close" label={`Remove ${n} from ${trade}`} size={24} variant="bare" iconSize={16} onClick={() => { void remove(n) }} /></Tooltip> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {!canManage ? null : adding ? (
        <span className={own.subsAdd} data-testid="trade-sub-add">
          <TextField label={`New sub-category for ${trade}`} hideLabel size="s" placeholder="New sub-category" value={typed} autoFocus maxLength={SUB_NAME_MAX} error={error}
                     onChange={(v) => { setTyped(v); setRefused(null) }} onBlur={() => { if (!cleanSubName(typed)) close() }}
                     onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void add() } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() } }}
                     inputProps={{ enterKeyHint: 'done', 'data-testid': 'trade-sub-input' } as never} />
          <Button appearance="text" variant="secondary" onPress={() => { void add() }} isDisabled={busy || !!problem}>Add</Button>
        </span>
      ) : (
        <Button appearance="text" variant="secondary" iconStart={<Icon name="add" size={20} />} onPress={() => setAdding(true)} data-testid="trade-sub-open" aria-label={`Add a sub-category to ${trade}`}>Add</Button>
      )}
    </div>
  )
}
