'use client'

import { usePlanLock } from '@/components/credits/credits-client'
import { ProTag } from '@/components/credits/pro-tag'
import { Fragment, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Switch } from '@/components/ds'
import { ChoiceCard } from '@/components/om/choice-card'
import { useSnackbar } from '@/components/om/snackbar'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { useJourney } from '@/components/leads/journey-context'
import { INACTIVE_STAGES, stageLabel } from '@/lib/leads/enums'
import { STUDIO_STAGES_MAX, journeyOf, placeOf, studioStageOf, type StudioStage } from '@/lib/leads/journey'
import { addLeadStage, moveLeadStage, removeLeadStage, renameLeadStage, restoreLeadStage, type LeadStagesResult } from './lead-stages-actions'
import { LeadStageDialog, type StageEdit } from './lead-stage-dialog'
import { ReadOnlyNote } from '@/components/company/read-only-note'   // (S42 B-12)
import type { Stage } from '@/lib/leads/enums'
import { stageSlug } from '@/lib/leads/listing-url'
import { withFrom } from '@/lib/nav'
import { STAGE_MOVEMENT_OPTIONS, type LeadStageRules, type StageMovement } from '@/lib/settings/types'
import { setLeadStageRules } from './actions'
import { HOW_LEADS_MOVE_NOTE, LEAD_STAGES_HELP, STAGE_ASK_WORDS, STAGE_RECORDS, STUDIO_STAGE_RECORD, STUDIO_STAGES_LINE } from '@/lib/settings/copy'
import styles from './settings.module.css'
import css from './lead-stages-card.module.css'
import { FoldText } from '@/components/om/phone-fold'   // (the phone pass 2026-11-29 — REG-7380)

/* What moving into each stage keeps on the lead, and the two steps' words — (pending modules S17) kept once in lib/settings/copy.ts, which the
   module's ghost reads too. */
const RECORDS = STAGE_RECORDS

/**
 * (pending modules S05 — card held:leads, "Edit the lead funnel (Manage Stages)"; 1.0's Accounts › Pipeline Stages, `funnel-editor.tsx`)
 * Settings › Lead management › **Lead stages** — the listing's stage menu's "Manage Stages ›" opens it (`#lead-stages`). 1.0 let a studio add,
 * rename, recolour and reorder its buckets and set per-status flags; 2.0's stages are one journey every record reads (each stage keeps a
 * step of the sale, Won makes the project, the portal, Activity, Reports and 1.0's port map all speak its words, and nothing moves backwards —
 * REG-111…), so the card shows that journey whole — each stage, what moving into it keeps on the lead, how many leads sit in it now (a press
 * opens the listing on that stage) — and the studio sets what 1.0's flags set: whether Contacted asks for the next call or meeting's date
 * ("Follow-up required") and whether Won asks for the signed contract ("Contract required"), then how leads move (Linear · Flexible, the
 * card it absorbed). Adding, renaming or reordering stages is not built — see the step's outcome. *(invented copy: the card's sentences)*
 */
