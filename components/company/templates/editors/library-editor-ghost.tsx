import { GhostSheet, Bone } from '@/components/shell/skeleton'
import { GhostField, Line, Slot, Words, cycle } from '@/components/shell/ghost-kit'
import { EditorHeadGhost } from '@/components/shell/editor-head-ghost'
import page from '@/components/contracts/editor/contract-editor.module.css'
import styles from './library-editor.module.css'
import ed from './task-template-editor.module.css'
import tt from '@/components/leads/tasks/tasks-table.module.css'
import tc from '@/components/leads/tasks/task-card.module.css'
import { wordsFor } from '@/lib/menu/model'

/**
 * (REG-708) The template libraries' editors' ghost — Tasks, T&Cs & Notes, Payments — which drew the quote editor's (its tab strip and
 * General Info card): the editor header (the name and its pencil, Done, the kebab, close — C-123: no name row under it), then the one centred
 * card in its own words — Steps (its two Keep switches first), Text or Payments — and its rows, on the editors' own classes
 * (the steps grid, the milestones grid), so a phone reflows them as it reflows the page. `loading.tsx` and the editor's PageReveal draw
 * the same one.
 */
const CARD = {
  /* (the to-do consistency round 2026-11-20) the page's own words: "To-dos" and its count, "From a template adds these…" (it said "Steps" and
     "Use Template adds these…") — read when drawn, in the studio's word (Call it…, REG-5469) */
  tasks: { get title() { return wordsFor('todo').Many }, get help() { return `From a template adds these to a lead or a project as open ${wordsFor('todo').many}, in this order.` } },
  terms: { title: 'Text', help: 'Tokens fill in from the quote when a studio adds this to one.' },
  payments: { title: 'Payments', help: 'Shares of the quote’s total. The first is due on signing; the rest are estimated across the renovation.' },
} as const

/**
 * (the to-do consistency round 2026-11-20 — #1) The to-do template's card as the page draws it (task-template-editor.tsx, on its classes): the
 * head ("To-dos" and its count, the help line), the Keep line, then at a desk the list's head and its rows — the quiet ring, the title, faces,
 * the due's words, the tags — and its "+ New to-do" foot; on a phone the to-do cards (the handle, the name, the due line). Rows, not boxes.
 */
const TITLE_W = [212, 168, 190]
function TasksCard() {
  const T = wordsFor('todo')
  return (
    <div className={`${styles.card} ${ed.board}`}>
      <div className={`${styles.cardHead} ${ed.head}`}><span className={styles.cardTitle}><Words>{T.Many}</Words><Bone w={4} h={4} className={ed.countDot} /><Bone w={8} h={12} className={ed.countAfterDot} /></span><Words className={styles.cardHelp}>{CARD.tasks.help}</Words></div>
      <div className={ed.keeps}>{['Keep team members', 'Keep descriptions'].map((label) => <span key={label} className={ed.keep}><Words>{label}</Words><Slot kind="switch" /></span>)}</div>
      <div className={`${ed.table} ${ed.ghostDesk}`}>
        <div className={tt.head}>
          <span className={`${tt.hCell} ${ed.cLead}`} />
          {[[T.One, ed.cTitle], ['Members', ed.cMembers], ['Due', ed.cDue], ['Tags', ed.cTags]].map(([h, c]) => <span key={h} className={`${tt.hCell} ${c}`}><Words className={tt.hLabel}>{h!}</Words></span>)}
          <span className={`${tt.hCell} ${tt.hActions}`} />
        </div>
        {TITLE_W.map((w, i) => (
          <div key={i} className={tt.row}>
            <span className={`${tt.cell} ${ed.cLead}`}><span className={ed.ghostCircle} /></span>
            <span className={`${tt.cell} ${ed.cTitle}`}><Line w={w} /></span>
            <span className={`${tt.cell} ${ed.cMembers}`}><Slot kind="avatar" /></span>
            <span className={`${tt.cell} ${ed.cDue}`}><Line w={cycle([64, 76, 70], i)} /></span>
            <span className={`${tt.cell} ${ed.cTags}`} />
          </div>
        ))}
      </div>
      <div className={`${tt.foot} ${ed.ghostDesk}`}><Words>{`+ New ${T.one}`}</Words></div>
      <div className={`${ed.phoneBody} ${ed.ghostPhone}`}>
        <div className={ed.list}>
          {TITLE_W.map((w, i) => (
            <div key={i} className={tc.card}>
              <span className={tc.ghostRing}><Bone w={12} h={16} /></span>
              <span className={tc.body}><Line w={Math.round(w * 0.9)} lh={24} h={14} /><Line w={cycle([86, 98, 92], i)} lh={28} h={12} /></span>
              <span className={tc.menu}><Bone w={4} h={16} /></span>
            </div>
          ))}
        </div>
        <div className={ed.phoneFoot}><Words>{`+ New ${T.one}`}</Words></div>
      </div>
    </div>
  )
}

export function LibraryEditorGhost({ kind }: { kind: keyof typeof CARD }) {
  const c = CARD[kind]
  return (
    <GhostSheet label="Loading the template">
      <div className={page.page}>
        {/* (the restore 2026-10-31) the headers' tags are back, as before the calm build. (the close-out round
            2026-10-31, C-123 · 4-17) the name is the header's, its pencil after it (+24); no name row under the header */}
        <EditorHeadGhost crumb={170} title={kind === 'terms' ? 324 : 134} chips={kind === 'tasks' ? [57, 89] : kind === 'terms' ? [140, 111] : [84, 88]} />   {/* (the restore 2026-10-31, R-231 · R-232) the tags again */}
        <div className={kind === 'tasks' ? `${styles.body} ${ed.body}` : styles.body}>   {/* (REG-5660) the to-do template at the page's width */}
          {kind === 'tasks' ? <TasksCard /> : (
          <div className={styles.card}>
            <div className={styles.cardHead}><Words className={styles.cardTitle}>{c.title}</Words><Words className={styles.cardHelp}>{c.help}</Words></div>
            <div className={kind === 'terms' ? `${styles.cardBody} ${styles.textEditor}` : styles.cardBody}>
              {kind === 'terms' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24 }}>
                  {/* (pending modules S29) the toolbar's end: Write with AI · Insert a field */}
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'nowrap', overflow: 'hidden' }}>{[16, 16, 16, 16, 40, 60, 16].map((w, i) => <Bone key={i} w={w} h={16} />)}<span style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}><Slot kind="btn" w={124} /><Slot kind="btn" w={110} /></span></div>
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
          )}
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
