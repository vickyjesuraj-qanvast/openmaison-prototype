import { Bone, GhostSheet } from '@/components/shell/skeleton'
import { GhostField, Line, Slot, Words, cycle } from '@/components/shell/ghost-kit'
import { EditorHeadGhost } from '@/components/shell/editor-head-ghost'
import page from '@/components/contracts/editor/contract-editor.module.css'
import lib from '../editors/library-editor.module.css'
import styles from './schedules.module.css'

/**
 * (REG-708, Projects round 2) The schedule template editor's ghost — its own layout, on its own classes: the editor header (Done, ⋮, close),
 * (C-123) the name in the header, the Milestones card in its own words and its rows (name · days · after the one before · the switch · delete),
 * then the preview's bars. `loading.tsx` and the editor's PageReveal draw this one.
 */
export function ScheduleTemplateGhost() {
  return (
    <GhostSheet label="Loading the template">
      <div className={page.page}>
        {/* (the restore 2026-10-31) the header's tags are back — (the close-out round 2026-10-31, C-123) the name and its
            pencil are the header's; no name row under it */}
        <EditorHeadGhost crumb={170} title={204} chips={[88]} />   {/* (the restore 2026-10-31, R-232) the milestone count's tag again */}
        <div className={lib.body}>
          <div className={lib.card}>
            <div className={lib.cardHead}><Words className={lib.cardTitle}>Milestones</Words><Words className={lib.cardHelp}>Gap = days between one milestone and the next. Use a minus number to overlap.</Words></div>
            <div className={lib.cardBody}>
              <div className={styles.items}>
                <span />{['Milestone', 'Days', 'Gap (days)', 'Client confirms'].map((h) => <Words key={h} className={styles.head}>{h}</Words>)}<span />
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={styles.row}>
                    <Bone w={8} h={12} /><GhostField size="s" /><GhostField size="s" />{i === 0 ? <Line w={72} lh={20} h={12} /> : <GhostField size="s" />}<Slot kind="switch" /><Slot kind="icon" />
                  </div>
                ))}
              </div>
              <Slot kind="btn" w={140} />
              <div className={styles.preview}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={styles.previewRow}><Line w={cycle([140, 120, 150, 110], i)} lh={20} h={10} /><Bone w="100%" h={8} r={4} /></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </GhostSheet>
  )
}
