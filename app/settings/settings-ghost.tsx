'use client'

import { Fragment, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { Bone } from '@/components/shell/skeleton'
import { GhostChips, GhostField, GhostTextButton, Line, Slot, Words, labelled, phoneOnly } from '@/components/shell/ghost-kit'
import { CompanyGhostFrame } from '@/components/company/company-ghost-frame'
import { MODULE_LINKS, moduleLabel, parseSettingsModule, type ModuleLink, type SettingsModule } from '@/lib/settings/modules'   // (One Settings 2026-11-27) one name per module
import { settingsRowOfModule } from '@/lib/company/sections'   // (One Settings 2026-11-27) the open module's row
import { SettingsListPageGhost, useHasSettingsList } from '@/components/company/settings-list'
import { DEFAULT_LEAD_SOURCES, DEFAULT_LEAD_VISIBILITY, DEFAULT_QUOTE_APPROVAL, DEFAULT_QUOTE_RULES, DEFAULT_TEMPLATE_APPROVAL, LEAD_VISIBILITY_OPTIONS, QUOTE_APPROVAL_OPTIONS, QUOTE_APPROVER_OPTIONS, SEND_CHECKS_WORDS, HOLD_DOWNLOADS_WORDS, STAGE_MOVEMENT_OPTIONS, TEMPLATE_APPROVAL_OPTIONS, visibilityHelp, VISIBILITY_POINTER } from '@/lib/settings/types'
import {
  APPROVAL_RULES, AREAS_CARD, NO_MOBILE, COST_APPROVALS_WORDS, DOCUMENT_NUMBERS_HELP, FEE_FIRST_WORDS, STOP_WHEN_CLOSED, FINANCE_GROUP_LABELS, VO_BILLING_WORDS, HOW_LEADS_MOVE_NOTE, INVOICES_HELP,
  INVOICE_APPROVAL_POINTER, LEAD_SOURCES_HELP, LEAD_STAGES_HELP, NOTIFICATIONS_HELP, OWNER_APPROVALS_HELP, OWNER_APPROVALS_TITLE, PROJECTS_MONEY_POINTER, PROJECTS_VISIBILITY_POINTER, ROLES_TITLE, WORDING_WORDS,
  PAYMENT_TERMS_HELPER, PROJECT_NUMBERS_HELP, PROJECT_NUMBER_HELPERS, STAGE_ASK_WORDS, STAGE_RECORDS, STUDIO_STAGE_RECORD, STUDIO_STAGES_LINE, UNTOUCHED_HELP, UPDATE_REVIEW_WORDS, WHO_MAY_HELP, WHO_SEES_LEADS_MORE,
  financeModuleHelp, leadsModuleHelp, linkedText, MENU_CARDS, MENU_DOOR, dashboardSwitchLine, menuModuleHelp, projectsModuleHelp, quotesModuleHelp, studioHelp, type Linked,
  MEETINGS_WORDS, MEETING_CARDS, checklistWordsLine, meetingsModuleHelp, weightsTotalLine,
} from '@/lib/settings/copy'
import { AIMS, DIMENSIONS, FEATURES } from '@/lib/meetings/model'   // (pending modules S23) the Meetings module's rows and fields
import { categoryLabel, checklistFor } from '@/lib/meetings/checklists'
import meetingsCard from './meetings-settings.module.css'
import { AREA_LABEL, REACH_LABEL, ROLE_COLUMNS, RULE_PLACES, permissionGroups, permissionRows } from '@/lib/settings/permissions'
import { NEW_ROLE, ROLES_EDIT_HELP } from '@/lib/settings/role-editor'   // (the pending calls build 2026-11-03, p1-b1)
import { INACTIVE_STAGES } from '@/lib/leads/enums'
import { isStudioStage, journeyOf } from '@/lib/leads/journey'   // (lead stages 2026-11-04)
import { useJourney } from '@/components/leads/journey-context'
import { DEFAULT_PROPERTY_TYPES, propertyTypesHelp, PROPERTY_TYPES_TITLE } from '@/lib/leads/property-types'   // (UAT round 2026-11-02, row 655)
import { CHANNELS } from '@/lib/notifications/model'
import { EVENT_AREAS, NO_MOBILE_PREFIX } from '@/lib/notifications/areas'   // (REG-7443) the page's rows · (REG-7466) the WhatsApp line's count
import { inStudioWords } from '@/lib/menu/words'   // (Call it…, REG-5469) the rows' words, as the page says them
import { DOCS, TICKET_DOC } from '@/lib/settings/document-numbers'
import { ACCOUNTING, MARKETING, opensPath } from '@/lib/settings/roles'
import styles from './settings.module.css'
import { RELATED_WORDS, YOURS_LINE } from './module-head'
import { FOLD_WORDS, FoldWordsGhost, firstSentence, foldClass } from '@/components/om/phone-fold'   // (the phone pass 2026-11-29 — REG-7380) the head's phone fold   // (pending modules S46C · M2) · (One Settings 2026-11-27 — C9) Related:
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382)
import choice from '@/components/om/choice-card.module.css'
import updateReview from '@/components/projects/updates/update-review-setting.module.css'
import own from './studio-settings.module.css'   // (parity P-38) Who may do what's group bands
import docs from './document-numbers.module.css'   // (simplify S-15) Finance's Document numbers rows
import stagesCard from './lead-stages-card.module.css'   // (pending modules S05) Lead stages
import { useSeedFlag, useSeedFlags, useSeedStudio, useViewerShape } from '@/lib/ghost-shape'   // (parity map, FB-114) · (pending modules S31) the studio's name, a studio of one
import { SETUP_GROUPS, SETUP_ITEMS } from '@/lib/studio-setup/model'   // (pending modules S08)
import ov from '@/components/projects/project-overview.module.css'
import menuCss from './menu-settings.module.css'   // (the menu, 2026-11-19 — REG-5460…)
import { leadTabRows, projectTabRows } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import { MENU_ROLE_ROWS, PLACES, ROLE_PLURAL, TICKED_ROLES, currentMenu, inStudioMenu, isLineKey, menuHome, projectPageOf } from '@/lib/menu/model'
import setupCard from './studio-setup-card.module.css'
import note from '@/components/company/read-only-note.module.css'   // (pending modules S14) the read-only line
import costCard from './cost-visibility-card.module.css'   // (pending modules S41b-1)
import { COST_ROLES, COST_ROLE_HELP, MARKETING_COST_HELP, COST_VISIBILITY_HELP, COST_VISIBILITY_RULE } from '@/lib/settings/cost-visibility'
import { isPartner } from '@/lib/studios/partner-words'

