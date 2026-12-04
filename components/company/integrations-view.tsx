'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Switch, Tag as TagChip } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { MetaChip } from '@/components/om/meta-chip'
import { Chips } from '@/components/om/chips'
import { StatTile } from '@/components/om/stat-tile'
import { TextField } from '@/components/om/text-field'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { EMAIL_PLATFORMS, WEBHOOK_PLATFORMS, webhookUrl, type Webhook, type WebhookPlatform } from '@/lib/settings/types'
import { connectGmail, createWebhook, disconnectGmail, regenerateWebhook, revokeWebhook, simulateWebhook, syncGmail } from '@/app/leads/capture-actions'
import { HelpLink } from './help-link'
import { useSnackbar } from '@/components/om/snackbar'
import { useCopy } from '@/components/om/use-copy'
import { CompanyShell } from './company-shell'
import { IntegrationsGhost } from './company-ghosts'
import { ReadOnlyNote } from './read-only-note'
import { intakeAddress, type LeadCapture } from '@/lib/settings/types'
import { setLeadCapture, simulateArrival } from '@/app/leads/capture-actions'
import { displayDateTimeDotNear } from '@/lib/format'
import type { XeroStatus } from '@/lib/finance/xero'
import { connectXero, disconnectXero } from '@/app/finance/xero-actions'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import styles from './integrations-view.module.css'
import { Tooltip } from '@/components/om/tooltip'
import { DemoNote } from '@/components/om/demo-note'
import { Disclosure } from '@/components/om/disclosure'
import { knobOf } from '@/lib/menu/model'
import { INTEGRATIONS_DEMO_LINE } from '@/lib/company/copy'
import { SIMULATED_WORDS, type SimulatedKey } from '@/lib/services/registry'   // (pending modules S34)
import { QANVAST_CONNECTION } from '@/lib/qanvast-listing/model'   // (pending modules S37)
import { INTAKE_READ } from './integrations-read'   // (UAT round 2026-11-02, row 640)

type Arrival = { fileName: string; at: number; rows: number }
/** (pending modules S34) The connections that are still stand-ins here — the studio reads it on each card (lib/services/registry.ts's words). */
/* (pending modules S37) the listing's own line is Company › Profile's, not a connection here */
export type Simulated = Record<Exclude<SimulatedKey, 'listing' | 'qanvastAccount'>, boolean> & { calendar: boolean }   /* (pending modules S41b-5) Qanvast Ops › Lead credits · Reviews say their own line */
/** (the sales demo 2026-11-30, F4 · W-02) the page's one quiet line *(invented copy)* */
const ALL_SIMULATED: Simulated = { qanvast: true, email: true, meta: true, gmail: true, xero: true, calendar: true }
/* (the restore 2026-10-31, R-262) a stand-in says so in its own line under the card's help again, at every width — the calm build's Demo chip
   (the sentence its tooltip, which a finger never opened) went with it */
/* (the sales demo 2026-11-30, F4 · W-02) …and said once now: the page's one quiet "Demo data" line (below) says it for every card, and each card keeps
   its own sentence behind the quiet Demo chip (its tooltip, on hover, focus and a tap) — "Simulated on this prototype" five times down a page was the
   loudest thing on it. Reverses R-262's five visible lines; the handles stay. */
function SimulatedLine({ k, on }: { k: Exclude<SimulatedKey, 'listing'>; on: boolean }) {
  return on ? <DemoNote text={SIMULATED_WORDS[k]} testId={`int-simulated-${k}`} /> : null
}
/* (5-14 · W-336) one status word for "is it on": Connected (green) or Not connected */
const Status = ({ on, n }: { on: boolean; n?: number }) => (on ? <MetaChip color="green">{n ? `Connected · ${n}` : 'Connected'}</MetaChip> : <MetaChip>Not connected</MetaChip>)


/** (sweep S4 #25) A secret copied through the house hook: the button reads "Copied", and a failed copy says so — never the secret in a snackbar. */
function CopyButton({ text, label, done, what, variant = 'text' }: { text: string; label: string; done: string; what: string; variant?: 'text' | 'outlined' }) {
  const { copied, copy } = useCopy(text, { done, failed: `Couldn’t copy the ${what} — please try again` })
  return variant === 'text'
    ? <Button appearance="text" iconStart={<Icon name={copied ? 'check' : 'content_copy'} size={18} />} onPress={() => { void copy() }}>{copied ? 'Copied' : label}</Button>
    : <Button variant="secondary" appearance="outlined" onPress={() => { void copy() }}>{copied ? 'Copied' : label}</Button>
}

/* ── (UAT round 2026-11-02, rows 640 + 638 — Urban Home: "would OpenMaison read their other emails, or only lead-related ones?"; Dyel: website
      leads by email) What the email connections read, said plainly on their cards — before connecting and once connected, the same lines. The
      facts are the integration's own: Google's read-only Gmail permission and the inbox's address (1.0's `gmail.readonly` + `userinfo.email`),
      only mail from the platforms and domains ticked (the query is built from that list — 1.0's `buildSenderQuery`), each enquiry kept as a lead
      with a note of which emails were read (1.0's `processed_message_ids`), nothing else opened or kept, Disconnect ending the access; and the
      forwarding address as the private way — only what the studio's form sends or the studio forwards. *(invented copy)* ── */
