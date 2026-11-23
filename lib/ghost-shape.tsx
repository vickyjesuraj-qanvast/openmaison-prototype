'use client'

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { setFlagPref, useFlagPref } from '@/lib/prefs'

/**
 * (UX audit build, 2026-09-30 — the owner: "make sure all the alerts and ghost loaders are intact to its contextual things") A page that opens
 * in two shapes — its full list, or its FIRST RUN (REG-735…737: an empty list's bare toolbar and start card, the AI Visualizer's welcome) —
 * draws the matching ghost in both places a ghost shows:
 * - the page's own reveal (PageReveal's skeleton) knows the data, so it wraps its ghost in `<GhostShape first={…}>`;
 * - the route's `loading.tsx` streams before the page's data, so it asks what this browser saw last (`useRememberShape` writes it) and, for
 *   a page this browser hasn't seen, what the server knows now — the app shell's seed (`GhostSeed`, `lib/ghost-shapes.server.ts`).
 * Ghosts read the shape with `useFirstRunShape(page)`. Keys: `om.shape.<page>.first`.
 */
export const shapeKey = (page: string) => `om.shape.${page}.first`

const Shape = createContext<boolean | null>(null)
/** (REG-817) What the server knows now, for every first-run page (the app shell's `fetchFirstRunShapes`) — the ghost's answer where this
    browser has no memory of the page yet, so even a first visit's loader lands in the right shape. */
const Seed = createContext<Record<string, boolean>>({})

/** (pending modules S31) The open studio's name as a sentence says it — ghosts that draw it ("Roles & access at Demo Studio") draw the studio's. */
const StudioName = createContext<string | null>(null)
/** (the calm lists 2026-11-21) What the server knows now as COUNTS — a ghost that draws as many rows as its page will (a lead's open to-dos by
    their due group, `lead.<id>.todo-<group>`, lib/ghost-shapes.server.ts `fetchLeadGhostSeed` — the lead's own layout's, the bug-hunt
    2026-11-21, R2-1) for a browser that never saw the page. */
const SeedCounts = createContext<Record<string, number>>({})
/** (round 6 2026-11-22 — pm2-s27's ghosts) What the server knows now as WORDS — a ghost that sets a record's own sentence in the page's class (`Words`)
    so it wraps as the page's does at every width: a homeowner's own Hangout page's chat, its status and the designer's lines
    (app/hangout/[token]/[reg]/layout.tsx). Only a record's own layout seeds them, for its own page. */
const SeedWords = createContext<Record<string, string>>({})

/** The app shell's seed of the studio's first-run pages (and, S31, the open studio's name; the calm lists, its counts). */
export function GhostSeed({ shapes, studio, counts, children }: { shapes: Record<string, boolean>; studio?: string; counts?: Record<string, number>; children: ReactNode }) {
  const seeded = <Seed.Provider value={shapes}><StudioName.Provider value={studio ?? null}>{children}</StudioName.Provider></Seed.Provider>
  return counts ? <SeedCounts.Provider value={counts}>{seeded}</SeedCounts.Provider> : seeded
}

/** (the bug-hunt 2026-11-21, R2-1) A record's own seed, over the shell's: a record's layout that knows the address's id (a lead's,
    app/leads/[id]/layout.tsx) adds that one record's keys — so the shell never carries every record's. */
export function GhostSeedMore({ shapes, counts, words, children }: { shapes: Record<string, boolean>; counts?: Record<string, number>; /** (round 6) a record's own sentences */ words?: Record<string, string>; children: ReactNode }) {
  const outer = useContext(Seed), outerCounts = useContext(SeedCounts), outerWords = useContext(SeedWords)
  const merged = useMemo(() => ({ ...outer, ...shapes }), [outer, shapes])
  const mergedCounts = useMemo(() => (counts ? { ...outerCounts, ...counts } : outerCounts), [outerCounts, counts])
  const mergedWords = useMemo(() => (words ? { ...outerWords, ...words } : outerWords), [outerWords, words])
  return <Seed.Provider value={merged}><SeedCounts.Provider value={mergedCounts}><SeedWords.Provider value={mergedWords}>{children}</SeedWords.Provider></SeedCounts.Provider></Seed.Provider>
}

/** (round 6 2026-11-22) A record's own sentence the server knows now (its layout's seed), or null — the ghost then draws bars, as before. */
export function useSeedWords(key: string): string | null {
  return useContext(SeedWords)[key] ?? null
}

/** (the calm lists 2026-11-21) A count the server knows now (the app shell's seed), `fallback` outside the shell or when the server gave none. */
export function useSeedCount(key: string, fallback: number): number {
  const v = useContext(SeedCounts)[key]
  return v === undefined ? fallback : v
}

/** (pending modules S31) The open studio's name for a ghost's words — the demo's outside the shell or before it is known. */
export function useSeedStudio(fallback = 'Demo Studio'): string {
  return useContext(StudioName) ?? fallback
}

/** The reveal's ghost, told the shape the page is about to show. */
export function GhostShape({ first, children }: { first: boolean; children: ReactNode }) {
  return <Shape.Provider value={first}>{children}</Shape.Provider>
}

/** The page, once it has shown a shape: remembered for its loader's next time (per browser). */
export function useRememberShape(page: string | null, first: boolean) {
  useEffect(() => { if (page) setFlagPref(shapeKey(page), first) }, [page, first])
}

/** (parity map, PR-022) A ghost drawn for who is signed in — the app shell's seed of the viewer (`role.accounting`, lib/ghost-shapes.server.ts).
    Read as the server knows it now, never remembered per browser: Demo Studio › View as changes it. False outside the shell. */
export function useViewerShape(key: `role.${string}`): boolean {
  return useContext(Seed)[key] === true
}

/** (pending modules S17) A flag the server knows now (the app shell's seed), `fallback` outside the shell or before it is known — a gallery's
    Folders row (`lib.<tableKey>.folders`). */
export function useSeedFlag(key: string, fallback: boolean): boolean {
  const v = useContext(Seed)[key]
  return v === undefined ? fallback : v
}
/** (the calm Dashboard 2026-11-21) The whole seed, for a ghost that reads a family of flags at once (the Dashboard's card order,
    lib/dashboard/arrange.ts `arrangeFromSeed`). Empty outside the shell. */
export function useSeedFlags(): Record<string, boolean> {
  return useContext(Seed)
}

/** A ghost's question: does this page open on its first run? The reveal's knowledge, else what this browser saw last, else what the server
    knows now (the seed is the stored flag's fallback, so a cold load's server frame and the browser agree). */
export function useFirstRunShape(page: string | null): boolean {
  const told = useContext(Shape)
  const seed = useContext(Seed)
  const [remembered] = useFlagPref(page ? shapeKey(page) : 'om.shape._none.first', page ? seed[page] ?? false : false)
  return told ?? (page ? remembered : false)
}
