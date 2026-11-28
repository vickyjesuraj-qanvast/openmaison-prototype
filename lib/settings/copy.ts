import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's words
import type { Stage } from '@/lib/leads/enums'

/**
 * (pending modules S17 — consistency leftovers) Settings' own words, kept once. Each module's cards and the module's ghost
 * (app/settings/settings-ghost.tsx, REG-708) read them here, so the ghost's sentences are the page's and wrap where the page's wrap, at every width — the
 * ghost's copies had gone stale (Lead sources, Document numbers and Notifications each said a sentence the page no longer said) and a stale
 * sentence wraps to another height. A line with a link inside is kept as its parts: `lead` · `link` · `end`. Client-safe, pure.
 */
export type Linked = { lead: string; link: string; end: string }
export const linkedText = (l: Linked) => `${l.lead}${l.link}${l.end}`

/* The module heads' help lines — (the restore 2026-10-31, R-294 · R-295) the module's title shows again over its help, and its *Kept in
   Company:* doors, the Your profile line and its pointer lines are back under them (MODULE_LINKS) */
/** (pending modules S14) Roles & access — *(invented copy)* · (the restore 2026-10-31, R-294) where its team and its companies are kept, said
    again (the calm build's "can do" kept) */
export const studioHelp = (studio: string) => `Who sees which leads in ${studio}, and what each role can do. Its team is on Members; the companies it issues quotes and contracts under are on Profile.`
export const leadsModuleHelp = (studio: string) => `Applies to every lead in ${studio} — the table, the kanban board and imports.`
export const quotesModuleHelp = (studio: string) => `Applies to every quote and contract in ${studio} — the editors, the lists, the templates and the client’s copy.`
/* (the calm UI build, 5-33 · T-01) the card is Approvals, and the client's tickets are Issues on screen */
export const projectsModuleHelp = (studio: string) => `Applies to every project in ${studio} — approvals, the numbers projects carry, how they end, where a schedule starts and the client’s issues.`
export const financeModuleHelp = (studio: string) => `Applies to ${studio}’s money — what clients are invoiced and pay, what is paid out to vendors and the team, and the team’s commission.`
/* (the restore 2026-10-31, R-297) the channel rule is said again: in app rows land in the bell, email and WhatsApp ride with them and are listed
   under Sent messages; and the words each message uses are on the page again (the Message wording card, R-296) */
export const NOTIFICATIONS_HELP = 'What the studio hears about, on which channels, and the words each message uses. In app rows land in the bell; email and WhatsApp go out with them, sent by the platform with the same words — every one is listed under Sent messages.'

/* Roles & access */
export const WHO_SEES_LEADS_MORE: Linked = { lead: ' Roles and who reports to whom are set under ', link: 'Settings › Members', end: '.' }
/* (the pending calls build 2026-11-03, card p1-b1 — a deliberate change) roles are no longer fixed: an Owner ticks them here (lib/settings/role-editor.ts
   ROLES_EDIT_HELP is the Owner's line); everyone else reads that the ticks are an Owner's (invented copy) */
export const WHO_MAY_HELP: Linked = { lead: 'What each role may do, as the app checks it. The rows follow this studio’s settings — quote and template approval, the payment schedule, who sees leads and who sees costs — and an Owner’s ticks. A member’s role and exceptions are set under ', link: 'Settings › Members', end: '.' }
/** (the calm UI build 2026-10-27, W-069) the roles table's title — "What each role can do" (was Who may do what; the table keeps that accessible
    name). (the restore 2026-10-31, R-290) the table is on the page again, every role side by side — the calm build's one row and its drawer went. */
export const ROLES_TITLE = 'What each role can do'