/**
 * (REG-708) Settings' ghost, per module: the frame (Settings and its modules' strip, as CompanyShell draws it), then the open module
 * (`?section=`, read here as the page reads it) — its head in its own words with the Company pages it keeps its records in, and its first
 * cards: Roles & access's Who sees leads and Who may do what (one-home N-06: its Team and entities cards went to Company), Lead management's
 * Lead stages (pending modules S05), Untouched leads and Lead sources, Quotes & pricing's two approvals, Notifications' event table.
 * (simplify S-15 · S-20) Projects opens on What waits for an Owner or an Admin, then Project numbers; Finance on Document numbers, then Money
 * in's Invoices. The route's `loading.tsx` and the page's PageReveal draw the same one. The studio's name in a help line is the demo's.
 * (pending modules S17 — consistency leftovers) Every sentence the page always prints is the page's own, read from lib/settings/copy.ts (and the
 * rows' own lists — the roles' rules, the stages, the documents, the events), so it wraps in the ghost where it wraps on the page at every
 * width; a phone's labelled cells take their names' room (`labelled`), the head's links are the buttons they stand for (`GhostTextButton`).
 */
/* (the restore 2026-10-31, R-292…R-295) a module's head is its title, its help, the *Kept in Company:* links, the Your profile line and, for a
   module that sets them, its pointers — as ModuleHead draws them again; (the calm UI build, 5-05) Notifications' head keeps its Sent messages door */
type Head = { title: string; help: string; pointers?: readonly (string | Linked)[]; nested?: boolean; door?: string; /** (the menu, 2026-11-19) a help line right under the help — Roles & access' door to Settings › Menu */ under?: string; /** (round 19, ST-17) the head keeps its door to the member's own notifications (ModuleHead `yoursHash`) */ yours?: boolean }
/* (pending modules S31) the open studio's name, as the help lines print it (the app shell's seed — the demo's "Demo Studio" in its base) */
const headsFor = (STUDIO: string): Record<SettingsModule, Head> => ({
  studio: { title: 'Roles & access', help: studioHelp(STUDIO), under: linkedText(MENU_DOOR) },   /* (one-home N-06) · (pending modules S14) the module's name and help */
  menu: { title: 'Menu', help: menuModuleHelp(STUDIO) },   /* (the menu, 2026-11-19 — REG-5460…) */
  /* (pending modules S14) the pointer to Who sees leads' one home — the page sets it under the head, in the head's own block */
  leads: { title: 'Lead management', help: leadsModuleHelp(STUDIO), nested: true, pointers: [`${VISIBILITY_POINTER} Roles & access › Who sees leads.`] },
  meetings: { title: 'Meetings', help: meetingsModuleHelp(STUDIO) },   /* (pending modules S23) */
  /* (REG-921) · (parity P-38) the Who sees leads pointer · (simplify S-15) the door to Finance */
  projects: { title: moduleLabel('projects'), help: projectsModuleHelp(STUDIO), nested: true, pointers: [PROJECTS_VISIBILITY_POINTER, PROJECTS_MONEY_POINTER] },
  quotes: { title: moduleLabel('quotes'), help: quotesModuleHelp(STUDIO) },
  /* (gaps build F1) · (simplify S-15) where how a client pays is kept */
  finance: { title: moduleLabel('finance'), help: financeModuleHelp(STUDIO), nested: true },   /* (round 19, ST-17) its fourth line is each door's hover words now — (r19 regression 2026-12-03, a bug fix) still nested: the page wraps its ModuleHead in a sectionHead (finance-settings.tsx), so dropping `nested` with the pointer lifted every block 56 */
  notifications: { title: 'Studio notifications', help: NOTIFICATIONS_HELP, door: WORDING_WORDS.sent, yours: true },
})
/** (the phone pass 2026-11-29 — REG-7380) the card helps the page folds on a phone (FoldText) — the ghost folds the same ones */
const FOLDED_HELPS = new Set<string>([LEAD_STAGES_HELP, COST_VISIBILITY_HELP, ...[true, false].map((p) => `${visibilityHelp(p)}${linkedText(WHO_SEES_LEADS_MORE)}`)])   // (round 18 lane F, REG-7980) a partner's and a non-partner's
const said = (t: string | Linked) => (typeof t === 'string' ? t : linkedText(t))
/** (One Settings 2026-11-27) The header's title is the row's name in Settings' list — each one's bar as wide as it reads in the header's type
    (heading/h3, measured at 1440). */
const ROW_TITLE_W: Record<string, number> = { roles: 146, menu: 55, leads: 181, meetings: 92, quotes: 113, projects: 123, finance: 131, notifications: 191 }

function Setting({ title, help, children, action, fold }: { title: string; help: string; children: ReactNode; action?: number; /** (the sales demo 2026-11-30, F10) a card that folds, as the page draws it: its head with the chevron, open or shut */ fold?: 'open' | 'shut' }) {
  const head = <div className={styles.settingHead}>{fold
    ? <span className={styles.settingTitle}><span className={styles.foldTitle}><span className={styles.foldChevron} data-open={fold === 'open' ? 'true' : 'false'}><Bone w={16} h={16} r={4} /></span><Words>{title}</Words></span></span>
    : <Words className={styles.settingTitle}>{title}</Words>}{FOLDED_HELPS.has(help) ? <FoldWordsGhost className={styles.settingHelp} text={help} /> : <Words className={styles.settingHelp}>{help}</Words>}</div>
  return (
    <div className={styles.setting} {...(fold ? { 'data-fold-card': '', ...(fold === 'open' ? { 'data-open': '' } : {}) } : {})}>
      {action ? <div className={styles.settingHeadRow}>{head}<Slot kind="btn" w={action} /></div> : head}
      {children}
    </div>
  )
}

const Choices = ({ options }: { options: readonly { title: string; help: string }[] }) => (
  <div className={styles.choices}>
    {options.map((o) => (
      <div key={o.title} className={choice.card}>
        <span className={choice.text}><Words className={choice.title}>{o.title}</Words><Words className={choice.help}>{o.help}</Words></span>
        <Bone w={20} h={20} r="50%" />
      </div>
    ))}
  </div>
)

/** (pending modules S17) A switch row as the page sets it — the switch, then its words (the label, and its help after a ·) — in its own class. */
const SwitchWords = ({ label, help, className }: { label: string; help?: string; className?: string }) => (
  <span className={className ? `${styles.switchRow} ${className}` : styles.switchRow}><Slot kind="switch" /><span><Words>{label}</Words>{help ? <>{' '}<Words className={styles.settingHelp}>{help}</Words></> : null}</span></span>
)

