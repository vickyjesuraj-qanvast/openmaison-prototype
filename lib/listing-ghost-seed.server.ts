import 'server-only'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projects } from '@/lib/db/schema'
import { fetchViewer, refusesPath, visibleLeadIds } from '@/lib/leads/visibility'
import { LISTING_SEED } from '@/lib/listing-divider'

/** The stages past the journey or parked — a lead before the divider is any other (`isOpenLead`: studio stages sit before Won). */
const CLOSED_STAGES = new Set(['Won', 'On Hold', 'Lost'])

/**
 * (round 9 2026-11-24 — lane PL, P16 · P17) What the server knows now for a listing's loader: how many of the records this member sees are open
 * and how many closed — so the ghost of All projects / All leads draws the quiet divider row where the page will (REG-817's "what the server knows
 * now"; the lead's own layout seeds its tabs the same way, `fetchLeadGhostSeed`). Read by the listing's own route-group layout, for its loader
 * only; a member the page refuses gets nothing. Counts only — never a record.
 */
export async function fetchListingGhostSeed(kind: 'projects' | 'leads'): Promise<Record<string, number>> {
  const viewer = await fetchViewer()
  if (await refusesPath(kind === 'projects' ? '/projects' : '/leads', viewer)) return {}
  const seen = await visibleLeadIds(viewer)
  if (kind === 'projects') {
    const rows = (await db.select({ leadId: projects.leadId, stage: projects.stage }).from(projects).where(isNull(projects.deletedAt))).filter((p) => !seen || seen.has(p.leadId))
    const closed = rows.filter((p) => p.stage === 'completed').length
    return { [LISTING_SEED.projectsOpen]: rows.length - closed, [LISTING_SEED.projectsClosed]: closed }
  }
  const rows = (await db.select({ id: leads.id, stage: leads.stage }).from(leads).where(and(isNull(leads.deletedAt), eq(leads.direct, false)))).filter((l) => !seen || seen.has(l.id))
  const closed = rows.filter((l) => CLOSED_STAGES.has(l.stage)).length
  return { [LISTING_SEED.leadsOpen]: rows.length - closed, [LISTING_SEED.leadsClosed]: closed }
}