/* (the menu, 2026-11-19 — REG-5460…) Settings › Menu — every sentence the page always prints, read by its ghost too *(invented copy)* */
export const menuModuleHelp = (studio: string) => `What each role sees on ${studio}’s menu, in what order, and where each role lands. Hiding a place closes its page for that role — never the records in it.`
export const MENU_CARDS = {
  home: { title: 'Home page', help: 'Where each role lands when they open OpenMaison, and where the logo takes them. A role lands only on a page it sees.' },
  dashboard: { label: 'Bring in the Dashboard with the first project', help: 'Until then there’s nothing to show on it, and Owners and Admins land on Leads.',
    /* (the menu default, 2026-11-23 — REG-6113) OpenMaison's menu: the Dashboard on for the studio, from its first day *(invented copy)* */
    onLine: 'The Dashboard is on from the first day.', inLine: 'The studio has a project, so the Dashboard is in.',
    /* (REG-6120) what the switch says as it changes *(invented copy: the off one — it read "The Dashboard waits until you turn it on")* */
    autoOn: 'The Dashboard comes in with the first project', autoOff: 'The Dashboard is on from the first day' },
  menu: { title: 'The menu', help: 'Drag a place or a line to move it. Tick who sees each place. Owners always see everything that’s on; Notifications and Settings are always there.' },
  fixedRoles: 'Marketing and Accounting see the places their work needs, as OpenMaison sets them. A place hidden for everyone is hidden for them too.',
  preview: { title: 'See it as', help: 'The menu as each role sees it, with every change you make.' },
  tabs: { title: 'Tabs', help: 'Which of a project’s and a lead’s tabs each role sees. A hidden tab’s page, its cards, its quick links and its search results close for that role; what waits there reaches an Owner or an Admin.' },
  tabsFixed: 'Owners see every tab. Marketing and Accounting see the tabs their work needs, as OpenMaison sets them.',
  /* (the standard page 2026-11-25 — REG-6462 · 6463, Vicky's pick "Demo back to earlier": a studio's own ask is an option behind its setting, REG-6453)
     the two studio settings and what each change says *(invented copy)* */
  /* (the studio knobs 2026-11-27, lane KP — REG-7005 · 7013) the lists' choice is the knob `lists.open_on` and Issues follows it (call 7);
     a project's page is OpenMaison's to set per studio (`projects.page`): Settings › Menu reads it — `setBy` is its one line *(invented copy)* */
  lists: { label: 'Leads, Projects and Issues open on', open: 'Open ones', all: 'All',
    help: 'Open ones: leads before Won, projects not yet completed and issues not yet closed — the others are one press away in the list’s menu.',
    saidOpen: 'Leads, Projects and Issues open on the open ones', saidAll: 'Leads, Projects and Issues open on all of them' },
  projectPage: { label: 'A project’s page',
    standard: { title: 'OpenMaison’s standard', help: 'Opens on its Overview — Overview · To-dos · Schedule · Client · Design · Payments · Files & notes.' },
    schedule: { title: 'Schedule first', help: 'No Overview: opens on its Schedule, its to-dos beside the timeline — Schedule · Payments · Files · Design · Client · Notes & logs.' },
    saidStandard: 'A project opens on its Overview — OpenMaison’s standard', saidSchedule: 'A project opens on its Schedule',
    setBy: 'Set by OpenMaison for your studio' },
  reports: { title: 'Reports and the Workload view', help: 'Kept here from Roles & access. Tick who sees each — the Owner always does.', readHelp: 'Kept here from Roles & access. Only the Owner changes these.' },
} as const
/** (the menu default, 2026-11-23 — REG-6111) a place that sits in Apps when it's off the menu (Quotes): its row's line and press, its ⋮ and what the
    change says *(invented copy)* */
export const IN_APPS_WORDS = {
  note: 'In Apps',
  turnOn: 'Put on the menu',
  toApps: 'Move into Apps',
  toMenu: 'Put on the menu',
  onMenu: (label: string) => `${label} is on the menu`,
  inApps: (label: string) => `${label} moved into Apps, off the menu`,
} as const
/** (the menu default, 2026-11-23 — REG-6113) the line after the Dashboard's switch, page and ghost alike: on for the studio from the first day
    (OpenMaison's menu), in with the studio's project, or waiting for it */
