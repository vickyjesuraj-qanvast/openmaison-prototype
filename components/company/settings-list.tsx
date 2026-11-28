'use client'

import Link from 'next/link'
import { createContext, useContext, useEffect, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { SearchBar } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { GhostHead, GhostHead2 } from '@/components/shell/ghost-kit'
import { PageReveal } from '@/components/shell/page-reveal'
import { PageHeader } from '@/components/shell/page-header'
import { PageHeaderL2 } from '@/components/shell/page-header-l2'
import { useSignedInRole } from '@/components/shell/access-gate'
import { leaveThen } from './leave-guard'
import { DeskInset } from '@/components/om/table-columns'   // (One Settings 2026-11-28, fx13-f)
import { bringCardIntoView } from './use-hash-landing'
import { settingsGroupsFor, SETTINGS_ROWS, type SettingsRow } from '@/lib/company/sections'
import { SETTINGS_ELSEWHERE, marks, settingsHits, type SettingsHit } from '@/lib/global-search/model'
import { MOBILE, PHONE_SIDEWAYS, screenOnly } from '@/lib/breakpoint'
import { backLabel, fromLabel } from '@/lib/nav'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './settings-list.module.css'

/**
 * (One Settings 2026-11-27 — Vicky's marks C1 · C3 · C4 · C11, "as recommended") **Settings' list** — Company's pages and Settings' modules as one
 * grouped list (lib/company/sections.ts `SETTINGS_GROUPS`), the rows this member opens (`settingsGroupsFor`). Two ways it is drawn:
 *   - `pane` — a desk's left column beside the open row (CompanyShell): "Settings" as its head, the search, the groups; the open row marked
 *     with the house selected look (the rail's — purple only for the place). 240 wide from 1025, 200 at 768–1024; a phone never draws it.
 *   - `page` — a phone's own page (`/settings` with no `section`, ≤767 and a phone held sideways): the search and the groups as One Line rows
 *     (the phone's More rows look), each opening its row as a screen of its own with Back to this list.
 * The search finds rows and the cards inside them by today's words and the old ones (⌘K's own entries, `settingsHits`), grouped by row while
 * typing; ↑ ↓ walk the results, Enter opens one, Esc clears; a card opens its row at the card and takes the focus. What waits in a row is a quiet
 * count beside it (the Company panel's: templates and Price book items awaiting an OK, asks for AI credits) — nothing hidden without a count.
 * *(invented copy: "Search settings", "Settings found")*
 */

/* ── the phone model: a phone (≤767) and a phone held sideways (lib/breakpoint.ts PHONE_SIDEWAYS) take the list as a page of its own ── */
const PHONE_MODEL = screenOnly(`${MOBILE}, ${PHONE_SIDEWAYS}`)
const subscribe = (cb: () => void) => { const m = window.matchMedia(PHONE_MODEL); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
/**
 * Whether the list is a page of its own here (a phone, upright or sideways). The server answers **yes**: the markup it sends a row page carries no
 * level-1 marker (`data-om-l1-header`, which puts the phone's top bar and dock up), so a phone never flashes them while the page loads; a desk
 * swaps to its own header on the first client render, under the page's ghost (PageReveal holds a server-rendered page until it is ready).
 */
export function usePhoneModel(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_MODEL).matches, () => true)
}

/** (One Settings 2026-11-28, fx13-f) What the list's pane takes from the row beside it: 240 from 1025, 200 at 768–1024 (settings-list.module.css
    `.pane`), none where the list is a page of its own (a phone) or no row has it beside it — read by the row's tables (`DeskInset`,
    components/om/table-columns.ts). Its presence, not its box: under the page's ghost the row is mounted but not yet drawn. */
const settingsPaneWidth = (): number =>
  !document.querySelector('[data-testid="settings-list"][data-variant="pane"]') || window.matchMedia(PHONE_MODEL).matches ? 0 : window.innerWidth > 1024 ? 240 : 200

