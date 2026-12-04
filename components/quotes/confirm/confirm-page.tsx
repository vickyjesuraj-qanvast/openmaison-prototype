'use client'

import { useEffect, useMemo, useState } from 'react'
import { CountersignLine } from '@/components/contracts/sign/countersign-line'   // (UAT round 2026-11-01, rows 621 · 623)
import { printPaper } from '@/lib/paper-print'   // (pending modules S34) every paper's Download PDF, one call
import { useRouter } from 'next/navigation'
import { Button, Checkbox, TextArea } from '@/components/ds'
import { DangerButton, Dialog } from '@/components/om/dialog'
import { QuoteStage, readingLineCount } from './quote-stage'
import { useClientPhoneModel, waNumber } from './client-layout'
import { Icon } from '@/components/om/icon'
import { PrivateLinkBadge } from './private-link-badge'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { displayDate, displayDateLong, daysFromToday } from '@/lib/format'
import { docTotals } from '@/lib/templates/data'
import { money2 } from '@/lib/quotes/math'
import type { ClientQuote } from '@/lib/quotes/client-quote'
import { askQuoteChange, confirmQuoteOnline } from '@/app/quotes/actions'
import { stampQuoteSeen } from '@/app/quotes/seen-actions'
import { declineVariationOnline } from '@/app/quotes/decline-actions'
import { DECLINE_NOTE_MAX } from '@/lib/projects/decline'
import type { ConfirmExtras } from '@/lib/quotes/confirm-data'
import shell from '@/components/contracts/sign/signing-page.module.css'
import styles from './confirm-page.module.css'
import { setFlagPref } from '@/lib/prefs'
import { QUOTE_CODE_SHAPE } from '@/lib/quotes/link-code-shape'   // (card p1-c5)
import { usesRNames } from '@/lib/quotes/diff'   // (UAT round 2026-11-01, wave A — item 5) a number that carries R2 names the version itself
import { GradeChoice } from '@/components/quotes/grades/grade-choice'   // (UAT round 2026-11-01, wave C — item 1) two grades
import { chooseWords, gradeLabel, gradeName, PICK_RULE, type GradeNo } from '@/lib/quotes/grades'

/**
 * The confirmation page (REG-587; Mavid's flow — "send for confirmation to the customer" before the T&Cs): the client's side of
 * the link the studio shares on WhatsApp. The signing page's shell (REG-534) — the studio's letterhead bar, the quote exactly as
 * the preview prints it (the quote's own client view, no internal marks), and a card: read → type your name → Confirm. Confirming
 * marks the quote Confirmed with the name typed; the agreement and the signature follow on the contract the studio raises from it.
 * Already confirmed (or signed), the card says so.
 *
 * (Quotes on the move, K4 — P-12 · A-14 · A-15 · A-16 · A-17, the owner's "please go ahead" 2026-10-22) On the phone model (a phone, a tablet
 * held upright — client-layout.ts) the page reads first: a TOTAL card (the amount, the lines, valid until, View as printed) → the reading
 * cards → the optional works and the files → a STICKY bar at every scroll (Ask for a change · Confirm quote, 48 tall). Confirm opens a short
 * sheet: the name, the one line of fine print, Confirm. "As printed" opens the viewer (quote-stage.tsx). The desk's card stays as it was; the
 * CSS decides which the first paint shows, so a phone never flashes the desk's card.
 */
