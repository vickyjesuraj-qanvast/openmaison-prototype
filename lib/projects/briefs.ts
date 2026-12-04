/**
 * (parity P-02 · A-02 · D-03) Maison AI briefs on a project's Overview — the lead Overview's MAISON AI BRIEF card (858:24867, `AiBrief`,
 * REG-237's Show more) written from the project's own records, one primary brief per stage:
 *   Setting up  → what is still missing (Getting started's open items, the first one named);
 *   In progress → the top reason it needs attention (the Project stages card's first red row) — else where the schedule stands;
 *   On hold     → since when, why and when it resumes;
 *   Completed   → the closing summary (contract against collected, days against the plan, milestones that finished late).
 * Behind Show more: what waits on the client, and where the schedule stands, when the primary did not already say it.
 *
 * Each brief's two buttons are the project's own Maison AI suggestions (components/projects/use-project-maison.ts, `BRIEF_ACTIONS` below) —
 * a press does exactly what the FAB's does: it answers in the sheet, proposes and runs the page's own action, or opens the record (Q-02).
 *
 * INVENTED COPY in the voice of lib/leads/briefs.ts (one situational sentence, one bold nudge, one consequence), every figure from the
 * records — no invented statistics: a project's brief reports, it does not forecast. Pure: no clock (`now` is handed in), no randomness.
 *
 * (simplify S-01 · P1-06, the owner's "build everything" 2026-10-09 — revises P-02's brief) The brief never describes the page: its tag names the
 * week, never a count ("This week"); its sentence says what the lists below don't — the week's movement and the next decision ("Carpentry
 * fabrication runs to 30 Oct. **Painting starts 2 Nov — it waits on Benjamin for paint colours.**"); its first button acts on the top Needs you
 * row (the header's own action, `top`). One card: the Schedule and Waiting briefs are gone (Needs you, With {client} and Coming up say them),
 * so Show more no longer appears.
 */
import type { Brief } from '@/lib/leads/briefs'
import { dayWords, daysSince, displayDateNear, displayDayNear, moneyCard, studioDayNumber, possessive } from '@/lib/format'   // (the calm project 2026-11-21, P7) this year's dates without their year
import type { ClosingSummary } from './handover-model'
import type { Hold } from './hold'
import { holdSince, resumeLine } from './hold'
import type { ProjectStage } from './model'
import { dateOfDay, dayOf } from './schedule-model'
import { wordsFor } from '@/lib/menu/model'

/** The suggestions a brief's buttons name — their labels ARE the suggestions' (the sheet resolves a press by its words). */
export const BRIEF_ACTIONS = {
  setup: 'What is still to set up?',
  attention: 'What needs attention?',
  overdue: 'What is overdue on this project?',   // (parity P-34) "overdue" for a milestone past its day now
  get task() { return `Add ${wordsFor('todo').a} for the next step` },   // (Call it…, REG-5469) read when the button is drawn and pressed
  update: 'Draft an update about this week',
  compliance: 'What compliance is still to do?',
  summary: 'Summarise the project',
  /** (pending modules S14 — 1.0's review request to "project clients") a finished home is the moment a client reviews the studio */
  review: 'Ask for a review',
} as const

/** (the calm project 2026-11-21, P5) A brief's button whose step a Needs your attention row offers under other words — the same door: the week's
    update ("Draft an update about this week" ↔ the "Send {client} this week’s update" row, both Updates' weekly draft). */
const BRIEF_DOORS: Readonly<Record<string, readonly string[]>> = { [BRIEF_ACTIONS.update]: ['week-update'] }
/**
 * (the calm project 2026-11-21, P5 — "Record a payment" stood three times on one screen: the header's button, the brief, the Needs row) Whether a
 * Needs your attention row already offers a brief's button — the row's own step in the header's words (`headerLabel`, so the top row is the brief's
 * first button), or the same door under other words (`BRIEF_DOORS`). The brief keeps its sentence and draws only the buttons no row offers. Pure.
 */
export function offeredByNeeds(label: string, rows: readonly { kind: string; words: string }[]): boolean {
  return rows.some((r) => r.words === label || (BRIEF_DOORS[label]?.includes(r.kind) ?? false))
}

