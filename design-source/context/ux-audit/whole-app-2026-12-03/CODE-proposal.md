# CODE lane — the foundation under a super-smooth OpenMaison (3 Dec 2026)

This lane read the code, not the screens. Every rule below is something testers felt on a phone or a tablet, traced back to the shared
piece that causes it. Each part is a short spec a developer could build from. It names the files that adopt it and the findings it
closes (`CODE-nn` in `CODE.json`).

Five pieces carry nearly all of it:
- one scroll-edge hook
- one motion table
- one gesture module
- one bottom-inset variable
- one layer scale

Plus a sixth move that makes the other five land once instead of 21 times: one dialog shell.

Nothing here removes a feature. Rows, menus, dialogs and words stay where they are. What changes is how edges, motion, fingers and
keyboards behave, the same way on every surface.

---

## 1 · Scroll edges and the end gap: one hook, one class  *(changes the mock: the desk dialog foot at a scroll's end, and dialog heads while scrolled)*

**The problem.** Six mechanisms each answer a different question about where a scroller stands, so a foot shadow stays on at the end
(19 of 21 surfaces). Page feet shadow all the time. End gaps run from 0 to 130 px. *(CODE-01, 02, 03, 04, 05, 28, 30)*

**Spec: `useScrollEdges(ref, { axis = 'y' | 'x' | 'both' })`** in `components/om/scroll-edges.ts`. It grows out of `edge-fade.ts`.
- **What it writes.** It sets DOM attributes on the scroller only. There is no React state and no re-render.
  - `data-at-start` while `scrollTop ≤ 1` (or `scrollLeft` for the x axis).
  - `data-at-end` while `scrollTop + clientHeight ≥ scrollHeight − 1`.
  - `data-overflows` while the content is bigger than the box.
  - For both axes, x gets its own `-x` suffix: `data-at-start-x` and `data-at-end-x`.
- **How it measures.** Two 1px sentinels (first and last child), watched by one shared `IntersectionObserver` per root. A
  ResizeObserver and a MutationObserver catch the cases a sentinel can't (a box that changes size, or children added or removed).
  - No per-frame `getBoundingClientRect`, which also retires `useStuck`'s per-frame reads (CODE-28).
- **The window.** `useScrollEdges(null)` marks `<html>`, for page feet and page headers.
- **How the CSS reads it.** One rule per edge, in `dialog.module.css` / `surface-parts`:
  ```css
  [data-scroll-edges]:not([data-at-end]) ~ .foot, .foot[data-under]  { box-shadow: var(--om-shadow-modal-footer); }  /* only while more is below */
  [data-scroll-edges]:not([data-at-start]) ~ .head { box-shadow: inset 0 -1px 0 var(--om-color-surface-variant), var(--om-elevation-level-1); }  /* rule always; shadow while scrolled */
  ```
  - A head takes its shadow when the scroller is not at its start. A foot takes its shadow when it is not at its end.
  - The 1px rules stay, as REG-725 asked. The shadow joins a rule only while content is really under that edge.
- **Sideways (tables).**
  - `data-at-start-x` replaces the 23 inline `toggleAttribute('data-scrolled' …)` handlers. The frozen column shows its shadow when
    the table is not at its x start.
  - `data-at-end-x` replaces `useOverflowX`'s `data-at-end`. The parked band shows its shadow when the table is not at its x end.
- **Page feet.** These read `:root:not([data-at-end])`:
  - the confirm bar
  - the quote Preview foot
  - the Items touch foot
  - the signing bar
  - the phone dock's soft shadow (its hairline stays)

**The end gap: one token, one class.**
- `--om-end-gap-list: 8px`. For a list scroller (menus, sheets of rows, the bell, search, Settings list), the space after its last
  row's own padding.
- `--om-end-gap: 24px`. For a content scroller inside an overlay (dialog, drawer, sheet with a form), above its foot. This is the
  value Dialog and Drawer already use, so they don't move.