function ReadNote({ rows, testId }: { rows: [string, ReactNode][]; testId: string }) {
  return (
    <div className={styles.readNote} data-testid={testId}>
      <span className={styles.eyebrow}>What we read</span>
      <dl className={styles.readList}>
        {rows.map(([k, v]) => (
          <div key={k} className={styles.readRow}><dt className={styles.readKey}>{k}</dt><dd className={styles.readValue}>{v}</dd></div>
        ))}
      </dl>
    </div>
  )
}

/** The Meta form's fields and the lead fields they land in — fixed for the demo; the platform maps a real form's questions. */
const META_MAP: [string, string][] = [['Full name', 'Lead name'], ['Phone number', 'Lead phone'], ['Email', 'Lead email'], ['Property type', 'Property type'], ['What do you need?', 'Remarks']]

/**
 * Company › Integrations (REG-602, no mock — Profile's card shell on the DS): where leads come in from. Qanvast is connected
 * (the lead return flow, REG-192); the website form's email intake shows its address; Meta Lead Ads connects a page, picks
 * the forms and shows the field map; Zoho Books says what it will be. Every "arrive" here is the
 * platform's job — the prototype demonstrates it with a simulated enquiry, marked as such.
 * (one-home N-09) Xero's connection lives here — its card says whether it is on and Connects or Disconnects it (Owners and Admins); Finance ›
 * Accounting keeps the organisations, the accounts and tax codes, the pushes and the sync log.
 * (pending modules S23) Calendar invites say how a meeting's invitation reaches the client's calendar — read-only, nothing to connect.
 * (pending modules S34) Every connection that is still the prototype's stand-in says so on its card, in one line under its help — Qanvast,
 * the website form's email, Meta Lead Ads, Email lead sources and Xero (`simulated`, lib/services/registry.ts `SIMULATED_WORDS`); a real one
 * plugged in by the developers takes its line away. Webhooks are real (app/api/webhooks/leads/[token]) and Calendar invites need no account.
 */
/** (REG-612) The webhook's setup steps per platform — 1.0's words, shortened. */
const setupSteps = (platform: WebhookPlatform): string[] => platform === 'google_ads'
  ? ['In Google Ads, open the lead form extension and choose the webhook integration.', 'Paste the Webhook URL and the Signing key.', 'Send test data — you should see a green success. (Test leads are acknowledged but not saved.)', 'Save the form. New submissions land in Leads.']
  : platform === 'meta'
    ? ['In Zapier / Make, start from “Facebook Lead Ads → New Lead”.', 'Add a “Webhooks → POST” step with the Webhook URL.', 'Map fields: full_name → name, phone_number → phone, email → email, plus any extras into notes.', 'Turn it on. New submissions land in Leads.']
    : ['Paste the Webhook URL into your form or tool.', 'POST a JSON body with the accepted fields.', 'New submissions land in Leads.']

