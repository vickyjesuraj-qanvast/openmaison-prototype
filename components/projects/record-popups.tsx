'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { anchoredSurface } from '@/lib/motion'
import { Badge, Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { SurfaceFoot, SurfaceHead } from '@/components/om/dialog'
import { Sheet, useSheetLayout } from '@/components/om/sheet'
import { useDialogFocus, useEscapeLayer } from '@/components/om/surface'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { PHONE_SIDEWAYS, useMediaQuery } from '@/lib/breakpoint'
import tabStyles from '@/components/om/tabs.module.css'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { LeadNotes } from '@/components/leads/notes/lead-notes'
import { LeadActivity } from '@/components/leads/activity/lead-activity'
import { leaveThen } from '@/components/company/leave-guard'
import { readProjectActivity, readProjectNotes } from '@/app/projects/panel-actions'
import type { LeadNotesData } from '@/lib/leads/notes'
import type { LeadActivityData } from '@/lib/leads/activity'
import type { NoteKind } from '@/lib/leads/note-model'
import { PROJECT_ACTIVITY_CHIPS, type ProjectPanel } from '@/lib/projects/tabs'
import styles from './record-popups.module.css'

/**
 * (the project page 2026-11-24, P5 · P6 · P7 — Vicky: "go with your recommendations and build it"; his word of 24 Nov: "let notes, activity, and
 * client info open as a popup window like notifications") The project's three record popups, opened from the labelled buttons at the right end
 * of the tab row: **Client details** · **Notes & logs** · **Activity**. Each is built like the bell's Notifications panel
 * (components/shell/notifications-panel.tsx): 400 wide, the house head and foot (`SurfaceHead` / `SurfaceFoot`), anchored under its button; one at
 * a time (the frame holds which); ✕, Esc or a press outside closes it; ≤767 the house bottom sheet. Their bodies are the pieces that already
 * draw these records — the lead's info column (`InfoColumn variant="popup"`), the lead's Notes & logs (`LeadNotes variant="popup"`) and its
 * Activity feed (`LeadActivity variant="popup"`) — never a second drawing of them. Notes and Activity read their records when they open
 * (app/projects/panel-actions.ts) with their own loading line, and again after a write.
 */

const noSubscribe = () => () => {}

/** The popup's frame: a 400-wide surface under its button (a sheet on a phone). `close` is the host's — it asks the leave guard first. */
export function RecordPopup({ open, anchor, title, onClose, footer, children, testId, bodyClassName }: {
  open: boolean
  /** The tab row's button it hangs from — its press toggles the popup, so a press on it is never "outside". */
  anchor: RefObject<HTMLElement | null>
  title: string
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
  testId: string
  bodyClassName?: string
}) {
  /* (the consistency round 2026-11-25, A3-01) a phone held sideways takes the house sheet too, as `PortalMenu` does — anchored under its button
     a 390-tall screen left the popup a sliver */
  const sheetPhone = useSheetLayout(), sideways = useMediaQuery(PHONE_SIDEWAYS)
  const phone = sheetPhone || sideways
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false)
  const panel = useRef<HTMLDivElement | null>(null)
  /* under its button, its right edge on the button's (kept inside the screen), as tall as the screen leaves it */
  const placeUnder = (el: HTMLElement | null, a: HTMLElement | null) => {
    if (!el || !a) return
    const r = a.getBoundingClientRect()
    const w = el.offsetWidth || 400
    const left = Math.max(16, Math.min(r.right - w, window.innerWidth - w - 16))
    const top = Math.max(8, r.bottom + 4)
    el.style.left = `${left}px`
    el.style.top = `${top}px`
    el.style.maxHeight = `${Math.max(240, window.innerHeight - top - 16)}px`
  }
  const setPanel = (el: HTMLDivElement | null) => { panel.current = el; placeUnder(el, anchor.current) }
  useEscapeLayer(open && !phone, panel, onClose)
  useDialogFocus(open && !phone, panel, { trap: false })
  useEffect(() => {
    if (!open || phone) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null
      if (!t || panel.current?.contains(t) || anchor.current?.contains(t)) return
      /* a snackbar, a dialog over it (the leave guard, Attach files, the Assign popover), a menu or a picker it opened — never "outside" */
      if (t.closest('[data-om-snackbar], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-om-menu], [data-om-surface]')) return
      onClose()
    }
    const place = () => placeUnder(panel.current, anchor.current)
    let lastW = window.innerWidth
    const onResize = () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; onClose() } else place() }
    const t = setTimeout(() => document.addEventListener('pointerdown', onDown), 0)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', place, true)
    return () => { clearTimeout(t); document.removeEventListener('pointerdown', onDown); window.removeEventListener('resize', onResize); window.removeEventListener('scroll', place, true) }
  }, [open, phone, onClose, anchor])

  /* a popup opened by the address (`?panel=`) is drawn once the page has hydrated — its portal is never part of the server's HTML */
  if (!hydrated) return null
  if (phone) {
    return <Sheet open={open} onClose={onClose} title={title} footer={footer} bodyClassName={`${styles.sheetBody} ${bodyClassName ?? ''}`}><div data-testid={testId}>{children}</div></Sheet>
  }
  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div ref={setPanel} className={styles.popup} role="dialog" aria-label={title} data-om-surface="" data-testid={testId}
                    variants={anchoredSurface} initial="initial" animate="animate" exit="exit" style={{ position: 'fixed', zIndex: 105, transformOrigin: 'top right' }}>
          <SurfaceHead title={title} onClose={onClose} />
          <div className={`${styles.scroll} ${bodyClassName ?? ''}`}>{children}</div>
          {footer ? <SurfaceFoot>{footer}</SurfaceFoot> : null}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

