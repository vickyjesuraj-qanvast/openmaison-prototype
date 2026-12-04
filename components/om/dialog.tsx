'use client'

import { createPortal } from 'react-dom'

import { useCallback, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { bottomSheet, duration, ease, modalPanel, scrimFor } from '@/lib/motion'
import { useScrollLock } from './use-scroll-lock'
import { openedFromSurface, useCloseOnBack, useDialogFocus, useEscapeLayer } from './surface'
import { useScrollEdgesRef } from './scroll-edges'
import { useSheetDrag } from './gestures'
import { useSheetFootLift, useSheetLayout } from './sheet'
import { SurfaceFoot, SurfaceHead } from './surface-parts'
import styles from './dialog.module.css'
import { ConnectionWords } from './connection-words'

/** (round 19, F-6) The step swap: the motion table's `step` — the new one in on 220, the old one out on 160, x 16 and opacity, the way it was going. */
const stepSwap = {
  initial: (dir: number) => ({ opacity: 0, x: 16 * dir }),
  animate: { opacity: 1, x: 0, transition: { duration: duration.step, ease: ease.decelerate } },
  exit: (dir: number) => ({ opacity: 0, x: -16 * dir, transition: { duration: duration.stepExit, ease: ease.accelerate } }),
}

export type DialogSize = 'compact' | 'standard' | 'form' | 'modal'

export { SurfaceHead, SurfaceFoot, FootStart, surfaceClasses } from './surface-parts'

/**
 * The app-wide dialog shell (On Hold / Lost, Auto Fill, Suggested tasks, every delete / export / rename / confirm dialog).
 * Scrim = the mock's overlay/60p (780:91936); `nested` = the lighter overlay/20p when it layers over an open modal
 * (the Move stage window's Auto Fill / Suggested tasks). Esc closes it when it is the topmost surface; focus moves in on
 * open, Tab stays inside, and returns to the opener on close (components/om/surface.ts).
 */
export function Dialog({
  open, onClose, title, subtitle, width = 400, children, footer, size = 'compact', nested = false, alert = false,
  eyebrow, leading, actions, height, minHeight, portal = false, fluid = false, flush = false, closeOnScrim = true, phoneFull = false, sheetSideways = false, ariaLabel, onEscape, closeDisabled, closeLabel, alignTop = false,
  rail, railProps, steps, bare = false, tight = false, anchor = false, capped, band = false, headClassName, chips, bodyProps, testId, panelData, footClassName,
}: {
  open: boolean; onClose: () => void; title: string; subtitle?: ReactNode
  /** A footer is optional: a modal drawn without one (the templates library, 1238:33258) ends on its body. */
  width?: number; children: ReactNode; footer?: ReactNode
  /** (REG-725) Every size wears the same head and foot; the size says how wide the body's gaps are (modal 24, else 16) and how a
   *  phone shows it — form / modal rise as bottom sheets (REG-353), compact / standard stay centred cards. */
  size?: DialogSize
  /** Second scrim over an open modal: overlay/20p instead of the page scrim's overlay/60p. */
  nested?: boolean
  /** (REG-376) A confirmation, not a form: it stays a CENTRED CARD at ≤767 whatever its size — the canvas draws every alert that
   *  way (2e Delete Task) and REG-353 says so. */
  alert?: boolean
  /** A 12/400 line ABOVE the title (the New Template head's "Terms and Conditions Templates /" crumb, 1238:33173). */
  eyebrow?: ReactNode
  /** A control before the title block (the New Template head's arrow_back). */
  leading?: ReactNode
  /** (REG-725) Controls in the head before the close (Empty Trash, a step count, a status chip). */
  actions?: ReactNode
  /** A fixed panel height (the templates modal's 600); the body scrolls inside it. Viewport-capped like every dialog. (pending modules S17)
   *  `'xl'` = the tall xl dialog's one height, `--om-modal-xl-height` (928, the viewport less 96 on a shorter window). */
  height?: number | 'xl'
  /** (REG-725) A floor for a panel whose content comes and goes (the Deleted sheets' 480). (round 19, F-6) It gives way where the screen is shorter —
   *  never past the viewport: a phone held sideways (390 tall) showed the Deleted sheets 480 tall, their head scrolled away. */
  minHeight?: number
  /** Render through a portal on <body> (REG-444): a dialog opened from inside a sideways scroller with sticky cells is otherwise
   *  composited under the cells that follow it — the Items table's frozen block showed through the scrim. */
  portal?: boolean
  /** (REG-511) The xxl modal: fluid, 48px margin on every side (`--om-modal-xxl-margin`); `width` / `height` are ignored. */
  fluid?: boolean
  /** (REG-725) A body with no padding — a layout that runs to the panel's edges (a filters rail, a wizard's steps). */
  flush?: boolean
  /** (REG-321) A press on the scrim leaves a form open: what was typed is never lost to a stray press. */
  closeOnScrim?: boolean
  /** (REG-727) ≤767 the whole screen, not a bottom sheet — the xl lists (the Deleted / Archived sheets) as the canvas draws them
   *  (1l · 3a · 3h): a table has no room in 88dvh with a grabber. */
  phoneFull?: boolean
  /** (Dane's Tickets review, 2026-10-26; round 19 F-1 — now every dialog's rule, read from `useScrollEdges`) Accepted and ignored: the foot's
   *  shadow always leaves once the body is scrolled to its end. */
  footShadowUntilEnd?: boolean
  /** (round 19, F-6) A phone held sideways (844 × 390) is a phone for this dialog too: the same bottom sheet, grabber and drag as upright — the lead form and
   *  Return Lead (held calls 2026-10-24, K-9). Without it a sideways phone keeps the dialog's centred card (W1). */
  sheetSideways?: boolean
  /** The panel's accessible name where it must not follow the head's title (a screen of a short list names its section; the dialog is still "Edit lead"). */
  ariaLabel?: string
  /** Esc does this instead of `onClose` (Create quote's picker steps back to the start); `false` leaves Esc to something open over the panel (a template's menu). */
  onEscape?: (() => void) | false
  /** The head's close waits while the dialog's work is in flight (the import wizard while an import runs). */
  closeDisabled?: boolean
  /** The close control's name and tooltip, where "Close" must say what closes ("Close review"). */
  closeLabel?: string
  /** The panel stays on the top margin (48 down) while its height changes with the step, instead of re-centring — the Move stage window. */
  alignTop?: boolean
  /** (round 19, F-6 — CODE-25) A left column that scrolls on its own, beside the body: the Filters rail, the Move stage steps, the import
   *  wizard's steps. The body keeps its padding and is the one `useScrollEdges` watches. A phone's chip row or first screen is the caller's
   *  content — pass `rail` only where the rail itself stays. `railProps` carries the column's own class (width, fill), role and label. */
  rail?: ReactNode
  railProps?: { className?: string; role?: string; 'aria-label'?: string }
  /** (round 19, F-6 — CODE-25) The body's content swapped as a wizard moves: the old step leaves on the step motion's 160, the new one enters on
   *  220 (x 16 + opacity), `dir` 1 forward / -1 back. `key` names the step. Without it the children are the body, as ever. */
  steps?: { key: string | number; dir?: 1 | -1 }
  /** (round 19, F-6) A body with no padding at ANY width, a phone sheet's side gutter included — what `flush` is on a desk. */
  bare?: boolean
  /** (round 19, F-6) On a phone the body is 16 all round and its gaps 16, not the desk's 24 (a filters pane, the Deleted sheets, as they drew them). */
  tight?: boolean
  /** (round 19, F-6) The panel is the anchor of an `inset` bar (the Deleted sheets' bulk bar floats 24 above the panel's foot edge). */
  anchor?: boolean
  /** (round 19, F-6) The panel keeps a 48 margin above and below, as the xl window does (its height at most the viewport less 96) — the Deleted sheets. */
  capped?: boolean | 'narrow'   // 'narrow': a tablet also clamps the 1200 to the viewport less 96 (the Deleted leads sheet's rule); true keeps the Dialog's 48
  /** The head's own class — a phone head that wraps its actions under the title (the Deleted libraries), or starts its lines at the top (Return details). Double its class: `.x.x`. */
  headClassName?: string
  /** Tags right after the title, on its line (Return details' status). */
  chips?: ReactNode
  /** (round 19, F-6) The body reserves the floating bar's band at its end: 96 under the last row (the Deleted sheets while a selection shows its bar). */
  band?: boolean
  /** The body's own class, role and handles (a Filters pane is `role="tabpanel"`; a sheet's body says `data-bulk` while a selection floats its bar). */
  bodyProps?: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'style'> & { [handle: `data-${string}`]: string | boolean | undefined }
  /** The panel's `data-testid` (a handle that stays when an overlay moves onto the house Dialog). */
  testId?: string
  /** Other `data-*` handles a moved overlay's panel wore (`data-kind`) — they stay. */
  panelData?: { [handle: `data-${string}`]: string | boolean | undefined }
  /** The foot's own class: a phone foot that wraps its start link onto its own line (Choose a template). */
  footClassName?: string
}) {
  useScrollLock(open)   // the page never scrolls behind this surface
  const panel = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  useEscapeLayer(open && onEscape !== false, panel, typeof onEscape === 'function' ? onEscape : onClose)
  useDialogFocus(open, panel)
  /* (round 19, F-1) the body writes where it stands (`data-at-start` · `data-at-end` · `data-overflows`); the head's and the foot's shadows read it
     in dialog.module.css — the foot's only while more is below, the head's only once scrolled. */
  const scrollRef = useScrollEdgesRef()
  const bodyNode = (
    <div ref={scrollRef} {...bodyProps} className={`${styles.body}${bodyProps?.className ? ` ${bodyProps.className}` : ''}`} data-flush={(flush && !rail) || undefined} data-bare={bare || undefined} data-tight={tight || undefined} data-band={band || undefined}>
      {steps ? (
        <AnimatePresence mode="wait" initial={false} custom={steps.dir ?? 1}>
          <motion.div key={steps.key} className={styles.stepPane} custom={steps.dir ?? 1} variants={stepSwap} initial="initial" animate="animate" exit="exit">{children}</motion.div>
        </AnimatePresence>
      ) : children}
    </div>
  )
  /* (round 19, F-5, CODE-24) a dialog opened from inside a surface takes the nested layer and the light scrim by itself — read once, on the open,
     from where focus stood; the `nested` prop stays an override. */
  const overlayRef = useCallback((el: HTMLDivElement | null) => {
    overlay.current = el
    /* …but a phone's menu sheet (a ⋮, "New lead ▾") is a surface that is closing as this dialog opens — focus is still in it for that one moment — so it is not a layer
       to nest on: the dialog stands on the page, on the page's own scrim. */
    /* (round 19 landing) …unless another surface stays open under that menu (a drawer's ⋮ › Delete): then the confirm layers on the drawer, as the
       standing rule says (a nested dialog stacks above a phone sheet). A lone menu sheet still opens its dialog on the page. */
    const menu = document.activeElement?.closest('[role="menu"]') ?? null
    const under = !!menu && [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-om-surface]')]
      .some((s) => s.getAttribute('role') !== 'menu' && !s.contains(menu) && !el?.contains(s))
    if (el && !nested && openedFromSurface() && (!menu || under)) el.setAttribute('data-nested-auto', '')
  }, [nested])
  /* (REG-353) ≤767 the canvas draws the form / modal sizes as bottom sheets (1e Create New Lead, 1g Filters,
     2i…2m, 3e, 3g): they rise off the bottom edge instead of scaling in the middle, and wear the grabber.
     The compact / standard alerts stay centred cards (canvas 2e Delete Task). */
  const phone = useSheetLayout({ sideways: sheetSideways })   // (round 19, F-7) a sideways phone keeps the dialog's own centred card (W1, REG-2810…)
  const asSheet = phone && !alert && !phoneFull && (size === 'form' || size === 'modal')
  /* (round 19, F-2) a dialog shown as a sheet follows the finger down and answers Back like every sheet */
  useSheetDrag({ panel, scrim: overlay, onClose, open: open && asSheet })
  useCloseOnBack(open && asSheet, onClose)
  useSheetFootLift(open && footer !== undefined && (asSheet || (phone && phoneFull)), panel)   // (quotes on the move, B-19) a sheet's foot lifts the snackbar
  /* (responsive audit 2026-10-23, W6 — a bug fix, W4-27) 768–1024 a centred dialog tall enough to reach the snackbar's band (24 above the
     screen's foot, 48 tall) had its foot's buttons under an Undo (Edit PO after an approval): the snackbar rests 16 above that foot while the
     dialog is open — only then; a desk keeps the mock's corner. */
  useSheetFootLift(open && footer !== undefined && !phone, panel, { query: '(min-width: 768px) and (max-width: 1024px)', lowOnly: 72 })
  const node = (
    <AnimatePresence>
      {open ? (
        <motion.div ref={overlayRef} className={styles.overlay} data-nested={nested || undefined} variants={scrimFor(asSheet ? 'sheet' : 'dialog')} initial="initial" animate="animate" exit="exit"
                    onMouseDown={(e) => { if (closeOnScrim && e.target === e.currentTarget) onClose() }}>
          <motion.div ref={panel} className={`${styles.panel} ${styles.dialog}`} style={fluid ? undefined : { width: sheetSideways && asSheet ? undefined : width /* (r19 triage — a bug fix) a phone held sideways takes the sheet's full width; the inline width beat it (600 wide at 844 × 390) */, height: height === 'xl' ? undefined : height, ['--dialog-min' as string]: minHeight === undefined ? undefined : `${minHeight}px` }} variants={asSheet ? bottomSheet : modalPanel} data-sideways-sheet={(sheetSideways && !alert && (asSheet || (phone && phoneFull))) || undefined} data-size={size} data-sheet={asSheet || undefined} data-fluid={fluid || undefined} data-height={height === 'xl' ? 'xl' : undefined}
                      initial="initial" animate="animate" exit="exit"
                      data-alert={alert || undefined} data-phone-full={phoneFull || undefined} data-testid={testId} {...panelData} data-anchor={anchor || undefined} data-top={alignTop || undefined} data-capped={capped === 'narrow' ? 'narrow' : capped ? '' : undefined} data-footless={footer === undefined || undefined}
                      role="dialog" aria-modal="true" aria-label={ariaLabel ?? title} tabIndex={-1}>
            {asSheet ? <span className={styles.grabber} data-sheet-grab="" aria-hidden /> : null}
            <SurfaceHead title={title} eyebrow={eyebrow} subtitle={subtitle} leading={leading} actions={actions} onClose={onClose} closeDisabled={closeDisabled} closeLabel={closeLabel} chips={chips} className={headClassName} />
            {rail ? (
              <div className={styles.split}>
                <div {...railProps} className={`${styles.rail}${railProps?.className ? ` ${railProps.className}` : ''}`}>{rail}</div>
                {bodyNode}
              </div>
            ) : bodyNode}
            {footer !== undefined ? <SurfaceFoot className={footClassName}>{footer}</SurfaceFoot> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
  if (portal) { if (typeof document === 'undefined') return null; return createPortal(node, document.body) }
  return node
}

/** A confirm's message (REG-725: 14/20 in the text's ink, one for every confirm). */
export function DialogMessage({ children }: { children: ReactNode }) {
  /* (the pending pass 2026-11-03, B-H2) a failure said in a dialog reads the house words — offline "— you’re offline" */
  return <span className={styles.message}><ConnectionWords>{children}</ConnectionWords></span>
}

/** Destructive primary for confirmation dialogs (Delete / Delete Forever / Empty Trash). */
export function DangerButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={styles.dangerButton} onClick={onClick} disabled={disabled}>{children}</button>
  )
}
