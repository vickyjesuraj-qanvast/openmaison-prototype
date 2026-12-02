'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { Chips } from '@/components/om/chips'
import { DIMENSIONS, DONT_CARE, PRIORITIES, parsePreferences, preferenceCount, type Dimension, type LeadPreferences, type Priority } from '@/lib/company/preferences'
import { livePropertyTypes } from '@/lib/leads/property-types'   // (UAT round 2026-11-02, row 655) the studio's own property types
import { usePropertyTypes } from '@/components/leads/property-types-context'
import styles from './preferences-dialog.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/** (W-514) the priority select reads lightest first: Any · Nice to have · Must match (the stored keys are unchanged) */
const PRIORITY_ORDER = ['nice', 'must'].map((k) => PRIORITIES.find((x) => x.key === k)!.label)

/**
 * (REG-612, parity Q-27 · C-37) Lead preferences — 1.0's editor on the DS: four dimensions, each a priority (Don't care · Nice to have ·
 * Must match) and the values it applies to, plus the specialty line the suggestion matches words against. 1.0's words, 2.0's pieces.
 */
export function PreferencesDialog({ open, member, onClose, onSave }: {
  open: boolean
  member: { id: string; name: string; leadPreferences: string | null; specialty: string | null } | null
  onClose: () => void
  onSave: (prefs: LeadPreferences, specialty: string) => Promise<void> | void
}) {
  const [prefs, setPrefs] = useState<LeadPreferences>({})
  const [specialty, setSpecialty] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {   // every opening starts from the member's saved preferences
    setWasOpen(open)
    if (open && member) { setPrefs(parsePreferences(member.leadPreferences)); setSpecialty(member.specialty ?? '') }
  }
  const setPriority = (key: Dimension, label: string) => {
    const p = PRIORITIES.find((x) => x.label === label)?.key
    setPrefs((prev) => { const n = { ...prev }; if (!p) delete n[key]; else n[key] = { values: prev[key]?.values ?? [], priority: p }; return n })
  }
  const setValues = (key: Dimension, values: string[]) => setPrefs((prev) => ({ ...prev, [key]: { ...(prev[key] ?? { values: [], priority: 'nice' as Priority }), values } }))
  const configured = preferenceCount(prefs)
  const propertyTypes = usePropertyTypes()
  /* (row 655) Property type offers the studio's live types — and any this member already prefers, retired or not */
  const optionsOf = (key: Dimension, base: readonly string[]): readonly string[] => key !== 'propertyType' ? base : (() => { const live = livePropertyTypes(propertyTypes); return [...live, ...(prefs.propertyType?.values ?? []).filter((v) => !live.includes(v))] })()
  return (
    <Dialog open={open} onClose={onClose} title={member ? `${possessive(member.name)} lead preferences` : 'Lead preferences'} width={600} size="modal"
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={() => { setPrefs({}); setSpecialty('') }}>Clear</Button>
              <Button onPress={() => { void onSave(prefs, specialty) }}>Save preferences</Button>
            </>}>
      {/* (the restore 2026-10-31, R-256) what Must match and Nice to have do, said again in the dialog's head — the calm build's one line ("What
          kind of leads suit …? Leave a row on Any …") went with it; the priority's calm-build name, Any, where it said Don’t care */}
      <p className={styles.help}>Select the types of leads you prefer for each category, then set how important each one is. <b>Must match</b> means you strongly prefer those leads. <b>Nice to have</b> gives a soft boost. Leave a category as <b>{DONT_CARE}</b> to skip it. This is optional — if not set, every factor counts equally.</p>
      <TextField label="Specialty" value={specialty} onChange={setSpecialty} maxLength={120} trailingIcon={null} helper="A few words the suggestion matches — “HDB & BTO homes”, “Condo & landed, luxury finishes”." />
      {DIMENSIONS.map((d) => {
        const p = prefs[d.key]
        const priorityLabel = p ? PRIORITIES.find((x) => x.key === p.priority)!.label : DONT_CARE
        return (
          <div key={d.key} className={styles.dim} data-testid={`pref-${d.key}`}>
            <div className={styles.dimHead}>
              <span className={styles.dimTitle}>{d.label}</span>
              <div className={styles.priority}><TextField label="Priority" mode="select" size="s" options={[DONT_CARE, ...PRIORITY_ORDER]} value={priorityLabel} onChange={(v) => setPriority(d.key, v)} /></div>
            </div>
            {p ? (
              <Chips multiple label={d.label} options={optionsOf(d.key, d.options).map((o) => ({ value: o, label: d.labelOf(o) }))} value={p.values} onChange={(values) => setValues(d.key, values)} />
            ) : <span className={styles.hint}>This category won’t affect lead matching. Select a priority to configure.</span>}   {/* (the restore 2026-10-31, R-257) */}
          </div>
        )
      })}
      {/* (the restore 2026-10-31, R-258) the count in sight again; a screen reader still hears it as the rows change (the calm build's role) */}
      <span className={styles.count} role="status" data-testid="pref-count">{configured} of {DIMENSIONS.length} categories configured</span>
    </Dialog>
  )
}
