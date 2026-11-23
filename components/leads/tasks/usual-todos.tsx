'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { DropdownItem } from '@/components/leads/dropdown'
import { useSnackbar } from '@/components/om/snackbar'
import { applyTemplate, undoApplyTemplate } from '@/app/leads/tasks-actions'
import { setUsualTodos } from '@/app/leads/usual-todos-actions'
import { countOf, wordsFor } from '@/lib/menu/model'
import { usualHelp, type UsualTodos } from '@/lib/leads/usual-todos'
import { useRun } from './use-run'

/**
 * (To-dos round 2, 2026-11-20 — D12, lane D) **Your usual to-dos** on a To-dos list: what the tab knows about the member's usual set and the
 * three things it does with it — apply it (From a template's own apply and snackbar), mark a template as it, stop. The list (lead-tasks.tsx)
 * builds it once with `useUsualOffer` and hands it down through `UsualTodosProvider`, so New to-do ▾ (tasks-toolbar.tsx `AddTaskButton`), the
 * empty card (tasks-empty.tsx) and the two template dialogs (template-dialogs.tsx) read the same answer without a prop through every layer.
 * The rules and the words: lib/leads/usual-todos.ts.
 */
export type UsualOffer = {
  /** The member's usual set, or null when none is marked (or it's deleted, or empty). */
  usual: UsualTodos | null
  /** Offered here: a lead's or a project's To-dos (never the To-dos place, which has no record to add to). */
  offered: boolean
  /** The member may keep a usual set at all (not Accounting) — the dialogs' marks show only then. */
  maySet: boolean
  /** Add the usual set to this record — From a template's own apply. */
  apply: () => void
  /** (the to-do consistency round 2026-11-20 — D1) From a template's apply, for any template: "n to-dos added from the template" with one Undo. */
  applyTemplate: (templateId: string) => void
  /** Make this template the member's usual set (the snackbar carries an Undo). Resolves whether the mark landed (the bug-hunt 2026-11-21, R1-14). */
  make: (t: { id: string; name: string }) => Promise<boolean>
}

const UsualContext = createContext<UsualOffer | null>(null)
export const UsualTodosProvider = UsualContext.Provider
/** The tab's offer, or null outside a To-dos list (an Overview card, the Dashboard). */
export const useUsualTodos = () => useContext(UsualContext)

/** The set's snackbar after a mark or a stop, with the Undo that puts the one before back. */
export function useUsualMark() {
  const snackbar = useSnackbar()
  const { run } = useRun()
  const T = wordsFor('todo')
  const mark = (templateId: string | null, done: string): Promise<boolean> =>
    run(templateId ? `make it your usual ${T.many}` : `stop using it as your usual ${T.many}`, async () => {
      const r = await setUsualTodos(templateId)
      if ('error' in r) return r
      snackbar({ message: done, actionLabel: 'Undo', onAction: () => { void run('undo', async () => setUsualTodos(r.previous)) } })
      return r
    })
  return {
    make: (id: string) => mark(id, `Now your usual ${T.many}`),
    stop: () => mark(null, `No longer your usual ${T.many}`),
  }
}

/**
 * (the to-do consistency round 2026-11-20 — D1, round 2's held question; his "take care of them as it is recommended") **One Undo after a
 * template's to-dos land** — From a template, Your usual to-dos, and a template's Add to a lead or project… in Company: the snackbar says how
 * many were added, and its Undo takes exactly those away (`undoApplyTemplate` — the to-dos and the bell rows they raised; no "deleted" line in
 * Activity, the add simply never happened). `then` runs after the Undo landed (a page that doesn't hear the revalidation reads itself again).
 */
export function useAddedUndo() {
  const snackbar = useSnackbar()
  const { run } = useRun()
  const T = wordsFor('todo')
  return (ids: string[], message: string, then?: () => void) => {
    snackbar({ message, actionLabel: 'Undo', onAction: () => {
      void run(`take the ${ids.length === 1 ? T.one : T.many} away`, async () => { const r = await undoApplyTemplate(ids); if ('error' in r) return r; then?.(); return r }, 'Undone')
    } })
  }
}

/** Builds the offer for a list: `leadId` null = the To-dos place (marks only, nothing offered); `usual` undefined = the member keeps none. */
export function useUsualOffer(leadId: string | null, usual: UsualTodos | null | undefined): UsualOffer {
  const { run } = useRun()
  const { make } = useUsualMark()
  const added = useAddedUndo()
  const offered = leadId !== null && !!usual
  /* the very apply From a template runs (lead-tasks.tsx's Choose a template), with its snackbar and (D1) its one Undo — the to-dos land unseen, on top */
  const applyTemplateHere = (templateId: string) => {
    void run('apply the template', async () => { const ids = await applyTemplate(leadId, templateId); if (!Array.isArray(ids)) return ids; if (ids.length) added(ids, `${countOf(ids.length, 'todo')} added from the template`); return undefined })   // (the bug-hunt 2026-11-21, R1-17) a refusal says its rule
  }
  return {
    usual: usual ?? null,
    offered,
    maySet: usual !== undefined,
    apply: () => { if (leadId && usual) applyTemplateHere(usual.id) },
    applyTemplate: applyTemplateHere,
    make: (t) => make(t.id),
  }
}

/** New to-do ▾'s first row (todo-c3-usual.png): "Your usual to-dos · 5" over the steps' titles. */
export function UsualTodosItem({ usual, onSelect }: { usual: UsualTodos; onSelect: () => void }): ReactNode {
  const T = wordsFor('todo')
  return (
    <DropdownItem onSelect={onSelect} help={usualHelp(usual.titles)} testId="usual-todos-row">
      {`Your usual ${T.many} · ${usual.titles.length}`}
    </DropdownItem>
  )
}
