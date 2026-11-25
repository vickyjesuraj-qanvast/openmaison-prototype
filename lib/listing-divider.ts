/**
 * (round 9 2026-11-24 — lane PL, P16 · P17; Vicky: "go with your recommendations and build it") Leads and Projects open on All, for every studio:
 * in the list's own order the OPEN ones come first, then one quiet divider row — "Completed · 3" (projects) / "Won, on hold and lost · 31" (leads)
 * — then the closed ones. A head's sort (a column pressed) sorts everything together and the divider goes; so does a list that holds only one kind
 * (a stage, Open, a search that finds only closed ones). Pure and client-safe: the two workspaces order with it, the tables and the phone cards
 * draw the row it names, the ghosts read where it falls.
 */
export type ListDivider = { /** the index of the first closed row — the divider stands before it */ at: number; /** "Completed · 3" */ label: string }

/** The rows with the open ones first — each part keeps the order it came in (a stable split) — and the divider between, when both parts hold rows. */
export function openFirst<T>(rows: readonly T[], isOpen: (r: T) => boolean, words: string): { rows: T[]; divider: ListDivider | null } {
  const open: T[] = [], closed: T[] = []
  for (const r of rows) (isOpen(r) ? open : closed).push(r)
  return { rows: [...open, ...closed], divider: dividerAt(open.length, closed.length, words) }
}

/** Where the divider stands for `open` open rows and `closed` closed ones — none unless both are there. */
export const dividerAt = (open: number, closed: number, words: string): ListDivider | null =>
  open > 0 && closed > 0 ? { at: open, label: `${words} · ${closed}` } : null

/** The ghosts' seed keys (the listings' own layouts, lib/listing-ghost-seed.server.ts): how many rows are open and closed in the default list. */
export const LISTING_SEED = {
  projectsOpen: 'listing.projects.open', projectsClosed: 'listing.projects.closed',
  leadsOpen: 'listing.leads.open', leadsClosed: 'listing.leads.closed',
} as const
