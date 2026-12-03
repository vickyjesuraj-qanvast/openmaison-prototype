/**
 * Maison AI briefs — the scripted list behind the Lead Overview's Maison AI card (858:24867).
 * The first brief is the stage's primary nudge (the card shown at rest); the rest stack below it behind
 * Show more (REG-237).
 *
 * The first brief for New is the mock's copy verbatim (Olivia Martinez frame, 858:24770). Every other brief —
 * the extra New briefs and all briefs for Contacted / Met / Quote Sent / Won / On Hold / Lost — is INVENTED COPY
 * pending designer sign-off (REG-1xx: AI briefs scripted per stage; New = mock, the rest invented in the same
 * voice: one situational sentence, one bold nudge with a figure, one consequence; two 36px outlined actions).
 * (the restore 2026-10-31 — R-49…R-53) the stack, the tags, the figures and the restated facts are back as they were; the calm build's action
 * names and its Lost brief for a reason already on record stay.
 *
 * (the pending pass 2026-11-03, PL item 1 — B-L1) The New briefs' figures ("3.1×", "sits in your studio’s sweet spot", "2.2×") are the
 * studio's own record now (`figures`, lib/leads/brief-figures.ts), each left out when its decided leads are too few to say it — and (extended to
 * every stage) so are Contacted's, Met's, Quote Sent's and On Hold's ("2.4×", "1.8×", "within 10 days", "3×"); every other figure, star and
 * share named what no record holds and is gone, the advice kept (a window that is advice — "within 24h", "within 5 days", "within 10%", "every
 * 2 weeks", "within 48h" — stays).
 * Pure data: no clock, no randomness — the list order is stable across renders and reloads.
 */
import { daysSince, dayWords, displayDate, displayDateNear, moneyCompact } from '@/lib/format'
import { milestoneOf } from './journey'   // (lead stages 2026-11-04)
import { NO_FIGURES, type BriefFigures } from './brief-figures'   // (the pending pass 2026-11-03, PL item 1)
import { wordsFor } from '@/lib/menu/model'
import { partnerText } from '@/lib/studios/partner-words'

export type Brief = {
  /** The filled yellow tag in the card head ("Fresh lead · respond fast"). */
  tag: string
  /** The brief, as runs; `bold` runs render Bold (the mock mixes Regular and Bold in one paragraph). */
  text: { t: string; bold?: boolean }[]
  /** The two outlined-primary buttons under the text — (the consistency round 2026-11-25 — A1-31) or one, when the page's header is the other's
      door (a won lead's "Open project") */
  actions: [string, string] | [string]
}

export type BriefLead = {
  source: string
  propertyType: string
  budgetMinor: number
  keyCollection: string | null
  /** The QUESTIONNAIRE card's own summary (858:25077, `summarise` in question-model) — null / absent when the lead has no questions. */
  questionnaire?: { answered: number; total: number } | null
  /** (UX audit 2026-09-30, L2) A contact is already logged (the Notes tab's or the stage's) — the New brief stops claiming "No contact yet". */
  contacted?: boolean
  /** (fix-A, A-26) A Won lead's project, once it exists — the Won brief points at it instead of the handover. */
  project?: { number: string; stage?: string } | null
  /** (S42E, E-11) A meeting held with a lead still in New (a Hangout chat, S23's write-up) — its last contact — and the stage the studio's rule
      takes it to next (`heldMeetingStep`): the New brief stops urging a first call. */
  met?: { at: Date; where: string | null; step: 'Contacted' | 'Met' | null } | null
  /** (the calm UI build 2026-10-27 — 2-01) the client's first name, the calendar days in the current stage (the stages card's own count), whether
      a member is on the lead, and a Lost lead's recorded reason — what the brief says, from the record */
  name?: string
  daysInStage?: number | null
  owned?: boolean
  lostReason?: string | null
  /** (UAT round 2026-11-02 — row 436, Urban Home: "the AI brief said 'keys not collected yet' when Key collection was left blank. After I moved to
      Won with nothing signed, it said 'Signed and won'") What the briefs may claim, from the record — never assumed: a signed quote or contract on
      the lead (the Won step's own, or a quote signed or confirmed by the client); a quote on the lead at all; a meeting logged on the Met step. */
  signed?: boolean
  quoteStarted?: boolean
  meetingLogged?: boolean
  /** (the sales demo 2026-11-30 — A1-4) When the lead's quote went to the client — the day Quote Sent's "Follow up · day n" counts from. `null` =
      a quote the client hasn't been sent yet (the brief says "Send it"); absent = unknown (the Dashboard, the ghost seed): the old words. */
  quoteSentAt?: Date | null
  /** (the pending pass 2026-11-03, PL item 1 — B-L1) What the briefs may say about the studio's own record — New's "3.1× more often", "sits in
      your studio's sweet spot", "2.2× more often"; (every stage) Contacted's, Met's, Quote Sent's and On Hold's — each worked out from its
      decided leads (lib/leads/brief-figures.ts), or left out when they are too few to say it. Absent = nothing on record: no figure is quoted. */
  figures?: BriefFigures | null
  /** (the calm lead Overview 2026-11-21) the page's clock — a day the brief names says this year's without its year ("Met in person on 16 Nov");
      absent (the Dashboard, the ghost seed), the house date as before */
  now?: number
}

