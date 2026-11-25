'use client'

import { useState } from 'react'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { resetPrototype, resetReach } from '@/app/leads/actions'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for its to-dos

/**
 * Prototype-only: put everything back to the base state (user 2026-08-29) — leads, imports, tasks, settings and browser prefs — behind the house
 * confirm. (the Dashboard redesigned 2026-10-26, lane D4) Moved out of the sheet (components/leads/ai-sheet.tsx) word for word, so the docked
 * field — Maison AI on the Dashboard, where the floating button steps aside — offers the same reset with the same confirm: one copy, never two.
 * `open` says whether the confirm is up (the sheet stops closing on an outside press while it is).
 */
export function useResetPrototype(): { open: boolean; ask: () => void; dialog: React.ReactNode } {
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  /* (S42 audit A-17) the studios started here go with a reset — the confirmation names them when there are any */
  const [studios, setStudios] = useState(0)
  /* (the studio switch 2026-11-24) …and the base's two studios both go back — for everyone looking at them (each browser holds its own) */
  const [both, setBoth] = useState<string[]>([])
  const ask = () => { setConfirmReset(true); void resetReach().then((r) => { setStudios(r.made); setBoth(r.base) }, () => { setStudios(0); setBoth([]) }) }
  const doReset = async () => {
    setResetting(true)
    try {
      await resetPrototype()
      try { Object.keys(localStorage).filter((k) => k.startsWith('om.')).forEach((k) => localStorage.removeItem(k)) } catch {}
      /* (simplify S-13) Reports' remembered tab and Finance report live in two cookies — the base state forgets them too */
      try { for (const c of ['om_reports_tab', 'om_reports_finance']) document.cookie = `${c}=; path=/company/reports; max-age=0` } catch {}
      window.location.replace('/')   // (S42 audit A-04) the front door (the Dashboard; Finance for Accounting), as every other way in
    } catch { setResetting(false); setConfirmReset(false) }
  }
  const dialog = (
    <ConfirmDialog open={confirmReset} title="Reset the prototype?" tone="danger"
                   message={`Leads, imports, ${wordsFor('todo').many} and settings go back to the base state${both.length ? ` in ${both.join(' and ')}, for everyone using them` : ''}${studios ? ` — and the ${studios === 1 ? 'studio' : `${studios} studios`} started here ${studios === 1 ? 'is' : 'are'} removed` : ''}. Anything you tried in this session is lost.`}
                   confirmLabel={resetting ? 'Resetting…' : 'Reset'} onCancel={() => { if (!resetting) setConfirmReset(false) }} onConfirm={() => { if (!resetting) void doReset() }} />
  )
  return { open: confirmReset, ask, dialog }
}
