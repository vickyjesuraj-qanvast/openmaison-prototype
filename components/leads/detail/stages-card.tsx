'use client'

import type { ParkedStep, StageStep } from '@/lib/leads/detail'
import type { LastContact } from '@/lib/leads/queries'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { EMPTY, dayWords, displayDate, displayDateLong, displayDateNear, displayDayNear, displayDue, displayDueNear } from '@/lib/format'
import { dueChip } from '@/components/leads/tasks/task-card-words'   // (the consistency round 2026-11-25 — A4-18) the to-dos' own words for a due
import { channelLabel, stageLabel } from '@/lib/leads/enums'
import { Card, CardRule } from './card'
import styles from './stages-card.module.css'

/** "2 days" / "1 day" — the mock only shows plurals; the singular is a grammar fix, not new copy. (parity P-28 · Q-13) The house duration
    words, `dayWords` (lib/format.ts) — one formatter for every record, listing and report. */
const daysLabel = dayWords

/**
 * LEAD STAGES card (858:24890 New-current · 858:24646 Lost · 858:24709 On Hold).
 * Five 36px stage rows (done · current · future), then — when the lead is parked — a 1px rule and the On Hold / Lost row.
 * Every row is a button that opens the Move stage window at that stage; the head arrow opens the same window
 * at the lead's current position (REG-259, user 2026-09-01 — it navigated to the Activity tab before).
 * Spec: design-source/context/lead-overview/04-cards-stages-files-activity.txt.
 * (the calm lead Overview 2026-11-21) At a desk a row's chevron waits for the row's pointer or its keyboard focus (stages-card.module.css), as a
 * schedule row's ⋮ does; the row is the press and says so on hover. Touch keeps the chevron at rest.
 */
