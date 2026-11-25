import type { BrandKit } from '@/lib/templates/model'
import { LinkNotice } from './link-notice'
import type { LinkClosure } from '@/lib/quotes/confirm'
import styles from './signing-page.module.css'
import { StudioMarkTile } from '@/components/portal/studio-mark-tile'   // (the consistency round 2026-11-25 — REG-6388) the studio's mark, one piece

/**
 * (sweep S2 #14) A signing link whose contract was deleted for good: the studio's letterhead bar and the house notice that the link no
 * longer works — Next's bare 404 was all a client saw. No document, nothing about the lead.
 */
/* (Quotes on the move, K4 — A-23) `phone` — the studio's number on record: the notice then carries "Message {studio}" (the quote links pass it). */
/* (UAT round 2026-11-01, rows 514 · 515) `closed` — a quote's confirmation link closed because another quote on the lead was confirmed or signed:
   the same letterhead bar, the closed notice in place of "no longer active". */
export function LinkGone({ studio, brand, phone = null, closed = null }: { studio: string; brand: BrandKit; phone?: string | null; closed?: Pick<LinkClosure, 'word'> | null }) {
  return (
    <div className={styles.page} data-testid="signing-page" data-state={closed ? 'closed' : 'inactive'}>
      <header className={styles.top}>
        <span className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {brand.logo ? <img className={styles.logo} src={brand.logo} alt="" /> : <StudioMarkTile name={studio} size={28} testId="studio-mark" />}
          <span className={styles.studio}>{studio}</span>
        </span>
      </header>
      <LinkNotice state={closed ? 'closed' : 'inactive'} studio={studio} contact={phone ? { phone } : null} closed={closed} what="quote" />
    </div>
  )
}
