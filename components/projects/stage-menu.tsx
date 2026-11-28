'use client'

import type { RefObject } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { displayDateNear } from '@/lib/format'
import { HOLD_ENDED, ON_HOLD_START } from '@/lib/projects/hold'
import { STAGE_LABEL, STAGE_TONE, type ProjectStage } from '@/lib/projects/model'
import { StageChip } from '@/components/leads/stage-chip'   // (Vicky's fixes 2026-11-26, F4) the lead's stage chip, the project reuses it
import ddStyles from '@/components/leads/stage-dropdown.module.css'
import styles from './stage-menu.module.css'

/*
 * (parity P-08 · A-04 · D-01 · D-15, the owner's pick 2026-10-08) A project's stage is the lead's control, not a chip: the header's
 * "Stage: In progress ▾" opens the stage menu drawn as the lead's (StageDropdown, 780:86452 — the Active / Inactive groups with their dots,
 * the current row in the Selected fill with "current" at its end, the green check on a stage passed), on the house PortalMenu (a bottom sheet
 * titled "Move stage" on a phone, REG-353). Each row runs its flow — Start the project · Complete handover · Put on hold / Resume · Reopen —
 * and a row that can't be chosen says why in its second line (REG-728). Q-24: each flow's dialog keeps its own title. The Overview's
 * "Project stages" rows open the same flows (the frame's `openStep` beside `runStage`, components/projects/project-frame.tsx); `stageRow` is
 * pure, so any surface that lists the stages can read the same answers and refusals.
 */

/** What a stage row runs. `changeHold`: the current On hold row reopens the hold to change its reason or its date. */
export type ProjectStageMove = 'start' | 'complete' | 'review' | 'reopen' | 'hold' | 'changeHold' | 'resume'
export type ProjectStageRow = ProjectStage | 'on_hold'

/** Where the project stands and who is looking — every row's state is read from these. */
export type ProjectStageFacts = {
  stage: ProjectStage
  held: boolean
  startedAt: number | null
  /** The project's change rule (its team, Owners and Admins): Start the project · Put on hold · Resume. */
  mayChange: boolean
  /** (ro2) Put on hold · Resume — the row "Put a project on hold and resume it" (unset = `mayChange`). */
  mayHold?: boolean
  /** (ro2) when the studio's tick, not the team, refused a row: its words (lib/settings/role-resolve.ts `tickRefusal`) — Start · Hold · Resume */
  changeWhy?: string | null; holdWhy?: string | null
  /** The ending's rules (lib/projects/handover-model.ts): the handover is the team's; Reopen is the Owners' and Admins'. */
  mayHandover: boolean
  runs: boolean
  /** A handover is waiting for an Owner's or an Admin's review — whoever reviews opens it as a review. */
  requested: boolean
}
export type ProjectStageRowState = { label: string; move: ProjectStageMove | null; why: string | null; current: boolean; done: boolean
  /** (the consistency round 2026-11-25, A1-30) a passed stage's day, its second line ("Done 18 Sep") — said, never a refusal */
  note?: string | null }

/** The refusals' words — the project menu's own (components/projects/project-menu.tsx), so a rule reads the same wherever it is refused. */
export const TEAM_RULE = 'the project’s team, Owners or Admins'
export const RUNS_RULE = 'Owners or Admins'
const ORDER: Record<ProjectStage, number> = { setting_up: 0, in_progress: 1, completed: 2 }
export const PROJECT_STAGE_ROWS: readonly ProjectStageRow[] = ['setting_up', 'in_progress', 'completed', 'on_hold']

/** A day in the house words: no year this year (R1) — `now` the page's clock; none known, the day as the browser reads it today. */
const dayNear = (at: number, now?: number) => displayDateNear(new Date(at), now ?? at)

/** The header button's word: where the project is — On hold while it waits, as a parked lead's button reads "Stage: On Hold". */
export const stageWord = (f: Pick<ProjectStageFacts, 'stage' | 'held'>): string => (f.held ? 'On hold' : STAGE_LABEL[f.stage])
/** (Vicky's fixes 2026-11-26, F4) …and its chip's tone: the listing's (Projects' STAGE_TONE) — On hold the lead's On hold yellow, waiting */
export const stageChipTone = (f: Pick<ProjectStageFacts, 'stage' | 'held'>): 'green' | 'yellow' | 'default' => (f.held ? 'yellow' : STAGE_TONE[f.stage])

