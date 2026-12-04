/**
 * Motion tokens — build plan §03.
 * Anchored on the designer's own Figma reaction timings:
 *   hover micro-motion  = 50ms ease-out        (56 reactions)
 *   control toggles     = 150ms ease-in-out    (10 reactions)
 * extended into a coherent scale for surfaces Figma cannot express.
 * All animation is transform/opacity only; prefers-reduced-motion collapses
 * everything to an 80ms opacity fade (see globals.css).
 */

export const duration = {
  hover: 0.05,      // Figma: 50ms
  toggle: 0.15,     // Figma: 150ms
  menu: 0.15,
  menuExit: 0.1,
  modal: 0.2,
  modalExit: 0.14,
  /** (round 19, F-5) a side panel: x from its width, opacity 1 throughout */
  drawer: 0.22,
  drawerExit: 0.16,
  step: 0.22,
  stepExit: 0.16,
  sheet: 0.28,
  sheetExit: 0.2,
  snackbar: 0.2,
  snackbarExit: 0.15,
  /** (round 19, F-5, CODE-22) a ghost gives way to its page: opacity only */
  reveal: 0.24,
  revealExit: 0.2,
} as const

/**
 * (round 19, F-5 — CODE-20 · 21 · 22 · 23 · Vicky: "go ahead with all your recommendations") **The one motion table.** Enter on *decelerate*, exit
 * on *accelerate* at about 70% of the enter, a scrim on the same duration as its panel, no spring on an overlay's enter (springs are for a thing a
 * hand moved: a lifted card, a released sheet, a flung snackbar). Hover / press tint 50 ms · control 150 ms · anchored menu 150 in / 100 out ·
 * tooltip 100 in / 75 out · dialog 200 / 140 · drawer 220 / 160 · bottom sheet 280 / 200 · step 220 / 160 · snackbar 200 / 150 · page reveal 240.
 * The CSS twins are `--motion-*` in app/globals.css.
 */
export const ease = {
  standard: [0.4, 0, 0.2, 1] as const,
  decelerate: [0, 0, 0.2, 1] as const,
  accelerate: [0.4, 0, 1, 1] as const,
}

export const spring = {
  /** Kanban drop / layout re-stacks / FAB sheet. */
  settle: { type: 'spring' as const, stiffness: 380, damping: 30 },
  /** Badge pop-ins. */
  pop: { type: 'spring' as const, stiffness: 500, damping: 28 },
}

/** Framer Motion variants for the anchored-overlay family (menus, popovers). */
export const anchoredSurface = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1, transition: { duration: duration.menu, ease: ease.decelerate } },
  exit: { opacity: 0, scale: 0.97, transition: { duration: duration.menuExit, ease: ease.accelerate } },
}

export const modalPanel = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: duration.modal, ease: ease.decelerate } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: duration.modalExit, ease: ease.accelerate } },
}

/** A side panel (Drawer): slides from its own width and stays opaque — no 0.6 jump (CODE-20). `px` = the panel's width. */
export const drawerSlide = (px: number) => ({
  initial: { x: px },
  animate: { x: 0, opacity: 1, transition: { duration: duration.drawer, ease: ease.decelerate } },
  exit: { x: px, transition: { duration: duration.drawerExit, ease: ease.accelerate } },
})

/** The scrim shares its panel's duration (CODE-20): a dialog's 200 / 140, a drawer's 220 / 160, a bottom sheet's 280 / 200. */
export const scrimFor = (surface: 'dialog' | 'drawer' | 'sheet') => {
  const [enter, exit] = surface === 'sheet' ? [duration.sheet, duration.sheetExit] : surface === 'drawer' ? [duration.drawer, duration.drawerExit] : [duration.modal, duration.modalExit]
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: enter, ease: ease.decelerate } },
    exit: { opacity: 0, transition: { duration: exit, ease: ease.accelerate } },
  }
}

/** The dialog's scrim (kept under its old name: every hand-rolled overlay still imports it). */
export const overlayFade = scrimFor('dialog')

/** (CODE-23) `behavior` for a programmatic scroll: smooth, except for a person who asked for less motion — the 34 literals `'smooth'` become this. */
export function scrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined' || !window.matchMedia) return 'auto'
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

/** Mobile bottom sheet (REG-353): the surface slides up off the bottom edge and back down — the canvas'
 *  presentation for every menu, popover, picker and form modal at ≤767 (screens 1d…3k). */
export const bottomSheet = {
  initial: { y: '100%' },
  /* opacity and scale too: a Dialog open on its first paint (a `?open=` deep link) hydrates on `modalPanel` (the phone query reads false
     on the server) and switches to these variants mid-animation — without them its panel stayed at modalPanel's opacity 0 · scale 0.96.
     (S45B) `x: 0` the same way for a Drawer open on its first paint (`?open=<milestone>`, `?crew=1`): it hydrated on the desk's slide (x =
     its width) and stayed off the phone's screen beside its scrim. */
  animate: { y: 0, x: 0, opacity: 1, scale: 1, transition: { duration: duration.sheet, ease: ease.decelerate } },
  exit: { y: '100%', transition: { duration: duration.sheetExit, ease: ease.accelerate } },
}

export const snackbarRise = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.snackbar, ease: ease.decelerate } },
  exit: { opacity: 0, transition: { duration: duration.snackbarExit, ease: ease.accelerate } },
}
