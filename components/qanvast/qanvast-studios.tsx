'use client'

import { useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Switch } from '@/components/ds'
import pageStyles from '@/app/leads/leads.module.css'
import { Card } from '@/components/leads/detail/card'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { Chips } from '@/components/om/chips'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { useComingSoon, useSnackbar } from '@/components/om/snackbar'
import { StatTile, StatTiles } from '@/components/om/stat-tile'
import { Tabs } from '@/components/om/tabs'
import { PageHeader } from '@/components/shell/page-header'
import { PageReveal } from '@/components/shell/page-reveal'
import { setStudioKnob, setStudioMessagesPaused, setStudioPortalOff } from '@/app/qanvast-ops/studios/actions'
import { KNOBS, KNOB_CONSOLE, KNOB_MODULES, knobDefault, knobSet, knobValue, knobValueWords, withKnob, type KnobKey, type StudioKnobs } from '@/lib/studios/knobs'
import { useMaisonAi } from '@/lib/maison-ai'
import { shortDay } from '@/lib/portal/model'
import type { PlatformSettings } from '@/lib/platform'
import type { PlatformStudioRow } from '@/lib/platform-studios'
import { QANVAST_STUDIOS_HREF, QANVAST_TAB_ITEMS, onQanvastTabsClick } from './qanvast-tabs'
import { QanvastStudiosGhost } from './qanvast-studios-ghost'
import leadsStyles from './qanvast-leads.module.css'
import styles from './qanvast-studios.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/* Maison AI suggestions: the operator's questions about a studio (invented copy, parity map 2026-10-10) */
/* (pending modules S10 — card held:maison-ai) each is asked and answered from the records — the portal's visits, the tickets (lib/maison-ai/answers/clients.ts) */
const AI = ['Which studios’ clients use the portal most?', 'Has anyone reported an issue this week?']

/**
 * (parity map, CP-148 · CP-149 · UC-082's operator pause) Qanvast Ops › Studios — OpenMaison's side of a studio, one card per studio (the
 * prototype runs one): its two switches as the house card table of switches (Notifications' event table, REG-727; DS sm switches, REG-460) —
 * **Client portal** (Off closes every portal page with "This page is closed for now — contact {studio}"; the studio reads "Closed by
 * OpenMaison" and can't open it again) and **Messages** (off = Pause the studio's messages: the delivery layer holds every email and WhatsApp
 * message) — and what its clients did on the portal in the last 30 days, as house number tiles (1.0's leaderboard and studio health, CP-149).
 * Turning one off asks first and answers with Undo; turning one back on is one press. A switch the server refuses goes back, and says why.
 */
export function QanvastStudios({ studios, setsKnobs = false }: { studios: PlatformStudioRow[]
  /** (the studio knobs 2026-11-27 — REG-7002) whether this member sets a studio's knobs (an Owner); everyone else the page lets in reads them */
  setsKnobs?: boolean }) {
  const comingSoon = useComingSoon()
  useMaisonAi(AI)
  return (
    <PageReveal skeleton={<QanvastStudiosGhost />}>
      <div className={pageStyles.body} style={{ position: 'relative' }}>
        <PageHeader title="Qanvast Ops" scrollShadow={false} />
        {/* the Leads page's own strip (REG-368: the wrapper exists only to intercept the inert tabs' clicks) */}
        <div className={leadsStyles.tabsHost} onClickCapture={(e: MouseEvent<HTMLDivElement>) => onQanvastTabsClick(e, comingSoon)}>
          <Tabs items={QANVAST_TAB_ITEMS} activeHref={QANVAST_STUDIOS_HREF} aria-label="Qanvast Ops sections" className={leadsStyles.stickyTabs} />
        </div>
        <div className={pageStyles.content}>
          <div className={styles.list} data-testid="qanvast-studios">
            {studios.map((s) => <StudioCard key={s.id} studio={s} setsKnobs={setsKnobs} />)}
          </div>
        </div>
      </div>
    </PageReveal>
  )
}

type Ask = 'portal' | 'messages'

