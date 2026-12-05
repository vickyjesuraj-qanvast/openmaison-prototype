'use client'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word

import { useMemo, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { approvalTone } from '@/components/om/approval-mark'
import { NeedsInbox } from '@/components/dashboard/inbox/needs-inbox'
import type { InboxData } from '@/lib/dashboard/inbox'
import { PageReveal } from '@/components/shell/page-reveal'
import { PageHeader } from '@/components/shell/page-header'
import { TasksListGhost } from '@/components/shell/list-ghosts'
import { LeadTasks } from '@/components/leads/tasks/lead-tasks'
import type { StudioTasksData } from '@/lib/leads/tasks'
import pageStyles from '@/app/leads/leads.module.css'

/**
 * Tasks in the rail (REG-466, owner 2026-09-16, no mock — proposal accepted): the Tools › Quotes frame (L1 header, the
 * listing's page body) around the Lead Details › Tasks orchestrator with `leadId` null — every lead's tasks and the
 * studio's own, a Lead column, the scope chip, Lead / Stage filters. Everything else is the tab, reused.
 * (parity map, TD-027 — 1.0's New task › Link to Project) The add row's Lead picker offers the projects made with New project too (their
 * client is no lead, REG-911), under a **Projects** group: they ride the picker's list after the leads, marked by their stage 'Project' — the
 * list the Filters' Lead pane already read (fix-G, G-15), so the two stay one list and nothing is offered twice.
 * (pending modules S46C · M3) `approvals` — the Dashboard's Needs your OK count: one line at the top while any waits for this member.
 * (the calm UI build 2026-10-27 took the line off, the audit's 1-03; Vicky 2026-10-29: brought back, with Dane's phone strip — one button with a ›)
 */
export function TasksWorkspace({ data, approvals }: { data: StudioTasksData; approvals?: InboxData }) {
  /* (Dane's review 2026-12-04, for Vicky) "Approvals · n" is a button in the header, before New to-do (it was the first pill of the strip under the
     header, and it left for the Dashboard): it opens the Dashboard's own Needs your attention drawer here, on the approvals — answered in place,
     each row's Review pane, Send back and Undo as on the Dashboard. Shown only while one waits on this member. */
  const [approvalsOpen, setApprovalsOpen] = useState(false)
  const waiting = approvals?.rows.length ?? 0
  if (waiting === 0 && approvalsOpen) setApprovalsOpen(false)   // the last one answered: the drawer closed with it, and stays closed
  const approvalsButton = waiting > 0 ? (
    <Button variant="secondary" appearance="outlined" className={approvalTone.button} iconStart={<Icon name="approval" size={20} />}
            onPress={() => setApprovalsOpen(true)} aria-haspopup="dialog" aria-expanded={approvalsOpen} data-testid="tasks-approvals">{`Approvals · ${waiting}`}</Button>
  ) : null
  const merged = useMemo<StudioTasksData>(() => ({ ...data, leads: [...data.leads, ...(data.projectLeads ?? [])], projectLeads: [] }), [data])
  return (
    <PageReveal skeleton={<TasksListGhost />}>   {/* (REG-708) the page's own ghost, as its loading.tsx */}
      <div className={pageStyles.body} style={{ position: 'relative' }}>
        {/* The Leads header's shape (owner 2026-09-16): the primary Add Task with the plus, then the kebab, in the header itself. */}
        <LeadTasks leadId={null} data={merged} header={(c) => <PageHeader title={wordsFor('todo').place} actions={<>{approvalsButton}{c.add}{c.more}</>} />} />
        {approvals && waiting > 0 ? <NeedsInbox data={approvals} drawerOnly={{ open: approvalsOpen, onClose: () => setApprovalsOpen(false) }} /> : null}
      </div>
    </PageReveal>
  )
}
