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
import base from './settings.module.css'
import own from './trades-table.module.css'

/**
 * (UAT round 2026-11-01 — item 6b, rows 349 · 613 · Urban Home's Q-B3 "a default per category, applied automatically … still overridable"; the
 * proposal's drawing, his "Go with all your recommendations") The studio's trades as the card table: the trade (a press opens its dialog — name,
 * place, note — as the chip did), its default markup, its note, its remove. A default markup is typed "33%", "33" or "×1.33"; empty is none. New
 * lines filed under the trade start at it, and a section or a line can change it. `markups` is absent for a member who doesn't see costs.
 */
export function TradesTable({ list, notes, markups, readOnly, canManage, match, onEdit, onRemove }: {
  list: string[]; notes: Record<string, string>; markups?: Record<string, number>; readOnly: boolean; canManage: boolean; match: string | null
  onEdit: (trade: string, index: number) => void; onRemove: (trade: string) => void
}) {
  const [kept, setKept] = useState(markups ?? {})
  /* the page read again (a rename moved a default to the new name) — the boxes follow (render-phase adjust) */
  const [seen, setSeen] = useState(markups)
  if (markups !== seen) { setSeen(markups); setKept(markups ?? {}) }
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
          return (
            <div key={t} className={`${base.eventRow} ${own.row}`} role="row" data-testid="trade" data-noted={note ? '' : undefined} data-match={match === t || undefined}>
              <span role="cell">
                {readOnly ? <span className={own.name} data-read="">{note ? <Icon name="sticky_note_2" size={16} weight={300} /> : null}<span>{t}</span></span> : (
                  <Tooltip label={`Edit ${t} — its name, place or note`}>
                    <button type="button" className={own.name} onClick={() => onEdit(t, i)}>{note ? <Icon name="sticky_note_2" size={16} weight={300} /> : null}<span>{t}</span></button>
                  </Tooltip>
                )}
              </span>
              {withMarkup ? <span role="cell"><MarkupBox trade={t} value={kept[tradeKey(t)]} readOnly={readOnly} onSaved={setKept} /></span> : null}
              <span role="cell" className={own.noteCell} data-empty={note ? undefined : ''}>{note ? <Tooltip label={tradeNotePlain(note)}><span className={own.note} data-on="" tabIndex={0}>On the print</span></Tooltip> : <span className={own.note}>None</span>}</span>
              <span role="cell">{canManage ? <Tooltip label={`Remove ${t}`}><IconButton icon="close" label={`Remove ${t}`} size={24} variant="bare" iconSize={16} onClick={() => onRemove(t)} /></Tooltip> : null}</span>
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