export const dashboardSwitchLine = (on: boolean | undefined, hasProject: boolean): string =>
  on === true ? MENU_CARDS.dashboard.onLine : hasProject ? MENU_CARDS.dashboard.inLine : MENU_CARDS.dashboard.help
/* Roles & access' door to it */
export const MENU_DOOR = { lead: 'Which places each role sees on the menu, and where each lands: ', link: 'Settings › Menu', end: '.' } as const

/* Lead management */
export const LEAD_STAGES_HELP = 'Every lead moves through the same stages, and each one keeps a step of the sale on the lead. Choose what a step asks for and how leads move between them.'
/** What moving into each stage keeps on the lead — the Move stage window's own step, in plain words. */
export const STAGE_RECORDS: Record<Stage, string> = {
  'New': 'A member on the lead before it moves on.',
  'Contacted': 'A contact log: how and when you reached the client, what came of it, and a photo or screenshot that shows it.',
  'Met': 'A meeting log: where and when you met.',
  'Quote Sent': 'The quote that went to the client — made in OpenMaison or uploaded, with its amount.',
  'Won': 'The signed quote, the payment split and the project type. Won starts the project.',
  'On Hold': 'A reason and the day to follow up. The lead picks up where it left off.',
  'Lost': 'A reason. A lost lead can resume where it stopped.',
}
/** The two steps a studio sets (1.0's Follow-up required · Contract required). */
export const STAGE_ASK_WORDS: Partial<Record<Stage, { label: string; help: string }>> = {
  'Contacted': { label: 'Ask for the next call or meeting’s date', get help() { return `Not when the client said they’re not interested. ${wordsFor('todo').A} reminds the members of it.` } },   // (Call it…, REG-5469)
  'Won': { label: 'Ask for the client’s signed contract', help: 'Off, a lead is won on its signed quote alone — for a studio whose quote is the agreement.' },
}
/** (lead stages 2026-11-04 — REG-4999) A studio's own stage — what its step keeps on the lead, and the line under the active rows.
    *(invented copy)* */
export const STUDIO_STAGE_RECORD = 'Your own stage: when it happened, with notes and files if you add them.'
export const STUDIO_STAGES_LINE = 'Your own stages sit between these. The seven stay as they are.'
export const HOW_LEADS_MOVE_NOTE = 'On hold and Lost always ask for a reason, and nothing moves back to a stage the lead has passed.'
/* (the calm UI build, W-097 · 5-32) the delay's words a studio owner says — the bell and the channels are Notifications' to say */
export const UNTOUCHED_HELP = 'A new lead nobody has contacted is flagged after this time, to the members on it.'
/** (the calm UI build, W-335) the delay's field */
export const UNTOUCHED_LABEL = 'Mark a new lead untouched after'
/** (the calm UI build, 5-32) Notifications › Follow-ups' line that says where the delay is set — in the delay's own words */
export const untouchedPointer = (delay: string) => `A new lead nobody has contacted is flagged after ${delay} — set under `
export const LEAD_SOURCES_HELP = 'Where a lead can come from — the Lead source field, the import mapping and the Source filter offer these. Stop offering a source to keep its leads; a source with no leads can be removed.'

/* Meetings — (pending modules S23 — Meetings and the Meeting Co-Pilot; 1.0's Accounts › AI & Copilot) the module's head and its five cards'
   words, read by the page (app/settings/meetings-settings.tsx) and its ghost. *(invented copy)* */