export function IntegrationsView({ capture: initial, studioName, arrivals, from, canManage = true, xero, simulated = ALL_SIMULATED, qanvastListed = true, now }: { capture: LeadCapture; studioName: string; arrivals: Arrival[]; from?: string; /** (REG-612) Owners and Admins change the connections; everyone reads */ canManage?: boolean
  /** (pending modules S37) whether Qanvast lists the studio (Company › Profile › Listed on Qanvast) */ qanvastListed?: boolean
  /** (round 19, ST-15 — REG-8353) the moment the page was drawn: the stamps below drop this year's year */ now: number
  /** (one-home N-09) Xero's connection — the server's, read again after each Connect / Disconnect (the action revalidates this page). (S44O — call C6)
      null: the books are not this member's (Marketing) — no Xero card */ xero: XeroStatus | null
  /** (pending modules S34) which connections are still the prototype's stand-ins (lib/services/registry.ts) — each says so plainly */ simulated?: Simulated }) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const partner = knobOf('qanvastPartner') === 'on'   // (the sales demo 2026-11-30, W-01) off: no Qanvast card, no Qanvast word
  /* the portals a studio's mailbox reads from — Qanvast's own address only for a Qanvast partner (an off studio's stored pick stays, unshown) */
  const emailPlatforms = EMAIL_PLATFORMS.filter((x) => partner || x !== '@qanvast.com')
  const [capture, setCapture] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)
  const address = intakeAddress(studioName, capture.emailSlug)
  const { copied, copy } = useCopy(address, { done: 'Intake address copied' })
  const emailArrivals = arrivals.filter((a) => a.fileName.startsWith('Website form'))
  const metaArrivals = arrivals.filter((a) => a.fileName.startsWith('Meta Lead Ads'))
  const save = async (patch: Partial<LeadCapture>, done: string) => {
    const prev = capture
    setCapture((c) => ({ ...c, ...patch, meta: { ...c.meta, ...(patch.meta ?? {}) } }))
    try { const next = await setLeadCapture(patch); setCapture(next); snackbar({ message: done }) }
    catch { setCapture(prev); snackbar({ message: 'Couldn’t save the integration — please try again' }) }   // (sweep S4 #28)
  }
  const simulate = async (channel: 'email' | 'meta', formName?: string) => {
    if (busy) return
    setBusy(channel)
    try {
      const r = await simulateArrival(channel, formName)
      snackbar({ message: r.flagged ? `${r.name} enquired — a lead with that number exists, so it waits in Review imported leads` : `${r.name} enquired — a new lead, unread`, actionLabel: 'Open leads', onAction: () => router.push('/leads') })
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t simulate the lead — please try again' }) } finally { setBusy(null) }
  }
  /* (REG-612, parity Q-36) Webhooks + Email lead sources — the stand-ins' state and handlers. */
  const [platform, setPlatform] = useState<WebhookPlatform>('generic')
  const [hookLabel, setHookLabel] = useState('')
  const [hookNotes, setHookNotes] = useState('')
  const [created, setCreated] = useState<{ webhook: Webhook; key: string | null } | null>(null)
  const [confirm, setConfirm] = useState<{ kind: 'regen' | 'revoke'; w: Webhook } | null>(null)
  const [domain, setDomain] = useState('')
  const activeHooks = capture.webhooks.filter((w) => w.active)
  const email = capture.email
  const shownDomains = [...email.platforms.filter((x) => emailPlatforms.includes(x as never)), ...email.custom]
  const generate = async () => {
    if (busy) return
    setBusy('hook')
    try { const r = await createWebhook({ platform, label: hookLabel, notes: hookNotes }); setCapture((c) => ({ ...c, webhooks: [r.webhook, ...c.webhooks] })); setCreated(r); setHookLabel(''); setHookNotes(''); snackbar({ message: 'Webhook created' }); router.refresh() }
    catch { snackbar({ message: 'Couldn’t create the webhook — please try again' }) } finally { setBusy(null) }   // (REG-645, E-106) the house error line
  }
  const post = async (w: Webhook) => {
    if (busy) return
    setBusy(w.id)
    try {
      const r = await simulateWebhook(w.id)
      setCapture((c) => ({ ...c, webhooks: c.webhooks.map((x) => (x.id === w.id ? { ...x, received: x.received + 1, created: x.created + (r.outcome === 'created' ? 1 : 0), duplicates: x.duplicates + (r.outcome === 'duplicate' ? 1 : 0), lastAt: Date.now() } : x)), webhookLog: [{ at: Date.now(), webhookId: w.id, outcome: r.outcome, name: r.name }, ...c.webhookLog].slice(0, 50) }))
      snackbar({ message: r.outcome === 'created' ? `${r.name} arrived via ${w.label} — a new lead, unread` : `${r.name} arrived via ${w.label} — a known number, waiting in Review imported leads`, actionLabel: 'Open leads', onAction: () => router.push('/leads') })
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t simulate the POST — please try again' }) } finally { setBusy(null) }
  }
  const regen = async (w: Webhook) => { try { const next = await regenerateWebhook(w.id); if (next) { setCapture((c) => ({ ...c, webhooks: c.webhooks.map((x) => (x.id === w.id ? next : x)) })); setCreated({ webhook: next, key: next.key }); snackbar({ message: 'Token regenerated — copy the new URL' }) } } catch { snackbar({ message: 'Couldn’t regenerate the token — please try again' }) } }
  const revoke = async (w: Webhook) => { try { await revokeWebhook(w.id); setCapture((c) => ({ ...c, webhooks: c.webhooks.map((x) => (x.id === w.id ? { ...x, active: false } : x)) })); if (created?.webhook.id === w.id) setCreated(null); snackbar({ message: 'Webhook revoked' }); router.refresh() } catch { snackbar({ message: 'Couldn’t revoke the webhook — please try again' }) } }
  /* (UX audit S12) Connected, the card grows to its Sync now row: that row is brought into view clear of the snackbar (it sat under it),
     and the snackbar offers Sync now itself — the next step, where the eye is. */
  const connect = async () => {
    try {
      setCapture(await connectGmail()); router.refresh()
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('[data-testid="gmail-sync-row"]')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })))
      snackbar({ message: 'Gmail connected — the platforms below are monitored', actionLabel: 'Sync now', onAction: () => { void sync() } })
    } catch { snackbar({ message: 'Couldn’t connect Gmail — please try again' }) }
  }
  const disconnect = async () => { try { setCapture(await disconnectGmail()); snackbar({ message: 'Gmail disconnected' }); router.refresh() } catch { snackbar({ message: 'Couldn’t disconnect Gmail — please try again' }) } }
  const sync = async () => {
    if (busy) return
    setBusy('gmail')
    try {
      const r = await syncGmail()
      setCapture((c) => ({ ...c, email: { ...c.email, lastSyncAt: Date.now(), stats: { ...c.email.stats, found: c.email.stats.found + 1, created: c.email.stats.created + (r.outcome === 'created' ? 1 : 0), duplicates: c.email.stats.duplicates + (r.outcome === 'duplicate' ? 1 : 0) } } }))
      snackbar({ message: r.outcome === 'created' ? `${r.name} enquired via ${r.platform} — a new lead, unread` : `${r.name} enquired via ${r.platform} — a known number, waiting in Review imported leads`, actionLabel: 'Open leads', onAction: () => router.push('/leads') })
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t sync Gmail — please try again' }) } finally { setBusy(null) }
  }
  /* (one-home N-09) Xero: the same actions Finance › Accounting used, the same words — a refusal says its rule (XERO_RULE) */
  const xeroStep = async (key: string, what: string, fn: () => Promise<object>, done: { message: string; actionLabel?: string; onAction?: () => void }) => {
    if (busy) return
    setBusy(key)
    try {
      const r = await fn()
      if ('error' in r) { snackbar({ message: couldnt(what, refusalOf((r as { error: string }).error)) }); return }
      snackbar(done); router.refresh()
    } catch (e) { snackbar({ message: couldnt(what, refusalOf(e)) }) } finally { setBusy(null) }
  }
  const addDomain = () => { const d = domain.trim().toLowerCase().replace(/^@?/, '@'); if (d.length < 2 || email.custom.includes(d)) return; setDomain(''); void save({ email: { ...email, custom: [...email.custom, d] } }, `${d} monitored`) }
  const last = (list: Arrival[]) => (list.length ? `${list.length} ${list.length === 1 ? 'lead' : 'leads'} so far · last ${displayDateTimeDotNear(new Date(Math.max(...list.map((a) => a.at))), now)}` : 'Nothing has arrived yet')
  return (
    <CompanyShell title="Integrations" from={from} skeleton={<IntegrationsGhost />}>
      <div className={styles.layout} data-testid="integrations">
        {canManage ? null : <ReadOnlyNote text="Only Owners, Admins and Marketing change how leads come in; an Owner or an Admin connects Xero." />}   {/* (S44O — C6) invented copy */}   {/* (sweep S4 #16) */}
        {/* (the sales demo 2026-11-30, F4) the page's one quiet line: what a connection does in a demo, said once *(invented copy)* */}
        <p className={styles.hint} data-testid="int-demo-line">{INTEGRATIONS_DEMO_LINE(partner)}</p>
        {partner ? <section className={styles.card} aria-labelledby="int-qanvast">
          <div className={styles.cardHead}>
            {/* (pending modules S37) the card follows the studio's listing on Qanvast — its one home is Company › Profile */}
            <div className={styles.titleRow}><h2 id="int-qanvast" className={styles.cardTitle}>Qanvast</h2><Status on={qanvastListed} /></div>
            {qanvastListed
              ? <p className={styles.cardHelp} data-testid="int-qanvast-help">{QANVAST_CONNECTION.listed.lead}<HelpLink href="/qanvast-ops">{QANVAST_CONNECTION.listed.returns}</HelpLink>{QANVAST_CONNECTION.listed.mid}<HelpLink href="/company/profile#qanvast" testId="int-qanvast-listing">{QANVAST_CONNECTION.listed.link}</HelpLink>{QANVAST_CONNECTION.listed.end}</p>
              : <p className={styles.cardHelp} data-testid="int-qanvast-help">{QANVAST_CONNECTION.notListed.lead}<HelpLink href="/company/profile#qanvast" testId="int-qanvast-listing">{QANVAST_CONNECTION.notListed.link}</HelpLink>{QANVAST_CONNECTION.notListed.end}</p>}
            <SimulatedLine k="qanvast" on={simulated.qanvast} />
          </div>
        </section> : null}

        <section id="email" className={styles.card} aria-labelledby="int-email" data-testid="int-email">
          <div className={styles.cardHead}>
            <div className={styles.titleRow}><h2 id="int-email" className={styles.cardTitle}>Website form by email</h2><Status on /></div>
            <p className={styles.cardHelp}>Set your website form to email this address. Each enquiry becomes a lead with the source Website, unread until someone opens it. A phone number already on a lead goes to Review imported leads instead of a second lead.</p>
            <SimulatedLine k="email" on={simulated.email} />
          </div>
          {/* (UAT round 2026-11-02, row 640) the private way: only what arrives at this address */}
          <ReadNote testId="int-email-read" rows={INTAKE_READ.map(([k, v]) => [k, v])} />
          <div className={styles.row}>
            <code className={styles.address} data-testid="intake-address">{address}</code>
            <Button variant="secondary" appearance="outlined" iconStart={<Icon name="content_copy" size={20} />} onPress={() => { void copy() }}>{copied ? 'Copied' : 'Copy'}</Button>
          </div>
          <div className={styles.meta}>
            <span>{last(emailArrivals)}</span>
            {canManage ? <Button appearance="text" iconStart={<Icon name="mail" size={18} />} isDisabled={busy !== null} onPress={() => { void simulate('email') }} data-testid="int-email-try">{busy === 'email' ? 'Arriving…' : 'Try it'}</Button> : null}   {/* (W-377) the card's Demo chip says it is a stand-in */}
          </div>
        </section>

        <section id="meta" className={styles.card} aria-labelledby="int-meta" data-testid="int-meta">
          <div className={styles.cardHead}>
            <div className={styles.titleRow}><h2 id="int-meta" className={styles.cardTitle}>Meta Lead Ads</h2><Status on={capture.meta.connected} /></div>
            <p className={styles.cardHelp}>Connect the Facebook page your ads run on, pick the lead forms, and every submission becomes a lead with the source Meta Ads. The form’s questions land in the lead’s fields as mapped below.</p>
            <SimulatedLine k="meta" on={simulated.meta} />
          </div>
          {capture.meta.connected ? (
            <>
              <div className={styles.row}>
                <span className={styles.page}><Icon name="storefront" size={20} weight={300} />{capture.meta.page}</span>
                {canManage ? <Button variant="secondary" appearance="outlined" onPress={() => { void save({ meta: { ...capture.meta, connected: false } }, 'Meta Lead Ads disconnected') }}>Disconnect</Button> : null}   {/* (REG-646, Q-07) Owners and Admins */}
              </div>
              {/* (sweep S4 #20) the house list of switches — Settings' event table: a caption head, 56px rows, the switch under its column */}
              <div className={styles.formTable} role="table" aria-label="Lead forms" data-card-table="">
                <div className={styles.formHead} role="row"><span role="columnheader">Lead form</span><span role="columnheader" className={styles.formCol}>Sends leads</span></div>
                {capture.meta.forms.map((f) => (
                  <label key={f.id} className={styles.formRow} role="row">
                    <span className={styles.formName} role="cell">{f.name}</span>
                    <span className={styles.formCol} role="cell">
                    <Switch size="sm" isSelected={f.on} isDisabled={!canManage} aria-label={`${f.name} sends leads`} onChange={(on: boolean) => { void save({ meta: { ...capture.meta, forms: capture.meta.forms.map((x) => (x.id === f.id ? { ...x, on } : x)) } }, on ? `${f.name} now sends leads` : `${f.name} no longer sends leads`) }} /></span>
                  </label>
                ))}
              </div>
              <div className={styles.map} role="table" aria-label="Field map">
                <span className={styles.eyebrow}>Field map</span>
                {META_MAP.map(([a, b]) => <div key={a} className={styles.mapRow} role="row"><span role="cell">{a}</span><Icon name="arrow_forward" size={16} /><span role="cell">{b}</span></div>)}
              </div>
              <div className={styles.meta}>
                <span>{last(metaArrivals)}</span>
                {canManage ? <Button appearance="text" iconStart={<Icon name="send" size={18} />} isDisabled={busy !== null || !capture.meta.forms.some((f) => f.on)} onPress={() => { void simulate('meta', capture.meta.forms.find((f) => f.on)?.name) }}>{busy === 'meta' ? 'Arriving…' : 'Try it'}</Button> : null}
              </div>
            </>
          ) : (
            <div className={styles.row}>
              {/* (5-14) the words first, Connect outlined at the card's right — the same place on every card */}
              {/* (the restore 2026-10-31, R-262) the stand-in said here again, as before the calm build */}
              <span className={styles.rowWords}>{canManage ? 'In this demo, Connect adds a sample Facebook page — no login opens.' : 'An Owner or an Admin connects the studio’s Facebook page.'}</span>
              {canManage ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="link" size={20} />} onPress={() => { void save({ meta: { ...capture.meta, connected: true, page: `${studioName.replace(/ Pte\.? Ltd\.?$/i, '')} · Facebook page` } }, 'Meta Lead Ads connected') }}>Connect a Facebook page</Button> : null}
            </div>
          )}
        </section>

        {/* (REG-612, parity Q-36 · I-07) Webhooks — 1.0's Lead Webhooks tab as a stand-in on the DS: a URL per endpoint (a signing key for
            Google, shown once), counters, a log; "Simulate a POST" plays what a real POST would through the same intake. */}
        <section id="webhooks" className={styles.card} aria-labelledby="int-webhooks" data-testid="int-webhooks">
          <div className={styles.cardHead}>
            {/* (the calm UI build 2026-10-27 — 5-15 · W-429 · W-202) the card a studio owner sets up, in his words; the developer's (POST, JSON,
                the field keys) behind "For your developer" */}
            <div className={styles.titleRow}><h2 id="int-webhooks" className={styles.cardTitle}>Other forms (Zapier, Typeform…)</h2><Status on={activeHooks.length > 0} n={activeHooks.length} /></div>
            <p className={styles.cardHelp}>Connect any form tool: make a link, paste it into the tool, and each answer arrives as a lead.</p>
          </div>
          {/* (the restore 2026-10-31, R-263) the three steps and the accepted fields on the card again (the calm build had folded them behind "For
              your developer") — the first step names the button by its calm-build name, Make a link, and a URL is "the link" as the card says it */}
          {/* (the sales demo 2026-11-30, F4) the developer's words — POST, JSON, the accepted fields — behind "For your developer"; nothing removed */}
          <Disclosure title="For your developer" testId="int-webhook-dev">
            <ol className={styles.steps}>
              <li>Make a link below and paste it into your form / integration tool.</li>
              <li>When someone submits the form, a POST request is sent to the link.</li>
              <li>The lead appears in your Leads page — unread, or in Review imported leads when the phone is already known.</li>
            </ol>
            <span className={styles.hint}>Accepted JSON fields: name, phone, email, budget, property_type, notes, source. Also accepts common aliases like full_name, mobile, message.</span>
          </Disclosure>
          {canManage ? (
            <div className={styles.newHook} data-testid="new-webhook">
              <span className={styles.eyebrow}>New link</span>
              <div className={styles.hookForm}>
                <TextField label="Source" mode="select" options={WEBHOOK_PLATFORMS.map((p) => p.label)} value={WEBHOOK_PLATFORMS.find((p) => p.key === platform)!.label} onChange={(v) => setPlatform(WEBHOOK_PLATFORMS.find((p) => p.label === v)?.key ?? 'generic')} helper={WEBHOOK_PLATFORMS.find((p) => p.key === platform)!.help} />
                <TextField label="Source label (optional)" value={hookLabel} onChange={setHookLabel} maxLength={80} trailingIcon={null} helper="Incoming leads are tagged with this source name." />
                <TextField label="Notes (optional)" value={hookNotes} onChange={setHookNotes} maxLength={200} trailingIcon={null} helper="Internal — not shown to clients." />
              </div>
              <div><Button variant="secondary" appearance="outlined" iconStart={<Icon name="add" size={20} />} isDisabled={busy !== null} onPress={() => { void generate() }} data-testid="webhook-make">{busy === 'hook' ? 'Making…' : 'Make a link'}</Button></div>   {/* (W-201) */}
            </div>
          ) : null}
          {created ? (
            <div className={styles.created} role="status" data-testid="webhook-created">
              <span className={styles.createdTitle}>{created.webhook.platform === 'google_ads' ? 'Connect in Google Ads' : created.webhook.platform === 'meta' ? 'Connect Meta via Zapier / Make' : 'Link made'}</span>
              <span className={styles.eyebrow}>The link</span>
              <div className={styles.row}><code className={styles.address} data-testid="webhook-url">{webhookUrl(created.webhook.token)}</code><CopyButton variant="outlined" text={webhookUrl(created.webhook.token)} label="Copy link" done="Link copied" what="link" /></div>
              {created.key ? (
                <>
                  <span className={styles.eyebrow}>Signing key</span>
                  <div className={styles.row}><code className={styles.address} data-testid="webhook-key">{created.key}</code><CopyButton variant="outlined" text={created.key} label="Copy key" done="Key copied" what="signing key" /></div>
                  <span className={styles.hint}>Shown once — copy it now. You can regenerate later, but the old key stops working.</span>
                </>
              ) : null}
              <ol className={styles.steps}>{setupSteps(created.webhook.platform).map((step) => <li key={step}>{step}</li>)}</ol>
              <div><Button appearance="text" onPress={() => setCreated(null)}>Done</Button></div>
            </div>
          ) : null}
          {activeHooks.length ? (
            <ul className={styles.hooks} aria-label="Webhook endpoints">
              {activeHooks.map((w) => (
                <li key={w.id} className={styles.hook} data-testid="webhook-row">
                  {/* (5-24) the platform is the label's quiet second word, not a capital tag */}
                  <div className={styles.hookHead}><span className={styles.hookLabel}>{w.label}</span><span className={styles.hint}>{WEBHOOK_PLATFORMS.find((p) => p.key === w.platform)?.label ?? w.platform}</span>{w.notes ? <span className={styles.hint}>· {w.notes}</span> : null}</div>
                  <div className={styles.meta} data-testid="webhook-counters"><span>{w.received} received</span><span>{w.created} created</span><span>{w.duplicates} {w.duplicates === 1 ? 'duplicate' : 'duplicates'}</span><span>{w.lastAt ? `Last: ${displayDateTimeDotNear(new Date(w.lastAt), now)}` : 'No requests received yet.'}</span></div>
                  <div className={styles.row}>
                    {/* (sweep S4 #17) the URL carries the endpoint's secret token — only Owners and Admins are sent it, and only they copy it */}
                    {canManage && w.token ? <CopyButton text={webhookUrl(w.token)} label="Copy link" done="Link copied" what="link" /> : null}
                    {/* (the restore 2026-10-31, R-264) Try it · Regenerate · Revoke on the row again (the calm build had put them in the link's ⋮) —
                        (W-377) "Try it", the calm build's word for "Simulate a POST (demo)" */}
                    {canManage ? (
                      <>
                        <Button appearance="text" iconStart={<Icon name="send" size={18} />} isDisabled={busy !== null} onPress={() => { void post(w) }}>{busy === w.id ? 'Arriving…' : 'Try it'}</Button>
                        <Button appearance="text" iconStart={<Icon name="refresh" size={18} />} onPress={() => setConfirm({ kind: 'regen', w })}>Regenerate</Button>
                        <Button appearance="text" iconStart={<Icon name="delete" size={18} />} onPress={() => setConfirm({ kind: 'revoke', w })}>Revoke</Button>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : <span className={styles.hint} data-testid="webhooks-empty">No links yet. Make one above to start receiving leads from another form.</span>}
          {capture.webhookLog.length ? (
            <div className={styles.log} data-testid="webhook-log">
              <span className={styles.eyebrow}>Recent activity</span>
              <ul className={styles.logList}>
                {capture.webhookLog.slice(0, 10).map((e) => (
                  <li key={`${e.at}-${e.name}`} className={styles.logRow}><MetaChip color={e.outcome === 'created' ? 'green' : 'yellow'}>{e.outcome === 'created' ? 'Created' : 'Duplicate'}</MetaChip><span>{e.name}</span><span className={styles.hint}>{capture.webhooks.find((w) => w.id === e.webhookId)?.label ?? 'Webhook'} · {displayDateTimeDotNear(new Date(e.at), now)}</span></li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {/* (REG-612, parity Q-36 · I-10) Email lead sources — 1.0's Gmail ingestion as a stand-in: an inbox, the platforms to monitor, Sync now. */}
        <section id="gmail" className={styles.card} aria-labelledby="int-gmail" data-testid="int-gmail">
          <div className={styles.cardHead}>
            <div className={styles.titleRow}><h2 id="int-gmail" className={styles.cardTitle}>Leads by email (Gmail)</h2><Status on={email.connected} /></div>   {/* (W-180) */}
            <p className={styles.cardHelp}>Leads that arrive by email from the portals — Homereno, Houzz, Renopedia and more — are read and added to the listing with the portal as their source; a known phone waits in Review imported leads.</p>
            <SimulatedLine k="gmail" on={simulated.gmail} />
          </div>
          {/* (UAT round 2026-11-02, rows 640 + 638) what connecting Gmail lets OpenMaison read — the same lines before and after connecting */}
          <ReadNote testId="int-gmail-read" rows={[
            ['What it asks for', `Google’s read-only permission for the one inbox you connect${email.connected && email.address ? ` (${email.address})` : ''}, and that inbox’s address. It can’t send, change or delete your mail.`],
            ['Which emails', <span key="which" data-testid="int-gmail-read-domains">{`Only mail from ${shownDomains.length ? shownDomains.join(' · ') : 'the platforms and domains you tick below'} — new mail since the last sync.`}</span>],
            ['What we keep', 'Each enquiry as a lead — the name, mobile, email, budget, property type and the message — and which emails were read, so none comes in twice.'],
            ['Everything else', 'Never opened, read or kept.'],
            ['The private way', <span key="private">Connect an inbox you use only for enquiries, or use the <HelpLink href="#email" testId="int-gmail-read-forward">forwarding address</HelpLink> instead — then we see only what your form sends or you forward.</span>],
            ['Stop any time', 'Disconnect ends the access at once.'],
          ]} />
          {email.connected ? (
            <>
              <div className={styles.row}><code className={styles.address} data-testid="gmail-address">{email.address}</code><span className={styles.hint}>{email.lastSyncAt ? `Last sync: ${displayDateTimeDotNear(new Date(email.lastSyncAt), now)}` : 'Not yet synced'}</span></div>
              <div className={styles.forms}>
                <span className={styles.eyebrow}>Platforms to monitor</span>
                {/* (REG-614) The house chips; the custom domains below are the DS Tag with its remove, as the lead form's picked members. */}
                <Chips multiple label="Platforms to monitor" options={emailPlatforms} value={email.platforms.filter((x) => emailPlatforms.includes(x as never))} disabled={!canManage}
                       onChange={(platforms) => { const added = platforms.find((x) => !email.platforms.includes(x)); const gone = email.platforms.find((x) => !platforms.includes(x)); void save({ email: { ...email, platforms } }, added ? `${added} monitored` : `${gone} no longer monitored`) }} />
              </div>
              <div className={styles.forms}>
                <span className={styles.eyebrow}>Custom domains</span>
                <div className={styles.chips}>
                  {email.custom.map((d) => canManage ? (
                    <button key={d} type="button" className={styles.tagBtn} aria-label={`Remove ${d}`} onClick={() => { void save({ email: { ...email, custom: email.custom.filter((x) => x !== d) } }, `${d} removed`) }}>
                      <TagChip appearance="outlined" iconEnd={<Icon name="close" size={12} />}>{d}</TagChip>
                    </button>
                  ) : <TagChip key={d} appearance="outlined">{d}</TagChip>)}
                  {!email.custom.length ? <span className={styles.hint}>None yet.</span> : null}
                </div>
                {canManage ? <div className={styles.addDomain}><TextField label="Add a domain" value={domain} onChange={setDomain} maxLength={60} trailingIcon={null} placeholder="@example.com" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDomain() } }} /><Button variant="secondary" appearance="outlined" onPress={addDomain} isDisabled={!domain.trim()}>Add</Button></div> : null}
              </div>
              <div className={styles.stats} data-testid="gmail-stats">
                <span className={styles.eyebrow}>Last sync</span>
                <div className={styles.statRow}>
                  {([['Emails found', email.stats.found], ['Leads created', email.stats.created], ['Duplicates', email.stats.duplicates], ['Parse fails', email.stats.failed]] as [string, number][]).map(([l, n]) => <StatTile size="compact" key={l} label={l} value={n} />)}
                </div>
              </div>
              <div className={styles.row} data-testid="gmail-sync-row">
                {canManage ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="refresh" size={20} />} isDisabled={busy !== null || email.platforms.length + email.custom.length === 0} onPress={() => { void sync() }}>{busy === 'gmail' ? 'Syncing…' : 'Sync now'}</Button> : null}   {/* (5-14 · T-03) no filled button on a page of connections */}
                {canManage ? <Button variant="secondary" appearance="outlined" onPress={() => { void disconnect() }}>Disconnect</Button> : null}
              </div>
            </>
          ) : (
            <div className={styles.row}>
              <div className={styles.emptyMail}><span className={styles.emptyTitle}>No email accounts connected</span><span className={styles.hint}>Connect your Gmail to automatically import leads from Homereno, Houzz, Renopedia and more.</span></div>
              {canManage ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="mail" size={20} />} onPress={() => { void connect() }}>Connect Gmail</Button> : null}
            </div>
          )}
        </section>

        {/* (one-home N-09) Xero, live: its connection's one home — the state, Connect and Disconnect (gaps build F2 — F2-Q13's simulated
            connection, the same actions); the organisations, the mapping and the sync log stay Finance › Xero's (simplify S-11: the Accounting tab
            renamed), a link away. */}
        {xero ? (   /* (S44O — call C6) the books' card — not Marketing's */
        <section id="xero" className={styles.card} aria-labelledby="int-xero" data-testid="int-xero">
          <div className={styles.cardHead}>
            <div className={styles.titleRow}><h2 id="int-xero" className={styles.cardTitle}>Xero</h2><Status on={xero.connected} /></div>
            <p className={styles.cardHelp}>The studio’s books pushed to Xero — clients and vendors as contacts, invoices sent, credit notes, the payments that count, supplier bills, approved expenses and payments out. Unapproved money is never pushed.{canManage ? <> The organisations, the accounts and tax codes and the sync log are in <HelpLink href="/company/finance/accounting" testId="int-xero-open">Finance › Xero</HelpLink>.</> : null}</p>
            <SimulatedLine k="xero" on={simulated.xero} />
          </div>
          {xero.connected ? (
            <div className={styles.row}>
              <span className={styles.hint} data-testid="int-xero-line">Connected {xero.connectedAt ? displayDateTimeDotNear(new Date(xero.connectedAt), now) : ''}{xero.by ? ` by ${xero.by}` : ''} · {xero.lastSyncAt ? `Last sync: ${displayDateTimeDotNear(new Date(xero.lastSyncAt), now)}` : 'Not yet synced'}</span>
              {canManage ? <Button variant="secondary" appearance="outlined" isDisabled={busy !== null} onPress={() => { void xeroStep('xero', 'disconnect Xero', () => disconnectXero(), { message: 'Xero disconnected — the sync log stays' }) }} data-testid="int-xero-disconnect">Disconnect</Button> : null}
            </div>
          ) : (
            <div className={styles.row}>
              <div className={styles.emptyMail}><span className={styles.emptyTitle}>Xero is not connected</span><span className={styles.hint}>{canManage ? 'Connect it and pick the organisation for each issuing entity; the accounts and tax codes are mapped for you.' : 'An Owner or an Admin connects Xero.'}</span></div>
              {canManage ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="link" size={20} />} isDisabled={busy !== null} onPress={() => { void xeroStep('xero', 'connect Xero', () => connectXero(), { message: 'Xero connected — accounts and tax codes mapped', actionLabel: 'Open Xero', onAction: () => router.push('/company/finance/accounting') }) }} data-testid="int-xero-connect">Connect Xero</Button> : null}
            </div>
          )}
        </section>
        ) : null}

        {/* (pending modules S23 — the held card's "Google Calendar invites") Calendar invites, live in their honest form: every meeting's
            invitation link carries Add to calendar — Google Calendar's own event page filled in, and the invite file Apple Calendar, Outlook and
            the rest open (app/meeting/[token]). Nothing to connect, so nothing to press; a two-way sync with the studio's own Google Calendar is
            the developers' (pending modules S34). Xero's card pattern, read-only. (pending modules S23) (invented copy) */}
        <section id="calendar" className={styles.card} aria-labelledby="int-calendar" data-testid="int-calendar">
          <div className={styles.cardHead}>
            <div className={styles.titleRow}><h2 id="int-calendar" className={styles.cardTitle}>Calendar invites</h2><span className={styles.hint}>No set-up needed</span></div>   {/* (W-336) not a status: nothing to connect */}
            <p className={styles.cardHelp}>Every meeting’s invitation adds to Google Calendar, Apple Calendar or Outlook from its link — Google opens its own event page filled in, the others take the invite file. Send the invitation from a meeting in <HelpLink href="/meetings" testId="int-calendar-open">Meetings</HelpLink>.</p>
          </div>
          {/* (pending modules S34) the studio's own calendar is a slot (lib/meetings/calendar-sync.ts): while it is empty, the line says it comes later */}
          <span className={styles.hint} data-testid="int-calendar-line">{simulated.calendar ? 'Syncing your studio’s own Google Calendar both ways comes later.' : 'Every meeting is in your studio’s own calendar too, kept in step as it changes.'}</span>
        </section>

        <section className={styles.card} aria-labelledby="int-soon">
          <div className={styles.cardHead}><h2 id="int-soon" className={styles.cardTitle}>Coming</h2></div>
          <ul className={styles.soon}>
            {/* (one-home N-09) Xero left Coming for its own card above; (pending modules S23) Google Calendar too — Calendar invites; Zoho Books stays to come */}
            <li><span><strong>Zoho Books</strong> — invoices and payments two ways.</span><Tooltip label="Zoho Books isn’t available yet"><span><Button appearance="text" isDisabled>Notify me</Button></span></Tooltip></li>   {/* (the sales demo 2026-11-30, audit C) rests with its reason — it was a press that only said "Coming soon" */}
          </ul>
        </section>
      </div>
      <ConfirmDialog open={!!confirm} title={confirm?.kind === 'regen' ? 'Regenerate the token?' : 'Revoke this webhook?'} message={confirm?.kind === 'regen' ? 'The old URL will stop working immediately.' : 'Any external system using it will stop receiving leads.'} confirmLabel={confirm?.kind === 'regen' ? 'Regenerate' : 'Revoke'} tone={confirm?.kind === 'regen' ? 'primary' : 'danger'}
                     onCancel={() => setConfirm(null)} onConfirm={() => { const c = confirm; setConfirm(null); if (c) void (c.kind === 'regen' ? regen(c.w) : revoke(c.w)) }} />
    </CompanyShell>
  )
}
