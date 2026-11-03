'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { printPaper } from '@/lib/paper-print'   // (pending modules S34) every paper's Download PDF, one call
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { PrivateLinkBadge } from '@/components/quotes/confirm/private-link-badge'   // (card c02-r203)
import { displayDate, displayDateLong } from '@/lib/format'
import { docTotals } from '@/lib/templates/data'
import { money2 } from '@/lib/quotes/math'
import { agoText } from '@/lib/portal/model'
import { VIEW_POLL_MS, notReadyWords, viewCardWords } from '@/lib/quotes/view-link'
import type { QuoteViewData } from '@/lib/quotes/view-link-queries'
import { readQuoteViewStamp } from '@/app/quotes/view-link-actions'
import { stampQuoteSeen } from '@/app/quotes/seen-actions'
import { QuoteStage, readingLineCount } from '@/components/quotes/confirm/quote-stage'
import { useClientPhoneModel, waNumber } from '@/components/quotes/confirm/client-layout'
import shell from '@/components/contracts/sign/signing-page.module.css'
import confirm from '@/components/quotes/confirm/confirm-page.module.css'
import { setFlagPref } from '@/lib/prefs'
import { QUOTE_CODE_SHAPE } from '@/lib/quotes/link-code-shape'   // (card p1-c5)
import { usesRNames } from '@/lib/quotes/diff'   // (UAT round 2026-11-01, wave A — item 5) a number that carries R2 names the version itself

const first = (name: string) => name.trim().split(/\s+/)[0] ?? name

/**
 * (pending modules S02 — 1.0's `/quote-preview/[token]`) The quote's view-only link, as the client opens it from WhatsApp: the confirmation
 * page's shell — the studio's letterhead bar, the quote exactly as Preview prints it (the reading cards on a phone), and a card that says
 * what this is: a look, live, with nothing to confirm or sign. 1.0 polled every 5 s and re-drew everything; this asks every 10 s, only while
 * the page is in front, whether the quote changed — and only then re-reads it. A link stopped meanwhile turns into the house notice on the
 * next ask. "Message {designer}" opens WhatsApp on the press; "Download a copy" prints the A4.
 * (Quotes on the move, K4 — P-12 · A-15 · A-16) On the phone model (confirm-page.module.css) the page reads first — the total card, the cards —
 * and a sticky bar holds Message {designer} and Download; "View as printed" opens the viewer.
 */
