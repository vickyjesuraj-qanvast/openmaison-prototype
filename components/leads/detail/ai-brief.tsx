'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Tag } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { Bone } from '@/components/shell/skeleton'
import { GhostField, Line, Slot, Words } from '@/components/shell/ghost-kit'
import { MaisonAnswerPanel, type MaisonView } from '@/components/shell/maison-answer'
import { duration, ease } from '@/lib/motion'
import { isProposal, type MaisonRow, type MaisonSuggestion } from '@/lib/maison-ai'
import { OPEN_PROJECT, briefsFor, type Brief, type BriefLead } from '@/lib/leads/briefs'
import styles from './ai-brief.module.css'

/**
 * Maison AI brief (858:24867) — the gradient card at the top of the Lead Overview's centre column:
 * head (sparkle · "MAISON AI BRIEF" · filled yellow tag) + body (2-line brief with bold runs · two outlined
 * primary buttons). The mock's pager row (dots + ‹ ›) is replaced by a Show more expander (REG-237,
 * user 2026-09-01): the remaining briefs from `briefsFor(stage, lead)` stack below the first card instead of
 * hiding behind a carousel, in the lead form's "Additional info" expander voice.
 * Spec: design-source/context/lead-overview/03-brief-grid.txt.
 *
 * (parity P-33 · Q-02, the owner's pick 2026-10-08) The two buttons act — Maison AI's contract (`{ run | answer | propose }`, lib/maison-ai.ts):
 * `actions` resolves a button's words to what it does (components/leads/detail/use-lead-maison.ts on a lead). A run runs; an answer or a proposal
 * takes the card's body — the FAB sheet's own panel (components/shell/maison-answer.tsx: Back, the answer's rows, Not now · the one button) —
 * and Back, Not now or a done proposal return to the brief. Words with nothing behind them still reach `onAction` (the house "Coming soon").
 * `briefs` hands the card a record's own briefs (a project's, P-02) in place of the lead's `briefsFor(stage, lead)`.
 */
function BriefCard({ brief, onAction, view, onBack, onRow, onDone, ask, single = false, hide, tagWords = false }: {
  brief: Brief; onAction: (label: string) => void
  /** (the calm project 2026-11-21, P5) a button whose step the page already offers elsewhere (a project's Needs your attention row) is not drawn */
  hide?: (label: string) => boolean
  /** (P5) the tag as plain secondary words ("This week") — a project's brief; (the calm lead Overview 2026-11-21) the lead's too ("Met already · log
      the meeting"); the Dashboard's keeps the DS Tag */
  tagWords?: boolean
  /** (the calm UI build 2026-10-27 — audit 2-01) the lead's one card: no tag (the stages card says where the lead is), one action — the
   *  other is the Maison AI sheet's, as are the other briefs' */
  single?: boolean
  /** The pressed action's answer or proposal, in the body's place. */
  view: MaisonView | null; onBack: () => void; onRow: (r: MaisonRow) => void; onDone: () => void
  /** (pending modules S22) the Dashboard's Ask box, between the brief and its two buttons */
  ask?: ReactNode
}) {
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <div className={styles.eyebrow}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma-assets/brief-sparkle.svg" width={17} height={17} alt="" className={styles.sparkle} />
          {/* (the calm UI build 2026-10-27 — W-247 · T-06) the eyebrow says "Maison AI" once, in sentence case */}
          <span className={styles.eyebrowText}>Maison AI</span>
        </div>
        {/* (T-06) a brief's tag is not a status: grey sentence-case words, never the CAPS yellow tag — and none on the lead's one card */}
        {/* (the restore 2026-10-31 — R-51 · R-117, RS3's request) the DS Tag filled yellow again, the mock's ("FRESH LEAD · RESPOND FAST", 858:24867), on
            the lead's card and a project's alike; (the calm UI build — B3's 3-30) an empty tag draws nothing */}
        {single || !brief.tag ? null : tagWords ? <span className={styles.tagWords} data-testid="brief-tag">{brief.tag}</span> : <Tag appearance="filled" color="yellow" className={styles.tag}>{brief.tag}</Tag>}
      </div>
      {view ? (
        <div className={styles.answer} data-testid="brief-answer">
          <MaisonAnswerPanel view={view} onBack={onBack} onRow={onRow} onDone={onDone} />
        </div>
      ) : (
        <div className={styles.body}>
          <p className={styles.text}>
            {brief.text.map((run, i) => (run.bold ? <strong key={i} className={styles.bold}>{run.t}</strong> : <span key={i}>{run.t}</span>))}
          </p>
          {ask ? <div className={styles.ask}>{ask}</div> : null}
          {(() => {
            /* (the calm project 2026-11-21, P5) a step the page already offers is said once — its own row's; a card left with none draws no row */
            const labels = (single ? [brief.actions.find((a) => a !== OPEN_PROJECT) ?? brief.actions[0]] : brief.actions).filter((label) => !hide?.(label))
            return labels.length ? (
              <div className={styles.actions}>
                {labels.map((label) => (
                  <Button key={label} variant="primary" appearance="outlined" onPress={() => onAction(label)}>{label}</Button>
                ))}
              </div>
            ) : null
          })()}
        </div>
      )}
    </div>
  )
}

