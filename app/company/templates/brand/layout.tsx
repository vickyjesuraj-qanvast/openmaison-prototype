import type { ReactNode } from 'react'
import { fetchTemplates } from '@/lib/templates/queries'
import { ownBrandNote } from '@/lib/templates/own-brand-note'
import { refusesPath } from '@/lib/leads/visibility'
import { GhostSeedMore } from '@/lib/ghost-shape'

/** (the sales demo 2026-12-02 — pm2-s17) The Brand kit's layout: read here, above its loader, the studio's default template — its name and what it keeps of
    its own — tells the ghost the page's own two sentences (`useSeedWords`), so the loader never prints a studio's name it does not have (the ghost
    hard-coded "Default Quote PDF"). The same records the page reads, in the same order (app/company/templates/brand/page.tsx). Nothing is drawn here. */
export default async function BrandKitLayout({ children }: { children: ReactNode }) {
  if (await refusesPath('/company/templates/brand')) return <>{children}</>
  const data = await fetchTemplates().catch(() => null)
  const preview = data ? (data.templates.find((t) => t.isDefault) ?? data.templates.find((t) => t.status === 'published') ?? null) : null
  if (!preview) return <>{children}</>
  const note = ownBrandNote(preview.name, preview.design?.brand)
  return <GhostSeedMore shapes={{}} words={{ 'brand.preview.name': preview.name, 'brand.preview.note': note ?? '' }}>{children}</GhostSeedMore>
}
