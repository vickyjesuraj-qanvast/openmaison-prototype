'use client'
import { inStudioWords } from '@/lib/menu/words'   // (Call it…, REG-5469) the events in the studio's words

import { usePlanLock } from '@/components/credits/credits-client'
import { ProTag } from '@/components/credits/pro-tag'
import { AREAS_CARD, NOTIFICATIONS_HELP, NO_MOBILE, STOP_WHEN_CLOSED, WORDING_WORDS, areaUndone } from '@/lib/settings/copy'   // (pending modules S17) the words the ghost reads too
import { useRef, useState, type SyntheticEvent } from 'react'
import { Button, Switch, TextArea } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { Drawer } from '@/components/om/drawer'
import { Icon } from '@/components/om/icon'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { CHANNELS, EVENTS, FIELDS, IN_APP_ONLY, SAMPLE_FIELDS, DEFAULT_TEMPLATES, renderTemplate, sampleFieldsFor, templateFor, type Channel, type EventKey, type MessageTemplate, type NotificationRules } from '@/lib/notifications/model'
import { EVENT_AREAS, wordedEvents, type AreaKey, type EventArea } from '@/lib/notifications/areas'
import { setMessageTemplate, setNotificationRules } from '@/app/notifications/actions'
import { ReadOnlyScope } from '@/components/om/read-only'
import { ModuleHead } from './module-head'
import { Tooltip } from '@/components/om/tooltip'
import { InfoTip } from '@/components/om/info-tip'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { HelpLink } from '@/components/company/help-link'
import { SentMessages } from './sent-messages'
import { ClientMessagesSettings } from './client-messages-settings'   // (gaps build H)
import type { ClientMessageRules } from '@/lib/portal/client-messages'
import styles from './settings.module.css'

/**
 * (REG-604) Settings › Notifications, no mock — the Settings shell's cards on the DS.
 * (Studio notifications as 1.0 has it, 2026-11-30 — REG-7443…7452, Vicky: "folks are too confused about the studio notification page … let's
 * not overdo anything and build what is required and what's there in 1.0") **The page is 1.0's Notification Settings** — its Studio
 * Notifications card (one row per category: In-app · Email · WhatsApp, and Edit template) and its Customer Notifications card, in 2.0's words:
 *  · **Your team** — one row per area (lib/notifications/areas.ts, the Reminders row first), each with In app · Email · WhatsApp. A switch sets
 *    that channel for every event in the area; it reads on while any of them has it. *Edit wording* (*See wording* for a reader) opens the
 *    area's events in the house Drawer: who receives each, and its WhatsApp and Email with their Edit. Under the table, the one rule kept
 *    from the old Follow-ups card: no reminders once a lead is closed.
 *  · **Your clients** — the messages that reach a client by themselves (ClientMessagesSettings), the same grammar.
 *  · **Sent messages** — the log, the module head's door to it.
 * Gone from the page (REG-7446): the three cards of What reaches email and WhatsApp (REG-5900…5906 — their server actions stay), the 105 single
 * events with their Who column and three switches each, the area folds and Open all (REG-4874), the Message wording card (REG-3570 — every
 * message is behind its area's Edit wording), the Follow-ups card's head and its pointer to Lead management, and the second door to Your profile
 * (the module's own line keeps the first). 1.0's Digest is the member's own daily summary on Your profile, and its Recipients picker is 2.0's
 * "the people on the record" (Vicky's picks, 2026-11-30).
 * (the same day, his "rest are all fine" on the list of what was still unclear — REG-7453…7460) Each row says what is in it, one line under its
 * name; the rows follow the studio's journey; the area's name opens its events and Edit wording rests for the pointer at a desk (the calm rest
 * rule); the drawer is a list — an event a line, its two messages one press away; an area's switch offers Undo; WhatsApp on while members have
 * no mobile number says so; the closed-lead rule is said as what it does, its fine print in an InfoTip. In app stays a column, as 1.0 has it.
 */
