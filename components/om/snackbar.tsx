'use client'

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react'
import { usePathname, useRouter } from 'next/navigation'
import { Icon } from './icon'
import { Tooltip } from './tooltip'
import { snackbarRise, spring } from '@/lib/motion'
import { useMediaQuery } from '@/lib/breakpoint'
import { usePageFootWatch } from './page-foot'
import { OFFLINE_REASON, offlineWords } from '@/lib/offline-words'
import styles from './snackbar.module.css'

type Snack = {
  /** (REG-715) a message may carry key chips — the keyboard tips (`<Keys>`) */
  id: number; message: ReactNode; actionLabel?: string; onAction?: () => void
  /** (wave E, surfaces-10) A snackbar with a key replaces the one on screen with the same key — its words, its action and its clock —
      in place, instead of stacking a second one whose action is out of date. Without a key, snackbars stack as before. */
  key?: string
  /** (REG-898) Which showing this is: a keyed snackbar replaced in place starts its clock again. */
  rev: number
  /** (UAT round 2026-11-02, row 416) A held snackbar has no clock: it stays until its key replaces or withdraws it, or the Dismiss — the
      connection notice ("You’re offline …"). It keeps its place through a page's '*' and the desk's stack of three. */
  hold?: boolean
  /** (row 416) On a phone and a tablet (one at a time, B-15) a held snackbar steps aside while another shows, and comes back when it goes. */
  parked?: boolean
  /** (round 19, LD-27) When it showed — a refusal that has had its moment is cleared when the view changes or a modal opens. */
  at: number
}
type SnackInput = Omit<Snack, 'id' | 'rev' | 'parked' | 'at'>
const SnackbarContext = createContext<(s: SnackInput) => void>(() => {})
const DismissContext = createContext<(key: string) => void>(() => {})
/** (REG-712) ⌘Z presses the newest snackbar's Undo — true when there was one. */
const UndoContext = createContext<() => boolean>(() => false)
/** (the calm UI build 2026-10-27 — the audit's 2-44) Esc dismisses the newest snackbar first — true when there was one. */
const NewestContext = createContext<() => boolean>(() => false)

export function useSnackbar() {
  return useContext(SnackbarContext)
}
/** (audit 2026-09-26, round 3) Withdraw the keyed snackbar on screen, if any — e.g. "V3 is ready" when Present opens over it; `'*'` withdraws them all. */
export function useSnackbarDismiss() {
  return useContext(DismissContext)
}

/** (REG-712) The key layer's ⌘Z: presses the Undo of the newest snackbar that offers one, and says whether it did. */
export function useRunUndo() {
  return useContext(UndoContext)
}

/** (the calm UI build 2026-10-27 — the audit's 2-44, additive) The key layer's Esc: dismisses the newest snackbar on screen, and says whether
    it did — so the first Esc closes the message and only a second one goes Back. */
export function useDismissNewest() {
  return useContext(NewestContext)
}

/** Convenience for decision N2: every inert affordance answers with this. */
export function useComingSoon() {
  const show = useSnackbar()
  return useCallback(() => show({ message: 'Coming soon in OpenMaison 2.0' }), [show])
}

/* ── (UAT round 2026-11-02, row 416 — Urban Home: "If I get disconnected from the internet, there is no warning message in the product to say
   'Internet disconnected, your changes may not be saved.'") The connection, said by every snackbar host — the shell, the editors and each
   client link (each mounts its own provider): while the browser is offline a held notice says so; on reconnect "Back online" for a moment; and
   a save that fails meanwhile says why — "Couldn’t <what> — you’re offline" (`couldnt` in components/leads/tasks/use-run.ts, and here for a
   line that was written as the house "— please try again"). 1.0's top banner (src/components/ui/offline-indicator.tsx) promised "Changes will
   be saved locally" from its offline queue; 2.0 keeps no queue, so the words say what is true. ─────────────────────────────────────── */
