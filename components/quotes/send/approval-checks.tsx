'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { ChoiceCard } from '@/components/om/choice-card'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { Sheet } from '@/components/om/sheet'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { FieldError } from '@/components/leads/move-stage/fields'
import { firstOf, managerWords, memberOnWords, type ApprovalChoice, type ApprovalRoute } from '@/lib/quotes/approval-route'
import { toLookWords, type SendCheck, type SendChecks } from '@/lib/quotes/send-checks'
import styles from './approval-checks.module.css'

/**
 * (UAT round 2026-11-01, item 7 — rows 618 · 651 and Urban Home's Q-B5; the proposal's "A second pair of eyes before sending", built as
 * drawn: his call d) The pieces of the approval's two moments, on the house parts — the Dialog (a bottom sheet on a phone, REG-353), the
 * Sheet, ChoiceCard, TextField and the DS text button:
 *   · `CheckRows`         the checks as rows — a glyph in the check's tone, what it found, its lines or figures, Show lines;
 *   · `ApprovalDialog`    Send for approval: who approves it (the other member · a pick · alone, with its red warning · the studio's
 *                         approvers), the checks, a note for them — shown at Send;
 *   · `ChecksStrip`       the approval bar's fold: the checks in a line, each a Show lines;
 *   · `ChecksSheet`       the Quote screen's sheet for whoever approves it on a phone or a tablet: the checks with Request changes · Approve.
 * Checks warn and never block (the page's recommendation). Every sentence here is invented copy, logged under REG-3840…3869.
 */

const GLYPH: Record<SendCheck['tone'], string> = { error: 'error', warn: 'warning', info: 'info', ok: 'check_circle' }