/** One row of the stage menu from where the project stands. Pure: the Overview's Project stages rows read the same answers. */
export function stageRow(row: ProjectStageRow, f: ProjectStageFacts, now?: number): ProjectStageRowState {
  if (row === 'on_hold') {
    const hold = f.mayHold ?? f.mayChange   // (ro2)
    if (f.held) return { label: 'On hold', move: hold ? 'changeHold' : null, why: null, current: true, done: false }
    const why = f.stage === 'completed' ? HOLD_ENDED : !hold ? f.holdWhy ?? TEAM_RULE : null
    return { label: 'On hold', move: why ? null : 'hold', why, current: false, done: false }
  }
  const label = STAGE_LABEL[row]
  const at = ORDER[f.stage], me = ORDER[row]
  if (me === at) {
    if (!f.held) return { label, move: null, why: null, current: true, done: false }
    /* on hold: the stage it waits in — pressing it resumes there (a parked lead resumes by picking its stage) */
    const hold = f.mayHold ?? f.mayChange   // (ro2) a resume is the hold's row
    return { label, move: hold ? 'resume' : null, why: hold ? null : f.holdWhy ?? TEAM_RULE, current: false, done: true }
  }
  if (me < at) {
    /* a passed stage keeps its check; In progress is the way back from Completed (Reopen) — Setting up is never gone back to */
    if (row === 'in_progress') return { label, move: f.runs ? 'reopen' : null, why: f.runs ? null : RUNS_RULE, current: false, done: true }
    /* (the calm UI build 2026-10-27, 3-53 · W-615) said as the stage it is: "Done 21 Aug ’26" — "Started …" read as Setting up's own start.
       (the consistency round 2026-11-25, A1-30) as the lead's passed stages read: the green tick, the row in ink — its day a second line in the
       house words ("Done 18 Sep", the year only another year's), never a refusal's grey */
    return { label, move: null, why: null, note: f.startedAt ? `Done ${dayNear(f.startedAt, now)}` : 'Done', current: false, done: true }
  }
  if (row === 'in_progress') {
    const why = f.held ? ON_HOLD_START : !f.mayChange ? f.changeWhy ?? TEAM_RULE : null
    return { label, move: why ? null : 'start', why, current: false, done: false }
  }
  /* Completed: the handover — from In progress only (a hold ends with the project) */
  if (f.stage === 'setting_up') return { label, move: null, why: 'Start the project first', current: false, done: false }
  return { label, move: f.mayHandover ? (f.requested && f.runs ? 'review' : 'complete') : null, why: f.mayHandover ? null : TEAM_RULE, current: false, done: false }
}

/** The header's Stage button — the lead's (Button + chevron that turns while open, `data-kb="move-stage"`, key M, the "Move stage" tooltip). */
/*  (Vicky's fixes 2026-11-26, F4 — round 12's "your call" 7, his "fix these") "Stage:" + the stage chip + the chevron, as the lead's header reads — the
    button, its press, its menu, its tooltip, `data-kb="move-stage"` and `project-stage` unchanged; `tone` the chip's (stageChipTone), default plain;
    the button's name still says "Stage: {word}" */
export function ProjectStageButton({ word, tone = 'default', open, anchor, onPress }: { word: string; tone?: 'green' | 'yellow' | 'default'; open: boolean; anchor: RefObject<HTMLSpanElement | null>; onPress: () => void }) {
  return (
    <span className={`${styles.anchor} ${styles.stageAction}`} ref={anchor} data-kb="move-stage" data-testid="project-stage">
      <Tooltip label="Move stage" shortcut="move-stage" disabled={open}>
        <Button variant="secondary" appearance="outlined" aria-haspopup="menu" aria-expanded={open} onPress={onPress} aria-label={`Stage: ${word}`}
                iconEnd={<span className={styles.chev} data-open={open || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}>
          <span className={styles.stageLabel}>Stage:<StageChip tone={tone} wrap>{word}</StageChip></span>
        </Button>
      </Tooltip>
    </span>
  )
}

/** The stage menu under the button: Active (Setting up · In progress · Completed) and Inactive (On hold). */
export function ProjectStageMenu({ open, anchor, onClose, facts, onPick, now }: {
  open: boolean
  /** (the consistency round 2026-11-25, A1-30) the page's clock — the rows' days in the house words */
  now?: number
  anchor: RefObject<HTMLElement | null>
  onClose: () => void
  facts: ProjectStageFacts
  onPick: (move: ProjectStageMove) => void
}) {
  const item = (r: ProjectStageRow) => {
    const s = stageRow(r, facts, now)
    return (
      /* (the calm UI build 2026-10-27, 3-53) the running stage says since when — (the consistency round 2026-11-25, A1-30) after the lead's "current",
         in the house words: "current · since 18 Sep" */
      /* (the Projects polish 2026-11-26) "since 3 Oct" on the row's second line, as Setting up's "Done 3 Oct" — beside the name at the row's end it
         left "In progress" two lines in the 240 menu ("In / progress") */
      <DropdownItem key={r} disabled={!!s.why} title={s.why ?? undefined} help={s.note ?? (s.current && r === 'in_progress' && facts.startedAt ? `Since ${dayNear(facts.startedAt, now)}` : undefined)} selected={s.current}
                    meta={s.current ? 'current' : undefined}
                    onSelect={() => { onClose(); if (s.move) onPick(s.move) }}>
        <span className={ddStyles.itemText} data-testid={`project-stage-row-${r}`}>{s.label}</span>
        {s.done ? <span className={ddStyles.done} aria-hidden><Icon name="check_circle" size={20} fill /></span> : null}
      </DropdownItem>
    )
  }
  return (
    <PortalMenu open={open} anchor={anchor} onClose={onClose} width={MENU_WIDTH.wide} role="menu" sheetTitle="Move stage">
      {/* (the restore 2026-10-31, R-108) the Active / Inactive heads are back over their rows, as the lead's stage menu */}
      <DropdownLabel tone="green" dot>Active</DropdownLabel>
      {item('setting_up')}{item('in_progress')}{item('completed')}
      <DropdownDivider />
      <DropdownLabel tone="orange" dot>Inactive</DropdownLabel>
      {item('on_hold')}
    </PortalMenu>
  )
}
