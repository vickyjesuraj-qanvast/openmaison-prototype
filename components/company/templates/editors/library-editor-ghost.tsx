import { GhostSheet, Bone } from '@/components/shell/skeleton'
import { GhostField, Line, Slot, Words, cycle } from '@/components/shell/ghost-kit'
import { EditorHeadGhost } from '@/components/shell/editor-head-ghost'
import page from '@/components/contracts/editor/contract-editor.module.css'
import styles from './library-editor.module.css'
import { wordsFor } from '@/lib/menu/model'

/**
 * (REG-708) The template libraries' editors' ghost — Tasks, T&Cs & Notes, Payments — which drew the quote editor's (its tab strip and
 * General Info card): the editor header (the name and its pencil, Done, the kebab, close — C-123: no name row under it), then the one centred
 * card in its own words — Steps (its two Keep switches first), Text or Payments — and its rows, on the editors' own classes
 * (the steps grid, the milestones grid), so a phone reflows them as it reflows the page. `loading.tsx` and the editor's PageReveal draw
 * the same one.
 */
const CARD = {
  tasks: { title: 'Steps', get help() { return `Use Template adds these to a lead as open ${wordsFor('todo').many}, in this order.` } },   // (Call it…, REG-5469) read when drawn
  terms: { title: 'Text', help: 'Tokens fill in from the quote when a studio adds this to one.' },
  payments: { title: 'Payments', help: 'Shares of the quote’s total. The first is due on signing; the rest are estimated across the renovation.' },
} as const

export function LibraryEditorGhost({ kind }: { kind: keyof typeof CARD }) {
  const c = CARD[kind]
  return (
    <GhostSheet label="Loading the template">
      <div className={page.page}>
        {/* (the restore 2026-10-31) the headers' tags are back, as before the calm build. (the close-out round
            2026-10-31, C-123 · 4-17) the name is the header's, its pencil after it (+24); no name row under the header */}
        <EditorHeadGhost crumb={170} title={kind === 'terms' ? 324 : 134} chips={kind === 'tasks' ? [49, 89] : kind === 'terms' ? [140, 111] : [84, 88]} />   {/* (the restore 2026-10-31, R-231 · R-232) the tags again */}
        <div className={styles.body}>
          <div className={styles.card}>
            <div className={styles.cardHead}><Words className={styles.cardTitle}>{c.title}</Words><Words className={styles.cardHelp}>{c.help}</Words></div>
            <div className={kind === 'terms' ? `${styles.cardBody} ${styles.textEditor}` : styles.cardBody}>
              {kind === 'tasks' ? (
                <>
                  {/* (C-123) the two Keep switches lead the steps */}
                  <div className={styles.switches}>{['Keep team members', 'Keep descriptions'].map((label) => <span key={label} className={styles.switchRow}><Words>{label}</Words><Slot kind="switch" /></span>)}</div>
                  <ol className={styles.steps}>
                    {[0, 1].map((i) => (
                      <li key={i} className={styles.step}>
                        <span className={styles.handle}><Bone w={12} h={16} /></span>
                        <span className={styles.stepNo}><Bone w={8} h={12} /></span>
                        <span className={styles.stepFields}><GhostField size="s" /><GhostField size="s" /></span>
                        <GhostField size="s" />
                        <Slot kind="btn" w={100} />
                        <Slot kind="btn" w={70} />
                        <Slot kind="icon" />
                      </li>
                    ))}
                  </ol>
                  <Slot kind="btn" w={120} />
                </>
              ) : kind === 'terms' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24 }}>
                  {/* (pending modules S29) the toolbar's end: Write with AI · Insert a field */}
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{[16, 16, 16, 16, 40, 60, 16].map((w, i) => <Bone key={i} w={w} h={16} />)}<span style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}><Slot kind="btn" w={124} /><Slot kind="btn" w={110} /></span></div>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <Line key={i} w={cycle(['36%', '22%', '100%', '84%', '26%', '100%', '62%', '30%', '96%'], i)} lh={20} h={10} />)}
                </div>
              ) : (
                <>
                  <div className={styles.bar}><Bone w="100%" h={12} r={6} /></div>
                  <div className={styles.milestones}>
                    <span />{['Payment', 'Description', 'Share', 'Due'].map((h) => <Words key={h} className={styles.mHead}>{h}</Words>)}<span />
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={styles.mRow}>
                        <Bone w={8} h={12} /><GhostField size="s" /><GhostField size="s" /><GhostField size="s" /><Line w={cycle([80, 60, 60], i)} lh={20} h={12} /><Slot kind="icon" />
                      </div>
                    ))}
                  </div>
                  <Slot kind="btn" w={128} />
                </>
              )}
            </div>
          </div>
          {/* (UAT round 2026-11-01, row 414) the payment schedule's second card — When it's used: its switch and its line */}
          {kind === 'payments' ? (
            <div className={styles.card}>
              <div className={styles.cardHead}><Words className={styles.cardTitle}>When it’s used</Words><Words className={styles.cardHelp}>Picked by the quote’s total</Words></div>
              <div className={styles.cardBody}>
                <span className={styles.switchRow}><Slot kind="switch" /><Words>Use it for quotes under an amount</Words></span>
                <Words className={styles.note}>Not used on its own — a quote takes it when someone picks it.</Words>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </GhostSheet>
  )
}
