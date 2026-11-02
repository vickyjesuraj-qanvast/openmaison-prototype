'use client'

import { useState } from 'react'
import { Button, Switch } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { GRADE_NAME_MAX, GRADE_NOUN_MAX, gradeLabel, chooseWords, twoGradesProblem, type TwoGradesRule } from '@/lib/quotes/grades'
import { tradeKey } from '@/lib/settings/types'
import { setTwoGrades } from './actions'
import styles from './settings.module.css'

const LOCKED_Q = 'Only Owners and Admins change the quote settings'
/** (UAT round 2026-11-01, wave C — item 1) The card's words (invented copy) — the page's and its ghost's. */
export const TWO_GRADES_WORDS = {
  title: 'Two grades',
  help: 'Offer your client two grades of the same work on one quote — two board grades, or Standard and Premium. Only the trades you tick change between them; every other line reads the same in both. A quote offers them from its Items card, prints two totals, and your client picks one before confirming — from then on the quote is the grade they chose.',
  on: 'Quotes may offer two grades',
} as const

/**
 * (UAT round 2026-11-01, wave C — item 1: rows 412 · 614 · 615 · 499, Urban Home's Q-N5; his option B, answer a — "two grades are set in Settings ›
 * Quotes & pricing") Settings › Quotes & pricing › Two grades: on or off (off, as 2.0 always was), the two names the studio uses (E1 · E0,
 * Standard · Premium), what they grade ("board" — "E1 board", "Choose your board grade"), and the trades they apply to (Settings' own Trades,
 * row 614's "Carpentry only" as the studio ticks it). Owners and Admins change it, as every Quotes & pricing card; a quote offering two grades
 * keeps what it took. Discard / Save, the Quote numbers card's way; a refused save keeps what was typed and says why.
 */
export function TwoGradesCard({ rule: initial, trades, canManage }: { rule: TwoGradesRule; trades: string[]; canManage: boolean }) {
  const snackbar = useSnackbar()
  const readOnly = !canManage
  const [saved, setSaved] = useState<TwoGradesRule>(initial)
  const [draft, setDraft] = useState<TwoGradesRule>(initial)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  /* a trade the studio no longer lists stays ticked while the rule names it (quotes keep it), shown so it can be unticked */
  const options = [...trades, ...draft.trades.filter((t) => !trades.some((x) => tradeKey(x) === tradeKey(t)))]
  const ticked = draft.trades.map((t) => options.find((o) => tradeKey(o) === tradeKey(t)) ?? t)
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)
  const problem = twoGradesProblem({ ...draft, names: [draft.names[0].trim(), draft.names[1].trim()] })
  const nameErr = (k: 0 | 1) => (tried && !draft.names[k].trim() ? 'Give it a name' : undefined)
  const save = async () => {
    if (!canManage) { snackbar({ message: LOCKED_Q }); return }
    setTried(true)
    if (draft.on && (!draft.names[0].trim() || !draft.names[1].trim())) return
    if (problem) { snackbar({ message: problem }); return }
    if (busy) return
    setBusy(true)
    try {
      const r = await setTwoGrades(draft)
      if ('error' in r) { snackbar({ message: r.error }); return }
      setSaved(r); setDraft(r); setTried(false)
      snackbar({ message: r.on ? `Quotes may offer ${r.names[0]} and ${r.names[1]} on ${r.trades.join(', ')}` : 'Quotes offer one price — two grades are off' })
    } catch { snackbar({ message: 'Couldn’t save two grades — please try again' }) }   // what was typed stays
    finally { setBusy(false) }
  }
  const example = draft.on && draft.names[0].trim() && draft.names[1].trim() ? `${gradeLabel(draft, 1)} · ${gradeLabel(draft, 2)} — your client reads “${chooseWords(draft)}”` : null
  return (
    <div className={styles.setting} id="two-grades" data-testid="two-grades">
      <div className={styles.settingHead}>
        <span className={styles.settingTitle}>{TWO_GRADES_WORDS.title}</span>
        <span className={styles.settingHelp}>{TWO_GRADES_WORDS.help}</span>
      </div>
      <label className={styles.switchRow}>
        <Switch size="sm" isSelected={draft.on} isDisabled={readOnly} onChange={(v: boolean) => { if (!canManage) { snackbar({ message: LOCKED_Q }); return } setDraft((d) => ({ ...d, on: v })) }} aria-label={TWO_GRADES_WORDS.on} />
        <span>{TWO_GRADES_WORDS.on}</span>
      </label>
      {draft.on ? (
        <>
          <div className={styles.numGrid} data-testid="two-grades-names">
            <TextField label="First grade" required value={draft.names[0]} maxLength={GRADE_NAME_MAX} disabled={readOnly} error={nameErr(0)} helper="E1, Standard"
                       onChange={(v) => setDraft((d) => ({ ...d, names: [v, d.names[1]] }))} />
            <TextField label="Second grade" required value={draft.names[1]} maxLength={GRADE_NAME_MAX} disabled={readOnly} error={nameErr(1)} helper="E0, Premium"
                       onChange={(v) => setDraft((d) => ({ ...d, names: [d.names[0], v] }))} />
            <TextField label="What they grade" value={draft.noun} maxLength={GRADE_NOUN_MAX} disabled={readOnly} helper="Optional — “board” prints “E1 board”"
                       onChange={(v) => setDraft((d) => ({ ...d, noun: v }))} />
          </div>
          <div className={styles.gradeTrades}>
            <span className={styles.settingHelp} id="two-grades-trades">The trades they apply to — every other trade reads the same in both</span>
            {options.length ? (
              <Chips multiple label="The trades the two grades apply to" options={options} value={ticked} disabled={readOnly} testId="two-grades-trades"
                     onChange={(v) => setDraft((d) => ({ ...d, trades: v }))} />
            ) : <span className={styles.settingHelp}>Add your trades above first.</span>}
            {tried && draft.on && !draft.trades.length ? <span className={styles.gradeError} role="alert">Tick at least one trade</span> : null}
          </div>
          {example ? <div className={styles.example}><span className={styles.settingHelp}>On a quote:</span> <span className={styles.exampleNo} data-testid="two-grades-example">{example}</span></div> : null}
        </>
      ) : null}
      {readOnly ? null : (
        <div className={styles.settingActions}>
          <Button variant="secondary" appearance="outlined" onPress={() => { setDraft(saved); setTried(false) }} isDisabled={!dirty || busy}>Discard</Button>
          <Button onPress={() => { void save() }} isDisabled={!dirty || busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </div>
      )}
    </div>
  )
}
