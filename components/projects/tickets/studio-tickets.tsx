'use client'

import { listsOpenOnOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word · (the studio knobs 2026-11-27) where the list opens
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ds'
import { EmptyState } from '@/components/om/empty-state'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { useSheetLayout } from '@/components/om/sheet'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { PageHeader } from '@/components/shell/page-header'
import { PageReveal } from '@/components/shell/page-reveal'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { createTicket, readTicket } from '@/app/projects/tickets-actions'
import { GhostShape, useRememberShape } from '@/lib/ghost-shape'
import { setCountPref } from '@/lib/prefs'
import { withFrom } from '@/lib/nav'
import { filterByQuery } from '@/lib/search'
import type { StudioTicketsData, TicketLine, TicketProject, TicketRow, TicketTeamMember } from '@/lib/projects/tickets'
import { TicketCard, TicketDrawer } from './ticket-parts'
import { mayTakeTicket } from '@/lib/projects/policy'
import { scopeOf, type TicketScope } from './project-tickets'
import { ScopePill } from '@/components/om/scope-pill'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { NewTicketDialog, type NewTicketInput } from './ticket-dialogs'
import { STUDIO_TICKETS_COUNT_KEY, STUDIO_TICKETS_SHAPE, StudioTicketsGhost } from './studio-tickets-ghost'
import { TicketsFiltersModal, type TicketPerson } from './tickets-filters-modal'
import { EMPTY_TICKET_FILTERS, keepsTicket, ticketFilterCount, type TicketFilters } from '@/lib/projects/tickets-model'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './tickets.module.css'
import { greetName } from '@/lib/format'

type Open = { ticket: TicketRow; lines: TicketLine[]; team: TicketTeamMember[]; mayChange: boolean }

/**
 * (gaps build H — H-Q2) Projects › Tickets: every ticket on the projects the viewer sees (Who sees leads), the studio's turn first — the
 * project tab's cards with the project named, All / Open / Closed and a search, the ticket in the same drawer (read fresh on open).
 * Opened by the Projects ⋮'s Tickets row (REG-1425 moved it from the header), the Dashboard's Tickets tile, the bell and ⌘K; `?open=` lands
 * on one.
 * (parity map 2026-10-10, UC-047) Filters — Priority · Status · Assigned to (the house pattern, live); a Status pick widens the chips to All.
 * (pending modules S46B — his "fix everything" 2026-10-19 after the findability audit, M1; 1.0's Escalations › New Ticket) **New ticket**, in
 * the header as the rail's Tasks page carries Add Task (REG-466) — on the empty card while there is none: (Dane's Tickets review, 2026-10-26)
 * one form, the project its first field (the ones this member may raise on), then the project tab's own compose; the new ticket opens in the drawer.
 * `?new=1` opens it (⌘K's Create, 1.0's /escalations/new), `&project=` straight onto that project's compose. Shown only while some project
 * can take one (`createTicket`'s rule: the project's team, their Managers, Owners and Admins).
 */
export function StudioTickets({ data, from }: { data: StudioTicketsData; from?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const snackbar = useSnackbar()
  /* (the consistency round 2026-11-25 — A4-11 · R9, REG-6348) Issues opens on ALL issues, as Leads and Projects do since round 9 (it opened on Open);
     the address can still ask for Open (`?scope=open`, every old link) or Closed (`?scope=closed`) */
  /* (the studio knobs 2026-11-27, call 7 "All as recommended" — REG-7013, puts REG-6348's "All for everyone" behind the knob `lists.open_on`)
     **Issues opens where the studio's lists open**: on Open issues by OpenMaison's standard (the 17 Nov handoff's `useState('open')`), on All
     issues for a studio whose lists open on All (Urban Home Design) — as Leads and Projects do. The address still wins either way
     (`?scope=open` · `?scope=closed` · `?scope=all`). A project's own Issues view is unchanged. */
  const opensOn: TicketScope = listsOpenOnOf() === 'all' ? 'all' : 'open'
  const [scope, setScope] = useState<TicketScope>(() => { const a = params.get('scope'); return a === 'open' ? 'open' : a === 'closed' || a === 'done' ? 'done' : a === 'all' ? 'all' : opensOn })
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Open | null>(null)
  /* (Dane's Tickets review) the last ticket opened stays mounted after a close, so the drawer slides out instead of vanishing */
  const [shown, setShown] = useState<Open | null>(null)
  if (open && open !== shown) setShown(open)
  const load = useCallback(async (id: string) => {
    const r = await readTicket(id).catch(() => null)
    if (!r || 'error' in r) { snackbar({ message: 'This issue isn’t there any more' }); setOpen(null); return }   // (the calm UI build 2026-10-27, 3-37) "Issues" on screen
    setOpen({ ticket: r.ticket, lines: r.lines, team: r.team, mayChange: r.mayChange })
  }, [snackbar])
  const param = params.get('open')
  useEffect(() => {
    if (!param) return
    window.setTimeout(() => { void load(param) }, 0)   // opened once the address is read (never a set-state inside the effect's body)
    const next = new URLSearchParams(params.toString()); next.delete('open')
    const q = next.toString(); router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
  }, [param, params, pathname, router, load])
  /* (UC-047) Filters — a Status pick and the Open / Resolved chips would disagree, so a Status pick reads under All; a chip pressed clears it */
  const [filters, setFilters] = useState<TicketFilters>(EMPTY_TICKET_FILTERS)
  const [filtering, setFiltering] = useState(false)
  const applyFilters = (f: TicketFilters) => { setFilters(f); if (f.status.length) setScope('all') }
  const pickScope = (s: TicketScope) => { setScope(s); if (s !== 'all' && filters.status.length) setFilters((f) => ({ ...f, status: [] })) }
  const people: TicketPerson[] = [...new Map(data.tickets.filter((t) => t.assignee).map((t) => [t.assignee!.id, { id: t.assignee!.id, name: t.assignee!.name, color: t.assignee!.color }])).values()]
  const filterCount = ticketFilterCount(filters)
  const inScope = data.tickets.filter((t) => scopeOf(t, scope) && keepsTicket(t, filters))
  const list = filterByQuery(inScope, query, (t) => ({ fields: [t.number, t.subject, t.body, t.category, t.projectName, t.projectNumber, t.client, t.assignee?.name ?? ''] }))
  const here = withFrom('/tickets', from)

  /* (S46B, M1) New ticket — (Dane's Tickets review, 2026-10-26) one form: the project is its first field, the project tab's compose below it */
  const raise = data.raise
  const sheet = useSheetLayout()
  /* the project the compose is for — kept while the dialog closes, so its words never empty mid-way */
  const [composeFor, setComposeFor] = useState<TicketProject | null>(null)
  const [composing, setComposing] = useState(false)
  /* the projects this member may raise on, named "Name · P-number" in the form's select */
  const raisable = (raise?.projects ?? []).filter((x) => !x.blocked)
  const projectLabel = (x: TicketProject) => `${x.name} · ${x.number}`
  const startNew = (projectId?: string | null) => {
    if (!raise) { snackbar({ message: 'There’s no project you can raise an issue on' }); return }   // (invented copy) · (the calm UI build 2026-10-27, 3-37) "Issues" on screen
    setComposeFor((projectId ? raisable.find((x) => x.id === projectId) : null) ?? null); setComposing(true)
  }
  const newParam = params.get('new') === '1' ? params.get('project') ?? '' : null
  useEffect(() => {
    if (newParam === null) return
    window.setTimeout(() => startNew(newParam || null), 0)   // opened once the address is read (never a set-state inside the effect's body)
    const next = new URLSearchParams(params.toString()); next.delete('new'); next.delete('project')
    const q = next.toString(); router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
  }, [newParam])   // eslint-disable-line react-hooks/exhaustive-deps -- once per arrival
  /* the compose's Assigned to: the project's team first, then the studio — the tab's own order (`teamFor`) */
  /* (Dane's Tickets review — Vicky's call) only who may work on the picked project — before a pick, Owners and Admins */
  const composeTeam: TicketTeamMember[] = raise
    ? raise.members.filter((m) => mayTakeTicket(m, composeFor?.teamIds ?? [])).map((m) => ({ ...m, onTeam: !!composeFor?.teamIds.includes(m.id) })).sort((a, b) => Number(b.onTeam) - Number(a.onTeam) || a.name.localeCompare(b.name))
    : []
  const add = async (i: NewTicketInput) => {
    const at = composeFor
    if (!at) return false
    try {
      const r = await createTicket(at.id, i)
      if ('error' in r) { snackbar({ message: couldnt('add the issue', refusalOf(r.error)) }); return false }
      setComposing(false); setScope((x) => (x === 'done' ? 'all' : x))   // (REG-6348) the new issue in sight — the list it is on, never the Closed one
      snackbar({ message: `${r.number} added — ${greetName(at.client)} sees it on their page` })   // the project tab's words
      router.refresh(); void load(r.id)
      return true
    } catch { snackbar({ message: 'Couldn’t add the issue — please try again' }); return false }
  }
  const first = data.tickets.length === 0
  useRememberShape(STUDIO_TICKETS_SHAPE, first)   // (REG-708) the loader draws the first-run card next time while there is none
  /* (the calm UI build 2026-10-27, 1-45) the loader draws as many cards as the page opens on (before a search or a filter) — (REG-6348) All now */
  const openCount = data.tickets.filter((t) => scopeOf(t, opensOn)).length   // (REG-7013) the list the studio's Issues opens on
  useEffect(() => { if (openCount) setCountPref(STUDIO_TICKETS_COUNT_KEY, openCount) }, [openCount])
  const newButton = raise && !first ? (sheet ? (
    <Tooltip label={`New ${wordsFor('issues').one}`} shortcut="create"><IconButton icon="add" label={`New ${wordsFor('issues').one}`} variant="filled" onClick={() => startNew()} data-kb="create" data-kb-label={`New ${wordsFor('issues').one}`} data-testid="studio-new-ticket" /></Tooltip>
  ) : (
    <span data-kb="create" data-kb-label={`New ${wordsFor('issues').one}`}><Button iconStart={<Icon name="add" size={20} />} onPress={() => startNew()} data-testid="studio-new-ticket">{`New ${wordsFor('issues').one}`}</Button></span>
  )) : null
  return (
    <PageReveal skeleton={<GhostShape first={first}><StudioTicketsGhost raise={!!raise} /></GhostShape>}>
      <div className={pageStyles.body} data-testid="studio-tickets">
        {/* (S46 — REG-2524) a rail place of its own, as Tasks is: the L1 header, its New ticket in the actions */}
        {/* (the calm UI build 2026-10-27, 3-37 · 1-10 · T-01) "Issues" on screen, the client's word — /tickets, its testids and ⌘K's old words stay */}
        <PageHeader title={wordsFor('issues').place} actions={newButton} />
        <div className={pageStyles.content}>
          {data.tickets.length ? (
            <div className={styles.tab}>
              <div className={styles.bar}>
                {/* (the consistency round 2026-11-25 — A4-11 · R9, REG-6348) which issues the list shows is the house scope pill, on the left as every list's —
                    "All issues · 4 ▾" with Open · Closed (each with its count) in its menu; it was a row of chips at a desk and opened on Open */}
                <span className={styles.chips}><IssuesScope tickets={data.tickets} scope={scope} opensOn={opensOn} onPick={pickScope} /></span>
                <span className={styles.actions}>
                  <ToolbarSearch query={query} onQuery={setQuery} placeholder="Search number, subject, project…" label="Search tickets" />
                  <span className={styles.filterWrap}>
                    <Tooltip label="Filters" shortcut="filters">
                      <IconButton icon="filter_list" label={filterCount ? `Filters (${filterCount} active)` : 'Filters'} onClick={() => setFiltering(true)} selected={filterCount > 0} data-kb="filters" data-kb-label="Filters" data-testid="tickets-filter-open" />
                    </Tooltip>
                    {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
                  </span>
                </span>
              </div>
              {list.length ? (
                <div className={styles.list} data-testid="ticket-list">
                  {list.map((t) => <TicketCard key={t.id} t={t} now={data.now} showProject onOpen={() => { void load(t.id) }} />)}
                </div>
              ) : (
                <EmptyState icon="handyman" tone="plain" testId="tickets-none" title={query.trim() ? `No issues match “${query.trim()}”` : filterCount ? 'No issues match the filters' : scope === 'open' ? 'Nothing open' : 'Nothing here yet'}
                            help={query.trim() ? 'Try a number, a word of the subject or the project’s name.' : filterCount ? 'Clear a filter to see more.' : 'Every issue the studio holds is resolved or closed.'}
                            primary={filterCount ? { label: 'Clear the filters', onPress: () => setFilters(EMPTY_TICKET_FILTERS) } : null} />
              )}
            </div>
          ) : (
            <EmptyState icon="handyman" testId="studio-tickets-empty" title="No issues yet"
                        help={`When a client reports a problem on their page — a leak, a scratch, a door that sticks — it lands on the project’s Issues and here, with their photos.${raise ? ' You can add one for them too.' : ''}`}
                        primary={raise ? { label: `New ${wordsFor('issues').one}`, icon: 'add', onPress: () => startNew(), testId: 'studio-new-ticket' } : null} />
          )}
        </div>
        <TicketsFiltersModal open={filtering} people={people} value={filters} onApply={applyFilters} onClose={() => setFiltering(false)} />
        {raise ? (<>
          {/* (Dane's Tickets review, merged 2026-10-28 — his change 7) one form: "Which project is this issue for?" is the form's Project field now */}
          <NewTicketDialog open={composing} categories={raise.categories} team={composeTeam} client={composeFor?.client ?? ''} onClose={() => setComposing(false)} onSave={add}
                           project={{ options: raisable.map(projectLabel), value: composeFor ? projectLabel(composeFor) : '', onChange: (l) => setComposeFor(raisable.find((x) => projectLabel(x) === l) ?? null) }} />
        </>) : null}
        {shown ? (
          <TicketDrawer open={!!open} ticket={shown.ticket} lines={shown.lines} team={shown.team} mayChange={shown.mayChange} me={data.me} now={data.now} showProject
                        onOpenProject={() => router.push(withFrom(`/projects/${shown.ticket.projectId}/tickets?open=${encodeURIComponent(shown.ticket.id)}`, here))}
                        onClose={() => setOpen(null)} onChanged={() => { void load(shown.ticket.id); router.refresh() }} />
        ) : null}
      </div>
    </PageReveal>
  )
}

/** (the consistency round 2026-11-25 — A4-11 · R9, REG-6348) The Issues place's scope pill — the Leads and Projects listings' grammar: the pill names
    what the list shows and its count ("All issues · 4"), the applied dot off All, its menu All · Open · Closed with their counts (the order and the
    "Closed" that holds the resolved and the closed, Dane's Tickets review). The studio's word for the place rides along (`wordsFor('issues')`).
    *(invented copy: "Open issues", "Closed issues" — the chips' Open · Closed with the place's noun, as "Open projects")* */
/* (the studio knobs 2026-11-27, call 7 — REG-7013) the list the studio opens on is the pill's first row and its rest (no applied dot on it), as
   the Leads and Projects pills: Open issues first where the lists open on the open ones, All issues first where they open on All. */
function IssuesScope({ tickets, scope, opensOn, onPick }: { tickets: TicketRow[]; scope: TicketScope; opensOn: TicketScope; onPick: (s: TicketScope) => void }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const T = wordsFor('issues')
  const all = { value: 'all' as TicketScope, label: `All ${T.many}` }, live = { value: 'open' as TicketScope, label: `Open ${T.many}` }
  const rows: { value: TicketScope; label: string }[] = [...(opensOn === 'open' ? [live, all] : [all, live]), { value: 'done', label: `Closed ${T.many}` }]
  const count = (s: TicketScope) => tickets.filter((t) => scopeOf(t, s)).length
  const current = rows.find((r) => r.value === scope) ?? rows[0]!
  return (
    <span ref={anchor} className={styles.scopeMenu} data-testid="ticket-scope" data-scope={scope} data-opens-on={opensOn}>
      <ScopePill label={`${current.label} · ${count(current.value)}`} onClick={() => setOpen((o) => !o)} open={open} scoped={scope !== opensOn} />
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.standard} role="menu" sheetTitle={`${T.One} status`}>
        {rows.map((r) => (
          <DropdownItem key={r.value} role="menuitemradio" checked={r.value === scope} meta={String(count(r.value))} testId={`ticket-scope-${r.value}`} onSelect={() => { setOpen(false); onPick(r.value) }}>{r.label}</DropdownItem>
        ))}
      </PortalMenu>
    </span>
  )
}