/* (the calm UI build, 5-45 · W-144) one spelling: Meeting Copilot as the name, Copilot in a sentence */
export const meetingsModuleHelp = (studio: string) => `How Meeting Copilot works in ${studio}’s meetings — what it shows, how it scores a client, what it asks you to cover, your answers when a client pushes back and the studios you compete with.`
export const MEETING_CARDS = {
  features: { title: 'During a meeting', help: 'The parts of Copilot your team sees beside a meeting. A part switched off stays out of every meeting; the others work as before.' },
  score: { title: 'Deal score', help: 'How warm a client is, scored 0 to 100 as the meeting goes — Hot from 80, Warm from 60, Cool from 40, Cold below that. Choose how much each part counts; the six add up to 100%.' },
  checklists: { title: 'Meeting checklists', help: 'What Copilot asks you to cover in each kind of meeting, ticked as soon as it’s said. The platform’s items come with every meeting; add your studio’s own under them. A meeting lists them Must ask first.' },
  answers: { title: 'Answers to concerns', help: 'What to say when a client pushes back — on price, timing, trust and the rest. When a client says something like it in a meeting, Copilot shows your answer. The platform’s answers for Singapore studios are yours from the start: edit one to make it your own, or switch it off.' },
  competitors: { title: 'Competitors', help: 'The studios you compete with. When a client names one in a meeting, Copilot spots it and shows your answer on competition; when a lead is lost, the Lost dialog offers them.' },
} as const
/** The lines inside the cards the ghost draws too: the deal score's buttons, the checklists' two captions. */
export const MEETINGS_WORDS = { even: 'Share evenly', reset: 'Reset to defaults', platformItems: 'From the platform', ownItems: 'Your studio’s items' } as const
/** The deal score's total, live: "Total: 100%" · "Total 95% — 5% short" · "Total 105% — 5% over". */
export const weightsTotalLine = (t: number) => (t === 100 ? 'Total: 100%' : t < 100 ? `Total ${t}% — ${100 - t}% short` : `Total ${t}% — ${t - 100}% over`)
/** A checklist item's words, as its row says them: "Ticks on: budget, how much, price range, afford, spend and 3 more". */
export const checklistWordsLine = (words: readonly string[]) => (words.length ? `Ticks on: ${words.slice(0, 5).join(', ')}${words.length > 5 ? ` and ${words.length - 5} more` : ''}` : 'Ticks on the words of its name')

/* Projects */
/* (the restore 2026-10-31, R-294) the module's two pointer lines under its head, back (the calm build had made them Related doors) — the card
   named by §2's word, Approvals; Settings › Finance as Settings names it */
export const PROJECTS_VISIBILITY_POINTER: Linked = { lead: 'Who sees a project follows who sees its lead — set under ', link: 'Roles & access › Who sees leads', end: '.' }
export const PROJECTS_MONEY_POINTER: Linked = { lead: 'How projects are invoiced and paid — invoices, their paper, client payments, credit notes and their numbers — is set under ', link: 'Finance rules', end: '.' }
/* (the calm UI build 2026-10-27, 5-33 · W-068 · T-01) the card is **Approvals** — the app's one word for them — and its help one sentence */
export const OWNER_APPROVALS_TITLE = 'Approvals'
export const OWNER_APPROVALS_HELP = 'Turn on to have an Owner or an Admin approve what Designers and Managers do.'
/** What waits for an Owner or an Admin — each rule's glyph, name and help, in the card's order after the updates' review. */
export const APPROVAL_RULES = {
  invoice: { icon: 'receipt_long', label: 'Invoices need approval before they’re sent', help: 'A Designer’s or a Manager’s invoice waits for approval; an Owner’s or an Admin’s goes at once. Off, the project’s team sends its own.' },
  done: { icon: 'check_circle', label: 'Milestone completion needs approval', help: 'A Designer’s or a Manager’s Done waits for an Owner or an Admin; theirs is done at once. Off, anyone on the team marks a milestone done.' },
  share: { icon: 'share', label: 'Schedule changes need approval before the client sees them', help: 'A Designer’s or a Manager’s Share changes asks an Owner or an Admin, who shares it or sends it back. Off, the team shares at once.' },
  handover: { icon: 'key', label: 'Handover needs approval',   /* (the calm UI build, W-041) was “an owner’s review” — every other rule says an Owner or an Admin */
    help: 'A Designer’s or a Manager’s handover waits for review; an Owner’s or an Admin’s completes at once. Off, the project’s team completes its own handover once the checklist is met.' },
} as const
export const UPDATE_REVIEW_WORDS = { icon: 'photo_camera', label: 'Updates need review before the client sees them', help: 'A Designer’s or a Manager’s update waits In review; a reviewer’s is published at once. Off, every update is published at once.' } as const
/* (S44R — UAT row 361, call C8) a supplier bill over the limit or off its PO joins money out's approvals — named here, set there (invented copy) */
/* (the calm UI build, W-327 · 5-28) one line, not the rule's paragraph (the Costs card says the rule in full); its place named by Settings' own path */
export const COST_APPROVALS_WORDS = { icon: 'local_shipping', label: 'Purchase orders, expenses and supplier bills', lead: (limit: string) => `POs over ${limit}, expenses, and bills over the limit — set under `, link: 'Settings › Finance rules › Costs', end: '.' } as const
export const PROJECT_NUMBERS_HELP = 'The pattern new projects are numbered with. Projects already numbered keep their numbers.'
export const PROJECT_NUMBER_HELPERS = { prefix: 'Letters and digits, up to 8', next: 'Blank continues from the highest number given', digits: 'Pads the number: 3 prints 004' } as const