/** (pending modules S17) A card table's row name: its glyph (when it has one), the name over its help. */
const EventName = ({ icon = true, label, help, inset }: { icon?: boolean; label: string; help?: string; /** (the project page 2026-11-24) set in, as a tab's view row */ inset?: string }) => (
  <span className={styles.eventName}>{icon ? <Bone w={20} h={20} r={4} /> : null}<span className={inset}><Words>{label}</Words>{help ? <Words className={styles.eventHelp}>{help}</Words> : null}</span></span>
)

/** (pending modules S08) Set up your studio, as the card draws it for a studio that has not started: its head with the count and Hide, the two
    groups' captions, each step's row (the circle, its name, what it is for, the page it opens), and what is already set. */
function SetupGhost() {
  const solo = useSeedFlag('studio.solo', false)   // (pending modules S31) a studio of one is never asked for a team
  return (
    <div className={styles.setting}>
      <div className={styles.settingHeadRow}>
        <div className={styles.settingHead}><Words className={styles.settingTitle}>Set up your studio</Words><Words className={styles.settingHelp}>What your quotes, invoices and contracts need, and the page that keeps each. A step ticks itself once its page has it.</Words></div>
        <span className={setupCard.headEnd}><Line w={68} lh={20} h={10} /><Slot kind="btn" w={56} /></span>
      </div>
      <div className={`${ov.body} ${setupCard.list}`}>
        {SETUP_GROUPS.map((g) => (
          <Fragment key={g.key}>
            <div className={ov.groupLabel}><Words className={ov.groupText}>{g.label}</Words></div>
            <div className={ov.group}>
              {SETUP_ITEMS.filter((i) => i.group === g.key && (!solo || i.key !== 'team')).map((i) => (
                <div key={i.key} className={ov.row} data-two="" data-static="">
                  <Bone w={20} h={20} r="50%" />
                  <span className={ov.label}><span className={ov.two}><Words className={ov.name}>{i.label}</Words><Words className={ov.till}>{i.open}</Words></span></span>
                  <span className={ov.rowActions}><Slot kind="btn" w={Math.round((`Open ${i.home.page}`).length * 8.2)} /></span>
                </div>
              ))}
            </div>
          </Fragment>
        ))}
      </div>
      <Words className={`${styles.settingHelp} ${setupCard.foot}`}>{`Already set for you: invoices are numbered from INV-2026-0001, leads move one stage at a time and a Designer’s quote waits for an OK before it goes out. Change them under Finance rules, Lead management or ${moduleLabel('quotes')}.`}</Words>
    </div>
  )
}

/** The module's head as ModuleHead draws it: the title, the help, (the calm UI build) Notifications' Sent messages door, the read-only line for
    whoever may only read it, the *Kept in Company:* links (the buttons they are), the Your profile line; then, for a module that sets them under
    its head, the pointers — in the head's own block, as the page nests it. */
function ModuleHeadGhost({ head, links: all, readOnly }: { head: Head; links: readonly ModuleLink[]; readOnly: boolean }) {
  const opens = useOpens()   // (the consistency round 2026-11-25 — REG-6382) the doors the page draws: only where they open
  const links = all.filter((l) => opens(l.path))
  const [first, rest] = firstSentence(head.help)
  /* (the phone pass 2026-11-29 — REG-7380) the head as ModuleHead draws it now: on a phone the first sentence and *More*, the rest folded, the
     doors one row of chips; a desk the same lines as before (the wrappers are no boxes there) */
  const inner = (
    <div className={styles.sectionHead} data-module-head="" data-fold="shut">
      {/* (One Settings 2026-11-27 — C1) the module's title is the frame header's now — said once, so the head starts at its help */}
      <p className={styles.sectionHelp}><span className={styles.helpWhole}><Words>{head.help}</Words></span><span className={styles.helpSplit}><Words>{first}</Words>{rest ? <span className={styles.foldRest}><Words>{` ${rest}`}</Words></span> : null} <span className={foldClass.press}><Words>{FOLD_WORDS.more}</Words></span></span></p>
      <div className={styles.foldAfter}>
        {head.under ? <Words className={styles.settingHelp}>{head.under}</Words> : null}
        {head.door ? <Words className={styles.headDoor}>{head.door}</Words> : null}
        {head.yours ? <Words className={styles.foldYours}>{`${YOURS_LINE.words} ${YOURS_LINE.label}.`}</Words> : null}
      </div>
      {/* (pending modules S14 — found on the way) the one read-only line every module draws under its title for whoever may only read it
          (ModuleHead `readOnly`) — the ghost drew none, so a Designer's page moved down on reveal */}
      {readOnly ? <p className={note.note}><Bone w={20} h={20} r={4} /><Words>Only Owners and Admins change these.</Words></p> : null}
      <div className={styles.headDoors}>
        {links.length ? <div className={styles.moduleLinks}><Words className={styles.settingHelp}>{RELATED_WORDS}</Words>{links.map((l) => <GhostTextButton key={l.label} icon label={l.label} className={styles.doorGhost} />)}</div> : null}
        {/* (pending modules S46C · M2) the line every module draws for every role: where a member's own settings are */}
        {head.yours ? <div className={styles.moduleLinks}><Words className={styles.settingHelp}>{YOURS_LINE.words}</Words><GhostTextButton icon label={YOURS_LINE.label} className={styles.doorGhost} /></div> : null}
      </div>
    </div>
  )
  const pointers = (head.pointers ?? []).map((t) => <Words key={said(t)} className={styles.settingHelp}>{said(t)}</Words>)
  return head.nested ? <div className={styles.sectionHead}>{inner}{pointers}</div> : <>{inner}{pointers}</>
}