export function LeadStagesCard({ counts, rules: initial, canManage, from, mode, onMode, locked }: {
  /** Live leads in each stage — the listing's own count. */
  counts: Record<string, number>
  rules: LeadStageRules
  canManage: boolean
  /** Where the listing's Back returns: this page as it was opened. */
  from: string
  mode: StageMovement
  onMode: (m: StageMovement) => void
  /** The refusal a member who may not change it hears. */
  locked: string
}) {
  const snackbar = useSnackbar()
  const [rules, setRules] = useState<LeadStageRules>(initial)
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) { setSeen(initial); setRules(initial) }   // another tab saved (render-phase adjust)
  /* (pending modules S19 — 1.0's plan gating: custom stages are Pro — "editing" locked, the studio's current funnel keeps working) on Free
     what each stage asks keeps applying as set; changing it wears the Pro tag and opens the lock card */
  const stagesLock = usePlanLock('custom_stages')
  const write = async (patch: Partial<LeadStageRules>, done: string) => {
    if (!canManage) { snackbar({ message: locked }); return }
    if (stagesLock.locked) { stagesLock.open(); return }
    const prev = rules
    setRules((r) => ({ ...r, ...patch }))   // optimistic, put back when refused
    try { setRules(await setLeadStageRules(patch)); snackbar({ message: done }) }
    catch { setRules(prev); snackbar({ message: 'Couldn’t save the setting — please try again' }) }
  }
  const asks: Partial<Record<Stage, { label: string; help: string; on: boolean; set: (v: boolean) => void }>> = {
    'Contacted': { ...STAGE_ASK_WORDS['Contacted']!, on: rules.contactNextStep,
      set: (v) => { void write({ contactNextStep: v }, v ? 'Contacted now asks for the next call or meeting' : 'The next call or meeting is optional again') } },
    'Won': { ...STAGE_ASK_WORDS['Won']!, on: rules.wonContract,
      set: (v) => { void write({ wonContract: v }, v ? 'Won now asks for the signed contract' : 'Won no longer asks for a signed contract') } },
  }
  const leadsLine = (n: number) => `${n} ${n === 1 ? 'lead' : 'leads'}`
  /* ── (lead stages 2026-11-04 — REG-4999 · REG-5000) the studio's own stages, in place on the journey: Add a stage under the active rows, each
     own row's ⋮ Rename… · Move… · Remove, every change answered with Undo where it takes something away or moves it ── */
  const router = useRouter()
  const { custom: shellCustom } = useJourney()
  const [custom, setCustom] = useState<readonly StudioStage[]>(shellCustom)
  const [seenCustom, setSeenCustom] = useState(shellCustom)
  if (seenCustom !== shellCustom) { setSeenCustom(shellCustom); setCustom(shellCustom) }   // the shell re-read them (render-phase adjust)
  const [edit, setEdit] = useState<StageEdit | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const anchor = useRef<HTMLElement | null>(null)
  const own = custom.length > 0 && custom.some((c) => !c.removedAt)
  const live = custom.filter((c) => !c.removedAt)
  const guard = (): boolean => {
    if (!canManage) { snackbar({ message: locked }); return false }
    if (stagesLock.locked) { stagesLock.open(); return false }
    return true
  }
  /** One write: the answer's list in place (the shell catches up on refresh), a refusal said; `then` says what it did. */
  const apply = async (run: () => Promise<LeadStagesResult>, what: string): Promise<LeadStagesResult | null> => {
    try {
      const r = await run()
      if ('error' in r) return r
      setCustom(r.stages.custom)
      router.refresh()
      return r
    } catch (e) { snackbar({ message: couldnt(what, refusalOf(e)) }); return null }
  }
  const openAdd = () => {
    if (!guard()) return
    if (live.length >= STUDIO_STAGES_MAX) { snackbar({ message: `A studio keeps up to ${STUDIO_STAGES_MAX} stages of its own — remove one first` }); return }
    setRefusal(null); setEdit({ kind: 'add', stage: null, name: '', place: live.length ? live[live.length - 1]!.name : 'Contacted' }) }
  const openFor = (kind: 'rename' | 'move', st: StudioStage) => { setMenu(null); if (!guard()) return; setRefusal(null); setEdit({ kind, stage: st, name: st.name, place: placeOf(st, custom) }) }
  const save = async (e: StageEdit) => {
    setBusy(true)
    try {
      if (e.kind === 'add') {
        const r = await apply(() => addLeadStage({ name: e.name, place: e.place }), 'add the stage')
        if (r && 'error' in r) { setRefusal(r.error); return }
        if (r) { setEdit(null); snackbar({ message: `${e.name} added after ${e.place}` }) }   // *(invented copy)*
        return
      }
      const st = e.stage!
      if (e.kind === 'rename') {
        const r = await apply(() => renameLeadStage({ id: st.id, name: e.name }), `rename ${st.name}`)
        if (r && 'error' in r) { setRefusal(r.error); return }
        if (!r) return
        setEdit(null)
        if (e.name === st.name) return
        snackbar({ message: `${st.name} is now ${e.name} — its leads follow`, actionLabel: 'Undo',
          onAction: () => { void apply(() => renameLeadStage({ id: st.id, name: st.name }), `rename ${e.name} back`).then((u) => { if (u && 'error' in u) snackbar({ message: couldnt(`rename ${e.name} back`, u.error) }) }) } })
        return
      }
      const was = placeOf(st, custom)
      const r = await apply(() => moveLeadStage({ id: st.id, place: e.place }), `move ${st.name}`)
      if (r && 'error' in r) { setRefusal(r.error); return }
      if (!r) return
      setEdit(null)
      if (e.place === was) return
      snackbar({ message: `${st.name} now comes after ${e.place}`, actionLabel: 'Undo',
        onAction: () => { void apply(() => moveLeadStage({ id: st.id, place: was }), `move ${st.name} back`).then((u) => { if (u && 'error' in u) snackbar({ message: couldnt(`move ${st.name} back`, u.error) }) }) } })
    } finally { setBusy(false) }
  }
  const remove = async (st: StudioStage) => {
    setMenu(null)
    if (!guard()) return
    const r = await apply(() => removeLeadStage(st.id), `remove ${st.name}`)
    if (!r) return
    if ('error' in r) {
      snackbar({ message: r.error, ...(r.scope ? { actionLabel: 'See them', onAction: () => router.push(withFrom(`/leads?scope=${r.scope}`, from)) } : {}) })
      return
    }
    snackbar({ message: `${st.name} removed`, actionLabel: 'Undo',
      onAction: () => { void apply(() => restoreLeadStage(st.id), `put ${st.name} back`).then((u) => { if (u && 'error' in u) snackbar({ message: couldnt(`put ${st.name} back`, u.error) }) }) } })
  }
  /* the rows: the journey with the studio's own in place, then the parked two */
  const rows: Stage[] = [...journeyOf(custom), ...INACTIVE_STAGES]
  const lastActive = rows.indexOf('Won')
  return (
    <div className={styles.setting} data-testid="lead-stages" id="lead-stages">
      <div className={styles.settingHead}>
        <span className={styles.settingTitle}>Lead stages</span>
        <FoldText className={styles.settingHelp}>{LEAD_STAGES_HELP}</FoldText>   {/* (the phone pass 2026-11-29 — REG-7380) a phone folds it to its first sentence */}
      </div>
      {/* (S42 B-12) Manage Stages lands here (#lead-stages), past the module's own note: a member who may only read it is told so in the card */}
      {canManage ? null : <ReadOnlyNote text={`${locked}.`} />}
      <div className={`${styles.eventTable} ${css.table}`} role="table" aria-label="Lead stages" data-card-table="" data-own={own || undefined}>
        <div className={`${styles.eventHead} ${css.row}`} role="row">
          <span role="columnheader">Stage</span><span role="columnheader">What it keeps on the lead</span><span role="columnheader" className={css.countHead}>Leads</span>   {/* (the calm UI build, W-540) */}
          {own ? <span role="columnheader" className={css.menuHead} aria-label="Actions" /> : null}
        </div>
        {rows.map((s, i) => {
          const a = asks[s]
          const n = counts[s] ?? 0
          const studio = own ? studioStageOf(s, custom) : undefined
          /* (lead stages 2026-11-04 — REG-4999) under the active rows, for whoever may change them: the studio's own stages sit between these */
          const after = i === lastActive && canManage ? (
              <div className={`${styles.eventRow} ${css.row} ${css.addRow}`} role="row" data-testid="stages-add-row">
                <span role="cell" className={css.addCell}>
                  <Button appearance="text" iconStart={<Icon name="add" size={20} />} onPress={openAdd} data-testid="lead-stage-add">Add a stage{stagesLock.locked ? <> <ProTag /></> : null}</Button>
                  <span className={styles.settingHelp}>{STUDIO_STAGES_LINE}</span>
                </span>
              </div>
          ) : null
          return (
            <Fragment key={s}>
            <div className={`${styles.eventRow} ${css.row}`} role="row" data-testid={`lead-stage-${stageSlug(s)}`} data-studio={studio ? '' : undefined}>
              <span role="cell" className={css.stage}>
                <span className={css.dot} data-tone={s === 'On Hold' || s === 'Lost' ? 'parked' : 'active'} aria-hidden />{stageLabel(s)}
              </span>
              <span role="cell" className={css.keeps}>
                <span>{studio ? STUDIO_STAGE_RECORD : RECORDS[s]}</span>
                {a ? (
                  <label className={`${styles.switchRow} ${css.ask}`}>
                    <Switch size="sm" isSelected={a.on} isDisabled={!canManage} onChange={(v: boolean) => a.set(v)} aria-label={a.label} data-testid={`lead-stage-ask-${stageSlug(s)}`} />
                    <span>{a.label}{stagesLock.locked && canManage ? <> <ProTag /></> : null}<span className={styles.settingHelp}> · {a.help}</span></span>
                  </label>
                ) : null}
              </span>
              <span role="cell" className={css.count} data-label="Leads">
                {n ? <Link className={css.countLink} href={withFrom(`/leads?scope=${stageSlug(s)}`, from)} aria-label={`${leadsLine(n)} in ${s} — open them`}>{leadsLine(n)}</Link> : <span className={css.none}>No leads</span>}
              </span>
              {own ? (
                <span role="cell" className={css.menuCell}>
                  {studio && canManage ? (
                    <>
                      <Tooltip label={`More actions for ${s}`}>
                        <IconButton icon="more_vert" label={`More actions for ${s}`} variant="bare" iconSize={20} data-testid={`lead-stage-menu-${stageSlug(s)}`}
                                    onClick={(e) => { anchor.current = e.currentTarget; setMenu((m) => (m === studio.id ? null : studio.id)) }} />
                      </Tooltip>
                      <PortalMenu open={menu === studio.id} anchor={anchor} onClose={() => setMenu(null)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={s}>
                        <DropdownItem onSelect={() => openFor('rename', studio)}>Rename…</DropdownItem>
                        <DropdownItem onSelect={() => openFor('move', studio)}>Move…</DropdownItem>
                        <DropdownDivider />
                        <DropdownItem tone="danger" onSelect={() => { void remove(studio) }}>Remove</DropdownItem>
                      </PortalMenu>
                    </>
                  ) : null}
                </span>
              ) : null}
            </div>
            {after}
            </Fragment>
          )
        })}
      </div>
      <LeadStageDialog edit={edit} custom={custom} refusal={refusal} busy={busy} onClose={() => { setEdit(null); setRefusal(null) }} onSave={(e) => { void save(e) }} />
      <div className={css.movement}>
        <span className={styles.reasonLabel} id="stage-movement-label">How leads move</span>
        <div className={styles.choices} role="radiogroup" aria-label="Stage movement">
          {STAGE_MOVEMENT_OPTIONS.map((o) => (
            <ChoiceCard key={o.key} title={o.title} help={o.help} selected={mode === o.key} onSelect={() => { if (!canManage) { snackbar({ message: locked }); return } onMode(o.key) }} />
          ))}
        </div>
        <span className={styles.settingHelp}>{HOW_LEADS_MOVE_NOTE}</span>
      </div>
    </div>
  )
}

