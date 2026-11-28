'use client'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word

import { createContext, useCallback, useContext, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { EmptyState } from '@/components/om/empty-state'
import { PageHeader } from '@/components/shell/page-header'
import { companySectionOf } from '@/lib/company/sections'
import { homeName, homeOfRole, opensPath, projectsHome, roleGate } from '@/lib/settings/roles'
import { useSeedStudio } from '@/lib/ghost-shape'   // (the consistency round 2026-11-25) the open studio's name, for the menu gate's words
import { menuOpens, tabOfPath } from '@/lib/menu/model'   // (the menu's tabs, REG-5470)
import styles from './record-not-found.module.css'   // the record notice's own frame: the header, then the notice under it

/**
 * (parity map, PR-022 · FR-040) The house gate — an address the signed-in member's role does not open lands here, never a crash and never
 * Next's bare 404: the shell stays (the rail, the header), one plain sentence says so and the way to their own work is one press. Accounting
 * opens the books only (lib/settings/roles.ts `opensPath`); every other role opens everything the shell offers, so this draws for them only.
 * The pages that read records render it from the server before any record is read (`refusesWorkspace`); `AccessGuard` draws it for every
 * other address of the shell, so the rule holds wherever a link, a key or a typed address leads. *(invented copy: the notice's words)*
 */
export function AccessGate({ section, role }: { section: string
  /** (S44O — call C6) the role refused — the server's pages pass it; the shell's net reads it from the signed-in role */ role?: string | null }) {
  const router = useRouter()
  /* (S44O — call C6) the sentence and the one press are the role's own: Accounting's books, Marketing's leads (lib/settings/roles.ts `roleGate`)
     (the consistency round 2026-11-25 — REG-6380, A2-01 · A4-02) …and a place the studio's menu closes says so in the menu's words, its press the
     role's home; one gate look everywhere — the house empty state, one outlined press (a gate is no page's main action) */
  const signedIn = useContext(SignedInRole) ?? null
  const studio = useSeedStudio('') || undefined   // the editors' frame names no studio: "The studio keeps …"
  const path = usePathname()
  const gate = roleGate(role ?? signedIn, { path, place: section === UNNAMED ? 'this page' : section, studio })
  return (
    <div className={styles.page} data-testid="access-gate" data-gate={gate.kind}>
      <PageHeader title={section} />
      <div className={styles.body}>
        {/* (S42E, E-09) an address no section names reads "this page" in the sentence, never "This page" */}
        <EmptyState icon="lock" tone="plain" testId="access-gate-notice" title={`You don’t have access to ${section === UNNAMED ? 'this page' : section}`}
                    help={gate.help} primaryLook="outlined"
                    primary={{ label: gate.label, onPress: () => router.push(gate.href), testId: 'access-gate-home' }} />
      </div>
    </div>
  )
}

/** (the consistency round 2026-11-25 — REG-6381, A4-02) A gate INSIDE a page that stays — a report tab a role doesn't read (Reports › Leads,
    Projects, Meetings, Finance, Studio health): the house gate's look — the empty state on the page, one outlined press to the member's home —
    with the tab's own title and line. Every testId and word of the old lock line is kept. */
export function GateNotice({ title, help, testId }: { title: string; help: string; testId: string }) {
  const router = useRouter()
  const home = homeOfRole(useContext(SignedInRole) ?? null)
  return (
    <EmptyState icon="lock" tone="plain" testId={testId} title={title} help={help} primaryLook="outlined"
                primary={{ label: `Go to ${homeName(home)}`, onPress: () => router.push(home), testId: `${testId}-home` }} />
  )
}

/** What a gated address is called in the gate's header — its section's own name (each page's own header word). (S42E, E-09) The pending
    modules' sections joined: the Marketplace, Market Insights, Meetings and the Dashboard (and Tools' own pages) — their pages' own gate was
    never reached, as this net answers first. */
const SECTIONS: Record<string, string> = {
  leads: 'Leads', projects: 'Projects', chat: 'Chat', get tasks() { return wordsFor('todo').place }, get quotes() { return wordsFor('quotes').place }, get tickets() { return wordsFor('issues').place }, contracts: 'Contracts',   // (Call it…, REG-5469) 'quote-x-ray': 'Quote X-Ray',
  visualizer: 'AI Visualizer', planner: '3D Space Planner', compliance: 'Compliance', 'qanvast-ops': 'Qanvast Ops', templates: 'Templates', settings: 'Settings',
  marketplace: 'Marketplace', 'market-insights': 'Market Insights', meetings: 'Meetings', dashboard: 'Dashboard', tools: 'Apps',   // (S42 audit C-07 · E-09) Tools › Meeting Copilot, a meeting's page, the Marketplace, Market Insights — the gate names the section, never "This page"
}
const UNNAMED = 'This page'
export function sectionOfPath(pathname: string): string {
  const seg = pathname.split('?')[0]!.split('/')[1] ?? ''
  if (seg === 'company') return companySectionOf(pathname) ?? 'Company'
  return SECTIONS[seg] ?? UNNAMED
}

/** (pending modules S07) The signed-in member's role, for the pages under the guard that word a way somewhere by it. `undefined` outside the
    guard (a client's page, the bell's panel beside the page) — nothing is narrowed there. */
const SignedInRole = createContext<string | null | undefined>(undefined)
/** (pending modules S07 — the steps' note after S06) A project's pages start their crumb at Projects — Finance for Accounting (`projectsHome`). */
export const useProjectsCrumb = () => projectsHome(useContext(SignedInRole) ?? null)
/** (S44O — call C6) The signed-in member's role, for a page under the guard that lists only the doors it opens (Reports' tabs for Marketing). */
export const useSignedInRole = () => useContext(SignedInRole) ?? null
/**
 * (the consistency round 2026-11-25 — REG-6382, A2-02: "a door only where it opens") THE ONE PREDICATE FOR A DOOR, in the browser: whether the
 * signed-in member opens an address — the studio's installed menu and the role's own reach (lib/settings/roles.ts `opensPath`, the server's own
 * rule). A door into a place the member can't open is hidden (Your profile's Lead preferences is the model), its dangling sentence dropped, or
 * kept as the house refused control that says why on a tap. A same-page `#card` always opens; outside the guard (no signed-in role known) every
 * door opens, as before. Lanes F1 · F2 · L use it for a lead's Team chat, Manage schedule templates and the to-do template dialogs.
 */
export function useOpens(): (href: string) => boolean {
  const role = useContext(SignedInRole)
  return useCallback((href: string) => role === undefined || href.startsWith('#') || opensPath(role, href.split('#')[0]!), [role])
}

/* (the consistency round 2026-11-25 — REG-6383) the signed-in role and the open studio's name for the shell's pieces that live beside the page,
   outside the guard — the keyboard's G then … and its hint — put in place as the guard renders (as `MenuInstall` puts the menu) */
let signedRole: { role: string | null; studio: string } | null = null
function installSignedRole(role: string | null, studio: string): void { signedRole = { role, studio } }
/** The signed-in member's role and the open studio's name, once the shell's guard has drawn — null before (nothing is narrowed then). */
export const signedInNow = (): { role: string | null; studio: string } | null => signedRole

/** (parity map, PR-022) The shell's net: the page itself, or the house gate when this member's role does not open its address. */
export function AccessGuard({ role, children, open = false }: { role: string | null; children: ReactNode
  /** (pending modules S41b-2) the page is no section's — the app-wide "page not found" answers every role alike, never the gate */ open?: boolean }) {
  const pathname = usePathname()
  installSignedRole(role, useSeedStudio(''))
  /* (S44O — call C6) the role rides both branches, so a page's own gate (rendered by the server inside the shell) words itself by it too */
  /* (the menu's tabs, REG-5470) a lead's or a project's tab the studio's menu closes is never a gate: the page itself sends the member to where
     the record opens for them, so it renders and redirects */
  const tabClosed = !!tabOfPath(pathname) && !menuOpens(role, pathname)
  return <SignedInRole.Provider value={role}>{open || tabClosed || opensPath(role, pathname) ? children : <AccessGate section={sectionOfPath(pathname)} />}</SignedInRole.Provider>
}

/** (parity map, PR-022) Inside a project's frame, a view Accounting does not open — its Schedule, Client or Design pages: the frame stays (the
    header, the Money · Files strip), the body says so and the way to the project's Money is one press. *(invented copy)* */
export function ProjectViewGate({ view, moneyHref }: { view: string; moneyHref: string }) {
  const router = useRouter()
  return (
    <div className={styles.body} data-testid="project-view-gate">
      <EmptyState icon="lock" tone="plain" testId="project-view-gate-notice" title={`You don’t have access to ${view}`}
                  help="Accounting opens a project’s Payments and Files — its schedule, its client’s pages and its design are its team’s." primaryLook="outlined"   /* (the consistency round 2026-11-25) one gate look — (the Projects polish 2026-11-26) the tab's own name, Payments */
                  primary={{ label: 'Open Payments', onPress: () => router.push(moneyHref), testId: 'project-view-gate-money' }} />
    </div>
  )
}
