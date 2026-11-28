'use client'

import { useState } from 'react'
import { ChoiceCard } from '@/components/om/choice-card'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { HelpLink } from '@/components/company/help-link'
import { COUNTERSIGN_WHEN_OPTIONS, COUNTERSIGN_WHO_OPTIONS, type CountersignRule, type CountersignWhen, type CountersignWho } from '@/lib/contracts/countersign'
import { setCountersignRule } from './countersign-actions'
import styles from './settings.module.css'

/**
 * (UAT round 2026-11-01, rows 621 · 623 — Urban Home: "They will allow the owner to first sign and then they will send the signed copy with a
 * stamp"; the proposal's item 8, as recommended) Settings › Quotes & pricing › When the studio signs: Before it goes out (the default — your
 * signature is on the paper when the client opens it, as always) or After the client signs (the studio's line waits; once the client signs,
 * Countersign adds your signature and the company's stamp and sends the signed copy). Under After, who countersigns: the member who prepared
 * it, or an Owner or an Admin — Owners and Admins always can. Quotes, contracts and sets alike. A choice saves at once and puts itself back when
 * the server refuses (the house rule); read-only for a member who doesn't run the studio. *(invented copy — the proposal's drawing)*
 */
export function CountersignSettingsCard({ rule, readOnly }: { rule: CountersignRule; readOnly: boolean }) {
  const snackbar = useSnackbar()
  const [when, setWhen] = useState<CountersignWhen>(rule.when)
  const [who, setWho] = useState<CountersignWho>(rule.who)
  const save = async (next: { when: CountersignWhen; who: CountersignWho }, done: string) => {
    const prev = { when, who }
    setWhen(next.when); setWho(next.who)
    try {
      const r = await setCountersignRule(next)
      if ('error' in r) { setWhen(prev.when); setWho(prev.who); snackbar({ message: `Couldn’t save the setting — ${r.error.charAt(0).toLowerCase()}${r.error.slice(1)}` }); return }
      snackbar({ message: done })
    } catch { setWhen(prev.when); setWho(prev.who); snackbar({ message: 'Couldn’t save the setting — please try again' }) }
  }
  return (
    <div className={styles.setting} id="countersign" data-testid="settings-countersign">
      <div className={styles.settingHead}>
        <span className={styles.settingTitle}>When the studio signs</span>
        <span className={styles.settingHelp}>Before it goes out, your saved signature is on the quote or contract when the client opens it. After the client signs, your line waits: once they sign, you countersign — your signature and the company’s stamp go on, and the signed copy is sent. Each company’s stamp is on <HelpLink href="/company/profile#entities">Settings › Profile</HelpLink>.</span>
      </div>
      <div className={styles.choices} role="radiogroup" aria-label="When the studio signs">
        {COUNTERSIGN_WHEN_OPTIONS.map((o) => (
          <ChoiceCard key={o.key} title={o.title} help={o.help} selected={when === o.key} disabled={readOnly} testId={`countersign-${o.key}`}
                      onSelect={() => { if (when !== o.key) void save({ when: o.key, who }, o.key === 'after' ? 'The client signs first now — you countersign after' : 'Your signature is on the paper before it goes out now') }} />
        ))}
      </div>
      {when === 'after' ? (
        <div className={styles.numGrid} data-testid="countersign-who">
          <TextField label="Who countersigns" mode="select" value={COUNTERSIGN_WHO_OPTIONS.find((o) => o.key === who)?.label ?? COUNTERSIGN_WHO_OPTIONS[0]!.label} options={COUNTERSIGN_WHO_OPTIONS.map((o) => o.label)}
                     disabled={readOnly} helper="Owners and Admins can always countersign."
                     onChange={(v: string) => { const o = COUNTERSIGN_WHO_OPTIONS.find((x) => x.label === v); if (o && o.key !== who) void save({ when, who: o.key }, `${o.label} countersigns now`) }} />
        </div>
      ) : null}
    </div>
  )
}
