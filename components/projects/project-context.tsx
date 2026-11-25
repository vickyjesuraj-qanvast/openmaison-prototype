'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { Viewer } from '@/lib/leads/assign-policy'
import type { NeedRow } from '@/lib/projects/needs-you'
import type { PrimaryRun } from '@/lib/projects/next-step'
import type { ProjectDetail, StatusItem } from '@/lib/projects/queries'
import type { SetupAction } from '@/lib/projects/getting-started'
import type { ProjectPanel } from '@/lib/projects/tabs'
import type { ProjectMaison } from './use-project-maison'

/**
 * (simplify S-01 · S-02 · S-03, the build's contract B) What a project's page knows, for every tab's body: the ranked Needs you rows
 * (`ProjectDetail.needs`, lib/projects/needs-you.ts — K-N's), the counts per view (`ProjectDetail.tabCounts`, S-04's one rule), who is looking,
 * and the frame's doors — `run` presses a row's action exactly as the header's filled button does (one handler, so the button and the list
 * never disagree), `openVisualizer` / `openPlanner` are the Create strip's own two. The frame (components/projects/project-frame.tsx) wraps every
 * tab's body in it; a body outside a project (the lead's own tabs) reads the empty value.
 */
/** An action the page's one door opens — the header's `PrimaryAction` and a Needs you row's `NeedAction` are both one. */
export type ProjectAction = { run?: PrimaryRun; target?: string; href?: string }
export type ProjectContextValue = {
  projectId: string | null
  /** where the project was opened from — every link it builds keeps `?from=` (REG-465) */
  origin?: string
  needs: NeedRow[]
  counts: Readonly<Record<string, number>>
  viewer: Viewer | null
  /** the viewer sees the project's money (F-17) */
  money: boolean
  /** A view's address on this project, `?from=` kept: `href('messages', 'compose=1')`. */
  href: (slug: string, query?: string) => string
  /** Press an action: a `run` opens the page's own flow (the header's), an `href` navigates keeping `?from=`. `el` anchors a popover (Assign). */
  run: (a: ProjectAction, el?: HTMLElement | null) => void
  openVisualizer: () => void
  openPlanner: () => void
  /** (the project page 2026-11-24 — the seam for what the Overview held, now in each tab's top: lane PC's Schedule / Client / Design / Payments)
      The page's record as the Overview read it (its Needs rows, With {client}, Coming up, the closing summary…), null outside a project. */
  detail?: ProjectDetail | null
  /** The page's own flows the Overview's cards pressed into — the same functions the frame runs (the header, Stage ▾, the ⋮). */
  flows?: {
    /** Getting started's dialogs and the setup Needs rows: the dates, the value, Invite, Assign (`el` anchors the popover), the Contract step */
    setup: (run: SetupAction | 'invite', el?: HTMLElement) => void
    /** a Progress stage's step: Start the project · Complete handover (Review) · Reopen · Resume */
    step: (step: 'start' | 'handover' | 'reopen' | 'resume') => void
    resume: () => void
    hold: () => void
    /** a waiting line with no address (Invite · the target end · the AI Visualizer · the hold) */
    runItem: (run: NonNullable<StatusItem['run']>) => void
  }
  /** The page's Maison AI (its briefs and its suggestions' doors) — the brief's buttons resolve through it. */
  maison?: ProjectMaison | null
  /** Open one of the tab row's popups — Client details · Notes & logs · Activity (a Recent activity's "See all", a note's door). */
  openPanel?: (panel: ProjectPanel, opts?: { openId?: string | null }) => void
}

const EMPTY: ProjectContextValue = {
  projectId: null, needs: [], counts: {}, viewer: null, money: false,
  href: (slug) => slug, run: () => {}, openVisualizer: () => {}, openPlanner: () => {},
}
const Ctx = createContext<ProjectContextValue>(EMPTY)

export function ProjectContextProvider({ value, children }: { value: ProjectContextValue; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** The whole value — the view switch, the Designs view and the site bar read it. */
export const useProjectContext = (): ProjectContextValue => useContext(Ctx)
/** The project's Needs you rows in Q-03's order — a tab draws its own: `useProjectNeeds().filter((r) => r.tab === 'money')`. */
export const useProjectNeeds = (): NeedRow[] => useContext(Ctx).needs
/** What waits on the viewer, per view slug (S-04). */
export const useProjectCounts = (): Readonly<Record<string, number>> => useContext(Ctx).counts
/** The frame's one door for an action (the header's filled button, a Needs you row's button). */
export const useProjectRun = (): ProjectContextValue['run'] => useContext(Ctx).run