function StudioCard({ studio, setsKnobs }: { studio: PlatformStudioRow; setsKnobs: boolean }) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const [shown, setShown] = useState<PlatformSettings>(studio.platform)
  const [was, setWas] = useState(studio.platform)
  if (was !== studio.platform) { setWas(studio.platform); setShown(studio.platform) }
  const [asking, setAsking] = useState<Ask | null>(null)
  const [busy, setBusy] = useState(false)
  const name = studio.name

  /** One switch's write: the value shown at once, put back (and said) when the server refuses; a "stop" offers Undo, and the Undo says what it
      did (the house rule, fix-G G-20). */
  const flip = async (what: Ask, stop: boolean): Promise<boolean> => {
    const key = what === 'portal' ? 'portalOff' : 'messagesPaused'
    setShown((p) => ({ ...p, [key]: stop }))
    setBusy(true)
    try {
      const r = what === 'portal' ? await setStudioPortalOff(studio.id, stop) : await setStudioMessagesPaused(studio.id, stop)
      if ('error' in r) {
        setShown((p) => ({ ...p, [key]: !stop }))
        snackbar({ message: couldnt(what === 'portal' ? (stop ? `close ${possessive(name)} portal` : `open ${possessive(name)} portal`) : (stop ? `pause ${possessive(name)} messages` : `send ${possessive(name)} messages again`), refusalOf(r.error)) })
        return false
      }
      setShown(r)
      snackbar(stop
        ? { message: what === 'portal' ? `${possessive(name)} portal is closed — clients see a notice` : `${possessive(name)} messages are paused — each one waits until you send again`, actionLabel: 'Undo', onAction: () => { void flip(what, false) } }
        : { message: what === 'portal' ? `${possessive(name)} portal is open again` : `${possessive(name)} messages are sending again` })
      router.refresh()
      return true
    } catch {
      setShown((p) => ({ ...p, [key]: !stop }))
      snackbar({ message: what === 'portal' ? `Couldn’t ${stop ? 'close' : 'open'} ${possessive(name)} portal — please try again` : `Couldn’t ${stop ? 'pause' : 'send'} ${possessive(name)} messages — please try again` })
      return false
    } finally { setBusy(false) }
  }
  /* a stop asks first (it reaches every client); going back on is one press */
  const press = (what: Ask, on: boolean) => { if (on) void flip(what, false); else setAsking(what) }

  const portalLine = shown.portalOff
    ? `Closed ${shown.portalOffAt ? shortDay(shown.portalOffAt) : ''}${shown.portalOffBy ? ` by ${shown.portalOffBy}` : ''} — every portal page says it is closed for now, and ${name} can’t open it again`.replace(/\s+—/, ' —')
    : `Open — clients sign in at ${studio.address}${studio.studioPaused ? `. ${name} has paused it themselves — clients see their notice` : ''}`
  const messagesLine = shown.messagesPaused
    ? `Paused ${shown.messagesPausedAt ? shortDay(shown.messagesPausedAt) : ''}${shown.messagesPausedBy ? ` by ${shown.messagesPausedBy}` : ''} — every email and WhatsApp message waits until you send again`.replace(/\s+—/, ' —')
    : 'Sending — the studio’s emails and WhatsApp messages leave as they happen'
  const u = studio.usage
  return (
    <Card title={name} metaRight={studio.address} testId="qanvast-studio">
      <div className={styles.body}>
        {/* (the calm UI build 2026-10-27, 2-07 — the tab and its switches kept by the contract; W-298) the head in plain words */}
        <div className={styles.table} role="table" aria-label={`Set by OpenMaison for ${name}`} data-card-table="">
          <div className={styles.head} role="row"><span role="columnheader">Set by OpenMaison</span><span role="columnheader" className={styles.col}>On</span></div>
          <div className={styles.row} role="row" data-on={!shown.portalOff || undefined} data-testid="qanvast-studio-portal">
            <span role="cell" className={styles.name}><span>Client portal</span><span className={styles.line} data-testid="qanvast-studio-portal-line">{portalLine}</span></span>
            <span role="cell" className={styles.col}>
              <Switch size="sm" isSelected={!shown.portalOff} isDisabled={busy} onChange={(on: boolean) => press('portal', on)} aria-label={`${possessive(name)} client portal — open`} />
            </span>
          </div>
          <div className={styles.row} role="row" data-on={!shown.messagesPaused || undefined} data-testid="qanvast-studio-messages">
            <span role="cell" className={styles.name}><span>Messages</span><span className={styles.line} data-testid="qanvast-studio-messages-line">{messagesLine}</span></span>
            <span role="cell" className={styles.col}>
              <Switch size="sm" isSelected={!shown.messagesPaused} isDisabled={busy} onChange={(on: boolean) => press('messages', on)} aria-label={`${possessive(name)} messages — sending`} />
            </span>
          </div>
        </div>
        {/* (parity map, FB-112 — P-D's ask) the studio asked OpenMaison to match its bank transfers: told here, only while the ask stands */}
        {studio.bankFeedAsk ? (
          <p className={styles.ask} role="note" data-testid="qanvast-studio-bank-feed">
            {`${name} asked on ${shortDay(studio.bankFeedAsk.at)}${studio.bankFeedAsk.by ? ` (${studio.bankFeedAsk.by})` : ''} to have bank transfers matched automatically — nothing is connected yet.`}
          </p>
        ) : null}
        <StudioKnobsSection studio={studio} sets={setsKnobs} />
        <div className={styles.usage}>
          <h3 className={styles.usageHead}>{`On the portal · last 30 days, since ${shortDay(studio.since)}`}</h3>
          <StatTiles testId="qanvast-studio-usage">
            <StatTile size="compact" label="Portal sign-ins" value={u.signIns} help="Clients and their household" testId="qanvast-usage-signins" />
            {/* (the Dashboard redesigned, P-13: one name — the studio's word, Tickets) · (the calm UI build 2026-10-27, §2: Issues on screen) */}
            <StatTile size="compact" label="Issues raised" value={u.issues} help="Raised by clients" testId="qanvast-usage-issues" />
            <StatTile size="compact" label="Messages" value={u.messages} help="From clients to the studio" testId="qanvast-usage-messages" />
            <StatTile size="compact" label="Choices made" value={u.choices} help="Picked on their page" testId="qanvast-usage-choices" />
          </StatTiles>
        </div>
      </div>
      <ConfirmDialog open={asking === 'portal'} tone="primary" title={`Close ${possessive(name)} portal?`} confirmLabel="Close the portal"
                     message={`Every client page closes with “This page is closed for now — contact ${name}”, and nothing a client presses goes through. ${name} sees “Closed by OpenMaison” and can’t open it again — only you can. Links for a quote, a signature, designs or a file keep working.`}
                     onConfirm={() => { void flip('portal', true).then((ok) => { if (ok) setAsking(null) }) }} onCancel={() => setAsking(null)} />
      <ConfirmDialog open={asking === 'messages'} tone="primary" title={`Pause ${possessive(name)} messages?`} confirmLabel="Pause messages"
                     message={`Every email and WhatsApp message ${name} sends — to clients and to the team — waits until you send again. The bell inside OpenMaison keeps ringing.`}
                     onConfirm={() => { void flip('messages', true).then((ok) => { if (ok) setAsking(null) }) }} onCancel={() => setAsking(null)} />
    </Card>
  )
}

