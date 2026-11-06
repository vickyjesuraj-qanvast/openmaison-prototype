'use client'

import { useState } from 'react'
import { Button, Checkbox } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { figure, UNIT_LABEL, type AreaUnit } from '@/lib/areas/model'
import { ceilingText, lengthText, nameKey, type ProposedRoom } from '@/lib/areas/sizes'
import styles from './areas.module.css'

/**
 * (Dane's Home & areas round, 2026-11-05 — the ideation page's P-2) "Check what we read": the rooms a floor plan, the lead's 3D layout or the
 * usual flat offers, before anything is saved. Each row: a tick, the room's name (typed over in place), its size and where it came from, its
 * floor area. A room already in the key comes unticked ("Already in the list") — the review never writes over a room. One house Dialog
 * (`modal`, 800); "Add n rooms" saves them with one Undo (`addRooms`).
 */
const sizeOf = (r: ProposedRoom) => (r.lengthMm && r.widthMm ? `${lengthText(r.lengthMm)} × ${lengthText(r.widthMm)}${r.heightMm ? ` × ${lengthText(r.heightMm)}` : ''} mm` : 'No size')

export type ReviewRow = ProposedRoom & { ticked: boolean }
export type ReviewState = { title: string; subtitle?: string; rows: ReviewRow[]; ceilingMm: number | null; reading?: boolean; foot?: string; error?: string }

export function ReviewRooms({ state, unit, existing, onClose, onSave }: {
  state: ReviewState | null
  unit: AreaUnit
  /** the key's room names — a proposal with one starts unticked */
  existing: string[]
  onClose: () => void
  onSave: (rows: ProposedRoom[], ceilingMm: number | null) => void
}) {
  /* the rows as ticked and named here; reset whenever a new reading arrives (the render-phase adjust pattern) */
  const [seen, setSeen] = useState<ReviewState | null>(null)
  const [rows, setRows] = useState<ReviewRow[]>([])
  if (state !== seen) {
    setSeen(state)
    const have = new Set(existing.map(nameKey))
    setRows((state?.rows ?? []).map((r) => (have.has(nameKey(r.name)) ? { ...r, ticked: false, note: 'Already in the list' } : r)))   // (invented copy)
  }
  if (!state) return null
  const picked = rows.filter((r) => r.ticked)
  const total = picked.reduce((n, r) => n + (r.floorM2 ?? 0), 0)
  const n = picked.length
  return (
    <Dialog open onClose={onClose} title={state.title} subtitle={state.subtitle} size="modal" width={800} portal
            footer={<>
              <FootStart><span className={styles.reviewFoot}>{state.reading || state.error ? '' : `${n} of ${rows.length} rooms · floor area ${figure(total, unit)} ${UNIT_LABEL[unit]}${state.foot ? ` · ${state.foot}` : ''}`}</span></FootStart>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              <Button isDisabled={!n || state.reading} onPress={() => onSave(picked.map(({ ticked: _t, note: _n, ...r }) => r), state.ceilingMm)} data-testid="areas-review-save">{n === 1 ? 'Add 1 room' : `Add ${n} rooms`}</Button>
            </>}>
      <div className={styles.review} data-testid="areas-review">
        {state.reading ? <p className={styles.reviewNote} role="status">Reading the plan — this takes a few seconds for a photo…</p>
          : state.error ? <p className={styles.reviewNote} role="alert">{state.error}</p>
          : (
            <>
              <ul className={styles.reviewList}>
                {rows.map((r, i) => (
                  <li key={i} className={styles.reviewRow} data-off={r.ticked ? undefined : ''} data-testid="areas-review-row">
                    <Checkbox isSelected={r.ticked} onChange={(v) => setRows((x) => x.map((y, j) => (j === i ? { ...y, ticked: v } : y)))} aria-label={`Add ${r.name}`} />
                    <span className={styles.reviewName}>
                      <input className={styles.box} value={r.name} aria-label="Room name" maxLength={60} onChange={(e) => { const v = e.target.value; setRows((x) => x.map((y, j) => (j === i ? { ...y, name: v } : y))) }} />
                      {/* on a phone the size and the note stay on one line under the name */}
                      <small className={styles.reviewInline}>{sizeOf(r)}{r.note ? ` · ${r.note}` : ''}</small>
                    </span>
                    {/* (Dane, 2026-11-06) the room's size in its own column at a desk */}
                    <span className={styles.reviewSize}>{sizeOf(r)}</span>
                    {/* (Dane, 2026-11-06) what we found about the room — its own column at a desk; on a phone it stays on the size's line */}
                    <span className={styles.reviewWhy}>{r.note ?? ''}</span>
                    <span className={styles.reviewFig}>{r.floorM2 !== null ? `${figure(r.floorM2, unit)} ${UNIT_LABEL[unit]}` : '—'}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.reviewNote}>Rooms without a height of their own use the usual {ceilingText(state.ceilingMm)} for their walls, less doors and windows. You can change it under the table.</p>
            </>
          )}
      </div>
    </Dialog>
  )
}
