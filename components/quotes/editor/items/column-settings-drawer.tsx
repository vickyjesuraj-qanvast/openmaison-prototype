'use client'

import { useState } from 'react'
import { useLiveApply } from '@/components/om/use-live-apply'
import { Switch } from '@/components/ds'
import { ColumnSettingsDrawer as SharedDrawer, type ColumnItem } from '@/components/om/column-settings'
import { COLUMN_KEYS, COLUMN_LABEL, COLUMN_TINT_LABEL, COLUMN_TINTS, DEFAULT_COLUMNS, RENDERABLE_COLUMNS, type ColumnKey, type ColumnSettings, type ColumnTint, type ColumnTints, type TintKey } from '@/lib/quotes/items-model'
import { Chips } from '@/components/om/chips'
import tintStyles from './column-tints.module.css'
import styles from '@/components/om/column-settings.module.css'
import { HelpLink } from '@/components/company/help-link'

/**
 * The Items table's Column settings (1271:41169; REG-454): the shared drawer with the mock's "Item details" switches
 * (description · images · autonumber) as its leading section, no Pinned group — selection · # · Item and Total are the
 * table's fixed frozen blocks (owner 2026-09-16: "keep its fixed selection") — and Reset to default, which also forgets dragged widths
 * (the caller's `onReset`). (REG-459: the details rows were briefly information-only; the owner reverted to the mock the same day.)
 * (pending modules S04 — card held:quotes, "SKU and Add New Column; eight column switches refused — Coming soon · revisit: hide the switches
 * (1.0's SKU was real but always blank; its custom columns were unreachable)") The drawer lists only the columns the table draws: SKU, MSRP,
 * Color, Dimensions, Materials, Shipping, Shipping Markup and Taxable left the list (their stored state is kept, as Rebate's is for a
 * member who never sees it), and Add New Column went with them — no press answers "Coming soon" here any more.
 */
