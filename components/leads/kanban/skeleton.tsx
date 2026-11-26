'use client'

import shell from '@/components/shell/skeleton.module.css'
import { Bone, GhostSheet } from '@/components/shell/skeleton'
import { INACTIVE_STAGES } from '@/lib/leads/enums'
import { useJourney } from '@/components/leads/journey-context'   // (lead stages 2026-11-04 — REG-5008) the board's columns, as the page draws them
import { stageChipWidth } from '@/lib/leads/stage-chip'   // (Vicky's fixes 2026-11-26, F4) a head's chip as wide as the page's
import styles from './skeleton.module.css'

/* Deterministic card counts / name widths per column so the bones read as a board, not a grid. */
const CARDS: Record<string, number[]> = {
  New: [128, 96, 148], Contacted: [112, 136], Met: [104, 120, 156], 'Quote Sent': [140], Won: [96, 128],
  'On Hold': [120], Lost: [104, 88],
}
/* (Vicky's fixes 2026-11-26, F4) a column's head is the stage chip now (board.tsx): its bone is the chip — 20 tall, as wide as its capitals
   (lib/leads/stage-chip.ts), a studio's stage too; past the head's room (320 less its 16 + 16 and the count) the chip takes two lines, as the page's */
const HEAD_CHIP_ROOM = 256
const headChip = (stage: string) => { const w = stageChipWidth(stage); return w > HEAD_CHIP_ROOM ? { w: HEAD_CHIP_ROOM, h: 32 } : { w, h: 20 } }

/**
 * Leads listing — kanban variant (779:19733 / 779:24866): the same header + toolbar bones as `LeadsSkeleton`, then the
 * board's rails and 320px columns (52px head, 288px card bones) so `PageReveal`'s crossfade lands columns over columns
 * (page-checklist › Load & refresh, REG-74). Picked by the workspace when the view is kanban (REG-197); `loading.tsx`
 * has no search params, so the streaming phase still shows the table ghost.
 */
export function KanbanSkeleton() {
  const { stages: journey } = useJourney()
  const bands: { tone: 'green' | 'yellow'; stages: readonly string[] }[] = [
    { tone: 'green', stages: journey },
    { tone: 'yellow', stages: INACTIVE_STAGES },
  ]
  return (
    <GhostSheet label="Loading leads" l1>
      <div className={shell.header}>
        <Bone w={72} h={28} />
        <div className={shell.headerActions}>
          <Bone w={116} h={36} r="var(--om-radius-1)" />
          <Bone w={126} h={36} r="var(--om-radius-1)" />
          <Bone w={36} h={36} r="var(--om-radius-1)" />
        </div>
      </div>
      <div className={styles.content}>
        <div className={shell.toolbar}>
          <Bone w={145} h={36} r="var(--om-radius-1)" />   {/* (round 9 2026-11-24 — lane PL) the pill as it reads, "All leads · 50" (the table ghost's width; it drew 132) */}
          <div className={shell.toolbarRight}>
            <Bone w={280} h={36} r="var(--om-radius-1)" />
            <Bone w={36} h={36} r="var(--om-radius-1)" />
            <Bone w={36} h={36} r="var(--om-radius-1)" />   {/* (parity P-26, B-17) Column settings (`tune`) — the board's row shows it too */}
            <Bone w={72} h={36} r="var(--om-radius-1)" />
          </div>
        </div>
        <div className={styles.board}>
          {bands.map((band) => (
            <div key={band.tone} className={styles.band}>
              <span className={styles.rail} data-tone={band.tone} />
              {band.stages.map((stage) => (
                <div key={stage} className={styles.column} data-tone={band.tone}>
                  <div className={styles.colHead}><Bone w={headChip(stage).w} h={headChip(stage).h} r="var(--om-radius-1)" /><Bone w={18} h={12} /></div>
                  <div className={styles.colBody}>
                    {(CARDS[stage] ?? [112]).map((w, i) => (   /* (lead stages) a studio's own column: one card's bone */
                      <div key={i} className={styles.card}>
                        {/* (UX audit L3) the head's date reads "Updated 2d ago" now — its bone is that wide */}
                        <div className={styles.cardHead}><Bone w={w} h={16} /><Bone w={96} h={12} /></div>
                        <Bone w={240} h={12} />   {/* (UX audit L3) the meta line runs on to "· 9d in New" */}
                        <Bone w="100%" h={36} r="var(--om-radius-1)" />
                        <span className={styles.divider} />
                        {/* (leads on the move, P-06 · A-15) a touch tablet's foot leads with the stage pill */}
                        <span className={styles.foot}><span className={styles.touchPill}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 36 }}><Bone w={headChip(stage).w} h={headChip(stage).h} r="var(--om-radius-1)" /><Bone w={20} h={20} r="var(--om-radius-1)" /></span></span><span className={shell.avatars}><Bone w={24} h={24} r="50%" /><Bone w={24} h={24} r="50%" /></span></span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </GhostSheet>
  )
}
