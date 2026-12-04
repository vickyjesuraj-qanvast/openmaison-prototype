import type { CSSProperties } from 'react'
import { Bone } from '@/components/shell/skeleton'
import { Line, Slot, cycle } from '@/components/shell/ghost-kit'
import styles from './workload.module.css'

/**
 * (REG-708, gaps build I) The Workload view's ghost — its own layout on its own classes: the caption with Set capacity and Insights, then the
 * card of people, each the avatar over the name and the role, the bar of slots and the state chip over the count. Drawn by the listing's
 * ghost (components/projects/projects-ghost.tsx) when the address says `?view=workload`.
 */
export function WorkloadGhost({ lead = false }: { /** (the Projects polish 2026-11-26) the Members · Contractors switch first in the caption's row, as the page */ lead?: boolean } = {}) {
  return (
    <div className={styles.view} aria-hidden>
      {/* (the consistency round 2026-11-25, REG-6360 · 6361) Set capacity alone — the body's Reports went (the header's stays); the role alone under a name */}
      <div className={styles.caption}>{lead ? <Slot kind="btn" w={204} /> : null}<Line w={360} lh={20} h={10} /><span className={styles.captionActions}><Slot kind="btn" w={132} /></span></div>
      <div className={styles.card}>
        {[3, 2, 4, 1, 2].map((n, i) => (
          <div key={i} className={styles.row}>
            <span className={styles.who}><Bone w={36} h={36} r="50%" /><span className={styles.whoText}><Line w={cycle([96, 72, 88], i)} lh={20} h={12} /><Line w={cycle([60, 52, 64], i)} lh={16} h={10} /></span></span>
            <span className={styles.bar} data-people="" style={{ '--slots': 4 } as CSSProperties}>
              {Array.from({ length: 4 }, (_, k) => (k < n ? <span key={k} className={styles.ghostBlock} data-ghost-block=""><Bone w="100%" h={36} r="var(--om-radius-1)" /></span> : <span key={k} className={styles.slot} />))}
            </span>
            <span className={styles.state}><Slot kind="chip" w={104} /><Line w={72} lh={16} h={10} /></span>
          </div>
        ))}
      </div>
      <div className={styles.key}><Line w={420} lh={20} h={10} /></div>
    </div>
  )
}