export function ColumnSettingsDrawer({ open, value, onClose, onSave, onReset, clientColumns, hidden, previewHref, brandColors }: {
  /** (UAT round 2026-11-01 — item 6a, row 502) the kit's colours — a tint's swatch */
  brandColors?: Record<string, string>
  open: boolean; value: ColumnSettings; onClose: () => void; onSave: (v: ColumnSettings) => void; onReset: () => void; /** (REG-497) the columns the template prints; the "Show only what the client sees" switch */ clientColumns?: Set<string> | null; /** (REG-596) columns this member never sees — the owner-only Rebate; they keep their stored state */ hidden?: ColumnKey[]
  /** (S44I — UAT row 352's third part, S44Q's hand-off) Preview with its What your client sees panel open — where the print's columns are set */
  previewHref?: string }) {
  const hide: ColumnKey[] = [...(hidden ?? []), ...COLUMN_KEYS.filter((k) => !RENDERABLE_COLUMNS.includes(k))]   // (S04) only what the table draws
  const [details, setDetails] = useState(value.details)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) setDetails(value.details) }
  /* (REG-464) A detail switch reaches the table at once, like the column switches the shared drawer applies live. */
  useLiveApply(open, details, value.details, true, (d) => onSave({ ...value, details: d }), (a, b) => a.description === b.description && a.images === b.images && a.autonumber === b.autonumber)   // (item 6a) the tints ride along
  const toItems = (cols: ColumnSettings['columns']): ColumnItem[] => cols.filter((c) => !hide.includes(c.key)).map((c) => ({ key: c.key, label: COLUMN_LABEL[c.key], visible: c.on, pinned: false }))
  /* (REG-497) On = every visible column prints for the client; switching it on hides the internal ones (cost, markup …) and remembers what was on. */
  const [before, setBefore] = useState<ColumnSettings['columns'] | null>(null)
  const clientOnly = !!clientColumns && value.columns.filter((c) => c.on).every((c) => clientColumns.has(c.key))
  const setClientOnly = (on: boolean) => {
    if (!clientColumns) return
    if (on) { setBefore(value.columns); onSave({ ...value, columns: value.columns.map((c) => ({ ...c, on: c.on && clientColumns.has(c.key) })) }) }
    else if (before) { onSave({ ...value, columns: before }); setBefore(null) }
    else onSave({ ...value, columns: value.columns.map((c) => ({ ...c, on: c.on || RENDERABLE_COLUMNS.includes(c.key) })) })
  }
  const extras = (
    <div className={styles.group}>
      {/* (S44I — row 352) these are the studio's working columns; what the client's paper shows is set per quote in Preview */}
      {previewHref ? <p className={styles.note} data-testid="working-columns-note">Your working columns — the print follows <HelpLink href={previewHref}>What your client sees</HelpLink> in Preview.</p> : null}
      {clientColumns ? (
        <>
          <div className={styles.eyebrow}>Client view</div>
          <ul className={styles.list}>
            <li className={styles.row}>
              <span className={styles.label}>Show only what the client sees</span>
              <Switch size="sm" isSelected={clientOnly} onChange={(v: boolean) => setClientOnly(v)} aria-label="Show only what the client sees" />
            </li>
          </ul>
          <div className={styles.divider} />
        </>
      ) : null}
      {/* (UAT round 2026-11-01 — item 6a, row 502 "highlight the sell and total sell column … by default") the columns in a tint of the kit's —
          yours on this quote; the template's New quotes tab keeps the studio's default */}
      <div className={styles.eyebrow}>Column tint</div>
      <ColumnTintPicker value={value.tints ?? {}} keys={[...value.columns.filter((c) => c.on && !hide.includes(c.key)).map((c) => c.key), 'total']} brandColors={brandColors} onChange={(tints) => onSave({ ...value, tints })} />
      <div className={styles.divider} />
      <div className={styles.eyebrow}>Item details</div>
      <ul className={styles.list}>
        {([['description', 'Show item description'], ['images', 'Show images'], ['autonumber', 'Show autonumber']] as const).map(([k, label]) => (
          <li key={k} className={styles.row}>
            <span className={styles.label}>{label}</span>
            <Switch size="sm" isSelected={details[k]} onChange={(v: boolean) => setDetails((d) => ({ ...d, [k]: v }))} aria-label={label} />
          </li>
        ))}
      </ul>
      <div className={styles.divider} />
    </div>
  )
  return (
    <SharedDrawer open={open} onClose={onClose} columns={toItems(value.columns)} extras={extras} anchorNote={clientColumns ? 'Total ends the columns your client sees.' : 'Total stays at the right.'}   /* (item 6a) the table's two blocks (invented copy) */
                  onSave={(next) => onSave({ ...value, details, columns: [...next.map((c) => ({ key: c.key as ColumnKey, on: c.visible })), ...value.columns.filter((c) => hide.includes(c.key))] })}
                  onReset={() => { onReset(); setDetails(DEFAULT_COLUMNS.details); return toItems(DEFAULT_COLUMNS.columns) }} />   /* hidden columns keep their stored state — onSave puts them back after the shown ones */
  )
}

/**
 * (UAT round 2026-11-01 — item 6a, rows 502 · 574 · 609) Which columns wear a tint, and which of the kit's two fills (Light · Band) — one choice
 * for all of them, as a studio's spreadsheet highlights its selling columns in one colour. The internal block's own grey needs none of this.
 * Shared by Column settings and the template's New quotes tab.
 */
export function ColumnTintPicker({ value, keys, brandColors, onChange }: { value: ColumnTints; keys: TintKey[]; brandColors?: Record<string, string>; onChange: (v: ColumnTints) => void }) {
  const on = keys.filter((k) => value[k])
  const tint: ColumnTint = (on.length ? value[on[0]!] : undefined) ?? 'light'
  const label = (k: TintKey) => (k === 'total' ? 'Total' : COLUMN_LABEL[k])
  const write = (picked: TintKey[], t: ColumnTint) => onChange(Object.fromEntries(picked.map((k) => [k, t])) as ColumnTints)
  return (
    <div className={tintStyles.tints} data-testid="column-tints">
      <Chips multiple label="Tinted columns" options={keys.map((k) => ({ value: k, label: label(k) }))} value={on} onChange={(v) => write(v as TintKey[], tint)} />
      <Chips label="Tint" options={COLUMN_TINTS.map((t) => ({ value: t, label: COLUMN_TINT_LABEL[t], swatch: brandColors?.[t] ?? null }))} value={tint} onChange={(t) => write(on, t as ColumnTint)} />
    </div>
  )
}
