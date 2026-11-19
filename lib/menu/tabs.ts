import { DETAIL_TABS } from '@/lib/leads/stage-policy'
import { PROJECT_TAB_GROUPS, carriesLeadTab } from '@/lib/projects/tabs'
import { opensProjectView } from '@/lib/settings/roles'
import { PROJECT_VIEW_TAB, currentMenu, opensOnFor, tabShows, type LeadTabKey, type MenuState, type ProjectTabKey } from '@/lib/menu/model'

/**
 * (the menu's tabs, REG-5470 — Vicky 19 Nov: Settings › Menu holds which tabs each role sees; a project opens on the role's tab; a closed tab's
 * address never ends in a refusal) The tab lists as Settings › Menu draws them, and where a record opens for a role. Client-safe.
 */

/* the menu's map of a project's views must be the strip's own — a view added to PROJECT_TAB_GROUPS without a line in PROJECT_VIEW_TAB would
   never close (the probe asserts it too) */
for (const g of PROJECT_TAB_GROUPS) for (const v of g.views) if (v.slug && PROJECT_VIEW_TAB[v.slug] !== g.key && process.env.NODE_ENV !== 'production') console.error(`lib/menu/model.ts PROJECT_VIEW_TAB lacks the view ${v.slug} (tab ${g.key})`)

/** A lead's tabs after its Overview, as its strip names them (the studio's words). */
export const leadTabRows = (): { key: LeadTabKey; label: string; help?: string }[] =>
  DETAIL_TABS.filter((t) => t.slug).map((t) => ({ key: t.slug as LeadTabKey, label: t.label, help: carriesLeadTab(t.slug) ? 'Moves to the project once the lead is Won' : undefined }))
/** A project's tabs after its Overview, each with the views inside it. */
export const projectTabRows = (): { key: ProjectTabKey; label: string; help?: string }[] =>
  PROJECT_TAB_GROUPS.filter((g) => g.key !== 'overview').map((g) => ({ key: g.key as ProjectTabKey, label: g.label, help: g.views.length > 1 ? g.views.map((v) => v.label).join(' · ') : undefined }))

/** The tab a lead opens on for a role ('' = its Overview) — a lead whose project carries that tab on opens on its Overview. */
export function leadOpenSlug(role: string | null | undefined, onProject = false, s: MenuState = currentMenu()): string {
  const k = opensOnFor(s, 'lead', role)
  return k && !(onProject && carriesLeadTab(k)) ? k : ''
}
/** The view a project opens on for a role ('' = its Overview): the first view of the role's tab it may open. */
export function projectOpenSlug(role: string | null | undefined, s: MenuState = currentMenu()): string {
  const k = opensOnFor(s, 'project', role)
  if (!k) return ''
  return PROJECT_TAB_GROUPS.find((g) => g.key === k)?.views.find((v) => v.slug && opensProjectView(role, v.slug) && tabShows(s, 'project', k, role))?.slug ?? ''
}

/** An Overview address opens on the role's tab only when nothing else is asked of the page (`?from=` alone) — a `?move=`, `?edit=1` or
    `?created=1` stays on the Overview, which answers it. */
export const opensPlainly = (sp: Record<string, string | string[] | undefined>): boolean => Object.keys(sp).every((k) => k === 'from')
