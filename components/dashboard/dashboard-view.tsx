'use client'

import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { PageReveal } from '@/components/shell/page-reveal'
import { useSnackbar, useSnackbarDismiss } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'   // (UAT round 2026-11-02, row 416) the house refusal words
import { useRefreshOnReturn } from '@/components/om/use-refresh-on-return'
import { useMaisonAi } from '@/lib/maison-ai'
import { CARD_LABEL, HIDEABLE, cardsFor, type DashCardKey, type DashPrefs, type DashScope } from '@/lib/dashboard/frame'
import { ONE_COLUMN, canChangeColumn, columnOfCard, columnsOf, isStudioOrder, lineOf, lineOrders, sameColumns, sameLine, stepColumns, stepIn, toOtherColumn, type DashColumn } from '@/lib/dashboard/arrange'
import { useMediaQuery } from '@/lib/breakpoint'
import { spring, scrollBehavior } from '@/lib/motion'
import type { DashboardData } from '@/lib/dashboard/model'
import { dayActOf, dayExtrasOf, encodeDayActs, type AgendaItem } from '@/lib/dashboard/cards'
import type { InboxData } from '@/lib/dashboard/inbox'
import { markDashboardVisit, setDashboardPrefs } from '@/app/dashboard/frame-actions'
import { Greeting } from './frame/greeting'
import { PulseStrip } from './frame/pulse-strip'
import { DashFrameContext, type DashFrame, type DashMove } from './frame/frame-context'
import { ArrangeBar, useArrange, type Order, type Where } from './frame/arrange'
import { NeedsInbox } from './inbox/needs-inbox'
import { YourDayCard } from './cards/your-day-card'
import { PipelineCard } from './cards/pipeline-card'
import { ProjectsCard } from './cards/projects-card'
import { TeamCard } from './cards/team-card'
import { OnSiteCard } from './cards/on-site-card'
import { MaisonDock } from '@/components/maison-ai/dock/maison-dock'
import { CARD_COUNT_KEYS, DashboardGhost, NEEDS_COUNT_KEY, SINCE_COUNT_KEY, SINCE_SHAPE } from './dashboard-ghost'
import { DAY_SHOWN_GHOST, DAY_SHOWN_PHONE_GHOST } from './cards/card-ghosts'
import { shapeKey } from '@/lib/ghost-shape'
import { setCountPref, setFlagPref } from '@/lib/prefs'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './dashboard.module.css'

/** (brief § 4) Needs you's contract takes `next` — the first coming item of Your day, for its *all caught up* line; the inbox's lane (D2) adds
    it to the component, so the frame hands it on through the contract's own shape. */
const Inbox = NeedsInbox as unknown as ComponentType<{ data: InboxData; next: AgendaItem | null }>

/** A tab away this long, and coming back refreshes the page (his "the page refreshes when you come back to it, never under your cursor"). */
const STALE_MS = 5 * 60_000

/**
 * (pending modules S22; **the Dashboard redesigned, 2026-10-26** — his marks on https://claude.ai/artifact/5d1yTNS7mtU47teLjeP2WY, every
 * proposal Build and every question as recommended; his note "the CTAs are too much to the eyes because of primary color") **The front door**,
 * opened every morning. It answers three questions in an owner's order — **What needs me now?** (Needs you), **How is the studio doing?**
 * (Pulse), **What changed, what's coming?** (Since you were last here · Your day · Pipeline · Projects · Team · On site) — with Maison AI docked
 * at its foot like a chat input. Lane D1 owns this frame (brief § 3 · § 5 D1): the layout at every width, the greeting, Studio / Mine (Q-07),
 * hiding a card for yourself with Undo (Q-06), the visit's mark (P-02); each region is its lane's. A card the role's page doesn't hold, or the
 * member hid, is not drawn (and was never read, P-14).
 *
 * Widths (the drawn frames): ≥1025 two stacks weighted act : glance 1.75 : 1; a tablet held sideways the same at 1.5 : 1; upright, a phone held
 * sideways and a phone one column in reading order (greeting · Since · Pulse · Needs you · Your day · Projects · Pipeline · Team · On site —
 * a phone reads Needs you before Pulse). Each region sits in a slot of the frame's own, so the order is the frame's whatever a card's insides.
 *
 * (**the calm pass 2026-10-26** — his "data looks fine … visually it looks too busy", the Claude Design option he took and his six corrections,
 * brief-calm.md) The page is the grey page surface and every region a white card with no border and no shadow, 24 inside and 24 apart (the CSS
 * custom properties `--dash-card-pad` · `--dash-gap` every card reads); the greeting's one line carries Since as its link (no row of chips);
 * Pulse is four white cards; the two columns stand 2 : 1 at a desk — Needs you · Your day · On site on the left, Pipeline · Projects · Team load
 * on the right (the option's own). Phones and tablets keep the first pass's layouts, with the calmer cards.
 */
