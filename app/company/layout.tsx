import type { ReactNode } from 'react'
import { AppShell } from '@/components/shell/app-shell'
import { railBadges } from '@/lib/leads/tasks'
import { SettingsCounts } from '@/components/company/settings-list'   // (One Settings 2026-11-27) what waits in a row of Settings' list

/** `/company/*` — the Company sections (REG-484) inside the shell; the rail's Company item opens the panel that leads here. */
export default async function CompanyLayout({ children }: { children: ReactNode }) {
  const badges = await railBadges()   // one read per request (cached): the rail's counts, and the same ones on Settings' rows
  return <AppShell railBadges={badges}><SettingsCounts counts={badges}>{children}</SettingsCounts></AppShell>
}
