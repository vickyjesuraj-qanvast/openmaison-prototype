'use client'
import { inStudioWords } from '@/lib/menu/words'   // (Call it…, REG-5469) the events in the studio's words

import { usePlanLock } from '@/components/credits/credits-client'
import { ProTag } from '@/components/credits/pro-tag'
import { EVENTS_CARD, EVENTS_PERSONAL, NOTIFICATIONS_HELP, QUIETER_WORDS, REACH_WORDS, WORDING_WORDS, reachOptions, untouchedPointer } from '@/lib/settings/copy'   // (pending modules S17) the words the ghost reads too
import { Fragment, useRef, useState, type SyntheticEvent } from 'react'
import { Button, Switch, TextArea } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { Drawer } from '@/components/om/drawer'
import { Icon } from '@/components/om/icon'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { CHANNELS, DEFAULT_RULES, EVENTS, FIELDS, IN_APP_ONLY, SAMPLE_FIELDS, SUGGESTED_WHATSAPP, UNTOUCHED_OPTIONS, DEFAULT_TEMPLATES, outsideChanges, reachChannels, reachOf, renderTemplate, sampleFieldsFor, templateFor, type Channel, type EventKey, type MessageTemplate, type NotificationReach, type NotificationRules } from '@/lib/notifications/model'
import { AREA_WORDS, EVENT_AREAS, wordedEvents, type AreaKey } from '@/lib/notifications/areas'   // (REG-4874) the folds by area
import { applyQuieterDefaults, setMessageTemplate, setNotificationReach, setNotificationRules, undoNotificationReach } from '@/app/notifications/actions'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'   // (the pending pass 2026-11-03, PL item 2)
import { ReadOnlyScope } from '@/components/om/read-only'
import { ChoiceCard } from '@/components/om/choice-card'   // (round 6 2026-11-22) What reaches email and WhatsApp
import { ModuleHead } from './module-head'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { HelpLink } from '@/components/company/help-link'
import { SentMessages } from './sent-messages'
import { ClientMessagesSettings } from './client-messages-settings'   // (gaps build H)
import type { ClientMessageRules } from '@/lib/portal/client-messages'
import styles from './settings.module.css'

/**
 * (REG-604) Settings › Notifications, no mock — the Settings shell's cards on the DS: which channels carry each event and who
 * receives it, the follow-up delay and the stop rule, and every message with its fields, previewed as a recipient would read it.
 * The sending is the platform's; the rules and the copy live here.
 * (the calm UI build 2026-10-27, 5-05 · T-14) each event's row ends in **Edit wording** (*See wording* for whoever may only read), which opens that
 * event's WhatsApp and Email messages in the house Drawer — each previewed, each with its Edit (the same message dialog). The events card sits
 * outside the read-only scope so a reader can open the wording too — its switches still say no to them (`isDisabled`). Sent messages has a door
 * in the head.
 * (the restore 2026-10-31, R-296) the *Message wording* card is back on the page, every event's WhatsApp and Email open as before with its Edit
 * (`notification-messages`, `message-<event>-<channel>`); the row's *Edit wording* stays as a second door (its drawer's test ids are its own:
 * `notification-wording`, `wording-message-<event>-<channel>`).
 * (REG-4874, his call 2 on c02-pages — the pending calls build 2026-11-03) the page folds by area (lib/notifications/areas.ts): the events gather
 * under eleven area heads with their counts, the first open and any area holding a change (a channel off the house defaults · a message off
 * the house draft) open too; Message wording folds by the same areas; each of the two cards' heads has Open all. Every event, switch and
 * message stays on the page — a closed area's rows are there, hidden, one press away.
 * (round 6 2026-11-22 — Urban Home U-40 · U-41, question 6; the Analysis tab's screen 8) Over the events table, one choice: **What reaches email
 * and WhatsApp** — Reminders only · What OpenMaison suggests · Your own choice, the house choice cards. A preset moves every event's email and
 * WhatsApp at once (In app never), the snackbar says how many with Undo; a hand switch on an email or a WhatsApp makes it Your own choice. The
 * pending pass's "Use the quieter defaults" line and press became What OpenMaison suggests and Your own choice's count (their handles kept:
 * `notifications-quieter` on that card, `notifications-differ` in that caption). Owners and Admins choose; everyone else reads it.
 */
