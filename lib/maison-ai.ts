'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Pattern } from '@/lib/visualizer/patterns'   // (UAT round 2026-11-02, row 650) a board swatch's motif

/**
 * Maison AI's context store (REG-507). The FAB and its sheet live in the app shell (components/shell/maison-ai.tsx) so every
 * page in the shell opens the same sheet; a page with scripted suggestions — the listing, Lead Details, Qanvast Ops › Leads —
 * registers them here, and the listing also says when the FAB should ride above the review banner (`raised`).
 *
 * (gaps build I, I-Q16 — 1.0's mAIson bot acted, J-228) A suggestion is its words (it still answers coming soon) or an action the sheet
 * runs: **run** (open a record, a view), **answer** (a short list in the sheet — each row opens its record; given, or fetched when pressed),
 * **propose** (what it will do, in the sheet, with one button — the press runs the page's existing server action, its rule and its refusal).
 * Nothing is metered (Q-30); every answer comes from the studio's own records. The store keeps the words; the sheet asks for the live
 * suggestion when pressed, so an action never runs on stale records.
 * (pending modules S10 — card held:maison-ai, "words-only suggestions that answer Coming soon · make each act or drop it") No suggestion is
 * words alone any more: a plain string that is still pressed is ASKED, as if typed in the Ask box, and answered by rule from the records.
 */
export type MaisonRow = { id: string; label: string; meta?: string; href?: string; run?: () => void
  /** (pending modules S10) a press asks this question — "which lead?" answered by picking one */ ask?: string
  /** (pending modules S10 — "charts drawn inside the answer") the row's share of the answer's largest figure, 0…1, drawn as a bar under it */ share?: number
  /** (the Dashboard redesigned 2026-10-26, P-10 — "a list you can act on: rows with their verb, the same as Needs you") the row's one verb, a
      quiet button at its end: it opens (`href`) or asks (`ask`) — the words still open the row's record */
  verb?: MaisonDoor }

/* ── (the Dashboard redesigned 2026-10-26 — his marks P-10 · lane D4; 1.0's answer components A-5 · A-6 · A-7 · A-8 · A-11 · A-12 · A-13 ·
   A-14, D-1.0-home-and-chat.md §3.A) **Answers as cards you can use**, additive: an answer may carry, beside its words and rows, a few figures,
   one record, a small chart, a timeline, a comparison and its doors — drawn on the house pieces wherever Maison AI answers (the docked field on
   the Dashboard, the sheet everywhere else; components/maison-ai/answer-cards.tsx). Every value comes from the studio's records by rule, as
   the answer's words do; every door opens with the way back. A receipt is what a change Maison AI ran did, with its Undo (client-made). ── */

/** A door: one press to the place (`href`), a question asked (`ask`), or a call / WhatsApp (`tel:` · `wa.me` in `href`, `channel` drawn as its
    glyph — the only verbs that carry one, his § 2). Doors that share a `group` fold into "{group} · n ▾" (1.0's grouped doors). */
export type MaisonDoor = { label: string; href?: string; ask?: string; channel?: 'call' | 'whatsapp'; group?: string; testId?: string }
/** A figure: the house number tile (StatTile) — its caption, the figure, the line under it, and where a press goes. `grade` only where the
    figure's own report grades it. */
export type MaisonFigure = { key: string; label: string; value: string; help?: string; grade?: 'good' | 'warn' | 'bad'; href?: string; ask?: string }
/** A record: a lead or a project as one card — its name, its line (property · budget · source), the facts known, what to focus on. */
export type MaisonRecord = { kind: 'lead' | 'project'; name: string; line?: string; facts?: { label: string; value: string }[]; points?: string[]; note?: string }
/** A small chart — bars over a few periods (1.0's "Chart Engine" bar, A-12): each bar's words, its value in the figure's words, its share of
    the largest (the bar's height). The figure is in the words; the bar only shows it. */
export type MaisonChart = { label: string; bars: { key: string; label: string; value: string; share: number }[] }
/** A timeline: what happened on a record, newest first, a type glyph each (the house timeline, components/om/timeline.tsx). */
export type MaisonTimelineItem = { id: string; day: string; time: string; icon: string; text: string }
/** A comparison: this beside that, row by row (1.0's `compare_entities`, A-14). */
export type MaisonCompare = { left: string; right: string; rows: { label: string; left: string; right: string }[]; note?: string }

