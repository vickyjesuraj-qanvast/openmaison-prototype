'use client'

import { useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Link, SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { InfoTip } from '@/components/om/info-tip'
import { Tooltip } from '@/components/om/tooltip'
import { MetaChip } from '@/components/om/meta-chip'
import { EmptyState } from '@/components/om/empty-state'
import { ScopePill } from '@/components/om/scope-pill'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { CreditsTable } from '@/components/company/plan/credits-table'
import { codeWords } from '@/components/finance/cost-tables'   // (UAT round 4 2026-11-02, row 383) "code WC", as Vendors reads it
import type { TableColumnDef } from '@/components/om/table-columns'
import { useFlagPref } from '@/lib/prefs'
import { withFrom } from '@/lib/nav'
import { dayMonth, plural } from '@/lib/projects/schedule-model'
import { studioDayNumber } from '@/lib/format'   // (Vicky's pending calls 2026-11-25, R10-7) today is the studio's day
import type { CrewBoardData } from '@/lib/projects/contractors'
import {
  CREW_FIGURE_GROUPS, CREW_STATUS_LABEL, CREW_WINDOWS, LOOK_AHEAD_DAYS, boardOf, crewGroupsOf, inCrewFocus, rowPhrase, soonHomeOf, soonWords, windowWordsOf, jobOf,
  sameTrade, shortVendor, siteRuns, startWords, tradesLine, tradesOfTitle, windowWords, checkedWords, checksLine, crewStateWords, remarksLine, siteCrewSummary,
  type ContractorLine, type CrewFocus, type CrewGroup, type CrewJob, type CrewState, type Site, type Unstaffed,
} from '@/lib/projects/contractors-model'
import { useCrewActions } from './use-crew'
import { VendorDialog } from '@/components/finance/vendor-dialog'
import { createVendor, type VendorInput } from '@/app/finance/vendor-actions'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { isMarketing } from '@/lib/settings/roles'
import { seesBank } from '@/lib/finance/rules'
import { useOpenRows } from './use-open-rows'
import wl from '@/components/projects/workload/workload.module.css'
import styles from './contractors.module.css'
import { BY_SITE_KEY } from './keys'

const JOB_TONE = { planned: 'default', on_site: 'blue', done: 'green' } as const

/**
 * (S45B · H-UHD-2 — 1.0's `/contractors` Contractor Dashboard, in 2.0's shape: no new page, no rail item — the Projects listing's Workload view,
 * Members · Contractors) Who is free to send where, over the next seven days: the work starting with nobody on it (each with its one button,
 * Add a contractor), then By contractor — each contractor's sites as blocks against how many they run at once — or By site, the studio's
 * tracking sheet as the house table: each running project, a column per trade, who is on it. The listing's search narrows both (a contractor, a
 * trade, a code, a project); By site shows the projects the list shows. A contractor opens in Finance › Vendors, a site on its Schedule.
 * INVENTED COPY (REG-S45B).
 *
 * (the simplify pass 2026-11-02 — Urban Home's C-2: "The Contractor dashboard has too many words. Simplify: the job is to see who is free and
 * who isn't"; his pick on the simplify proposal, Q3 A; REG-4600…4619) By contractor answers that first: the contractors grouped by their state
 * — Free {the Window's words} · Has room · Full · Over capacity, each head with its count — and a contractor is one line (name · trades · one
 * phrase · Assign). The four tiles went, every figure kept where its contractors are (the Free and Over capacity heads, a quiet "1 free from 4 Nov"
 * on the head of the group whose contractors free up within the seven days, the band's own count); each tile's words ride its figure's tooltip.
 * A row's week of sites, its code and today's count open under it on a press (`useOpenRows`, this tab's session). The caption's sentence is
 * the InfoTip beside Window.
 * (the "nothing removed" round, the same night — the restore's rule, "I don't want to lose anything") Each figure that replaced a tile is that
 * tile's toggle again — the same focus, the same filters (`inCrewFocus`), pressed again for everyone, the DS Selected look while pressed: the Free
 * head's count, the "n free from …" note, the Over capacity head's count, the band's count. No figure vanishes at any count: Free and Over
 * capacity keep their heads at 0 (the empty line under them), "0 free within 7 days" sits on the first busy head, the band keeps its head at
 * 0; By site keeps the four as one quiet summary line in the tiles' words, each part its tile (only No contractor yet narrows By site, as before).
 */
export function ContractorsView({ board, shown, query, here, lead }: { board: CrewBoardData; /** the listing's rows (scope, Filters, search) */ shown: ReadonlySet<string>; query: string; here: string
  /** (the Projects polish 2026-11-26 — D1's one toolbar row) the view switch the workspace hands in (Members · Contractors), drawn first in the
      tools row so the row has no empty left half; the tools keep the right and wrap under it when narrow. Nothing when absent. */
  lead?: ReactNode }) {
  const router = useRouter()
  const today = studioDayNumber(board.now)
  /* (1.0's Window chips) how far the board looks for who is busy — the gaps and "free within 7 days" keep 1.0's seven */
  const [days, setDays] = useState<number>(LOOK_AHEAD_DAYS)
  const [windowOpen, setWindowOpen] = useState(false)
  const windowRef = useRef<HTMLButtonElement>(null)
  const ww = windowWordsOf(days)
  const b = useMemo(() => boardOf(board.contractors, board.crew, board.sites, board.trades, today, days), [board, today, days])
  const [bySite, setBySite] = useFlagPref(BY_SITE_KEY, false)
  const [openRows, toggleRow] = useOpenRows()
  /* (S45B's tiles — the "nothing removed" round) which figure narrows the board, pressed again for everyone */
  const [focus, setFocus] = useState<CrewFocus | null>(null)
  const press = (k: CrewFocus) => setFocus((f) => (f === k ? null : k))
  const actions = useCrewActions(board)
  const q = query.trim().toLowerCase()
  const places = board.sites.some((s) => s.mayAssign && siteRuns(s))
  const openSite = (s: Site | null) => { if (s?.visible) router.push(withFrom(`/projects/${s.id}/schedule?crew=1`, here)) }
  const openVendor = (id: string) => router.push(withFrom(`/company/finance/vendors?open=${encodeURIComponent(id)}`, here))
  /* (the pending calls build 2026-11-03, card v1-add-contractor — 1.0's Add contractor, 0fdf14e28) a door to the house New vendor dialog, in place,
     with Works on site on: the record lives in Finance › Vendors as before (REG-1360: one home), and Add puts it straight into this list. Offered
     to whoever may add a vendor — every member but Marketing (createVendor's own rule) —, the bank fields only for those who see them */
  const snackbar = useSnackbar()
  const mayAdd = !isMarketing(board.viewer.role)
  const [adding, setAdding] = useState(false)
  const [addBusy, setAddBusy] = useState(false)
  const addContractor = async (i: VendorInput) => {
    setAddBusy(true)
    try {
      const r = await createVendor(i)
      if ('error' in r) { snackbar({ message: couldnt('add the contractor', refusalOf(r.error)) }); return }
      setAdding(false)
      snackbar({ message: `${shortVendor(r.vendor.name)} is in Finance › Vendors as a contractor` })
      router.refresh()
    } catch (e) { snackbar({ message: couldnt('add the contractor', refusalOf(e)) }) } finally { setAddBusy(false) }
  }
  const newDialog = mayAdd ? (
    <VendorDialog open={adding} initial={null} asContractor trades={board.trades} bank={seesBank(board.viewer.role)} busy={addBusy} onClose={() => setAdding(false)} onSave={(i) => { void addContractor(i) }} />
  ) : null

  if (!b.lines.length) {
    return (
      <div className={wl.view} data-testid="contractors-view">
        <EmptyState icon="handyman" title="No contractors yet" testId="contractors-empty" kb={false}
                    help="Mark the vendors who work on site in Company › Finance › Vendors — their trades and how many sites they run at once. Then put them on your projects’ milestones, and this view shows who is free to send where."
                    primary={mayAdd ? { label: 'New contractor', icon: 'add', onPress: () => setAdding(true), testId: 'contractors-new' } : { label: 'Open Vendors', icon: 'open_in_new', onPress: () => router.push(withFrom('/company/finance/vendors', here)) }}
                    secondary={mayAdd ? { label: 'Open Vendors', icon: 'open_in_new', onPress: () => router.push(withFrom('/company/finance/vendors', here)) } : null} />
        {newDialog}
      </div>
    )
  }

  const matches = (l: ContractorLine) => !q || [l.contractor.name, l.contractor.code ?? '', ...l.contractor.trades, ...l.jobs.map((j) => (j.site?.visible ? j.site.name : ''))].some((t) => t.toLowerCase().includes(q))
  /* (the simplify pass) the rows the search leaves, grouped by state — each head counts the rows under it; Free and Over capacity always (their
     figures were tiles) */
  const groups = crewGroupsOf(b.lines.filter(matches), today, days, CREW_FIGURE_GROUPS)
  const gaps = b.unstaffed.filter((g) => g.site.visible && (!q || [g.site.name, g.trade, g.milestone.title].some((t) => t.toLowerCase().includes(q))))
  const windowLabel = CREW_WINDOWS.find((w) => w.days === days)?.label ?? 'This week'
  const soonHome = soonHomeOf(groups)
  const soonTotal = groups.reduce((n, g) => n + g.soon.length, 0)
  const countOf = (state: CrewState) => groups.find((g) => g.state === state)?.lines.length ?? 0
  /* a group shows its rows while nothing is pressed, while its own figure is, or — Free within 7 days — while it holds them (or, at 0, carries
     the figure); a group the press leaves out keeps its head alone, its figure still there to press */
  const passes = (g: CrewGroup) => focus === null || focus === g.state || (focus === 'soon' && (g.soon.length > 0 || g.state === soonHome))
  const empty = q ? 'No contractor matches.' : 'No contractor is in this state now.'
  const gapsEmpty = <div className={wl.card}><div className={wl.empty} data-testid="contractor-gaps-empty">Every piece of work starting this week has its contractor.</div></div>
  const gapCard = (figure: boolean) => (
    <GapCard gaps={gaps} today={today} rows={focus === null || focus === 'gaps'} figure={figure ? { pressed: focus === 'gaps', onPress: () => press('gaps') } : undefined}
             onAssign={(g) => actions.assign({ projectId: g.site.id, milestoneId: g.milestone.id, trade: g.trade })} onOpen={(g) => openSite(g.site)} />
  )

  return (
    <div className={wl.view} data-testid="contractors-view">
      <div className={wl.caption} data-testid="contractors-tools">   {/* a div, not the Members view's <p>: the By chips are a radiogroup (a <div>), never inside a paragraph */}
        {lead}
        <span className={wl.captionActions}>
          {/* (the restore 2026-10-31, R-147) how many, and that every running site counts — (the simplify pass 2026-11-02) no longer a line over the
              board: the house InfoTip beside the Window it explains (its words on a hover, a tap or a press), the caption's handle with it */}
          <InfoTip text={`${plural(b.lines.length, 'contractor')} · every running site counts`} label="How contractors are counted" testId="contractors-caption" />
          <ScopePill ref={windowRef} label={`Window: ${windowLabel}`} short={windowLabel} open={windowOpen} scoped={days !== LOOK_AHEAD_DAYS} onClick={() => setWindowOpen((o) => !o)} />
          <PortalMenu open={windowOpen} anchor={windowRef} onClose={() => setWindowOpen(false)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle="Window">
            {CREW_WINDOWS.map((w) => <DropdownItem key={w.days} role="menuitemradio" checked={days === w.days} onSelect={() => { setDays(w.days); setWindowOpen(false) }}>{w.label}</DropdownItem>)}
          </PortalMenu>
          {/* (the calm UI build 2026-10-27, 3-08 · T-10) a view switch, not chips */}
          <SegmentedButton aria-label="Show contractors" selectedKeys={[bySite ? 'site' : 'contractor']} data-testid="contractors-by"
                           onSelectionChange={(keys) => { const v = String([...keys][0] ?? ''); if (v) setBySite(v === 'site') }}>
            <SegmentedButtonItem id="contractor">By contractor</SegmentedButtonItem>
            <SegmentedButtonItem id="site">By site</SegmentedButtonItem>
          </SegmentedButton>
          {/* (v1-add-contractor) "+ New contractor" — a text button before Vendors */}
          {mayAdd ? <Button variant="primary" appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => setAdding(true)} data-testid="contractors-new">New contractor</Button> : null}
          <Button variant="primary" appearance="text" iconStart={<Icon name="storefront" size={20} />} onPress={() => router.push(withFrom('/company/finance/vendors?show=contractors', here))} data-testid="contractors-vendors">Vendors</Button>
        </span>
      </div>
      {/* (the simplify pass) where the four tiles' figures now are: the band's count, then each group's head */}
      <div className={styles.board} data-testid="contractor-tiles">
        {bySite ? (
          <>
            {/* (the "nothing removed" round) By site keeps the four figures as one quiet line in the tiles' words, each its tile: No contractor yet
                narrows By site to the band (as before); the others hide the band here and narrow By contractor */}
            <p className={styles.summary} data-testid="contractor-summary">
              <Figure label={`Free ${ww}`} count={countOf('free')} name={`Free ${ww}: ${countOf('free')}`} pressed={focus === 'free'} onPress={() => press('free')} tip={`Nothing booked ${ww}`} testId="crew-tile-free" />
              <span aria-hidden>·</span>
              <Figure label="Free within 7 days" count={soonTotal} name={`Free within 7 days: ${soonTotal}`} pressed={focus === 'soon'} onPress={() => press('soon')} tip="Their sites end this week" testId="crew-tile-soon" />
              <span aria-hidden>·</span>
              <Figure label="Over capacity" count={countOf('over')} name={`Over capacity: ${countOf('over')}`} pressed={focus === 'over'} onPress={() => press('over')} tip="More sites than they run at once" testId="crew-tile-over" />
              <span aria-hidden>·</span>
              <Figure label="No contractor yet" count={gaps.length} name={`No contractor yet: ${gaps.length}`} pressed={focus === 'gaps'} onPress={() => press('gaps')} tip="Work starting with nobody on it" testId="crew-tile-gaps" />
            </p>
            {gaps.length && (focus === null || focus === 'gaps') ? gapCard(false) : null}
            {focus === 'gaps' ? (gaps.length ? null : gapsEmpty)
              : <SiteTable board={board} trades={b.trades} gaps={b.unstaffed} shown={shown} q={q} today={today} onOpen={openSite} onAssign={(s, trade, milestoneId) => actions.assign({ projectId: s.id, trade, milestoneId })} />}
          </>
        ) : (
          <>
            {gapCard(true)}
            <div className={styles.groups} role="region" aria-label="Contractors" data-testid="contractor-lines">
              {groups.map((g) => {
                const rows = passes(g) ? g.lines.filter((l) => inCrewFocus(l, focus, today)) : null
                return (
                  <Group key={g.state} group={g} ww={ww} focus={focus} onPress={press} soonHome={soonHome === g.state}>
                    {rows === null ? null : rows.length ? rows.map((l) => (
                      <Line key={l.contractor.id} line={l} open={openRows.has(l.contractor.id)} onToggle={() => toggleRow(l.contractor.id)} places={places}
                            onAssign={() => actions.assign({ vendorId: l.contractor.id })} onOpen={(j) => openSite(j.site)} onVendor={() => openVendor(l.contractor.id)} />
                    )) : <div className={wl.empty} data-testid="contractor-empty">{empty}</div>}
                  </Group>
                )
              })}
            </div>
          </>
        )}
      </div>
      {actions.dialog}
      {newDialog}
    </div>
  )
}

/** (the simplify pass 2026-11-02) The tiles' help, kept on the heads' words that carry their figures — a hover, or a tap on the words. */
const TILE_WORDS: Partial<Record<CrewState, (ww: string) => string>> = {
  free: (ww) => `Nothing booked ${ww}`,
  over: () => 'More sites than they run at once',
}
/** A head's figure for each tile it replaced — the toggle carries the tile's handle. */
const FIGURE_OF: Partial<Record<CrewState, CrewFocus>> = { free: 'free', over: 'over' }

/**
 * (the "nothing removed" round of the simplify pass, 2026-11-02) A figure that was a tile, and its press: a quiet text button — the number (or
 * the note) in the head's own type, a hover wash, the DS Selected look while pressed (primary/variant, as a picked chip or menu row) — that
 * narrows the board as its tile did and, pressed again, shows everyone. Its tile's handle rides on it (`crew-tile-*`, `data-count` the figure).
 * `label` = the tile's own words before the number (By site's line); none = the number alone (a head's count, the note).
 */
function Figure({ label, count, text, name, pressed, onPress, tip, testId, className }: {
  label?: string; count: number; /** the words drawn in place of the number (the note: "1 free from 4 Nov") */ text?: string
  /** what a screen reader hears before the press — the tile's words with the figure ("Free this week: 4") */ name: string
  pressed: boolean; onPress: () => void; tip: string; testId: string; className?: string
}) {
  return (
    <Tooltip label={tip}>
      <button type="button" className={styles.figure} aria-pressed={pressed} onClick={onPress} data-testid={testId} data-count={count} aria-label={`${name} — show only these`}>
        {label ? <><span className={styles.figureLabel}>{label}</span> <span className={styles.figureCount}>{count}</span></> : <span className={className}>{text ?? count}</span>}
      </button>
    </Tooltip>
  )
}

/** A state's group: its head — the label, its count (a tile's toggle for Free and Over capacity), and who of them is free within the seven
    days (the old tile's toggle) — over the Members view's card of rows, or its head alone while a press leaves it out. */
function Group({ group: g, ww, focus, onPress, soonHome, children }: { group: CrewGroup; ww: string; focus: CrewFocus | null; onPress: (k: CrewFocus) => void; soonHome: boolean; children: ReactNode }) {
  const head = `crew-group-${g.state}`
  const tip = TILE_WORDS[g.state]?.(ww)
  const tile = FIGURE_OF[g.state]
  const n = g.lines.length
  const label = <span>{g.label}</span>
  return (
    <section className={styles.group} aria-labelledby={head} data-testid="contractor-group" data-state={g.state}>
      <h3 id={head} className={styles.groupHead} data-count={n}>
        {tip ? <Tooltip label={tip}>{label}</Tooltip> : label}
        <span className={styles.groupSoon} aria-hidden>·</span>   {/* (Vicky's pending calls 2026-11-25, R10-2 "Title · n") — the head's dot, as before "n free within 7 days" */}
        {tile ? <Figure count={n} name={`${g.label}: ${n}`} pressed={focus === tile} onPress={() => onPress(tile)} tip={focus === tile ? 'Show all again' : 'Show only these'} testId={`crew-tile-${tile}`} className={styles.groupCount} />
          : <span className={styles.groupCount}>{n}</span>}
        {g.soon.length || soonHome ? (
          <>
            <span className={styles.groupSoon} aria-hidden>·</span>
            <Figure count={g.soon.length} text={soonWords(g.soon)} name={`${soonWords(g.soon)} — free within 7 days`} pressed={focus === 'soon'} onPress={() => onPress('soon')} tip="Free within 7 days — their sites end this week" testId="crew-tile-soon" className={styles.groupSoon} />
          </>
        ) : null}
      </h3>
      {children ? <div className={wl.card} role="list" aria-label={g.label}>{children}</div> : null}
    </section>
  )
}

/** The work starting with nobody on it. (the "nothing removed" round) On By contractor its count is the No contractor yet tile's toggle and its
    head stays at 0; `rows` false while another figure is pressed (its head alone); pressed with nothing to show, the tile's empty line. */
function GapCard({ gaps, today, rows, figure, onAssign, onOpen }: { gaps: Unstaffed[]; today: number; rows: boolean; figure?: { pressed: boolean; onPress: () => void }
  onAssign: (g: Unstaffed) => void; onOpen: (g: Unstaffed) => void }) {
  const count = `${plural(gaps.length, 'piece', 'pieces')} of work this week`
  return (
    <section className={styles.gapCard} aria-label="Starting with no contractor" data-testid="contractor-gaps">
      {/* (the simplify pass 2026-11-02) the "No contractor yet" tile's figure is the band's own count — its words its tooltip, its press the tile's */}
      <div className={styles.gapHead} data-count={gaps.length} data-head="">
        <h3 className={styles.gapTitle}>Starting with no contractor</h3>
        <span className={styles.gapHelp}>
          {figure ? <Figure count={gaps.length} text={count} name={`No contractor yet: ${count}`} pressed={figure.pressed} onPress={figure.onPress} tip="No contractor yet — work starting with nobody on it" testId="crew-tile-gaps" />
            : <Tooltip label="No contractor yet — work starting with nobody on it"><span>{count}</span></Tooltip>}
          {' — the trades your contractors do'}
        </span>
      </div>
      {rows && figure?.pressed && !gaps.length ? <div className={wl.empty} data-testid="contractor-gaps-empty">Every piece of work starting this week has its contractor.</div> : null}
      {rows ? gaps.map((g) => (
        <div key={g.key} className={styles.gapRow} data-testid="contractor-gap" data-trade={g.trade}>
          <span className={wl.nobody}><Icon name="person_add" size={20} /></span>
          <span className={styles.gapText}>
            <span className={styles.gapName}>{g.milestone.title}</span>
            <span className={styles.gapLine}>{[sameTrade(g.trade, g.milestone.title) ? null : g.trade, g.site.name, startWords(g, today)].filter(Boolean).join(' · ')}</span>
          </span>
          {/* (the calm UI build 2026-10-27, 3-15 · T-03) outlined — the page's one filled button is the header's. (the Projects polish 2026-11-26)
              the row's verb is the house Row's text button, as each contractor's Assign below it — the small outlined box stood 24 tall in a 64 row */}
          {g.site.mayAssign ? <Button variant="primary" appearance="text" onPress={() => onAssign(g)} className={styles.gapVerb} data-testid="contractor-gap-add">Add a contractor</Button>
            : <Button variant="secondary" appearance="text" onPress={() => onOpen(g)} className={styles.gapVerb}>Open</Button>}
        </div>
      )) : null}
    </section>
  )
}

/**
 * A contractor — (the simplify pass 2026-11-02) one line: the round mark, the name (Finance › Vendors, as before) over the trades, one phrase
 * (`rowPhrase`) and Assign; a press of the line — not of the name, Assign or the chevron, which keep their own — opens under it the week's sites
 * exactly as before (the bar of slots, a site's block opening its Schedule) and today's count with the code. The chevron is the disclosure a
 * keyboard and a screen reader use (aria-expanded, Enter / Space).
 */
function Line({ line: l, open, onToggle, places, onAssign, onOpen, onVendor }: { line: ContractorLine; open: boolean; onToggle: () => void; places: boolean; onAssign: () => void; onOpen: (j: CrewJob) => void; onVendor: () => void }) {
  const free = l.state === 'free' || l.state === 'room'
  const cap = Math.max(1, l.contractor.capacity)
  const slots = Math.max(cap, l.jobs.length)
  const short = shortVendor(l.contractor.name)
  const detail = `crew-detail-${l.contractor.id}`
  const onLine = (e: MouseEvent<HTMLDivElement>) => { if (!(e.target as HTMLElement).closest('button, a, [role="link"], [role="button"]')) onToggle() }
  return (
    <div className={styles.crow} role="listitem" data-testid="contractor-row" data-contractor={l.contractor.id} data-state={l.state} data-open={open ? '' : undefined}>
      <div className={styles.crowLine} onClick={onLine}>
        <span className={`${wl.nobody} ${styles.crowMark}`}><Icon name="handyman" size={20} /></span>
        <span className={styles.crowWho}>
          <Tooltip label={`Open ${l.contractor.name} in Finance › Vendors`}><button type="button" className={styles.whoName} onClick={onVendor} data-testid="contractor-open">{short}</button></Tooltip>
          <span className={wl.role}>{tradesLine(l.contractor)}</span>
        </span>
        {/* (the calm UI build 2026-10-27, 3-15 · T-06) the load as words in its tone — (the simplify pass) one phrase: "Free · next on 22 Nov" ·
            "1 of 2 · free from 4 Nov" · "2 sites, runs 1" */}
        <span className={`${wl.loadWord} ${styles.crowPhrase}`} data-tone={l.state} data-testid="contractor-load">{rowPhrase(l)}</span>
        {/* (the calm UI build 2026-10-27, W-594) on every free row (the restore 2026-10-31, R-145) — (the simplify pass) the word shortens to Assign,
            its name says the rest */}
        <span className={styles.crowAssign}>{places && free ? <Link variant="primary" onPress={onAssign} aria-label={`Assign ${l.contractor.name} to a project`} className={styles.assignLink} data-testid="contractor-assign">Assign</Link> : null}</span>
        <IconButton icon={open ? 'expand_less' : 'expand_more'} label={`${short}’s sites and details`} variant="bare" aria-expanded={open} aria-controls={detail}
                    onClick={onToggle} className={styles.crowToggle} data-testid="contractor-toggle" />
      </div>
      <div id={detail} className={styles.crowDetail} hidden={!open} data-testid="contractor-detail">
        {/* (Projects on the move 2026-11-02, P-11 — PM-37) on a phone only the booked sites keep their blocks (names and all); the striped empty
            slots are drawn from 768 up (contractors.module.css), a bar with nothing booked not at all */}
        <span className={`${wl.bar} ${styles.bar}`} style={{ '--slots': slots, '--booked': Math.max(1, l.jobs.length) } as CSSProperties} data-booked={l.jobs.length || undefined} aria-label={`${l.contractor.name}: ${l.peak} of ${cap}`}>
          {Array.from({ length: slots }, (_, i) => {
            const j = l.jobs[i]
            if (!j) return <span key={`free-${i}`} className={`${wl.slot} ${styles.freeSlot}`} aria-hidden />
            const over = l.state === 'over' && i >= cap
            const why = [j.trade, j.milestone?.title ?? null, windowWords(j), j.late ? 'overdue' : CREW_STATUS_LABEL[j.state].toLowerCase(), over ? 'past capacity' : null].filter(Boolean).join(' · ')
            const name = j.site?.visible ? j.site.name : 'Another project'
            return (
              <Tooltip key={j.id} label={`${name} · ${why}`}>
                <button type="button" className={wl.block} data-over={over ? '' : undefined} onClick={() => onOpen(j)} aria-label={`${name} · ${why}`} disabled={!j.site?.visible} data-testid="contractor-block">
                  {j.late ? <span className={wl.dot} aria-hidden /> : null}
                  <span className={wl.blockName}>{j.site?.visible ? j.site.client : 'Another project'}</span>
                </button>
              </Tooltip>
            )
          })}
        </span>
        {/* today's words for the load and its count, then the code (row 383's "code WC", REG-4542) */}
        <span className={styles.crowFoot} data-testid="contractor-detail-line">{[l.words, l.detail, l.contractor.code ? codeWords(l.contractor.code) : null].filter(Boolean).join(' · ')}</span>
      </div>
    </div>
  )
}

/** By site — the studio's tracking sheet as the house table: a running project a row, a trade a column, who is on it (1.0's By site). */
function SiteTable({ board, trades, gaps, shown, q, today, onOpen, onAssign }: {
  board: CrewBoardData; trades: string[]; gaps: Unstaffed[]; shown: ReadonlySet<string>; q: string; today: number
  onOpen: (s: Site) => void; onAssign: (s: Site, trade: string, milestoneId: string | null) => void
}) {
  const sitesById = new Map(board.sites.map((s) => [s.id, s]))
  const jobs = board.crew.map((r) => jobOf(r, sitesById, today))
  const rows = board.sites.filter((s) => s.visible && siteRuns(s) && shown.has(s.id))
    .filter((s) => !q || [s.name, s.number].some((t) => t.toLowerCase().includes(q)) || jobs.some((j) => j.projectId === s.id && [j.vendorName, j.trade].some((t) => t.toLowerCase().includes(q))))
  const defs: TableColumnDef[] = [
    { key: 'project', label: 'Project', track: 'minmax(240px, 240fr)', locked: true },
    /* (UAT round 4 2026-11-02, row 408 — Urban Home's sheet's QTY · Leader checked · Remarks) each a summary of the site's crew rows, right after
       the project (1.0's second fix: where they are seen) — hidden by default, shown from Column settings (his call: Urban Home's C-2) */
    { key: 'qty', label: 'Qty', track: 'minmax(88px, 88fr)', hidden: true },
    { key: 'checked', label: 'Leader checked', track: 'minmax(150px, 150fr)', hidden: true },
    { key: 'remarks', label: 'Remarks', track: 'minmax(220px, 220fr)', hidden: true },
    { key: 'next', label: 'Next on site', track: 'minmax(180px, 180fr)' },
    ...trades.map((t) => ({ key: `t:${t.toLowerCase()}`, label: t, track: 'minmax(170px, 170fr)' })),
  ]
  const nextOf = (s: Site) => {
    const m = s.milestones.filter((x) => x.status !== 'done' && x.start >= today && (tradesOfTitle(x.title, trades).length || jobs.some((j) => j.milestoneId === x.id))).sort((a, c) => a.start - c.start)[0]
    return m ? `${m.title} · ${dayMonth(m.start)}` : null
  }
  const cell = (s: Site, key: string): ReactNode => {
    if (key === 'project') return <span className={styles.stack}><button type="button" className={styles.siteName} onClick={() => onOpen(s)} data-testid="site-open">{s.name}</button><span className={styles.siteSub}>{[s.number, s.onHold ? 'On hold' : null].filter(Boolean).join(' · ')}</span></span>
    if (key === 'next') { const n = nextOf(s); return n ? <span className={styles.siteSub}>{n}</span> : <span className={styles.cellNone}>—</span> }
    if (key === 'qty' || key === 'checked' || key === 'remarks') {   // (UAT row 408) the site's crew rows, summed up — the trade cells' own rows
      const sum = siteCrewSummary(jobs.filter((j) => j.projectId === s.id))
      if (!sum.qty || (key === 'remarks' && !sum.remarks.length)) return <span className={styles.cellNone}>—</span>
      if (key === 'qty') return <Tooltip label={crewStateWords(sum)}><span className={styles.cellFact} data-testid="site-qty">{sum.qty}</span></Tooltip>
      if (key === 'checked') {
        const all = sum.checked === sum.qty
        return (
          <Tooltip label={checksLine(sum)}>
            <span className={styles.cellFact} data-all={all ? '' : undefined} data-testid="site-checked">
              {all ? <Icon name="check_circle" size={16} fill className={styles.cellTick} /> : null}{checkedWords(sum)}
            </span>
          </Tooltip>
        )
      }
      return <Tooltip label={remarksLine(sum)}><span className={styles.cellRemark} data-testid="site-remarks">{sum.remarks[0]!.text}</span></Tooltip>
    }
    const trade = trades.find((t) => `t:${t.toLowerCase()}` === key)
    if (!trade) return null
    const on = jobs.filter((j) => j.projectId === s.id && sameTrade(j.trade, trade))
    const gap = gaps.find((g) => g.site.id === s.id && sameTrade(g.trade, trade))
    return (
      <span className={styles.stack} data-testid="site-cell">
        {on.length ? <span className={styles.cellChips}>{on.map((j) => <MetaChip key={j.id} color={JOB_TONE[j.state]}>{shortVendor(j.vendorName)}</MetaChip>)}</span> : null}
        {gap ? <span className={styles.cellGap} data-testid="site-gap"><span>{`Nobody yet · ${startWords(gap, today)}`}</span>{s.mayAssign ? <span><Link variant="primary" onPress={() => onAssign(s, trade, gap.milestone.id)}>Add one</Link></span> : null}</span> : null}
        {!on.length && !gap ? <span className={styles.cellNone}>—</span> : null}
      </span>
    )
  }
  return <CreditsTable table="contractors-by-site" title="By site" testId="contractors-sites" defs={defs} rows={rows} rowKey={(s) => s.id} cell={cell}
                       help="Each running project the list shows, a column per trade — who is on it, and the work starting this week with nobody"
                       empty={q ? 'No project matches.' : 'No running project to show.'} />
}