export function NotificationsSettings({ rules: initial, templates: initialTemplates, canManage = true, clientMessages, studio = 'Demo Studio', noMobile = 0 }: { rules: NotificationRules;
  /** (REG-7456) how many active members have no mobile number — WhatsApp can't reach them */ noMobile?: number; templates: MessageTemplate[]; /** (REG-646, settings parity Q-07 · Q-08) Owners and Admins change it; everyone else reads it. */ canManage?: boolean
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
  const save = async (patch: Partial<NotificationRules>, done: string, undo?: () => void) => {
    const prev = rules
    setRules((r) => ({ ...r, ...patch, channels: { ...r.channels, ...(patch.channels ?? {}) } }))
    try { const next = await setNotificationRules(patch); setRules(next); snackbar({ key: 'notification-rules', message: done, ...(undo ? { actionLabel: 'Undo', onAction: undo } : {}) }) }
    catch { setRules(prev); snackbar({ message: 'Couldn’t save the notification setting — please try again' }) }   // (sweep S4 #28) says what failed
  }
  /* (REG-7443) an area's channel: on while any of its events has it — email and WhatsApp only where the event is in the bell too (REG-647: they
     go out with it) and has messages to send (an offer stays in the app) */
  const areaHas = (a: EventArea, ch: Channel): boolean => ch === 'in_app'
    ? a.events.some((e) => rules.channels[e.key].in_app)
    : wordedEvents(a).some((e) => rules.channels[e.key].in_app && rules.channels[e.key][ch])
  /* a switch sets the channel for every event in the area (an offer's email and WhatsApp stay off); the server makes an email or WhatsApp
     switch the studio's own choice (setNotificationRules, REG-5903) */
  const setArea = (a: EventArea, ch: Channel, on: boolean) => {
    const channels = { ...rules.channels }
    for (const e of a.events) {
      if (ch !== 'in_app' && IN_APP_ONLY.has(e.key)) continue
      channels[e.key] = { ...channels[e.key], [ch]: on }
    }
    /* (REG-7459) one press moves every event in the area — Undo puts each back as it was (a mixed area's own switches too) */
    const was = rules.channels, name = inStudioWords(a.label), channel = CHANNELS.find((c) => c.key === ch)?.label ?? ch
    void save({ channels }, `${name}: ${channel} ${on ? 'on' : 'off'}`, () => { void save({ channels: was }, areaUndone(name, channel)) })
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
  /* (the calm UI build, 5-05 · REG-7443) the area whose events are open in the drawer */
  const [wordingFor, setWordingFor] = useState<AreaKey | null>(null)
  const wordingArea = EVENT_AREAS.find((a) => a.key === wordingFor) ?? null
  /* (REG-7455) the drawer is a list: an event is one line, and the one pressed shows its two messages */
  const [openEvent, setOpenEvent] = useState<EventKey | null>(null)
  const openWording = (key: AreaKey) => { setOpenEvent(null); setWordingFor(key) }
  /* (REG-7456) WhatsApp is on somewhere, and some members have no mobile number to send it to */
  const whatsappOn = !waLock.locked && EVENT_AREAS.some((a) => areaHas(a, 'whatsapp'))
  return (
    <section className={styles.panel} aria-labelledby="settings-notifications-title" data-testid="settings-notifications">
      <ModuleHead id="settings-notifications-title" title="Studio notifications" readOnly={readOnly} yoursHash="notifications"
                  help={NOTIFICATIONS_HELP} after={<span className={styles.headDoor}><HelpLink href="#sent-messages" testId="notifications-sent-link" standalone>{WORDING_WORDS.sent}</HelpLink></span>} />

      {/* (REG-7443) Your team — 1.0's Studio Notifications: one row per area, its three channels, its Edit wording. The table sits outside the
          read-only scope so a reader can open the wording too — its switches still say no to them (`isDisabled`). */}
      <div className={styles.setting} id="notification-channels" data-testid="notification-channels">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>{AREAS_CARD.title}</span>
          <span className={styles.settingHelp}>{AREAS_CARD.help}</span>
          {waLock.locked ? <span className={styles.settingHelp} data-testid="whatsapp-locked"><ProTag /> WhatsApp notifications come with Pro — on Free none goes out, and the column reads off; your choices are kept for Pro.</span> : null}
          {whatsappOn && noMobile > 0 ? <span className={styles.settingHelp} data-testid="whatsapp-no-mobile">{NO_MOBILE.lead(noMobile)}<HelpLink href="/company/members" testId="no-mobile-link">{NO_MOBILE.link}</HelpLink>{NO_MOBILE.end}</span> : null}
        </div>
        <div className={`${styles.eventTable} ${styles.areaTable}`} id="notification-messages" role="table" aria-label={AREAS_CARD.title} data-card-table="">
          <div className={styles.eventHead} role="row">
            <span role="columnheader">{AREAS_CARD.column}</span>
            {CHANNELS.map((c) => <span key={c.key} role="columnheader" className={styles.eventCol}>{c.label}</span>)}
            <span role="columnheader" className={styles.srOnly}>{WORDING_WORDS.column}</span>
          </div>
          {EVENT_AREAS.map((a) => {
            const name = inStudioWords(a.label)
            /* (REG-647, settings parity Q-14 · E-103) Email and WhatsApp go out with the in-app notification: with In app off for the area they
               show off and say why — their own choice is kept for when it comes back on */
            const quiet = !areaHas(a, 'in_app')
            /* (pending modules S41b-4) an area of offers alone would have nothing to send */
            const appOnly = wordedEvents(a).length === 0
            return (
              <div key={a.key} className={styles.eventRow} role="row" data-testid={`area-${a.key}`}>
                {/* (REG-7453) the area's name is the door to its events (the thing on screen is the door), over what is in it */}
                <span role="cell" className={styles.eventName}><span>
                  <button type="button" className={styles.areaDoor} onClick={() => openWording(a.key)} aria-haspopup="dialog" data-testid={`area-door-${a.key}`}>{name}</button>
                  <span className={styles.eventHelp}>{inStudioWords(a.help)}</span>
                </span></span>
                {CHANNELS.map((c) => {
                  const rides = c.key !== 'in_app' && quiet
                  const offers = c.key !== 'in_app' && appOnly
                  const waLocked = c.key === 'whatsapp' && waLock.locked
                  const sw = <Switch size="sm" isSelected={areaHas(a, c.key) && !rides && !waLocked && !offers} isDisabled={readOnly || rides || offers} onChange={(on: boolean) => { if (waLocked) { waLock.open(); return } setArea(a, c.key, on) }} aria-label={`${name} — ${c.label}`} />
                  return (
                    <span key={c.key} role="cell" className={styles.eventCol} data-label={c.label}>
                      {offers ? <Tooltip label="Offers stay in the app — never sent by email or WhatsApp"><span>{sw}</span></Tooltip>
                        : rides ? <Tooltip label="Goes out with the in-app notification — switch In app on first"><span>{sw}</span></Tooltip> : sw}
                    </span>
                  )
                })}
                {/* (REG-7461) the verb is always in sight — grey at rest at a desk, purple under the pointer or on focus; under a finger it stays purple (REG-7453 hid it at rest, and nothing said a message could be edited) */}
                <span role="cell" className={`${styles.eventCol} ${styles.wordingCell} ${styles.quietVerb}`}>
                  <Button appearance="text" onPress={() => openWording(a.key)} aria-haspopup="dialog" aria-expanded={wordingFor === a.key} aria-label={`${readOnly ? WORDING_WORDS.see : WORDING_WORDS.edit} — ${name}`} data-testid={`wording-${a.key}`}>
                    {readOnly ? WORDING_WORDS.see : WORDING_WORDS.edit}
                  </Button>
                </span>
              </div>
            )
          })}
        </div>
        {/* (Projects round 7, Q-29 · REG-7443) the old Follow-ups card's one rule, under the table it quiets: a Won lead's to-dos carry on as its
            project's, so their reminders keep coming while the project runs */}
        <ReadOnlyScope readOnly={readOnly}>
          <div className={styles.switchLine} id="notification-followups">
            <label className={styles.switchRow} data-testid="stop-when-closed">
              <Switch size="sm" isSelected={rules.stopWhenClosed} isDisabled={readOnly} onChange={(on: boolean) => { void save({ stopWhenClosed: on }, on ? STOP_WHEN_CLOSED.on : STOP_WHEN_CLOSED.off) }} aria-label={STOP_WHEN_CLOSED.label} />
              <span>{STOP_WHEN_CLOSED.label}</span>
            </label>
            {/* (REG-7458) when a lead counts as closed — beside the label, outside it (a press on the tip must not move the switch) */}
            <InfoTip text={inStudioWords(STOP_WHEN_CLOSED.tip)} label={STOP_WHEN_CLOSED.tipLabel} testId="stop-when-closed-tip" />
          </div>
        </ReadOnlyScope>
      </div>

      {clientMessages ? <ClientMessagesSettings rules={clientMessages} readOnly={readOnly} studio={studio} /> : null}   {/* (gaps build H, H-Q18) · its switches and Edit say no to a reader themselves */}

      {/* (gaps build E, item 5) what the rules above sent — readable by everyone (their own messages), so it sits outside the read-only scope */}
      <SentMessages />

      {/* (the calm UI build, 5-05 · REG-7443) an area's events, each with who receives it and its two messages — Edit opens the message dialog
          below (over the drawer). A notice that stays in the app says so. */}
      <Drawer open={!!wordingArea} onClose={() => setWordingFor(null)} title={wordingArea ? inStudioWords(wordingArea.label) : ''} crumb="Studio notifications" width="widest" label={`${WORDING_WORDS.title} — ${wordingArea ? inStudioWords(wordingArea.label) : ''}`}>
        {wordingArea ? (
          <div className={styles.wordingList} data-testid="notification-wording">
            <p className={styles.settingHelp}>{WORDING_WORDS.help}</p>
            {wordingArea.events.map((e) => { const shown = openEvent === e.key; return (
              <section key={e.key} className={styles.areaFold} data-open={shown || undefined} aria-label={inStudioWords(e.label)} data-testid={`wording-event-${e.key}`}>
                <button type="button" className={styles.areaToggle} aria-expanded={shown} onClick={() => setOpenEvent(shown ? null : e.key)} data-testid={`wording-open-${e.key}`}>
                  <Icon name={shown ? 'expand_less' : 'expand_more'} size={20} weight={300} />
                  <span className={styles.wordingEventText}><span className={styles.areaName}>{inStudioWords(e.label)}</span><span className={styles.areaCount}>{`Who · ${inStudioWords(e.who)}`}</span></span>
                </button>
                {shown ? (
                  <div className={styles.wordingMessages}>
                    {IN_APP_ONLY.has(e.key) ? <p className={styles.messageBody}>{WORDING_WORDS.appOnly}</p> : (['whatsapp', 'email'] as const).map((ch) => {
                      const t = templateFor(templates, e.key, ch)
                      return (
                        <div key={ch} className={styles.message} data-testid={`wording-message-${e.key}-${ch}`}>
                          <div className={styles.messageHead}>
                            <span className={styles.messageTitle}><Icon name={ch === 'whatsapp' ? 'chat' : 'mail'} size={18} weight={300} />{ch === 'whatsapp' ? 'WhatsApp' : 'Email'}</span>
                            {readOnly ? null : <Button appearance="text" onPress={() => openEdit(t)}>Edit</Button>}
                          </div>
                          {/* (the calm UI build 2026-10-27 — B1's request, 5-47) the sample's link is the event's own place (sampleFieldsFor), not always a lead */}
                          {ch === 'email' && t.subject ? <span className={styles.messageSubject}>{renderTemplate(t.subject, sampleFieldsFor(e.key, sample))}</span> : null}
                          <p className={styles.messageBody}>{renderTemplate(t.body, sampleFieldsFor(e.key, sample))}</p>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </section>
            ) })}
          </div>
        ) : null}
      </Drawer>

      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit ? `${inStudioWords(EVENTS.find((e) => e.key === edit.event)?.label ?? '')} · ${edit.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}` : 'Message'} size="modal" width={600}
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
