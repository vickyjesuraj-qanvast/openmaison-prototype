/**
 * Canonical vocabulary — extracted VERBATIM from the Figma mocks.
 * Sources:   "Filter - all sources"        (781:54190)
 * Property:  "Filter - all property types" (781:53980)
 * Stages:    stage dropdown (780:86452) + Move Stage wizard rail
 * Team:      "Filter - all assignees"      (781:54363)
 * Do NOT add values here that do not exist in the mocks (data rule, build plan §0P).
 */

import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { calendarDaysBetween, displayDueNear, parseInputDateTime, studioLocale } from '@/lib/format'

export const STAGES = ['New', 'Contacted', 'Met', 'Quote Sent', 'Won'] as const
export const INACTIVE_STAGES = ['On Hold', 'Lost'] as const
export const ALL_STAGES = [...STAGES, ...INACTIVE_STAGES] as const
/** One of the seven built-in stages. */
export type BuiltinStage = (typeof ALL_STAGES)[number]
/** (lead stages 2026-11-04 — REG-4990) A lead's stage: one of the seven, or a studio's own stage between them (lib/leads/journey.ts) — stored
    by name as the seven are. The literal names still complete; anything that orders stages reads the studio's journey, never `STAGES`. */
export type Stage = BuiltinStage | (string & {})
/** (Vicky's pending calls 2026-11-25, R10-6 — "as recommended") A stage as a studio READS it: sentence case, as every other label — the stored
    "On Hold" shows "On hold". DISPLAY ONLY: the stored name (`ALL_STAGES`, `leads.stage`, `stage_logs`, every filter, query value, address and
    rule) stays "On Hold"; a studio's own stage reads as the studio named it. ⌘K and Maison AI still find "On Hold". */
export const STAGE_DISPLAY: Readonly<Record<string, string>> = { 'On Hold': 'On hold' }
export const stageLabel = (stage: string | null | undefined): string => (stage ? STAGE_DISPLAY[stage] ?? stage : '')
/** (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list") A stage's colour as the outlined DS Tag every list draws a state with — the
    house's meanings, the same on every list (Projects' STAGE_TONE, Issues, Payments, the quotes' and contracts' maps): blue = arrived or out with
    the client (New, as REG-1060's blue "New"; Quote Sent, as a quote's With client), green = done well (Won, as Signed · Paid · Resolved),
    yellow = waiting (On Hold, as To confirm · In review · the Kanban's Inactive band); the working stages, Lost (an end with nothing to do, as
    Completed · Closed · Void) and a studio's own stages plain. */
export type StageTone = 'default' | 'green' | 'yellow' | 'blue'
const STAGE_TONES: Readonly<Record<string, StageTone>> = { New: 'blue', 'Quote Sent': 'blue', Won: 'green', 'On Hold': 'yellow' }
export const stageTone = (stage: string | null | undefined): StageTone => (stage ? STAGE_TONES[stage] ?? 'default' : 'default')

export const SOURCES = [
  'Qanvast', 'Instagram', 'Referral', 'Walk-in', 'Facebook', 'Organic',
  'Hangout', 'Website', 'Email', 'Google Ads', 'Meta Ads', 'Others',
] as const

export const PROPERTY_TYPE_GROUPS: ReadonlyArray<readonly string[]> = [
  ['HDB 2-Room', 'HDB 3-Room', 'HDB 4-Room', 'HDB 5-Room', 'HDB Executive'],
  ['BTO 2-Room', 'BTO 3-Room', 'BTO 4-Room', 'BTO 5-Room'],
  ['Executive Condo', 'Condo Studio / 1-bedder', 'Condo 2-bedder', 'Condo 3-bedder',
   'Condo 4-bedder', 'Condo 5-bedder', 'Penthouse'],
  ['Landed — Terrace', 'Landed — Semi-D', 'Landed — Bungalow'],
  ['Commercial — Office', 'Commercial — Retail'],
  ['Others'],
]
/** The house list — the seed of every studio's own (Settings › Lead management › Property types, lib/leads/property-types.ts, row 655) and
    the list Qanvast's own pages and the trial keep. A studio's pickers read its list (`usePropertyTypes`), its server writes `fetchPropertyTypes`. */
export const PROPERTY_TYPES = PROPERTY_TYPE_GROUPS.flat()
/** (pending modules S05 — testers' L-3) A commercial client's property (an office, a shop): the lead form asks for the company and its UEN, not
    an NRIC — the lead's name is the contact person. The quote numbers' commercial sequence reads the same family (REG-586, `propertyFamily`). */
/* (UAT round 2026-11-02, row 655) …and since the studio keeps its own property types, each says whether it is commercial work: `types` = the
   studio's list (lib/leads/property-types.ts) — a type it names is read by its kind, any other by the house rule (the name's "Commercial"). */