/** (parity map, TD-107 · FB-118) `chips` — questions to ask next (what Maison AI answers, when nothing matched); `link` — the one button to the
    record or the report the answer comes from.
    (pending modules S10) `plan` — a change the Ask box proposes: the sheet shows what will happen with one confirm, and the confirm runs it
    through the page's own action, with Undo (components/shell/maison-plans.ts). Nothing is written until it is pressed.
    (the Dashboard redesigned 2026-10-26, P-10) `figures` · `record` · `chart` · `timeline` · `compare` · `doors` — the answer's cards. */
/** (UAT round 2026-11-02, row 650) A picture board — a moodboard answered with pictures: the look in rooms (the client's own versions, the AI
    Visualizer's sample rooms made ahead in it), its finishes as swatches (the catalogue's and the studio's own, Company › Materials), its five
    colours, where each picture comes from, and — for a lead or a project — Save to their Files. `css` is a swatch's background (its photo, its
    motif or its colour — lib/visualizer/materials.ts `chipCss`), carried as data. */
export type MaisonBoardPicture = { key: string; src: string; caption: string; kind: 'version' | 'sample' }
export type MaisonBoardSwatch = { key: string; name: string; sub: string; css: string; hex: string; own: boolean
  /** a catalogue finish's motif (a tile, a wallpaper, a board's grain) — the saved picture draws it as the chip shows it */ pattern?: Pattern | null; image?: string | null }
export type MaisonBoard = { title: string; line?: string; pictures: MaisonBoardPicture[]; swatches: MaisonBoardSwatch[]; palette: string[]; note: string
  save?: { leadId: string; client: string; name: string } }
export type MaisonAnswer = { title: string; text?: string; rows?: MaisonRow[]; chips?: string[]; link?: { label: string; href: string }; plan?: MaisonPlan
  figures?: MaisonFigure[]; record?: MaisonRecord; chart?: MaisonChart; timeline?: MaisonTimelineItem[]; compare?: MaisonCompare; doors?: MaisonDoor[]
  /** (row 650) */ board?: MaisonBoard }

/** (the Dashboard redesigned 2026-10-26, P-10 · D §4.4) What a change Maison AI ran did — "Reminder opened in WhatsApp · Ryan D’Souza · VO-2" —
    with the house action's own Undo where it has one, and a door to the record. Client-made, from the run (components/shell/maison-plans.ts). */
export type MaisonReceipt = { text: string; meta?: string
  /** `run` resolves null once it landed, else the refusal's words; `done` is what the receipt then says */
  undo?: { label?: string; run: () => Promise<string | null>; done: string }; open?: { label: string; href: string } }

/**
 * (pending modules S10 — 1.0's mAIson wrote leads, tasks and payments the moment it was asked, with no confirm step; the cards' question "may the
 * assistant change records itself, or only propose a change the member confirms?" taken as recommended: only propose) A change the Ask box can
 * propose — serialisable, so the server builds it from the records and the sheet runs it through the house action that does it by hand (the
 * action's own rule and refusal apply). `lines` say what will happen; `confirm` is the one button.
 */
export type MaisonPlanDo =
  /** a task — for the asker (`memberIds`), or a lead's follow-up for its members (`followUp`) — on a lead or the studio's own */
  | { kind: 'task'; title: string; dueAt: string | null; leadId: string | null; memberIds: string[]; followUp: boolean }
  /** a WhatsApp message drafted from the record — it opens in WhatsApp on the press; the studio sends it */
  | { kind: 'whatsapp'; phone: string; text: string }
  /** one of the asker's open tasks, ticked done */
  | { kind: 'task_done'; taskId: string; title: string }
  /** a repeating expense stopped — nothing more is logged, what was logged stays */
  | { kind: 'stop_repeat'; expenseId: string; title: string }
  /** a Draft variation order started on a project (Money's New ▾ › Variation order — it opens in the quote editor) */
  | { kind: 'variation'; projectId: string }
  /** (the Dashboard redesigned 2026-10-26, lane D4 — "Remind Ryan about VO-2") the quote's own reminder, opened in WhatsApp with its link (the
      quote screen's Remind words, lib/quotes/next-step.ts `reminderMessage`), and kept on the client's Activity so the team sees who nudged them */
  | { kind: 'remind_quote'; quoteId: string; phone: string; number: string; client: string; first: string; studio: string; token: string; variation: boolean; validUntil: string | null }