/** A popup's loading and refusal line — while its records are read, or when they couldn't be. */
function PopupNote({ failed, onRetry, what }: { failed: boolean; onRetry: () => void; what: string }) {
  return failed
    ? <p className={styles.note} role="status">{`Couldn’t load the ${what} — `}<button type="button" className={styles.retry} onClick={onRetry}>try again</button></p>
    : <p className={styles.note} role="status" data-testid="popup-loading">{`Loading the ${what}…`}</p>
}

/** Reads a popup's records on open, and again when `reads` moves (a write landed). */
function usePopupRead<T>(open: boolean, read: () => Promise<T | { error: string }>, what: string) {
  const snackbar = useSnackbar()
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const [reads, setReads] = useState(0)
  const latest = useRef(read)
  useEffect(() => { latest.current = read })
  useEffect(() => {
    if (!open) return
    let live = true
    latest.current().then((r) => {
      if (!live) return
      if (r && typeof r === 'object' && 'error' in (r as object)) { setFailed(true); snackbar({ message: couldnt(`open the ${what}`, refusalOf((r as { error: string }).error)) }); return }
      setFailed(false); setData(r as T)
    }, () => { if (live) { setFailed(true); snackbar({ message: couldnt(`load the ${what}`) }) } })
    return () => { live = false }
    // the snackbar and the words are the shell's and the host's — a new function each render must not read the records again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reads])
  return { data, failed, reload: () => setReads((n) => n + 1) }
}

/** (P6) Notes & logs: the project's notes and contact logs — the lead's own Notes & logs, in the popup's frame; New ▾ in the foot. */
export function NotesPopup({ open, anchor, projectId, openId, ask, onClose, onAsk, total }: {
  open: boolean
  /** (the consistency round 2026-11-25, A1-18 · A1-19) how many notes and logs the record holds — the title says it ("Notes & logs · 12"); the
      tab row's button counts only what waits, as every other count on the page does */
  total?: number
  anchor: RefObject<HTMLElement | null>
  projectId: string
  /** the note or log to open on (`?open=` the address carried) */
  openId: string | null
  /** a new note or log asked for (the foot's New ▾, the Create strip's Note and Log) */
  ask: { kind: NoteKind; n: number } | null
  onClose: () => void
  onAsk: (kind: NoteKind) => void
}) {
  const { data, failed, reload } = usePopupRead<{ leadId: string; data: LeadNotesData }>(open, () => readProjectNotes(projectId), 'notes and logs')
  const [menu, setMenu] = useState(false)
  const newRef = useRef<HTMLSpanElement | null>(null)
  const footer = (
    <span ref={newRef} className={styles.newWrap}>
      <Button appearance="text" onPress={() => setMenu((o) => !o)} aria-haspopup="menu" aria-expanded={menu} iconEnd={<Icon name="keyboard_arrow_down" size={20} />} data-testid="notes-popup-new">New note</Button>
      <PortalMenu open={menu} anchor={newRef} onClose={() => setMenu(false)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle="New note">
        <DropdownItem onSelect={() => { setMenu(false); onAsk('note') }} testId="notes-popup-new-note">Note</DropdownItem>
        <DropdownItem onSelect={() => { setMenu(false); onAsk('contact') }} testId="notes-popup-new-log">Contact log</DropdownItem>
      </PortalMenu>
    </span>
  )
  return (
    <RecordPopup open={open} anchor={anchor} title={notesTitle(data ? data.data.notes.length : total ?? 0)} onClose={onClose} footer={data ? footer : undefined} testId="notes-popup" bodyClassName={styles.flushBody}>
      {data ? (
        /* the lead's own Notes & logs; its links (a file, Add to-dos) keep the project's address */
        <LeadNotes key={projectId} leadId={data.leadId} data={data.data} stage="Won" base={`/projects/${projectId}`} noun="project" variant="popup" openId={openId} ask={ask} onChanged={reload} />
      ) : <PopupNote failed={failed} onRetry={reload} what="notes and logs" />}
    </RecordPopup>
  )
}

/** (the consistency round 2026-11-25, A1-18) The Notes & logs popup's title — the record's total once it has any (the list's own count, read
    again after a write). *(invented copy: the total in the title)* */
export const notesTitle = (n: number): string => (n > 0 ? `Notes & logs · ${n}` : 'Notes & logs')

/** The Activity popup's window: the last 14 days, and Show older adds as many again (never fewer than a screenful when it is quiet). */
const WINDOW_DAYS = 14
const DAY = 86_400_000
const AT_LEAST = 10

/** (P7) Activity: "Show: All ▾" and the project's feed by day — the lead's Activity with the project's own lines; Show older in the foot. */
export function ActivityPopup({ open, anchor, projectId, money, onClose }: {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  projectId: string
  /** the viewer sees the project's money (F-17) — its Payments kind in the Show menu */
  money: boolean
  onClose: () => void
}) {
  const { data, failed, reload } = usePopupRead<{ data: LeadActivityData }>(open, () => readProjectActivity(projectId), 'activity')
  const [windows, setWindows] = useState(1)
  const all = data?.data
  const cutoff = all ? all.now - windows * WINDOW_DAYS * DAY : 0
  const inWindow = all ? all.events.filter((e) => new Date(e.at).getTime() >= cutoff) : []
  /* a quiet fortnight still shows the last few lines — the window never reads empty while there is something to read */
  const shown = all ? (inWindow.length >= AT_LEAST ? inWindow : all.events.slice(0, Math.max(AT_LEAST * windows, inWindow.length))) : []
  const older = all ? all.events.length > shown.length : false
  const footer = older ? <Button appearance="text" onPress={() => setWindows((n) => n + 1)} data-testid="activity-popup-older">Show older</Button> : undefined
  return (
    <RecordPopup open={open} anchor={anchor} title="Activity" onClose={onClose} footer={footer} testId="activity-popup" bodyClassName={styles.activityBody}>
      {all ? <LeadActivity data={{ ...all, events: shown }} chips={PROJECT_ACTIVITY_CHIPS.filter((c) => c.value !== 'money' || money)} variant="popup" />
        : <PopupNote failed={failed} onRetry={reload} what="activity" />}
    </RecordPopup>
  )
}

/** (P5) Client details: the client and the people on the project — the lead's info column in the popup's frame; Edit details in the foot. */
export function ClientDetailsPopup({ open, anchor, onClose, onEdit, children }: {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  onClose: () => void
  /** the frame's one Edit details (the lead's form, the project's section after it) — null when this viewer may not change the project */
  onEdit: (() => void) | null
  /** the column itself, as the frame draws it (`InfoColumn variant="popup"`) */
  children: ReactNode
}) {
  const footer = onEdit ? <Button appearance="text" onPress={onEdit} data-testid="client-details-edit">Edit details</Button> : undefined
  return (
    /* (the consistency round 2026-11-25, A1-26 · A4-17g) titled as its button names it — "Client" stood beside the Client tab */
    <RecordPopup open={open} anchor={anchor} title="Client details" onClose={onClose} footer={footer} testId="client-details-popup" bodyClassName={styles.clientBody}>
      {children}
    </RecordPopup>
  )
}

/** The popups' buttons at the right end of the tab row — quiet labelled text buttons (the Schedule toolbar's quietest look), lit while open.
    (the consistency round 2026-11-25, A1-18 · A4-17f) `count` is what WAITS there, as every count on the strip — drawn in the tabs' own count
    look (the DS count badge, quiet grey: om/tabs) — and none when nothing waits; a record's total is said by its popup's title. */
export function PanelButton({ kind, icon, label, count, countLabel, open, onPress, anchor }: {
  kind: ProjectPanel; icon: string; label: string; count?: number; /** what the count counts, said to assistive tech */ countLabel?: string
  open: boolean; onPress: () => void; anchor: RefObject<HTMLSpanElement | null>
}) {
  const name = count ? `${label}, ${countLabel ?? count}` : label
  return (
    <span ref={anchor} className={styles.anchor}>
      {/* the tooltip names it where a narrow row keeps only its glyph (REG-75) */}
      <Tooltip label={label} disabled={open}>
        <Button variant="secondary" appearance="text" iconStart={<Icon name={icon} size={20} weight={300} />} onPress={onPress} className={styles.panelBtn}
                aria-haspopup="dialog" aria-expanded={open} aria-label={name} data-open={open || undefined} data-testid={`panel-${kind}`}>
          <span data-panel-word="">{label}</span>{count ? <Badge variant="count" count={count} aria-hidden className={`${tabStyles.quietCount} ${styles.count}`} /> : null}
        </Button>
      </Tooltip>
    </span>
  )
}

/** Close through the leave guard — a contact log being written asks Save · Discard · Keep editing first (components/company/leave-guard.tsx). */
export const closeGuarded = (close: () => void) => () => leaveThen(close)