export function SettingsGhost() {
  const studioName = useSeedStudio()
  /* (parity map, FB-114) Settings opens on Finance for Accounting when the address names no module (app/settings/page.tsx) */
  const params = useSearchParams()
  const asked = params.get('section') ?? undefined
  const keeper = useViewerShape('role.accounting')
  /* (pending modules S08) Studio opens on Set up your studio while it shows for this Owner or Admin — or when ⌘K asked for it (`?setup=1`) */
  const setupFirst = useViewerShape('role.setup')
  const runs = useViewerShape('role.runs')
  /* (pending modules S06) Accounting's Settings is Finance alone — no module strip, and the Kept in Company links they open (Vendors · Commission) */
  /* (S44O — call C6) Marketing's Settings is Lead management alone — no strip, its one Kept in Company link (Integrations), theirs to change */
  const desk = useViewerShape('role.marketing')
  const open = keeper ? 'finance' : desk ? 'leads' : parseSettingsModule(asked)
  const links = MODULE_LINKS[open].filter((l) => (!keeper || (!l.path.startsWith('/settings') && opensPath(ACCOUNTING, l.path))) && (!desk || opensPath(MARKETING, l.path)))
  /* (One Settings 2026-11-27 — C1 · C3) no module strip: Settings' list beside the row (CompanyGhostFrame draws it, as CompanyShell does), the
     header the row's own name; a phone asked for Settings with no module draws the list as a page (`phonePage`, the width picks) */
  const row = settingsRowOfModule(open)
  const listed = useHasSettingsList()
  return (
    <CompanyGhostFrame title={ROW_TITLE_W[row.key] ?? 92} row={row.key} label="Loading settings" actions={open === 'finance' && runs ? [{ desk: 92 }, { desk: 62 }] : []}   /* (round 19, ST-18) Document numbers' one Discard · Save stands in the header */
                       phonePage={!asked && listed ? <SettingsListPageGhost from={!!params.get('from')} /> : undefined}>
      <section className={styles.panel}>
        <ModuleHeadGhost head={headsFor(studioName)[open]} links={links} readOnly={!runs && !desk} />
        {open === 'studio' && (setupFirst || (runs && params.get('setup') === '1')) ? <SetupGhost /> : null}
        {open === 'studio' ? <StudioCards /> : open === 'menu' ? <MenuCards runs={runs} /> : open === 'leads' ? <LeadsCards runs={runs || desk} /> : open === 'meetings' ? <MeetingsCards runs={runs} /> : open === 'projects' ? <ProjectsCards runs={runs} /> : open === 'finance' ? <FinanceCards runs={runs} keeper={keeper} /> : open === 'quotes' ? (
          <>
            <Setting fold="open" title="Quote approval" help="Whether a quote is reviewed inside the studio before it goes to the client. This sets the stages a quote moves through.">
              <Choices options={QUOTE_APPROVAL_OPTIONS} />
              {/* (UAT round 2026-11-01, item 7) Who approves, under Required (the studio's default) */}
              <div className={styles.switchGroup}><Words className={styles.reasonLabel}>{SEND_CHECKS_WORDS.approver}</Words><Choices options={QUOTE_APPROVER_OPTIONS} /></div>
              {/* (the pending calls build 2026-11-03, card c26) Downloads — the hold's switch, under Required */}
              <div className={styles.switchGroup}><Words className={styles.reasonLabel}>{HOLD_DOWNLOADS_WORDS.label}</Words><SwitchWords label={HOLD_DOWNLOADS_WORDS.title} help={`· ${HOLD_DOWNLOADS_WORDS.help}`} /></div>
            </Setting>
            <Setting fold="shut" title={SEND_CHECKS_WORDS.title} help={SEND_CHECKS_WORDS.help}>
              <div className={styles.gstRow}><GhostField say={SEND_CHECKS_WORDS.helper} />{runs ? <Slot kind="btn" w={72} /> : null}</div>
            </Setting>
            <Setting fold="shut" title="Template approval" help="Whether a designer’s quote template needs an Owner’s or Admin’s approval before the studio can use it. Applies to Settings › Templates.">
              <Choices options={TEMPLATE_APPROVAL_OPTIONS} />
            </Setting>
          </>
        ) : <NotificationsCards runs={runs} />}
      </section>
    </CompanyGhostFrame>
  )
}

/** (the menu, 2026-11-19 — REG-5460…) Settings › Menu: Home page (a row per role, the Dashboard's switch), then the menu's table — OpenMaison's
    menu, its places in order with their lines — beside See it as. The page's own words and rows. */