export function QuoteViewPage({ data }: { data: QuoteViewData }) {
  const router = useRouter()
  const phone = useClientPhoneModel()
  const totals = useMemo(() => docTotals(data.data), [data.data])
  const [printed, setPrinted] = useState(false)
  const [pages, setPages] = useState(0)
  const [now, setNow] = useState(() => data.now)
  /* (the calm UI build 2026-10-27, W-227 · T-11) "last changed": the house's near words within a week, else the house date with its year */
  const changedNow = Math.max(now, data.now)
  const changedWords = changedNow - data.changedAt < 7 * 86_400_000 ? agoText(data.changedAt, changedNow) : displayDate(new Date(data.changedAt))
  const lines = useMemo(() => readingLineCount(data.design, data.data, data.view), [data.design, data.data, data.view])
  const stampRef = useRef(data.stamp)
  useEffect(() => { stampRef.current = data.stamp }, [data.stamp])
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setNow(Date.now())
      void readQuoteViewStamp(data.token).then((r) => { if ('gone' in r || r.stamp !== stampRef.current) router.refresh() }, () => {})
    }, VIEW_POLL_MS)
    return () => window.clearInterval(t)
  }, [data.token, router])
  /* (pending modules S04 — S02's note: "Viewed on the view link belongs in the page's first ask, never a chat fetch") the page's first ask from a
     browser that ran it says the client opened the quote; a chat app drawing the link's card runs no script. Only while the quote shows. */
  useEffect(() => { if (data.ready) void stampQuoteSeen({ token: data.token, via: 'view' }).catch(() => {}) }, [data.token, data.ready])
  useEffect(() => { setFlagPref(QUOTE_CODE_SHAPE, false) }, [])   // (the pending calls build 2026-11-03, card p1-c5) the quote showed: the loader draws it next time

  const q = data.quote
  const clientFirst = first(data.clientName)
  const designerFirst = data.designer.member ? first(data.designer.name) : data.designer.name   // a quote nobody prepared: the studio answers
  const to = waNumber(data.designer.phone)
  const message = () => window.open(`https://wa.me/${to}?text=${encodeURIComponent(`Hi ${designerFirst}, it’s ${clientFirst} about quote ${q.number}. `)}`, '_blank', 'noopener')
  const download = () => { if (phone && !printed) { setPrinted(true); window.setTimeout(() => printPaper(), 600) } else printPaper() }
  const words = data.ready
    ? viewCardWords({ status: q.status, clientFirst, studio: data.studio, designerFirst, confirmedBy: q.confirmedBy, confirmedOn: q.confirmedAt ? displayDateLong(new Date(q.confirmedAt)) : null })
    : notReadyWords({ clientFirst, studio: data.studio })
  return (
    <div className={shell.page} data-testid="quote-view-page">
      <header className={shell.top}>
        <span className={shell.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {data.brand.logo ? <img className={shell.logo} src={data.brand.logo} alt="" /> : null}
          <span className={shell.studio}>{data.studio}</span>
        </span>
        <PrivateLinkBadge />   {/* (the pending calls build 2026-11-03, card c02-r203 — REG-3219's one badge again) the one client-page badge, as on /confirm and the signing pages; "View only" (R-203's words) is the card's first line now */}
      </header>
      <div className={`${shell.body} ${confirm.pageBody}`}>
        {/* (K4 — P-12) the phone model's total card, before the reading — drawn there only */}
        <section className={confirm.totalCard} aria-label="About this quote" data-testid="quote-view-total-card">
          <span className={shell.eyebrow} data-testid="quote-view-total-eyebrow">{q.number}{usesRNames(q.number, q.version) ? '' : ` · Version ${q.version}`} · View only</span>   {/* (card c02-r203) */}
          <span className={confirm.bigLabel}>{data.ready ? (q.title || `Quote ${q.number}`) : 'Not ready yet'}</span>
          {data.ready ? <strong className={confirm.bigAmount}>{money2(totals.totalMinor)}</strong> : null}
          <span className={confirm.totalLine}>{data.ready ? `${lines ? `${lines} ${lines === 1 ? 'item' : 'items'}` : 'view only'}${data.data.quote.validUntil ? ` · valid until ${displayDate(data.data.quote.validUntil)}` : ''} · last changed ${changedWords}` : words}</span>
          {data.ready ? <span className={confirm.totalAction}><Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="description" size={20} />} onPress={() => setPrinted(true)} data-testid="view-as-printed">See it as printed</Button></span> : null}
        </section>
        {/* (S02) while the quote waits for the studio's approval (a revision on its way) the stage stays empty and the card says so */}
        <QuoteStage design={data.design} brand={data.brand} data={data.data} view={data.view} totalMinor={totals.totalMinor} show={data.ready} printed={printed} onPrinted={setPrinted} onPages={setPages} />
        <aside className={`${shell.card} ${confirm.card}`} aria-label="About this quote" data-testid="quote-view-card">
          <span className={shell.eyebrow} data-testid="quote-view-eyebrow">{q.number}{usesRNames(q.number, q.version) ? '' : ` · Version ${q.version}`}{data.ready && pages > 1 ? ` · ${pages} pages` : ''} · View only</span>   {/* (card c02-r203) "View only" in the card's first line */}
          {data.ready ? (
            <>
              <h2 className={shell.cardTitle}>{q.title || `Quote ${q.number}`}</h2>
              <p className={shell.cardText} data-testid="quote-view-words">{words}</p>
              <div className={confirm.total}><span>Total</span><strong data-testid="quote-view-total">{money2(totals.totalMinor)}</strong></div>
              <p className={shell.fine} data-testid="quote-view-changed">Last changed {changedWords}</p>
            </>
          ) : (
            <>
              <h2 className={shell.cardTitle} data-testid="quote-view-not-ready">Not ready yet</h2>
              <p className={shell.cardText} data-testid="quote-view-words">{words}</p>
            </>
          )}
          {to ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="chat" size={20} />} onPress={message} data-testid="quote-view-message">Message {designerFirst}</Button> : null}
          {data.ready ? <Button variant="secondary" appearance="outlined" iconStart={<Icon name="download" size={20} />} onPress={download} data-testid="quote-view-download">Download a copy</Button> : null}
        </aside>
        {/* (K4 — P-12) the phone model's sticky bar: a look is what this is — the designer one press away, the copy beside it */}
        <div className={confirm.bar} data-state={data.ready ? 'view' : 'not-ready'} data-testid="quote-view-bar">
          <p className={confirm.barNote}>{data.ready ? words : null}</p>
          <div className={confirm.barRow}>
            {data.ready ? <Button variant="secondary" appearance="outlined" size="lg" iconStart={<Icon name="download" size={20} />} onPress={download} data-testid="quote-view-download-bar">Download</Button>   /* (the calm UI build 2026-10-27) “Download a copy” pushed Message {designer} 48px off a 390 screen — the bar keeps the one word */ : null}
            {to ? <Button size="lg" iconStart={<Icon name="chat" size={20} />} onPress={message} data-testid="quote-view-message-bar">Message {designerFirst}</Button> : null}
          </div>
        </div>
      </div>
    </div>
  )
}
