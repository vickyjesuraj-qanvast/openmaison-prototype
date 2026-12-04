import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads } from '@/lib/db/schema'
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) the bell says "On hold"
import { notify } from '@/lib/notifications/emit'
import { leadMemberIds, studioRunnerIds } from '@/lib/notifications/queries'
import { leadNameOf } from '@/lib/leads/lead-name'   // (round 19 · LD-23) a name typed by hand is kept as typed

/** (REG-608) The stage-changed event: "{lead}: {from} → {to}", the parking reason as the body — Owners, Admins and the lead's members hear it
    (never the actor). One writer for every move: the Move stage window, a quick move and (S44R — UAT row 358, call C7) a signed agreement's. */
/** The notice's second line for a parking move — "On hold · {reason}" · "Lost · {reason}"; null for any other stage. (UAT round 2026-11-02 — row
    458) shared with the bulk bar's moves (`parkLeads`), so a lead parked with others reads as one parked alone. */
export function stageChangeBody(to: string, payload: unknown): string | null {
  const p = (payload && typeof payload === 'object' ? payload : {}) as { reason?: string }
  return to === 'On Hold' || to === 'Lost' ? `${stageLabel(to)}${p.reason ? ` · ${p.reason}` : ''}` : null
}

export async function notifyStageChange(leadId: string, from: string, to: string, payload: unknown, o: { body?: string | null; actorId?: string | null } = {}): Promise<void> {
  const body = o.body !== undefined ? o.body : stageChangeBody(to, payload)
  const [l] = await db.select({ name: leads.name }).from(leads).where(eq(leads.id, leadId))
  const name = l ? leadNameOf(l.name) : 'A lead'
  await notify('stage_changed', [...(await studioRunnerIds()), ...(await leadMemberIds(leadId))], { title: `${name}: ${stageLabel(from)} → ${stageLabel(to)}`, body, href: `/leads/${leadId}`, leadId, ...(o.actorId !== undefined ? { actorId: o.actorId } : {}) })
}