/** (fix-A, A-26) The Won brief once the project exists: where the work is now, and the way there. Invented copy, in the briefs' voice. */
export const OPEN_PROJECT = 'Open project'
/** (S42E, E-11) The met-already brief's press: the lead's next stage, the meeting as its log (`?move=…&meeting=`). Invented copy. */
export const LOG_MEETING = 'Log the meeting'
const PROJECT_STAGE_WORDS: Record<string, string> = { setting_up: 'is being set up', in_progress: 'is in progress', completed: 'is completed' }

/** "S$70.5K" — `moneyCompact` says "S$ 70.5K"; the brief writes it without the inner space (mock). */
export const briefBudget = (minor: number) => moneyCompact(minor).replace(/\s+/g, '')

/* (UAT round 2026-11-02 — row 436) The keys as the record has them, or nothing at all: a blank Key collection says nothing about keys (it said "keys
   not collected yet"); "in 3 months" reads "keys in 3 months"; Later "keys due later"; a value from an import or 1.0 as it was written. */
export const keysPhrase = (k: string | null | undefined): string | null => {
  const v = (k ?? '').trim()
  if (!v) return null
  if (v === 'Collected') return 'keys collected'
  if (/^in \d+ months?$/i.test(v)) return `keys ${v.toLowerCase()}`
  if (v === 'Later') return 'keys due later'
  return `key collection ${v}`
}
/* (the pending pass 2026-11-03 — PL item 1, every stage) A bold nudge and what follows it: the record's figure, or the nudge's own advice — with
   nothing on record to add, the nudge stands alone and ends in a full stop (REG-4642's rule). The nudge's words never change. */
const nudge = (text: string, clause: string | null | false): Brief['text'] => (clause ? [{ t: `${text}:`, bold: true }, { t: clause }] : [{ t: `${text}.`, bold: true }])
/** The record's facts, joined — only the ones it has ("HDB 4-Room, S$70.5K budget"), so a blank field never leaves ", ," or a false claim. */
const facts = (...xs: (string | null | undefined)[]): string => xs.map((x) => (x ?? '').trim()).filter(Boolean).join(', ')

