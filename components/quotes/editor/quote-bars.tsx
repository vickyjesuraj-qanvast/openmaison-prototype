'use client'

import { versionPhrase } from '@/lib/quotes/diff'
import { useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ago } from '@/lib/templates/ago'
import { approvalTone } from '@/components/om/approval-mark'   // (Round 19, ASK-C — REG-8000) the tone of a bar while an approval waits in it
import { lockWho } from '@/lib/quotes/policy'   // (the pending calls build 2026-11-03 — card c06)
import { ChecksStrip, ChecksToggle } from '@/components/quotes/send/approval-checks'   // (UAT round 2026-11-01, item 7)
import type { SendCheck, SendChecks } from '@/lib/quotes/send-checks'
import styles from './template-bar.module.css'

/**
 * (REG-624, quote editor parity Q-22) The approval bar under the tabs — template approval's bar (REG-501) in the quote editor's own banner.
 * Waiting: who sent it for approval and when; an approver gets Request changes · Approve, anyone else reads that it waits.
 * Sent back: the approver's note with who and when, until the quote is sent again (or dismissed for this visit).
 */
export function ApprovalBar({ waiting, changes, canApprove, now, busy, onApprove, onRequestChanges, onDismiss, checks = null, onShowLines }: {
  /** (UAT round 2026-11-01, item 7) `to` — the member it was sent to (`toMe` when that is the viewer); `note` — the sender's note for them */
  waiting: { by: string | null; at: number | null; to?: string | null; toMe?: boolean; note?: string | null } | null
  changes: { by: string | null; at: number; note: string } | null
  canApprove: boolean
  now: number
  busy: boolean
  onApprove: () => void
  onRequestChanges: () => void
  onDismiss: () => void
  /** (item 7 — Q-B5) the checks, shown again to whoever approves it: "4 checks ▾" folds them open under the bar, each a Show lines */
  checks?: SendChecks | null
  onShowLines?: (c: SendCheck) => void
}) {
  /* (item 7) the fold opens on its own for whoever approves it while there is something to look at — Q-B5 asked for "clear warnings" */
  const [checksOpen, setChecksOpen] = useState(() => canApprove && !!checks?.toLook)
  if (waiting) {
    return (
      <>
        <div className={`${styles.bannerAwait} ${approvalTone.bar}`} role="status" data-testid="approval-bar" data-tone="await">   {/* (Round 19, ASK-C — REG-8077) the house's waiting tone, never the Signed lock's purple */}
          <span className={styles.bannerIcon}><Icon name="approval" size={20} weight={300} /></span>
          <span className={styles.bannerText}><b>{waiting.by ?? 'A designer'}</b> sent this quote{waiting.toMe ? ' to you' : waiting.to ? <> to <b data-testid="approval-to">{waiting.to}</b></> : null} for approval{waiting.at ? ` ${ago(waiting.at, now)}` : ''}.{waiting.note ? <> <i data-testid="approval-note" className={styles.bannerNote}>“{waiting.note}”</i></> : null}
            {checks ? <> <ChecksToggle checks={checks} open={checksOpen} onToggle={() => setChecksOpen((o) => !o)} /></> : null}</span>
          {canApprove ? (
            <span className={styles.bannerActions}>
              <Button variant="secondary" appearance="outlined" onPress={onRequestChanges} isDisabled={busy}>Request changes</Button>   {/* (Round 19, ASK-C) outlined — Approve is the screen's one filled button */}
              <Button onPress={onApprove} isDisabled={busy}>Approve</Button>
            </span>
          ) : <span className={styles.bannerWait}>{waiting.to ? `Waiting for ${waiting.to}` : 'Waiting for an Owner, an Admin or the backup approver'}</span>   /* (Round 19, ASK-C) the words stay: the mark is in the header */}
        </div>
        {checks && checksOpen ? <ChecksStrip checks={checks} onShowLines={onShowLines} /> : null}
      </>
    )
  }
  if (changes) {
    return (
      <div className={styles.banner} role="status" data-testid="approval-bar" data-tone="changes">
        <span className={styles.bannerIcon}><Icon name="edit" size={20} weight={300} /></span>
        <span className={styles.bannerText}><b>Changes requested</b>{changes.by ? ` by ${changes.by}` : ''} {ago(changes.at, now)} — <i>{changes.note}</i> <span className={styles.bannerHint}>Send it again when it’s ready.</span></span>
        <Tooltip label="Dismiss"><IconButton icon="close" label="Dismiss" size={24} variant="bare" iconSize={20} onClick={onDismiss} /></Tooltip>
      </div>
    )
  }
  return null
}

