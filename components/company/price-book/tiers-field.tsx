'use client'

import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { money2 } from '@/lib/quotes/math'
import { TIERS_MAX, type TierDraft } from '@/lib/quotes/tiers'
import styles from './price-book.module.css'

/**
 * (Cut 8 — Yash's INV-111, the c2 answer A — "tiers on the Price book item"; 1.0's "Volume Pricing Tiers" in the item editor, PBE:1273, price-book
 * mode only. REG-5300…) The item dialog's Volume tiers: from a quantity up, a unit price — and, for a member who sees costs, the tier's own cost
 * (blank = the item's). The house fields (the section dialog's line rows: small boxes, the bare 36 ✕, "Add a tier" as its text button); a row
 * removed says so with Undo. Under the first tier the unit price above applies — the line before the rows says it with the price. 1.0's Max Qty
 * is not asked: a tier runs to the next one's start (no overlap can be typed).
 */
export function TiersField({ rows, onChange, errors, costs, unit, basePriceMinor, readOnly = false }: {
  rows: TierDraft[]
  /** the next rows — or how to make them from the rows as they are then (a removed row's Undo, after other edits) */
  onChange: (next: TierDraft[] | ((cur: TierDraft[]) => TierDraft[])) => void
  /** each row's message, once Save was pressed */
  errors: { from?: string; price?: string }[]
  costs: boolean; unit: string; basePriceMinor: number | null; readOnly?: boolean
}) {
  const snackbar = useSnackbar()
  const unitWord = unit.trim() || 'Pieces'
  const set = (i: number, k: keyof TierDraft) => (v: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const remove = (i: number) => {
    const gone = rows[i]!
    onChange((cur) => cur.filter((_, j) => j !== i))
    snackbar({ key: 'tier-removed', message: gone.from.trim() ? `The ${gone.from.trim()}+ tier removed` : 'Tier removed', actionLabel: 'Undo', onAction: () => onChange((cur) => [...cur.slice(0, i), gone, ...cur.slice(i)]) })   // (invented copy)
  }
  /* a new tier starts past the last one (1.0: the last max, else +10) and at its price, to be typed over */
  const add = () => {
    const last = rows[rows.length - 1]
    const from = last && Number(last.from.replace(/,/g, '')) > 1 ? String(Math.round(Number(last.from.replace(/,/g, '')) * 2)) : '10'
    onChange([...rows, { from, price: last?.price ?? (basePriceMinor !== null ? (basePriceMinor / 100).toFixed(2) : ''), cost: '' }])
  }
  const full = rows.length >= TIERS_MAX
  if (readOnly && !rows.length) return null
  return (
    <div className={styles.tiers} data-testid="item-tiers">
      <span className={styles.eyebrow}>Volume tiers</span>
      {rows.length ? (
        <>
          <span className={styles.tierLead} data-testid="item-tiers-base">{basePriceMinor !== null && rows[0]?.from.trim() ? `Under ${rows[0].from.trim()} ${unitWord}: ${money2(basePriceMinor)} — the unit price above` : 'Under the first tier, the unit price above applies'}{costs ? ' · a blank cost is the item’s' : ''}</span>
          <div className={styles.tierRows}>
            {rows.map((r, i) => (
              <div key={i} className={styles.tierRow} data-costs={costs || undefined} data-testid="item-tier">
                <TextField label={`From (${unitWord})`} size="s" numeric="decimal" value={r.from} onChange={set(i, 'from')} error={errors[i]?.from} />
                <TextField label="Unit price (S$)" size="s" numeric="money" value={r.price} onChange={set(i, 'price')} error={errors[i]?.price} />
                {costs ? <TextField label="Cost (S$)" size="s" numeric="money" value={r.cost} onChange={set(i, 'cost')} /> : null}
                {readOnly ? null : <span className={styles.lineTools}><Tooltip label="Remove"><IconButton icon="close" label={`Remove the ${r.from.trim() || 'new'} tier`} size={36} variant="bare" iconSize={18} onClick={() => remove(i)} data-testid="item-tier-remove" /></Tooltip></span>}
              </div>
            ))}
          </div>
        </>
      ) : <span className={styles.tierLead}>A lower unit price from a quantity up — a quote line takes it when its quantity reaches it</span>}
      {readOnly ? null : full
        ? <Tooltip label={`Up to ${TIERS_MAX} tiers on an item`}><span className={styles.addLine} tabIndex={0}><Button appearance="text" iconStart={<Icon name="add" size={18} />} isDisabled onPress={() => {}}>Add a tier</Button></span></Tooltip>
        : <Button appearance="text" className={styles.addLine} iconStart={<Icon name="add" size={18} />} onPress={add} data-testid="item-tier-add">Add a tier</Button>}
    </div>
  )
}