/** (the project page 2026-11-24 — shared by the brief and its one line) What a button's press does with its suggestion: a run runs; an answer or a
    proposal (given, or read when pressed) is shown — loading first, then what landed (`landed` keeps only the press it answers); words with
    nothing behind them go to `fallback` (the house "Coming soon"). */
export function pressBrief(s: MaisonSuggestion | undefined, label: string, o: { show: (v: MaisonView) => void; landed: (v: MaisonView) => void; fallback: () => void }) {
  if (!s || typeof s === 'string') { o.fallback(); return }
  if (s.run) { s.run(); return }
  const failed = () => o.landed({ kind: 'answer', answer: { title: label, text: 'Couldn’t look that up — please try again' } })
  if (s.propose) {
    const pr = s.propose
    if (typeof pr !== 'function') { o.show({ kind: 'propose', proposal: pr }); return }
    o.show({ kind: 'loading', label })
    void pr().then((x) => o.landed(isProposal(x) ? { kind: 'propose', proposal: x } : { kind: 'answer', answer: x }), failed)
    return
  }
  if (s.answer) {
    const a = s.answer
    if (typeof a !== 'function') { o.show({ kind: 'answer', answer: a }); return }
    o.show({ kind: 'loading', label })
    void a().then((answer) => o.landed({ kind: 'answer', answer }), failed)
    return
  }
  o.fallback()
}