/**
 * (REG-624, parity Q-04) No hard lock: a quote the client has — sent, confirmed or signed — still edits, and says so. The banner names what
 * the client has and offers Revise, which keeps that version whole and starts the next one.
 * (the pending calls build 2026-11-03 — card c06, his call 6; reverses Q-04 for Confirmed and Signed) Once confirmed or signed, the lines, Terms
 * and Notes stay as the client agreed them — the banner says so, naming the client (`client`); With client still edits, as before.
 */
export function SentBanner({ status, version, r = false, at, confirmedBy, now, onRevise, validityEnded = null, onMove, variation = false, signedTotal = null, opened = null, markedBy = null, closed = null, client = null, onVariation = null, onWon = null }: { status: 'Sent to Client' | 'Confirmed' | 'Signed'; version: number; /** (UAT round 2026-11-01, wave A — item 5) the version's name is R1 / R2 when the quote's number carries the studio's revision suffix */ r?: boolean; at: number | null; confirmedBy: string | null; now: number; onRevise: () => void; /** (REG-625, parity Q-29) the Valid until that has passed, while the client still has it — said, never blocked */ validityEnded?: string | null
  /** (fix-D, D-24 · REG-1055) a variation order is named as one, and approved (its Confirmed) */
  variation?: boolean
  /** (UX audit Q1) The lead is still before Quote Sent: its next stage, as the banner's own action (the Move stage window, this quote picked). */
  onMove?: (() => void) | null
  /** (pending modules S03 — 1.0 froze the contract value at signing) the total as signed, when an edit since has moved today's away from it */
  signedTotal?: string | null
  /** (pending modules S04 — 1.0's view count) the client opened it on their link since it went out: the last time, and how many times */
  opened?: { at: number; count: number } | null
  /** (S44F — NB-04) Confirmed by hand from a status menu: the member who marked it, as a variation order's record says */
  markedBy?: string | null
  /** (UAT round 2026-11-01, rows 514 · 515) its client link is closed — another quote on the lead was confirmed or signed since it went out */
  closed?: { number: string; word: string; at: number } | null
  /** (card c06) the client's name — "Its details, lines, Terms and Notes stay as Ryan signed them" (B14) */
  client?: string | null
  /** (Round 19, ASK-E — REG-8071) Signed or Confirmed: *Add a variation order* — a change to what the client signed, with no project needed */
  onVariation?: (() => void) | null
  /** (Round 19, DOC-23 — REG-8086) Signed on a lead that isn't Won yet: the lead's next step, as the phone's Next card offers it */
  onWon?: (() => void) | null }) {
  /* (fix-G, G-13) a date reads "on 9 Sep ’26" — never "version 1 9 Sep" */
  const said = at ? ago(at, now) : ''
  const when = at ? (/ago$|^just now$/.test(said) ? ` ${said}` : ` on ${said}`) : ''
  const noun = variation ? 'variation order' : 'quote'
  /* (pending modules S04) "they opened it" — the follow-up cue, as the contract's banner says it (REG-633) */
  const seen = opened ? <>, <b data-testid="quote-opened">opened {ago(opened.at, now)}{opened.count > 1 ? ` (${opened.count} times)` : ''}</b></> : null
  /* (card c06, invented copy — the card's) what stays as the client agreed it, by the client's first name */
  const who = lockWho(client ?? confirmedBy)
  const verb = status === 'Signed' ? 'signed' : variation ? 'approved' : 'confirmed'
  /* (Yash's designs 2026-11-05, B14) General info joins the lock — its details are named first */
  const kept = <span data-testid="lock-words">Its details, lines, Terms and Notes stay as {who} {verb} them; to change them, revise</span>
  const text = status === 'Sent to Client'
    ? <>Sent to the client{when}{seen} — they have {versionPhrase(version, r)}. Edits here change what they see on their link; to change the {noun} and keep what they saw, revise it.</>
    : status === 'Confirmed' && markedBy
      ? <>Marked {variation ? 'approved' : 'confirmed'} by <b data-testid="marked-by">{markedBy}</b>{when} — {versionPhrase(version, r)}. {kept} — this version stays as it was {variation ? 'approved' : 'confirmed'}.</>
    : status === 'Confirmed' && variation
      ? <><b>{confirmedBy ?? 'The client'}</b> approved {versionPhrase(version, r)}{when}. {kept} — this version stays as they approved it.</>
    /* (Round 19, DOC-12 — REG-8084) said once: who, when, locked — the one Revise beside it; the Items card keeps only its lock glyph */
    /* (r19 regression 2026-12-03, bug fix) "by" names who did it — the name typed on the link (`confirmed_by`) — and the client only when the
       record holds none (a signed upload): a quote Olivia confirmed on Harpreet's link said "Confirmed by Harpreet" */
    : <span data-testid="lock-words">{status === 'Signed' ? 'Signed' : 'Confirmed'} by <b>{lockWho(confirmedBy ?? client)}</b>{when} — locked.</span>
  return (
    <div className={styles.banner} role="status" data-testid="sent-banner" data-tone="sent">
      <span className={styles.bannerIcon}><Icon name={status === 'Signed' ? 'lock' : status === 'Confirmed' ? 'task_alt' : 'send'} size={20} weight={300} /></span>
      <span className={styles.bannerText}>{text}{validityEnded ? <> <b data-testid="validity-ended">The price was valid until {validityEnded}.</b> Change Valid until if it still stands.</> : null}
        {closed && status === 'Sent to Client' ? <> <b data-testid="link-closed">Its link is closed</b> — {closed.number} was {closed.word} {((x) => (/ago$|^just now$/.test(x) ? x : `on ${x}`))(ago(closed.at, now))}; the client sees a notice. Send it again to open it.</> : null}   {/* (rows 514 · 515, invented copy) */}
        {signedTotal ? <> <b data-testid="signed-total">The client signed for {signedTotal}</b> — edits here don’t change the contract; a change after signing is a variation order.</> : null}</span>
      <span className={styles.bannerActions}>
        {/* (Round 19, ASK-E — REG-8071) the text button: a change to what the client signed, just the change on its link */}
        {onVariation && !variation ? <Button appearance="text" onPress={onVariation} data-testid="banner-variation">Add a variation order</Button> : null}
        <Button variant="secondary" appearance="outlined" onPress={onRevise}>Revise — new version</Button>
        {onWon ? <Button onPress={onWon} data-testid="move-to-won">Move to Won</Button> : null}
        {onMove ? <Button onPress={onMove} data-testid="move-to-quote-sent">Move to Quote Sent</Button> : null}
      </span>
    </div>
  )
}

