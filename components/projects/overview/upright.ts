import type { ProjectDetail } from '@/lib/projects/queries'

/**
 * (Projects on the move 2026-11-02, P-08 · P-10 — Urban Home's rows 604 · 627, his "build the recommendations") The two shapes a project's page
 * reads like the phone at, though wider than one: a tablet held upright (`TABLET_PORTRAIT`, Contracts' and Leads' Q-01) and a phone held
 * sideways at 768 and up (`PHONE_SIDEWAYS` from 768 — below it the phone's own rules already hold). The Overview drops the 300 info column for
 * the phone's form of it there and its Needs rows fold like the phone's. The same words as the stylesheets' media queries
 * (project-frame.module.css · project-overview.module.css · components/leads/detail/info-column.tsx's `compactAt`, which carries its own copy).
 */
export const UPRIGHT = '(min-width: 768px) and (max-width: 1024px) and (orientation: portrait), (min-width: 768px) and (max-width: 1024px) and (orientation: landscape) and (max-height: 500px)'

/**
 * (P-05) The view where the header's one filled action does its work — its Needs you row's `tab` (`primaryOf` takes the top row); the stage's
 * registry fallback (lib/projects/next-step.ts) by what it runs or where it opens; a step with no view of its own is the Overview's ('').
 */
export function primaryTabOf(d: Pick<ProjectDetail, 'primary' | 'needs'>): string {
  const a = d.primary
  if (!a) return ''
  const row = d.needs.find((r) => r.key === a.key)
  if (row) return row.tab
  if (a.run === 'schedule' || a.run === 'share') return 'schedule'
  if (a.run === 'update') return 'updates'
  if (a.run === 'invoice') return 'money'
  const m = a.href ? /^\/projects\/[^/?#]+\/([^/?#]+)/.exec(a.href) : null
  return m?.[1] ?? ''
}