- `--om-page-end: 48px` at a desk. On a phone it is `max(48px, var(--om-inset-bottom) + 48px + 16px)` (dock + Maison AI button
  + 16 = today's 150).
  - It is applied **once**, by the shell's page column (`app-shell .content` or `PageReveal .content`), never by a page.
- `.endGap` / `.endGapList` are exported from the scroll-edge module for any other scroller.

**Who adopts it.**
- `components/om/`: `use-overflow.ts` (retired), `use-overflow-x.ts` (its atEnd), `edge-fade.ts` (becomes the hook), `use-stuck.ts`,
  `dialog.tsx`, `drawer.tsx`, `sheet.tsx`, `surface-parts.tsx`, `table-core.module.css`.
- `components/shell/`: `use-window-scrolled.ts`, `page-header(-l2)`, `app-rail`, `mobile-nav.module.css`, `app-shell.module.css`.
- The 18 hand-rolled `useOverflow` callers, and the 23 inline handlers listed in CODE-03.
- `confirm-page`, `quote-preview`, `items-touch-foot`, `sign-phone`.
- The 25 stylesheets that declare `--fab-clearance` drop their copies. Keep the token as an alias for one release.

**What it removes.** `footShadowUntilEnd` (both props), `useOverflow`, `useWindowScrolled`, 23 handlers, 25 page clearances.

---

## 2 · One motion table  *(no mock change: timing only)*

**The problem.** Dialog, Drawer, Sheet, menus and the AI sheet each enter and leave on their own curve. The drawer appears 60% opaque.
A sheet's scrim leaves 40 ms before the sheet. 72 transitions use raw values, the page reveal among them. 34 smooth scrolls ignore
reduced motion. *(CODE-20, 21, 22, 23)*

**Spec** (`lib/motion.ts` + the CSS twins in `globals.css`). Enter uses *decelerate* `(0,0,.2,1)`, exit uses *accelerate* `(.4,0,1,1)`,
and the exit runs at about 70% of the enter. The scrim and its panel share one duration.

| Surface | Enter | Exit | Moves |
|---|---|---|---|
| Hover / press tint | 50 ms | 150 ms out | colour only |
| Toggle / control | 150 ms | 150 ms | colour, transform |
| Anchored menu · popover · picker | 150 ms | 100 ms | opacity + scale .96 **from the anchor's corner** (origin follows `align` and the flip) |
| Tooltip | 100 ms after the 500 ms wait | 75 ms | opacity |
| Dialog (centred) + scrim | 200 ms | 140 ms | opacity + scale .96 / y 8 → 1; scrim opacity, same timings |
| Drawer (side) | 220 ms | 160 ms | x from its width, **opacity 1 throughout** (no 0.6 jump) |
| Bottom sheet (Sheet · Dialog sheet · Drawer sheet · SaveBar) + scrim | 280 ms | 200 ms | y 100% → 0; the scrim fades **with** it (280 / 200) |
| Step inside a surface (wizard step, sheet back) | 220 ms | 160 ms | x 16 + opacity, direction by step |
| Snackbar | 200 ms | 150 ms | y 16 + opacity; swipe-out follows the finger |
| Page reveal (ghost → page) | `--motion-reveal` 240 ms | ghost out 200 ms | opacity only, no transform |
| Hand-moved things (lifted card, released sheet, flung snackbar) | spring `settle` | spring `settle` | springs only where a hand let go |

- **Overlays never spring on enter.** That means the AI sheet: `ai-sheet.tsx:165` moves onto the sheet row.
- **Reduced motion.** It stays the global 80 ms fade. Add one helper, `scrollBehavior()`, which returns `'auto'` under reduce, and
  use it in the 34 `behavior: 'smooth'` calls.
- **Layout animations** (`layoutId` on cards) run only while a card is being moved, not on every board render.
- **Adopts it:**
  - `lib/motion.ts` (new `drawer`, `step`, `reveal`, `scrimFor(surface)` variants)
  - `drawer.tsx`, `sheet.tsx`, `dialog.tsx`, `portal-menu.tsx` (origin)
  - `ai-sheet.tsx`
  - `page-reveal.module.css`
  - `items-table.module.css`, `areas.module.css`, `settings.module.css`, `credits-card.module.css`, `credit-token.module.css`,
    `stage.module.css`
  - the 34 smooth scrolls (CODE-23)

---

## 3 · One gesture module: sheets, drawers, boards, rails, viewers, Back  *(no mock change at ≥1025)*

**The problem.** The grabber promises a drag that never comes. A finger pan flashes a lifted card on the Leads board. Back leaves the
page under an open sheet. A drawer sheet lets the page scroll behind it. Hover sticks after a tap. Taps get the browser's grey flash or
no feedback at all. Three pinch implementations exist side by side. *(CODE-06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 27)*

**Spec: `components/om/gestures.ts`.**
- **Every sheet** (the house Sheet, a Dialog shown as a sheet, a Drawer shown as a sheet): **drag down to dismiss.**
  - **Where it starts:** the grabber or the head, or the body when it sits at `data-at-start`.
  - **What the finger does:** the sheet follows it 1:1 and the scrim fades with the distance.
  - **Closes:** past 30% of the sheet's height, or a fling over 600 px/s downward. It closes through the same `onClose`, so a form
    with typed input asks first, exactly as the scrim does today.
  - **Otherwise:** it returns on `spring.settle`. Dragging up past full height rubber-bands at 0.2.
  - `touch-action: none` on the grabber and head only. The body keeps `pan-y` and `overscroll-behavior: contain`.
- **Modal means modal.**
  - A Drawer in sheet mode calls `useScrollLock`, sets `aria-modal`, and traps focus.
  - `overscroll-behavior: contain` goes on the house `.body` of Dialog, Drawer and Sheet.
  - The orphan comment in `globals.css:387` becomes this rule.
- **Back closes the top layer.**
  - `useCloseOnBack(open, onClose)` in `surface.ts`, used by Dialog, Sheet, Drawer (sheet mode) and the step screens.
  - It uses `CloseWatcher` where the browser has it, otherwise a `pushState` marker + `popstate`, the way `contracts/sign/quote-layer.tsx`
    already does it. A close by any other route pops the marker.
- **Boards** (`useLiftDrag`):
  - A **mouse or pen** lifts after 4 px, as today.
  - A **finger** never lifts on travel. It lifts on a **500 ms still hold** (the house `useLongPress` timing), with a 1.03 scale.
    A pan that starts without the hold stays the board's scroll.
  - The Leads board's `canStart` refuses `pointerType === 'touch'` until the hold path lands. That is a one-line fix today
    (`board.tsx:142`, the same line To-dos already has).
- **Rails** (Tabs, ChipRail, scope rows) keep `useEdgeFade`/`bringIntoRail`, now on `useScrollEdges({ axis: 'x' })`,
  `overscroll-behavior-x: contain`, and no snap. A tap anywhere on a tab opens it. The count's meaning lives in the tab's
  "Title · n" head (CODE-15, decided P9 — revisit).
- **Viewers:** one `usePinchPan(ref, { max: 4, doubleTap: 2.5, onSwipe })` for the paper viewer, the file viewer and the portal
  photo viewer.
- **Snackbar:** a sideways drag past 40% of its width, or a fling, dismisses it.
- **Touch feedback:**
  - `html { -webkit-tap-highlight-color: transparent }`.
  - Under `(hover: none)`, one pressed state: rows, cards, menu rows and IconButtons take `--om-color-hover-08p` while pressed
    (0 ms in, 150 ms out).
  - Every `:hover` paint sits inside `@media (hover: hover)`. design:lint gets a `hover-guard` rule that ratchets the 383 down,
    starting with `icon-button`, `table-core` and `segmented`.
- **Adopts it:**
  - `sheet.tsx`, `dialog.tsx`, `drawer.tsx`, `surface.ts`, `use-lift-drag.ts`
  - `leads/kanban/board.tsx`, `leads/tasks/tasks-board.tsx`, `dashboard/frame/arrange.tsx`
  - `tabs.tsx`, `chip-rail.tsx`, `snackbar.tsx`
  - `paper-viewer.tsx`, `use-pinch-swipe.ts`, `portal/project/photo-viewer.tsx`
  - `globals.css`, `scripts/design-lint.mjs`

---

## 4 · One viewport and keyboard rule  *(no mock change)*

**The problem.**
- Five bottom-offset variables are composed piece by piece.
- On an iPhone the keyboard covers every pinned foot.
- Focus can hide under the sticky header.
- Ten hand-rolled modals cap at `100vh − 96` while the house Dialog caps at `100dvh − 48`.

*(CODE-16, 17, 18, 19, 29)*

**Spec.**
1. **One bottom inset.** `page-foot.ts` grows into the shell's one watcher. It writes
   `--om-inset-bottom = max(dock height, highest page foot, open sheet foot, --om-keyboard) + env(safe-area-inset-bottom)` on `<html>`.
   - It measures on scroll, resize, mutation and transitionend, with no 1 s interval.
   - Every floating piece rests at `calc(var(--om-inset-bottom) + 16px)`: the snackbar, the Maison AI button, the bulk bar, the upload
     toast, the AI sheet and the schedule's phone dock.
   - `--bottom-dock`, `--page-foot`, `--sheet-foot` and `--fab-clearance` become aliases for one release, then go.
2. **One keyboard inset.** `useKeyboardInset()` lives in `KeyboardRoom`.
   - **On iOS** (the window doesn't resize) it writes
     `--om-keyboard = max(0, innerHeight − visualViewport.height − visualViewport.offsetTop)`, in a `visualViewport` resize/scroll
     listener.
   - **On Android** (`resizes-content`) it stays 0, and today's step-away rule stays.
   - Every pinned foot (SaveBar, sheet and Dialog feet, composers, quick add) sits at `bottom: var(--om-keyboard)`. The sheet's
     `max-height` takes it off.
   - The Maison AI dock's own `visualViewport` code (`maison-dock.tsx:363`) moves onto it, and `Sheet`'s `lift` prop goes.
3. **Focus never hides.**
   - PageHeader / PageHeaderL2 / the tab strip write `--om-sticky-top`, their stuck height.
   - `html { scroll-padding-top: calc(var(--om-sticky-top) + 16px); scroll-padding-bottom: calc(var(--om-inset-bottom) + 16px) }`.
   - The three local `scroll-margin-top`s go.
4. **Heights use `dvh`, always.** One overlay cap: `calc(100dvh - 48px)` at a desk (the Dialog's), the sheets'
   `min(88dvh, 100dvh − 56px)` on a phone, and `env(safe-area-inset-*)` on every edge-touching piece (the four found without it:
   `upload-toast`, `ai-sheet`, `schedule .dock`, `invoice-paper .phoneFoot`).
   - design:lint gets a `vh-unit` rule.
5. **Inputs at 16 at ≤1024** already hold. A touch tablet's fields measured 16 px, so the house TextField is right. Keep it as a lint
   rule.

---

## 5 · One layering scale  *(no visual change)*

**The problem.** The layer order is 45 literal numbers in about 30 files. A confirm opened from a sheet lands under it unless someone
remembers `nested`. *(CODE-24)*

**Spec.** These tokens go in `globals.css`. design:lint refuses any literal `z-index ≥ 50`. Below 50, z-index stays local and means
"inside my own stacking context".

| Token | Value | Who |
|---|---|---|
| `--om-z-sticky` | 20 | page header, L2 header, tab strip, sticky table heads |
| `--om-z-rail` | 70 | the app rail |
| `--om-z-foot` | 80 | page feet, bulk bars, SaveBar, phone dock |
| `--om-z-fab` | 90 | Maison AI button, upload toast |
| `--om-z-popover` | 95 | anchored popovers that aren't menus (assign, tasks, AI sheet) |
| `--om-z-panel` | 100 | Drawer (its scrim −1) |
| `--om-z-modal` | 110 | Dialog and its scrim, record popups |
| `--om-z-sheet` | 115 | bottom sheets |
| `--om-z-modal-nested` | 120 | a dialog opened from a dialog or a sheet |
| `--om-z-menu` | 130 | PortalMenu, pickers, global search, bell |
| `--om-z-toast` | 135 | snackbar |
| `--om-z-tooltip` | 140 | tooltip |
| `--om-z-skip` | 200 | skip link |

**Nesting without a prop.** A Dialog reads whether its opener sits inside a surface: `document.activeElement.closest(SURFACE)` at
open time. If it does, it takes `--om-z-modal-nested` and the light scrim by itself, and the `nested` prop becomes an override.

**Adopts it:** the 30 files listed in CODE-24, `dialog.tsx`, `scripts/design-lint.mjs`.

---

## 6 · One dialog shell for the 21 hand-rolled overlays  *(no visual change: same head, foot and sizes)*

**The problem.** Twenty-one overlays keep their own overlay, panel, phone-sheet rules, grabber, height caps and foot-shadow wiring. So
every rule above would have to be built 21 times, and the copies have already drifted (vh vs dvh, containment, 16 grabbers).
*(CODE-25, 18)*

**Spec.** Dialog gains two slots. With those in place, §1 to §4 land once, in `dialog.tsx`.
- **`rail`** is a left column that scrolls on its own: the Filters rail, the Move stage steps, the import wizard's steps. On a phone it
  becomes the sheet's first screen or a chip row, as each does today.
- **`steps`** holds the body content, swapped under `AnimatePresence` with the step motion from §2: the Contacted journey, Return
  Lead, Create quote.

**Migration order** (smallest risk first). Each one is checked against its own probe and the 1440 shot. Its visible output must be
byte-identical at ≥1025.
1. The seven filter modals (`filters-modal`, `tasks-`, `quotes-`, `contracts-`, `files-`, `projects-`, `tickets-filters-modal`). They
   are near-identical.
2. The three Deleted sheets (`deleted-sheet`, `deleted-files-sheet`, `library-deleted-sheet`). `deleted-contracts-sheet` is already a
   Dialog (`phoneFull`), so it is the model for the other three.
3. `template-dialogs`, `attach-files-modal`, `return-details-modal`, `folders/move-dialog`.
4. `lead-form`, `return-lead-wizard`, `create-quote-modal`, `import-wizard`, `review-sheet`, `move-stage/wizard`.

---

## 7 · What to build first (the quick wins)

1. **Two one-line fixes**, both proven on the live build:
   - The Leads board refuses a touch pointer (`board.tsx:142`). This stops the lifted-card flash on iPad pans (CODE-09).
   - The Drawer locks the page and contains its scroll in sheet mode (`drawer.tsx`: `useScrollLock(open && sheet)`, plus
     `overscroll-behavior: contain` on `.body`). This stops the page scrolling behind the To-do sheet (CODE-06).
2. **The foot shadow at the end.** `untilEnd` becomes the default in `use-overflow.ts:17`. It is a one-line change that answers the
   team's ask (d) on all 21 surfaces today (CODE-01). After that, build `useScrollEdges` (§1).
3. **The end gap:** `--om-page-end` on the shell column, and the 25 page copies removed (CODE-04).
4. **Back closes sheets** (`useCloseOnBack`), and **drag-to-dismiss** in the house Sheet / Dialog / Drawer (CODE-08, 10).
5. **The iPhone keyboard inset** (`--om-keyboard`) and focus `scroll-padding` (CODE-16, 29).
6. Then the motion table, the z tokens, the hover guard and the dialog-shell migration, round by round, each with its own probe.

Findings closed by these seven moves: all 30 in `CODE.json`.
