import { Line, Words } from '@/components/shell/ghost-kit'
import { GhostLines } from '@/components/hangouts/ghost-lines'
import { Bone } from '@/components/shell/skeleton'
import styles from './designer-card.module.css'

/**
 * (REG-708; pending modules S27) A member's public card as a ghost — on the card's own classes, so a page that draws one (a studio's Hangout
 * page, a homeowner's own page, the Public profile's preview) holds its place the same in its loader and its reveal: the face, the name, the
 * title and years, the known-for chips, the line about them, when they are at the tables (`when`), their work's tiles. Data is bars; "Their
 * work" is the card's own word.
 */
export function DesignerCardGhost({ when = false, compact = false, words, work = true }: { when?: boolean; compact?: boolean
  /** (round 6 2026-11-22 — pm2-s27) the card's own lines when the page's layout seeded them (a homeowner's own Hangout page): each set in the card's
      class as `Words`, so it wraps where the page's does — whoever meets them, at every width. A line the seed leaves out (null) is not on the page. */
  words?: { name: string | null; role: string | null; known: string | null; bio: string | null }
  /** their work's strip — false when the page draws none (no work, or a compact card) */
  work?: boolean }) {
  return (
    <div className={styles.card} aria-hidden>
      <div className={styles.top}>
        <span className={styles.faceGhost}><Bone w={56} h={56} r="50%" /></span>
        <span className={styles.who}>
          {words?.name ? <Words as="h3" className={styles.name}>{words.name}</Words> : <Line w={96} lh={24} h={14} className={styles.name} />}
          {words?.role ? <Words className={styles.title}>{words.role}</Words> : <Line w={220} lh={16} h={10} className={styles.title} />}
          {words ? (words.known ? <Words className={styles.known}>{words.known}</Words> : null)
            : <GhostLines className={`${styles.known} ${styles.ghostLines}`} lh={16} h={10} lines={['70%', ['45%', 'phone']]} />}   {/* (the calm UI build 2026-10-27 — 5-24) the known-for line — (closing regression, a bug fix) two lines on a phone, as the page's wraps */}
        </span>
      </div>
      {compact ? null : words ? (words.bio ? <Words as="p" className={styles.bio}>{words.bio}</Words> : null) : <GhostLines className={`${styles.bio} ${styles.ghostLines}`} lines={['88%', ['40%', 'phone']]} />}
      {when ? <p className={styles.when}><span className={styles.whenGlyph}><Bone w={16} h={16} r={4} /></span><Line w={260} lh={16} h={10} /></p> : null}
      {compact || !work ? null : (
        <>
          <Words as="h3" className={styles.workHead}>Their work</Words>
          <div className={styles.strip}>
            <span className={styles.tile}><span className={styles.pic} /><GhostLines className={`${styles.tileName} ${styles.ghostLines}`} lines={['90%', '60%']} /><Line w="80%" lh={16} h={10} className={styles.tileFacts} /></span>
          </div>
        </>
      )}
    </div>
  )
}