export function AiBrief({
  stage,
  lead,
  onAction,
  actions,
  briefs: given,
  ask,
  single = false,
  hide,
  tagWords = false,
}: {
  /** (the calm project 2026-11-21, P5) a button whose step the page already offers elsewhere is not drawn (a project's Needs your attention rows) */
  hide?: (label: string) => boolean
  /** (P5) the tag in plain secondary words — a project's brief */
  tagWords?: boolean
  /** (the calm UI build 2026-10-27 — audit 2-01) the lead's Overview: ONE card with one action and no Show more — the other briefs' actions
   *  are the Maison AI sheet's (the page registers them). A record's own `briefs` (a project's) keep their stack. */
  single?: boolean
  stage: string
  /** The lead whose stage's briefs the card shows — (pending modules S22) not needed when `briefs` are given (the Dashboard's). */
  lead?: BriefLead
  /** A button whose words resolve to nothing that acts — the page's fallback (the house "Coming soon"). */
  onAction: (label: string) => void
  /** (parity P-33) What each button does — `{ run | answer | propose }`; a plain string (or nothing) falls back to `onAction`. */
  actions?: (label: string) => MaisonSuggestion | undefined
  /** (parity P-02) A record's own briefs, in place of the lead's for `stage`. */
  briefs?: Brief[]
  /** (pending modules S22 — 1.0's chat-first home) The Dashboard's Ask box, on the first card between the brief and its buttons; a page
      without it is as it was. */
  ask?: ReactNode
}) {
  const router = useRouter()
  const briefs = given ?? (lead ? briefsFor(stage, lead) : [])
  // Render-phase adjust: a stage change re-collapses the stack to the new stage's primary brief.
  const [state, setState] = useState({ stage, open: false })
  if (state.stage !== stage) setState({ stage, open: false })
  const open = state.stage === stage && state.open
  /* (parity P-33) The card a button was pressed in shows its answer — keyed by the brief's tag; a stage change drops it with the stack. */
  const [answering, setAnswering] = useState<{ stage: string; tag: string; view: MaisonView } | null>(null)
  if (answering && answering.stage !== stage) setAnswering(null)
  const viewOf = (tag: string) => (answering?.tag === tag ? answering.view : null)
  const back = () => setAnswering(null)
  const row = (r: MaisonRow) => { setAnswering(null); if (r.run) r.run(); else if (r.href) router.push(r.href) }
  /** A press: the run runs; an answer or a proposal (given, or read when pressed) takes the card's body, as it takes the FAB sheet's. */
  const press = (tag: string, label: string) => pressBrief(actions?.(label), label, {
    show: (view) => setAnswering({ stage, tag, view }),
    landed: (view) => setAnswering((a) => (a?.tag === tag && a.view.kind === 'loading' && a.view.label === label ? { stage, tag, view } : a)),
    fallback: () => onAction(label),
  })
  const first = briefs[0]
  const rest = single ? [] : briefs.slice(1)
  if (!first) return null
  const card = (b: Brief) => <BriefCard key={b.tag} brief={b} single={single} onAction={(label) => press(b.tag, label)} view={viewOf(b.tag)} onBack={back} onRow={row} onDone={back} ask={b === first ? ask : undefined} hide={hide} tagWords={tagWords} />

  return (
    <section className={styles.block} aria-label="Maison AI brief" data-expanded={open || undefined}>
      {card(first)}
      <AnimatePresence initial={false}>
        {open && rest.length > 0 ? (
          <motion.div
            key="rest"
            className={styles.rest}
            initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
            animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
            exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
            transition={{ duration: duration.step, ease: ease.standard }}
          >
            <div className={styles.restInner}>
              {rest.map(card)}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {rest.length > 0 ? (
        <div className={styles.toggleRow}>
          <button type="button" className={styles.toggle} aria-expanded={open}
                  onClick={() => setState({ stage, open: !open })}>
            {open ? 'Show less' : 'Show more'}
            <span data-chev><Icon name={open ? 'keyboard_arrow_up' : 'expand_more'} size={20} /></span>
          </button>
        </div>
      ) : null}
    </section>
  )
}

/**
 * (the project page 2026-11-24, P11 · P15 — Vicky's "go with your recommendations and build it") **Maison AI, one line** — the brief's own look
 * (its gradient card and sparkle) made one line: the sentence, then ONE text action; a second waits in the line's ⋮. It speaks only when Maison AI
 * can do something the page doesn't already offer (a project's Schedule — `projectLine`, lib/projects/briefs.ts). A press does what the brief's
 * buttons do (`pressBrief`): a run runs; an answer or a proposal opens under the line, inside the card — the FAB sheet's own panel — and Back,
 * Not now or a done proposal fold it away. `resolve` turns a button's `does` (its suggestion's words) into what it does.
 */
export function AiBriefLine({ text, action, more = [], resolve, onAction, testId = 'maison-line' }: {
  text: { t: string; bold?: boolean }[]
  action: { label: string; does: string }
  more?: { label: string; does: string }[]
  resolve: (does: string) => MaisonSuggestion | undefined
  /** words with nothing behind them — the page's fallback (the house "Coming soon") */
  onAction: (label: string) => void
  testId?: string
}) {
  const router = useRouter()
  const [view, setView] = useState<MaisonView | null>(null)
  const [menu, setMenu] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const press = (a: { label: string; does: string }) => pressBrief(resolve(a.does), a.label, {
    show: setView,
    landed: (v) => setView((cur) => (cur?.kind === 'loading' && cur.label === a.label ? v : cur)),
    fallback: () => onAction(a.label),
  })
  return (
    <section className={styles.block} aria-label="Maison AI" data-testid={testId}>
      <div className={`${styles.card} ${styles.lineCard}`}>
        <div className={styles.line}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma-assets/brief-sparkle.svg" width={17} height={17} alt="" className={styles.sparkle} />
          <p className={styles.lineText} data-testid={`${testId}-text`}>
            {text.map((run, i) => (run.bold ? <strong key={i} className={styles.bold}>{run.t}</strong> : <span key={i}>{run.t}</span>))}
          </p>
          <span className={styles.lineActions}>
            <Button variant="primary" appearance="text" onPress={() => press(action)} data-testid={`${testId}-action`}>{action.label}</Button>
            {more.length ? (
              <span ref={anchor} className={styles.lineMore}>
                <Tooltip label="More from Maison AI" disabled={menu}>
                  <IconButton icon="more_vert" label="More from Maison AI" variant="bare" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)} data-testid={`${testId}-more`} />
                </Tooltip>
                <PortalMenu open={menu} anchor={anchor} onClose={() => setMenu(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle="Maison AI">
                  {more.map((m) => <DropdownItem key={m.label} onSelect={() => { setMenu(false); press(m) }} testId={`${testId}-more-item`}>{m.label}</DropdownItem>)}
                </PortalMenu>
              </span>
            ) : null}
          </span>
        </div>
        {view ? (
          <div className={styles.lineAnswer} data-testid="brief-answer">
            <MaisonAnswerPanel view={view} onBack={() => setView(null)} onDone={() => setView(null)}
                               onRow={(r) => { setView(null); if (r.run) r.run(); else if (r.href) router.push(r.href) }} />
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** (the project page 2026-11-24) Maison AI's one line, as a ghost — the card, the sparkle, the sentence and its text action, on the line's classes. */
export function AiBriefLineGhost({ more = false }: { more?: boolean }) {
  return (
    <div className={styles.block} aria-hidden>
      <div className={`${styles.card} ${styles.lineCard}`}>
        <div className={styles.line}>
          <Bone w={17} h={17} r="50%" />
          <span className={styles.lineText}><Line w="58%" lh={20} h={12} /></span>
          <span className={styles.lineActions}><Line w={128} lh={36} h={12} />{more ? <Slot kind="icon" /> : null}</span>
        </div>
      </div>
    </div>
  )
}

/**
 * (parity P-07 · REG-708) The brief's ghost on its own classes — the card, its head with "MAISON AI BRIEF" in the eyebrow's words and the tag's
 * box, two lines of the brief, the two buttons — then the Show more row. The lead Overview's ghost draws it; a record with the brief (a project's
 * Overview, P-02) draws the same one.
 */
export function AiBriefGhost({ more = true, ask = false, single = false, actions, tagWords = false, tagW = 64 }: { more?: boolean; /** (pending modules S22) the Dashboard's Ask box under the brief */ ask?: boolean
  /** (the calm lead Overview 2026-11-21) the tag's words' width — a project's "This week" 64 (the default), a lead's longer */ tagW?: number
  /** (the calm project 2026-11-21, P5) how many buttons the card draws — the page's count (a project's brief drops the ones a Needs row offers);
      none given: one for `single`, else two */ actions?: number
  /** (P5) the tag as words, a project's brief */ tagWords?: boolean
  /** (the calm UI build 2026-10-27) one card — no tag, one button. (the restore 2026-10-31 — R-49 · R-50) the lead's Overview draws the stack
   *  and its Show more again, the defaults */ single?: boolean }) {
  return (
    <div className={styles.block} aria-hidden>
      <div className={styles.card}>
        <div className={styles.head}>
          <div className={styles.eyebrow}>
            <Bone w={17} h={17} r="50%" />
            <Words className={styles.eyebrowText}>Maison AI</Words>
          </div>
          {single ? null : tagWords ? <span className={styles.tagWords}><Line w={tagW} lh={16} h={10} /></span> : <Slot kind="chip" w={156} className={styles.tag} />}
        </div>
        <div className={styles.body}>
          <div className={styles.ghostText}><Line w="94%" lh={20} h={12} /><Line w="62%" lh={20} h={12} /></div>
          {ask ? <div className={styles.ask}><GhostField say="Answers from your records" /></div> : null}
          {(() => { const n = actions ?? (single ? 1 : 2); return n > 0 ? <div className={styles.actions}><Slot kind="btn" w={168} />{n > 1 ? <Slot kind="btn" w={196} /> : null}</div> : null })()}
        </div>
      </div>
      {more ? <div className={styles.toggleRow}><Line w={92} lh={20} h={12} /></div> : null}
    </div>
  )
}
