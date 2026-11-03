import { Bone } from '@/components/shell/skeleton'
import { GhostTable, GhostTextButton, Line, Slot, Words, cycle } from '@/components/shell/ghost-kit'
import wl from '@/components/projects/workload/workload.module.css'
import styles from './contractors.module.css'   // the groups, the one-line rows (the simplify pass 2026-11-02)

/** (the simplify pass 2026-11-02) The common board: someone free and someone with room — the groups the ghost can't know, drawn in their own words. */
const GROUPS = [['Free this week', 4], ['Has room', 2]] as const

/**
 * (REG-708, S45B · H-UHD-2) The Workload view's Contractors as its ghost — its own layout on its own classes: the Members · Contractors chips
 * for whoever has both, the caption's tools (the count's InfoTip, Window, By contractor · By site and Vendors), then By contractor's groups or
 * the By site table. Drawn by the listing's ghost when the address (or this browser's last choice) says Contractors.
 * (the simplify pass 2026-11-02, REG-4600…) The four tiles and the caption's sentence are gone from the page, so from here: By contractor is two
 * groups — a head in its own words over the Members view's card of one-line rows (the mark, the name over the trades, the phrase, Assign, the
 * chevron), every row closed, as the page opens. (the "nothing removed" round) The band's head is on By contractor at every count, so the
 * ghost draws it (with one row); By site draws its line of the four figures over the table.
 */
export function ContractorsGhost({ chips, bySite }: { chips: boolean; bySite: boolean }) {
  return (
    <>
      {chips ? <Slot kind="btn" w={204} /> : null}   {/* (the calm UI build 2026-10-27, 3-08) the segmented Members · Contractors */}
      <div className={wl.view} aria-hidden>
        <div className={wl.caption}>
          <span className={wl.captionActions}><Slot kind="icon" /><Slot kind="pill" w={176} /><Slot kind="btn" w={196} /><GhostTextButton label="New contractor" icon /><GhostTextButton label="Vendors" icon /></span>   {/* (the pending calls build 2026-11-03, card v1-add-contractor) + New contractor before Vendors */}
        </div>
        {bySite ? (
          <>
          {/* (the "nothing removed" round) By site's line of the four figures, in the tiles' words */}
          <p className={styles.summary}>
            {['Free this week', 'Free within 7 days', 'Over capacity', 'No contractor yet'].map((l) => <span key={l} className={styles.figureLabel}><Words>{l}</Words> <Line w={8} lh={16} h={10} /></span>)}
          </p>
          <GhostTable head={56} row={64} rows={4} phone={{ card: 3 }} cols={[
            { basis: 240, grow: 1, head: 52, cell: (r) => [[176, 152, 196, 164][r % 4]!, 72] },
            { basis: 180, head: 84, cell: 112 },
            { basis: 170, head: 64, cell: { slot: 'chip', w: 96 } },
            { basis: 170, head: 64, cell: { slot: 'chip', w: 104 } },
            { basis: 170, head: 64, cell: 24 },
          ]} />
          </>
        ) : (
          <>
          <GapHead row />
          <div className={styles.groups}>
            {GROUPS.map(([label, n], g) => (
              <div key={label} className={styles.group}>
                <span className={styles.groupHead}><Words>{label}</Words><Line w={10} lh={24} h={14} /></span>
                <div className={wl.card}>
                  {Array.from({ length: n }, (_, i) => (
                    <div key={i} className={styles.crow}>
                      <div className={styles.crowLine}>
                        <span className={styles.crowMark}><Bone w={36} h={36} r="50%" /></span>
                        <span className={styles.crowWho}><Line w={cycle([168, 140, 112, 184], i + g)} lh={20} h={12} /><Line w={cycle([64, 80, 56, 148], i + g)} lh={16} h={10} /></span>
                        <span className={styles.crowPhrase}><Line w={g ? 152 : cycle([32, 32, 132, 32], i)} lh={20} h={12} /></span>
                        <span className={styles.crowAssign}><Line w={48} lh={20} h={12} /></span>
                        <span className={styles.crowToggle}><Slot kind="icon" /></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
    </>
  )
}

/** (the "nothing removed" round) The band of work with no contractor: its head is on By contractor at every count now, so the ghost draws it —
    with one row, the common case for a studio that marks contractors (By site's band is data, drawn by neither, as before). */
function GapHead({ row = false }: { row?: boolean }) {
  return (
    <div className={styles.gapCard}>
      <div className={styles.gapHead}><Words className={styles.gapTitle}>Starting with no contractor</Words><Line w={300} lh={16} h={10} /></div>
      {row ? (
        <div className={styles.gapRow}>
          <Bone w={36} h={36} r="50%" />
          <span className={styles.gapText}><Line w={72} lh={20} h={12} /><Line w={260} lh={16} h={10} /></span>
          <Slot kind="btn" w={140} />
        </div>
      ) : null}
    </div>
  )
}
