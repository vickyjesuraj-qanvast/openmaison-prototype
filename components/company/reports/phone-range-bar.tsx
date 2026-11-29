'use client'

import { useRef, useState, type ReactNode } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { ScopePill } from '@/components/om/scope-pill'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { Line, Slot, phoneOnly } from '@/components/shell/ghost-kit'
import styles from './phone-range-bar.module.css'

/**
 * (the phone pass 2026-11-29 — REG-7328) A report's range on a phone: ONE row — the range as the house pill ("Period: Last 90 days ▾", the Finance
 * report's word for it; its sheet lists every range) and Export as its glyph at the row's end — then what the range filters on, one line of 14
 * under it. The desk and the tablet keep the range chips and the outlined Export (the restore's R-298: the chips stay where they fit). On a
 * phone the chips scrolled on a line of their own, the caption and Export took a second, and the first figure stood under both.
 * Every report on Reports draws it ≤767 (Projects · Meetings · Studio health here; Leads' own report is lane B's — the same piece).
 */
export function PhoneRangeBar<V extends string>({ options, value, defaultValue, onChange, caption, onExport, testId, exportTestId, captionTestId, tools }: {
  options: readonly { value: V; label: string }[]
  value: V
  /** the report's own default — the pill wears the applied dot off it */
  defaultValue?: V
  onChange: (v: V) => void
  caption?: ReactNode
  onExport: () => void
  /** the pill's handle (`<report>-range-pill`) — the desk's chips keep theirs */
  testId: string
  exportTestId: string
  captionTestId?: string
  /** a report's other glyphs before Export (Leads' Filters) */
  tools?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const current = options.find((o) => o.value === value)?.label ?? options[0]?.label ?? ''
  return (
    <div className={styles.wrap} data-testid={`${testId}-bar`}>
      <div className={styles.bar}>
        <span ref={anchor} className={styles.pill} data-testid={testId}>
          <ScopePill label={`Period: ${current}`} open={open} scoped={defaultValue !== undefined && value !== defaultValue} onClick={() => setOpen((o) => !o)} />
        </span>
        <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Period">
          {options.map((o) => (
            <DropdownItem key={o.value} role="menuitemradio" checked={o.value === value} onSelect={() => { setOpen(false); if (o.value !== value) onChange(o.value) }}>{o.label}</DropdownItem>
          ))}
        </PortalMenu>
        <span className={styles.end}>
          {tools}
          <Tooltip label="Export"><IconButton icon="download" label="Export" onClick={onExport} data-testid={exportTestId} /></Tooltip>
        </span>
      </div>
      {caption ? <p className={styles.caption} data-testid={captionTestId}>{caption}</p> : null}
    </div>
  )
}

/** (REG-708 · REG-7328) Its ghost — the pill, the glyph, the caption's line — drawn ≤767 only (`phoneOnly`); the reports' desk bars rest there (`deskOnly`). */
export function PhoneRangeBarGhost({ caption = true, lines = 1 }: { caption?: boolean
  /** (the phone pass 2026-11-29, a bug fix) the caption's lines at 390 — a project report's "Filtering on start and completion dates · n projects in
      range" takes two */
  lines?: 1 | 2 }) {
  return (
    <div className={`${styles.wrap} ${phoneOnly}`}>
      <div className={styles.bar}><Slot kind="btn" w={196} /><span className={styles.end}><Slot kind="icon" /></span></div>
      {caption ? (lines === 2 ? <span style={{ display: 'flex', flexDirection: 'column' }}><Line w="100%" lh={20} h={12} /><Line w="40%" lh={20} h={12} /></span> : <Line w="80%" lh={20} h={12} />) : null}
    </div>
  )
}