function MenuCards({ runs }: { runs: boolean }) {
  const s = currentMenu()   // (the menu default, 2026-11-23) the studio's own menu, as the page draws it — OpenMaison's for a new studio, the demo's Leads-first
  const page = projectPageOf(s)   // (the standard page 2026-11-25) its project page: the rows, the Overview's row, where a project opens
  return (
    <>
      <Setting title={MENU_CARDS.home.title} help={MENU_CARDS.home.help}>
        <div className={`${styles.eventTable} ${menuCss.homes}`}>
          <div className={`${styles.eventHead} ${menuCss.homeTrack}`}><Words>Role</Words><Words>Lands on</Words><Words>A lead opens on</Words><Words>A project opens on</Words></div>
          {(['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting'] as const).map((r) => (
            <div key={r} className={`${styles.eventRow} ${menuCss.homeTrack}`}>
              <EventName icon={false} label={`${ROLE_PLURAL[r]} · 1`} help={r === 'Marketing' ? 'From the pages their work opens' : r === 'Accounting' ? 'Set by OpenMaison: Accounting works in the books' : undefined} />
              {r === 'Accounting' ? <Words className={menuCss.fixedHome}>Dashboard</Words> : <GhostField say={Object.values(PLACES).find((p) => p.href === menuHome(r, s))?.label ?? 'Leads'} />}
              {r === 'Accounting' ? <Words className={menuCss.fixedHome}>—</Words> : <GhostField say="Overview" />}
              {r === 'Accounting' ? <Words className={menuCss.fixedHome}>Payments</Words> : r === 'Marketing' ? <Words className={menuCss.fixedHome}>—</Words> : <GhostField say={page === 'schedule' ? 'Schedule' : 'Overview'} />}
            </div>
          ))}
        </div>
        <SwitchWords label={MENU_CARDS.dashboard.label} help={`· ${dashboardSwitchLine(s.config.on.dashboard, s.facts.hasProject)}`} />
        {/* (the standard page 2026-11-25) Leads and Projects open on: Open ones · All */}
        <div className={styles.switchGroup}><Words className={styles.reasonLabel}>{MENU_CARDS.lists.label}</Words><GhostChips labels={[MENU_CARDS.lists.open, MENU_CARDS.lists.all]} /><Words className={styles.settingHelp}>{MENU_CARDS.lists.help}</Words></div>
      </Setting>
      <Setting title={MENU_CARDS.menu.title} help={MENU_CARDS.menu.help}>
        <div className={menuCss.layout}>
          <div className={menuCss.main}>
            {runs ? <div className={menuCss.bar}><GhostTextButton label="Add a line" icon /><GhostTextButton label="Put back OpenMaison’s menu" /></div> : null}
            <div className={`${styles.eventTable} ${menuCss.table}`}>
              <div className={`${styles.eventHead} ${menuCss.track}`}><Words>Place</Words><span className={styles.eventCol}><Words>Owners · 1</Words></span>{TICKED_ROLES.map((r) => <span key={r} className={styles.eventCol}><Words>{`${ROLE_PLURAL[r]} · 1`}</Words></span>)}<span /></div>
              <div className={menuCss.caption}><Words>Top of the menu</Words></div>
              {s.config.top.filter((k) => isLineKey(k) || !inStudioMenu(s, k)).map((k) => (   /* (REG-7084) the page lists those under "In the studio menu" */
                <div key={k} className={`${styles.eventRow} ${menuCss.track} ${isLineKey(k) ? menuCss.lineRow : ''}`}>
                  <span className={`${styles.eventName} ${menuCss.place}`}><Bone w={20} h={20} r={4} /><Bone w={20} h={20} r={4} /><Words>{isLineKey(k) ? 'Line' : PLACES[k].label}</Words></span>
                  {isLineKey(k) ? <span className={menuCss.lineFill} /> : <>{['Owners', ...TICKED_ROLES.map((r) => ROLE_PLURAL[r])].map((r) => <span key={r} {...labelled(styles.eventCol, r)}><Bone w={20} h={20} r={4} /></span>)}</>}
                  <span className={menuCss.actions}><Bone w={20} h={20} r={4} /></span>
                </div>
              ))}
            </div>
          </div>
          <div className={menuCss.preview}><Words className={menuCss.previewTitle}>{MENU_CARDS.preview.title}</Words><GhostChips labels={['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting']} /><div className={menuCss.rail} /></div>
        </div>
      </Setting>
      {/* (the menu's tabs, REG-5470) a project's tabs, then the lead's folded caption */}
      <Setting title={MENU_CARDS.tabs.title} help={MENU_CARDS.tabs.help}>
        {/* (the standard page 2026-11-25) A project's page: OpenMaison's standard · Schedule first */}
        {/* (the studio knobs 2026-11-27 — REG-7004) read only: the studio's page, its line, who sets it */}
        <div className={styles.reasonGroup}><Words className={styles.reasonLabel}>{MENU_CARDS.projectPage.label}</Words><span className={styles.eventName}><span><Words>{MENU_CARDS.projectPage[page].title}</Words><Words className={styles.eventHelp}>{MENU_CARDS.projectPage[page].help}</Words></span></span><Words className={styles.settingHelp}>{MENU_CARDS.projectPage.setBy}</Words></div>
        <div className={`${styles.eventTable} ${menuCss.table}`}>
          <div className={`${styles.eventHead} ${menuCss.tabTrack}`}><Words>Tab</Words>{['Owners · 1', ...TICKED_ROLES.map((r) => `${ROLE_PLURAL[r]} · 1`)].map((r) => <span key={r} className={styles.eventCol}><Words>{r}</Words></span>)}</div>
          <div className={menuCss.caption}><Words>A project’s tabs</Words></div>
          {/* (the project page 2026-11-24) Schedule first's rows: Schedule (always there) · To-dos (set in) · Payments · Files · Design · Client · Notes &
              logs — (the standard page 2026-11-25) the standard page's: Overview (always there) · To-dos · Schedule · Client · Design · Payments · Files & notes */}
          {page === 'standard' ? (
            <div className={`${styles.eventRow} ${menuCss.tabTrack}`}>
              <EventName icon={false} label="Overview" help="Always there" />
              {['Owners', ...TICKED_ROLES.map((r) => ROLE_PLURAL[r])].map((r) => <span key={r} {...labelled(styles.eventCol, r)}><Bone w={20} h={20} r={4} /></span>)}
            </div>
          ) : null}
          {projectTabRows(page).map((t) => (
            <div key={t.key} className={`${styles.eventRow} ${menuCss.tabTrack}`}>
              <EventName icon={false} label={t.label} inset={t.view ? menuCss.viewName : undefined} help={t.always ? (t.help ? `${t.help} · always there` : 'Always there') : t.help} />
              {['Owners', ...TICKED_ROLES.map((r) => ROLE_PLURAL[r])].map((r) => <span key={r} {...labelled(styles.eventCol, r)}><Bone w={20} h={20} r={4} /></span>)}
            </div>
          ))}
          <div className={menuCss.caption}><span className={own.fold}><Bone w={20} h={20} r={4} /><Words>A lead’s tabs</Words><Words className={own.count}>{`· ${leadTabRows().length + 1} tabs`}</Words></span></div>
        </div>
        <Words className={styles.settingHelp}>{MENU_CARDS.tabsFixed}</Words>
      </Setting>
      <Setting title={MENU_CARDS.reports.title} help={MENU_CARDS.reports.readHelp}>
        <div className={`${styles.eventTable} ${styles.roleTable} ${own.roles}`}>
          <div className={styles.eventHead}><Bone w={36} h={10} />{ROLE_COLUMNS.map((r) => <span key={r} className={styles.eventCol}><Words>{`${r} · 1`}</Words></span>)}</div>
          <div>
            {['See Reports › Leads', 'See the Workload view and Reports › Projects'].map((a) => (
              <div key={a} className={styles.eventRow}><EventName icon={false} label={a} />{ROLE_COLUMNS.map((r) => <span key={r} {...labelled(styles.eventCol, r)}><Bone w={20} h={20} r={4} /></span>)}</div>
            ))}
          </div>
        </div>
      </Setting>
    </>
  )
}

/** (pending modules S14) Roles & access: Who sees leads (its one home now), then Who may do what — every rule the app checks, grouped by area
    (parity P-38), each role's answer labelled in its row on a phone. The rows are the page's own (`permissionRows` at the studio's defaults). */
