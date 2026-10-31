'use client'

import { useState, type ReactNode } from 'react'
import { Drawer } from '@/components/om/drawer'
import { useMediaQuery } from '@/lib/breakpoint'
import styles from './visualizer-home.module.css'

/** The member's "Dismiss" on the intro card (per browser). */
export const INTRO_PREF = 'om.viz.introHidden'

/** The three steps, as the intro card says them (REG-673) — on the card, and in How it works' Drawer once the card is dismissed. `t` sets a
    ghost's words as text-shaped bones. */
function Steps({ t = (w) => w, testId }: { t?: (words: ReactNode) => ReactNode; testId?: string }) {
  const touch = useMediaQuery('(hover: none)')
  return (
    <ol className={styles.steps} data-testid={testId}>
      <li><span className={styles.stepN}>1</span><span>{t(<><b>Add a room photo</b> — a site photo, a 3D view or a sketch. Its surfaces and furniture are marked for you.</>)}</span></li>
      <li><span className={styles.stepN}>2</span><span>{t(<><b>{touch ? 'Tap' : 'Click'} a surface, pick a finish</b> — laminates, paints, flooring and your studio’s own materials. Or restyle the whole room.</>)}</span></li>
      <li><span className={styles.stepN}>3</span><span>{t(<><b>Generate and share</b> — compare before and after, then send the client a link they can pick from.</>)}</span></li>
    </ol>
  )
}
export function VisualizerSteps() { return <Steps testId="viz-how-steps" /> }

/**
 * The landing's intro card (REG-673, Quote X-Ray's) — what the tool does, in three steps, until the member dismisses it. (verify round 1, F166)
 * The page and its ghost draw the SAME card: in the ghost its words are text-shaped bones (the type set, the ink gone), so the card is as tall
 * as the page's at every width — seven lines at 768 included — and nothing below it jumps when the page lands.
 * (the restore 2026-10-31, R-336) Back above the gallery on every visit until dismissed, as before the calm UI build; once dismissed, the calm
 * build's one line with How it works (`VisualizerIntro`) stays, so the steps are still one press away.
 */
export function VisualizerIntroCard({ ghost = false, hasDesigns, dismiss }: { ghost?: boolean; hasDesigns: boolean; dismiss?: ReactNode }) {
  const t = (words: ReactNode) => (ghost ? <span className={styles.gText}>{words}</span> : words)
  return (
    <section className={styles.intro} aria-label={ghost ? undefined : 'What the AI Visualizer does'} aria-hidden={ghost || undefined} data-ghost={ghost || undefined} data-has-designs={hasDesigns || undefined} data-testid={ghost ? undefined : 'viz-intro-card'}>
      <div className={styles.introText}>
        <span className={styles.introTitle}>{t(<>Turn a room photo into a finished design, in minutes — and show the client before a single tile is ordered.</>)}</span>
        <Steps t={t} />
      </div>
      {ghost ? <span className={styles.gDismiss} /> : dismiss}
    </section>
  )
}

/**
 * The landing's line once the intro card is dismissed (the calm UI build 2026-10-27, 6-10 · W-415): what the tool does, in one sentence under
 * the page's title, and a *How it works* text link that opens the three steps in the house Drawer. A studio's first visit has its own welcome
 * (REG-735). (verify round 1, F166) The page and its ghost draw the SAME line: in the ghost its words are text-shaped bones.
 */
export function VisualizerIntro({ ghost = false }: { ghost?: boolean }) {
  const [how, setHow] = useState(false)
  if (ghost) return (
    <section className={styles.introLine} aria-hidden data-ghost="">
      <span className={styles.gText}>Turn a room photo into a finished design.</span> <span className={styles.gText}>How it works</span>
    </section>
  )
  return (
    <>
      {/* the card's name stays the line's (a probe and a screen reader find "What the AI Visualizer does" here) */}
      <section className={styles.introLine} aria-label="What the AI Visualizer does" data-testid="viz-intro">
        <span>Turn a room photo into a finished design.</span>
        <button type="button" className={styles.howLink} aria-haspopup="dialog" aria-expanded={how} onClick={() => setHow(true)} data-testid="viz-how">How it works</button>
      </section>
      <Drawer open={how} onClose={() => setHow(false)} title="How the AI Visualizer works" label="How the AI Visualizer works">
        <div className={styles.howBody}>
          <span className={styles.howLead}>Show the client a finished room before a single tile is ordered.</span>
          <VisualizerSteps />
        </div>
      </Drawer>
    </>
  )
}