export const isCommercialType = (propertyType: string | null | undefined, types?: readonly { name: string; kind: string }[] | null) => {
  const t = (propertyType ?? '').trim()
  const hit = types?.find((x) => x.name === t)
  return hit ? hit.kind === 'commercial' : t.toLowerCase().startsWith('commercial')
}
/** (S42 B-05) The company and UEN as a paper prints them: the record keeps them when the property type goes back to a home (nothing is lost),
    and they print — on quotes, contracts and the export — only while the lead is commercial, as the lead's own page shows them.
    (row 655) `commercial` — the studio's own word for the lead's type, set where the record is read (else the house rule). */
export const commercialOf = (l: { propertyType?: string | null; companyName?: string | null; companyUen?: string | null; commercial?: boolean }, types?: readonly { name: string; kind: string }[] | null): { company: string; uen: string } =>
  (l.commercial ?? isCommercialType(l.propertyType, types)) ? { company: l.companyName ?? '', uen: l.companyUen ?? '' } : { company: '', uen: '' }

/** Canonical team — "Filter - all assignees" after the designer's dedupe. */
export const TEAM = [
  { id: 'dane',     name: 'Dane',     role: 'Owner',    color: '#5B7FD7', isYou: true },
  { id: 'james',    name: 'James',    role: 'Manager',  color: 'photo' },   /* (REG-601) the demo's manager: Sarah and Michelle report to him (repair R39) */
  { id: 'sarah',    name: 'Sarah',    role: 'Designer', color: '#3E9B63' },
  { id: 'michelle', name: 'Michelle', role: 'Designer', color: '#E8A33D' },
  { id: 'germaine', name: 'Germaine', role: 'Designer', color: '#B07B2E' },
  { id: 'alex',     name: 'Alex',     role: 'Designer', color: '#2F3B8F' },
] as const

/** Contact channels — Move Stage "Contacted via" chips (781:58292). */
/** Task kinds (lib/db/schema.ts lead_tasks.kind, "General | Call (mock vocab)") — named here so a server
    action can validate against the vocabulary instead of trusting a client string (REG-285). */
export const TASK_KINDS = ['General', 'Call', 'Follow-up'] as const

/** (REG-607, parity Q-17) "In person" is a channel in its own right — 1.0 logs a face-to-face contact beside a call; it used to be a next-step mode only. */
export const CONTACT_CHANNELS = ['WhatsApp', 'Email', 'SMS', 'Call', 'In person', 'Others'] as const
/** Contact-log outcomes and the next step each one asks for (Move stage window 780:9xxxx · Notes 931:45231 "Connected → Schedule a meeting", 931:45383 "Callback requested").
    (REG-607, parity Q-17) "Not interested" is 1.0's outcome for a client who answered and declined — the Lost reason "Not a fit" reads it. */
export const OUTCOMES = ['Connected', 'Callback requested', 'Meeting scheduled', 'No response', 'Not interested'] as const
/** (REG-319, mock 781:58313) The optional schedule block under a contact log — one heading for every outcome, the helper
 *  saying what filling it does. Replaces the outcome-keyed "Next step: …" headings (NEXT_STEP_BY_OUTCOME). */
export const SCHEDULE = {
  /* (the calm UI build 2026-10-27 — 2-08 · 2-30, a deliberate change of REG-319's words) the phone's vocabulary at every width */
  heading: 'Call back (optional)',
  get helper() { return `We’ll add ${wordsFor('todo').a} to remind you.` },   // (Call it…, REG-5469) read when shown
} as const
/** The reminder task the helper promises, from the schedule's own fields (invented copy, REG-319). `when` is the field's own value (d/m/yyyy,
    h:mm AM); (round 18 lane F, REG-7982) the title says it in the house's words, on the studio's clock — "Meet the client on Sat 5 Dec · 3:00 PM",
    no this-year year (`displayDueNear`); a value the field never writes is kept as typed. Called at the press, so `now` is that moment. */
export const reminderTaskTitle = (when: string, mode: string, now: number = Date.now()): string => {
  const at = parseInputDateTime(when)
  const said = at ? displayDueNear(at, now) : when
  return mode === 'In person' ? `Meet the client on ${said}` : mode ? `Follow up with the client via ${mode} on ${said}` : `Follow up with the client on ${said}`
}
/** "Call back by" options (was "Preferred mode") — the channels (Notes 931:45231); "In person" is one of them since REG-607. */
export const CONTACT_MODES = CONTACT_CHANNELS

/** (the calm UI build 2026-10-27 — T-01 · 2-08) ONE contact-log vocabulary on screen, the phone's words at every width — How · When · How it
    went: a stored channel keeps its value (CONTACT_CHANNELS: "In person", "Others" — filters, search and the server read those); this is the one
    place it is worded. Every screen that shows a channel or a call-back mode reads `channelLabel`. */
