'use client'

import { useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { MetaChip } from '@/components/om/meta-chip'   // (the standard page 2026-11-25 — REG-6496) a project header's phone chip
import { HomeRooms } from './home-rooms'   // (UAT round 2026-11-01, wave B — item 2)
import type { HomeAreas } from '@/lib/areas/model'
import { displayCustomValue, type CustomFieldDef, type CustomValues } from '@/lib/leads/custom-fields-model'
import { Button } from '@/components/ds'
import { Sheet } from '@/components/om/sheet'
import { setFlagPref, useFlagPref } from '@/lib/prefs'
import { MOBILE, TOUCH_TABLET, screenOnly, useMediaQuery } from '@/lib/breakpoint'
import type { Member } from '@/lib/db/schema'
import type { LeadRow } from '@/lib/leads/queries'
import type { LeadFormField } from '@/components/leads/lead-form'
import { EMPTY, displayDate, displayDateNear, groupDigits, maskNric, moneyCard, phoneDigits, phoneLocal, possessive } from '@/lib/format'
import { runsStudio } from '@/lib/leads/assign-policy'
import { opensPath } from '@/lib/settings/roles'   // (the consistency round 2026-11-25, A2-02) a door the viewer's menu closes is left out
import { usePropertyTypes } from '@/components/leads/property-types-context'   // (UAT round 2026-11-02, row 655)
import { conditionLabel, isCommercialType, stageLabel } from '@/lib/leads/enums'   // (pending modules S05) · (the calm UI build) the condition's words
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import styles from './info-column.module.css'
import Link from 'next/link'
import textLink from '@/components/om/text-link.module.css'   // (simplify S-01) the project's document rows link as the house text link
import { partnerText, sourceWords } from '@/lib/studios/partner-words'   // (round 18 lane F, REG-7980) a non-partner studio's words
import { scrollBehavior } from '@/lib/motion'

/**
 * Lead Details › Overview — the lead-info column (858:24787, frame 155; collapsed / assigned states from
 * 858:25136, frame 156). Spec: design-source/context/lead-overview/02-left-column.txt.
 *
 * 360 wide, 24 padding, 1px surface-variant right rule. Flow (gap 24): identity block · rule · Collaborators ·
 * rule · Lead info · rule · Property info · rule · Other info. Every section is collapsible to its 20px head row.
 *
 * (REG-304, user 2026-09-02) The WHOLE column collapses too — the Create strip's twin (quick-links.tsx), on the left:
 *   ≥768 collapsed = a 72px strip: the toggle, a 24×1 rule, one 24px glyph per block (contact · Collaborators ·
 *        Lead info · Property info · Other info); a glyph expands the column, opens that section and scrolls to it.
 *   ≤767 collapsed = the identity block alone, the sections folded under it (the column stacks there, so the fold is
 *        vertical and the toggle wears the sections' own up/down chevron instead of the panel glyph).
 * Remembered per browser (`om.detail.infoColumn`) through the quick-links store pattern; the default is the mock's
 * expanded column on desktop and tablet, collapsed on a phone (the column sits above the content there). The width
 * animates on the rail's timing only after a toggle — never on load.
 */
type ColumnState = 'expanded' | 'collapsed'
const KEY = 'om.detail.infoColumn'
let cached: ColumnState | null = null
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  const mq = window.matchMedia(screenOnly(MOBILE))   // the default flips with the breakpoint, so a resize re-reads it — (the pending pass 2026-11-03, B-H3) the screen's width, never a paper's (REG-4030)
  mq.addEventListener('change', cb)
  return () => { listeners.delete(cb); window.removeEventListener('storage', cb); mq.removeEventListener('change', cb) }
}
const read = (): ColumnState => {
  if (cached) return cached
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'expanded' || raw === 'collapsed') return raw
  } catch {}
  return window.matchMedia(screenOnly(MOBILE)).matches ? 'collapsed' : 'expanded'
}
const write = (s: ColumnState) => {
  cached = s
  try { localStorage.setItem(KEY, s) } catch {}
  listeners.forEach((l) => l())
}
const serverSnapshot = (): ColumnState => 'expanded'

/** The strip's glyphs, one per block, in the column's own order. `section` names the remembered flag + scroll target. */
const BLOCKS: { icon: string; label: string; section: string | null }[] = [
  { icon: 'person', label: 'Contact', section: null },
  /* (the calm UI build 2026-10-27 — T-01, audit 2-14 · 3-18, W-003) "Members", the listing's word; the section keeps its key, so the remembered
     fold (`om.detail.section.collaborators`) and its anchor (`info-section-collaborators`) are unchanged */
  { icon: 'people_alt', label: 'Members', section: 'Collaborators' },
  { icon: 'info', label: 'Lead info', section: 'Lead info' },
  { icon: 'home', label: 'Property info', section: 'Property info' },
  { icon: 'sticky_note_2', label: 'Other info', section: 'Other info' },
  { icon: 'list_alt', label: 'Custom fields', section: 'Custom fields' },   /* (REG-612) shown only when the studio has fields */
]
/* (parity P-01 · A-01) A project's page carries this column: its own section, Project info, takes Lead info's place — in the strip too, on the
   same glyph, so the column keeps one shape on both records. */
