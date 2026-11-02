'use client'

import { Icon } from '@/components/om/icon'
import { countersignedBy, countersignsNext, type PaperCountersign } from '@/lib/contracts/countersign'
import styles from './countersign-line.module.css'

/**
 * (UAT round 2026-11-01, rows 621 · 623 — the proposal's drawing of the client's page) Under the client's "Signed": while the studio's
 * countersign waits, "Demo Studio countersigns next and sends you the signed copy."; once done, "Countersigned by Michelle · 13 Aug ’26" — the
 * copy saved from the page is then the countersigned one. Nothing when the studio signs before (as always). The signing page, the set's page,
 * the confirmation page and the phone's Signed card share it.
 */
export function CountersignLine({ cs }: { cs: PaperCountersign | null | undefined }) {
  if (!cs) return null
  return (
    <p className={styles.line} data-testid="countersign-line" data-state={cs.state}>
      <span className={styles.icon} aria-hidden><Icon name={cs.state === 'done' ? 'check_circle' : 'radio_button_unchecked'} size={20} weight={300} /></span>
      <span>{cs.state === 'done' ? countersignedBy(cs.name, cs.at) : countersignsNext(cs.studio)}</span>
    </p>
  )
}
