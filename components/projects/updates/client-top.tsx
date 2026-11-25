'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSnackbar } from '@/components/om/snackbar'
import { AskClientDialog, askedLine } from '@/components/leads/questionnaire/ask-client-dialog'
import { askClientQuestions } from '@/app/leads/questions-actions'
import { askClient } from '@/app/leads/portal-actions'
import { useProjectContext } from '@/components/projects/project-context'
import { WithClientCard } from '@/components/projects/overview/with-client-card'
import { useTopNeedRows, useRememberTop } from '@/components/projects/overview/tab-top'
import { withFrom } from '@/lib/nav'
import { holdSplit, tabNeedsOf } from '@/lib/projects/needs-you'
import type { ProjectDetail, StatusItem } from '@/lib/projects/queries'
import ov from '@/components/projects/project-overview.module.css'

/**
 * (the project page 2026-11-24 — Vicky's "go with your recommendations and build it", P1 · P10) **Client's top**: the Overview's With {client}
 * card at the top of Updates, the view the Client tab opens on (Messages is a conversation the screen's height, Issues and Meetings are lists
 * with their own marks — each view's count already says what waits there). ONE list of the relationship, each fact once: first what waits on
 * US — the Client views' Needs your attention rows (a message to answer, an issue on our turn, this week's update), in the Overview's row look
 * with their verbs in place — then what waits on the client (Remind), when they last heard from the studio (Post an update — unless this week's
 * update is already one of our rows), the last meeting, their portal (Invite), the questions still open (Ask). An update waiting for review is
 * not here: its own card, first in the feed under this, answers it (Approve · Send back). The head's ↗ opens the client portal panel.
 */
export function ClientTop({ d, onInvite }: { d: ProjectDetail
  /** the Invite to Portal panel — Updates' own */
  onInvite: () => void
  /** the composer — Updates' own New update (the consistency round 2026-11-25: the card no longer draws it — the toolbar's + New update is the
      door; kept optional for a caller that passes it) */
  onPost?: () => void }) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const ctx = useProjectContext()
  /* (the landing 2026-11-24) on hold, what the hold pauses rests as it does on the Schedule's and Design's tops (Q-14 `holdSplit`): the client's
     messages and issues keep their place; this week's update steps back, and the card's own "Last update …" row says it instead */
  const rows = holdSplit(tabNeedsOf(d.needs, 'client', { stage: d.project.stage }), d.project.hold ?? null).kept
  /* (the consistency round 2026-11-25, A1-10 · A4-19) this week's update keeps its fact ("Last update 6 days ago") and rests its verb — the toolbar's
     + New update is the one door to the composer here */
  const { nodes, dialogs } = useTopNeedRows(d, rows, 'updates', { rest: (r) => r.kind === 'week-update' })
  useRememberTop(d.project.id, 'client', rows.length)
  const [asking, setAsking] = useState(false)
  const here = ctx.href('updates')
  const link = (to: string) => (to.includes('from=') ? to : withFrom(to, here))
  /* a waiting line opens where it is fixed — an address, or one of the page's own dialogs (the Overview's `pressOf`) */
  const pressOf = (x: StatusItem): (() => void) | undefined => {
    if (x.href) { const to = x.href; return () => router.push(to.startsWith('/projects/') ? link(to) : to) }
    if (x.run === 'invite') return onInvite
    if (x.run === 'dates:end') return () => ctx.run({ run: 'dates:end' })
    if (x.run === 'visualizer') return ctx.openVisualizer
    return undefined
  }
  const lead = d.lead
  return (
    <>
      {/* `.tabTop:empty` keeps no room when the card has nothing to say */}
      <div className={ov.tabTop} data-testid="client-top">
        <WithClientCard d={d} ours={nodes} oursLastTold={rows.some((r) => r.kind === 'week-update')} onInvite={onInvite} onAsk={() => setAsking(true)}
                        onOpenTab={(slug) => router.push(ctx.href(slug))} onOpenItem={pressOf} link={link} inviteInNeeds={false}
                        open={{ label: 'Open the client portal', onOpen: onInvite }} rememberAs="client-card" />
      </div>
      {dialogs}
      {/* the Overview's Ask Client — the lead Overview's dialog, its sends and its sentences (REG-609 · gaps build D, item 9) */}
      <AskClientDialog open={asking} leadName={lead.name} questions={d.record.unanswered} onClose={() => setAsking(false)}
        onSend={(ids) => {
          setAsking(false)
          void (async () => {
            try {
              if (ids?.length) { const r = await askClientQuestions(lead.id, ids); if (typeof r !== 'number') { snackbar({ message: `Couldn’t ask ${lead.name} — ${r.error.charAt(0).toLowerCase()}${r.error.slice(1)}` }); return } snackbar({ message: askedLine(lead.name, r) }) }
              else { const r = await askClient(lead.id); if (r && 'error' in r) { snackbar({ message: `Couldn’t ask ${lead.name} — ${r.error.charAt(0).toLowerCase()}${r.error.slice(1)}` }); return } snackbar({ message: `Notification sent to ${lead.name}` }) }
              router.refresh()
            } catch { snackbar({ message: 'Couldn’t record the ask — please try again' }) }
          })()
        }} />
    </>
  )
}