const PROJECT_INFO = { icon: 'info', label: 'Project info', section: 'Project info' }
const blocksFor = (project: boolean) => (project ? BLOCKS.map((b) => (b.section === 'Lead info' ? PROJECT_INFO : b)) : BLOCKS)
const slug = (title: string) => title.toLowerCase().replace(/\s+/g, '-')
/** (Projects on the move 2026-11-02, P-08 — additive, opt-in) A tablet held upright, or a phone held sideways at 768 and up: where a page that asks
    (`compactAt="upright"` — a project's Overview) draws this column in its phone form. The same words as components/projects/overview/upright.ts. */
const UPRIGHT = '(min-width: 768px) and (max-width: 1024px) and (orientation: portrait), (min-width: 768px) and (max-width: 1024px) and (orientation: landscape) and (max-height: 500px)'
const sectionId = (title: string) => `info-section-${slug(title)}`

export type InfoColumnProps = {
  /** (REG-612, parity Q-25) The studio's active custom fields and this lead's values — the Custom fields section. */
  customFields?: CustomFieldDef[]
  customValues?: CustomValues
  /** (REG-609, parity Q-22) The portal link's invite stamp — the "Portal" row. */
  portal?: { invitedAt: Date | null; openedAt?: Date | null; lastOpenedAt?: Date | null; withdrawnAt?: Date | null } | null
  lead: LeadRow
  /** The studio's members. (UX audit 2026-09-30, L7) The Owner row reads the lead's own assignees now. (REG-903) The signed-in member
   *  (`isYou`) among them decides whether the NRIC's Show is offered. */
  team?: Member[]
  onEdit: () => void
  onAssign: (anchor: HTMLElement) => void
  onAssigneeMenu: (anchor: HTMLElement, member: Member) => void
  onCopy: (what: 'phone' | 'email', value: string) => void
  onWhatsApp: () => void
  onDirections: () => void
  /** (parity P-01 · A-01) A project's page: the column names the project in its labels, and its own section — the number, the stage, the
   *  project type, the scope and the dates — takes Lead info's place (the lead's Source, Budget, Created, NRIC / FIN, Customer ID and Portal
   *  stay on the lead's own record). The pencil is the frame's Edit details (a direct project) or the lead's form in place (a Won one, Q-04). */
  project?: ProjectInfo
  /** (pending modules S26 — card studio:team-chats, "a chat about a lead before it has a project") the record's Team conversation — the
   *  Collaborators' door to it (a lead's before Won, carried on in the project's once Won); shown while the record has members */
  teamChatHref?: string | null
  /** (UAT round 2026-11-01, wave B — item 2, his answer b) the home's rooms — Property info shows them read-only (they are worked in a quote's Home & areas) */
  home?: HomeAreas | null
  /** (the calm UI build 2026-10-27 — audit 2-03 · 3-32) A section's "Add district, area size…" link opened Edit details ON its first empty
   *  field (REG-224). (the restore 2026-10-31 — R-46) the empty rows are back and the link went with them; the prop stays accepted, unused. */
  onEditField?: (field: LeadFormField) => void
  /** (Projects on the move 2026-11-02, P-08 — additive, opt-in) Where the column takes its phone form — the identity block and View details, the
   *  sections in the house sheet (REG-366): `'phone'` (≤767, the default — the lead page passes nothing, REG-2734) or `'upright'` (also a tablet
   *  held upright and a phone held sideways, the project's Overview). */
  compactAt?: 'phone' | 'upright'
  /** (the calm lead Overview 2026-11-21) The page's clock — the lead's dates (Created, Portal) say this year's without its year ("13 Nov"); none
   *  given, the house date as before. A project's own dates read `ProjectInfo.now`. */
  now?: number
  /** (the calm lead Overview 2026-11-21) The members' menu (the page's Assign popover) is open — the member whose ⋮ opened it keeps its ⋮ in
   *  view while it is (at a desk the ⋮ waits for the row's pointer). */
  memberMenuOpen?: boolean
  /** (the project page 2026-11-24, P5 — additive, opt-in) `'popup'`: the project's Client details popup (components/projects/record-popups.tsx) —
   *  the column's content without its frame: the identity block (no pencil — the popup's foot is Edit details — and no fold), then Members,
   *  Property info and Other info (with the project's Scope) and Custom fields, every section shown (no phone sheet: the popup is the sheet).
   *  Project info's other rows live elsewhere on the page (number and type in the header, the stage in Stage ▾, the dates on the Schedule, the
   *  signed quote and contract on Payments). The lead page passes nothing — the column as ever. */
  variant?: 'column' | 'popup'
}