/** What the briefs read — the Overview's own records (lib/projects/queries.ts `ProjectDetail`), nothing fetched for them. */
export type ProjectBriefFacts = {
  stage: ProjectStage
  hold: Hold | null
  /** The client's first name. */
  client: string
  direct: boolean
  /** Getting started, in its own order. */
  setup: { key: string; label: string; help: string; done: boolean }[]
  /** The Project stages card's red rows, heaviest first, and what waits on the client. */
  attention: { key: string; text: string; caption?: string }[]
  waiting: { key: string; text: string }[]
  /** The schedule: done of all, and the next open milestone (day numbers). */
  schedule: { done: number; total: number; next: { title: string; start: number; end: number; status: string } | null } | null
  /** A completed project's closing summary (money only for whoever sees it). */
  closing: ClosingSummary | null
  /** (Round 19, PRJ-14) The hold's own Needs row is on the page: the brief never restates its day, its reason or its resume date — it speaks to what is next */
  holdSaid?: boolean
  /** (simplify S-01) The top Needs you row's header words — the brief's first button acts on it; null when nothing waits on the viewer. */
  top?: string | null
  /** (simplify S-01) The milestone running now, and the schedule's longest wait when it is on the client. (the calm UI build 2026-10-27, 3-30)
      `ask`: an ask for more time on it, waiting — who asked and the day they ask to finish (a day number). */
  running?: { title: string; end: number; ask?: { by: string | null; to: number } | null } | null
  wait?: { title: string; days: number; note: string | null } | null
  /** When it was won (a direct project: added) and completed — epoch ms. */
  wonAt: number
  completedAt: number | null
  now: number
  /** (Vicky's pending calls 2026-11-25, R9-12) A completed project: when its client was last asked for a review (epoch ms), or null — the closing
      words say "Asked for a review · {day}" and the button stays, to ask again */
  reviewAskedAt?: number | null
}

/** (Vicky's pending calls 2026-11-25, R9-12 — as recommended) The day a review was asked, in the house day words on the studio's clock (A4-25: the
    studio's day, whatever zone the viewer is in), this year's year left out — "Wed 25 Nov". */
export const reviewAskedDay = (at: number, now: number): string => displayDayNear(new Date(at), now)   // (Vicky's fixes 2026-11-26 — one clock) the real moment: the helper reads Singapore's wall itself
/** "Asked for a review · Wed 25 Nov"; null when never asked. *(invented copy)* */
export const reviewAskedWords = (at: number | null | undefined, now: number): string | null =>
  at ? `Asked for a review · ${reviewAskedDay(at, now)}` : null

const lowerFirst = (s: string) => s.replace(/^./, (c) => c.toLowerCase())
const stop = (s: string) => s.replace(/[.!?]+$/, '')

/** Two different buttons: the first that applies, then the next one not already taken. */
function pair(...xs: (string | null | undefined)[]): [string, string] {
  const out = [...new Set(xs.filter((x): x is string => !!x))]
  return [out[0] ?? BRIEF_ACTIONS.task, out[1] ?? (out[0] === BRIEF_ACTIONS.task ? BRIEF_ACTIONS.update : BRIEF_ACTIONS.task)]
}

/** (simplify S-01) "This week": the week's movement, then the next decision in bold — every word from the schedule's records. */
function weekBrief(f: ProjectBriefFacts, today: number): Brief {
  const s = f.schedule
  const next = s?.next && s.next.status === 'not_started' ? s.next : null
  const wait = f.wait ?? null
  /* (the calm UI build 2026-10-27, 3-30 · W-037) a running milestone past its end says it is overdue — and, when one waits, who asks for how long —
     never "runs to" a day already gone; and the brief never names the same milestone twice */
  const late = f.running && f.running.end < today ? today - f.running.end : 0
  const lateLine = f.running && late > 0
    ? `${f.running.title} is ${dayWords(late)} overdue${f.running.ask ? ` — ${f.running.ask.by ?? 'the team'} asks to finish ${displayDateNear(dateOfDay(f.running.ask.to), f.now)}` : ''}` : null
  const moving = f.running && !lateLine ? `${f.running.title} runs to ${displayDateNear(dateOfDay(f.running.end), f.now)}. ` : ''
  const waits = wait ? ` — it waits on ${f.client}${wait.note ? ` for ${lowerFirst(stop(wait.note))}` : ''}${wait.days ? `, ${dayWords(wait.days)} so far` : ''}` : ''
  const decision = !s || !s.total ? 'Set up the schedule' + ` — ${f.client} sees the milestones and their dates on their page`
    : wait && next && wait.title === next.title ? `${next.title} starts ${displayDateNear(dateOfDay(next.start), f.now)}${waits}`
    : wait ? `${wait.title}${waits}`
    : next ? `${next.title} starts ${displayDateNear(dateOfDay(next.start), f.now)}`
    : s.done === s.total ? 'Every milestone is done — the handover is next'
    : lateLine ?? (f.running ? 'It is the last milestone running' : `${s.done} of ${s.total} milestones are done`)
  /* a late milestone is the week's news; the next decision follows it when there is another one */
  const text = lateLine && decision !== lateLine ? [{ t: `${lateLine}. ` }, { t: `${decision}.`, bold: true }] : [...(moving ? [{ t: moving }] : []), { t: `${decision}.`, bold: true }]
  return {
    tag: 'This week',   // (the restore 2026-10-31, R-117) the tag is back (W-629 had left it empty)
    text,
    /* (the restore 2026-10-31, R-116) the first button is the top Needs row's step at every width again — the header's step, said in the brief too */
    actions: pair(f.top, BRIEF_ACTIONS.update, BRIEF_ACTIONS.task),
  }
}

