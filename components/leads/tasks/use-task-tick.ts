'use client'

import { useCallback } from 'react'
import { useSnackbar } from '@/components/om/snackbar'
import { setTasksDone, undoTasksDone } from '@/app/leads/tasks-actions'
import { completeTask } from '@/app/leads/actions'
import { couldnt, refusalOf } from './use-run'

/**
 * (UAT round 2026-11-02 — row 388, Urban Home: "clicking the check circle again does not toggle it back to an open state"; see also 389) ONE tick
 * for a task outside its Tasks tab — the listing's and the kanban's Tasks popover, the lead Overview's popover and its MY TASKS card, a project
 * Overview's MY TASKS — answering as the Tasks tab does (UX audit T7 · T11): "Task completed" / "Task reopened" with Undo, which puts the task
 * back exactly as it was and takes the press's line out of Activity (`completeTask` — `setTasksDone` for one task — / `setTasksDone` to reopen /
 * `undoTasksDone`, the Tasks tab's actions). They
 * revalidate the lead's pages, /tasks and the layout, so their answer carries the page read again; `refresh` is for a host that reads its
 * records another way too (the lead Overview's own `refresh()`).
 * Resolves true once the server has it, false on a refusal (said in the snackbar).
 */
export function useTaskTick(o: { refresh?: () => void } = {}) {
  const snackbar = useSnackbar()
  const reread = o.refresh
  return useCallback(async (taskId: string, done: boolean): Promise<boolean> => {
    const what = (d: boolean) => (d ? 'complete the task' : 'reopen the task')
    let res: Awaited<ReturnType<typeof setTasksDone>>
    try { res = done ? await completeTask(taskId) : await setTasksDone([taskId], false) } catch (e) { snackbar({ message: couldnt(what(done), refusalOf(e)) }); return false }
    const again = () => { reread?.() }
    again()
    if (!res.changed.length) { snackbar({ message: done ? 'The task is already completed' : 'The task is already open' }); return true }   // the Tasks tab's words
    const back = res
    snackbar({
      message: done ? 'Task completed' : 'Task reopened',
      actionLabel: 'Undo',
      onAction: () => {
        void undoTasksDone({ taskIds: back.changed, done, eventIds: back.eventIds, stamps: back.stamps })
          .then(again)
          .catch((e) => snackbar({ message: couldnt(what(!done), refusalOf(e)) }))
      },
    })
    return true
  }, [snackbar, reread])
}