export function LeadStagesCard({ timeline, parked, daysInPipeline, blocked, onOpenStage, onOpen, lastContact = null, onOpenContact, nextFollowUp = null, onOpenFollowUp, onSetFollowUp, responseTime = null, onOpenInsights, now }: {
  /** (the calm lead Overview 2026-11-21) the page's clock — the card's days say this year's without its year ("16 Nov", "Fri 27 Nov · 10:00 AM");
      none given, the house dates as before */
  now?: number
  /** (REG-608, parity Q-03) The earliest open task with a date; none → the line offers to set one. */
  nextFollowUp?: { id: string; title: string; dueAt: Date; overdue: boolean } | null
  onOpenFollowUp?: () => void
  onSetFollowUp?: () => void
  /** (REG-611, parity R-03) 1.0's Response time card as one line — "Assigned in 30m · First contact in 1.2h · Won in 12 days"; a press opens Insights (Owners and Admins).
      (the consistency round 2026-11-25 — A4-30, one name for one figure) the line is named for its figure, "Time to first contact", as Reports
      and the Dashboard name it, and says that figure first (`responseLine`) */
  responseTime?: string | null
  onOpenInsights?: () => void
  timeline: StageStep[]
  parked: ParkedStep | null
  daysInPipeline: number
  /** (REG-600) The latest contact log — the card's foot line; a press opens the Notes tab. */
  lastContact?: LastContact | null
  onOpenContact?: () => void
  /** The shared stage gate (lib/leads/stage-policy blockedReason) — a row it refuses is shown refused, with the reason. */
  blocked?: (stage: string) => string | null
  onOpenStage: (stage: string) => void
  /** The head arrow — the Move stage window at the current position. */
  onOpen: () => void
}) {
  /* (the calm lead Overview 2026-11-21) a day as people say it, on the page's clock */
  const day = (d: Date) => (now !== undefined ? displayDateNear(d, now) : displayDate(d))
  const dayLong = (d: Date) => (now !== undefined ? displayDayNear(d, now) : displayDateLong(d))
  const due = (d: Date) => (now !== undefined ? displayDueNear(d, now) : displayDue(d))
  /* (the restore 2026-10-31 — R-58) every locked row says its own reason on a touch screen again (the calm build said a shared one once) */
  const rows = timeline.map((step) => {
    // A Lost lead's un-reached stages are not somewhere to go — the way back is the stage it stopped at (REG-225).
    const why = step.state === 'future' ? blocked?.(step.stage) ?? null : null
    const row = (
    <button
      key={step.stage}
      type="button"
      className={styles.row}
      data-state={step.state}
      data-blocked={why ? '' : undefined}
      aria-disabled={why ? true : undefined}
      onClick={why ? undefined : () => onOpenStage(step.stage)}
      aria-current={step.state === 'current' ? 'step' : undefined}
      data-logged={step.logged || undefined}
    >
      {/* Completed stages take the FILLED green check, as the Move stage rail and the task tick already do.
          (REG-548) So does a current stage whose log is saved: the fill and "current" still say where the lead is, the
          tick says nothing is owed here — the mock's radio (858:24890) stays for a current stage with nothing logged. */}
      {step.state === 'current' && !step.logged ? <Icon name="radio_button_checked" size={20} className={styles.icon} />
        : step.state === 'done' || step.state === 'current' ? <Icon name="check_circle" size={20} weight={300} fill className={styles.icon} />
        : <Icon name="radio_button_unchecked" size={20} weight={300} className={styles.icon} />}
      <span className={styles.label}>
        <span className={styles.nameGroup}>
          <span className={styles.name}>{stageLabel(step.stage)}</span>
          {/* (REG-273) The refusal reason, visible at mobile only — the Tooltip below carries it for a mouse,
              and a tooltip never fires for a touch pointer, so the row had nothing to say on a phone. */}
          {why ? <span className={styles.why}>{why}</span> : null}
        </span>
        <span className={styles.meta}>
          {/* (the restore 2026-10-31 — R-56 · R-57) as the mock reads them: the current stage "current · n days", a done one its days, a future one
              "—", the house's empty mark (the calm build left a future row blank, put the current stage's days in the head and a Won row's date in its place) */}
          {step.state === 'current' ? (
            <>
              <span className={styles.current}>current</span>
              <span className={styles.dot}>·</span>
              <span>{step.days === null ? EMPTY : daysLabel(step.days)}</span>
            </>
          ) : step.state === 'done' ? (
            <span>{step.days === null ? EMPTY : daysLabel(step.days)}</span>
          ) : (
            <span>{EMPTY}</span>
          )}
        </span>
      </span>
      <Icon name="keyboard_arrow_right" size={20} className={styles.chevron} />
    </button>
    )
    return why ? <Tooltip key={step.stage} label={why}>{row}</Tooltip> : row
  })

  const contactDetail = lastContact ? [channelLabel(lastContact.channel), lastContact.outcome].filter(Boolean).join(' · ') : 'None logged yet'
  return (
    <Card
      title="Lead stages"
      headGap={8}
      metaRight={`${daysLabel(daysInPipeline)} in pipeline`}   /* (the restore 2026-10-31 — R-56) the lead's age in the pipeline, the mock's head */
      onOpen={onOpen}
      openLabel="Open lead stages"
      testId="lead-stages"
    >
      <div className={styles.body} data-parked={parked ? '' : undefined}>
        <div className={styles.group}>{rows}</div>
        {parked ? (
          <>
            <CardRule inset={0} />
            <button
              type="button"
              className={styles.row}
              data-state={parked.stage === 'Lost' ? 'lost' : 'hold'}
              onClick={() => onOpenStage(parked.stage)}
            >
              {/* Lost takes the FILLED cancel, as every other status glyph on this card is now filled (REG-222). */}
              {parked.stage === 'Lost'
                ? <Icon name="cancel" size={20} weight={300} fill className={styles.icon} />
                : <Icon name="timelapse" size={20} className={styles.icon} />}
              <span className={styles.label}>
                <span className={styles.nameGroup}>
                  <span className={styles.name}>{stageLabel(parked.stage)}</span>
                  {/* (REG-607) The reason the lead was parked, and its detail — 1.0's close wizard records both; the row reads them back. */}
                  {/* (Dane UAT 5.13) On Hold's till is a date to plan by: it wears its day, as the listing's On hold till does. */}
                  {parked.stage === 'On Hold' && parked.till ? (
                    <span className={styles.till}>till {dayLong(new Date(parked.till))}{parked.reason ? ` · ${parked.reason}` : ''}</span>
                  ) : parked.reason ? (
                    <span className={styles.till} title={`${parked.reason}${parked.detail ? ` · ${parked.detail}` : ''}`}>{parked.reason}{parked.detail ? ` · ${parked.detail}` : ''}</span>
                  ) : null}
                </span>
                <span className={styles.meta}><span>{daysLabel(parked.days)}</span></span>
              </span>
              <Icon name="keyboard_arrow_right" size={20} className={styles.chevron} />
            </button>
          </>
        ) : null}
        {/* (REG-600 · REG-608 · REG-611, restyled REG-614) The lead's follow-up lines — last contact, next follow-up, response time —
            after the stages, on the stage rows' own grammar (a 36px row: icon 20 · name · caption · meta · chevron), past a rule as
            the parked row is. They were grey boxes with uppercase labels above the stages (the owner, 2026-09-24: "visually off"). */}
        <CardRule inset={0} />
        <div className={styles.group} data-testid="follow-up-lines">
          <button type="button" className={styles.row} data-testid="last-contact" data-line="" data-empty={lastContact ? undefined : ''} onClick={onOpenContact}>
            <Icon name="chat" size={20} weight={300} className={styles.icon} />
            <span className={styles.label}>
              <span className={styles.nameGroup}>
                <span className={styles.name}>Last contact</span>
                {contactDetail ? <span className={styles.till}>{contactDetail}</span> : null}
              </span>
              {lastContact ? <span className={styles.meta}><span>{day(lastContact.at)}</span></span> : null}   {/* the date alone — the time is the Notes tab's; (T-08) none, nothing */}
            </span>
            <Icon name="keyboard_arrow_right" size={20} className={styles.chevron} />
          </button>
          <button type="button" className={styles.row} data-testid="next-follow-up" data-line="" data-empty={nextFollowUp ? undefined : ''} data-wrap="" onClick={nextFollowUp ? onOpenFollowUp : onSetFollowUp}>
            <Icon name="event" size={20} weight={300} className={styles.icon} />
            <span className={styles.label}>
              <span className={styles.nameGroup}>
                <span className={styles.name}>Next follow-up</span>
                <span className={styles.till}>{nextFollowUp ? nextFollowUp.title : 'None — add one'}</span>   {/* (the calm UI build — W-570) the row's press sets one */}
              </span>
              <span className={styles.meta}>
                {/* (Dane UAT 5.05 · 5.13) date · time, as REG-608 has it. (the consistency round 2026-11-25 — A4-18) In the to-dos' own words (`dueChip`), on
                    the studio's day as Open to-dos says it: "Today · 10:00 AM" — the same to-do read "Today · 10:00 AM" in Open to-dos and "Tue 24 Nov ·
                    10:00 AM" here; past its day "Mon 23 Nov · 10:00 AM · overdue" in red (the word "overdue" in front of it went; it rides at the end since Overdue again 2026-11-25) */}
                {nextFollowUp ? (() => {
                  const chip = now !== undefined ? dueChip(nextFollowUp.dueAt, false, now)   /* (R10-7) dueChip reads the studio's day itself */ : null
                  const late = chip ? chip.tone === 'late' : nextFollowUp.overdue
                  return <span className={late ? styles.overdue : undefined} data-overdue={late ? '' : undefined}>{chip ? chip.text : due(nextFollowUp.dueAt)}</span>
                })() : null}
              </span>
            </span>
            <Icon name="keyboard_arrow_right" size={20} className={styles.chevron} />
          </button>
          {responseTime ? (
            onOpenInsights ? (
              <button type="button" className={styles.row} data-testid="response-time" data-line="" onClick={onOpenInsights}>
                <Icon name="hourglass_top" size={20} weight={300} className={styles.icon} />
                <span className={styles.label}>
                  <span className={styles.nameGroup}>
                    <span className={styles.name}>Time to first contact</span>
                    <span className={styles.till}>{responseTime}</span>
                  </span>
                </span>
                <Icon name="keyboard_arrow_right" size={20} className={styles.chevron} />
              </button>
            ) : (
              <div className={styles.row} data-testid="response-time" data-line="" data-static="">
                <Icon name="hourglass_top" size={20} weight={300} className={styles.icon} />
                <span className={styles.label}>
                  <span className={styles.nameGroup}>
                    <span className={styles.name}>Time to first contact</span>
                    <span className={styles.till}>{responseTime}</span>
                  </span>
                </span>
              </div>
            )
          ) : null}
        </div>
      </div>
    </Card>
  )
}