/** The project's brief — `AiBrief`'s `briefs`: one card (simplify S-01 — Show more only when another brief would add something not on the page,
    and none does today). */
export function projectBriefs(f: ProjectBriefFacts): Brief[] {
  const today = studioDayNumber(f.now)

  if (f.stage === 'completed') {
    const c = f.closing
    const took = f.completedAt !== null ? Math.max(0, dayOf(new Date(f.completedAt)) - dayOf(new Date(f.wonAt))) : null   // (the restore 2026-10-31, R-119) Won to handover
    const money = c?.money
    const moneyLine = money
      ? money.outstandingMinor > 0 ? `${moneyCard(money.outstandingMinor)} of ${moneyCard(money.contractMinor)} is still to collect.`
        : money.refundMinor > 0 ? `${moneyCard(money.refundMinor)} was collected beyond the contract — it is owed back to ${f.client}.`
        : money.contractMinor > 0 ? `All of the ${moneyCard(money.contractMinor)} contract is collected.` : null
      : null
    const late = c && c.milestones.total ? `${c.milestones.late} of ${c.milestones.done} ${c.milestones.done === 1 ? 'milestone' : 'milestones'} finished late` : null
    const days = c?.days.actual != null && c.days.planned != null ? (c.days.actual === c.days.planned ? 'as planned' : c.days.actual > c.days.planned ? `${dayWords(c.days.actual - c.days.planned)} more than planned` : `${dayWords(c.days.planned - c.days.actual)} fewer than planned`) : null
    return [{
      /* (the restore 2026-10-31, R-119) how long it took from Won to the handover, as before the calm build (3-16 had put the days on site) */
      tag: took !== null ? `Completed · took ${dayWords(took)}` : 'Completed',
      text: [
        { t: `Handed over${f.completedAt !== null ? ` on ${displayDateNear(new Date(f.completedAt), f.now)}` : ''}${days ? `, ${days}` : ''}. ` },
        ...(moneyLine ? [{ t: moneyLine, bold: true }] : late ? [{ t: `${late[0]!.toUpperCase()}${late.slice(1)}.`, bold: true }] : [{ t: 'The closing summary has the figures.', bold: true }]),
        ...(moneyLine && late ? [{ t: ` ${late[0]!.toUpperCase()}${late.slice(1)}.` }] : []),
        /* (Vicky's pending calls 2026-11-25, R9-12) the review ask on record — its button below stays, to ask again */
        ...(reviewAskedWords(f.reviewAskedAt, f.now) ? [{ t: ` ${reviewAskedWords(f.reviewAskedAt, f.now)}` }] : []),
      ],
      /* (P1 §6.3) Summarise the project + one that applies — never compliance on a finished job · (pending modules S14) the review ask when
         nothing waits on the viewer (a top row, money to collect, still comes first) */
      actions: pair(BRIEF_ACTIONS.summary, f.top, BRIEF_ACTIONS.review),   // (the restore 2026-10-31, R-116)
    }]
  }

  if (f.hold && f.holdSaid) {
    return [{
      tag: 'On hold',
      text: [
        { t: 'The works are paused. ' },   // (invented copy, Round 19 PRJ-14)
        { t: `Line up what starts first when ${possessive(f.client)} project resumes`, bold: true },
        { t: '.' },
      ],
      actions: pair(f.top, BRIEF_ACTIONS.task),
    }]
  }
  if (f.hold) {
    const h = f.hold
    return [{
      tag: 'On hold',
      text: [
        /* (the restore 2026-10-31, R-118) the hold's day and reason in the brief again, as on its Needs row and in Progress */
        { t: `${holdSince(h, f.now)}${h.reason ? ` — “${stop(h.reason)}”` : ''}. ` },
        { t: `${resumeLine(h, f.now)}.`, bold: true },
        /* (UAT round 2026-11-02 — row 436, checked against a project with blank fields) the client reads a reason only when one was given */
        ...(h.reason.trim() ? [{ t: ` ${f.client} reads the reason on their schedule.` }] : []),
      ],
      actions: pair(f.top, BRIEF_ACTIONS.task),   // (the restore 2026-10-31, R-116)
    }]
  }

  if (f.stage === 'setting_up') {
    const days = Math.max(0, daysSince(f.wonAt, f.now))   // (Vicky's pending calls 2026-11-25, R10-7)
    return [{
      tag: 'Setting up',
      text: [
        { t: `${possessive(f.client)} project has been setting up for ${dayWords(days)}. ` },
        { t: 'Start it when work begins on site', bold: true },
        { t: ' — its schedule, updates and invoices run from that day.' },
      ],
      actions: pair(f.top, BRIEF_ACTIONS.task),   // (the restore 2026-10-31, R-116)
    }]
  }

  /* In progress: this week */
  return [weekBrief(f, today)]
}