/** (the close-out round 2026-10-31, dash-d1) How the greeting's line wrapped on a phone (0 off a phone: not this memory's) — (the restore
    2026-10-31, R-06: the count is back on the line) 1 + which pieces started a line of their own: 1 the count, 2 the news. */
function phoneBreaksOf(el: Element | null): number {
  if (!el || !window.matchMedia('(max-width: 767px)').matches) return 0
  const top = (q: string) => el.querySelector(q)?.getBoundingClientRect().top ?? null
  const day = top('[data-hello="date"]'), count = top('[data-testid="greeting-needs"]'), since = top('[data-testid="since"]')
  const after = (a: number | null, b: number | null) => a !== null && b !== null && a > b + 2
  return 1 + (after(count, day) ? 1 : 0) + (after(since, count ?? day) ? 2 : 0)
}

export function DashboardView({ data }: { data: DashboardData }) {
  useMaisonAi(data.dock.asks)
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const snackbar = useSnackbar()

  /* the member's page as it stands — the server's, then their own presses at once (put back if the record refuses) */
  const [hidden, setHidden] = useState<DashCardKey[]>(data.hidden)
  const [scope, setScope] = useState<DashScope>(data.scope)
  /* (the calm Dashboard 2026-11-21 — Arrange cards) …and the order of the cards, the two columns and the one column (lib/dashboard/arrange.ts) */
  const [order, setOrder] = useState<Order>({ columns: data.columns, line: data.line })
  const servedOrder = JSON.stringify([data.columns, data.line])
  const [served, setServed] = useState({ hidden: data.hidden.join(), scope: data.scope, order: servedOrder })
  if (served.hidden !== data.hidden.join() || served.scope !== data.scope || served.order !== servedOrder) {
    setServed({ hidden: data.hidden.join(), scope: data.scope, order: servedOrder })
    setHidden(data.hidden); setScope(data.scope); setOrder({ columns: data.columns, line: data.line })
  }
  const busy = scope !== data.scope
  const on = (k: DashCardKey) => data.cards.includes(k) || (data.hidden.includes(k) && !hidden.includes(k))
  const shown = (k: DashCardKey) => on(k) && !hidden.includes(k)

  /* (P-02) the visit's mark moves once the page has drawn — never before, so this load still counts from the last sitting */
  useEffect(() => { void markDashboardVisit().catch(() => {}) }, [])
  /* (UAT round 2026-11-02 — row 631) the house hook, with the page's own rule unchanged: the tab away five minutes, the mark moves, then it reads again */
  useRefreshOnReturn({ focus: false, minAwayMs: STALE_MS, throttleMs: 0, onReturn: () => { void markDashboardVisit().catch(() => {}) } })

  /* (Q-06) hide or show cards for yourself: at once, on the record, with Undo — a card shown again that this load never read asks for its data */
  const writeCards = useMemo(() => {
    const write = async (next: DashCardKey[], prev: DashCardKey[], message: string | null) => {
      setHidden(next)
      const r = await setDashboardPrefs({ hidden: next }).catch((e: unknown) => ({ error: refusalOf(e) }))   // (UAT round 2026-11-02, row 416) the house words — "offline" only when it is
      if ('error' in r) { setHidden(prev); snackbar({ message: couldnt('change your page', r.error), key: 'dash-cards' }); return }
      if (prev.some((k) => !next.includes(k) && data.hidden.includes(k))) router.refresh()
      if (message) snackbar({ message, key: 'dash-cards', actionLabel: 'Undo', onAction: () => { void write(prev, next, null) } })
    }
    return write
  }, [data.hidden, router, snackbar])
  const cardsTo = (next: DashCardKey[]) => {
    const added = next.filter((k) => !hidden.includes(k)), removed = hidden.filter((k) => !next.includes(k))
    const message = added.length === 1 && !removed.length ? `${CARD_LABEL[added[0]!]} hidden — only for you`
      : removed.length === 1 && !added.length ? `${CARD_LABEL[removed[0]!]} is back on your page`
      : !next.length ? 'Every card is back on your page' : 'Your page changed'
    void writeCards(next, hidden, message)
  }

  /* ── (the calm Dashboard 2026-11-21 — Urban Home's U-47, Vicky's "Go for dashboard and quotes") Arrange cards: the member's own order — at
     once, on the record, put back if it is refused; a ⋮ move and Reset with Undo ── */
  const roleCards = useMemo(() => cardsFor(data.viewer.role), [data.viewer.role])
  /* a card the page draws: shown, and with something to show (a card with nothing today draws nothing — moves step over it) */
  const hasData = (k: DashCardKey) => k === 'needs' || (k === 'day' ? !!data.day : k === 'pipeline' ? !!data.pipeline : k === 'projects' ? !!data.projects : k === 'team' ? !!data.team : k === 'site' ? !!data.site?.photos.length : false)
  const drawn = (k: DashCardKey) => shown(k) && hasData(k)
  const one = useMediaQuery(ONE_COLUMN)
  const [arranging, setArranging] = useState(false)
  /* a ⋮ move or Reset glides into place (the cards' layout animation), then the page is still again */
  const [gliding, setGliding] = useState(false)
  const glide = useRef<ReturnType<typeof setTimeout> | null>(null)
  const glideNow = () => { setGliding(true); if (glide.current) clearTimeout(glide.current); glide.current = setTimeout(() => setGliding(false), 700) }
  useEffect(() => () => { if (glide.current) clearTimeout(glide.current) }, [])
  /* the writes go out one after another, so the record ends as the page does */
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  /* (the bug-hunt 2026-11-21, R3-1) the order the record holds — a refused or failed write puts the page back here, never on an earlier move that
     was never kept; a failure also drops the moves queued behind it (each was made on top of the one that failed) */
  const kept = useRef<Order>(order)
  useEffect(() => { kept.current = { columns: data.columns, line: data.line } }, [data.columns, data.line])
  const failures = useRef(0)
  /* (the bug-hunt 2026-11-21, R3-2) a move's Undo takes back that move only — offered while it is the latest, withdrawn once another one is made */
  const moveSeq = useRef(0)
  const dismiss = useSnackbarDismiss()
  const writeOrder = (next: Order, prev: Order, message: string | null, after?: () => void) => {
    setOrder(next)
    const patch = {
      ...(sameColumns(next.columns, prev.columns) ? {} : { columns: sameColumns(next.columns, columnsOf(roleCards, null)) ? null : next.columns }),
      ...(sameLine(next.line, prev.line) ? {} : { line: sameLine(next.line, lineOf(roleCards, null)) ? null : next.line }),
    }
    if (!('columns' in patch) && !('line' in patch)) return
    const mine = ++moveSeq.current
    if (!message) dismiss('dash-order')   // a drag, a keyboard drop or an Undo: an earlier move's Undo would take this one back too
    const failedBefore = failures.current
    type Written = { ok: true; prefs: DashPrefs } | { error: string | null } | { dropped: true }
    const run: Promise<Written> = queue.current
      .then((): Promise<Written> => (failures.current !== failedBefore ? Promise.resolve({ dropped: true }) : setDashboardPrefs(patch)))
      .catch((e: unknown) => ({ error: refusalOf(e) }))   // (R3-3) a network error has no reason to say: the house words, "offline" when it is
    queue.current = run
    void run.then((r) => {
      if ('dropped' in r) return
      if ('error' in r) { failures.current++; setOrder(kept.current); snackbar({ message: couldnt('move the card', r.error), key: 'dash-order' }); return }
      kept.current = { columns: columnsOf(roleCards, r.prefs.columns), line: lineOf(roleCards, r.prefs.line) }
      if (message && moveSeq.current === mine) snackbar({ message, key: 'dash-order', actionLabel: 'Undo', onAction: () => { glideNow(); writeOrder(prev, next, null) } })
      after?.()
    })
  }
  /* where a card stands, for the live region (a screen reader's words) */
  const where: Where = (k, o) => {
    if (one) { const list = o.line.filter(drawn); return `${list.indexOf(k) + 1} of ${list.length}` }
    const c = columnOfCard(o.columns, k) ?? 'act'
    const list = o.columns[c].filter(drawn)
    return `${c === 'act' ? 'left' : 'right'} column, ${list.indexOf(k) + 1} of ${list.length}`
  }
  const pageRef = useRef<HTMLDivElement>(null)
  const actRef = useRef<HTMLDivElement>(null)
  const glanceRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const arrange = useArrange({
    on: arranging, one, order, setOrder, drawn, label: (k) => CARD_LABEL[k], where,
    commit: (next, prev) => writeOrder(next, prev, null),
    refs: { page: pageRef, act: actRef, glance: glanceRef },
  })
  /* a ⋮ move: the card glides to its place, the snackbar says so with Undo, and the ⋮ it was moved from keeps the focus */
  const moveTo = (k: DashCardKey, next: Order, words: string) => {
    glideNow()
    writeOrder(next, order, `${CARD_LABEL[k]} ${words}`)
    requestAnimationFrame(() => {
      const el = pageRef.current?.querySelector<HTMLElement>(`[data-testid="menu-${k}"]`)
      el?.focus({ preventScroll: true })
      el?.closest('[data-slot]')?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() })
    })
  }
  const moves = (k: DashCardKey): DashMove[] => {
    if (!drawn(k)) return []
    const out: DashMove[] = []
    if (one) {
      const up = stepIn(order.line, k, -1, drawn), down = stepIn(order.line, k, 1, drawn)
      if (up) out.push({ key: 'up', label: 'Move up', run: () => moveTo(k, { ...order, line: up }, 'moved up') })
      if (down) out.push({ key: 'down', label: 'Move down', run: () => moveTo(k, { ...order, line: down }, 'moved down') })
      return out
    }
    const up = stepColumns(order.columns, k, -1, drawn), down = stepColumns(order.columns, k, 1, drawn)
    const other = canChangeColumn(order.columns, k, drawn) ? toOtherColumn(order.columns, k, drawn) : null
    if (up) out.push({ key: 'up', label: 'Move up', run: () => moveTo(k, { ...order, columns: up }, 'moved up') })
    if (down) out.push({ key: 'down', label: 'Move down', run: () => moveTo(k, { ...order, columns: down }, 'moved down') })
    if (other) out.push({ key: 'other', label: 'Move to the other column', run: () => moveTo(k, { ...order, columns: other }, 'moved to the other column') })
    return out
  }
  const atStudio = isStudioOrder(roleCards, order.columns, order.line)
  const reset = () => {
    if (atStudio) return
    glideNow()
    writeOrder({ columns: columnsOf(roleCards, null), line: lineOf(roleCards, null) }, order, 'Your Dashboard is back in the studio’s order')
  }
  const enter = () => {
    setArranging(true)
    requestAnimationFrame(() => requestAnimationFrame(() => barRef.current?.focus({ preventScroll: true })))
  }
  const leave = () => {
    arrange.release()
    glideNow()   // the cards close up under the bar as it goes, as they made room for it
    setArranging(false)
    requestAnimationFrame(() => pageRef.current?.querySelector<HTMLElement>('[data-testid="page-menu"]')?.focus({ preventScroll: true }))
  }
  /* Escape leaves the mode — unless a card is on the move (Escape puts it back) or a menu, a pane or a sheet has the keyboard */
  const leaveRef = useRef(leave)
  useEffect(() => { leaveRef.current = leave })
  const busyRef = useRef(arrange.busy)
  useEffect(() => { busyRef.current = arrange.busy })
  useEffect(() => {
    if (!arranging) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || busyRef.current()) return
      if (document.querySelector('[data-om-menu], [role="dialog"]')) return
      e.preventDefault()
      leaveRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [arranging])

  /* (the bug-hunt 2026-11-21 — FX3's question 1) while the page is arranged, the house snackbar starts where the cards start: at a desk the left
     column's grips stand in the page's margin, just left of the cards, where the bar's Undo sat over them. The house offset pattern (as the dock
     lifts it, `--bottom-dock`): written on the root while arranging, read by components/om/snackbar.module.css at ≥1025 only — every smaller
     width keeps its place (its grips sit inside the cards' heads) */
  useEffect(() => {
    if (!arranging) return
    const root = document.documentElement
    const el = actRef.current
    if (!el) return
    const write = () => root.style.setProperty('--snackbar-left', `${Math.max(0, Math.round(el.getBoundingClientRect().left))}px`)
    write()
    const ro = new ResizeObserver(write)
    ro.observe(el)
    window.addEventListener('resize', write)
    return () => { ro.disconnect(); window.removeEventListener('resize', write); root.style.removeProperty('--snackbar-left') }
  }, [arranging])

  const frame: DashFrame = {
    hide: (k) => { if (!hidden.includes(k)) cardsTo([...hidden, k]) }, canHide: (k) => (HIDEABLE as readonly string[]).includes(k),
    moves, arranging, grip: arrange.grip,
  }

  /* (Q-07) Studio / Mine: at once, remembered on the record, the address saying it (a reload, a Back keep it) */
  const toScope = async (next: DashScope) => {
    const prev = scope
    setScope(next)
    const r = await setDashboardPrefs({ scope: next }).catch((e: unknown) => ({ error: refusalOf(e) }))   // (row 416)
    if ('error' in r) { setScope(prev); snackbar({ message: couldnt(`show ${next === 'mine' ? 'your own work' : 'the studio'}`, r.error), key: 'dash-scope' }); return }
    const params = new URLSearchParams(search.toString())
    if (next === 'mine') params.set('scope', 'mine'); else params.delete('scope')
    const to = `${pathname}${params.size ? `?${params}` : ''}`
    if (to === `${pathname}${search.size ? `?${search}` : ''}`) router.refresh(); else router.replace(to, { scroll: false })
  }

  /* (REG-708) the loader and the reveal draw one ghost — the shell's seed and what this browser saw last; the page tells the NEXT loader what it
     held (the Needs you rows, the Since chips, each glance card's rows) as it leaves, never while its own reveal is on screen (the reveal would
     change under the eye) */
  const memory = useRef({ needs: 0, needsOk: 0, since: 0, day: 0, week: 0, projects: 0, team: 0, crew: 0, site: 0, dayActs: 0, dayMenus: 0, pipelineQuiet: 0, helloBreaks: 0 })
  useEffect(() => {
    /* (the close-out round 2026-10-31, dash-d1) …and Your day's rows as drawn: each row's one action (Call · Directions · none — a meeting's
       Directions go once its time has passed) and whether the rows keep a ⋮ column (a phone's four), so the ghost's rows wrap where the page's do */
    const todays = data.day ? data.day.items.filter((x) => x.day === data.day!.today) : []
    memory.current = {
      needs: data.needs.rows.length, since: data.since?.chips.length ?? 0,
      needsOk: data.needs.rows.filter((r) => r.ok).length,   // (r19 regression 2026-12-03 — REG-8191) the approvals the band draws whole, so the ghost draws them too
      day: todays.length, week: data.day?.items.length ?? 0, projects: data.projects?.lines.length ?? 0,
      team: (data.team?.lines.length ?? 0) + (data.team?.nobody ? 1 : 0), crew: data.team?.contractors ? 1 : 0, site: data.site?.photos.length ?? 0,
      dayActs: encodeDayActs(todays.slice(0, DAY_SHOWN_GHOST).map(dayActOf)), dayMenus: todays.slice(0, DAY_SHOWN_PHONE_GHOST).some(dayExtrasOf) ? 1 : 0, pipelineQuiet: data.pipeline?.quiet ?? 0,
      /* (dash-d1) the greeting's line on a phone — the day's name, the count and the news's words decide where it wraps; 0 = not read here (a
         wider screen) */
      helloBreaks: phoneBreaksOf(document.querySelector('[data-testid="greeting-line"]')),
    }
  })
  useEffect(() => {
    const save = () => {
      const m = memory.current
      setCountPref(NEEDS_COUNT_KEY, m.needs); setCountPref(SINCE_COUNT_KEY, m.since); setFlagPref(shapeKey(SINCE_SHAPE), m.since === 0)
      for (const k of ['day', 'week', 'projects', 'team', 'crew', 'site', 'dayActs', 'dayMenus', 'pipelineQuiet', 'needsOk'] as const) setCountPref(CARD_COUNT_KEYS[k], m[k])
      if (m.helloBreaks > 0) setCountPref(CARD_COUNT_KEYS.helloBreaks, m.helloBreaks)
    }
    window.addEventListener('pagehide', save)
    return () => { window.removeEventListener('pagehide', save); save() }
  }, [])

  /* (brief § 4) Needs you's "all caught up" names what is next: Your day's first item still ahead — today or after, not done, not over (D3's
     own rule for its agenda: a meeting past its end and a task ticked today stay on the day, greyed or ticked, but are no longer next) */
  const next = data.day?.items.find((x) => x.day >= data.today && !x.done && !x.ended) ?? null
  const slot = (key: string, node: ReactNode) => <div className={styles.slot} data-slot={key}>{node}</div>
  /* (the calm Dashboard 2026-11-21 — Arrange cards) the cards in the member's order: each column's in turn at a desk and a tablet held sideways,
     the one column's by CSS order (`--slot-order`) where the columns dissolve. A card glides to its place while it is arranged or moved
     (motion's layout, the boards' `spring.settle`); at rest a change lands at once, as before. */
  const live = arranging || gliding || !!arrange.lifted
  const orders = lineOrders(order.line)
  const nodeOf = (k: DashCardKey): ReactNode => k === 'needs' ? <Inbox data={data.needs} next={next} /> : k === 'day' ? <YourDayCard data={data.day} />
    : k === 'site' ? <OnSiteCard data={data.site} /> : k === 'pipeline' ? <PipelineCard data={data.pipeline} /> : k === 'projects' ? <ProjectsCard data={data.projects} />
    : k === 'team' ? <TeamCard data={data.team} /> : null
  const cardSlot = (k: DashCardKey) => (shown(k) ? (
    <motion.div key={k} className={styles.slot} data-slot={k} data-card-slot="" data-lifted={arrange.lifted === k || undefined} data-held={arrange.held === k || undefined}
                layoutId={`dash-card-${k}`} layout="position" transition={live ? spring.settle : { duration: 0 }} style={{ ['--slot-order' as string]: orders[k] }}>
      {nodeOf(k)}
    </motion.div>
  ) : null)
  /* an empty column while arranging, at a desk: where a card may go (no card there at rest — the other column takes the width) */
  const empty = (c: DashColumn) => (arranging && !order.columns[c].some(drawn) ? <div className={styles.dropZone} data-testid={`arrange-empty-${c}`}>Drop a card here</div> : null)

  return (
    <DashFrameContext.Provider value={frame}>
      <PageReveal skeleton={<DashboardGhost order={order} />}>
        <div ref={pageRef} className={`${pageStyles.body} ${styles.page}`} data-testid="dashboard" data-scope={scope} data-arranging={arranging || undefined} aria-busy={busy || undefined}>
          <div className={styles.content}>
            {slot('greeting', <Greeting data={{ ...data, scope }} hidden={hidden} onScope={(s) => { void toScope(s) }} onCards={cardsTo} busy={busy}
                                        arranging={arranging} onArrange={() => (arranging ? leave() : enter())} />)}
            {shown('pulse') ? slot('pulse', <PulseStrip data={data.pulse} />) : null}
            {arranging ? slot('arrange', <ArrangeBar ref={barRef} one={one} said={arrange.said} onReset={reset} onDone={leave}
                                                     resetWhy={atStudio ? 'Your Dashboard is in the studio’s order' : null} />) : null}
            <div className={styles.grid} data-arranging={arranging || undefined}>
              <div ref={actRef} className={styles.act}>
                {order.columns.act.map(cardSlot)}
                {empty('act')}
              </div>
              <div ref={glanceRef} className={styles.glance}>
                {order.columns.glance.map(cardSlot)}
                {empty('glance')}
              </div>
            </div>
          </div>
          <MaisonDock data={data.dock} />
        </div>
      </PageReveal>
    </DashFrameContext.Provider>
  )
}
