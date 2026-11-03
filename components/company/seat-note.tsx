'use client'

import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { openSeats, useCredits } from '@/components/credits/credits-client'
import { planRow } from '@/lib/credits/plans'
import { SEAT_FIRST, seatLimitOf, seatTail } from '@/lib/company/member-rules'
import styles from './seat-note.module.css'

/**
 * (REG-4965 · REG-4968, his answers on sx6 and sx9 — the Cut 3 follow-ups 2026-11-03) **The plan's seats, one piece** for every place a member
 * comes to take one: Company › Members' Add member (REG-4875's line and resting press, moved here unchanged), Qanvast Ops › Hangouts' Invite
 * someone new, a Deactivated member's Reactivate / Invite again, and a role change into a seat. Each reads the same summary (the credits
 * store the app shell seeds), says the same line (`seatsFullLine` + `seatTail`) and offers Change seats only where Add member does — the Owner
 * on an active Pro — Studio. The server refuses in the same words (members-actions.ts `seatRefusal`).
 */
export type Seats = {
  /** the plan's seats, null when the plan counts none (Free) or the summary isn't known yet */
  limit: number | null
  /** who changes the plan's seats when it isn't the viewer — an Admin reads the Owner's name */
  who: string | null
  /** the viewer changes the seats here, with Change seats (the Owner on an active Pro — Studio) */
  here: boolean
}
export function useSeats(): Seats {
  const credits = useCredits(null)
  const limit = credits ? seatLimitOf(planRow(credits.planId), credits.seats) : null
  const who = credits?.viewer.canChangePlan ? null : credits?.owner.name ?? 'The Owner'
  const here = !!credits && credits.planId === 'pro_studio' && credits.status === 'active' && !who
  return { limit, who, here }
}
/** The line and its tail, as one sentence — a tooltip's or a snackbar's words. */
export const seatWords = (line: string, seats: Seats): string => `${line} ${seatTail(seats)}`

/** The line inside a dialog, where the press rests: "All 7 seats on your plan are used — add a seat for Nadia first. A seat more is S$35 a
    month." with Change seats for the Owner on Pro — Studio (Seats opens over the dialog). */
export function SeatFullNote({ line, seats, testId, change }: { line: string; seats: Seats; testId: string; /** Change seats' own handle */ change: { testId: string } }) {
  return (
    <p className={styles.note} data-testid={testId} data-refused="">
      <Icon name="info" size={18} weight={300} className={styles.icon} />
      <span>{seatWords(line, seats)}{seats.here ? <> <Button appearance="text" onPress={() => openSeats({ nested: true })} data-testid={change.testId}>Change seats</Button></> : null}</span>
    </p>
  )
}

/** The press that rests while no seat is free — it says "Add a seat first" on a hover or a tap (the house refused control); the line beside it
    says what to do. `label` is the press's own word (Add member · Invite). */
export function SeatRest({ label, testId, tip = SEAT_FIRST, appearance }: { label: string; testId: string; tip?: string; appearance?: 'text' }) {
  return <Tooltip label={tip}><span data-testid={testId}><Button isDisabled {...(appearance ? { appearance } : {})}>{label}</Button></span></Tooltip>
}

/** A Deactivated member's verb while no seat is free: Change seats beside it where Add member offers it, the verb resting with the whole line
    on a hover or a tap. */
export function SeatRestRow({ label, line, seats, testId }: { label: string; line: string; seats: Seats; testId: string }) {
  return (
    <span className={styles.pair}>
      {seats.here ? <Button appearance="text" onPress={() => openSeats()} data-testid={`${testId}-change`}>Change seats</Button> : null}
      <SeatRest label={label} testId={testId} tip={seatWords(line, seats)} appearance="text" />
    </span>
  )
}
