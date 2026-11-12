import 'server-only'   // libSQL never reaches the browser
import { and, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projects } from '@/lib/db/schema'

/*
 * (REG-5442…5448, 2026-11-12 — Yash's rule, Vicky's go) Which of a client's homes are closed: a home whose project the studio deleted (Deleted
 * Projects — `projects.deleted_at`; Restore clears it). A lead has one project at most (`projects.lead_id` is unique), so a home is closed exactly
 * while its one project is in the trash. What a closed home keeps on the portal is the pure rule in lib/portal/sections.ts (`CLOSED_KEEPS`).
 */

/** The leads (of these) whose project is deleted. */
export async function closedLeadIds(leadIds: readonly string[]): Promise<Set<string>> {
  if (!leadIds.length) return new Set()
  const rows = await db.select({ leadId: projects.leadId }).from(projects).where(and(inArray(projects.leadId, [...leadIds]), isNotNull(projects.deletedAt)))
  return new Set(rows.map((r) => r.leadId))
}

/** A home that still opens on the portal: its lead is live — or it is a direct project's own client record (`leads.direct`, a project made
    with no lead), which goes into the trash with its project (`deleteProject`) and comes back with its Restore. A Won lead someone deleted on
    its own is gone from the portal, as before. */
export const leadOpensPortal = (l: { deletedAt: Date | null; direct: boolean }, projectDeleted: boolean) => !l.deletedAt || (l.direct && projectDeleted)

/** (REG-5449 · REG-5450) What a client link (a signing or confirmation link, a design link) reads of its lead: deleted, a direct project's own
    record, its project in the trash — the facts `signingLeadGone` (lib/contracts/policy.ts) and the confirmation page decide on. */
export type LeadTrash = { leadDeleted: boolean; direct: boolean; projectClosed: boolean }
export async function leadTrashOf(leadId: string): Promise<LeadTrash> {
  const [[l], closed] = await Promise.all([db.select({ deletedAt: leads.deletedAt, direct: leads.direct }).from(leads).where(eq(leads.id, leadId)).limit(1), closedLeadIds([leadId])])
  return { leadDeleted: !l || !!l.deletedAt, direct: !!l?.direct, projectClosed: closed.has(leadId) }
}
