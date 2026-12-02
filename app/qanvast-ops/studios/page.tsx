import type { Metadata } from 'next'
import { fetchPlatformStudios } from '@/lib/platform-studios'
import { QanvastStudios } from '@/components/qanvast/qanvast-studios'
import { AccessGate } from '@/components/shell/access-gate'
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'
import { QANVAST_OPERATOR } from '@/components/qanvast/qanvast-tabs'

/** (parity map, CP-148 · CP-149 · UC-082's operator pause) Qanvast Ops › Studios — OpenMaison's switches for each studio and its portal's usage. */
export const metadata: Metadata = { title: 'Studios · Qanvast Ops' }
export const dynamic = 'force-dynamic'

export default async function QanvastStudiosPage() {
  const viewer = await fetchViewer()
  if (!QANVAST_OPERATOR) return <AccessGate section="Qanvast Ops" role={viewer.role} />   // (the sales demo 2026-12-01, A1-12) the Studios console is the operator's: a studio shown the product meets the house gate
  if (await refusesPath('/qanvast-ops/studios', viewer)) return <AccessGate section="Qanvast Ops" />   // (S44Z — S44O's note) the role's own list, before a record is read: Marketing's leads, Accounting's books
  /* (the studio knobs 2026-11-27 — REG-7002) an Owner sets a studio's knobs; everyone else the page lets in reads them */
  return <QanvastStudios studios={await fetchPlatformStudios()} setsKnobs={viewer.role === 'Owner'} />
}