/** (parity P-01) A project's own facts, as words — the page formats them. (simplify S-01) …and its documents: the signed quote and the contract
    (Key documents left the Overview for these rows), a direct project's other quotes and contracts — each opening itself. */
export type ProjectInfo = { number: string; stage: string; projectType: string | null; scope: string | null; start: Date | null; end: Date | null
  documents?: ProjectInfoDocument[]
  /** (the calm project 2026-11-21, P7) the page's clock — the project's dates said without this year's year ("27 Sep") */
  now?: number }
/** (simplify S-01) One Project info row for a document: its label, its words ("OM-10005", "Signed 21 Aug ’26"), and where it opens. */
export type ProjectInfoDocument = { key: string; label: string; value: string | null; href?: string; testId?: string }

/** (the calm UI build 2026-10-27 — T-08) A row, its value, and the field it is edited through. (the restore 2026-10-31 — R-46) an empty row reads the
    house's blank again ("—"); `optional` rows (a second client) show only when the lead holds them, as they always did. */
type InfoRow = { k: string; value: ReactNode | null; /** 'project': added through the pencil's Edit details */ field?: LeadFormField | 'project'; testId?: string; optional?: boolean }
const has = (v: string | null | undefined) => v != null && v.trim() !== ''

export function InfoColumn({
  lead, team = [], onEdit, onAssign, onAssigneeMenu, onCopy, onWhatsApp, onDirections, portal = null, customFields = [], customValues = {}, project, teamChatHref = null, home = null, compactAt = 'phone',
  now, memberMenuOpen = false, variant = 'column',
}: InfoColumnProps) {
  const popup = variant === 'popup'
  /* (the calm lead Overview 2026-11-21) a day as people say it on the page that hands the clock — "13 Nov", "13 Nov ’25" another year */
  const day = (d: Date) => (now !== undefined ? displayDateNear(d, now) : displayDate(d))
  /* (the calm lead Overview 2026-11-21) the member whose ⋮ opened the members' menu — its ⋮ stays in view while that menu is open (render-phase
     adjust: the menu closed, nobody's) */
  const [menuFor, setMenuFor] = useState<string | null>(null)
  if (!memberMenuOpen && menuFor !== null) setMenuFor(null)
  /* (parity P-01) the record the column speaks of — its labels say "project" on a project's page */
  const noun = project ? 'project' : 'lead'
  const blocks = blocksFor(!!project)
  /* (pending modules S26) the team's own conversation — one link on the Collaborators, while the record has members (the Portal row's door,
     its twin for the team: the client never sees it) */
  /* (the calm UI build 2026-10-27 — audit 2-37 · 3-13, W-620 · W-589) the two conversations side by side, one word each: "Team chat · Open"
     (the team's own — the client never sees it) and, once the client is on the portal, "Client chat · Open" (it sat on the Portal row) */
  /* (the consistency round 2026-11-25 — lane F1, A2-02 · A3-15) a conversation's door shows only where it opens for who is looking: the studio's menu
     may close Chat (Urban Home's Designers) or a project's Messages — "Open" then bounced to the role's home. The viewer is the team's `isYou`. */
  const viewerRole = team.find((m) => m.isYou)?.role ?? null
  const doorOpens = (to: string) => opensPath(viewerRole, to)
  const teamChatRow = teamChatHref && lead.assignees.length && doorOpens(teamChatHref) ? (
    <Row k="Team chat">
      <span className={styles.text}>Only the team reads it{' · '}<Link className={styles.headLink} href={teamChatHref} data-testid="info-team-chat">Open</Link></span>   {/* (the restore 2026-10-31 — R-47) the helper again */}
    </Row>
  ) : null
  const clientChatRow = !project && portal?.invitedAt && !portal.withdrawnAt && doorOpens('/chat') ? (
    <Row k="Client chat">
      <span className={styles.text}><Link className={styles.headLink} href={`/chat?open=${encodeURIComponent(`lead:${lead.id}`)}&from=${encodeURIComponent(`/leads/${lead.id}`)}`} data-testid="lead-portal-messages">Open</Link></span>   {/* (S42 audit C-23, call C·5) the client's conversation */}
    </Row>
  ) : null
  /* (parity P-01 · A-01) the project's own section, in Lead info's place — on the desktop column and the phone's sheet alike */
  /* (the restore 2026-10-31 — R-46) every row at rest again, an empty one reading the house's blank — the calm build hid them behind one
     "Add district, area size…" link per section, which went with them back (the pencil's Edit details fills them, as before) */
  const rowsOf = (rows: InfoRow[]) => rows.filter((r) => r.value !== null || !r.optional).map((r) => (
    <Row key={r.k} k={r.k} testId={r.testId}>{r.value === null ? <span className={styles.text}>{EMPTY}</span> : typeof r.value === 'string' ? <span className={styles.text}>{r.value}</span> : r.value}</Row>
  ))
  const projectRows: InfoRow[] = project ? [
    { k: 'Number', value: project.number, testId: 'info-project-number' },
    /* (round 19, lane M — PRJ-13, "say a fact once per screen") a project's stage is said by its Stage pill and the Progress card; Project info no longer
       repeats it (the row moved there; Lead info's Stage row stays — the restore's R-45). `project.stage` still rides in the data. */
    { k: 'Project type', value: project.projectType ?? null, field: 'project', testId: 'info-project-type' },
    { k: 'Scope', value: project.scope ?? null, field: 'project', testId: 'info-project-scope' },
    { k: 'Start date', value: project.start ? (project.now !== undefined ? displayDateNear(project.start, project.now) : displayDate(project.start)) : null, field: 'project', testId: 'info-project-start' },
    { k: 'Target end', value: project.end ? (project.now !== undefined ? displayDateNear(project.end, project.now) : displayDate(project.end)) : null, field: 'project', testId: 'info-project-end' },
    ...(project.documents ?? []).map((doc): InfoRow => ({ k: doc.label, testId: doc.testId,
      value: doc.href && doc.value ? <Link href={doc.href} className={`${textLink.link} ${styles.docLink}`}>{doc.value} <Icon name="arrow_outward" size={16} /></Link> : doc.value })),
  ] : []
  const projectSection = project ? (
    <Section title="Project info">
      <KVList>{rowsOf(projectRows)}</KVList>
    </Section>
  ) : null
  /* (REG-612) The Custom fields section — after Other info, on the desktop column and the phone's sheet alike. */
  const customRows: InfoRow[] = customFields.map((f) => { const v = displayCustomValue(f, customValues[f.id]); return { k: f.label, value: v === '—' ? null : v, field: 'project' } })   // a custom field is filled in Edit details (the form's own section)
  const customSection = customFields.length ? (
    <>
      <div className={styles.rule} />
      <Section title="Custom fields">
        <KVList>{rowsOf(customRows)}</KVList>
      </Section>
    </>
  ) : null
  const assignees = lead.assignees
  /* (UX audit 2026-09-30, L7 — supersedes the mock 858:24806's standing "You") The lead's first assigned member is the one the New gate asks for. */
  /* (UX audit 2026-09-30, L7) The Owner is the record's first assigned member — "You" only when that is the signed-in member — and blank until
     someone is assigned. (the restore 2026-10-31 — R-44) its row is back above the Members list; the list's "· in charge" mark, which stood in
     for it, went (the same fact twice); "(you)" stays. */
  /* (the consistency round 2026-11-25 — lane F1, A1-21 · A4-18: "Michelle twice" — the Owner row and the list) the owner is said once, in the one list:
     the first assigned member reads "Michelle · Owner" (the restore's R-44 row and the calm build's "· in charge" mark were the same fact twice);
     with nobody assigned the list's "Assign members" says it. */
  const first = assignees[0]
  /* (REG-903, Dane UAT 5.06 — PDPA) The client's NRIC / FIN reads masked, as a signed document shows it (REG-563: •••••567A); an Owner
     or an Admin (the signed-in member, `isYou` on the team) may Show it in full on this lead for this view. The stored value, the
     export and the quote's print are unchanged. */
  const propertyTypes = usePropertyTypes()
  const mayShowNric = runsStudio(team.find((m) => m.isYou)?.role)
  const [nricShownFor, setNricShownFor] = useState<string | null>(null)
  const nricShown = mayShowNric && nricShownFor === lead.id
  /* (UX audit 2026-09-30, L11) On a touch screen the number calls: a tel: link beside Copy and WhatsApp (the +65 the column leaves implied). */
  const touch = useMediaQuery(TOUCH_TABLET)
  /* (pending modules S05 — testers' L-3 · L-4) a commercial client's company and UEN; the second client (a co-owner) — their name and mobile,
     the mobile with Copy — shown only when the lead holds them */
  const commercial = isCommercialType(lead.propertyType, propertyTypes)   // (UAT round 2026-11-02, row 655) the studio's own word for its type
  const secondRow = lead.client2Name ? (
    <span className={styles.text} data-testid="lead-second-client">
      {lead.client2Name}{lead.client2Phone ? <>{' · '}<span className={styles.keep}>{phoneLocal(lead.client2Phone)}</span></> : ''}
      {lead.client2Phone ? <>{' '}<Tooltip label="Copy their number"><button type="button" className={styles.iconBtn} data-size="16" aria-label={`Copy ${possessive(lead.client2Name)} number`} onClick={() => onCopy('phone', lead.client2Phone!)}><Icon name="content_copy" size={16} weight={300} /></button></Tooltip></> : null}
    </span>
  ) : null

  /* (REG-304) Whole-column state — see the file comment. */
  const mobile = useMediaQuery(MOBILE)
  /* (P-08) the phone's form also held upright, where the page asks — `compact` stands for `mobile` in every choice below; `data-compact` marks
     the wider shapes for the stylesheet (≤767 keeps its own rules) */
  const upright = useMediaQuery(UPRIGHT)
  const compact = !popup && (mobile || (compactAt === 'upright' && upright))   // (the project page 2026-11-24) the popup shows every section
  const wideCompact = compact && !mobile
  const [infoOpen, setInfoOpen] = useState(false)   // (REG-366) the phone's details sheet
  const state = useSyncExternalStore(subscribe, read, serverSnapshot)
  const animate = useSyncExternalStore(subscribe, () => cached !== null, () => false)
  const expanded = popup || state === 'expanded'
  const toggle = () => write(expanded ? 'collapsed' : 'expanded')
  /** A strip glyph: expand, open that section, and land on it (the checklist's "opens ON that row"). */
  const reveal = (section: string | null) => {
    if (section) setFlagPref(`om.detail.section.${slug(section)}`, true)
    write('expanded')
    requestAnimationFrame(() => {
      const el = section ? document.getElementById(sectionId(section)) : null
      el?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
    })
  }

  /* ── the sections, once — the column (≥768) and the phone's details sheet draw the same (the calm UI build 2026-10-27: they had drifted —
     the sheet's Lead info had no NRIC, Customer ID or Portal) ── */
  const membersSection = (
    <Section title="Members" storeKey="Collaborators" link={assignees.length ? { label: 'Add', onClick: (el) => { setMenuFor(null); onAssign(el) }, kb: 'assign' } : undefined}>
      {/* the members themselves, full width — a "Members" key beside them repeated the section's title; the first is the Owner, said in its row */}
      {assignees.length ? (
        <div className={`${styles.assignees} ${styles.memberList}`} data-testid="info-members">
          {assignees.map((m) => (
            <div key={m.id} className={styles.assignee}>
              <Avatar name={m.name} color={m.color} size={20} tooltip={false} />
              <span className={styles.assigneeName}>
                <span data-testid={m === first ? 'info-owner' : undefined}>{m.isYou ? `${m.name} (you)` : m.name}</span>
                {m === first ? <span className={styles.ownerMark} data-testid="info-owner-mark">{' · Lead'}</span> : null}
              </span>
              {/* (the calm lead Overview 2026-11-21) at a desk the ⋮ waits for the row's pointer, its keyboard focus or its open menu
                  (info-column.module.css `.memberMore`); touch keeps it at rest */}
              <Tooltip label="Member actions">
                <button type="button" className={`${styles.iconBtn} ${styles.memberMore}`} aria-label={`Actions for ${m.name}`} data-open={memberMenuOpen && menuFor === m.id ? '' : undefined}
                        onClick={(e) => { setMenuFor(memberMenuOpen && menuFor === m.id ? null : m.id); onAssigneeMenu(e.currentTarget, m) }}>
                  <Icon name="more_vert" size={20} weight={300} />
                </button>
              </Tooltip>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.memberList}><LinkButton label="Assign members" onClick={onAssign} kb="assign" /></div>
      )}
      {teamChatRow || clientChatRow ? <KVList>{teamChatRow}{clientChatRow}</KVList> : null}
    </Section>
  )
  /* (the calm UI build 2026-10-27 — audit 2-02 · 2-03) NRIC / FIN and Customer ID moved to Other info (most leads never have them); the budget in the
     record's one money format. (the restore 2026-10-31 — R-45) the Stage row is back at the head of Lead info. */
  const leadRows: InfoRow[] = [
    { k: 'Stage', value: stageLabel(lead.stage) },
    { k: 'Source', value: has(lead.source) ? sourceWords(lead.source) : null, field: 'source' },
    { k: 'Budget', value: lead.budgetMinor > 0 ? moneyCard(lead.budgetMinor) : null, field: 'budget' },
    { k: 'Created', value: day(lead.createdAt) },   /* (the calm lead Overview 2026-11-21) "13 Nov" this year */
    ...(commercial ? [
      { k: 'Company', value: has(lead.companyName) ? lead.companyName! : null, field: 'companyName' as const, testId: 'lead-company' },
      { k: 'UEN', value: has(lead.companyUen) ? lead.companyUen! : null, field: 'companyName' as const },
    ] : []),
    { k: 'Second client', value: secondRow, optional: true },
    /* (REG-609, parity Q-22 · Projects r4a) the client's access, in the Client access panel's words — the conversation moved to Members' "Client chat" */
    { k: 'Portal', value: portal?.withdrawnAt ? `Withdrawn ${day(portal.withdrawnAt)}` : portal?.lastOpenedAt ? `Opened ${day(portal.lastOpenedAt)}` : portal?.invitedAt ? `Invited ${day(portal.invitedAt)}` : null },
  ]
  const propertyRows: InfoRow[] = [
    { k: 'Type', value: has(lead.propertyType) ? lead.propertyType : null, field: 'propertyType' },
    { k: 'District', value: has(lead.area) ? lead.area! : null, field: 'district' },   /* (REG-607, parity Q-12) */
    { k: 'Condition', value: has(lead.condition) ? conditionLabel(lead.condition) : null, field: 'condition' },
    { k: 'Style', value: has(lead.style) ? lead.style! : null, field: 'style' },
    /* (the consistency round 2026-11-25, A4-18) while the home has rooms, Measurements below says their floor total ("6 rooms · 1,227 ft²") — Area size
       steps aside so the figure is said once, in one unit spelling; with no rooms it reads as ever */
    ...(home?.rooms.length ? [] : [{ k: 'Area size (sq ft)', value: lead.areaSqft != null ? groupDigits(String(lead.areaSqft)) : null, field: 'areaSize' as const }]),
    /* (UAT round 2026-11-01, wave B — item 2) the home's rooms — the Area size above is their floor total while there are any (his answer b) */
    { k: 'Measurements', value: home?.rooms.length ? <HomeRooms home={home} /> : null, optional: true },
    { k: 'Key collection', value: has(lead.keyCollection) ? lead.keyCollection! : null, field: 'keyCollection' },
    { k: 'Property address', value: has(lead.propertyAddress) ? lead.propertyAddress! : null, field: 'propertyAddress' },
  ]
  const nricValue = lead.icNumber ? (
    <span className={styles.text} data-testid="lead-nric">
      {nricShown ? lead.icNumber : maskNric(lead.icNumber)}
      {mayShowNric && !nricShown ? <>{' '}<button type="button" className={styles.headLink} aria-label="Show NRIC / FIN" onClick={() => setNricShownFor(lead.id)}>Show</button></> : null}
    </span>
  ) : null
  const otherRows: InfoRow[] = [
    /* (the project page 2026-11-24, P5) the project's scope, moved in from Project info — the popup's one project row */
    ...(popup && project ? [{ k: 'Scope', value: project.scope ?? null, field: 'project' as const, testId: 'info-project-scope' }] : []),
    /* "Remarks" (user 2026-08-31) — the mock types "Notes", which collided with the Notes tab, a different record entirely. */
    { k: 'Remarks', value: has(lead.notes) ? partnerText(lead.notes!) : null, field: 'notes' },
    /* (REG-607, parity Q-35) 1.0's client IC and customer reference, printed on the quotes — (S05) a commercial lead's IC steps back for the UEN */
    ...(commercial && !lead.icNumber ? [] : [{ k: 'NRIC / FIN', value: nricValue, field: 'nric' as const }]),
    { k: 'Client ID', value: has(lead.customerId) ? lead.customerId! : null, field: 'customerId' },
  ]
  const sections = (
    <>
      {membersSection}
      <div className={styles.rule} />
      {popup ? null : <>
      {projectSection ?? (
        <Section title="Lead info">
          <KVList>{rowsOf(leadRows)}</KVList>
        </Section>
      )}
      <div className={styles.rule} />
      </>}
      <Section title="Property info">
        <KVList gap={16}>{rowsOf(propertyRows)}</KVList>
      </Section>
      <div className={styles.rule} />
      <Section title="Other info">
        <KVList>{rowsOf(otherRows)}</KVList>
      </Section>
      {customSection}
    </>
  )

  if (!expanded && !compact) {
    return (
      <aside className={styles.column} aria-label={project ? 'Project info' : 'Lead info'} data-state="collapsed" data-animate={animate || undefined}>
        <Tooltip label={`Expand ${noun} details`} side="right">
          <button type="button" className={styles.stripToggle} aria-label={`Expand ${noun} details`} aria-expanded={false} onClick={toggle}>
            <Icon name="left_panel_open" size={20} weight={300} />
          </button>
        </Tooltip>
        <div className={styles.divider} />
        <div className={styles.glyphs}>
          {blocks.filter((b) => b.section !== 'Custom fields' || customFields.length > 0).map((b) => (
            <Tooltip key={b.label} label={b.label} side="right">
              <button type="button" className={styles.glyph} aria-label={b.label} onClick={() => reveal(b.section)}>
                <Icon name={b.icon} size={24} weight={300} />
              </button>
            </Tooltip>
          ))}
        </div>
      </aside>
    )
  }

  const toggleLabel = expanded ? `Collapse ${noun} details` : `Expand ${noun} details`
  const Frame = popup ? 'div' : 'aside'
  return (
    <Frame className={popup ? styles.popup : styles.column} aria-label={popup ? undefined : project ? 'Project info' : 'Lead info'} data-state={popup ? undefined : expanded ? 'expanded' : 'collapsed'} data-animate={!popup && animate ? '' : undefined} data-compact={wideCompact ? '' : undefined} data-testid={popup ? 'client-details-body' : undefined}>
      {/* Identity block (858:24788): name row · phone · email · address, 4 apart */}
      <div className={styles.identity}>
        <div className={styles.nameRow}>
          <p className={styles.name}>{lead.name}</p>
          {popup ? null : <span className={styles.nameActions}>
            <Tooltip label={project ? 'Edit details' : 'Edit lead'} shortcut="edit">
              <button type="button" className={styles.iconBtn} aria-label={project ? 'Edit details' : 'Edit lead'} data-kb="edit" onClick={onEdit}>
                <Icon name="edit" size={20} weight={300} />
              </button>
            </Tooltip>
            {/* (REG-304) The column's own toggle beside the pencil — the panel glyph, ≥768 only. (REG-366) A phone
                does not fold the sections under this block any more: it opens them in a sheet from a named button
                under the identity, so the bare chevron whose destination nobody could guess is gone. */}
            {compact ? null : (
              <Tooltip label={toggleLabel}>
                <button type="button" className={styles.iconBtn} aria-label={toggleLabel} aria-expanded={expanded} onClick={toggle}>
                  <Icon name="left_panel_close" size={20} weight={300} />
                </button>
              </Tooltip>
            )}
          </span>}
        </div>
        <div className={styles.contact}>
          <ContactPhone phone={lead.phone} touch={touch} onCopy={() => onCopy('phone', lead.phone)} onWhatsApp={onWhatsApp} />
          {lead.email ? (
            <div className={styles.contactRow}>
              {/* (pending modules S46C · H4 — 1.0's drawer: the email was a mailto: link on every screen) a desk has mail too, so the email writes
                  to the client at every width; Copy stays beside it. (The number keeps REG-746's rule: it dials on a touch screen, a mouse copies.) */}
              <a className={`${styles.contactText} ${styles.mailLink}`} href={`mailto:${lead.email}`} aria-label={`Email ${lead.email}`} data-testid="lead-email-link">{lead.email}</a>
              <Tooltip label="Copy email">
                <button type="button" className={styles.iconBtn} data-size="16" aria-label="Copy email"
                        onClick={() => onCopy('email', lead.email!)}>
                  <Icon name="content_copy" size={16} weight={300} />
                </button>
              </Tooltip>
            </div>
          ) : null}
          {lead.leadAddress ? (
            <div className={styles.contactRow}>
              <span className={styles.contactText}>{lead.leadAddress}</span>
              <Tooltip label="Get directions">
                <button type="button" className={styles.iconBtn} aria-label="Get directions" onClick={onDirections}>
                  <Icon name="directions" size={20} weight={300} />
                </button>
              </Tooltip>
            </div>
          ) : null}
        </div>
      </div>

      {/* (REG-366) On a phone the sections live in the details sheet below, never inline. */}
      {expanded && !compact ? (<>
      <div className={styles.rule} />
      {sections}
      </>) : null}

      {/* (REG-366, user 2026-09-06) The phone's way into the record's details: a named secondary button under the identity block, opening the
          SAME sections in a bottom sheet (REG-353). (the calm UI build 2026-10-27 — W-013) "View details" — the page calls her a lead. */}
      {compact ? (
        <>
          <div className={styles.viewInfo}>
            <Button variant="secondary" appearance="outlined" onPress={() => setInfoOpen(true)}>View details</Button>
          </div>
          <Sheet open={infoOpen} onClose={() => setInfoOpen(false)} title={project ? 'Project details' : 'Lead details'} bodyClassName={styles.infoSheet}>
            {sections}
          </Sheet>
        </>
      ) : null}
    </Frame>
  )
}

/**
 * The identity block's phone row (858:24788): the number (eight unbroken digits, REG-162 — a tel: link on a touch screen, REG-746), Copy and
 * WhatsApp. (the project page 2026-11-24, P5) One piece, so the project's header draws the client's number with the column's own row — the same
 * glyphs, sizes, tooltips and presses — beside its chips (`testId` names that copy).
 */
export function ContactPhone({ phone, touch, onCopy, onWhatsApp, testId, chip = false }: { phone: string; touch: boolean; onCopy: () => void; onWhatsApp: () => void; testId?: string
  /** (the standard page 2026-11-25 — REG-6496, Vicky: "why is the phone number not a tag? It looks odd next to a tag component without a tag" — his
      pick "Chip plus the two icons") the number as the lead header's own chip (`MetaChip kind="fact" icon="call"`), Copy and WhatsApp after it — a
      project's header, beside its other chips; the info column keeps its row of words */
  chip?: boolean }) {
  if (chip) {
    /* (REG-7083, Vicky 2026-11-27: "copy and whatsapp icons needs to be inside the phone number") Copy and WhatsApp inside the chip's stroke
       (`MetaChip end`); on a touch screen the number is the call — a link can't hold the two buttons, so it takes the chip's start (its target
       reaches over the call glyph) and the buttons keep theirs */
    const digits = phoneDigits(phone)
    return (
      <div className={`${styles.contactRow} ${styles.chipRow}`} data-testid={testId}>
        <MetaChip kind="fact" icon="call" end={(
          <>
            <Tooltip label="Copy phone number">
              <button type="button" className={`${styles.iconBtn} ${styles.inChip}`} data-size="16" data-at="start" aria-label="Copy phone number" onClick={onCopy}>
                <Icon name="content_copy" size={14} weight={300} />
              </button>
            </Tooltip>
            <Tooltip label="Open WhatsApp">
              <button type="button" className={`${styles.iconBtn} ${styles.inChip}`} data-size="16" data-at="end" aria-label="Open WhatsApp" onClick={onWhatsApp}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma-assets/whatsapp-grey.svg" width={12} height={12} alt="" className={styles.whatsapp} />
              </button>
            </Tooltip>
          </>
        )}>
          {/* eight unbroken digits (REG-162) */}
          {touch && digits ? <a className={styles.chipCall} href={`tel:+65${digits}`} aria-label={`Call ${phoneLocal(phone)}`}>{phoneLocal(phone)}</a> : phoneLocal(phone)}
        </MetaChip>
      </div>
    )
  }
  return (
    <div className={styles.contactRow} data-testid={testId}>
      {/* eight unbroken digits (REG-162) */}
      {touch && phoneDigits(phone)
        ? <a className={`${styles.contactText} ${styles.callLink}`} href={`tel:+65${phoneDigits(phone)}`} aria-label={`Call ${phoneLocal(phone)}`}>{phoneLocal(phone)}</a>
        : <span className={styles.contactText}>{phoneLocal(phone)}</span>}
      <Tooltip label="Copy phone number">
        <button type="button" className={styles.iconBtn} data-size="16" aria-label="Copy phone number" onClick={onCopy}>
          <Icon name="content_copy" size={16} weight={300} />
        </button>
      </Tooltip>
      <Tooltip label="Open WhatsApp">
        <button type="button" className={styles.iconBtn} data-size="16" aria-label="Open WhatsApp" onClick={onWhatsApp}>
          {/* WhatsApp Shape=Default Color=Grey, 14×14 inside the 16 slot (858:24788) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma-assets/whatsapp-grey.svg" width={14} height={14} alt="" className={styles.whatsapp} />
        </button>
      </Tooltip>
    </div>
  )
}

/* ── Section: 20px head (title · optional link · chevron), body hidden while collapsed (858:25171) ───────────── */
function Section({ title, storeKey, link, children }: {
  title: string
  /** (the calm UI build 2026-10-27) the section's remembered fold and anchor when its title changed ("Members" keeps "Collaborators"'s) */
  storeKey?: string
  /** `kb` (REG-713): the key that presses the link — 'assign' for A on a lead */
  link?: { label: string; onClick: (anchor: HTMLElement) => void; kb?: string }
  children: ReactNode
}) {
  // Collapsed sections are remembered per browser, like the listing's table/kanban choice (lib/prefs.ts).
  const key = storeKey ?? title
  const [open, setOpen] = useFlagPref(`om.detail.section.${slug(key)}`, true)
  const blockIcon = [...BLOCKS, PROJECT_INFO].find((b) => b.section === key)?.icon
  const bodyId = useId()
  return (
    <section id={sectionId(key)} className={styles.section} aria-label={title}>
      <div className={styles.sectionHead}>
        {/* (REG-342, user 2026-09-04) The expanded block carries the same glyph its collapsed strip tile shows. */}
        {blockIcon ? <Icon name={blockIcon} size={20} weight={300} className={styles.sectionIcon} /> : null}
        <h2 className={styles.sectionTitle}>{title}</h2>
        {link ? (
          <button type="button" className={styles.headLink} data-kb={link.kb} onClick={(e) => link.onClick(e.currentTarget)}>{link.label}</button>
        ) : null}
        <Tooltip label={open ? 'Collapse' : 'Expand'}>
          <button type="button" className={styles.iconBtn} aria-label={`${open ? 'Collapse' : 'Expand'} ${title}`}
                  aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} size={20} weight={300} />
          </button>
        </Tooltip>
      </div>
      {open ? <div id={bodyId} className={styles.sectionBody}>{children}</div> : null}
    </section>
  )
}

/* ── Key/value list: keys 120 fixed · values fill · column gap 12 (16 in Property info) · rows 20 tall, 16 apart ── */
function KVList({ gap = 12, children }: { gap?: 12 | 16; children: ReactNode }) {
  return <dl className={styles.kv} data-gap={gap}>{children}</dl>
}

function Row({ k, text, children, testId }: { k: string; text?: string; children?: ReactNode; /** (parity P-01) the project's own rows */ testId?: string }) {
  return (
    <>
      <dt className={styles.key}>{k}</dt>
      <dd className={styles.value} data-testid={testId}>{text != null ? <span className={styles.text}>{text}</span> : children}</dd>
    </>
  )
}

/** "Assign members ›" / "Add ›" — 14/600 primary + keyboard_arrow_right 20 Regular, 4 apart (CellDataGroup link).
 *  (REG-729) Its look is the house text link (info-column.module.css .link composes components/om/text-link.module.css). */
function LinkButton({ label, onClick, kb }: { label: string; onClick: (anchor: HTMLElement) => void; kb?: string }) {
  return (
    <button type="button" className={styles.link} data-kb={kb} onClick={(e) => onClick(e.currentTarget)}>
      {label}
      <Icon name="keyboard_arrow_right" size={20} weight={400} />
    </button>
  )
}