/* Finance */
/** (the calm UI build 2026-10-27, T-01 · 5-23) Settings › Finance's three groups, as the app names them — Finance's lists are Client payments and
    Costs (was Money in · Money out); finance-settings.tsx and the module's ghost read these */
export const FINANCE_GROUP_LABELS = { in: 'Client payments', out: 'Costs', commission: 'Commission' } as const
/* (the restore 2026-10-31, R-286) the paragraph under the Finance module's head again (the calm build had made it a Related door's tooltip) */
export const FINANCE_PROFILE_POINTER = 'How a client pays — the bank and PayNow — the issuing entities and the GST switch are kept on Profile; the payment schedules a quote offers, in Templates › Payment schedules.'
/* (the restore 2026-10-31, R-288) the rules in the card's help again, not behind *How numbers work* — a client's ticket said *issue* (§2) */
export const DOCUMENT_NUMBERS_HELP = 'How the studio’s invoices, receipts, credit notes, purchase orders and issues are numbered, each under its own prefix. The prefix is letters and digits, up to 8; a blank next number continues from the highest given; the digits pad the number — 3 prints 004; the year adds the year it is numbered in. Documents already numbered keep their numbers.'
export const INVOICES_HELP = 'Each project’s invoices, one per payment — when they fall due, and how a project’s own split may start.'   /* (the calm UI build, T-01) a payment part is a payment, “stage” is a lead's or a project's */
/* (the calm UI build, W-437) a pointer line — asked to go (B3's card renders it); while it shows, it names the card by its new name.
   (the restore 2026-10-31, R-287) its second sentence — where invoice numbers are set — back */
export const INVOICE_APPROVAL_POINTER: Linked = { lead: 'Whether an invoice waits for approval is set under ', link: 'Project rules › Approvals', end: '. Invoice numbers are set under Document numbers, above.' }
export const PAYMENT_TERMS_HELPER = 'The due day is the day it’s sent plus these days; 0 is on receipt'
/** (S44O — UAT row 360, his UAT ask 2026-10-15) How an approved variation order is billed. *(invented copy)* */
export const VO_BILLING_WORDS = {
  label: 'Variation orders are billed',
  options: [{ value: 'spread', label: 'Spread over the stages' }, { value: 'own', label: 'On their own, up front' }],
  help: { spread: 'An approved order’s money joins the stage invoices not sent yet — each takes its share.', own: 'An approved order gets its own invoice at once — a Draft for its whole amount; the stages keep their shares.' },
  done: { spread: 'Approved variation orders are now spread over the stages', own: 'Approved variation orders now get their own invoice, up front' },
} as const
export const FEE_FIRST_WORDS = { label: 'May open with a fixed fee', help: '· “Design fees S$3,000” first, the shares splitting what is left — on a quote’s Payment Schedule and on a project’s own split' } as const

