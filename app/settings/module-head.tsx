'use client'

import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { useHere } from '@/components/om/use-here'
import { ReadOnlyNote } from '@/components/company/read-only-note'
import { leaveThen } from '@/components/company/leave-guard'
import { withFrom } from '@/lib/nav'
import styles from './settings.module.css'
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382) a door only where it opens

/**
 * (pending modules S46C · M2 — his "fix everything" 2026-10-19 after the findability audit, findings N-3 · L-6) 1.0's Settings was each
 * member's own page (profile, signature, notifications); 2.0's Settings is the studio's rules and 1.0's page is Your profile. Every module's head
 * says where a member's own settings are, in the *Kept in Company:* grammar — the words, then the door — for every role, with the way back here.
 * INVENTED COPY (logged REG-S46C.1): "Your own details, signature and notifications:".
 * (the restore 2026-10-31, R-292) back under each module's title, where S46C put it — the calm build had moved it to a *Related:* line at the
 * module's end.
 */
export const YOURS_LINE = { words: 'Your own details, signature and notifications:', label: 'Your profile', icon: 'person' } as const

/**
 * (REG-645, settings parity Q-01 · Q-08) A Settings module's head: its title, what it applies to, one line when the viewer may only
 * read it, and the Company pages that hold the module's records — the rules live here, the records there, nothing kept twice.
 * (S46C · M2) …and the line that points a member to their own settings, Your profile.
 * (the restore 2026-10-31, R-292 · R-293 · R-295) the title shows again, and the *Kept in Company:* doors and the Your profile line are back
 * under it — the calm build's one *Related:* line at the module's end, which held them, is gone (it would say every door twice).
 * (the calm UI build 2026-10-27, 5-05) `after`: a door that belongs to the head — Notifications' *Sent messages* — kept.
 */
export function ModuleHead({ id, title, help, readOnly = false, links = [], kept = 'Company', after }: {
  id: string
  title: string
  help: string
  readOnly?: boolean
  links?: { label: string; icon: string; href: string }[]
  /** (gaps build F1) where the links' records are kept — Company, or Finance for Settings › Finance */
  kept?: string
  /** (the calm UI build, 5-05) one door that belongs to the head — Notifications' *Sent messages* (its card is the module's last) */
  after?: ReactNode
}) {
  const router = useRouter()
  const here = useHere(usePathname(), [])   // the module as it is open (`?section=`, its own `?from=`) — Your profile's Back returns here
  /* (the consistency round 2026-11-25 — REG-6382, A2-02) the *Kept in Company:* doors a member opens — a studio that keeps Company off a role's
     menu drops them, and the line with them when none is left (it would lead only to the gate) */
  const opens = useOpens()
  const doors = links.filter((l) => opens(l.href))
  return (
    <div className={styles.sectionHead}>
      <h2 id={id} className={styles.sectionTitle}>{title}</h2>
      <p className={styles.sectionHelp}>{help}</p>
      {after}
      {readOnly ? <ReadOnlyNote /> : null}
      {doors.length ? (
        <div className={styles.moduleLinks} data-testid="module-links">
          <span className={styles.settingHelp}>Kept in {kept}:</span>
          {doors.map((l) => <Button key={l.href} appearance="text" iconStart={<Icon name={l.icon} size={18} />} onPress={() => leaveThen(() => router.push(l.href))}>{l.label}</Button>)}
        </div>
      ) : null}
      <div className={styles.moduleLinks} data-testid="module-yours">
        <span className={styles.settingHelp}>{YOURS_LINE.words}</span>
        <Button appearance="text" iconStart={<Icon name={YOURS_LINE.icon} size={18} />} onPress={() => leaveThen(() => router.push(withFrom('/profile', here)))}>{YOURS_LINE.label}</Button>
      </div>
    </div>
  )
}
