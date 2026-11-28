
import { runsStudio, isAccounting, isMarketing } from '@/lib/settings/roles'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for its to-dos

export const DASHBOARD = '/dashboard'

export type DashTone = 'late' | 'approve' | 'neutral'
/** A Needs you row: what waits, where it lives, and its one button. `open` = the words' door (the place); `action` = the button's (the step). */
export type DashRow = {
  key: string
  kind: string
  /** Needs your OK — an approval waiting on this viewer (the group label above them, the primary on the icon). */
  ok: boolean
  icon: string
  title: string
  caption?: string
  tone: DashTone
  open: string
  action: { label: string; href: string }
  /** Q-03's place: 1 ok · 2 money · 3 stage · 4 the client waiting · 5 late work · 6 telling the client · 7 set-up leftovers · 8 compliance · 9 the studio's set-up */
  rank: number
  /** A project's row: the Needs you row it stands for (its glyph is the project card's, components/projects/overview/needs-card.tsx `needIcon`). */
  need?: { kind: string; tab: string }
  /** How the brief names the row when it is the first — a project's row says which project ("Condo 3-bedder — Marcus Teo is on hold"). */
  phrase?: string
}
/** A Coming up row: a day number (lib/projects/schedule-model.ts `dayOf`), its words and the record it opens. */
export type DashComing = { key: string; day: number; title: string; caption?: string; icon: string; href: string }

/** What the ghost draws for this viewer (the app shell's seed reads the same rules, lib/ghost-shapes.server.ts `dashboardShape`). */
export type DashboardShape = { tiles: number; team: boolean; updates: boolean; article: boolean }

/**
 * (the Dashboard redesigned, 2026-10-26 — his marks on https://claude.ai/artifact/5d1yTNS7mtU47teLjeP2WY, every proposal Build, every question
 * as recommended, and his note "the CTAs are too much to the eyes because of primary color") **The page as it reads it** — the contract
 * between the build's lanes (design-source/context/dashboard-redesign-2026-10-26/brief.md). Each part is its own file and its own lane's:
 * the frame (lib/dashboard/frame.ts) · Since (since.ts) · Pulse (pulse.ts) — D1; Needs you (inbox.ts) — D2; the cards (cards.ts) — D3;
 * Maison AI docked (dock.ts) — D4. A part that can't be read for this member is null and its card is left out.
 */
export type DashboardData = {
  viewer: { id: string; first: string; role: string }
  now: number
  today: number
  /** Studio or Mine (Q-07) — and whether this member has the switch. */
  scope: import('./frame').DashScope
  canSwitchScope: boolean
  /** The role's cards in reading order, minus those this member hid (Q-06) — and those they hid, for "Show hidden cards". */
  cards: import('./frame').DashCardKey[]
  hidden: import('./frame').DashCardKey[]
  /** (the calm Dashboard 2026-11-21 — Arrange cards) The role's cards in the member's order — the two columns and the one column (their own
      where they kept one, else the studio's; hidden cards keep their place) — and whether each is their own (lib/dashboard/arrange.ts). */
  columns: import('./arrange').DashColumns
  line: import('./frame').DashCardKey[]
  /** "Good morning, Dane" and its line ("Monday 26 October · 15 things need you, 3 of them since Friday"). */
  greeting: { title: string; line: string }
  since: import('./since').SinceData | null
  pulse: import('./pulse').PulseData | null
  needs: import('./inbox').InboxData
  day: import('./cards').DayData | null
  pipeline: import('./cards').PipelineData | null
  projects: import('./cards').ProjectsData | null
  team: import('./cards').TeamData | null
  site: import('./cards').SiteData | null
  dock: import('./dock').DockData
  shape: DashboardShape
}

/** How many Needs you rows show before "Show n more" — the project Overview's own (lib/projects/needs-you.ts NEEDS_SHOWN / _PHONE). */
export { NEEDS_SHOWN, NEEDS_SHOWN_PHONE, COMING_UP_SHOWN_PHONE } from '@/lib/projects/needs-you'
/** The team's rows before the fold — Projects › Workload lists everyone. */
export const TEAM_SHOWN = 5
/** The latest site updates: the last fortnight's three newest (1.0's owner feed kept twenty; Updates keeps them all). */
export const UPDATES_SHOWN = 3
export const UPDATES_WINDOW_DAYS = 14