/* ── (the project page 2026-11-24, P11 · P15 — Vicky's "go with your recommendations and build it") Maison AI's one line ─────────────── */

/** A button on Maison AI's one line: what it says, and the suggestion it presses (`does` — a `BRIEF_ACTIONS` label, resolved by the page's
    Maison AI exactly as the brief's buttons were). */
export type LineAction = { label: string; does: string }
/** Maison AI's one line on a project's Schedule: its sentence, its one text action, and what waits in its ⋮. */
export type ProjectLine = { text: { t: string; bold?: boolean }[]; action: LineAction; more: LineAction[] }

/**
 * (the project page 2026-11-24, P11 · P15) **Maison AI, one line** — the Overview's brief on the Schedule, made an offer: it shows only when Maison
 * AI can do something the page doesn't already offer, and says it as the offer, never as a fact a row below already states ("Maison AI can draft
 * this week’s update for Benjamin." · *Draft the update*). `offered(label)` says whether the page already offers a suggestion's step — a Needs
 * your attention row anywhere on the project, or the header's filled button (`offeredByNeeds` over the rows' header words). Pure.
 *   In progress → this week's update (unless a row already offers the weekly update), else a to-do for the next step.
 *   Completed   → the closing words (the days against the plan, the money as it ended, the milestones that finished late) with *Ask for a
 *                 review*, *Summarise the project* in its ⋮ (every figure of the closing summary, the deferred items included).
 *   Setting up · On hold → nothing: Before work starts and the hold's own summary say what the page needs, and the header's button acts on it.
 * INVENTED COPY: the two offers' sentences and *Draft the update* · *Suggest {a to-do}*.
 */
export function projectLine(f: ProjectBriefFacts, offered: (label: string) => boolean, o: {
  /** (the consistency round 2026-11-25, A3-12 · A1-09 · A2-06) whether the viewer opens a project view (`opensProjectView`): the line never offers a
      step on a view the studio's menu closes to them (Urban Home's Designer has no Client tab — no "Draft the update") */
  opens?: (slug: string) => boolean
  /** an update already waits for review — no new draft is offered over it */
  updateWaits?: boolean } = {}): ProjectLine | null {
  if (f.stage === 'completed') {
    const c = f.closing
    const diff = c && c.days.actual !== null && c.days.planned !== null ? c.days.actual - c.days.planned : null
    const days = diff === null ? null : diff === 0 ? 'as planned' : diff > 0 ? `${dayWords(diff)} later than planned` : `${dayWords(-diff)} earlier than planned`
    const m = c?.money ?? null
    const money = !m || !m.contractMinor ? null
      : m.outstandingMinor > 0 ? `${moneyCard(m.outstandingMinor)} of the ${moneyCard(m.contractMinor)} is still to collect`
      : m.refundMinor > 0 ? `${moneyCard(m.refundMinor)} was collected beyond the contract — it is owed back to ${f.client}`
      : `all of the ${moneyCard(m.contractMinor)} is collected`
    const handed = `Handed over${days ? ` ${days}` : ''}`
    const late = c && c.milestones.late ? ` ${c.milestones.late} of ${c.milestones.done} ${c.milestones.done === 1 ? 'milestone' : 'milestones'} finished late.` : ''
    const asked = reviewAskedWords(f.reviewAskedAt, f.now)   // (Vicky's pending calls 2026-11-25, R9-12) the ask on record; Ask for a review stays, to ask again
    const text = [{ t: `${handed}${money ? `, and ${money}` : ''}.${late}${asked ? ` ${asked}` : ''}` }]
    const action = offered(BRIEF_ACTIONS.review) ? null : { label: BRIEF_ACTIONS.review, does: BRIEF_ACTIONS.review }
    const summary = { label: BRIEF_ACTIONS.summary, does: BRIEF_ACTIONS.summary }
    return action ? { text, action, more: [summary] } : { text, action: summary, more: [] }
  }
  if (f.stage !== 'in_progress' || f.hold) return null
  const opens = o.opens ?? (() => true)
  if (!offered(BRIEF_ACTIONS.update) && !o.updateWaits && opens('updates')) {
    return { text: [{ t: `Maison AI can draft this week’s update for ${f.client}.` }], action: { label: 'Draft the update', does: BRIEF_ACTIONS.update }, more: [] }
  }
  if (!opens('tasks')) return null
  const T = wordsFor('todo')
  return { text: [{ t: `Maison AI can suggest ${T.a} for the next step.` }], action: { label: `Suggest ${T.a}`, does: BRIEF_ACTIONS.task }, more: [] }
}