export type MaisonPlan = { title: string; text: string; lines?: string[]; confirm: string; do: MaisonPlanDo }
export type MaisonProposal = { title: string; text: string; lines?: string[]; confirm: string
  /** Runs the action; resolves true once it landed (the page says what happened, with its Undo), false when it was refused. */
  run: () => Promise<boolean> }
export type MaisonAction = { label: string; run?: () => void; answer?: MaisonAnswer | (() => Promise<MaisonAnswer>)
  /** (pending modules S10) a press asks this question, as the Ask box would — a page's words that the Ask box answers from the records */
  ask?: string
  /** A proposal, or one read when pressed — which may come back as an answer instead (nothing to do, or the rule says no). */
  propose?: MaisonProposal | (() => Promise<MaisonProposal | MaisonAnswer>) }
export const isProposal = (x: MaisonProposal | MaisonAnswer): x is MaisonProposal => 'confirm' in x
export type MaisonSuggestion = string | MaisonAction
export const suggestionLabel = (s: MaisonSuggestion) => (typeof s === 'string' ? s : s.label)

export type MaisonAiContext = { suggestions: string[]; raised: boolean; resolve: (label: string) => MaisonSuggestion | undefined }

const EMPTY: MaisonAiContext = { suggestions: [], raised: false, resolve: () => undefined }

/** (pending modules S10) The live suggestions of a page that hosts its own sheet (the editors), resolved by their words — the shell's store does
    the same for the pages inside the shell. The list is kept in a ref for the press, so a press never runs on stale records. */
export function useMaisonList(suggestions: readonly MaisonSuggestion[]): { labels: string[]; resolve: (label: string) => MaisonSuggestion | undefined } {
  const key = JSON.stringify(suggestions.map(suggestionLabel))
  const latest = useRef<readonly MaisonSuggestion[]>(suggestions)
  useEffect(() => { latest.current = suggestions })
  const [labels, setLabels] = useState<string[]>(() => JSON.parse(key) as string[])
  const [seen, setSeen] = useState(key)
  if (seen !== key) { setSeen(key); setLabels(JSON.parse(key) as string[]) }
  const resolve = useCallback((label: string) => latest.current.find((s) => suggestionLabel(s) === label), [])
  return { labels, resolve }
}
let state: MaisonAiContext = EMPTY
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
const set = (next: MaisonAiContext) => { state = next; listeners.forEach((l) => l()) }

/** What the shell's FAB and sheet show right now. */
export function useMaisonAiState(): MaisonAiContext {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY)
}

/* ── (parity map 2026-10-10, SC-060 — 1.0's milestone drawer › Ask mAIson: "Help me with the {milestone} milestone…") A question asked from
   somewhere on the page: the sheet opens with it asked — the milestone panel's "Ask Maison AI about this" passes the milestone. The shell's sheet
   (components/shell/maison-ai.tsx) reads it; the answer comes from the records (lib/maison-ai/answer.ts). ── */
export type MaisonAsk = { text: string; milestoneId?: string | null; projectId?: string | null; n: number }
let asked: MaisonAsk | null = null
let askSeq = 0
const askListeners = new Set<() => void>()
const subscribeAsk = (cb: () => void) => { askListeners.add(cb); return () => { askListeners.delete(cb) } }
/** Opens Maison AI with this question asked — `milestoneId` when it is about one milestone (its panel's "Ask Maison AI about this"). */
export function askMaisonAi(q: { text: string; milestoneId?: string | null; projectId?: string | null }): void {
  asked = { text: q.text, milestoneId: q.milestoneId ?? null, projectId: q.projectId ?? null, n: ++askSeq }
  askListeners.forEach((l) => l())
}
/** The newest question asked from the page (the sheet answers each `n` once). */
export function useMaisonAsk(): MaisonAsk | null {
  return useSyncExternalStore(subscribeAsk, () => asked, () => null)
}