/* ── what waits in a row: the rail's badge counts (lib/leads/tasks.ts `railBadges`), handed down by the Company and Settings layouts ── */
/* (REG-7171) the search's groups for Finance's and Reports' pages — places on the menu now, said so *(invented copy)* */
const ELSEWHERE = [
  { key: SETTINGS_ELSEWHERE.finance, label: 'Finance · on the menu' },
  { key: SETTINGS_ELSEWHERE.reports, label: 'Reports · on the menu' },
] as unknown as SettingsRow[]
const Counts = createContext<Record<string, number>>({})
export function SettingsCounts({ counts, children }: { counts: Record<string, number>; children: ReactNode }) {
  /* (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") here, above every Settings page — the Price book, Members and
     Materials draw their frame themselves, below their tables' column model: a row's tables rest a column where the list beside them leaves
     their frame narrower than they need (their `deskHiddenBelow` widths read against the window less the list) */
  return <Counts.Provider value={counts}><DeskInset value={settingsPaneWidth}>{children}</DeskInset></Counts.Provider>
}
/** A row's count in the Company panel's own words: "2 approvals" (Templates, the Price book), "1 ask" (Plan & AI credits). */
function countOf(row: string, counts: Record<string, number>): string | null {
  const n = row === 'templates' ? counts['company:templates'] : row === 'price-book' ? counts['company:price-book'] : row === 'plan' ? counts['company:plan'] : 0
  if (!n || n <= 0) return null
  return row === 'plan' ? `${n} ${n === 1 ? 'ask' : 'asks'}` : `${n} ${n === 1 ? 'approval' : 'approvals'}`
}

/* ── a card a search result opened on another row: the new page's list gives it the focus once the page is in (the studio-wide search's arrival
   brings it into view and marks it, components/shell/global-search.tsx) ── */