/* Notifications */
export const EVENTS_CARD = { title: 'Events and channels', help: 'Who receives each event is fixed by the event; the channels are yours to switch.' } as const
/** (round 6 2026-11-22 — Urban Home U-40 · U-41, question 6; the Analysis tab's screen 8) **What reaches email and WhatsApp** — the events
    card's one choice over its table: its label, each answer's title and one-line caption, the snackbars. The page and its ghost read these.
    The drawing's "(follow-ups and appointments)" is gone: the reminder comes for every to-do with a time, and for an overdue one.
    *(invented copy: the captions as written here, the snackbars)* */
export const REACH_WORDS = {
  title: 'What reaches email and WhatsApp',
  reminders: { title: 'Reminders only', help: () => `${wordsFor('todo').A} coming due or overdue, and an On hold date. Everything else stays in the bell.` },
  suggested: { title: 'What OpenMaison suggests', help: (whatsapp: number) => `Things addressed to one person by email, and the ${whatsapp} events below on WhatsApp.` },
  /** the old "Your rules differ from the quieter defaults in n places" moved here — said while the studio's own switches differ from them */
  own: { title: 'Your own choice', help: 'Switch each event below', differ: (n: number) => ` · differs from what OpenMaison suggests in ${n} ${n === 1 ? 'place' : 'places'}` },
  done: (title: string, n: number) => (n ? `${title} — ${n} ${n === 1 ? 'switch' : 'switches'} changed` : `${title} — the switches already match`),
  ownDone: 'Your own choice — switch each event below',
  /** a hand switch that leaves Reminders only or What OpenMaison suggests says where the choice went */
  nowOwn: ' · now Your own choice',
  choose: (title: string) => `choose ${title}`,
} as const
/** The ghost's and the page's captions, in the choice's order (the page adds Your own choice's count while it differs). */
export const reachOptions = (whatsapp: number) => [
  { key: 'reminders' as const, title: REACH_WORDS.reminders.title, help: REACH_WORDS.reminders.help() },
  { key: 'suggested' as const, title: REACH_WORDS.suggested.title, help: REACH_WORDS.suggested.help(whatsapp) },
  { key: 'own' as const, title: REACH_WORDS.own.title, help: `${REACH_WORDS.own.help}.` },
]
/** (the pending pass 2026-11-03, PL item 2 — LC's held question 5) The events card's way back to the quieter defaults: its line, its button, its
    snackbars. (round 6 2026-11-22) The line and the button became REACH_WORDS — What OpenMaison suggests is that press, its count is Your own
    choice's — and the Undo's words stay the choice's. *(invented copy)* */
export const QUIETER_WORDS = {
  undone: 'Your notification rules are back as they were',
  undo: 'put your rules back',
} as const
/** (the calm UI build 2026-10-27, 5-05 · W-259) Each event's messages, behind its row's *Edit wording* (the drawer): the old card's title and help,
    the row's verb for whoever sets them and for whoever only reads them, the module head's door to what was sent. *(invented copy: edit · see)* */
export const WORDING_WORDS = {
  title: 'Message wording', column: 'Wording', edit: 'Edit wording', see: 'See wording', sent: 'Sent messages',
  help: 'Every email and WhatsApp this event can send, with its fields filled the way a recipient reads it. The link always points at the record.',
} as const
/** (pending modules S18) the members' own choices have their own home — said under the studio's table (invented copy) */
export const EVENTS_PERSONAL: Linked = { lead: ' Each member can mute one for themselves, or take their emails as one daily summary, on ', link: 'Your profile', end: '.' }
