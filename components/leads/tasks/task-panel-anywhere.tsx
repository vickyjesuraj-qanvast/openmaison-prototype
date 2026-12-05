'use client'

import { useEffect, useState } from 'react'
import { useHeld } from '@/components/om/use-held'   // (Dane's review 2026-12-04)
import { useRouter } from 'next/navigation'
import { OverviewTaskPanel } from '@/components/leads/detail/task-panel-host'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { loadTaskPanel } from '@/app/leads/task-panel-actions'
import type { LeadTasksData } from '@/lib/leads/tasks'
import { withFrom } from '@/lib/nav'
import { wordsFor } from '@/lib/menu/model'

/**
 * (the to-do consistency round 2026-11-20 — Vicky: "make sure all the task related are absolutely consistent across the prototype") A to-do
 * pressed anywhere opens HERE, in its own panel — the To-dos tab's `TaskPanel` with every one of its actions (`OverviewTaskPanel`) — and closing
 * it leaves the reader where they were. For a page that doesn't hold the to-do's data itself (the Dashboard's Your day, a project's Overview
 * and Schedule): the panel's data is read for the one to-do (`loadTaskPanel`) and read again after every write that landed. Its head's
 * Open in To-dos goes to the to-do's own tab (a lead's, a project's, or the To-dos place) with the to-do open, and Back comes here (`from`).
 * A to-do gone or out of reach says so in the snackbar and nothing opens.
 */
export function TaskPanelAnywhere({ taskId, from, onClose }: {
  /** The to-do to open; null closes the panel. */
  taskId: string | null
  /** This page's address, carried as `?from=` by Open in To-dos (REG-465). */
  from: string
  onClose: () => void
}) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const T = wordsFor('todo')
  const [loaded, setLoaded] = useState<{ taskId: string; leadId: string | null; data: LeadTasksData; home: string } | null>(null)
  const [reads, setReads] = useState(0)   // bumped after a write — the panel reads its to-do again

  useEffect(() => {
    if (!taskId) return
    let live = true
    loadTaskPanel(taskId).then((r) => {
      if (!live) return
      if ('error' in r) { snackbar({ message: couldnt(`open the ${T.one}`, refusalOf(r.error)) }); onClose(); return }
      setLoaded({ taskId, ...r })
    }, () => { if (live) { snackbar({ message: couldnt(`open the ${T.one}`) }); onClose() } })
    return () => { live = false }
    // onClose / snackbar / T are the host's and the shell's — a new function each render must not read the to-do again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, reads])

  /* (Dane's review 2026-12-04) on close the panel slides out on the to-do it showed: the host holds it, `openId` null says close */
  const heldTaskId = useHeld(taskId)
  const shown = heldTaskId && loaded && loaded.taskId === heldTaskId ? loaded : null
  if (!shown) return null
  /* the to-do's own tab: a project's, a lead's, or the To-dos place for a studio to-do — (the bug-hunt 2026-11-21, R1-1) as the server read it
     for this role (`home`): the To-dos place whenever the role doesn't open the record's tab */
  const tabOf = (id: string) => withFrom(`${shown.home}?open=${encodeURIComponent(id)}`, from)
  return (
    <OverviewTaskPanel leadId={shown.leadId} data={shown.data} openId={taskId} onClose={onClose}
                       onOpenInTasks={(id) => { onClose(); router.push(tabOf(id)) }}
                       onChanged={() => setReads((n) => n + 1)} />
  )
}