function StudioCards() {
  const owner = useViewerShape('role.owner')   // (pending modules S41b-1)
  const groups = permissionGroups(permissionRows({ visibility: DEFAULT_LEAD_VISIBILITY, quoteApproval: DEFAULT_QUOTE_APPROVAL, templateApproval: DEFAULT_TEMPLATE_APPROVAL, paymentLock: DEFAULT_QUOTE_RULES.paymentLock }).filter((r) => !(MENU_ROLE_ROWS as readonly string[]).includes(r.key)))   // the studio's defaults · (REG-5471) less the two rows on Settings › Menu
  return (
    <>
      <Setting title="Who sees leads" help={`${visibilityHelp(isPartner())}${linkedText(WHO_SEES_LEADS_MORE)}`}>
        <Choices options={LEAD_VISIBILITY_OPTIONS} />
      </Setting>
      {/* (pending modules S41b-1) Who sees costs and margins — the card table of roles, each with its switch; its rule line for anyone but an Owner */}
      <Setting title="Who sees costs and margins" help={COST_VISIBILITY_HELP}>
        {owner ? null : <p className={note.note}><Bone w={20} h={20} r={4} /><Words>{`${COST_VISIBILITY_RULE}.`}</Words></p>}
        <div className={`${styles.eventTable} ${costCard.table}`}>
          <div className={styles.eventHead}><Bone w={36} h={10} /><span className={styles.eventCol}><Words>Sees costs</Words></span></div>
          {(['Owner', ...COST_ROLES, 'Marketing'] as const).map((r) => (
            <div key={r} className={styles.eventRow}>
              <EventName icon={false} label={`${r === 'Accounting' || r === 'Marketing' ? r : `${r}s`} · 1`} help={r === 'Marketing' ? MARKETING_COST_HELP : COST_ROLE_HELP[r]} />   {/* (S44O — C6) Marketing's fixed row */}
              <span {...labelled(styles.eventCol, 'Sees costs')}><Slot kind="switch" /></span>
            </div>
          ))}
        </div>
      </Setting>
      {/* (the restore 2026-10-31, R-290) the roles' table on the page again — its title in the calm build's words, its areas by AREA_LABEL;
          (the pending calls build 2026-11-03, p1-b1 · c02-pages) an Owner's help and New role, Open all, and the areas folded but Studio */}
      <Setting title={ROLES_TITLE} help={linkedText(owner ? ROLES_EDIT_HELP : WHO_MAY_HELP)}>
        <div className={own.bar}>{owner ? <GhostTextButton label={NEW_ROLE} icon /> : <span />}<GhostTextButton label="Open all" /></div>
        <div className={own.scroll}>
        <div className={`${styles.eventTable} ${styles.roleTable} ${own.roles}`}>   {/* (parity map, FB-114) five roles, as the page */}
          {/* each role's head is its name and its count — in words, so a tablet's narrow column wraps it as the page's does — (One Settings landing
              2026-11-28, pm2-s17) on the page's own head class with the pencil an Owner's columns carry (every role but Owners, `menuFor`): Settings'
              list narrows the tracks, "Marketing · 1" and its pencil take two lines, and the ghost's head grows with it */}
          <div className={styles.eventHead}><Bone w={44} h={10} />{ROLE_COLUMNS.map((r) => <span key={r} className={`${styles.eventCol} ${own.colHead}`}><Words>{`${r} · 1`}</Words>{owner && r !== 'Owner' ? <Bone w={24} h={24} r={4} /> : null}</span>)}</div>
          {groups.map((g) => (
            <div key={g.area}>
              <div className={own.group}><span className={own.fold}><Bone w={20} h={20} r={4} /><Words>{AREA_LABEL[g.area]}</Words><Words className={own.count}>{`· ${g.rows.length} action${g.rows.length === 1 ? '' : 's'}`}</Words></span></div>
              {g.area === 'Studio' ? g.rows.map((row) => (
                <div key={row.key} className={styles.eventRow}>
                  <EventName icon={false} label={row.action} help={RULE_PLACES[row.key] ? `Set under ${RULE_PLACES[row.key]!.label}` : undefined} />
                  {ROLE_COLUMNS.map((r) => {
                    const reach = row.reach[r]
                    return (
                      <span key={r} {...labelled(styles.eventCol, r)}>
                        {reach === 'yes' ? <Bone w={20} h={20} r={4} /> : <Words className={reach === 'no' ? styles.reachNo : styles.reachText}>{reach === 'no' ? '—' : REACH_LABEL[reach]}</Words>}
                      </span>
                    )
                  })}
                </div>
              )) : null}
            </div>
          ))}
        </div>
        </div>
      </Setting>
    </>
  )
}

/** (pending modules S05) Lead management: Lead stages — the seven stages on the card table (what each keeps · its switch · the leads in it),
    then how leads move — Untouched leads, Lead sources. */
function LeadsCards({ runs }: { runs: boolean }) {
  const { custom } = useJourney()   // (lead stages 2026-11-04) the studio's own stages, from the shell — loader and page read the same list
  const own = custom.some((c) => !c.removedAt)
  const rows = [...journeyOf(custom), ...INACTIVE_STAGES]
  return (
    <>
      <Setting title="Lead stages" help={LEAD_STAGES_HELP}>
        {/* (S42 B-12) the card's own read-only line, for whoever may only read it — as the page draws it */}
        {runs ? null : <p className={note.note}><Bone w={20} h={20} r={4} /><Words>Only Owners and Admins change the lead settings.</Words></p>}
        {/* (lead stages 2026-11-04 — REG-4999) the studio's journey, as the card lists it: its own stages in place with their ⋮, the Add a stage
            row under the active ones for whoever may change them — the shell's journey, read here as the page reads it */}
        <div className={`${styles.eventTable} ${stagesCard.table}`} data-own={own || undefined}>
          <div className={`${styles.eventHead} ${stagesCard.row}`}><Bone w={40} h={10} /><Bone w={150} h={10} /><span className={stagesCard.countHead}><Bone w={64} h={10} /></span>{own ? <span className={stagesCard.menuHead} /> : null}</div>
          {rows.map((st) => {
            const ask = STAGE_ASK_WORDS[st]
            const studio = own && isStudioStage(st, custom)
            return (
              <Fragment key={st}>
                <div className={`${styles.eventRow} ${stagesCard.row}`} data-studio={studio ? '' : undefined}>
                  <span className={stagesCard.stage}><Bone w={8} h={8} r="50%" /><Words>{st}</Words></span>
                  <span className={stagesCard.keeps}><Words>{(studio ? STUDIO_STAGE_RECORD : STAGE_RECORDS[st]) ?? ''}</Words>{ask ? <SwitchWords className={stagesCard.ask} label={ask.label} help={`· ${ask.help}`} /> : null}</span>
                  <span className={stagesCard.count}><Line w={56} lh={20} h={12} /></span>
                  {own ? <span className={stagesCard.menuCell}>{studio && runs ? <Bone w={20} h={20} r={4} /> : null}</span> : null}
                </div>
                {st === 'Won' && runs ? (
                  <div className={`${styles.eventRow} ${stagesCard.row} ${stagesCard.addRow}`}>
                    <span className={stagesCard.addCell}><GhostTextButton icon label="Add a stage" /><Words className={styles.settingHelp}>{STUDIO_STAGES_LINE}</Words></span>
                  </div>
                ) : null}
              </Fragment>
            )
          })}
        </div>
        <div className={stagesCard.movement}>
          <Words className={styles.reasonLabel}>How leads move</Words>
          <Choices options={STAGE_MOVEMENT_OPTIONS} />
          <Words className={styles.settingHelp}>{HOW_LEADS_MOVE_NOTE}</Words>
        </div>
      </Setting>
      {/* (UX audit S9) the untouched-lead delay, moved here from Notifications */}
      <Setting title="Untouched leads" help={UNTOUCHED_HELP}>
        <div className={styles.numGrid}><GhostField /></div>
      </Setting>
      <Setting title="Lead sources" help={`${LEAD_SOURCES_HELP} Not set yet — these are the defaults.`}>   {/* the demo studio's sources are still the defaults · (the restore 2026-10-31, R-289) */}
        {/* (UAT round 2026-11-02, row 655) the defaults' own tokens, drawn in the page's token box (`tokenGhost`) — they wrap where the page's do
            (the 18 bars of guessed widths stood 10 taller, unseen until a card came after this one) */}
        <ul className={styles.trades}>{DEFAULT_LEAD_SOURCES.map((t) => <GhostToken key={t.name} name={t.name} />)}</ul>
        {/* (UAT round 2026-11-02, row 655) its Add row, for whoever changes the list — the card after it stands where the page's does */}
        {runs ? <div className={styles.addTrade}><GhostField /><Slot kind="btn" w={88} /></div> : null}
      </Setting>
      {/* (UAT round 2026-11-02, row 655) Property types, after Lead sources — the house list's 22 tokens in the defaults' words, the Add row with its Kind */}
      <Setting title={PROPERTY_TYPES_TITLE} help={`${propertyTypesHelp()} Not set yet — these are the defaults.`}>
        <ul className={styles.trades}>{DEFAULT_PROPERTY_TYPES.map((t) => <GhostToken key={t.name} name={t.kind === 'commercial' ? `${t.name} · Commercial` : t.name} />)}</ul>
        {runs ? <div className={styles.addTrade}><GhostField /><span className={styles.gateField}><GhostField /></span><Slot kind="btn" w={88} /></div> : null}
      </Setting>
    </>
  )
}