/** The checks as rows. `onShowLines` — a check with lines offers Show lines (the Items table shows only those lines). */
export function CheckRows({ checks, onShowLines, testId = 'send-checks' }: { checks: SendCheck[]; onShowLines?: (c: SendCheck) => void; testId?: string }) {
  return (
    <ul className={styles.rows} data-testid={testId}>
      {checks.map((c) => (
        <li key={c.key} className={styles.row} data-tone={c.tone} data-check={c.key}>
          <span className={styles.glyph} aria-hidden><Icon name={GLYPH[c.tone]} size={20} fill /></span>
          <span className={styles.text}>
            <span className={styles.title}>{c.title}</span>
            {c.detail ? <span className={styles.detail}>{c.detail}</span> : null}
          </span>
          {c.ids.length && onShowLines ? (
            <span className={styles.show}><Button appearance="text" onPress={() => onShowLines(c)} data-testid={`show-lines-${c.key}`} aria-label={`Show lines — ${c.title}`}>Show lines</Button></span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

/** The dialog's first choice for a route: the one other member, nobody yet for a pick, the studio's approvers when alone (the safer way). */
const firstChoice = (r: ApprovalRoute): ApprovalChoice | null => (r.kind === 'one' || r.kind === 'manager' ? { to: 'member', memberId: r.member.id } : r.kind === 'pick' ? null : { to: 'studio' })   // (card c25) a Designer's manager first
const sameChoice = (a: ApprovalChoice | null, b: ApprovalChoice) => !!a && a.to === b.to && (a.to !== 'member' || (b.to === 'member' && a.memberId === b.memberId))

/**
 * Send for approval (the proposal's drawing, desk 1440 and the phone's sheet): who approves it, the checks, a note — Cancel · Send for
 * approval ("Approve" once the sender, alone on the lead, approves it themselves).
 */
export function ApprovalDialog({ open, onClose, route, studioNames, where, place = 'lead', checks, busy = false, onShowLines, onSend }: {
  open: boolean; onClose: () => void
  route: ApprovalRoute
  /** "Dane or Hui Min" */
  studioNames: string
  /** "Harpreet Kaur’s lead" · a variation order's "Kevin Ng’s project" */
  where: string
  /** a variation order's members are its project's */
  place?: 'lead' | 'project'
  checks: SendChecks
  busy?: boolean
  onShowLines: (c: SendCheck) => void
  onSend: (choice: ApprovalChoice, note: string) => void
}) {
  const [choice, setChoice] = useState<ApprovalChoice | null>(() => firstChoice(route))
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  /* each opening starts from the route as it stands (render-phase adjust) */
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setChoice(firstChoice(route)); setNote(''); setTried(false) } }
  const self = choice?.to === 'self'
  const named = choice?.to === 'member' ? (route.kind === 'one' || route.kind === 'manager' ? route.member : route.kind === 'pick' ? route.members.find((m) => m.id === choice.memberId) ?? null : null) : null
  const noteFor = named ? `Note for ${firstOf(named.name)}` : 'Note for the approver'
  const pickError = tried && !choice ? 'Pick who approves it' : undefined
  const submit = () => { if (!choice) { setTried(true); return } onSend(choice, self ? '' : note.trim()) }
  const studioCard = { to: 'studio' } as const
  return (
    <Dialog open={open} onClose={onClose} title="Send for approval" size="modal" width={600} closeOnScrim={false}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button><Button onPress={submit} isDisabled={busy} data-testid="approval-send">{self ? 'Approve' : 'Send for approval'}</Button></>}>
      <div className={styles.body} data-testid="approval-dialog" data-route={route.kind}>
        <section className={styles.part} aria-labelledby="approval-who">
          <span id="approval-who" className={styles.caption}>Who approves it</span>
          {route.kind === 'studio' ? (
            <div className={styles.who} data-testid="approval-who-studio">
              <span className={styles.whoGlyph} aria-hidden><Icon name="group" size={20} weight={300} /></span>
              <span className={styles.text}><span className={styles.title}>{studioNames}</span><span className={styles.detail}>An Owner or an Admin approves it</span></span>
            </div>
          ) : route.kind === 'manager' ? (
            /* (the pending calls build 2026-11-03 — card c25, as drawn) the Designer's manager by name, why them, and the way to an Owner or Admin instead */
            <>
              {choice?.to === 'studio' ? (
                <div className={styles.who} data-testid="approval-who-studio">
                  <span className={styles.whoGlyph} aria-hidden><Icon name="group" size={20} weight={300} /></span>
                  <span className={styles.text}><span className={styles.title}>{studioNames}</span><span className={styles.detail}>An Owner or an Admin approves it</span></span>
                </div>
              ) : (
                <div className={styles.who} data-testid="approval-who-manager">
                  <span className={styles.whoGlyph} aria-hidden><Icon name="person" size={20} weight={300} /></span>
                  <span className={styles.text}><span className={styles.title}>{route.member.name}</span><span className={styles.detail}>{managerWords(route.member.name)}</span></span>
                </div>
              )}
              <p className={styles.alt}>
                {choice?.to === 'studio'
                  ? <Button appearance="text" onPress={() => setChoice({ to: 'member', memberId: route.member.id })} data-testid="approval-to-member">Send to {firstOf(route.member.name)} instead</Button>
                  : <>An Owner or Admin can approve it too. <Button appearance="text" onPress={() => setChoice(studioCard)} data-testid="approval-to-studio">Send to an Owner or Admin instead</Button></>}
              </p>
            </>
          ) : route.kind === 'one' ? (
            <>
              <div role="radiogroup" aria-labelledby="approval-who">
                {choice?.to === 'studio'
                  ? <ChoiceCard title={studioNames} help="An Owner or an Admin" selected onSelect={() => {}} testId="approval-who-studio" />
                  : <ChoiceCard title={route.member.name} help={memberOnWords(route.senderOnLead, where)} selected onSelect={() => {}} testId="approval-who-member" />}
              </div>
              <p className={styles.alt}>
                {choice?.to === 'studio'
                  ? <><Button appearance="text" onPress={() => setChoice({ to: 'member', memberId: route.member.id })} data-testid="approval-to-member">Send to {firstOf(route.member.name)} instead</Button></>
                  : <>An Owner or Admin can approve it too. <Button appearance="text" onPress={() => setChoice(studioCard)} data-testid="approval-to-studio">Send to an Owner or Admin instead</Button></>}
              </p>
            </>
          ) : route.kind === 'pick' ? (
            <>
              <div className={styles.cards} role="radiogroup" aria-labelledby="approval-who" data-testid="approval-pick">
                {route.members.map((m) => <ChoiceCard key={m.id} title={m.name} help={`On ${where}`} selected={sameChoice(choice, { to: 'member', memberId: m.id })} onSelect={() => setChoice({ to: 'member', memberId: m.id })} testId={`approval-pick-${m.id}`} />)}
                <ChoiceCard title="An Owner or an Admin" help={studioNames} selected={choice?.to === 'studio'} onSelect={() => setChoice(studioCard)} testId="approval-pick-studio" />
              </div>
              <FieldError message={pickError} />
            </>
          ) : (
            <>
              <p className={styles.warning} role="alert" data-testid="approval-alone">
                <Icon name="error" size={20} fill />
                <span><b>{route.senderOnLead ? `You’re the only member on this ${place}.` : `No other member is on this ${place}.`}</b> If you approve it yourself, the quote records it as approved by you, alone on the {place}.</span>
              </p>
              <div className={styles.cards} role="radiogroup" aria-labelledby="approval-who">
                <ChoiceCard title="Approve it myself" help="The checks below still apply." selected={self} onSelect={() => setChoice({ to: 'self' })} testId="approval-self" />
                <ChoiceCard title="Send it to an Owner or Admin" help={studioNames} selected={choice?.to === 'studio'} onSelect={() => setChoice(studioCard)} testId="approval-alone-studio" />
              </div>
            </>
          )}
        </section>
        <section className={styles.part} aria-labelledby="approval-checks">
          <span id="approval-checks" className={styles.caption}>Checks · {checks.toLook ? `${checks.toLook} to look at` : 'nothing to look at'}</span>
          <CheckRows checks={checks.checks} onShowLines={(c) => { onClose(); onShowLines(c) }} />
        </section>
        {self ? null : (
          <TextField label={`${noteFor} · optional`} value={note} onChange={setNote} maxLength={300} multiline={2} helper="Anything to look at first" />
        )}
      </div>
    </Dialog>
  )
}

/** The approval bar's fold: what to look at in one line — each a Show lines (the drawing's "2 without a price · 1 priced at cost …"). */
export function ChecksStrip({ checks, onShowLines }: { checks: SendChecks; onShowLines?: (c: SendCheck) => void }) {
  const shown = checks.checks.filter((c) => c.tone !== 'ok' || c.key === 'margin')
  if (!shown.length) return null
  return (
    <div className={styles.strip} data-testid="approval-checks-strip">
      {shown.map((c) => {
        const n = /^(\d+)\s(.*)$/.exec(c.short)
        const words = n ? <><b data-tone={c.tone}>{n[1]}</b> {n[2]}</> : c.key === 'margin' ? <>{c.short.replace(/\s\S+$/, '')} <b>{c.short.split(' ').at(-1)}</b></> : c.short
        return c.ids.length && onShowLines
          ? <Tooltip key={c.key} label={`Show lines — ${c.detail}`}><button type="button" className={styles.stripItem} data-tone={c.tone} onClick={() => onShowLines(c)} data-testid={`strip-${c.key}`}>{words}</button></Tooltip>
          : <span key={c.key} className={styles.stripItem} data-tone={c.tone} data-testid={`strip-${c.key}`}>{words}</span>
      })}
    </div>
  )
}

/** The bar's "4 checks ▾" — the fold's own text button. */
export function ChecksToggle({ checks, open, onToggle }: { checks: SendChecks; open: boolean; onToggle: () => void }) {
  if (!checks.toLook) return null
  return (
    <span className={styles.toggle}>
      <Button appearance="text" onPress={onToggle} aria-expanded={open} data-testid="approval-checks-toggle"
              iconEnd={<span className={styles.chev} data-open={open || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}>{`${checks.toLook} ${checks.toLook === 1 ? 'check' : 'checks'}`}</Button>
    </span>
  )
}

/** The Quote screen's sheet for whoever approves it (≤1024): the checks, then Request changes · Approve in its foot (the drawing's phone). */
export function ChecksSheet({ open, onClose, checks, sentence, busy = false, onShowLines, onApprove, onRequestChanges }: {
  open: boolean; onClose: () => void; checks: SendChecks
  /** "Sarah sent this quote to you for approval 1 hour ago." */
  sentence: string
  busy?: boolean
  onShowLines: (c: SendCheck) => void
  onApprove: () => void
  onRequestChanges: () => void
}) {
  return (
    <Sheet open={open} onClose={onClose} title={toLookWords(checks.toLook)} subtitle={sentence}
           footer={<span className={styles.sheetFoot}><Button variant="secondary" appearance="outlined" size="lg" onPress={onRequestChanges} isDisabled={busy}>Request changes</Button><Button size="lg" onPress={onApprove} isDisabled={busy} data-testid="checks-sheet-approve">Approve</Button></span>}>
      <div className={styles.sheetBody} data-testid="checks-sheet"><CheckRows checks={checks.checks} onShowLines={(c) => { onClose(); onShowLines(c) }} testId="checks-sheet-rows" /></div>
    </Sheet>
  )
}
