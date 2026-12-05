import type { Metadata } from 'next'
import { loadMenu } from '@/lib/menu/queries'
import { wordsFor } from '@/lib/menu/model'
import { fetchApprovalsWaiting, fetchStudioTasks } from '@/lib/leads/tasks'
import { TasksWorkspace } from '@/components/tasks/tasks-workspace'

/** Tasks in the rail (REG-466): every lead's tasks and the studio's own, the Lead Details tab unpinned from one lead. */
/* (the menu, 2026-11-19 — REG-5460 · Call it…, REG-5469) the place's name in the studio's word */
export async function generateMetadata(): Promise<Metadata> { await loadMenu(); return { title: wordsFor('todo').place } }
export const dynamic = 'force-dynamic'

export default async function TasksPage() {
  // `now` is stamped inside the loader: client render must not read Date.now() (purity rule).
  /* (pending modules S46C · M3) …and the approvals that wait for this member on the Dashboard, read beside them — the line at the page's top
     (the calm UI build 2026-10-27 had taken it off, the audit's 1-03; Vicky 2026-10-29: brought back) */
  /* (Dane's review 2026-12-04) …read whole now: the header's Approvals button opens them in the Dashboard's own drawer, in place */
  const [data, approvals] = await Promise.all([fetchStudioTasks(), fetchApprovalsWaiting()])
  return <TasksWorkspace data={data} approvals={approvals} />
}
