import { Slot } from '@/components/shell/ghost-kit'
import rail from '@/components/om/chip-rail.module.css'
import { groupOf } from '@/lib/projects/tabs'
import { Line } from '@/components/shell/ghost-kit'
import styles from './project-views.module.css'

/** A segment's desk width from its words: the label at ~7.4 a letter, 16 + 16 padding. */
const segW = (label: string) => Math.round(label.length * 7.4) + 32

/**
 * (REG-708 · simplify S-03) The view switch's ghost — the switch in the title's place, on the rail's own classes, (the calm UI build 2026-10-27,
 * 3-08) one 36 box as wide as the segments' words read (a count is data the ghost can't know). Server-safe: the route's loaders and the page's PageReveal draw it through the body ghosts'
 * `title` slot (components/projects/project-ghost.tsx, components/leads/detail/tab-ghosts.tsx).
 * (Projects on the move 2026-11-02, P-06) Under a finger up to 1024 the box is the switch's 44; on a phone a group of three or more views draws the
 * page's one pill ("View: Messages ▾", the house ScopePill's 36) instead. (the pending pass 2026-11-03) Two views take the pill too where their
 * switch doesn't fit the row — the page measures it; a server ghost can't, so it draws two views as the pill on a phone narrower than 430 (Tasks'
 * two: 201 in 162 at 390, 201 in 202 at 430) and as the switch from 430 to 767. (the follow-ups 2026-11-03 — REG-4720) Under a finger held upright
 * (and a phone held sideways from 768) three or more views draw the pill, as the page now does; two keep the switch (project-views.module.css).
 */
export function ProjectViewsGhost({ slug, opens }: { slug: string
  /** (the consistency round 2026-11-25, A2-07) the views the viewer's menu opens — the page's switch lists only those; none known, all */
  opens?: (slug: string) => boolean }) {
  const views = groupOf(slug).views.filter((v) => !opens || opens(v.slug))
  if (views.length < 2) return null
  const pill = views.length >= 3
  const current = views.find((v) => v.slug === slug)?.label ?? views[0]?.label ?? ''
  return (
    <div className={styles.views} aria-hidden>
      <div className={`${rail.wrap} ${styles.rail} ${styles.ghostSwitch}`} data-pill={pill || undefined}><div className={rail.rail}><div className={rail.track}>
        <Slot kind="btn" className={styles.ghostSeg} w={views.reduce((n, v) => n + segW(v.label), 0)} />
      </div></div></div>
      {/* (the pending pass 2026-11-03) the page draws the pill for two views too where their switch doesn't fit the row — on a phone below 430
          (project-views.module.css) */}
      {views.length >= 2 ? <span className={styles.ghostPill} data-two={pill ? undefined : ''}><Slot kind="btn" w={Math.round(`View: ${current}`.length * 7.8) + 64} /></span> : null}
    </div>
  )
}

/** (the consistency round 2026-11-25, A3-08) A view's toolbar title place on a project, now that the frame draws the switch above every view — empty
    (the page's `ProjectViews` slot), or Compliance's grey note as a line (`note`). */
export function ProjectViewsSlotGhost({ note = false }: { note?: boolean }) {
  return <div className={styles.views} aria-hidden>{note ? <span className={styles.note}><Line w={180} lh={20} h={12} /></span> : null}</div>
}
