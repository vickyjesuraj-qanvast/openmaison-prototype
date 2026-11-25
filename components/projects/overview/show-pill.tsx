'use client'

import { useRef, useState } from 'react'
import { ScopePill } from '@/components/om/scope-pill'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'

export type ShowOption = { value: string; label: string; count?: number; testId?: string }

/**
 * (the consistency round 2026-11-25, R9 — A1-11 · A3-42 · A3-11) **One filter grammar on a project's views:** which records a list shows is the
 * house ScopePill over PortalMenu — "Show: All ▾", each row a radio with its count ("Open · 1") — the pill Updates and Activity already wear
 * (components/projects/updates/project-updates.tsx). The pill wears the applied dot off its default. Grouping says "Grouped by: X ▾" (`prefix`).
 * `testId` stays on the pill's box (the chips' old handle), `option.testId` on each row (else `${testId}-${value}`).
 */
export function ShowPill({ value, options, onChange, defaultValue = options[0]?.value, prefix = 'Show', sheetTitle, testId, short }: {
  value: string
  options: ShowOption[]
  onChange: (v: string) => void
  /** the list's own default — off it, the pill wears the applied dot */
  defaultValue?: string
  /** "Show" for a filter, "Grouped by" for a grouping */
  prefix?: string
  sheetTitle?: string
  testId?: string
  /** what the pill says where the bar is narrow (≤1024) */
  short?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]
  return (
    <span data-testid={testId} data-value={value}>
      <ScopePill ref={ref} label={`${prefix}: ${current?.label ?? ''}`} open={open} scoped={value !== defaultValue} onClick={() => setOpen((o) => !o)} short={short} />
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle={sheetTitle ?? prefix}>
        {options.map((o) => (
          <DropdownItem key={o.value} role="menuitemradio" checked={value === o.value} testId={o.testId ?? (testId ? `${testId}-${o.value}` : undefined)}
                        onSelect={() => { setOpen(false); onChange(o.value) }}>{o.count !== undefined ? `${o.label} · ${o.count}` : o.label}</DropdownItem>
        ))}
      </PortalMenu>
    </span>
  )
}
