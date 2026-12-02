'use client'

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { ChipRail } from '@/components/om/chip-rail'
import { Icon } from '@/components/om/icon'
import { ScopePill } from '@/components/om/scope-pill'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSheetLayout } from '@/components/om/sheet'
import { useMediaQuery } from '@/lib/breakpoint'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { UNCOUNTED_VIEWS, groupOf } from '@/lib/projects/tabs'
import { useProjectContext } from './project-context'
import { opensProjectView } from '@/lib/settings/roles'
import styles from './project-views.module.css'

/** (REG-4720) Under a finger, held upright — the project page's `UPRIGHT` (components/projects/overview/upright.ts) with no hover; the same words as
 *  project-views.module.css's ghost rule. */
const VIEWS_UPRIGHT = '(hover: none) and (min-width: 768px) and (max-width: 1024px) and (orientation: portrait), (hover: none) and (min-width: 768px) and (max-width: 1024px) and (orientation: landscape) and (max-height: 500px)'

/** The views a viewer may open in a slug's group (Money only for whoever sees money, F-17; parity map, PR-022 — Accounting's Files alone). */
export function viewsFor(slug: string, money: boolean, role?: string | null) {
  return groupOf(slug).views.filter((v) => (v.slug !== 'money' || money) && opensProjectView(role, v.slug))
}

/**
 * (simplify S-03 · S-04 — the build's contract A) The view switch of a grouped tab — Tasks (All tasks · Compliance), Client (Updates · Messages ·
 * Tickets · Questionnaire), Design (Choices · Floor plan · Designs), Files & notes (Files · Notes & Logs · Activity): the house Chips (single), each
 * view with its own share of the strip's count ("Messages · 1"), Compliance with none (S-06). A press goes to the view's own address, keeping
 * `?from=` — every view keeps its address, so a link, the bell and Back still land on it. The body passes it as its title line (`views`), so the
 * body's own filter chips stay on the row below and no row is added. Outside a project (the lead's tabs) the bodies draw their own title.
 * (the calm UI build 2026-10-27, 3-08 · T-10) The views are a view switch, so they are the design system's SegmentedButton (the house's one look for
 * a view switch — Weeks · Months, Whose tasks), never chips: chips are what narrows a list, and on every grouped tab two rows of identical chips
 * stood one over the other. Each view keeps its own address, its count ("Messages · 1", T-07) and the radio semantics the key layer and the
 * probes read (role radio · aria-checked); the rail still scrolls on a short row.
 */
/**
 * (the consistency round 2026-11-25 — lane F1, A3-08) The frame drew a grouped tab's switch on its own row above every view, and the bodies' own
 * `ProjectViews` drew only its grey note — (the Projects polish 2026-11-26, D1 — Vicky: "I don't want any such issues") which left every view's
 * toolbar with an empty left half (Choices, Updates, Meetings: the switch alone on a row, then the search and New pushed right on a second). The
 * switch is back in the toolbar's title place, at its natural width — never squeezed to "Vi…" (round 10's reason for the row): the row's tools wrap
 * under it, right-aligned, only when they don't fit beside it (project-views.module.css). The frame still draws the switch on a row of its own
 * where a body's toolbar holds no title place at that moment (Files inside a folder: the crumb takes it) — a body's `ProjectViews` says it is
 * there (`ViewsWatch`), and the frame's row stands only while none is.
 */
export type ViewsWatch = { add: () => () => void; subscribe: (fn: () => void) => () => void; count: () => number; settle: () => void }
/** The frame's register of the switches its body draws — `count()` is −1 until the body's first paint has been counted. */
export function createViewsWatch(): ViewsWatch {
  let n = 0, settled = false
  const subs = new Set<() => void>()
  const emit = () => { for (const fn of subs) fn() }
  return {
    add: () => { n += 1; emit(); return () => { n -= 1; emit() } },
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn) } },
    count: () => (settled ? n : -1),
    settle: () => { if (!settled) { settled = true; emit() } },
  }
}
const Watch = createContext<ViewsWatch | null>(null)
export const ViewsWatchProvider = Watch.Provider
/** How many switches the body draws now — −1 before the first paint is counted (the server's render and hydration: the caller guesses). */
export function useViewsDrawn(watch: ViewsWatch): number {
  useEffect(() => watch.settle(), [watch])   // a parent's effect runs after its children's layout effects: every switch on screen has said so
  return useSyncExternalStore(watch.subscribe, watch.count, () => -1)
}

/**
 * (Vicky's Schedule layout 2026-11-25) A view's doors out of the tab sit at the views row's right end — the Schedule's See every project and
 * Contractors, beside Timeline · To-dos · Compliance (they had wrapped the timeline's toolbar to a second row). The frame draws the slot while its
 * views row stands (`present`, known at render) and hands its element once mounted; a body portals its doors in with `ViewsEnd`, and keeps them in
 * its own toolbar when the row isn't there.
 */
