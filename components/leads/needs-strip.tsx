'use client'

import { ChipRail } from '@/components/om/chip-rail'
import { ScopePill } from '@/components/om/scope-pill'
import { useSheetLayout } from '@/components/om/sheet'
import styles from './needs-strip.module.css'

/**
 * (Round 19 — the whole-app audit 2026-12-03, LD-M1 · LD-05 · 06 · 17 · 39; Vicky: "go ahead with all your recommendations") **One "needs me"
 * strip** for the sales day, under the page's header on the Leads listing and on To-dos: attention-tone count pills, always spelled out
 * ("To review · 9", "Overdue follow-ups · 2", "Approvals · 8"). A pill shows only while its count is above 0 (the caller filters; a pill that is
 * picked stays so it can be let go), is filled only once picked, and opens the same place it opened before. On a phone the strip is the one
 * sideways rail. INVENTED COPY: the strip's accessible name, "Needs you".
 */
export type NeedPill = {
  key: string
  label: string
  selected: boolean
  onClick: () => void
  /** `approval` — wears the approval mark's waiting tone (Approvals · n). */
  tone?: 'attention' | 'approval'
  icon?: string
  testId?: string
}

export function NeedsStrip({ pills }: { pills: readonly NeedPill[] }) {
  const phone = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the strip's phone form (one sideways rail) is a ≤767 stylesheet; held sideways it keeps the tablet's wrapped row
  if (!pills.length) return null
  const row = pills.map((p) => (
    <ScopePill key={p.key} tone={p.tone ?? 'attention'} icon={p.icon} menu={false} label={p.label} selected={p.selected} onClick={p.onClick} testId={p.testId} />
  ))
  return phone ? (
    <div className={styles.strip} data-testid="needs-strip" data-needs={pills.map((p) => p.key).join(' ')}><ChipRail label="Needs you">{row}</ChipRail></div>
  ) : (
    <div className={styles.strip} role="group" aria-label="Needs you" data-testid="needs-strip" data-needs={pills.map((p) => p.key).join(' ')}>{row}</div>
  )
}