/** (UAT round 2026-11-02, row 655) One token of a Settings list as the page draws it — its words, its count, its control — in the bone colour. */
function GhostToken({ name }: { name: string }) {
  return <li className={`${styles.trade} ${styles.tokenGhost}`} aria-hidden><span>{name}</span><span className={styles.sourceCount}>0</span><span className={styles.tokenGhostIcon} /></li>
}

/** (pending modules S23) Meetings: During a meeting — the co-pilot's nine parts on the card table, each with its switch; Deal score — the six
    weights' fields with their helpers, the total and (for whoever sets it) the card's four buttons; Meeting checklists — the kinds of meeting
    as chips, then the platform's items for the first kind (a first consultation, as the page opens). The rows and the words are the page's own. */
function MeetingsCards({ runs }: { runs: boolean }) {
  return (
    <>
      <Setting fold="open" title={MEETING_CARDS.features.title} help={MEETING_CARDS.features.help}>
        <div className={`${styles.eventTable} ${meetingsCard.features}`}>
          <div className={`${styles.eventHead} ${meetingsCard.row}`}><Bone w={32} h={10} /><span className={styles.eventCol}><Bone w={20} h={10} /></span></div>
          {FEATURES.map((f) => (
            <div key={f.key} className={`${styles.eventRow} ${meetingsCard.row}`}>
              <EventName icon={false} label={f.label} help={f.help} />
              <span className={`${styles.eventCol} ${meetingsCard.switchCell}`}><Slot kind="switch" /></span>
            </div>
          ))}
        </div>
      </Setting>
      <Setting fold="shut" title={MEETING_CARDS.score.title} help={MEETING_CARDS.score.help}>
        <div className={meetingsCard.weights}>{DIMENSIONS.map((d) => <GhostField key={d.key} say={d.high} />)}</div>
        <div className={meetingsCard.scoreFoot}>
          <Words className={meetingsCard.total}>{weightsTotalLine(100)}</Words>
          {runs ? <span className={meetingsCard.scoreActions}><GhostTextButton label={MEETINGS_WORDS.even} /><GhostTextButton label={MEETINGS_WORDS.reset} /><Slot kind="btn" w={84} /><Slot kind="btn" w={64} /></span> : null}
        </div>
      </Setting>
      <Setting fold="shut" title={MEETING_CARDS.checklists.title} help={MEETING_CARDS.checklists.help}>
        <GhostChips rail labels={AIMS.map((a) => a.label)} />
        <div className={meetingsCard.listBlock}>
          <Words className={styles.reasonLabel}>{MEETINGS_WORDS.platformItems}</Words>
          <div className={`${styles.eventTable} ${meetingsCard.items}`}>
            <div className={`${styles.eventHead} ${meetingsCard.row}`}><Bone w={32} h={10} /><Bone w={96} h={10} /><span /></div>
            {checklistFor(AIMS[0].key).map((i) => (
              <div key={i.id} className={`${styles.eventRow} ${meetingsCard.row}`}>
                <EventName icon={false} label={i.label} help={checklistWordsLine(i.words)} />
                <span {...labelled(styles.eventWho, 'How important')}><Words>{categoryLabel(i.category)}</Words></span>
                <span className={meetingsCard.actions} />
              </div>
            ))}
          </div>
        </div>
      </Setting>
    </>
  )
}

/** (simplify S-20) Projects: What waits for an Owner or an Admin — the six rules on the card table (who approves, its switch), then Project numbers. */
function ProjectsCards({ runs }: { runs: boolean }) {
  const row = (r: { label: string; help: string }, who: ReactNode, on: ReactNode = <span {...labelled(styles.eventCol, 'On')}><Slot kind="switch" /></span>) => (
    <div key={r.label} className={styles.eventRow} role="row">   {/* the card's own tracks key on its rows' role (update-review-setting.module.css) */}
      <EventName label={r.label} help={r.help} />
      {who}
      {on}
    </div>
  )
  const owners = <span {...labelled(styles.eventWho, 'Who approves')}><Words>Owners and Admins</Words></span>
  return (
    <>
      <Setting title={OWNER_APPROVALS_TITLE} help={OWNER_APPROVALS_HELP}>
        <div className={`${styles.eventTable} ${updateReview.table}`}>
          <div className={styles.eventHead} role="row"><Bone w={32} h={10} /><Bone w={88} h={10} /><span className={styles.eventCol}><Bone w={20} h={10} /></span></div>
          {/* the updates' review names who reviews and, for whoever sets it, the press that adds one */}
          {row(UPDATE_REVIEW_WORDS, <span {...labelled(`${styles.eventWho} ${updateReview.who}`, 'Who approves')}><Words>Owners and Admins</Words>{runs ? <GhostTextButton label="Add a reviewer" /> : null}</span>)}
          {[APPROVAL_RULES.invoice, APPROVAL_RULES.done, APPROVAL_RULES.share, APPROVAL_RULES.handover].map((r) => row(r, owners))}
          {/* money out's two approvals are named here and set in Finance — their state in words */}
          {row({ label: COST_APPROVALS_WORDS.label, help: `${COST_APPROVALS_WORDS.lead('S$5,000.00')}${COST_APPROVALS_WORDS.link}${COST_APPROVALS_WORDS.end}` }, owners, <span {...labelled(`${styles.eventCol} ${styles.eventWho}`, 'On')}><Words>On</Words></span>)}
        </div>
      </Setting>
      <div className={styles.setting}>
        <div className={styles.settingHead}><Words className={styles.settingTitle}>Project numbers</Words><Words className={styles.settingHelp}>{PROJECT_NUMBERS_HELP}</Words></div>
        <div className={styles.numGrid}><GhostField say={PROJECT_NUMBER_HELPERS.prefix} /><GhostField say={PROJECT_NUMBER_HELPERS.next} /><GhostField say={PROJECT_NUMBER_HELPERS.digits} /></div>
        <div className={styles.switchGroup}><Words className={styles.reasonLabel}>Also in the number</Words><SwitchWords label="The year" help="· YYYY, the year the project is created" /></div>
        <div className={styles.example}><Words className={styles.settingHelp}>Next project:</Words> <Line w={120} lh={20} h={12} /></div>
        {runs ? <div className={styles.settingActions}><Slot kind="btn" w={84} /><Slot kind="btn" w={146} /></div> : null}
      </div>
    </>
  )
}