/** A page's scripted suggestions (and whether the FAB is raised) for as long as the page is mounted. */
export function useMaisonAi(suggestions: readonly MaisonSuggestion[], raised = false) {
  const key = JSON.stringify(suggestions.map(suggestionLabel))   // by value: the pages build the list in render
  const latest = useRef<readonly MaisonSuggestion[]>(suggestions)
  useEffect(() => { latest.current = suggestions })   // the live list, for the press — never read in render
  useEffect(() => {
    set({ suggestions: JSON.parse(key) as string[], raised, resolve: (label) => latest.current.find((s) => suggestionLabel(s) === label) })
    return () => set(EMPTY)
  }, [key, raised])
}

/* ── (the Dashboard redesigned 2026-10-26 — his marks P-01 · Q-02 · Q-09 · lane D4) **Maison AI, docked.** On the Dashboard the field docked at
   the page's foot IS Maison AI (components/maison-ai/dock/maison-dock.tsx): while it is mounted the shell's floating button and its sheet step
   aside, and a question asked from the page (`askMaisonAi`) is the dock's to answer. One flag, counted, so a page over a page never leaves it
   stuck. ── */
let docked = 0
const dockListeners = new Set<() => void>()
const subscribeDock = (cb: () => void) => { dockListeners.add(cb); return () => { dockListeners.delete(cb) } }
/** Whether Maison AI is docked on the page in front of you (the Dashboard's field). */
export function useMaisonDocked(): boolean {
  return useSyncExternalStore(subscribeDock, () => docked > 0, () => false)
}
/** The dock says it is there for as long as it is mounted. */
export function useDockPresence() {
  useEffect(() => {
    docked += 1; dockListeners.forEach((l) => l())
    return () => { docked = Math.max(0, docked - 1); dockListeners.forEach((l) => l()) }
  }, [])
}

/** (Q-09) The key that asks Maison AI — ⌘J / Ctrl J (lib/keys/registry.ts `maison`): the dock's field on the Dashboard, the sheet's Ask box on
    every other page. Its guard, as ⌘K's: a dialog that holds the keyboard keeps it, unless it is Maison AI's own sheet. */
export const isAskKey = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'j'
export const keyboardHeldElsewhere = (): boolean => !!Array.from(document.querySelectorAll('[aria-modal="true"]')).find((d) => !d.querySelector('[data-maison-ask-field], [data-testid="maison-ask"]'))

/* ── (Projects on the move 2026-11-02, P-01 — Urban Home's row 628: "the Maison Bot icon is not movable on mobile or iPad and blocks other
   buttons") **The button moves, and can be hidden for the session.** Under a finger (≤767, and a touch tablet ≤1024 — a phone held sideways is
   one) the member drags the button to either edge at the height they like; it is remembered per browser and per size class (`om.fab.place`).
   "Hide this button" in the sheet's foot hides it until the browser's session ends (`om.fab.hidden`, sessionStorage); while hidden Maison AI
   opens from the phone's More sheet and from search. The desk (≥1025, and a mouse at 768–1024) keeps the mock's corner — none of this reaches it.
   Every read and write is wrapped: a browser without storage renders the button where it always was. ── */

/** Where the button may be moved and hidden: the house touch rule's query (REG-307 — a phone at any pointer, a tablet under a finger). */
export const FAB_MOVES = '(max-width: 767px), (hover: none) and (max-width: 1024px)'
/** A size class keeps its own place — a phone's height is not a tablet's. */
export type FabClass = 'phone' | 'tablet'
/** `side` — the edge it rests at; `y` — how far above its resting floor (the dock, a bar, a sticky foot) it was dropped, in px (0 = the floor). */
export type FabPlace = { side: 'left' | 'right'; y: number }
type FabPlaces = Partial<Record<FabClass, FabPlace>>
const PLACE_KEY = 'om.fab.place'
const HIDDEN_KEY = 'om.fab.hidden'
const fabListeners = new Set<() => void>()
const subscribeFab = (cb: () => void) => { fabListeners.add(cb); return () => { fabListeners.delete(cb) } }
const fabChanged = () => fabListeners.forEach((l) => l())