export type ViewsEndSlot = { present: boolean; el: HTMLElement | null }
const EndSlot = createContext<ViewsEndSlot>({ present: false, el: null })
export const ViewsEndProvider = EndSlot.Provider
export function useViewsEnd(): ViewsEndSlot { return useContext(EndSlot) }
export function ViewsEnd({ children }: { children: ReactNode }) {
  const { el } = useContext(EndSlot)
  return el ? createPortal(children, el) : null
}

export function ProjectViews(props: { slug: string; /** a grey line after the chips — Compliance's "n to do this phase" */ note?: ReactNode }) {
  const watch = useContext(Watch)
  useLayoutEffect(() => watch?.add(), [watch])   // (D1) the frame's own row steps back while a body draws the switch in its toolbar
  return <ProjectViewsSwitch {...props} />
}

function ProjectViewsSwitch({ slug, note }: { slug: string; note?: ReactNode }) {
  const { href, counts, money, viewer } = useProjectContext()
  const router = useRouter()
  const group = groupOf(slug)
  const views = viewsFor(slug, money, viewer?.role)
  /* the press shows at once; the address follows (and a slug from the address wins once it lands) */
  const [picked, setPicked] = useState(slug)
  const [was, setWas] = useState(slug)
  if (was !== slug) { setWas(slug); setPicked(slug) }
  /* the sibling views are fetched while this one is read, as the strip's tabs are (om/tabs `prefetch`) — a press swaps a page already in hand */
  const siblings = views.filter((v) => v.slug !== slug).map((v) => href(v.slug)).join('|')
  useEffect(() => { for (const h of siblings.split('|')) if (h) router.prefetch(h) }, [siblings, router])
  /* (responsive audit 2026-10-23, W3-01) on a short row (a phone) the rail scrolls — the view you are on is brought to the middle of it,
     instead of hiding past its edge (at 320 Tickets, Messages, Floor plan and Designs opened with their own chip out of sight); again when
     the row's width settles (the tools beside it land, the phone turns). A rail with room (a desk) never moves. */
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const rail = root.current?.querySelector<HTMLElement>('[role="group"]')
    if (!rail) return
    const centre = () => {
      const chip = rail.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      if (!chip || rail.scrollWidth <= rail.clientWidth + 1) return
      const c = chip.getBoundingClientRect(), r = rail.getBoundingClientRect()
      rail.scrollTo({ left: rail.scrollLeft + (c.left + c.width / 2) - (r.left + r.width / 2), behavior: 'instant' })
    }
    centre()
    const ro = new ResizeObserver(centre); ro.observe(rail)
    if (rail.firstElementChild) ro.observe(rail.firstElementChild)   // the chips' own width (their face loads after the first paint)
    return () => ro.disconnect()
  }, [picked])
  const options = views.map((v) => {
    const n = UNCOUNTED_VIEWS.includes(v.slug) ? 0 : counts[v.slug] ?? 0
    /* (the sales demo 2026-11-30, audit F7) "All to-dos" says no count — the figure is what waits on you, and it read as the table's rows; the tab's badge says it */
    return { value: v.slug, label: n > 0 && v.slug !== 'tasks' ? `${v.label} · ${n}` : v.label, name: v.label, n }
  })
  /* (Projects on the move 2026-11-02, P-06 — PM-06) On a phone a group of views is ONE pill, "View: Messages ▾", whose sheet lists every view with
     its count and a tick on the one you are on — at 390 the rail cut its neighbours to "Iss", "Mee", "Desig". A pick goes to the view's own
     address, as a segment's press does. The desk and tablets keep the switch.
     (the pending pass 2026-11-03 — PK2's held question 3: "a pill for two views too would answer it") **Two views take the pill too, when they
     don't fit:** Tasks' two (All tasks · Compliance) sat partly under the rail's fade at 390 beside the four tools; where they fit the row (430) they
     keep the switch (44 under a finger, project-views.module.css). Three or more views stay one pill on a phone, as P-06 drew them. Measured off the
     switch itself: its track's own width against the room the row gives the views (`.views` takes the title's place, flex 1), drawn unseen until it
     is known (`data-measuring`), and kept for the words it was measured with — a count that changes measures again. */
  const phone = useSheetLayout()
  /* (the pending pass's landing 2026-11-03 — REG-4704) a touch tablet's group whose switch ran past its row took the pill.
     (the follow-ups 2026-11-03 — REG-4720) Measured per view, one group changed shape as you moved through it — at 768 upright Client was the pill on
     Updates and the switch on Questionnaire, Files & notes the pill on Files and the switch on Notes & logs (each view's own tools leave the row a
     different room) — and the ghost, which can't measure, drew the switch on all of them. So the shape is the group's, by one rule the ghost draws
     too: under a finger, held upright (and a phone held sideways at 768 and up — the project page's own `UPRIGHT`), three or more views are the
     pill, as on a phone; two keep the switch (Tasks' two fit at 768). Held sideways at 1024 every group's switch fits (measured), so it stays. */
  const upright = useMediaQuery(VIEWS_UPRIGHT) && !phone
  const measured = phone && views.length === 2
  const [menuOpen, setMenuOpen] = useState(false)
  const pillRef = useRef<HTMLButtonElement>(null)
  const words = options.map((o) => o.label).join('|')
  const [fit, setFit] = useState<{ words: string; need: number } | null>(null)
  const [room, setRoom] = useState(0)
  const need = fit?.words === words ? fit.need : null
  const measuring = measured && need === null
  const pill = ((phone || upright) && views.length >= 3) || (measured && need !== null && need > room + 1)
  const wordsNow = useRef(words)
  useEffect(() => { wordsNow.current = words })
  useEffect(() => {
    const el = root.current
    if (!phone || !el) return
    /* (the Projects polish 2026-11-26) read only while the switch is drawn: the pill now keeps its own words' width (project-views.module.css), so
       its box says nothing of the row's room — read there, the two shapes took turns (at 390 To-dos' switch stood cut to "All to-d"). A turned or
       resized phone measures again: the switch is drawn unseen once more and the row's room read off it. */
    /* (the Projects polish 2026-11-26, D1) the room is the toolbar's whole row: the switch keeps its natural width and the tools wrap under it when
       they don't fit beside it (project-views.module.css), so two views take the pill only where the switch is wider than the row itself — at
       390 and 320 To-dos' two stand whole on the toolbar's first line, nothing behind a sheet */
    const rowOf = (n: HTMLElement): HTMLElement => { let p = n.parentElement; while (p && getComputedStyle(p).display === 'contents') p = p.parentElement; return p ?? n }
    const read = () => {
      const track = el.querySelector<HTMLElement>('[role="group"] > *')
      if (!track) return
      setRoom(rowOf(el).clientWidth)
      setFit({ words: wordsNow.current, need: track.scrollWidth })
    }
    const ro = new ResizeObserver(read)
    ro.observe(el)
    const track = el.querySelector<HTMLElement>('[role="group"] > *')
    if (track) ro.observe(track)
    let width = window.innerWidth
    const turned = () => { if (window.innerWidth !== width) { width = window.innerWidth; setFit(null) } }
    window.addEventListener('resize', turned)
    return () => { ro.disconnect(); window.removeEventListener('resize', turned) }
  }, [phone, pill, words])
  /* (the phone pass 2026-11-29 — REG-7326) On a phone the switch and the view's tools share ONE row where they fit (Compliance: the switch and the
     Navigator's glyph); where they don't (To-dos: the switch and four tools) the switch takes the row across the screen — the native segmented
     control, its two halves equal — and the view's pill ("Grouped by …") and its tools share the line under it. Before, the switch stood alone,
     the tools wrapped under it alone at the right, and the pill took a third line. Measured with the switch at its own width: are the row's other
     items (its tools — not a line set apart by its own `order`) beside it? Kept for the screen width it was measured at, as the pill's `alone`. */
  const [full, setFull] = useState<number | null>(null)
  useEffect(() => {
    const el = root.current
    if (!phone || pill || measuring || !el) return
    const bar = (() => { let p = el.parentElement; while (p && getComputedStyle(p).display === 'contents') p = p.parentElement; return p })()
    if (!bar) return
    const read = () => {
      if (full !== null) return
      const top = el.getBoundingClientRect().top
      const others = rowItems(bar).filter((i) => i !== el && !i.contains(el) && getComputedStyle(i).order === '0' && i.getClientRects().length)
      if (others.some((i) => Math.abs(i.getBoundingClientRect().top - top) > 8)) setFull(window.innerWidth)
    }
    read()
    const ro = new ResizeObserver(read); ro.observe(bar)
    const turned = () => { if (full !== null && window.innerWidth !== full) setFull(null) }
    window.addEventListener('resize', turned)
    return () => { ro.disconnect(); window.removeEventListener('resize', turned) }
  }, [phone, pill, measuring, full])
  if (views.length < 2) return null   // (parity map, PR-022) a group of one view (Accounting's Files) needs no switch
  if (pill) {
    return <ViewsPill root={root} options={options} picked={picked} group={group.label} note={note} menuOpen={menuOpen} setMenuOpen={setMenuOpen} pillRef={pillRef}
                      onPick={(v) => { setPicked(v); router.push(href(v)) }} phone={phone} />
  }
  return (
    <div ref={root} className={styles.views} data-testid="project-views" data-project-views="" data-measuring={measuring || undefined} data-full={(phone && full !== null) || undefined}>
      <ChipRail label={`${group.label} views`} className={styles.rail}>
        <SegmentedButton aria-label={`${group.label} views`} selectedKeys={[picked]} data-testid="project-view-chips"
                         onSelectionChange={(keys) => { const v = String([...keys][0] ?? ''); if (!v || v === picked) return; setPicked(v); router.push(href(v)) }}>
          {options.map((o) => <SegmentedButtonItem key={o.value} id={o.value}>{o.label}</SegmentedButtonItem>)}
        </SegmentedButton>
      </ChipRail>
      {note ? <span className={styles.note} data-testid="project-view-note">{note}</span> : null}
    </div>
  )
}