export function ConfirmPage({ token, data, extras }: { /** (pending modules S04) the link's own token — every answer goes through it */ token: string
  /** (S04) the quote as the print reads it — no cost, mark-up, rebate, vendor or record ids */ data: ClientQuote
  /** (REG-626) whether the link is open yet, the optional works to pick, the files shared */ extras: ConfirmExtras }) {
  const { quote, design, brand } = data
  const router = useRouter()
  const snackbar = useSnackbar()
  useEffect(() => { setFlagPref(QUOTE_CODE_SHAPE, false) }, [])   // (the pending calls build 2026-11-03, card p1-c5) the quote showed: the loader draws it next time
  const totals = useMemo(() => docTotals(data.data), [data.data])
  const studioName = data.data.studio.name
  const clientName = data.data.client.name
  const signed = quote.status === 'Signed'
  /* (Projects round 5, F-07) a variation order: approved on this page, it moves the contract — the card says so in its own words */
  const vo = extras.variation ?? null
  const noun = vo ? 'variation order' : 'quote'
  const [confirmed, setConfirmed] = useState<{ by: string; at: Date } | null>(quote.confirmedAt ? { by: quote.confirmedBy ?? clientName, at: new Date(quote.confirmedAt) } : null)
  const [name, setName] = useState(clientName)
  const [busy, setBusy] = useState(false)
  /* (REG-626, parity Q-32) The optional works the client may add — shown only while the quote's client view prints them.
     (S44Q — row 357) Settings decides whether the client ticks them here (`extras.picks`, on as always) or reads them and asks to add one. */
  const optional = data.view.optionalWorks ? extras.optional : []
  const picking = extras.picks
  const [picks, setPicks] = useState<Set<string>>(() => new Set(extras.optional.filter((o) => o.choice === 'want').map((o) => o.id)))
  const pickedMinor = picking ? optional.filter((o) => picks.has(o.id)).reduce((s, o) => s + o.minor, 0) : 0
  const toggle = (id: string, on: boolean) => setPicks((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })
  const wanted = extras.optional.filter((o) => o.choice === 'want')
  /* (UAT round 2026-11-01, wave C — item 1; his option B and answer a, the proposal's phone drawing) Two grades offered: the client picks one before
     confirming — required, never a default; the Confirm names it, the total is that grade's, the cards lead with it. Chosen, the card says so. */
  const g = vo ? null : extras.grades ?? null
  const choosing = !!g && !g.picked
  const [grade, setGrade] = useState<GradeNo | null>(g?.picked ?? null)
  const shownTotal = g && grade ? g.amounts[grade - 1]! : totals.totalMinor
  const confirmWord = choosing && g && grade ? `Confirm with ${gradeName(g, grade)}` : 'Confirm quote'   // (the drawing's words)
  const bothTotals = g ? `${gradeName(g, 1)} ${money2(g.amounts[0])} · ${gradeName(g, 2)} ${money2(g.amounts[1])}` : ''

  /* (pending modules S04 — card: "'Viewed' on the quote link … the follow-up cue") The page's first ask from a browser that ran it says the client
     opened the quote — a chat app drawing the link's card runs no script, so it never counts. Only while the quote shows (never "Not ready yet"). */
  const shows = extras.open || !!quote.confirmedAt || quote.status === 'Signed'
  /* (4-34) the client's clock, read once: a quote still open past its Valid until says the price may have moved */
  const [openedAt] = useState(() => Date.now())
  const passed = !quote.confirmedAt && quote.status !== 'Signed' && !!data.data.quote.validUntil && daysFromToday(new Date(data.data.quote.validUntil), openedAt) < 0   /* (Vicky's pending calls 2026-11-25, R10-7) before the studio's today */
  useEffect(() => { if (shows) void stampQuoteSeen({ token, via: 'confirm' }).catch(() => {}) }, [token, shows])
  /* (UX audit Q6 → K4, P-12) On the phone model the lines read as cards; "View as printed" opens the A4 in the viewer (the stage's). */
  const phone = useClientPhoneModel()
  const [printed, setPrinted] = useState(false)
  const [pages, setPages] = useState(0)
  const lines = useMemo(() => readingLineCount(design, data.data, data.view), [design, data.data, data.view])
  /* (UX audit Q6) Ask for a change: the client's words to the designer on WhatsApp (opened on the press — a popup blocker eats one opened
     after the round trip, REG-534) and to the studio's bell (`askQuoteChange`). */
  const [askOpen, setAskOpen] = useState(false)
  const [askNote, setAskNote] = useState('')
  const [asked, setAsked] = useState(false)
  const ask = () => {
    const who = name.trim() || clientName
    const note = askNote.trim()
    const to = waNumber(extras.designer.phone)
    const text = `Hi ${extras.designer.name.split(' ')[0]}, it’s ${who} about ${noun} ${quote.number}. ${note || `I’d like to ask for a change before I ${vo ? 'approve' : 'confirm'}.`}`   // (REG-1055) a variation order is named as one
    setAskOpen(false)
    if (to) window.open(`https://wa.me/${to}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    void askQuoteChange(token, { name: who, note }).then((r) => {
      if ('error' in r) { snackbar({ message: `Couldn’t send your request — ${r.error.replace(/^./, (c) => c.toLowerCase())}` }); return }
      setAsked(true); snackbar({ message: `${studioName} has your request — finish your message in WhatsApp` })
    }, () => snackbar({ message: 'Couldn’t send your request — please try again' }))
  }

  /* (gaps build D, item 2 — M-07; 1.0's Reject, I-293) A variation order can be declined on the record, with a reason: the order goes back
     to the studio (Money says so, the team is told) and this card says it was declined. The dialog closes only once the answer lands. */
  const [declined, setDeclined] = useState<{ at: number; note: string | null; by: string | null } | null>(vo?.declined ?? null)
  const [declineOpen, setDeclineOpen] = useState(false)
  const [declineNote, setDeclineNote] = useState('')
  const [declineTried, setDeclineTried] = useState(false)
  const [declining, setDeclining] = useState(false)
  const decline = async () => {
    const note = declineNote.trim()
    if (!note) { setDeclineTried(true); return }
    if (declining) return
    setDeclining(true)
    try {
      const r = await declineVariationOnline(token, { name: name.trim() || clientName, note })
      if ('error' in r) { snackbar({ message: `Couldn’t send your answer — ${r.error.replace(/^./, (c) => c.toLowerCase())}` }); return }
      setDeclined({ at: r.declinedAt, note, by: r.by }); setDeclineOpen(false); setConfirmOpen(false)
      snackbar({ message: `${studioName} has your answer — ${extras.designer.name.split(' ')[0]} will be in touch` })
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t send your answer — please try again' }) } finally { setDeclining(false) }
  }

  /* (K4 — P-12) The phone's Confirm: a short sheet — the name, the fine print, Confirm — opened from the sticky bar; it closes once the answer lands. */
  const [confirmOpen, setConfirmOpen] = useState(false)
  const confirm = async () => {
    if (!name.trim() || busy) return
    if (choosing && !grade) { snackbar({ message: PICK_RULE }); return }   // (wave C — item 1)
    setBusy(true)
    try {
      const r = await confirmQuoteOnline(token, name.trim(), picking ? [...picks] : [], choosing ? grade : null)
      if ('error' in r) { snackbar({ message: r.error }); return }   // (wave C — item 1) the server's own rule
      setConfirmed({ by: r.by, at: new Date(r.confirmedAt) })
      setConfirmOpen(false)
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t confirm — please try again' }); router.refresh() } finally { setBusy(false) }   // (UAT round 2026-11-01, QS2 — rows 514 · 515) a link closed while the page was open shows its notice
  }
  const download = () => { if (phone && !printed) { setPrinted(true); window.setTimeout(() => printPaper(), 600) } else printPaper() }   /* (UX audit Q6) a phone reading the cards prints the A4 — through the viewer now */
  const state: 'signed' | 'confirmed' | 'declined' | 'not-ready' | 'open' = signed ? 'signed' : confirmed ? 'confirmed' : vo && declined ? 'declined' : !extras.open ? 'not-ready' : 'open'
  const firstName = clientName.split(' ')[0]
  const designerFirst = extras.designer.name.split(' ')[0]

  /* The pieces the desk's card and the phone's flow share — rendered once, where the model puts them. */
  const optionalBlock = optional.length && state === 'open' ? (picking ? (
    <div className={styles.optional} data-testid="confirm-optional">
      <span className={shell.eyebrow}>Optional works</span>
      <p className={shell.fine}>Tick the ones you’d like added. {studioName} will update the quote with them.</p>
      <ul className={styles.optionalList}>
        {optional.map((o) => (
          <li key={o.id}>
            <label className={styles.optionalRow}>
              <Checkbox isSelected={picks.has(o.id)} onChange={(on: boolean) => toggle(o.id, on)} aria-label={`Add ${o.name}`} />
              <span className={styles.optionalName}>{o.name}</span>
              <span className={styles.optionalPrice}>{money2(o.minor)}{o.withGst ? <span className={styles.optionalGst}> with GST</span> : null}</span>
            </label>
          </li>
        ))}
      </ul>
      {pickedMinor ? <div className={styles.total} data-testid="confirm-with-picks"><span>With your picks</span><strong>{money2(shownTotal + pickedMinor)}</strong></div> : null}
    </div>
  ) : (
    /* (S44Q — row 357, his UAT ask 2026-10-15) the studio keeps the picking: the works and their prices, read-only, and a press that asks the
       designer to add one (the Ask for a change dialog, the work named). *(invented copy)* */
    <div className={styles.optional} data-testid="confirm-optional" data-readonly="">
      <span className={shell.eyebrow}>Optional works</span>
      <p className={shell.fine}>Not in the total. To add one, ask {designerFirst} — they’ll update the quote.</p>
      <ul className={styles.optionalList}>
        {optional.map((o) => (
          <li key={o.id} className={styles.optionalAsk} data-testid="confirm-optional-row">
            <span className={styles.optionalName}>{o.name}</span>
            <span className={styles.optionalPrice}>{money2(o.minor)}{o.withGst ? <span className={styles.optionalGst}> with GST</span> : null}</span>
            <span className={styles.optionalAskPress}>
              <Button appearance="text" onPress={() => { setAskNote(`Please add “${o.name}” to my quote.`); setAskOpen(true) }} data-testid="confirm-optional-ask">{`Ask ${designerFirst} to add it`}</Button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )) : null
  /* (REG-626, parity §8.2 · E-91) The files the studio shares with the quote — its Files section's "Show in client view". */
  const filesBlock = extras.files.length && (extras.open || confirmed || signed) ? (
    <div className={styles.files} data-testid="confirm-files">
      <span className={shell.eyebrow}>Files from {studioName}</span>
      <ul className={styles.fileList}>
        {extras.files.map((f) => (
          <li key={f.id} className={styles.fileRow}>
            <Icon name={f.kind === 'pdf' ? 'picture_as_pdf' : 'image'} size={20} weight={300} />
            {f.thumb ? <a href={f.thumb} target="_blank" rel="noopener noreferrer" className={styles.fileLink}>{f.name}</a> : <span className={styles.fileName}>{f.name}</span>}
          </li>
        ))}
      </ul>
    </div>
  ) : null
  const words = vo
    ? <>Hi {firstName}, please read the changes{vo.quote ? <> to <b data-testid="confirm-vo-quote">{vo.quote.number}</b>, the quote you signed</> : null}. When you’re happy with them, type your name and approve — your contract with {studioName} goes from {money2(vo.before)} to {money2(vo.after)}.</>   /* (Round 19, ASK-E — REG-8074) the quote named when there is no project */
    : <>Hi {firstName}, please read the quote. When you’re happy to go ahead, type your name and confirm — the agreement and the signature come after.</>
  const fine = vo ? `Approving tells ${studioName} you accept these changes to your contract. It is not a signature.` : `Confirming tells ${studioName} you accept this quote as shown. It is not a signature.`

  return (
    <div className={shell.page} data-testid="confirm-page">
      <header className={shell.top}>
        <span className={shell.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {brand.logo ? <img className={shell.logo} src={brand.logo} alt="" /> : null}
          <span className={shell.studio}>{studioName}</span>
        </span>
        <PrivateLinkBadge />   {/* (the calm UI build 2026-10-27, 4-09 · W-028) one badge on every client page */}
      </header>
      <div className={`${shell.body} ${styles.pageBody}`}>
        {/* (K4 — P-12) The phone model's total card: what the quote comes to, before the reading — drawn there only (confirm-page.module.css) */}
        {shows && choosing && g && state === 'open' ? (
          /* (wave C — item 1, the proposal's phone drawing) the grade cards come first; the sticky bar's total and its Confirm follow the pick */
          <section className={styles.totalCard} aria-label={chooseWords(g)} data-testid="confirm-grade-card">
            <span className={shell.eyebrow}>{quote.number}{quote.version > 1 && !usesRNames(quote.number, quote.version) ? ` · version ${quote.version}` : ''}</span>
            <GradeChoice grades={g} value={grade} onChange={setGrade} testId="confirm-grade-phone" />
            <span className={styles.totalAction}><Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="description" size={20} />} onPress={() => setPrinted(true)} data-testid="view-as-printed">See it as printed</Button></span>
          </section>
        ) : shows ? (
          <section className={styles.totalCard} aria-label={vo ? 'This variation order' : 'This quote'} data-testid="confirm-total-card">
            <span className={shell.eyebrow}>{quote.number}{quote.version > 1 && !usesRNames(quote.number, quote.version) ? ` · version ${quote.version}` : ''}</span>
            <span className={styles.bigLabel}>{vo ? 'Change to the contract' : g && g.picked ? `Total with ${gradeName(g, g.picked)}` : 'Total'}</span>
            <strong className={styles.bigAmount}>{vo && totals.totalMinor > 0 ? '+' : ''}{money2(totals.totalMinor)}</strong>
            <span className={styles.totalLine}>
              {lines ? `${lines} ${lines === 1 ? 'item' : 'items'}` : null}
              {lines && data.data.quote.validUntil && !passed ? ' · ' : null}
              {data.data.quote.validUntil && !passed ? `valid until ${displayDate(data.data.quote.validUntil)}` : null}
              {vo ? `${lines ? ' · ' : ''}${vo.quote ? `a change to ${vo.quote.number} · ` : ''}your contract goes from ${money2(vo.before)} to ${money2(vo.after)}` : null}
            </span>
            {/* (the calm UI build 2026-10-27, 4-34 · W-419) a price past its Valid until says so beside the total — never "valid until" a passed day */}
            {passed && data.data.quote.validUntil ? <span className={styles.totalLine} data-testid="confirm-validity-passed">This price was valid until {displayDate(data.data.quote.validUntil)} — ask {designerFirst} if it still stands.</span> : null}
            <span className={styles.totalAction}><Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="description" size={20} />} onPress={() => setPrinted(true)} data-testid="view-as-printed">See it as printed</Button></span>
          </section>
        ) : null}
        {/* (sweep S1) a link opened before the studio sent the quote shows nothing of it — no draft, no prices — only the card's "Not ready yet" */}
        <QuoteStage design={design} brand={brand} data={data.data} view={data.view} totalMinor={totals.totalMinor} show={shows || !!confirmed}
                    printed={printed} onPrinted={setPrinted} onPages={setPages} grade={choosing && state === 'open' ? grade : null} />   {/* (wave C — item 1) the cards lead with the grade the client holds */}
        {/* (K4 — P-12) the phone model's optional works and files, after the reading and before the bar */}
        {phone && (optionalBlock || filesBlock) ? <section className={styles.phoneExtras} aria-label="More on this quote" data-testid="confirm-extras">{optionalBlock}{filesBlock}</section> : null}
        <aside className={`${shell.card} ${styles.card}`} aria-label={vo ? 'Approve this variation order' : 'Confirm this quote'} data-state={state === 'signed' ? 'signed' : state === 'confirmed' ? 'confirmed' : 'open'}>
          {state === 'signed' ? (
            <>
              <span className={shell.done}><Icon name="check_circle" size={40} /></span>
              <h2 className={shell.cardTitle}>Signed</h2>
              <p className={shell.cardText}>This quote is signed. {studioName} keeps a copy of the agreement with you.</p>
              <CountersignLine cs={data.data.countersign} />   {/* (UAT round 2026-11-01, rows 621 · 623) */}
            </>
          ) : state === 'confirmed' && confirmed ? (
            <>
              <span className={shell.done}><Icon name="check_circle" size={40} /></span>
              <h2 className={shell.cardTitle}>{vo ? 'Approved' : 'Confirmed'}</h2>
              {vo ? <p className={shell.cardText} data-testid="vo-approved">Approved by <strong>{confirmed.by}</strong> on {displayDateLong(confirmed.at)}. Your contract with {studioName} is now {money2(vo.after)}.</p>
                : <p className={shell.cardText}>Confirmed by <strong>{confirmed.by}</strong> on {displayDateLong(confirmed.at)}. {studioName} will send the agreement for your signature next.</p>}
              {g && g.picked ? <p className={shell.cardText} data-testid="confirm-chosen">{`You chose ${gradeLabel(g, g.picked)} — ${money2(g.amounts[g.picked - 1]!)} with GST.`}</p> : null}   {/* (wave C — item 1; invented copy) */}
              <CountersignLine cs={data.data.countersign} />   {/* (UAT round 2026-11-01, rows 621 · 623) the studio countersigns next — or did */}
              {wanted.length ? <p className={shell.cardText} data-testid="confirm-wanted">You asked for {wanted.map((o) => o.name).join(', ')} as well — {studioName} will add {wanted.length === 1 ? 'it' : 'them'} to the quote.</p> : null}
              <Button variant="secondary" appearance="outlined" iconStart={<Icon name="download" size={20} />} onPress={download}>Download a copy</Button>   {/* (UX audit Q6) a phone reading the cards prints the A4 */}
            </>
          ) : state === 'declined' && vo && declined ? (
            /* (gaps build D, item 2) declined on this page: the answer stays; the studio revises it or sends it again */
            <>
              <span className={styles.declinedMark}><Icon name="cancel" size={40} /></span>
              <h2 className={shell.cardTitle} data-testid="vo-declined-title">Declined</h2>
              <p className={shell.cardText} data-testid="vo-declined">{`${declined.by ?? clientName} declined this variation order on ${displayDateLong(new Date(declined.at))}. Your contract with ${studioName} stays at ${money2(vo.before)}.`}</p>
              {declined.note ? <p className={styles.declinedNote}>{`“${declined.note}”`}</p> : null}
              <p className={shell.fine}>{`${extras.designer.name} will be in touch — a changed order comes to you as a new link.`}</p>
            </>
          ) : state === 'not-ready' ? (
            /* (REG-626, parity §8.2 · E-110) A link opened before the studio sent the quote: nothing to confirm yet. */
            <>
              <span className={shell.eyebrow}>{quote.number}</span>
              <h2 className={shell.cardTitle} data-testid="confirm-not-ready">Not ready yet</h2>
              {/* (S42 B-24) a client who had version 1 reads that it is being updated, in the view-only link's words — never "still preparing" */}
              <p className={shell.cardText} data-testid="confirm-not-ready-why">{quote.version > 1 ? `${studioName} is updating this ${noun}. It’ll be back here once it’s ready.` : `${studioName} is still preparing this ${noun}. They will send it to you when it is ready to ${vo ? 'approve' : 'confirm'}.`}</p>
            </>
          ) : (
            <>
              <span className={shell.eyebrow}>{quote.number}{pages > 1 ? ` · ${pages} pages` : ''}</span>
              <h2 className={shell.cardTitle}>{vo ? 'Approve this variation order' : 'Confirm this quote'}</h2>
              {vo ? <p className={shell.cardText} data-testid="vo-confirm">{words}</p> : <p className={shell.cardText}>{words}</p>}
              {choosing && g ? <GradeChoice grades={g} value={grade} onChange={setGrade} testId="confirm-grade" /> : null}   {/* (wave C — item 1) first, the pick */}
              <div className={styles.total} data-testid="confirm-total"><span>{vo ? 'Change to the contract' : choosing && g && grade ? `Total with ${gradeName(g, grade)}` : 'Total'}</span><strong>{vo && totals.totalMinor > 0 ? '+' : ''}{choosing && !grade ? bothTotals : money2(shownTotal)}</strong></div>
              {phone ? null : optionalBlock}
              <TextField label="Your full name" required value={name} onChange={setName} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void confirm() } }} />
              <p className={shell.fine}>{fine}</p>
              {choosing && !grade ? <p className={shell.fine} data-testid="confirm-pick-rule">{PICK_RULE}</p> : null}
              <Button isDisabled={!name.trim() || busy || (choosing && !grade)} onPress={() => { void confirm() }} data-testid="confirm-primary">{busy ? (vo ? 'Approving…' : 'Confirming…') : vo ? 'Approve the changes' : confirmWord}</Button>
              {/* (UX audit Q6) Not ready to confirm? Ask for a change — the designer on WhatsApp, the studio told. */}
              <Button variant="secondary" appearance="outlined" iconStart={<Icon name="chat" size={20} />} onPress={() => { setAskNote(''); setAskOpen(true) }} data-testid="ask-change">Ask for a change</Button>
              {asked ? <p className={shell.fine} data-testid="ask-sent">You asked for a change — {extras.designer.name} will get back to you.</p> : null}
              {/* (gaps build D, item 2) a no on the record — the order goes back to the studio with the reason */}
              {vo ? <Button appearance="text" onPress={() => { setDeclineNote(''); setDeclineTried(false); setDeclineOpen(true) }} data-testid="vo-decline">Decline the changes</Button> : null}
            </>
          )}
          {phone ? null : filesBlock}
        </aside>
        {/* (K4 — P-12 · A-14) The phone model's sticky bar: the one thing this state needs, in reach at every scroll — drawn there only */}
        <div className={styles.bar} data-state={state} data-testid="confirm-bar">
          {state === 'open' ? (
            <>
              {asked ? <p className={styles.barNote} data-testid="ask-sent-bar">You asked for a change — {extras.designer.name} will get back to you.</p> : null}
              {/* (wave C — item 1, the drawing) the chosen grade's total with GST over the buttons; before the pick, what to do first */}
              {choosing && g ? <div className={styles.barTotal} data-testid="confirm-bar-total">{grade ? <><span>Total with {gradeName(g, grade)}, GST included</span><strong>{money2(shownTotal)}</strong></> : <span>{chooseWords(g)} above</span>}</div> : null}
              <div className={`${styles.barRow} ${styles.barPair}`}>
                <Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="chat" size={20} />} onPress={() => { setAskNote(''); setAskOpen(true) }} data-testid="ask-change-bar">Ask for a change</Button>
                <Button size="lg" isDisabled={choosing && !grade} onPress={() => setConfirmOpen(true)} data-testid="confirm-bar-primary">{vo ? 'Approve the changes' : confirmWord}</Button>
              </div>
            </>
          ) : state === 'confirmed' && confirmed ? (
            <>
              <CountersignLine cs={data.data.countersign} />   {/* (UAT round 2026-11-01, rows 621 · 623) the phone's bar says it too */}
              <p className={styles.barNote} data-testid="confirm-next-bar">{vo ? `Your contract with ${studioName} is now ${money2(vo.after)}.` : `${studioName} will send the agreement for your signature next.`}</p>   {/* (the sales demo 2026-11-30, Q24) what happens next, the card's own words, on the phone's bar too */}
              <div className={styles.barRow}>
                <span className={styles.barState}><Icon name="check_circle" size={24} /><span>{vo ? 'Approved' : 'Confirmed'} by {confirmed.by} on {displayDate(confirmed.at)}</span></span>
                <Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="download" size={20} />} onPress={download} data-testid="confirm-bar-download">Download</Button>
              </div>
            </>
          ) : state === 'signed' ? (
            <>
              <CountersignLine cs={data.data.countersign} />   {/* (rows 621 · 623) */}
              <div className={styles.barRow}>
                <span className={styles.barState}><Icon name="check_circle" size={24} /><span>Signed — {studioName} keeps a copy with you</span></span>
                <Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="download" size={20} />} onPress={download} data-testid="confirm-bar-download">Download</Button>
              </div>
            </>
          ) : state === 'declined' && declined ? (
            <>
              {declined.note ? <p className={styles.barNote}>{`“${declined.note}”`}</p> : null}
              <span className={styles.barState} data-tone="declined" data-testid="vo-declined-bar"><Icon name="cancel" size={24} /><span>Declined on {displayDate(new Date(declined.at))} — {designerFirst} will be in touch</span></span>
            </>
          ) : (
            <span className={styles.barState}><Icon name="hourglass_top" size={24} /><span>Not ready yet — {studioName} will send it when it is</span></span>
          )}
        </div>
      </div>
      {/* (K4 — P-12) The phone's Confirm sheet: the name, the one line of fine print, Confirm — the desk's card, folded to what the press needs */}
      <Dialog open={confirmOpen} onClose={() => { if (!busy) setConfirmOpen(false) }} title={vo ? 'Approve this variation order' : 'Confirm this quote'} size="form" width={400} closeOnScrim={false}
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setConfirmOpen(false)} isDisabled={busy}>Cancel</Button><Button isDisabled={!name.trim() || busy || (choosing && !grade)} onPress={() => { void confirm() }} data-testid="confirm-sheet-confirm">{busy ? (vo ? 'Approving…' : 'Confirming…') : vo ? 'Approve the changes' : confirmWord}</Button></>}>
        <div className={styles.sheetBody}>
          <p className={shell.cardText}>{words}</p>
          {choosing && g && grade ? <p className={shell.cardText} data-testid="confirm-sheet-grade">{`You’re confirming ${gradeLabel(g, grade)} — ${money2(shownTotal)} with GST.`}</p> : null}   {/* (wave C — item 1; invented copy) */}
          <TextField label="Your full name" required value={name} onChange={setName} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void confirm() } }} />
          <p className={shell.fine}>{fine}</p>
          {vo ? <span><Button appearance="text" onPress={() => { setDeclineNote(''); setDeclineTried(false); setDeclineOpen(true) }} data-testid="vo-decline-sheet">Decline the changes</Button></span> : null}
        </div>
      </Dialog>
      <Dialog open={askOpen} onClose={() => setAskOpen(false)} title="Ask for a change" size="form" width={400} closeOnScrim={false}
              subtitle={`Tell ${extras.designer.name} what you’d like changed on ${quote.number}. WhatsApp opens with your message.`}
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setAskOpen(false)}>Cancel</Button><Button iconStart={<Icon name="chat" size={20} />} onPress={ask} data-testid="ask-send">Send on WhatsApp</Button></>}>
        <TextArea label="What would you like changed? (optional)" value={askNote} onChange={(v: string) => setAskNote(v)} maxLength={500} />
      </Dialog>
      <Dialog open={declineOpen} onClose={() => { if (!declining) setDeclineOpen(false) }} title="Decline this variation order" size="form" width={400} closeOnScrim={false} nested={confirmOpen}
              subtitle={`Tell ${studioName} why. Your contract stays at ${vo ? money2(vo.before) : 'what it is'} — nothing changes until a new order comes to you.`}
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setDeclineOpen(false)} isDisabled={declining}>Cancel</Button><DangerButton onClick={() => { void decline() }} disabled={declining}>{declining ? 'Declining…' : 'Decline'}</DangerButton></>}>
        <TextArea label="Why are you declining?" value={declineNote} onChange={(v: string) => setDeclineNote(v)} maxLength={DECLINE_NOTE_MAX} autoFocus
                  isInvalid={declineTried && !declineNote.trim()} errorMessage={declineTried && !declineNote.trim() ? 'Say why, so your designer knows what to change' : undefined} data-testid="vo-decline-note" />
      </Dialog>
    </div>
  )
}
