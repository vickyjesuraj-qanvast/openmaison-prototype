import type { ReactNode } from 'react'
import { AppShell } from '@/components/shell/app-shell'
import { railBadges } from '@/lib/leads/tasks'
import { SettingsCounts } from '@/components/company/settings-list'   // (One Settings 2026-11-27) what waits in a row of Settings' list

export default async function SettingsLayout({ children }: { children: ReactNode }) {
  const badges = await railBadges()   // one read per request (cached): the rail's counts, and the same ones on Settings' rows
  return <AppShell railBadges={badges}><SettingsCounts counts={badges}>{children}</SettingsCounts></AppShell>   /* (REG-466) the Tasks item's overdue count · (One Settings 2026-11-27) */
}