type ViewOption = { value: string; label: string; name: string; n: number }
/** The flex items a bar lays out: its children, a display-contents child's children in its place. */
const rowItems = (bar: Element): HTMLElement[] => [...bar.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? [...c.children] : [c])) as HTMLElement[]

/**
 * The group's pill — "View: Messages · 1 more ▾" — and its sheet (P-06 · PM-06; A3-47's "n more"). (the Projects polish 2026-11-26, D1) It
 * stands in the toolbar's title place at its words' width; the tools follow at the right and wrap under it when the row is short. A toolbar whose
 * glyphs join the row one by one (Meetings' — its to-do chips take a line of their own) would split them across two lines beside the pill: on a
 * phone that is measured, and the pill then takes its own line (`data-alone`) so the glyphs stay together on the next — until the screen's width
 * changes.
 */
function ViewsPill({ root, options, picked, group, note, menuOpen, setMenuOpen, pillRef, onPick, phone }: {
  root: RefObject<HTMLDivElement | null>; options: ViewOption[]; picked: string; group: string; note?: ReactNode
  menuOpen: boolean; setMenuOpen: (fn: (o: boolean) => boolean) => void; pillRef: RefObject<HTMLButtonElement | null>
  onPick: (value: string) => void; phone: boolean
}) {
  const current = options.find((o) => o.value === picked) ?? options[0]!
  /* (the consistency round 2026-11-25, A3-47) nothing hidden without a count: the pill says what waits in the views it folds away — "View:
     Timeline · 2 more" — as the switch's segments did; the view you are on says its own in its top. *(invented copy: "n more")* */
  const others = options.reduce((n, o) => n + (o.value === current.value ? 0 : o.n), 0)
  /* (the phone pass's call q19, Vicky 2026-12-01 — REG-7817, "drop 'View:' from the view pill at ≤767 only") on a phone the pill says the view
     alone — "Questionnaire · 1 more ▾" — so a tab's one tool shares its row; a touch tablet keeps "View: …" (REG-4720) */
  const head = phone ? current.name : `View: ${current.name}`
  const [alone, setAlone] = useState<number | null>(null)   // the screen width the pill took its own line at
  useEffect(() => {
    const el = root.current, bar = el?.parentElement
    if (!phone || !el || !bar) return
    const read = () => {
      if (alone !== null) return
      const top = el.getBoundingClientRect().top
      const after = rowItems(bar).filter((i) => i !== el && !i.contains(el) && getComputedStyle(i).order === '0' && i.getClientRects().length)
      const beside = after.filter((i) => Math.abs(i.getBoundingClientRect().top - top) < 8).length
      if (beside > 0 && beside < after.length) setAlone(window.innerWidth)   // some glyphs beside the pill, some under it
    }
    read()
    const ro = new ResizeObserver(read); ro.observe(bar)
    const turned = () => { if (alone !== null && window.innerWidth !== alone) setAlone(null) }
    window.addEventListener('resize', turned)
    return () => { ro.disconnect(); window.removeEventListener('resize', turned) }
  }, [phone, alone, root])
  return (
    <div ref={root} className={styles.views} data-testid="project-views" data-project-views="" data-pill="" data-alone={alone !== null || undefined}>
      <ScopePill ref={pillRef} label={others ? `${head} · ${others} more` : head} open={menuOpen} onClick={() => setMenuOpen((o) => !o)} />
      <PortalMenu open={menuOpen} anchor={pillRef} onClose={() => setMenuOpen(() => false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle={group}>
        {options.map((o) => (
          <DropdownItem key={o.value} role="menuitemradio" checked={o.value === picked} testId={`project-view-${o.value}`}
                        meta={o.n > 0 || o.value === picked ? <span className={styles.menuMeta}>{o.n > 0 ? <span>{o.n}</span> : null}{o.value === picked ? <Icon name="check" size={20} className={styles.menuTick} /> : null}</span> : undefined}
                        onSelect={() => { setMenuOpen(() => false); if (o.value === picked) return; onPick(o.value) }}>{o.name}</DropdownItem>
        ))}
      </PortalMenu>
      {note ? <span className={styles.note} data-testid="project-view-note">{note}</span> : null}
    </div>
  )
}
