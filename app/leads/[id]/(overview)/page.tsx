import type { Metadata } from 'next'
import { readFrom, withQuery } from '@/lib/nav'
import { notFound, redirect } from 'next/navigation'
import { leadOpenSlug, opensPlainly } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import { arrivesFromOutside } from '@/lib/menu/tabs-server'
import { fetchViewer } from '@/lib/leads/visibility'
import { liveProjectOf } from '@/lib/leads/detail'
import { directProjectOf } from '@/lib/projects/queries'
import { fetchLeadDetail } from '@/lib/leads/detail'
import { fetchLeadTasks } from '@/lib/leads/tasks'
import { LeadOverview } from '../overview'
import { refusesPath } from '@/lib/leads/visibility'   // (parity map, PR-022) the Leads pipeline is never Accounting's
import { AccessGate } from '@/components/shell/access-gate'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  if (await refusesPath(`/leads/${id}`)) return { title: 'Leads' }   // (parity map, PR-022) no lead's name in the tab of a page that is not theirs
  const detail = await fetchLeadDetail(id)
  return { title: detail ? `${detail.lead.name} · Leads` : 'Lead' }
}

/**
 * Lead Details › Overview (858-24770). `now` and every derived figure come from the loader — the client never reads the clock.
 * `?from=…` (931:49680's `?from=qanvast`, generalised by REG-465 to any in-app path) names where the lead was opened from: the
 * L2 crumb reads "{section} / Leads" and Back returns there.
 */
export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  /* (REG-911, Projects Q-04) A direct project's client is no lead: its record is the project. */
  const direct = await directProjectOf(id)
  if (direct) redirect(withQuery(`/projects/${direct}`, sp))   // (fix-A, A-08) with its query
  if (await refusesPath(`/leads/${id}`)) return <AccessGate section="Leads" />   // (parity map, PR-022) a lead is never Accounting's; a direct client's project (above) lands on its Money
  /* (the menu's tabs, REG-5470) a lead opens on the tab the studio chose for the role (Settings › Menu) — only when nothing else is asked of the
     Overview (`?move=`, `?edit=1` stay here); a Won lead whose project carries that tab on stays on its Overview */
  if (opensPlainly(sp) && await arrivesFromOutside(`/leads/${id}`)) {
    const [viewer, live] = await Promise.all([fetchViewer(), liveProjectOf(id)])
    const slug = leadOpenSlug(viewer.role, !!live)
    if (slug) redirect(withQuery(`/leads/${id}/${slug}`, sp))
  }
  /* (Dane's UAT 5.05) The tasks as the Tasks tab loads them, read beside the frame: a task pressed here opens in that tab's panel over the
     Overview. Both loaders run together (REG-286's rule); the tasks loader answers an empty set for an id that is not a lead. */
  const [detail, tasks] = await Promise.all([fetchLeadDetail(id), fetchLeadTasks(id)])
  if (!detail) notFound()
  return <LeadOverview detail={detail} tab="" origin={readFrom(sp.from)} taskData={tasks} />
}