const readPlaces = (): FabPlaces => {
  try {
    const raw = window.localStorage.getItem(PLACE_KEY)
    if (!raw) return {}
    const v = JSON.parse(raw) as Record<string, unknown>
    const out: FabPlaces = {}
    for (const k of ['phone', 'tablet'] as const) {
      const p = v?.[k] as { side?: unknown; y?: unknown } | undefined
      if (p && (p.side === 'left' || p.side === 'right')) out[k] = { side: p.side, y: typeof p.y === 'number' && Number.isFinite(p.y) && p.y > 0 ? Math.round(p.y) : 0 }
    }
    return out
  } catch { return {} }
}
let placesCache: { raw: string | null; places: FabPlaces } | null = null
/** The places as one stable object per stored value (useSyncExternalStore compares by identity). */
const placesNow = (): FabPlaces => {
  let raw: string | null = null
  try { raw = window.localStorage.getItem(PLACE_KEY) } catch { raw = null }
  if (placesCache && placesCache.raw === raw) return placesCache.places
  placesCache = { raw, places: readPlaces() }
  return placesCache.places
}
const NO_PLACES: FabPlaces = {}
/** The member's places for the button (empty on the server and without storage — the mock's corner). */
export function useFabPlaces(): FabPlaces {
  return useSyncExternalStore(subscribeFab, placesNow, () => NO_PLACES)
}
/** Remember where the member dropped the button for this size class. */
export function saveFabPlace(cls: FabClass, place: FabPlace): void {
  try { window.localStorage.setItem(PLACE_KEY, JSON.stringify({ ...readPlaces(), [cls]: { side: place.side, y: Math.max(0, Math.round(place.y)) } })) } catch { /* the place holds for this page only */ }
  placesCache = null
  fabChanged()
}

let hiddenMemo: boolean | null = null
const hiddenNow = (): boolean => {
  if (hiddenMemo !== null) return hiddenMemo
  try { hiddenMemo = window.sessionStorage.getItem(HIDDEN_KEY) === '1' } catch { hiddenMemo = false }
  return hiddenMemo
}
/** Whether the member hid the button for this session (always false on the server and at a desk's first paint). */
export function useFabHidden(): boolean {
  return useSyncExternalStore(subscribeFab, hiddenNow, () => false)
}
/** Hide the button for this session, or show it again. */
export function setFabHidden(hidden: boolean): void {
  try { if (hidden) window.sessionStorage.setItem(HIDDEN_KEY, '1'); else window.sessionStorage.removeItem(HIDDEN_KEY) } catch { /* this page only */ }
  hiddenMemo = hidden
  fabChanged()
}

/** How many Maison AI buttons are on the page (the shell's or an editor's — one at a time; the Dashboard docks it and the planner's narrow ⋮
    opens the sheet instead). The sheet offers "Hide this button" and More offers "Maison AI" only while there is a button to hide. */
let fabsMounted = 0
export function useFabPresence(): void {
  useEffect(() => {
    fabsMounted += 1; fabChanged()
    return () => { fabsMounted = Math.max(0, fabsMounted - 1); fabChanged() }
  }, [])
}
export function useFabMounted(): boolean {
  return useSyncExternalStore(subscribeFab, () => fabsMounted > 0, () => false)
}

/** Whether a Maison AI sheet is open (the sheet says so while it is) — an open request never toggles an open sheet shut. */
let sheetsOpen = 0
export function useSheetOpenMark(open: boolean): void {
  useEffect(() => {
    if (!open) return
    sheetsOpen += 1
    return () => { sheetsOpen = Math.max(0, sheetsOpen - 1) }
  }, [open])
}
export const maisonSheetOpen = (): boolean => sheetsOpen > 0

/** (P-01) Open Maison AI without its button — More › Maison AI and search's "Maison AI" row while the button is hidden. The page's button (the
    shell's or the editor's) answers it as its own press; with no button on the page (the Dashboard, where Maison AI is docked) the docked field
    takes the caret. */
let openSeq = 0
const openListeners = new Set<() => void>()
export function openMaisonAi(): void {
  if (openListeners.size === 0) {
    const field = document.querySelector<HTMLElement>('[data-maison-ask-field] input, [data-maison-ask-field] textarea')
    field?.focus()
    return
  }
  openSeq += 1
  openListeners.forEach((l) => l())
}
/** The button's side of `openMaisonAi`: `press` runs once per request. */
export function useOpenRequest(press: () => void): void {
  const run = useRef(press)
  useEffect(() => { run.current = press })
  useEffect(() => {
    let seen = openSeq
    const on = () => { if (openSeq === seen) return; seen = openSeq; if (!maisonSheetOpen()) run.current() }
    openListeners.add(on)
    return () => { openListeners.delete(on) }
  }, [])
}