/**
 * (Round 19, DOC-01 — REG-8081; the audit's blocker) A variation order the client declined on its link: its editor said "With client" and "they have
 * version 1" while the client's own page said Declined. The banner names who, when and their words, and what is next — the order is the studio's
 * again: revise it, or archive it. *(invented copy)* Only a variation order can be declined on its link (app/quotes/decline-actions.ts).
 */
export function DeclinedBanner({ by, at, note, now, onRevise }: { by: string | null; at: number; note: string | null; now: number; onRevise: () => void }) {
  const said = ago(at, now)
  const when = /ago$|^just now$/.test(said) ? ` ${said}` : ` on ${said}`
  return (
    <div className={styles.banner} role="status" data-testid="declined-bar" data-tone="changes">
      <span className={styles.bannerIcon}><Icon name="cancel" size={20} weight={300} /></span>
      <span className={styles.bannerText}><b data-testid="declined-by">{by ?? 'The client'}</b> declined this{when}{note ? <> — <i data-testid="declined-note">“{note.replace(/[.!?]+$/, '')}”</i></> : null}. <span className={styles.bannerHint}>Revise it or archive it.</span></span>
      <span className={styles.bannerActions}>
        <Button variant="secondary" appearance="outlined" onPress={onRevise}>Revise — new version</Button>
      </span>
    </div>
  )
}
