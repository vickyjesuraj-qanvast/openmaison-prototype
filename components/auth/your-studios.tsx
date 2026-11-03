'use client'

import { useState } from 'react'
import { Icon } from '@/components/om/icon'
import { carrySnackbar, useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { leaveThen } from '@/components/company/leave-guard'
import { forgetStudio } from '@/lib/auth/forget'
import { switchMyStudio } from '@/app/sign-in/actions'
import type { StudioChrome } from '@/lib/studios/model'
import panel from '@/components/company/company-popover.module.css'
import menu from '@/components/shell/view-as-popover.module.css'
import menuStyles from '@/components/leads/menus.module.css'

/**
 * (UAT round 2026-11-02, rows 648 + 344 — one person, several studios) Your studios: in the studio menu's "you" group (the rail's studio block,
 * the phone's You sheet), for someone who belongs to more than one studio by the same mobile or email — each studio by its name and their role
 * there, the open one ticked; a press opens the other as theirs (app/sign-in/actions.ts `switchMyStudio`): unsaved edits ask first, the page
 * loads in full in that studio and says so. Nothing for someone in one studio. The demo's Studios group (any studio, no code) stays the demo's.
 * *(invented copy: the group's title)*
 */
export function YourStudios({ studios, onClose }: { studios: StudioChrome['studios']; onClose: () => void }) {
  const snackbar = useSnackbar()
  const [switching, setSwitching] = useState<string | null>(null)
  const mine = studios.filter((s) => s.role)
  if (mine.length < 2) return null
  const pick = (key: string) => {
    onClose()
    const s = mine.find((x) => x.key === key)
    if (!s || s.open || switching) return
    leaveThen(() => {
      setSwitching(key)
      void switchMyStudio({ key }).then((r) => {
        if ('error' in r) { setSwitching(null); snackbar({ message: couldnt('switch studios', refusalOf(r.error)) }); return }
        forgetStudio()
        carrySnackbar(r.to, `Switched to ${r.name}`)
        window.location.assign(r.to)
      }, () => { setSwitching(null); snackbar({ message: couldnt('switch studios') }) })
    })
  }
  return (
    <>
    <div className={menuStyles.divider} role="separator" />
    <div className={panel.group} role="group" aria-label="Your studios" data-testid="your-studios">
      <span className={panel.eyebrow} data-menu-label="" role="presentation">Your studios</span>
      {mine.map((st) => (
        <button key={st.key} type="button" role="menuitemradio" aria-checked={st.open} className={panel.row} data-on={st.open || undefined}
                onClick={() => pick(st.key)} disabled={!!switching} data-your-studio={st.key}>
          <span className={panel.glyph}><Icon name="storefront" size={20} weight={300} /></span>
          <span className={panel.text}>
            <span className={panel.label}>{switching === st.key ? `Opening ${st.name}…` : st.name}</span>
            <span className={menu.helpLine}>{st.open ? `${st.role} · open now` : st.role}</span>
          </span>
          {st.open ? <Icon name="check" size={20} weight={300} /> : null}
        </button>
      ))}
    </div>
    </>
  )
}
