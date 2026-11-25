'use client'

import { useSearchParams } from 'next/navigation'
import { LeadsSkeleton } from '@/components/shell/skeleton'
import { KanbanSkeleton } from '@/components/leads/kanban/skeleton'
import { parseView } from '@/lib/leads/view'
import { useStoredView } from '@/lib/leads/view-pref'
import styles from './listing-ghost.module.css'
import { useFirstRunShape, useSeedCount } from '@/lib/ghost-shape'
import { CLOSED_LEADS_WORDS } from '@/lib/leads/filters'
import { LISTING_SEED, dividerAt, type ListDivider } from '@/lib/listing-divider'
import { LISTING_KEYS } from '@/lib/leads/listing-url'
import { listsOpenOnOf } from '@/lib/menu/model'   // (the standard page 2026-11-25)

/**
 * (REG-708) The listing's ghost, as the workspace picks its view: `?view=` in the address, else the remembered view, else the table — and
 * ≤767 the cards whatever the view (REG-299) — picked by CSS, not a width read in script: the streamed ghost has no script to read it with,
 * and a phone that streamed the board would change ghost on hydration. The route's `loading.tsx` draws it and the workspace hands the same
 * one to its PageReveal, so a kanban load no longer streams the table's ghost first (REG-197's gap) and the two never disagree.
 * (round 9 2026-11-24 — lane PL, P17) All leads' quiet divider: the page hands where it falls (`divider`); the loader reads the listing layout's
 * seed — how many leads are open and closed for this member — on an address that holds the default list (no scope but All, no search, no
 * filter, no head sort), and draws none otherwise.
 */
export function ListingGhost({ divider }: { divider?: ListDivider | null } = {}) {
  const params = useSearchParams()
  const url = parseView(params.get('view') ?? undefined)
  const stored = useStoredView()
  const view = url ?? stored ?? 'table'
  const open = useSeedCount(LISTING_SEED.leadsOpen, -1), closed = useSeedCount(LISTING_SEED.leadsClosed, -1)
  /* (the standard page 2026-11-25) the address holds All leads with no scope only where All is the default — the Kanban's, or a studio whose listings
     open on all of them (Settings › Menu); OpenMaison's standard opens the list on Open leads, with no divider */
  const fallback = listsOpenOnOf() === 'all' || view === 'kanban' ? 'all' : 'open'
  const plain = LISTING_KEYS.every((k) => k === 'scope' ? (params.get(k) ?? fallback) === 'all' : !params.get(k))
  const seeded = plain && open >= 0 && closed >= 0 ? dividerAt(open, closed, CLOSED_LEADS_WORDS) : null
  const line = divider === undefined ? seeded : divider
  /* (UX audit build) a studio with no lead opens on the empty card, whatever the view (REG-737) — the shape the listing showed last */
  const first = useFirstRunShape('leads')
  if (first) return <LeadsSkeleton first />
  if (view !== 'kanban') return <LeadsSkeleton divider={line} />   /* the table and the cards ship together already (REG-309) */
  return (
    <div className={styles.byWidth}>
      <div className={styles.desk}><KanbanSkeleton /></div>
      <div className={styles.phone}><LeadsSkeleton divider={line} /></div>
    </div>
  )
}
