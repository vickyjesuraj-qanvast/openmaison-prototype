'use client'

import { useId, useRef, useState, type ReactNode } from 'react'
import { useEdgeFade } from '@/components/om/edge-fade'   // (the phone pass 2026-11-29 — REG-7201) the house rails' edge marks
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { useHere } from '@/components/om/use-here'
import { ReadOnlyNote } from '@/components/company/read-only-note'
import { leaveThen } from '@/components/company/leave-guard'
import { withFrom } from '@/lib/nav'
import { moduleLabel, moduleOfName } from '@/lib/settings/modules'   // (One Settings 2026-11-27) one name per module
import styles from './settings.module.css'
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382) a door only where it opens
import { FoldPress, firstSentence } from '@/components/om/phone-fold'   // (the phone pass 2026-11-29 — REG-7380) a phone's fold

/**
 * (pending modules S46C · M2 — his "fix everything" 2026-10-19 after the findability audit, findings N-3 · L-6) 1.0's Settings was each
 * member's own page (profile, signature, notifications); 2.0's Settings is the studio's rules and 1.0's page is Your profile. Every module's head
 * says where a member's own settings are, in the *Kept in Company:* grammar — the words, then the door — for every role, with the way back here.
 * INVENTED COPY (logged REG-S46C.1): "Your own details, signature and notifications:".
 * (the restore 2026-10-31, R-292) back under each module's title, where S46C put it — the calm build had moved it to a *Related:* line at the
 * module's end.
 */
export const YOURS_LINE = { words: 'Your own details, signature and notifications:', label: 'Your profile', icon: 'person' } as const
/** (One Settings 2026-11-27 — Vicky's mark C9, "as recommended") the module's doors to the rows that hold its records — "Kept in Company:" became
    "Related:" (invented copy, the word he marked). The ghost reads it too. */
export const RELATED_WORDS = 'Related:'
/** A module's one name (One Settings: "Quotes & pricing" → "Quote rules"), whichever of its names a head is handed; any other title as it is. */
const rowNameOf = (title: string) => { const m = moduleOfName(title); return m ? moduleLabel(m) : title }

/**
 * (REG-645, settings parity Q-01 · Q-08) A Settings module's head: its title, what it applies to, one line when the viewer may only
 * read it, and the Company pages that hold the module's records — the rules live here, the records there, nothing kept twice.
 * (S46C · M2) …and the line that points a member to their own settings, Your profile.
 * (the restore 2026-10-31, R-292 · R-293 · R-295) the title shows again, and the *Kept in Company:* doors and the Your profile line are back
 * under it — the calm build's one *Related:* line at the module's end, which held them, is gone (it would say every door twice).
 * (the calm UI build 2026-10-27, 5-05) `after`: a door that belongs to the head — Notifications' *Sent messages* — kept.
 */
export function ModuleHead({ id, title, help, readOnly = false, links = [], after, yoursHash }: {
  id: string
  title: string
  help: string
  readOnly?: boolean
  links?: { label: string; icon: string; href: string; tip?: string }[]
  /** (gaps build F1) where the links' records were kept. (One Settings 2026-11-27 — C9) no longer drawn: the line reads *Related:* — the links
      are rows of the same list now; kept so no caller breaks */
  kept?: string
  /** (the calm UI build, 5-05) one door that belongs to the head — Notifications' *Sent messages* (its card is the module's last) */
  after?: ReactNode
  /** (REG-7464) where on Your profile its door lands — Studio notifications' opens the member's own notifications (`#notifications`), as the
      events card's second door did before it left (REG-7446) */
  yoursHash?: string
}) {
  const router = useRouter()
  const here = useHere(usePathname(), [])   // the module as it is open (`?section=`, its own `?from=`) — Your profile's Back returns here
  /* (the consistency round 2026-11-25 — REG-6382, A2-02) the *Kept in Company:* doors a member opens — a studio that keeps Company off a role's
     menu drops them, and the line with them when none is left (it would lead only to the gate) */
  const opens = useOpens()
  const doors = links.filter((l) => opens(l.href))
  /* (the phone pass 2026-11-29 — REG-7380, rule 5 "words before content stay short") On a phone the head reads its first sentence and *More*;
     the rest of the help, the line `after` it, the pointer lines a module sets under its head (its host's `.settingHelp` siblings) and the words
     "Your own details, signature and notifications:" wait one press away; the doors — Related's and Your profile — are one row of chips that
     scrolls sideways under it. A desk draws the head exactly as before: the press is not drawn, the rest runs on, the wrappers are no boxes. */
  const [open, setOpen] = useState(false)
  const foldId = useId()
  const [first, rest] = firstSentence(help)
  const edges = useRef<HTMLDivElement>(null)
  useEdgeFade(edges)
  return (
    <div className={styles.sectionHead} data-fold={open ? 'open' : 'shut'} data-module-head="">
      {/* (One Settings 2026-11-27 — Vicky's mark C1, "as recommended") the frame's header names the row ("Lead management", "Quote rules"), so
          the module's own title is said once: kept for assistive tech as the section's name, in the list's words, and not drawn */}
      <h2 id={id} className="visually-hidden">{rowNameOf(title)}</h2>
      {/* a desk reads the help as one run of text, exactly as before (a split at the sentence moved its letters by a subpixel); a phone the split */}
      <p className={styles.sectionHelp}><span className={styles.helpWhole}>{help}</span><span className={styles.helpSplit}>{first}{rest ? <span className={styles.foldRest}>{' '}{rest}</span> : null}{' '}<FoldPress open={open} onToggle={() => setOpen((o) => !o)} controls={foldId} /></span></p>
      <div className={styles.foldAfter} id={foldId}>
        {after}
        {yoursHash ? <span className={styles.foldYours}>{YOURS_LINE.words} {YOURS_LINE.label}.</span> : null}
      </div>
      {readOnly ? <ReadOnlyNote /> : null}
      <div className={styles.headDoors} ref={edges} role="group" aria-label={RELATED_WORDS.replace(/:$/, '')}>
        {doors.length ? (
          <div className={styles.moduleLinks} data-testid="module-links">
            <span className={styles.settingHelp}>{RELATED_WORDS}</span>   {/* (One Settings — C9) was "Kept in Company:" — the same doors, now rows of the same list */}
            {doors.map((l) => {
              const door = <Button key={l.href} appearance="text" iconStart={<Icon name={l.icon} size={18} />} onPress={() => leaveThen(() => router.push(l.href))}>{l.label}</Button>
              return l.tip ? <Tooltip key={l.href} label={l.tip}><span className={styles.doorTip}>{door}</span></Tooltip> : door
            })}
          </div>
        ) : null}
        {/* (round 19, ST-17 — REG-8360) "Your profile" lives once — in the studio menu, where every member opens it — not under every module; the one module
            whose head also reaches the member's own *notifications* there (Studio notifications, `yoursHash`) keeps its door */}
        {yoursHash ? (
          <div className={styles.moduleLinks} data-testid="module-yours">
            <span className={styles.settingHelp}>{YOURS_LINE.words}</span>
            <Button appearance="text" iconStart={<Icon name={YOURS_LINE.icon} size={18} />} onPress={() => leaveThen(() => router.push(`${withFrom('/profile', here)}#${yoursHash}`))}>{YOURS_LINE.label}</Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