export const CHANNEL_LABEL: Readonly<Record<string, string>> = { 'In person': 'Visit', Others: 'Other' }
export const channelLabel = (c: string | null | undefined): string => (c ? CHANNEL_LABEL[c] ?? c : '')
/** The channels in the order the log asks them — Call · WhatsApp · Visit · Email · SMS · Other (stored values, worded by `channelLabel`). */
export const CONTACT_CHANNELS_SHOWN: readonly (typeof CONTACT_CHANNELS)[number][] = ['Call', 'WhatsApp', 'In person', 'Email', 'SMS', 'Others']

/** (REG-607, parity Q-12) The lead's district — 1.0's "Area / District", Singapore's five regions as a select. */
export const DISTRICTS = ['North', 'North East', 'East', 'West', 'Central'] as const

/* (REG-607, parity Q-11) The lead form's three option lists. The mocks show one value each (Contemporary · Collected · New, the
   `*_SEEN` lists below); the rest came from the testers (REG-549) and, since the parity round, from 1.0's Singapore lists:
   key collection takes 1.0's five, style adds Vintage · Transitional · No preference, condition stays the mock's three
   (1.0's "Existing" maps to "Renovated" on migration). */
export const STYLE_OPTIONS = ['Contemporary', 'Modern', 'Minimalist', 'Scandinavian', 'Japandi', 'Industrial', 'Mid-century', 'Classic', 'Luxury', 'Eclectic', 'Peranakan', 'Vintage', 'Transitional', 'No preference', 'Others'] as const
export const KEY_COLLECTION_OPTIONS = ['Collected', 'in 3 months', 'in 6 months', 'in 9 months', 'Later'] as const
export const CONDITION_OPTIONS = ['New', 'Resale', 'Renovated'] as const
/** (the calm UI build 2026-10-27 — audit 2-15, W-499) "New" is also a stage and the not-opened mark: on the lead's record the condition reads
 *  "New (never lived in)". Display only — the stored value and the form's options keep the word. */
export const conditionLabel = (c: string | null | undefined): string => (c === 'New' ? 'New (never lived in)' : c ?? '')

/**
 * On Hold: how long the lead is parked, and the follow-up date each duration promises.
 *
 * ONE rule (REG-286, audit finding "the On Hold duration → follow-up-date rule is computed in four places and
 * in neither the dialog that owns the options nor on the server"): the dialog's Duration options, the date its
 * helper line promises and the `followUpAt` written on the stage log all come from here, measured from the same
 * instant — so what the dialog says and what the listing shows can no longer drift apart (they did when the
 * dialog was left open across midnight: the label counted from when it opened, the save from Date.now()).
 * `Record<HoldDuration, number>` keeps the map exhaustive: a new option cannot be added without its days.
 */
export const HOLD_DURATIONS = ['1 month', '3 months', '6 months'] as const
export type HoldDuration = (typeof HOLD_DURATIONS)[number]
export const HOLD_DURATION_DAYS: Record<HoldDuration, number> = { '1 month': 30, '3 months': 90, '6 months': 180 }
/** What the dialog's "Follow up on" date opens on (REG-453: one month ahead, the presets a tap away). */
export const DEFAULT_HOLD_DURATION: HoldDuration = '1 month'

/** Next follow-up = `from` + the duration's days. Text outside the vocabulary falls back to the default duration. */
export function holdFollowUpAt(duration: string, from: number): Date {
  const days = HOLD_DURATION_DAYS[duration as HoldDuration] ?? HOLD_DURATION_DAYS[DEFAULT_HOLD_DURATION]
  return new Date(from + days * 86_400_000)
}

/** The preset a follow-up date matches ("3 months"), else "Until 15 Dec ’26" — what the stage log's `duration` records (REG-453). */
export function holdDurationLabel(followUpAt: Date, from: number): string {
  const days = calendarDaysBetween(from, followUpAt)   // (Vicky's fixes 2026-11-26 — one clock) on the studio's days
  const preset = HOLD_DURATIONS.find((d) => HOLD_DURATION_DAYS[d] === days)
  return preset ?? `Until ${studioLocale(followUpAt, { day: 'numeric', month: 'short', year: '2-digit' }).replace(/(\d{2})$/, '’$1')}`
}

/** (REG-601) Member roles — Company › Members. Owners and Admins run the studio; a Manager runs a team of Designers. (parity map, FB-114)
    Accounting keeps the studio's books — Finance and each project's money, never a lead (lib/settings/roles.ts). (S44O — call C6) Marketing
    looks after the leads — the pipeline, who works each one, the lead report and the lead set-up; never a quote's money, a project or Finance. */
export const ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting'] as const
export type Role = (typeof ROLES)[number]
export const isRole = (s: string | null | undefined): s is Role => !!s && (ROLES as readonly string[]).includes(s)
