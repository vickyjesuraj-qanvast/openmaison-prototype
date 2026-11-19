import type { ReactNode } from 'react'
import { SnackbarProvider } from '@/components/om/snackbar'
import { GlobalSearch } from '@/components/shell/global-search'
import { NotificationsPanel } from '@/components/shell/notifications-panel'
import { ShortcutsLayer } from '@/components/shell/shortcuts/shortcuts-layer'
import { CreditsHost } from '@/components/credits/credits-host'
import { fetchCreditsChrome } from '@/lib/credits/chrome'
import { fetchSessionTeam } from '@/lib/db/session'
import { runsStudio } from '@/lib/leads/assign-policy'
import { AccessGuard } from '@/components/shell/access-gate'
import { isAccounting, isMarketing } from '@/lib/settings/roles'
import { GhostSeed } from '@/lib/ghost-shape'
import { creditsSeed } from '@/lib/credits/model'
import { requireStudioSignIn } from '@/lib/auth/session'
import styles from './layout.module.css'
import { fetchViewer } from '@/lib/leads/visibility'
import { fetchLeadStages, fetchPropertyTypes } from '@/lib/settings/queries'   // (UAT round 2026-11-02, row 655) the studio's property types — the quote's General info offers them
import { PropertyTypesProvider } from '@/components/leads/property-types-context'
import { JourneyProvider } from '@/components/leads/journey-context'   // (lead stages 2026-11-04)
import { seesCost } from '@/lib/settings/cost-visibility'   // (pending modules S41b-1) the editors' ghosts draw cost only for who sees it
import { RoleTableInstall } from '@/lib/settings/role-install'   // (the pending calls build 2026-11-03, card p1-b1)
import { loadRoleTable } from '@/lib/settings/role-table'
import { loadMenu } from '@/lib/menu/queries'   // (the menu, 2026-11-19 — REG-5460…)
import { MenuInstall } from '@/components/shell/menu-install'

/** The editor surface (`/quotes/[quoteId]`, route group `(editor)`): no rail, no page header — see layout.module.css.
 *  The studio-wide list at `/quotes` lives in the shell (app/quotes, REG-422).
 *  (REG-701) The credits' host rides here too: the AI Visualizer charges from inside this group, and its out-of-credits moments, the
 *  top-up and Plans open over the design without leaving it.
 *  (REG-714, Q-23) The editors get what every other page has: ⌘K's search, the bell (G then N) and the keyboard with its ? panel —
 *  ⌘S says the editor has saved. Nothing here draws until a key or a press opens it. */
export default async function EditorLayout({ children }: { children: ReactNode }) {
  await requireStudioSignIn()   // (pending modules S30) the editors are the studio's, as the shell's pages are
  const [credits, team, viewer, propertyTypes, roleTable, leadStages, menu] = await Promise.all([fetchCreditsChrome().catch(() => null), fetchSessionTeam().catch(() => []), fetchViewer().catch(() => null), fetchPropertyTypes().then((r) => r.types).catch(() => null), loadRoleTable().catch(() => null), fetchLeadStages().then((r) => r.custom).catch(() => null), loadMenu().catch(() => null)])   // (the menu, 2026-11-19) the studio's menu   // (lead stages 2026-11-04) the studio's journey   // (p1-b1) the studio's roles table
  return (
    <SnackbarProvider>
      <RoleTableInstall table={roleTable} />
      <MenuInstall menu={menu} />
      <PropertyTypesProvider types={propertyTypes ?? []}>
      <JourneyProvider custom={leadStages}>
      {/* (parity map, PR-022) Accounting opens a quote's Preview and the money papers here — every editor else is the house gate */}
      {/* (pending modules S19 — REG-708) the plan's locks, for the editors' loaders: the template editor's ghost on Free is its lock */}
      <div className={styles.surface}><GhostSeed shapes={{ ...creditsSeed(credits?.summary), 'role.costs': viewer ? seesCost(viewer) : true }}><AccessGuard role={team.find((m) => m.isYou)?.role ?? null}>{children}</AccessGuard></GhostSeed></div>
      <CreditsHost chrome={credits} />
      <NotificationsPanel />
      <GlobalSearch role={team.find((m) => m.isYou)?.role ?? null} member={!runsStudio(team.find((m) => m.isYou)?.role ?? '')} accounting={isAccounting(team.find((m) => m.isYou)?.role)} marketing={isMarketing(team.find((m) => m.isYou)?.role)} owner={team.find((m) => m.isYou)?.role === 'Owner'} />
      <ShortcutsLayer editor />
      </JourneyProvider>
      </PropertyTypesProvider>
    </SnackbarProvider>
  )
}