export function NotificationsSettings({ rules: initial, templates: initialTemplates, canManage = true, clientMessages, studio = 'Demo Studio' }: { rules: NotificationRules; templates: MessageTemplate[]; /** (REG-646, settings parity Q-07 · Q-08) Owners and Admins change it; everyone else reads it. */ canManage?: boolean
  /** (pending modules S31) the open studio's name — the messages' samples print it (the demo's in its base) */
  studio?: string
  /** (gaps build H, H-Q18) the messages that reach a client by themselves */ clientMessages?: ClientMessageRules }) {
  const readOnly = !canManage
  const sample = studio === 'Demo Studio' ? SAMPLE_FIELDS : { ...SAMPLE_FIELDS, '{studio}': studio }   // (pending modules S31) another studio's samples name it
  const snackbar = useSnackbar()
  /* (pending modules S19 — 1.0's plan gating: WhatsApp notifications are Pro — "the WhatsApp column in Settings → Notifications shows the
     lock") on Free the column reads off and a press opens the lock card; the studio's own choices are kept for Pro */
  const waLock = usePlanLock('whatsapp_notifications')
  const [rules, setRules] = useState(initial)
  const [templates, setTemplates] = useState(initialTemplates)
  const [edit, setEdit] = useState<MessageTemplate | null>(null)
  const [draft, setDraft] = useState<MessageTemplate | null>(null)
  const save = async (patch: Partial<NotificationRules>, done: string) => {
    const prev = rules
    setRules((r) => ({ ...r, ...patch, channels: { ...r.channels, ...(patch.channels ?? {}) } }))
    try { const next = await setNotificationRules(patch); setRules(next); snackbar({ message: done }) }
    catch { setRules(prev); snackbar({ message: 'Couldn’t save the notification setting — please try again' }) }   // (sweep S4 #28) says what failed
  }
  /* (round 6 2026-11-22) What reaches email and WhatsApp — the choice as it stands (the studio's kept one, else read from the switches), and
     how far the switches are from what OpenMaison suggests (email and WhatsApp only — the choice's own channels), said in Your own choice's
     caption while they differ. (the pending pass 2026-11-03, PL item 2) "Use the quieter defaults" is What OpenMaison suggests: the same
     press, the same server-kept Undo. */
  const reach = reachOf(rules)
  const differ = outsideChanges(rules.channels, DEFAULT_RULES.channels)
  const [reaching, setReaching] = useState(false)
  const undoReach = async () => {
    try {
      const r = await undoNotificationReach()
      if ('error' in r) { snackbar({ message: couldnt(QUIETER_WORDS.undo, refusalOf(r.error)) }); return }
      setRules(r.rules); snackbar({ key: 'notifications-reach', message: QUIETER_WORDS.undone })
    } catch (e) { snackbar({ message: couldnt(QUIETER_WORDS.undo, refusalOf(e)) }) }
  }
  const chooseReach = async (to: NotificationReach) => {
    if (readOnly || reaching || to === reach) return
    const prev = rules
    const title = REACH_WORDS[to].title
    /* the switches below follow at once (the house live-apply), put back if the server says no */
    setRules((r) => ({ ...r, channels: to === 'own' ? r.channels : reachChannels(to, r.channels), reach: to }))
    setReaching(true)
    try {
      const r = to === 'suggested' ? await applyQuieterDefaults() : await setNotificationReach(to)
      if ('error' in r) { setRules(prev); snackbar({ message: couldnt(REACH_WORDS.choose(title), refusalOf(r.error)) }); return }
      setRules(r.rules)
      snackbar({ key: 'notifications-reach', message: to === 'own' ? REACH_WORDS.ownDone : REACH_WORDS.done(title, r.changed), actionLabel: 'Undo', onAction: () => { void undoReach() } })
    } catch (e) { setRules(prev); snackbar({ message: couldnt(REACH_WORDS.choose(title), refusalOf(e)) }) }
    finally { setReaching(false) }
  }
  const toggle = (event: EventKey, channel: Channel, on: boolean) => {
    const label = inStudioWords(EVENTS.find((e) => e.key === event)?.label ?? event)   // (Call it…, REG-5469)
    /* (round 6) a hand switch on an email or a WhatsApp is Your own choice — the card follows at once, and the snackbar says so when it leaves a preset */
    const leaves = channel !== 'in_app' && reach !== 'own'
    void save({ channels: { ...rules.channels, [event]: { ...rules.channels[event], [channel]: on } }, ...(channel !== 'in_app' ? { reach: 'own' as const } : {}) }, `${label}: ${CHANNELS.find((c) => c.key === channel)?.label} ${on ? 'on' : 'off'}${leaves ? REACH_WORDS.nowOwn : ''}`)
  }
  const openEdit = (t: MessageTemplate) => { setCaret(null); setEdit(t); setDraft({ ...t }) }
  /* (sweep S4 #21) Insert a field where the caret is — the template inspector's Insert a field menu (a portal of named fields), not a row of
     code pills that always appended at the end. The caret is read as the message box reports it; with none yet, the field goes at the end. */
  const [caret, setCaret] = useState<number | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const fieldsAnchor = useRef<HTMLSpanElement>(null)
  const [fieldsOpen, setFieldsOpen] = useState(false)
  const noteCaret = (e: SyntheticEvent) => { const t = e.target as HTMLTextAreaElement; if (t.tagName === 'TEXTAREA') setCaret(t.selectionStart) }
  const insertField = (key: string) => {
    setFieldsOpen(false)
    if (!draft) return
    const body = draft.body
    const at = Math.min(caret ?? body.length, body.length)
    const before = body.slice(0, at), after = body.slice(at)
    const lead = before && !/\s$/.test(before) ? ' ' : ''
    const trail = after && !/^\s/.test(after) ? ' ' : ''
    const next = `${before}${lead}${key}${trail}${after}`
    if (next.length > 2000) { snackbar({ message: 'The message is at its 2,000 characters' }); return }
    const pos = before.length + lead.length + key.length
    setCaret(pos)
    setDraft({ ...draft, body: next })
    requestAnimationFrame(() => { const t = boxRef.current?.querySelector('textarea'); if (t) { t.focus(); t.setSelectionRange(pos, pos) } })
  }
  const saveTemplate = async () => {
    const d = draft
    if (!d) return
    setEdit(null)
    try { const next = await setMessageTemplate(d); setTemplates(next); snackbar({ message: 'Message saved' }) }
    catch { snackbar({ message: 'Couldn’t save the message — please try again' }) }
  }
  const house = (t: MessageTemplate) => DEFAULT_TEMPLATES.find((d) => d.event === t.event && d.channel === t.channel)!
  /* the events card's head — (round 6 2026-11-22) the pending pass's quieter-defaults line moved into the choice below it (Your own choice's count) */
  const eventsHead = (
    <div className={styles.settingHead}>
      <span className={styles.settingTitle}>{EVENTS_CARD.title}</span>
      {/* (pending modules S18) a member's own mute and daily summary live on Your profile — the way there */}
      <span className={styles.settingHelp}>{EVENTS_CARD.help}{EVENTS_PERSONAL.lead}<HelpLink href="/profile#notifications" testId="events-personal-link">{EVENTS_PERSONAL.link}</HelpLink>{EVENTS_PERSONAL.end}</span>
      {waLock.locked ? <span className={styles.settingHelp} data-testid="whatsapp-locked"><ProTag /> WhatsApp notifications come with Pro — on Free none goes out, and the column reads off; your choices are kept for Pro.</span> : null}
    </div>
  )
  /* (REG-4874) which areas are open, per card: the first, and any that holds a change — read once, on arrival. (round 6) A change is measured
     from the studio's choice: on Reminders only its quiet emails and WhatsApps are the choice, not changes (else every area opened); In app
     from the house defaults as before */
  const [openEvents, setOpenEvents] = useState<ReadonlySet<AreaKey>>(() => {
    const from = reachChannels(reachOf(initial) === 'reminders' ? 'reminders' : 'suggested', DEFAULT_RULES.channels)
    return new Set(EVENT_AREAS.filter((a, i) => i === 0 || a.events.some((e) => CHANNELS.some((c) => !(c.key !== 'in_app' && IN_APP_ONLY.has(e.key)) && !!initial.channels[e.key]?.[c.key] !== from[e.key][c.key]))).map((a) => a.key))
  })
  const [openWords, setOpenWords] = useState<ReadonlySet<AreaKey>>(() => new Set(EVENT_AREAS.filter((a, i) => i === 0 || wordedEvents(a).some((e) => (['whatsapp', 'email'] as const).some((ch) => {
    const t = templateFor(initialTemplates, e.key, ch), h = house(t)
    return t.body !== h.body || t.subject !== h.subject
  }))).map((a) => a.key)))
  const flip = (set: (f: (s: ReadonlySet<AreaKey>) => ReadonlySet<AreaKey>) => void, key: AreaKey) => set((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n })
  const wordAreas = EVENT_AREAS.filter((a) => wordedEvents(a).length > 0)
  const allEventsOpen = EVENT_AREAS.every((a) => openEvents.has(a.key)), allWordsOpen = wordAreas.every((a) => openWords.has(a.key))
  /* the head's Open all (Close all once every area is open) — the house text button */
  const openAll = (all: boolean, on: () => void, off: () => void, testId: string) => (
    <Button appearance="text" iconStart={<Icon name={all ? 'unfold_less' : 'unfold_more'} size={20} weight={300} />} onPress={all ? off : on} data-testid={testId}>{all ? AREA_WORDS.closeAll : AREA_WORDS.openAll}</Button>
  )
  /* the event card's head row: the head, then Open all — (round 6 2026-11-22) the pending pass's "Use the quieter defaults" press beside it is
     the choice's What OpenMaison suggests now, under the head */
  const eventsTools = (
    <span className={styles.areaTools}>
      {openAll(allEventsOpen, () => setOpenEvents(new Set(EVENT_AREAS.map((a) => a.key))), () => setOpenEvents(new Set()), 'events-open-all')}
    </span>
  )
  /* (round 6 2026-11-22 — the Analysis tab's screen 8) What reaches email and WhatsApp: the house choice cards (one line of caption each),
     stacked full width at every width, inside the read-only scope (a reader sees the studio's choice, disabled) — the events card's switches
     stay outside it so a reader can still open each event's wording */
  const reachChoice = (
    <ReadOnlyScope readOnly={readOnly}>
      <div className={styles.reasonGroup} id="notification-reach" data-testid="notification-reach" data-reach={reach}>
        <span className={styles.reasonLabel} id="notification-reach-label">{REACH_WORDS.title}</span>
        <div className={styles.choices} role="radiogroup" aria-labelledby="notification-reach-label">
          {reachOptions(SUGGESTED_WHATSAPP).map((o) => (
            <ChoiceCard key={o.key} title={o.title} selected={reach === o.key} onSelect={() => { void chooseReach(o.key) }}
                        /* the pending pass's handles kept: its press is What OpenMaison suggests, its count is Your own choice's */
                        testId={o.key === 'suggested' ? 'notifications-quieter' : `notification-reach-${o.key}`}
                        help={o.key === 'own' && reach === 'own' && differ > 0
                          ? <>{REACH_WORDS.own.help}<span data-testid="notifications-differ">{REACH_WORDS.own.differ(differ)}</span></>
                          : o.help} />
          ))}
        </div>
      </div>
    </ReadOnlyScope>
  )
  /* (the calm UI build, 5-05) the event whose wording is open in the drawer */
  const [wordingFor, setWordingFor] = useState<EventKey | null>(null)
  const wordingEvent = EVENTS.find((e) => e.key === wordingFor) ?? null
  return (
    <section className={styles.panel} aria-labelledby="settings-notifications-title" data-testid="settings-notifications">
      <ModuleHead id="settings-notifications-title" title="Studio notifications" readOnly={readOnly}
                  help={NOTIFICATIONS_HELP} after={<span className={styles.headDoor}><HelpLink href="#sent-messages" testId="notifications-sent-link" standalone>{WORDING_WORDS.sent}</HelpLink></span>} />

      <div className={styles.setting} data-testid="notification-channels">
        {/* (REG-4874) Open all beside the head · (round 6 2026-11-22) then What reaches email and WhatsApp, over the table it sets */}
        <div className={styles.settingHeadRow}>
          {eventsHead}
          {eventsTools}
        </div>
        {reachChoice}
        <div className={`${styles.eventTable} ${styles.wording}`} role="table" aria-label="Events and channels" data-card-table="">
          <div className={styles.eventHead} role="row">
            <span role="columnheader">Event</span><span role="columnheader">Who</span>
            {CHANNELS.map((c) => <span key={c.key} role="columnheader" className={styles.eventCol}>{c.label}</span>)}
            <span role="columnheader" className={styles.srOnly}>{WORDING_WORDS.column}</span>
          </div>
          {EVENT_AREAS.map((a) => { const areaOpen = openEvents.has(a.key); return (
            <Fragment key={a.key}>
            {/* (REG-4874) the area's head: its name and count, the fold's one press — its events under it, hidden while it is closed */}
            <div className={styles.areaRow} role="row" data-open={areaOpen || undefined} data-card-caption="">{/* (REG-5080) the area's head, not a row */}
              <span role="cell" className={styles.areaCell}>
                <button type="button" className={styles.areaToggle} aria-expanded={areaOpen} onClick={() => flip(setOpenEvents, a.key)} data-testid={`events-area-${a.key}`}>
                  <Icon name={areaOpen ? 'expand_less' : 'expand_more'} size={20} weight={300} />
                  <span className={styles.areaName}>{inStudioWords(a.label)}</span><span className={styles.areaCount}>{AREA_WORDS.events(a.events.length)}</span>
                </button>
              </span>
            </div>
          {a.events.map((e) => (
            <div key={e.key} className={styles.eventRow} role="row" data-testid={`event-${e.key}`} hidden={!areaOpen}>
              <span role="cell" className={styles.eventName}><Icon name={e.icon} size={20} weight={300} /><span><span>{inStudioWords(e.label)}</span><span className={styles.eventHelp}>{inStudioWords(e.help)}</span></span></span>
              <span role="cell" className={styles.eventWho} data-label="Who">{e.who}</span>   {/* (sweep S4 #9) stacked on a phone, it says what it is */}
              {CHANNELS.map((c) => {
                /* (REG-647, settings parity Q-14 · E-103) Email and WhatsApp go out with the in-app notice: with In app off they show off and say why — their own choice is kept for when it comes back on. */
                const rides = c.key !== 'in_app' && !rules.channels[e.key].in_app
                /* (pending modules S41b-4) an upgrade offer stays in the app — 1.0 never sent one by email or WhatsApp; the switch says so */
                const appOnly = c.key !== 'in_app' && IN_APP_ONLY.has(e.key)
                const waLocked = c.key === 'whatsapp' && waLock.locked
                const sw = <Switch size="sm" isSelected={rules.channels[e.key][c.key] && !rides && !waLocked && !appOnly} isDisabled={readOnly || rides || appOnly} onChange={(on: boolean) => { if (waLocked) { waLock.open(); return } toggle(e.key, c.key, on) }} aria-label={`${e.label} — ${c.label}`} />
                return (
                  <span key={c.key} role="cell" className={styles.eventCol} data-label={c.label}>
                    {appOnly ? <Tooltip label="Offers stay in the app — never sent by email or WhatsApp"><span>{sw}</span></Tooltip>
                      : rides ? <Tooltip label="Goes out with the in-app notification — switch In app on first"><span>{sw}</span></Tooltip> : sw}
                  </span>
                )
              })}
              {/* (the calm UI build, 5-05) the event's messages — a notice that stays in the app has none to word */}
              <span role="cell" className={`${styles.eventCol} ${styles.wordingCell}`}>
                {IN_APP_ONLY.has(e.key) ? null : (
                  <Button appearance="text" onPress={() => setWordingFor(e.key)} aria-haspopup="dialog" aria-expanded={wordingFor === e.key} aria-label={`${readOnly ? WORDING_WORDS.see : WORDING_WORDS.edit} — ${e.label}`} data-testid={`wording-${e.key}`}>
                    {readOnly ? WORDING_WORDS.see : WORDING_WORDS.edit}
                  </Button>
                )}
              </span>
            </div>
          ))}
            </Fragment>
          ) })}
        </div>
      </div>
      <ReadOnlyScope readOnly={readOnly}>

      <div className={styles.setting} data-testid="notification-followups">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>Follow-ups</span>
          <span className={styles.settingHelp}>{inStudioWords('A task with a time is raised 30 minutes before it; the rule below keeps closed leads quiet.')}</span>
          {/* (UX audit S9) The untouched-lead delay is a response rule — it lives under Lead management now; this line says where. */}
          <span className={styles.settingHelp} data-testid="untouched-pointer">{untouchedPointer(UNTOUCHED_OPTIONS.find((o) => o.minutes === rules.untouchedMinutes)?.label ?? '30 minutes')}<HelpLink href="/settings?section=leads#untouched-leads" testId="untouched-link">Lead management › Untouched leads</HelpLink>.</span>
        </div>
        {/* (Projects round 7, Q-29) The rule as derivedDue keeps it (lib/notifications/queries.ts, REG-920): a Won lead's tasks carry on as its
            project's, so their reminders keep coming while the project runs — the line said "Won" and was not true. */}
        <label className={styles.switchRow} data-testid="stop-when-closed">
          <Switch size="sm" isSelected={rules.stopWhenClosed} isDisabled={readOnly} onChange={(on: boolean) => { void save({ stopWhenClosed: on }, on ? 'Closed leads get no follow-ups' : 'Follow-ups continue on closed leads') }} aria-label="No follow-ups once a lead is Lost, On hold, or Won with no open project" />
          <span>No follow-ups once a lead is Lost, On Hold, or Won with no open project <span className={styles.settingHelp}>{inStudioWords('· a project’s tasks keep their reminders until the project is completed')}</span></span>
        </label>
      </div>

      </ReadOnlyScope>

      {/* (one-home N-08) "Message wording" — "Messages" is the client conversations' word (the rail's Messages, a project's Messages tab)
          (the restore 2026-10-31, R-296) back on the page — every event's words, open · (REG-4874) folded by the events' areas, the first open; it
          sits outside the read-only scope so a reader opens its folds too (its Edit is an Owner's or an Admin's, as before) */}
      <div className={styles.setting} data-testid="notification-messages">
        <div className={styles.settingHeadRow}>
          <div className={styles.settingHead}>
            <span className={styles.settingTitle}>{WORDING_WORDS.title}</span>
            <span className={styles.settingHelp}>Every email and WhatsApp the rules can send, with its fields filled the way a recipient reads it. The link always points at the record.</span>
          </div>
          <span className={styles.areaTools}>{openAll(allWordsOpen, () => setOpenWords(new Set(wordAreas.map((a) => a.key))), () => setOpenWords(new Set()), 'words-open-all')}</span>
        </div>
        <div className={styles.areaFolds}>
        {wordAreas.map((a) => { const areaOpen = openWords.has(a.key); return (
        <section key={a.key} className={styles.areaFold} data-open={areaOpen || undefined} aria-label={a.label}>
          <button type="button" className={styles.areaToggle} aria-expanded={areaOpen} onClick={() => flip(setOpenWords, a.key)} data-testid={`words-area-${a.key}`}>
            <Icon name={areaOpen ? 'expand_less' : 'expand_more'} size={20} weight={300} />
            <span className={styles.areaName}>{a.label}</span><span className={styles.areaCount}>{AREA_WORDS.messages(wordedEvents(a).length * 2)}</span>
          </button>
        <ul className={`${styles.messages} ${styles.areaMessages}`} hidden={!areaOpen}>
          {wordedEvents(a).map((e) => (['whatsapp', 'email'] as const).map((ch) => {   /* (pending modules S41b-4) nothing to word for a notice that stays in the app */
            const t = templateFor(templates, e.key, ch)
            const on = rules.channels[e.key][ch]
            return (
              <li key={`${e.key}-${ch}`} className={styles.message} data-off={on ? undefined : ''} data-testid={`message-${e.key}-${ch}`}>
                <div className={styles.messageHead}>
                  <span className={styles.messageTitle}><Icon name={ch === 'whatsapp' ? 'chat' : 'mail'} size={18} weight={300} />{e.label} · {ch === 'whatsapp' ? 'WhatsApp' : 'Email'}{on ? '' : ' · off'}</span>
                  {readOnly ? null : <Button appearance="text" onPress={() => openEdit(t)}>Edit</Button>}
                </div>
                {/* (the calm UI build 2026-10-27 — B1's request, 5-47) the sample's link is the event's own place (sampleFieldsFor), not always a lead */}
                {ch === 'email' && t.subject ? <span className={styles.messageSubject}>{renderTemplate(t.subject, sampleFieldsFor(e.key, sample))}</span> : null}
                <p className={styles.messageBody}>{renderTemplate(t.body, sampleFieldsFor(e.key, sample))}</p>
              </li>
            )
          }))}
        </ul>
        </section>
        ) })}
        </div>
      </div>
      {clientMessages ? <ClientMessagesSettings rules={clientMessages} readOnly={readOnly} studio={studio} /> : null}   {/* (gaps build H, H-Q18) · (REG-4874) outside the read-only scope: its switches and Edit say no to a reader themselves, its fold opens for everyone */}

      {/* (gaps build E, item 5) what the rules above sent — readable by everyone (their own messages), so it sits outside the read-only scope */}
      <SentMessages />

      {/* (the calm UI build, 5-05 · W-259) one event's wording — what the old Message wording card drew for it (one-home N-08: "Message wording",
          as "Messages" is the client conversations' word), its Edit the message dialog below (over the drawer) */}
      <Drawer open={!!wordingEvent} onClose={() => setWordingFor(null)} title={wordingEvent?.label ?? ''} crumb={WORDING_WORDS.title} width="widest" label={`${WORDING_WORDS.title} — ${wordingEvent?.label ?? ''}`}>
        {wordingEvent ? (
          <div className={styles.wordingList} data-testid="notification-wording">
            <p className={styles.settingHelp}>{WORDING_WORDS.help}</p>
            {(['whatsapp', 'email'] as const).map((ch) => {
              const t = templateFor(templates, wordingEvent.key, ch)
              const on = rules.channels[wordingEvent.key][ch]
              return (
                <div key={ch} className={styles.message} data-off={on ? undefined : ''} data-testid={`wording-message-${wordingEvent.key}-${ch}`}>
                  <div className={styles.messageHead}>
                    <span className={styles.messageTitle}><Icon name={ch === 'whatsapp' ? 'chat' : 'mail'} size={18} weight={300} />{ch === 'whatsapp' ? 'WhatsApp' : 'Email'}{on ? '' : ' · off'}</span>
                    {readOnly ? null : <Button appearance="text" onPress={() => openEdit(t)}>Edit</Button>}
                  </div>
                  {/* (the calm UI build 2026-10-27 — B1's request, 5-47) the sample's link is the event's own place (sampleFieldsFor), not always a lead */}
                  {ch === 'email' && t.subject ? <span className={styles.messageSubject}>{renderTemplate(t.subject, sampleFieldsFor(wordingEvent.key, sample))}</span> : null}
                  <p className={styles.messageBody}>{renderTemplate(t.body, sampleFieldsFor(wordingEvent.key, sample))}</p>
                </div>
              )
            })}
          </div>
        ) : null}
      </Drawer>

      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit ? `${EVENTS.find((e) => e.key === edit.event)?.label} · ${edit.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}` : 'Message'} size="modal" width={600}
              subtitle="The fields fill themselves when the message is sent — the preview shows a sample lead."
              footer={<>
                {/* (responsive audit 2026-10-23, W4-23) the house FootStart, not a spacer: at 320 the reset ran 71px off the foot's left edge */}
                <FootStart><Button appearance="text" iconStart={<Icon name="restart_alt" size={18} />} isDisabled={!draft || (draft.body === house(draft).body && draft.subject === house(draft).subject)} onPress={() => { if (draft) setDraft({ ...draft, ...house(draft) }) }}>Reset to the house draft</Button></FootStart>
                <Button variant="secondary" appearance="outlined" onPress={() => setEdit(null)}>Cancel</Button>
                <Button isDisabled={!draft?.body.trim()} onPress={() => { void saveTemplate() }}>Save</Button>
              </>}>
        {draft ? (
          <div className={styles.messageEdit}>
            {draft.channel === 'email' ? <TextField label="Subject" value={draft.subject} onChange={(v) => setDraft({ ...draft, subject: v })} maxLength={120} /> : null}
            <div ref={boxRef} className={styles.messageBox} onSelect={noteCaret} onKeyUp={noteCaret} onClick={noteCaret}><TextArea label="Message" value={draft.body} onChange={(v: string) => setDraft({ ...draft, body: v })} maxLength={2000} /></div>
            <span ref={fieldsAnchor} className={styles.fieldsAnchor}>
              <Button appearance="text" iconStart={<Icon name="data_object" size={20} weight={300} />} aria-haspopup="menu" aria-expanded={fieldsOpen} onPress={() => setFieldsOpen((o) => !o)}>Insert a field</Button>
              <PortalMenu open={fieldsOpen} anchor={fieldsAnchor} onClose={() => setFieldsOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Insert a field">   {/* (REG-728) every insert-field menu is 240 */}
                {FIELDS.map((f) => <DropdownItem key={f.key} onSelect={() => insertField(f.key)}>{f.label}</DropdownItem>)}
              </PortalMenu>
            </span>
            <div className={styles.preview}>
              <span className={styles.previewLabel}>Preview</span>
              {draft.channel === 'email' && draft.subject ? <span className={styles.messageSubject}>{renderTemplate(draft.subject, sampleFieldsFor(draft.event, sample))}</span> : null}
              <p className={styles.messageBody}>{renderTemplate(draft.body, sampleFieldsFor(draft.event, sample))}</p>
            </div>
          </div>
        ) : null}
      </Dialog>
    </section>
  )
}