/** (simplify S-15) Settings › Finance: Document numbers (each document's prefix · next number · digits · the year · its next number), then
    Money in's Invoices. */
function FinanceCards({ runs, keeper }: { runs: boolean; keeper: boolean }) {
  const docRows = [...DOCS.map((x) => ({ label: x.label, when: x.when })), { label: TICKET_DOC.label, when: TICKET_DOC.when }]
  return (
    <>
      <div className={styles.setting}>
        <div className={styles.settingHead}><Words className={styles.settingTitle}>Document numbers</Words><FoldWordsGhost className={styles.settingHelp} text={DOCUMENT_NUMBERS_HELP} /></div>   {/* (the restore 2026-10-31, R-288) the rules in the help */}
        <div className={docs.rows}>
          {docRows.map((x) => (
            <div key={x.label} className={docs.row}>
              <span className={docs.name}><Bone w={20} h={20} r={4} /><span><Words>{x.label}</Words><Words className={docs.help}>{x.when}</Words></span></span>
              <span className={docs.prefix}><GhostField /></span><span className={docs.next}><GhostField /></span><span className={docs.digits}><GhostField /></span>
              <SwitchWords className={docs.year} label="The year" />
              <span className={`${styles.example} ${docs.example}`}><Words className={styles.settingHelp}>Next:</Words> <Line w={104} lh={20} h={12} /></span>
            </div>
          ))}
        </div>
        {/* (r19 regression 2026-12-03 — REG-8361) Document numbers' Discard · Save stand in the page header from 768 (the frame's `actions`); only a phone keeps them in the card */}
        {runs ? <div className={`${styles.settingActions} ${phoneOnly}`}><Slot kind="btn" w={84} /><Slot kind="btn" w={154} /></div> : null}
      </div>
      <div className={styles.cardGroup}>
        <h3 className={styles.groupLabel}><span className={styles.foldTitle}><span className={styles.foldChevron} data-open="true"><Bone w={16} h={16} r={4} /></span><Words>{FINANCE_GROUP_LABELS.in}</Words></span></h3>
        <div className={styles.cardStack}>
          <div className={styles.setting}>
            <div className={styles.settingHead}><Words className={styles.settingTitle}>Invoices</Words><Words className={styles.settingHelp}>{INVOICES_HELP}</Words></div>
            <Words className={styles.settingHelp}>{linkedText(INVOICE_APPROVAL_POINTER)}</Words>
            <div className={styles.switchGroup}><Words className={styles.reasonLabel}>Payment schedules and splits</Words><SwitchWords label={FEE_FIRST_WORDS.label} help={FEE_FIRST_WORDS.help} /></div>
            <div className={styles.switchGroup}><Words className={styles.reasonLabel}>{VO_BILLING_WORDS.label}</Words><GhostChips labels={VO_BILLING_WORDS.options.map((o) => o.label)} /><Words className={styles.settingHelp}>{VO_BILLING_WORDS.help.spread}</Words></div>   {/* (S44O — row 360) */}
            <div className={styles.numGrid}><GhostField say={PAYMENT_TERMS_HELPER} /></div>
            {runs && !keeper ? <div className={styles.settingActions}><Slot kind="btn" w={84} /><Slot kind="btn" w={160} /></div> : null}
          </div>
        </div>
      </div>
    </>
  )
}

/** Notifications: (Studio notifications as 1.0 has it, 2026-11-30 — REG-7443) Your team as the page opens — its head, the table's head, every
    area's row (its name, its three switches, Edit wording — See wording for a reader), each channel labelled on a phone, then the closed-lead
    rule under the table. */
function NotificationsCards({ runs }: { runs: boolean }) {
  /* (REG-7466) the WhatsApp line under the head, when the shell's seed says the page draws it — with the page's count */
  const flags = useSeedFlags()
  const noMobile = Number(Object.keys(flags).find((k) => k.startsWith(NO_MOBILE_PREFIX) && flags[k])?.slice(NO_MOBILE_PREFIX.length) ?? 0)
  return (
    <div className={styles.setting}>
      <div className={styles.settingHead}><Words className={styles.settingTitle}>{AREAS_CARD.title}</Words><Words className={styles.settingHelp}>{AREAS_CARD.help}</Words>
        {noMobile > 0 ? <Words className={styles.settingHelp}>{`${NO_MOBILE.lead(noMobile)}${NO_MOBILE.link}${NO_MOBILE.end}`}</Words> : null}</div>
      <div className={`${styles.eventTable} ${styles.areaTable}`}>
        <div className={styles.eventHead}><Bone w={36} h={10} /><span className={styles.eventCol}><Bone w={40} h={10} /></span><span className={styles.eventCol}><Bone w={36} h={10} /></span><span className={styles.eventCol}><Bone w={60} h={10} /></span><span /></div>
        {EVENT_AREAS.map((a) => (
          <div key={a.key} className={styles.eventRow}>
            <EventName icon={false} label={inStudioWords(a.label)} help={inStudioWords(a.help)} />
            {CHANNELS.map((c) => <span key={c.key} {...labelled(styles.eventCol, c.label)}><Slot kind="switch" /></span>)}
            <span className={`${styles.eventCol} ${styles.wordingCell}`}><GhostTextButton label={runs ? WORDING_WORDS.edit : WORDING_WORDS.see} /></span>
          </div>
        ))}
      </div>
      <span className={styles.switchLine}><SwitchWords label={STOP_WHEN_CLOSED.label} /><Bone w={24} h={24} r="50%" /></span>
    </div>
  )
}
