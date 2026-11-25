'use client'

import { useSyncExternalStore } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { LeadTasks } from '@/components/leads/tasks/lead-tasks'
import { ProjectCompliance } from '@/components/projects/compliance/project-compliance'
import type { LeadTasksData } from '@/lib/leads/tasks'
import type { ComplianceData } from '@/lib/compliance/queries'
import { wordsFor } from '@/lib/menu/model'
import styles from './todos-modal.module.css'

/** (the standard page 2026-11-25 — REG-6473) The address key that holds the Schedule's To-dos modal: `?todos=1` (the to-dos) · `?todos=compliance`. */
export const TODOS_PARAM = 'todos'
export type TodosView = 'tasks' | 'compliance'
/** The keys that belong to the modal's bodies — tidied with it when it closes (a to-do's panel, its add row, a compliance item and phase). */
const MODAL_KEYS = [TODOS_PARAM, 'open', 'panel', 'new', 'add', 'item', 'phase'] as const
export const todosViewOf = (v: string | null): TodosView | null => (v === 'compliance' ? 'compliance' : v === '1' ? 'tasks' : null)

const noSubscribe = () => () => {}

/** The address with the modal open on a view, or closed — every other key kept. */
export function todosHref(pathname: string, params: URLSearchParams, view: TodosView | null): string {
  const q = new URLSearchParams(params.toString())
  for (const k of MODAL_KEYS) q.delete(k)
  if (view) q.set(TODOS_PARAM, view === 'compliance' ? 'compliance' : '1')
  return `${pathname}${q.size ? `?${q}` : ''}`
}

/** Open the modal from the page (a press: a history entry, so the browser's Back closes it). */
export function useOpenTodos(): (view: TodosView) => void {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return (view) => router.push(todosHref(pathname, new URLSearchParams(params.toString()), view), { scroll: false })
}

/**
 * (the standard page 2026-11-25 — REG-6473, Vicky: "the urban home don't want this as a separate tab — that's the reason they wanted it on the side —
 * and if at all needed then just give an expand or open in a modal icon so let it open in the large modal window, and same for the compliance tab
 * too since this is also a task which can be under tasks itself") Schedule first's **full To-dos**, over the Schedule: the house Dialog at xxl
 * (fluid, 48 from every edge — REG-511; the whole screen on a phone), titled with the studio's word, a To-dos · Compliance switch in its head (the
 * house SegmentedButton, the To-dos count as the strip counts it). The bodies are the views as they are — the project's To-dos (`LeadTasks`: List ·
 * Kanban, Grouped by, filters, the bulk bar, templates, the to-do's panel over the modal) and Compliance (`ProjectCompliance`) — nothing redrawn.
 * It lives in the address (`?todos=1` · `?todos=compliance`, with `open=<id>` for a to-do's panel), so a door lands in it and Back closes it; Esc and
 * ✕ close it too (the address keeps neither it nor its bodies' keys).
 */
export function TodosModal({ leadId, projectId, tasks, compliance, count }: {
  leadId: string
  projectId: string
  /** the project's to-dos, as the Schedule's Open to-dos card reads them */
  tasks: LeadTasksData
  /** its compliance checklist — null when the project has none for its kind of home */
  compliance: ComplianceData | null
  /** what waits on you in the to-dos (late or due today) — the strip's count */
  count: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const view = todosViewOf(params.get(TODOS_PARAM))
  const T = wordsFor('todo')
  const go = (v: TodosView | null) => router.replace(todosHref(pathname, new URLSearchParams(params.toString()), v), { scroll: false })
  const shown: TodosView = view === 'compliance' && compliance ? 'compliance' : 'tasks'
  /* a modal opened by the address (`?todos=`) is drawn once the page has hydrated — its portal is never part of the server's HTML (round 9's popups' rule) */
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false)
  return (
    <Dialog open={hydrated && view !== null} onClose={() => go(null)} title={T.place} size="modal" fluid phoneFull portal closeOnScrim
            actions={compliance ? (
              <span className={styles.switch} data-testid="todos-modal-views">
                <SegmentedButton aria-label={`${T.place} and Compliance`} selectedKeys={[shown]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k === 'tasks' || k === 'compliance') go(k) }}>
                  <SegmentedButtonItem id="tasks">{count > 0 ? `${T.place} · ${count}` : T.place}</SegmentedButtonItem>
                  <SegmentedButtonItem id="compliance">Compliance</SegmentedButtonItem>
                </SegmentedButton>
              </span>
            ) : undefined}>
      <div className={styles.body} data-testid="todos-modal" data-view={shown}>
        {shown === 'compliance' && compliance
          ? <ProjectCompliance data={compliance} />
          : <LeadTasks leadId={leadId} data={tasks} base={`/projects/${projectId}`} listHref={todosHref(pathname, new URLSearchParams(), 'tasks')} />}
      </div>
    </Dialog>
  )
}