/** Who sees the team's load — Projects › Workload's rule (lib/projects/workload.ts `seesWorkload`, I-Q1). */
export const seesTeam = (role: string | null | undefined) => role === 'Owner' || role === 'Admin' || role === 'Manager'
/** Who sees the latest site updates — 1.0's owner feed; in 2.0 the studio's runners (Owners and Admins share every rule but the plan). */
export const seesSiteUpdates = (role: string | null | undefined) => runsStudio(role)
/** Where it stands' tiles for a role, by their captions: the studio's (Leads · Sales · Response time · Open projects · Contractors · Tickets ·
    Messages · Owed to you · Profit this month — S45A added Reports › Leads' two, S45B Contractors, S46B Tickets), a
    Manager's three over their team, a Designer's three over their own, the books' three (Reports › Finance's Owed to you · You owe, the P&L's
    profit). The page and its ghost read the same list. */
export function tileLabelsFor(role: string | null | undefined, /** (pending modules S41b-1) sees costs and margins — else no Profit tile */ costs = true): string[] {
  if (isAccounting(role)) return costs ? ['Owed to you', 'You owe', 'Profit this month'] : ['Owed to you', 'You owe']
  /* (pending modules S45A — H-UHD-3) Reports › Leads' Sales (Owners and Admins) and Response time (whoever reads the report) beside Leads */
  if (isMarketing(role)) return ['Leads', 'Response time']   // (S44O — call C6) the lead desk's figures: the pipeline, the listing's own count
  /* (pending modules S45B — H-UHD-2) the Workload view's Contractors after Open projects, for whoever reads the Workload view */
  /* (pending modules S46B, M1) Projects › Tickets' figure after the projects' own, for whoever opens projects — the Projects ⋮ row's count */
  if (runsStudio(role)) return costs ? ['Leads', 'Sales', 'Response time', 'Open projects', 'Contractors', 'Tickets', 'Messages', 'Owed to you', 'Profit this month'] : ['Leads', 'Sales', 'Response time', 'Open projects', 'Contractors', 'Tickets', 'Messages', 'Owed to you']
  if (role === 'Manager') return ['Leads', 'Open projects', 'Contractors', 'Tickets', 'Messages']
  return ['My leads', 'My projects', 'Tickets', 'Messages']
}
export const tileCountFor = (role: string | null | undefined, costs = true) => tileLabelsFor(role, costs).length
export const shapeFor = (role: string | null | undefined, o: { updates: boolean; article: boolean; costs?: boolean }): DashboardShape =>
  ({ tiles: tileCountFor(role, o.costs !== false), team: seesTeam(role), updates: seesSiteUpdates(role) && o.updates, article: !isAccounting(role) && o.article })

/** The brief's two questions, by role — each answered by Maison AI from the records (lib/maison-ai/intents.ts: missed · overview · team ·
    next_meeting · owed · leads_attention). Invented copy. */
export function asksFor(role: string, o: { meetingAhead: boolean }): [string, string] {
  if (isAccounting(role)) return ['What did I miss?', 'Who owes the studio money?']
  if (isMarketing(role)) return ['What did I miss?', 'Which leads need attention?']   // (S44O — C6)
  if (runsStudio(role)) return ['What did I miss?', 'How is the studio doing?']
  if (role === 'Manager') return ['What did I miss?', 'Who on my team is busy?']
  return ['What did I miss?', o.meetingAhead ? 'Prepare me for my next meeting' : 'Which leads need attention?']
}
/** The page's other questions (the FAB sheet lists them after the brief's two) — 1.0's capability chips a role reaches for, its "Site Update"
    chip among them (Maison AI lists the running projects, each opening its Updates composer). */
export function moreAsksFor(role: string, o: { setupOpen: boolean }): string[] {
  const mine = `What are my ${wordsFor('todo').many} today?`   // (Call it…, REG-5469) as lib/dashboard/dock.ts `Q.tasks` words it
  if (isAccounting(role)) return [mine, 'What’s the GST this quarter?']
  if (isMarketing(role)) return [mine]   // (S44O — C6) no site update to draft, no studio set-up to run
  return [mine, ...(o.setupOpen ? ['What’s left to set up?'] : []), 'Which leads need attention?', 'Draft a site update']
}