export function briefsFor(stage: string, lead: BriefLead): Brief[] {
  /* (UX audit 2026-09-30, L8) An unknown budget is stored as 0: the briefs never quote it as "S$0" — a brief built on the figure
     drops out, and the sentences that mention it in passing say it isn't stated. */
  const known = lead.budgetMinor > 0
  const budget = briefBudget(lead.budgetMinor)
  const keys = keysPhrase(lead.keyCollection)
  const source = (lead.source ?? '').trim(), propertyType = (lead.propertyType ?? '').trim()
  const budgetFact = known ? `${budget} budget` : 'budget not stated'
  const keep = (...bs: (Brief | null)[]): Brief[] => bs.filter((b): b is Brief => b !== null)
  const fig = lead.figures ?? NO_FIGURES   // (the pending pass 2026-11-03, PL item 1) the record's figures, or none

  /* (S42E, E-11) A lead the studio has already met (a Hangout chat held, a meeting written up) is no fresh lead to call within 24h — its first
     brief says it was met and offers to log the meeting as its next stage, by the studio's rule. Invented copy, the briefs' voice. (S42G) The
     same brief for a lead in Contacted whose meeting no Met log holds yet — not "book the meet" for a meeting already held. */
  const metAlready = (met: NonNullable<BriefLead['met']>): Brief => ({
    tag: 'Met already · log the meeting',
    text: [
      { t: `Met ${met.where === 'Video call' ? 'on a video call ' : met.where ? 'in person ' : ''}on ${lead.now !== undefined ? displayDateNear(met.at, lead.now) : displayDate(met.at)} — ${facts(propertyType, budgetFact, keys)}. ` },   // (the restore 2026-10-31 — R-53) the facts again · (row 436) only those on record
      { t: met.step ? `Move the lead to ${met.step}:` : 'Log what was said:', bold: true },
      { t: met.step === 'Contacted' ? ' the meeting becomes its first contact, and Met follows.' : ' the meeting becomes its Met log, and the stage card catches up.' },
    ],
    actions: met.step ? [LOG_MEETING, 'Draft meeting recap'] : ['Draft meeting recap', 'Set a follow-up reminder'],
  })

  /* (the calm UI build 2026-10-27 — 2-38) a Lost lead's recorded reason, and how long ago it was lost (the stages card's own count) */
  const days = lead.daysInStage ?? null
  /* (the sales demo 2026-11-30 — A1-3) "fresh" = added in the last 2 days; the stage's own count is the lead's age while it is in New */
  const stale = days !== null && days > 2
  const sentDays = lead.quoteSentAt && lead.now !== undefined ? daysSince(lead.quoteSentAt, lead.now) : null
  const ago = days === null ? 'recently' : days === 0 ? 'today' : `${dayWords(days)} ago`
  const lostWhy = partnerText((lead.lostReason ?? '').replace(/^Others:\s*/, ''))   // (round 18 lane F, REG-7980) a non-partner's words
  /* (lead stages 2026-11-04 — REG-5024) a studio's own stage reads the brief of the built-in stage before it (its milestone): a lead in "Site
     measured" after Contacted is still booking its meet */
  switch (milestoneOf(stage) ?? stage) {
    case 'New':
      if (lead.met) return keep(metAlready(lead.met))
      return keep(
        {
          // Mock verbatim (858:24867) — for a lead added in the last 2 days. (the sales demo 2026-11-30 — A1-3) an older one says how long it has
          // waited, never "fresh · within 24h" on day 50 (invented copy: "Waiting · n days" · "Call or WhatsApp today").
          tag: stale ? `Waiting · ${dayWords(days!)}` : 'Fresh lead · respond fast',
          text: [
            { t: `New inquiry${source ? ` from ${source}` : ''} — ${facts(propertyType, budgetFact, keys)}.${lead.contacted ? '' : ' No contact yet.'} ` },   // (row 436) the facts on record only
            /* (the pending pass 2026-11-03, PL item 1) the mock's "3.1×" is the studio's own: its decided leads contacted on the day they came in
               against the rest, reaching Met — said only when enough of them say it; else the nudge stands alone */
            ...(stale
              ? [{ t: `${lead.owned ? 'In New' : 'Not assigned'} for ${dayWords(days!)}. `, }, ...nudge('Call or WhatsApp today', null)]
              : nudge('Call or WhatsApp within 24h', fig.sameDayMet && ` leads contacted same-day reach Met ${fig.sameDayMet}× more often.`)),
          ],
          actions: ['Draft intro WhatsApp', 'Book the first meeting'],   // (the calm UI build) the action's name
        },
        /* (the pending pass 2026-11-03, PL item 1) a sweet spot only where the record has one: leads of this property type in this budget band won
           more often than the studio's others — else the whole brief (its tag "strong match" too) is left out. Its figure is the same leads
           reaching Met against the rest; no record holds what a client was shown, so the mock's "leads shown a like-for-like project on the
           first call" says what the record holds (invented copy: " leads like this one book a meet {n}× more often.") */
        known && propertyType && fig.sweetSpot ? {   // (row 436) never "S$70K on a  sits…"
          tag: 'Budget fit · strong match',
          text: [
            { t: `${budget} on a ${propertyType} sits in your studio's sweet spot. ` },
            ...nudge('Open with a matching portfolio piece', fig.likeMet && ` leads like this one book a meet ${fig.likeMet}× more often.`),
          ],
          actions: ['Pick a portfolio match', 'Suggest a package'],
        } : null,
        {
          tag: 'Prepare the first call',
          text: [
            ...(source || keys ? [{ t: `${source ? `${source} lead` : 'Lead'}${keys ? `, ${keys}` : ''}. ` }] : []),   // (row 436)
            /* (the pending pass 2026-11-03, every stage) "timeline-driven clients decide on a designer within a week of first contact" — no record
               says which clients are timeline-driven: the advice stands alone */
            ...nudge('Ask about the move-in date early', null),
          ],
          actions: ['Build a call script', 'Set a follow-up reminder'],
        },
      )
    case 'Contacted': {
      if (lead.met) return keep(metAlready(lead.met))   // (S42G)
      const briefs: Brief[] = [
        {
          tag: 'Keep momentum · book the meet',
          text: [
            ...(lead.contacted ? [{ t: 'First contact logged. ' }] : []),   // (row 436) a flexible move logs no contact — said only when one is
            /* (the pending pass 2026-11-03, every stage) the mock's "leads met within 7 days of contact convert to Met 2.4× more often" said Met of
               leads already met; the record's figure: decided leads met within a week of first contact, won against the rest (invented copy:
               " leads met within 7 days of first contact are won {n}× more often.") */
            ...nudge('Propose two slots and lock one in today', fig.metSoonWon && ` leads met within 7 days of first contact are won ${fig.metSoonWon}× more often.`),
          ],
          actions: ['Propose meeting slots', 'Draft follow-up WhatsApp'],
        },
        {
          tag: 'Site visit prep',
          text: [
            ...(facts(propertyType, keys) ? [{ t: `${facts(propertyType, keys)}. ` }] : []),   // (row 436)
            ...nudge('Offer the first meet on site', null),   // (the pending pass 2026-11-03, every stage) a meeting's record says in person or not, never site or showroom — "1.6× faster" dropped
          ],
          actions: ['Plan site visit', 'Send prep checklist'],
        },
      ]
      // "no questionnaire yet" is a claim about the record, not a nudge — with questions on the lead it contradicts the
      // QUESTIONNAIRE card beside it ("7 / 11 answered"), so the brief drops out rather than assert a state it can't see.
      if (!lead.questionnaire?.total) {
        briefs.push({
          tag: 'Qualify the brief',
          text: [
            { t: known ? `Budget ${budget}, no questionnaire yet. ` : 'No budget or questionnaire yet. ' },
            ...nudge('Send the questionnaire before the meet', null),   // (the pending pass 2026-11-03, every stage) no record keeps a meeting's length — "25 minutes" dropped
          ],
          actions: ['Send questionnaire', 'Summarise call remarks'],   // "notes" → "remarks" outside the Notes tab (REG-267)
        })
      }
      return briefs
    }
    case 'Met':
      return keep(
        {
          tag: 'Quote window · 5 days',
          text: [
            ...(lead.meetingLogged ? [{ t: 'Meeting logged. ' }] : []),   // (row 436) only when the Met step holds one
            /* (the pending pass 2026-11-03, every stage) "1.8×" is the studio's own — decided leads quoted within 5 days of the meeting, won against
               the rest — else the sentence keeps its advice */
            ...nudge('Send the quote within 5 days', `${fig.quickQuoteWon ? ` quotes sent inside the window win ${fig.quickQuoteWon}× more often —` : ''} start from ${propertyType ? `the ${propertyType}` : 'a'} package and ${known ? `fit it to ${budget}` : 'confirm the budget first'}.`),
          ],
          actions: ['Start quote from package', 'Draft meeting recap'],
        },
        known ? {
          tag: 'Budget check',
          text: [
            { t: `Stated budget ${budget}. ` },
            ...nudge('Quote within 10% of the stated figure', null),   // (the pending pass 2026-11-03, every stage) the 10% is advice; "renegotiated twice as often" no record holds
          ],
          actions: ['Compare to past quotes', 'Flag scope risks'],
        } : null,
        {
          tag: 'Keep the client warm',
          text: [
            ...(lead.quoteStarted ? [{ t: 'The quote is in progress. ' }] : []),   // (row 436) only with a quote on the lead
            ...nudge('Share a moodboard while they wait', null),   // (the pending pass 2026-11-03, every stage) no record says what a client saw before the quote — "1.4×" dropped
          ],
          actions: ['Share moodboard', 'Schedule check-in'],
        },
      )
    case 'Quote Sent':
      return keep(
        /* (the sales demo 2026-11-30 — A1-4) the follow-up counts from the day the quote was SENT — never "day 3" on day 55 — and a quote not sent
           to the client yet says "Send it" (invented copy: "Send the quote" · "Follow up · day n" · "Follow up · sent today") */
        lead.quoteSentAt === null ? {
          tag: 'Send the quote',
          text: [
            { t: `The quote is ready but ${lead.name ? `${lead.name} hasn’t` : 'the client hasn’t'} been sent it. ` },
            ...nudge('Send it', null),
          ],
          actions: ['Draft check-in message', 'Schedule a call'],
        } : {
          tag: sentDays === null ? 'Follow up · day 3' : sentDays === 0 ? 'Follow up · sent today' : `Follow up · day ${sentDays}`,
          text: [
            { t: 'Quote sent. ' },
            /* (the pending pass 2026-11-03, every stage) "most quotes are decided within 10 days of sending" is the studio's own now: the median
               days from a quote sent to Won or Lost (invented copy: " half of your won or lost quotes had their answer within {n} days of sending.") */
            ...nudge(sentDays !== null && sentDays >= 3 ? 'Check in today and ask what would make it a yes' : 'Check in on day 3 and ask what would make it a yes', fig.decideDays !== null && ` half of your won or lost quotes had their answer within ${dayWords(fig.decideDays)} of sending.`),
          ],
          actions: ['Draft check-in message', 'Schedule a call'],
        },
        known ? {
          tag: 'Negotiation ready',
          text: [
            { t: `Quote against a ${budget} budget. ` },
            ...nudge('Prepare optional trims before they ask', null),   // (the pending pass 2026-11-03, every stage) "1.5×" dropped — no record tells a ready alternative from a reworked quote
          ],
          actions: ['Prepare a revised quote', 'List optional trims'],
        } : null,
        {
          tag: 'Close with confidence',
          text: [
            /* (the pending pass 2026-11-03, every stage) "compare two to three studios" and "social proof lifts sign rate by 20%" — numbers no record
               holds (invented copy: "{source} clients may be comparing studios at this stage.") */
            { t: `${source ? `${source} clients` : 'Clients'} may be comparing studios at this stage. ` },
            ...nudge('Send a recent client review with the follow-up', null),
          ],
          actions: ['Attach a client review', 'Offer a site walk-through'],
        },
      )
    case 'Won':
      return [
        lead.project ? {
          tag: 'The project',
          text: [
            { t: `Project ${lead.project.number} ${PROJECT_STAGE_WORDS[lead.project.stage ?? ''] ?? 'carries the work on'}. ` },
            { t: `Its schedule, money, ${wordsFor('todo').many}, files and notes live on the project:`, bold: true },   // (one-home N-10) the lead's carried tabs are the project's now
            { t: ' this lead keeps its quotes and contracts.' },
          ],
          /* (the consistency round 2026-11-25 — A1-31, R11 said once) the header's filled "Open project" is the door; the brief keeps its own ask */
          actions: ['Summarise the project'],
        } : {
          tag: 'Project kickoff',
          text: [
            { t: lead.signed ? 'Signed and won. ' : 'Won. ' },   // (row 436) "signed" only with a signed quote or contract on record
            { t: 'Hand over to the project team within 48h:', bold: true },
            { t: ' confirm the milestone schedule and site start date.' },   // (the pending pass 2026-11-03, every stage) "fast handovers keep clients at 4.8★" dropped — no rating is on record
          ],
          actions: ['Draft kickoff message', 'Create project checklist'],
        },
        {
          tag: 'Referral moment',
          text: [
            { t: days !== null && days > 7 ? `Won ${dayWords(days)} ago. ` : 'The client just said yes. ' },   // (row 436) not "just" a month later
            ...nudge('Ask for a review and a referral now', null),   // (the pending pass 2026-11-03, every stage) "3× more often" dropped — no record keeps when a review was asked
          ],
          actions: ['Ask for a review', 'Send referral offer'],
        },
      ]
    case 'On Hold':
      return [
        {
          tag: 'Parked · set a nudge',
          text: [
            { t: 'Lead is on hold. ' },
            /* (the pending pass 2026-11-03, every stage) "3×" is the studio's own: decided leads that were parked, heard from while on hold or not,
               coming back to the pipeline */
            ...nudge('Schedule a light check-in every 2 weeks', fig.heardResume && ` parked leads that hear from you resume ${fig.heardResume}× more often than ones left alone.`),
          ],
          actions: ['Draft check-in message', 'Set follow-up reminder'],
        },
        {
          tag: 'Re-engage with news',
          text: [
            ...(propertyType || keys ? [{ t: `${propertyType ? `${propertyType} client` : 'Client'}${keys ? `, ${keys}` : ''}. ` }] : []),   // (row 436)
            ...nudge('Share a just-completed project of the same type', null),   // (the pending pass 2026-11-03, every stage) "the most common reason a parked lead comes back" — no record keeps why
          ],
          actions: ['Share a recent project', 'Offer a revised package'],
        },
      ]
    case 'Lost':
      return [
        /* (the calm UI build 2026-10-27 — 2-38) a lost lead whose reason is on record is not asked for it again: its first brief says the reason (kept
           by the restore — a state the old copy didn't tell apart) */
        lead.lostReason ? {
          tag: 'Learn from the loss',
          text: [{ t: `Marked lost ${ago} — ${lostWhy.charAt(0).toLowerCase()}${lostWhy.slice(1)}. ` }, { t: 'Keep the door open.', bold: true }],
          actions: ['Send a thank-you note', 'Remind me in 6 months'],
        } : {
          tag: 'Learn from the loss',
          text: [
            { t: 'Lead marked lost. ' },
            { t: 'Log the reason while it is fresh:', bold: true },
            { t: ' studios that record why sharpen their next quotes — and know when a revisit makes sense.' },
          ],
          actions: ['Log loss reason', 'Remind me in 6 months'],   // (the calm UI build) the action's name
        },
        {
          tag: 'Keep the door open',
          text: [
            /* (the pending pass 2026-11-03, every stage) "within 5 years" and "1 time in 6" — numbers no record holds (invented copy: "{source} clients
               may renovate again one day.") */
            { t: `${source ? `${source} clients` : 'Clients'} may renovate again one day. ` },
            ...nudge('Send a short thank-you note', null),
          ],
          actions: lead.lostReason ? ['Log loss reason', 'Remind me in a year'] : ['Send a thank-you note', 'Remind me in a year'],   // (pending modules S10 — card held:maison-ai: 2.0 keeps no newsletter list, so the button that answered Coming soon became the reminder the card's line asks for) *(invented copy)* · (the calm UI build — 2-38) the first card's thank-you not twice
        },
      ]
    default:
      // Unknown stage (defensive): the mock's brief still reads correctly for any lead.
      return briefsFor('New', lead).slice(0, 1)
  }
}