/**
 * (the studio knobs 2026-11-27, call 1 "All as recommended" — REG-7001 · 7002) **A studio's knobs** — what this studio shows in place of
 * OpenMaison's standard (lib/studios/knobs.ts), on the studio's card: every knob under its module's name as the house card table — its name over
 * the one line of what it changes, its values as the house Chips (the first is OpenMaison's standard, and says so), and *Back to the standard*
 * while it is set. A pick writes the studio's `knobs` row at once (`setStudioKnob`), answers with a snackbar and Undo, and is put back when the
 * server refuses. An Owner sets them; everyone else the page lets in reads them, with the rule in one line. The knob a studio's Owner sets
 * (`lists.open_on`) is read here, with where it is set. The prototype's stand-in for PLG's admin console. *(invented copy: lib/studios/knobs.ts
 * `KNOB_CONSOLE` · `KNOB_MODULES` · `KNOB_VALUE_WORDS`; the labels and lines are the contract's)*
 */
function StudioKnobsSection({ studio, sets }: { studio: PlatformStudioRow; sets: boolean }) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const [knobs, setKnobs] = useState<StudioKnobs>(studio.knobs)
  const [was, setWas] = useState(studio.knobs)
  if (was !== studio.knobs) { setWas(studio.knobs); setKnobs(studio.knobs) }
  const [busy, setBusy] = useState(false)
  const name = studio.name
  const off = KNOBS.filter((k) => knobSet(knobs, k.key)).length

  /** One knob's write: shown at once, put back (and said) when the server refuses; Undo is the same write with the value it had. */
  const write = async (key: KnobKey, value: string, undo: string | null) => {
    if (!sets || busy) return
    const prev = knobs
    setKnobs(withKnob(prev, key, value as never))
    setBusy(true)
    try {
      const r = await setStudioKnob({ studioId: studio.id, key, value })
      if ('error' in r) { setKnobs(prev); snackbar({ key: 'knob', message: couldnt(`change ${possessive(name)} knob`, refusalOf(r.error)) }); return }
      setKnobs(r.knobs)
      const label = KNOBS.find((k) => k.key === key)!.label
      const message = value === knobDefault(key) ? KNOB_CONSOLE.saidStandard(label) : KNOB_CONSOLE.said(label, knobValueWords(key, value))
      snackbar(undo !== null ? { key: 'knob', message, actionLabel: 'Undo', onAction: () => { void write(key, undo, null) } } : { key: 'knob', message })
      router.refresh()
    } catch { setKnobs(prev); snackbar({ key: 'knob', message: couldnt(`change ${possessive(name)} knob`) }) } finally { setBusy(false) }
  }

  return (
    <div className={styles.knobs} data-testid="qanvast-studio-knobs" data-off={off} data-sets={sets || undefined}>
      <div className={styles.knobsHead}>
        <h3 className={styles.usageHead}>{`${KNOB_CONSOLE.title} · ${KNOBS.length}`}</h3>
        <span className={styles.line} data-testid="qanvast-studio-knobs-line">{off ? KNOB_CONSOLE.off(off) : KNOB_CONSOLE.allStandard}</span>
        {sets ? null : <span className={styles.line} role="note" data-testid="qanvast-studio-knobs-read">{KNOB_CONSOLE.readOnly}</span>}
      </div>
      {KNOB_MODULES.map((m) => {
        const list = KNOBS.filter((k) => k.module === m.key)
        if (!list.length) return null
        return (
          <div key={m.key} className={styles.table} role="table" aria-label={`${m.label} — ${possessive(name)} knobs`} data-card-table="" data-testid={`qanvast-knobs-${m.key}`}>
            <div className={`${styles.head} ${styles.knobTrack}`} role="row"><span role="columnheader">{`${m.label} · ${list.length}`}</span></div>
            {list.map((k) => {
              const value = knobValue(knobs, k.key), std = knobDefault(k.key), set = value !== std, own = k.setBy === 'owner'
              return (
                <div key={k.key} className={`${styles.row} ${styles.knobTrack} ${styles.knobRow}`} role="row" data-testid="qanvast-knob" data-knob={k.key} data-value={value} data-standard={std} data-set={set || undefined} data-set-by={k.setBy}>
                  <span role="cell" className={styles.name}><span>{k.label}</span><span className={styles.line}>{k.says}</span></span>
                  <span role="cell" className={styles.knobPick}>
                    <Chips label={`${k.label} — ${name}`} value={value} disabled={!sets || own || busy} testId="qanvast-knob-chips"
                           onChange={(v) => { if (v !== value) void write(k.key, v, value) }}
                           options={k.values.map((v, i) => ({ value: v, label: i === 0 ? KNOB_CONSOLE.standardChip(knobValueWords(k.key, v)) : knobValueWords(k.key, v) }))} />
                    {own ? <span className={styles.line} role="note" data-testid="qanvast-knob-owner">{KNOB_CONSOLE.setByStudio}</span>
                      : set && sets ? <span data-text-press=""><Button appearance="text" variant="primary" isDisabled={busy} onPress={() => { void write(k.key, std, value) }} data-testid="qanvast-knob-standard">{KNOB_CONSOLE.back}</Button></span> : null}
                  </span>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