/** The key the connection notice shows under — "Back online" replaces it in place. */
export const CONNECTION_KEY = 'om-connection'
/** (round 19, LD-27) `dismiss(QUIET)`: clear the snackbars that have said their word — the ones with no Undo and no hold, shown a second ago or more. A listing's view switch asks it. */
export const QUIET = '*quiet'
/** *(invented copy)* */
export const OFFLINE_NOTICE = 'You’re offline. Changes you make now may not be saved.'
/** *(invented copy)* */
export const BACK_ONLINE = 'Back online'
/** Why a save failed while the browser was offline — the end of "Couldn’t <what> — you’re offline" (lib/offline-words.ts, the one rule). */
export { OFFLINE_REASON }
/** Whether the browser says it has no connection — read at the moment a failure is said, never in render. */
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false
/** A failure written the house way — "<what> — please try again" — said while the browser is offline: "<what> — you’re offline".
    (the pending pass 2026-11-03, B-H2) Every snackbar's words go through the one rule (lib/offline-words.ts `offlineWords`), whatever starts
    the line ("Couldn’t …", "The photo didn’t upload …", "Qanvast didn’t answer …"); a copy's failure, a rule's refusal, a success and words
    with an Undo are left as they are. Online the message is never touched. */
export function offlineLine(message: ReactNode): ReactNode {
  if (typeof message !== 'string' || !isOffline()) return message
  return offlineWords(message)
}
/** Only the outermost host watches the connection — a host inside another would say it twice. */
const WatchedContext = createContext(false)
function ConnectionWatch() {
  const show = useContext(SnackbarContext)
  useEffect(() => {
    let online = navigator.onLine
    const off = () => { online = false; show({ key: CONNECTION_KEY, message: OFFLINE_NOTICE, hold: true }) }
    const on = () => { if (online) return; online = true; show({ key: CONNECTION_KEY, message: BACK_ONLINE }) }
    /* a page that opened with no connection (a restored tab) says so at once */
    const t = online ? 0 : window.setTimeout(off, 0)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => { window.clearTimeout(t); window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [show])
  return null
}

/* (Dane UAT 3.23) A snackbar for the page a navigation lands on — "Saved as a draft" said on the gallery after the template editor's Back.
   The editors and the shell each mount their own host, so the words ride in sessionStorage with the path they are for; the host shows
   them once when that path is the one it is on, and a stale or unread one is dropped. */
const CARRY = 'om.snack.carry'
type Carried = { path: string; message: string; at: number; /** (S42E, E-14) one way on from the page it lands on — "Open Leads" */ action?: { label: string; href: string } }
export function carrySnackbar(to: string, message: string, action?: { label: string; href: string }) {
  try { sessionStorage.setItem(CARRY, JSON.stringify({ path: to.split(/[?#]/)[0] ?? to, message, at: Date.now(), ...(action ? { action } : {}) } satisfies Carried)) } catch { /* a private window: the page opens without it */ }
}
const readCarried = (): Carried | null => { try { const v = JSON.parse(sessionStorage.getItem(CARRY) ?? 'null') as Partial<Carried> | null; return v && typeof v.path === 'string' && typeof v.message === 'string' && typeof v.at === 'number' ? (v as Carried) : null } catch { return null } }

/*
 * (REG-898, Dane UAT 6.26 · 6.28 · 9.08 · 7.13 — "a popup instead of a toast": messages went before he had read them) How long a
 * snackbar stays. The house rule (Vicky 2026-10-01): a snackbar confirms what happened and may carry one next step or Undo; it is never
 * the only place something you must act on is said — a warning that should change a decision lives inline, where the decision is made.
 *   · 4 s for a plain one-line message; 8 s when it carries an action or its words wrap to a second line.
 *   · The clock stops while the pointer rests on it, while a finger or a button is held down on it, and while focus is inside it (a
 *     keyboard user tabbing to its action); it runs on afterwards with what was left, never less than 2 s.
 */
const SHORT_MS = 4000
const LONG_MS = 8000
/** (Leads on the move, B-15) A phone or a tablet — where one snackbar shows at a time (REG-315's tablet end, 1024). Read on the press, never in render. */
const oneAtATime = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1024px)').matches
const AFTER_HOLD_MS = 2000
type Hold = 'hover' | 'press' | 'focus'

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [snacks, setSnacks] = useState<Snack[]>([])
  const nextId = useRef(1)
  const nextRev = useRef(1)
  /** A keyed snackbar's id while it is on screen (surfaces-10). */
  const keyed = useRef(new Map<string, number>())
  /** (row 416) The held snackbars' ids — they keep their key through a phone's one-at-a-time and a page's '*'. */
  const held = useRef(new Set<number>())
  const outer = useContext(WatchedContext)
  usePageFootWatch()   // (the phone pass 2026-11-29 — REG-7203) a page's declared foot lifts the bar above it (snackbar.module.css `--page-foot`)

  const dismiss = useCallback((id: number) => {
    for (const [k, v] of keyed.current) if (v === id) keyed.current.delete(k)
    held.current.delete(id)
    /* (row 416) the last other snackbar gone: a held one set aside on a phone comes back */
    setSnacks((s) => { const rest = s.filter((x) => x.id !== id); return rest.some((x) => !x.hold) ? rest : rest.map((x) => (x.parked ? { ...x, parked: false } : x)) })
  }, [])

  const show = useCallback((input: SnackInput) => {
    const s: SnackInput = { ...input, message: offlineLine(input.message) }   // (row 416) a failure said while offline says so
    const was = s.key !== undefined ? keyed.current.get(s.key) : undefined
    const id = was ?? nextId.current++
    const rev = nextRev.current++
    const at = Date.now()
    if (s.key !== undefined) keyed.current.set(s.key, id)
    if (s.hold) held.current.add(id); else held.current.delete(id)
    /* (Leads on the move, B-15 — his marks 2026-10-23, a house rule) On a phone and a tablet (≤1024) ONE snackbar shows at a time: a new one
       replaces the one on screen, and its Undo goes with it — two stacked bars were 112px over the page, and the older Undo undid a move that
       was already over. The desk keeps the mock's stack of three. (row 416) A held one steps aside instead, and comes back when it goes. */
    if (oneAtATime()) {
      for (const [k, v] of keyed.current) if (v !== id && !held.current.has(v)) keyed.current.delete(k)
      setSnacks((prev) => [...prev.filter((x) => x.hold && x.id !== id).map((x) => ({ ...x, parked: true })), { ...s, id, rev, at }])
      return
    }
    /* the same id keeps its place (and its motion) — only its words, its action and its clock change; one dropped off the stack comes back as
       new; (row 416) a held one is never dropped off the stack */
    setSnacks((prev) => {
      if (prev.some((x) => x.id === id)) return prev.map((x) => (x.id === id ? { ...s, id, rev, at } : x))
      const keep = prev.filter((x) => x.hold), rest = prev.filter((x) => !x.hold)
      return [...keep, ...rest.slice(rest.length - Math.max(0, 2 - keep.length)), { ...s, id, rev, at }]
    })
  }, [])

  /* '*' withdraws every snackbar on screen — a page's snackbars when a dialog or a sheet opens over the page (the editor); (row 416) the
     connection notice is the app's, not the page's: it stays */
  const all = useRef<Snack[]>([])
  useEffect(() => { all.current = snacks }, [snacks])
  /* (round 19, LD-27) A refusal outlived its moment: "Contacted is already completed — stages don't move back" stayed through a view switch and sat over
     the next modal. What has said its word — no Undo to press, not the held connection notice, on screen a second or more — goes when the page changes,
     when the listing's view changes (`dismiss(QUIET)`) and when a modal opens (the page's scroll lock, which every Dialog, Drawer and Sheet takes). */
  const quiet = useCallback(() => {
    const now = Date.now()
    const drop = all.current.filter((x) => !x.hold && !x.actionLabel && now - x.at >= 1000).map((x) => x.id)
    if (!drop.length) return
    for (const id of drop) for (const [key, v] of keyed.current) if (v === id) keyed.current.delete(key)
    setSnacks((s) => { const rest = s.filter((x) => !drop.includes(x.id)); return rest.some((x) => !x.hold) ? rest : rest.map((x) => (x.parked ? { ...x, parked: false } : x)) })
  }, [])
  const dismissKey = useCallback((k: string) => {
    if (k === QUIET) { quiet(); return }
    if (k === '*') {
      for (const [key, v] of keyed.current) if (!held.current.has(v)) keyed.current.delete(key)
      setSnacks((s) => s.filter((x) => x.hold).map((x) => (x.parked ? { ...x, parked: false } : x)))
      return
    }
    const id = keyed.current.get(k); if (id !== undefined) dismiss(id)
  }, [dismiss, quiet])

  /* (Dane UAT 3.23) the carried snackbar, once, on the page it was meant for — after the paint, so the page's own first snackbars are not lost */
  const pathname = usePathname()
  const router = useRouter()
  useEffect(() => { quiet() }, [pathname, quiet])   // (LD-27) a new page is a new moment
  useEffect(() => {   // (LD-27) …and so is a modal opening: the page locks its scroll (use-scroll-lock.ts) the moment one does
    let was = document.body.style.overflow === 'hidden'
    const mo = new MutationObserver(() => { const now = document.body.style.overflow === 'hidden'; if (now && !was) quiet(); was = now })
    mo.observe(document.body, { attributes: true, attributeFilter: ['style'] })
    return () => mo.disconnect()
  }, [quiet])
  useEffect(() => {
    const c = readCarried()
    if (!c || c.path !== pathname) return
    const t = setTimeout(() => {
      const now = readCarried()
      if (!now || now.at !== c.at) return
      try { sessionStorage.removeItem(CARRY) } catch { /* private window */ }
      const go = now.action && typeof now.action.label === 'string' && typeof now.action.href === 'string' ? now.action : null
      if (Date.now() - now.at < 15_000) show({ message: now.message, ...(go ? { actionLabel: go.label, onAction: () => router.push(go.href) } : {}) })
    }, 0)
    return () => clearTimeout(t)
  }, [pathname, show, router])

  /* (REG-712) ⌘Z answers the Undo on screen — the newest one — exactly as its button does */
  const onScreen = useRef<Snack[]>([])
  useEffect(() => { onScreen.current = snacks.filter((x) => !x.parked) }, [snacks])
  const runUndo = useCallback(() => {
    const s = [...onScreen.current].reverse().find((x) => x.actionLabel === 'Undo' && x.onAction)
    if (!s) return false
    dismiss(s.id); s.onAction?.()
    return true
  }, [dismiss])
  const dismissNewest = useCallback(() => {
    const s = onScreen.current[onScreen.current.length - 1]
    if (!s) return false
    dismiss(s.id)
    return true
  }, [dismiss])

  return (
    <SnackbarContext.Provider value={show}>
      <WatchedContext.Provider value>
        <DismissContext.Provider value={dismissKey}><UndoContext.Provider value={runUndo}><NewestContext.Provider value={dismissNewest}>{children}</NewestContext.Provider></UndoContext.Provider></DismissContext.Provider>
      </WatchedContext.Provider>
      {outer ? null : <ConnectionWatch />}
      <div className={styles.host} role="status" aria-live="polite" data-om-snackbar="">{/* (simplify round 2) an open menu or panel (the bell) treats a press here as its own: Undo keeps it open */}
        <AnimatePresence>
          {snacks.filter((s) => !s.parked).map((s) => <SnackBar key={s.id} s={s} onDismiss={dismiss} />)}
        </AnimatePresence>
      </div>
    </SnackbarContext.Provider>
  )
}

/** One snackbar and its own clock (REG-898). */
function SnackBar({ s, onDismiss }: { s: Snack; onDismiss: (id: number) => void }) {
  const { id, rev, actionLabel, hold: forever = false } = s
  const text = useRef<HTMLSpanElement>(null)
  const clock = useRef<{ timer: ReturnType<typeof setTimeout> | null; left: number; since: number; holds: Set<Hold>; up: (() => void) | null }>(
    { timer: null, left: SHORT_MS, since: 0, holds: new Set(), up: null },
  )

  /** (row 416) a held snackbar has no clock — read on each start, so a held one replaced in place by a timed one ("Back online") starts its own */
  const still = useRef(forever)
  useLayoutEffect(() => { still.current = forever })
  const start = useCallback(() => {
    const c = clock.current
    if (c.timer || c.holds.size || still.current) return
    c.since = performance.now()
    c.timer = setTimeout(() => { c.timer = null; onDismiss(id) }, c.left)
  }, [id, onDismiss])
  const hold = useCallback((h: Hold) => {
    const c = clock.current
    if (c.holds.has(h)) return
    c.holds.add(h)
    if (c.timer) { clearTimeout(c.timer); c.timer = null; c.left = Math.max(0, c.left - (performance.now() - c.since)) }
  }, [])
  const release = useCallback((h: Hold) => {
    const c = clock.current
    if (!c.holds.delete(h) || c.holds.size) return
    c.left = Math.max(c.left, AFTER_HOLD_MS)
    start()
  }, [start])
  /** A finger or a button held down on the bar: the clock waits for its release, wherever it lands. */
  const press = () => {
    const c = clock.current
    if (c.up) return
    hold('press')
    const up = () => {
      window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true)
      c.up = null
      release('press')
    }
    c.up = up
    window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true)
  }

  const bar = useRef<HTMLDivElement>(null)
  /* Each showing starts the clock — 8 s with an action or when the words wrap (measured once it is laid out), else 4 s. */
  useLayoutEffect(() => {
    const c = clock.current
    const el = text.current
    /* (Dane's review 2026-12-04) a desk's bar grows with its words (snackbar.module.css); words that would still take more than two lines beside an
       action put the action on a row of its own under them — measured side by side first, then decided once per showing */
    const box = bar.current
    box?.removeAttribute('data-stacked')
    const line = el ? Number.parseFloat(getComputedStyle(el).lineHeight) || 20 : 20
    const wraps = !!el && el.offsetHeight > line * 1.5
    if (box && el && actionLabel && el.offsetHeight > line * 2.5) box.setAttribute('data-stacked', '')
    if (c.timer) { clearTimeout(c.timer); c.timer = null }
    c.left = actionLabel || wraps ? LONG_MS : SHORT_MS
    start()
    return () => { if (c.timer) { clearTimeout(c.timer); c.timer = null } }
  }, [rev, actionLabel, start, forever])
  /* gone while a finger was still down: its release listener goes with it */
  useEffect(() => {
    const c = clock.current
    return () => { if (c.up) { window.removeEventListener('pointerup', c.up, true); window.removeEventListener('pointercancel', c.up, true); c.up = null } }
  }, [])

  /* (round 19, F-2 — CODE-14) Under a finger the bar swipes away sideways: it follows the finger, and past 40% of its width — or a fling over 600 px/s —
     it leaves the way it was going (the Undo stays pressable: a press that doesn't move is a tap). Short of that it returns on `spring.settle`. */
  const touch = useMediaQuery('(hover: none)')
  const x = useMotionValue(0)
  return (
    <motion.div
      ref={bar}
      className={styles.bar}
      style={{ x }}
      drag={touch ? 'x' : false}
      dragDirectionLock
      dragElastic={1}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const w = bar.current?.offsetWidth ?? 344
        const away = Math.abs(info.offset.x) > w * 0.4 || Math.abs(info.velocity.x) > 600
        if (!away) { animate(x, 0, spring.settle); return }
        const dir = (info.offset.x || info.velocity.x) < 0 ? -1 : 1
        animate(x, dir * (w + 48), { ...spring.settle, onComplete: () => onDismiss(id) })
      }}
      data-hold={forever || undefined}
      data-testid={s.key === CONNECTION_KEY ? 'om-connection' : undefined}
      variants={snackbarRise}
      initial="initial"
      animate="animate"
      exit="exit"
      onPointerEnter={(e) => { if (e.pointerType !== 'touch') hold('hover') }}
      onPointerLeave={(e) => { if (e.pointerType !== 'touch') release('hover') }}
      onPointerDown={press}
      onFocus={() => hold('focus')}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) release('focus') }}
    >
      <span ref={text}>{s.message}</span>
      {actionLabel ? (
        <button type="button" className={styles.action}
                onClick={() => { onDismiss(id); s.onAction?.() }}>
          {actionLabel}
        </button>
      ) : null}
      <Tooltip label="Dismiss" side="top">
        <button type="button" className={styles.close} aria-label="Dismiss" onClick={() => onDismiss(id)}>
          <Icon name="close" size={24} weight={300} />
        </button>
      </Tooltip>
    </motion.div>
  )
}
