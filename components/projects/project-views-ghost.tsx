import { Line, Slot } from '@/components/shell/ghost-kit'
import rail from '@/components/om/chip-rail.module.css'
import { groupOf } from '@/lib/projects/tabs'
import styles from './project-views.module.css'

/** A segment's desk width from its words: the label at ~7.4 a letter, 16 + 16 padding. */
const segW = (label: string) => Math.round(label.length * 7.4) + 32
/** The view pill's width from its words: ~7.8 a letter, its padding and ▾ 64. */
const pillW = (words: string) => Math.round(words.length * 7.8) + 64

/**
 * (REG-708 · simplify S-03) The view switch's ghost — the switch in the title's place, on the rail's own classes, (the calm UI build 2026-10-27,
 * 3-08) one 36 box as wide as the segments' words read (a count is data the ghost can't know). Server-safe: the route's loaders and the page's PageReveal draw it through the body ghosts'
 * `title` slot (components/projects/project-ghost.tsx, components/leads/detail/tab-ghosts.tsx).
 * (Projects on the move 2026-11-02, P-06) Under a finger up to 1024 the box is the switch's 44; on a phone a group of three or more views draws the
 * page's one pill ("View: Messages ▾", the house ScopePill's 36) instead. (the pending pass 2026-11-03) Two views took the pill too where their
 * switch didn't fit beside the tools — (the Projects polish 2026-11-26, D1) the page now measures them against the toolbar's whole row (the tools
 * wrap under the switch), so two views are the switch on every phone, and so is their ghost. (the follow-ups 2026-11-03 — REG-4720) Under a finger held upright
 * (and a phone held sideways from 768) three or more views draw the pill, as the page now does; two keep the switch (project-views.module.css).
 */
export function ProjectViewsGhost({ slug, opens, note = false }: { slug: string
  /** (the consistency round 2026-11-25, A2-07) the views the viewer's menu opens — the page's switch lists only those; none known, all */
  opens?: (slug: string) => boolean
  /** (the Projects polish 2026-11-26, D1) Compliance's grey note after the switch ("Executive Condo · 4 to do now") — the page's `note` */
  note?: boolean }) {
  const views = groupOf(slug).views.filter((v) => !opens || opens(v.slug))
  if (views.length < 2) return null
  const pill = views.length >= 3
  const current = views.find((v) => v.slug === slug)?.label ?? views[0]?.label ?? ''
  return (
    /* (the phone pass 2026-11-29 — REG-7326) To-dos' switch takes a phone's row across the screen, its tools on the line under it, as the page
       measures it (project-views.tsx `full`) — the one two-view group whose tools never fit beside it at a phone's width */
    <div className={styles.views} aria-hidden data-project-views="" data-full={slug === 'tasks' && !pill ? '' : undefined}>
      <div className={`${rail.wrap} ${styles.rail} ${styles.ghostSwitch}`} data-pill={pill || undefined}><div className={rail.rail}><div className={rail.track}>
        <Slot kind="btn" className={styles.ghostSeg} w={views.reduce((n, v) => n + segW(v.label), 0)} />
      </div></div></div>
      {/* (the pending pass 2026-11-03) the page draws the pill for two views too where their switch doesn't fit the row — on a phone below 430
          (project-views.module.css) */}
      {/* (the phone pass's call q19, Vicky 2026-12-01 — REG-7817) the pill's words as the page says them: the view alone on a phone, "View: …" on a
          touch tablet (project-views.module.css picks the width) */}
      {views.length >= 2 ? <span className={styles.ghostPill} data-two={pill ? undefined : ''} style={{ ['--ghost-pill-tab' as string]: `${pillW(`View: ${current}`)}px`, ['--ghost-pill-phone' as string]: `${pillW(current)}px` }}><Slot kind="btn" w="var(--ghost-pill-w)" /></span> : null}
      {note ? <span className={styles.note}><Line w={180} lh={20} h={12} /></span> : null}
    </div>
  )
}