let pendingCard: string | null = null
const cardOf = (anchor: string) => document.getElementById(anchor) ?? document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(anchor)}"]`)
const settled = (el: HTMLElement) => !el.closest('[inert]') && el.getClientRects().length > 0
function focusCard(el: HTMLElement) {
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
/** The line under a result, without the row the group already names ("Settings › Lead management · where a lead can come from" → its end). */
const subOf = (h: SettingsHit) => { const at = h.sub.indexOf(' · '); return at < 0 ? h.sub : h.sub.slice(at + 3) }
const Marked = ({ text, q }: { text: string; q: string }) => <>{marks(text, q).map((p, i) => (p.hit ? <mark key={i} className={styles.mark}>{p.text}</mark> : <span key={i}>{p.text}</span>))}</>

export function SettingsList({ current, variant = 'pane' }: {
  /** the open row's key (`SETTINGS_ROWS`), marked; none on a phone's list page */
  current: string | null
  variant?: 'pane' | 'page'
}) {
  const role = useSignedInRole()
  const router = useRouter()
  const counts = useContext(Counts)
  const groups = settingsGroupsFor(role)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const hits = useMemo(() => settingsHits(q, role), [q, role])
  /* the results by the row that holds them — the rows in the order of their best result, each row's results best first */
  const found = useMemo(() => {
    const out: { row: SettingsRow; hits: SettingsHit[] }[] = []
    for (const h of hits) {
      let g = out.find((x) => x.row.key === h.row)
      if (!g) { const row = SETTINGS_ROWS.find((r) => r.key === h.row) ?? ELSEWHERE.find((r) => r.key === h.row); if (!row) continue; g = { row, hits: [] }; out.push(g) }
      g.hits.push(h)
    }
    return out
  }, [hits])
  const flat = found.flatMap((g) => g.hits)
  const at = Math.min(active, Math.max(0, flat.length - 1))
  const id = useId()
  const optionId = (i: number) => `${id}-hit-${i}`

  /* a card opened from another row's search: focus it once its page is in */
  useEffect(() => {
    const anchor = pendingCard
    if (!anchor) return
    pendingCard = null
    let tries = 0, t: ReturnType<typeof setTimeout> | null = null
    const tick = () => { const el = cardOf(anchor); if (el && settled(el)) { focusCard(el); return } if (++tries < 60) t = setTimeout(tick, 100) }
    t = setTimeout(tick, 60)
    return () => { if (t) clearTimeout(t) }
  }, [])

  const open = (h: SettingsHit | undefined) => {
    if (!h) return
    const hash = h.href.includes('#') ? h.href.slice(h.href.indexOf('#') + 1) : ''
    setQ(''); setActive(0)
    /* a card on the row already open: only the hash moves — bring it into view and give it the focus */
    const here = hash && h.row === current ? cardOf(hash) : null
    if (here) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${hash}`)
      bringCardIntoView(here, !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      focusCard(here)
      return
    }
    if (hash) pendingCard = hash
    leaveThen(() => router.push(h.href))   // (UX audit S2) an unsaved Settings form asks first
  }
  const onKeyDown = (e: { key: string; preventDefault: () => void }) => {
    if (!q.trim() || !flat.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(at + 1, flat.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(at - 1, 0)) }
  }
  const typing = q.trim().length > 0
  let i = -1
  return (
    <nav className={variant === 'page' ? styles.page : styles.pane} aria-label="Settings" data-testid="settings-list" data-variant={variant}>
      {variant === 'pane' ? <h2 className={styles.head}>Settings</h2> : null}
      <div className={styles.search}>
        <SearchBar appearance="outlined" size="md" placeholder="Search settings" aria-label="Search settings" className={styles.field}
                   value={q} onChange={(v) => { setQ(v); setActive(0) }} onSubmit={() => open(flat[at])} onKeyDown={onKeyDown}
                   aria-autocomplete="list" aria-controls={typing ? `${id}-found` : undefined} aria-activedescendant={typing && flat.length ? optionId(at) : undefined}
                   data-testid="settings-search" />
      </div>
      <div className={styles.groups}>
        {typing ? (
          flat.length ? (
            <div role="listbox" id={`${id}-found`} aria-label="Settings found" className={styles.found}>
              {found.map((g) => (
                <div key={g.row.key} role="group" aria-label={g.row.label} className={styles.group}>
                  <span className={styles.groupTitle} role="presentation">{g.row.label}</span>
                  {g.hits.map((h) => {
                    i += 1
                    const n = i
                    return (
                      <div key={h.id} id={optionId(n)} role="option" aria-selected={n === at} data-active={n === at || undefined} className={styles.hit}
                           data-testid="settings-hit" data-hit={h.id} data-href={h.href}
                           onMouseMove={() => { if (at !== n) setActive(n) }} onMouseDown={(e) => e.preventDefault()} onClick={() => open(h)}>
                        <span className={styles.hitTitle}><Marked text={h.title} q={q} /></span>
                        <span className={styles.hitSub}>{subOf(h)}</span>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.empty} role="status" data-testid="settings-search-empty">Nothing matches “{q.trim()}”</p>   /* the studio-wide search's own words */
          )
        ) : groups.map((g) => (
          <div key={g.key} className={styles.group} role="group" aria-label={g.title} data-group={g.key}>
            <span className={styles.groupTitle} role="presentation">{g.title}</span>
            {g.rows.map((r) => {
              const on = r.key === current
              const count = countOf(r.key, counts)
              return (
                <Link key={r.key} href={r.href} className={styles.row} aria-current={on ? 'page' : undefined} aria-label={count ? `${r.label} (${count})` : undefined}
                      data-testid="settings-row" data-row={r.key} onClick={() => setQ('')}>
                  <RowFace row={r} on={on} count={count} variant={variant} />
                </Link>
              )
            })}
          </div>
        ))}
      </div>
    </nav>
  )
}

/** A row's face — its glyph, its name, what waits there, a phone's chevron — the same for the list and its ghost, so the two can't drift. */
function RowFace({ row, on, count, variant, ghost = false }: { row: SettingsRow; on: boolean; count: string | null; variant: 'pane' | 'page'; ghost?: boolean }) {
  return (
    <>
      <span className={styles.rowIcon}><Icon name={row.icon} size={20} weight={300} fill={on} /></span>
      <span className={styles.rowText}>
        <span className={styles.rowLabel}>{row.label}</span>
        {count ? <span className={styles.count} data-testid={ghost ? undefined : 'settings-row-count'}>{count}</span> : null}
      </span>
      {variant === 'page' ? <span className={styles.chev}><Icon name="chevron_right" size={20} weight={300} /></span> : null}
    </>
  )
}

/**
 * The list's ghost — one piece, the same on every row (REG-708: a ghost draws the page's own classes and words). (One Settings 2026-11-27, the
 * coordinator's ask on Needs Vicky 4) It draws **the list itself**, not bones: "Settings", the search field, the group titles, this member's rows
 * with their glyphs and counts and the open row marked — the list is identical on every row, so moving between rows never blinks it (as the rail
 * never blinks); only the row's own content (its header, its tabs, its cards) stays bones. Inert and hidden from assistive tech (the page's own list
 * answers), and set above the ghost's sweep, so it reads exactly as the list it hands over to. `pane` beside a row (CompanyGhostFrame), `page` a
 * phone's list page.
 */
export function SettingsListGhost({ variant = 'pane', current = null }: { variant?: 'pane' | 'page'; /** the open row, marked as the page marks it */ current?: string | null }) {
  const groups = settingsGroupsFor(useSignedInRole())
  const counts = useContext(Counts)   // the layouts hand the counts to the loader too
  return (
    <div className={variant === 'page' ? `${styles.page} ${styles.ghostList}` : `${styles.pane} ${styles.paneGhost} ${styles.ghostList}`} aria-hidden inert data-variant={variant}>
      {variant === 'pane' ? <span className={styles.head}>Settings</span> : null}
      <div className={styles.search}>
        <SearchBar appearance="outlined" size="md" placeholder="Search settings" aria-label="Search settings" className={styles.field} />
      </div>
      <div className={styles.groups}>
        {groups.map((g) => (
          <div key={g.key} className={styles.group}>
            <span className={styles.groupTitle}>{g.title}</span>
            {g.rows.map((r) => {
              const on = r.key === current
              return (
                <span key={r.key} className={styles.row} aria-current={on ? 'page' : undefined} data-ghost-row={r.key}>
                  <RowFace row={r} on={on} count={countOf(r.key, counts)} variant={variant} ghost />
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Whether this member's Settings is a list at all — Accounting's is one row (Finance rules), drawn alone as today's forced module was. */
export function useHasSettingsList(): boolean {
  return settingsGroupsFor(useSignedInRole()).reduce((n, g) => n + g.rows.length, 0) > 1
}

/**
 * (C3) A phone's Settings: `/settings` with no `section` is the list as a page — the level-1 header "Settings" (the phone's bar and dock stay), the
 * search, the groups. Opened from somewhere (`?from=`), its header is the L2 one with Back there. Its ghost is `SettingsListPageGhost`.
 */
export function SettingsListPage({ from, origin, backTo, skeleton, reveal = true }: { from?: string; /** a record it was opened from: its name, and what Back says */ origin?: string; backTo?: string; skeleton: ReactNode
  /** (One Settings landing 2026-11-28) false: the page's own PageReveal wraps it (CompanyShell's `reveal`) */ reveal?: boolean }) {
  const page = (
      <div className={pageStyles.body}>
        {from ? <PageHeaderL2 backHref={from} backLabel={backTo ?? backLabel(from, { fallback: 'Back' })} crumbs={[{ label: origin ?? fromLabel(from) ?? 'Back', href: from }]} title="Settings" />
          : <PageHeader title="Settings" />}
        <div className={`${pageStyles.content} ${styles.pageContent}`} data-testid="settings-list-page">
          <SettingsList current={null} variant="page" />
        </div>
      </div>
  )
  return reveal ? <PageReveal skeleton={skeleton}>{page}</PageReveal> : page
}
/** The phone list page's ghost inside a ghost sheet: its header ("Settings", or the L2 one opened from somewhere) and the list's ghost — what
    CompanyGhostFrame's `phonePage` draws on a phone. */
export function SettingsListPageGhost({ from = false }: { from?: boolean }) {
  return (
    <>
      {from ? <GhostHead2 crumb={64} title={SETTINGS_TITLE_W} /> : <GhostHead title={SETTINGS_TITLE_W} />}
      <div className={`${pageStyles.content} ${styles.pageContent}`} aria-hidden><SettingsListGhost variant="page" /></div>
    </>
  )
}
/** "Settings" in the header's title type — its bar's width. */
const SETTINGS_TITLE_W = 81
