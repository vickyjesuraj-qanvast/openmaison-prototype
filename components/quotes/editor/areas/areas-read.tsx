'use client'

import { HomeRooms } from '@/components/leads/detail/home-rooms'
import { homeLine, type HomeAreas } from '@/lib/areas/model'
import { SectionCard } from '../section-card'
import { LockLine, useQuoteLock } from '../items/lock-context'
import styles from './areas-read.module.css'

/**
 * (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) Measurements for a member who reads the quote only because it waits on their answer: the home's rooms and measures
 * as the lead's page shows them (`HomeRooms`), under the lock's one line — the rooms are the lead's, and the lead isn't theirs to change. Every write of
 * the section refuses on the server (app/leads/areas-actions.ts `gate`), so the working table isn't offered.
 */
export function AreasRead({ home, open, onToggle }: { home: HomeAreas; open: boolean; onToggle: () => void }) {
  const lock = useQuoteLock()
  const note = home.rooms.length ? homeLine(home.rooms) : 'No rooms yet'
  return (
    <SectionCard id="section-areas" title="Measurements" open={open} onToggle={onToggle} note={open ? null : note}>
      <div className={styles.body} data-testid="areas-read">
        {lock ? <LockLine lock={lock} what="details" /> : null}
        {home.rooms.length ? <HomeRooms home={home} where={false} /> : <p className={styles.none}>No rooms yet</p>}
      </div>
    </SectionCard>
  )
}
