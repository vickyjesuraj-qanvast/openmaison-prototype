'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TextField } from '@/components/om/text-field'
import { CodeBoxes, emptyCode } from '@/components/om/code-boxes'
import { useSnackbar } from '@/components/om/snackbar'
import { PageReveal } from '@/components/shell/page-reveal'
import { focusWhenLive } from '@/components/portal/portal-sign-in'
import { StudioMark, brandStyle } from '@/components/portal/studio-mark'
import { PortalSignInGhost } from '@/components/portal/portal-ghosts'
import { PortalFoot } from '@/components/portal/portal-foot'
import { openQuoteWithCode, sendQuoteCode, type QuoteCodeVia } from '@/app/quote/code-actions'
import { MSG } from '@/lib/forms'
import { digitsOnly, isSgPhone, phoneTyped } from '@/lib/format'
import { CODE_LENGTH } from '@/lib/portal/model'
import { setFlagPref } from '@/lib/prefs'
import { QUOTE_CODE_SHAPE } from '@/lib/quotes/link-code-shape'
import type { PortalLook } from '@/lib/portal/queries'
import styles from '@/components/portal/portal.module.css'

const RESEND_S = 30
/** The client's line while the prototype's sign-in stand-in answers — the portal's, for a quote (invented copy, the card's drawing). */
const QUOTE_CODE_DEMO = 'In this demo, any six digits open your quote — no text is sent.'

/**
 * (the pending calls build 2026-11-03 — card p1-c5, as drawn: "drawn on the client portal sign-in's own code step, the screen it would reuse")
 * A quote's client link, while the studio asks for a code (Settings › Quotes & pricing › A code before a quote opens): the portal sign-in's code
 * step on its own classes and pieces — the studio's mark, "Your quote from {studio}", "Enter the 6-digit code we sent to {mobile} to open quote
 * {number}.", the six boxes (CodeBoxes), the stand-in's line, Open my quote, the resend clock, and Not your number? with Use another number (the
 * numbers the studio added — the lead's mobile, its second client's). The code goes out as the page opens; once it is right the page reads the
 * quote. Nothing of the quote is on this page beyond its number.
 */
export function QuoteCodeStep({ token, via, look, number, phone: first }: { token: string; via: QuoteCodeVia; look: PortalLook; number: string; phone: string | null }) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const [step, setStep] = useState<'phone' | 'code'>(first ? 'code' : 'phone')
  const [phone, setPhone] = useState(first ?? '')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ phone: string; at: number; demo: boolean } | null>(null)
  const [code, setCode] = useState<string[]>(() => emptyCode(CODE_LENGTH))
  const [codeError, setCodeError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(RESEND_S)
  const firstBox = useRef<HTMLInputElement | null>(null)
  const form = useRef<HTMLFormElement | null>(null)
  useEffect(() => focusWhenLive(() => (step === 'code' ? firstBox.current : form.current?.querySelector('input'))), [step, sent])
  useEffect(() => { setFlagPref(QUOTE_CODE_SHAPE, true) }, [])   // the loader draws this step next time
  /* the code goes out as the page opens, to the lead's mobile — once (a re-render never sends it again) */
  const asked = useRef(false)
  useEffect(() => {
    if (!first || asked.current) return
    asked.current = true
    void sendQuoteCode({ token, via }).then((r) => {
      if ('error' in r) { setStep('phone'); setPhoneError(r.error); return }
      setSent({ phone: r.phone, at: Date.now(), demo: r.demo })
    }, () => snackbar({ message: 'Couldn’t send the code — please try again' }))
  }, [first, token, via, snackbar])
  /* the resend clock: "You can ask for a new one in 24 seconds" */
  useEffect(() => {
    if (!sent) return
    const tick = () => setLeft(Math.max(0, RESEND_S - Math.floor((Date.now() - sent.at) / 1000)))
    const t = window.setInterval(tick, 1000)
    return () => window.clearInterval(t)
  }, [sent])

  const ask = async (again = false) => {
    if (busy) return
    const digits = digitsOnly(phone)
    if (!isSgPhone(digits)) { setPhoneError(MSG.phone); return }
    setBusy(true)
    try {
      const r = await sendQuoteCode({ token, via, phone: digits })
      if ('error' in r) { setPhoneError(r.error); if (again) setStep('phone'); return }
      setPhoneError(null)
      setSent({ phone: r.phone, at: Date.now(), demo: r.demo }); setLeft(RESEND_S)
      setCode(emptyCode(CODE_LENGTH)); setCodeError(null)
      setStep('code')
      if (again) snackbar({ message: `A new code is on its way to the number ending ${r.ending}` })
    } catch {
      snackbar({ message: 'Couldn’t send the code — please try again' })
    } finally { setBusy(false) }
  }
  const open = async () => {
    if (busy) return
    const value = code.join('')
    if (value.length !== CODE_LENGTH) { setCodeError('Enter all 6 digits of the code'); return }
    setBusy(true)
    try {
      const r = await openQuoteWithCode({ token, via, phone: sent?.phone ?? digitsOnly(phone), code: value })
      if ('error' in r) { setCodeError(r.error); return }
      setFlagPref(QUOTE_CODE_SHAPE, false)
      router.refresh()
    } catch {
      snackbar({ message: 'Couldn’t open your quote — please try again' })
    } finally { setBusy(false) }
  }
  const shown = sent?.phone ?? phone
  return (
    <PageReveal skeleton={<PortalSignInGhost />}>
      <div className={`${styles.page} ${styles.signinPage}`} style={brandStyle(look)} data-testid="quote-code-step" data-step={step}>
        <div className={styles.signin}>
          <div className={styles.signinHead}>
            <StudioMark look={look} large />
            <div className={styles.signinText}>
              <h1 className={styles.h1s} data-testid="quote-code-title">{`Your quote from ${look.studio}`}</h1>
              <p className={styles.lede16} data-testid="quote-code-lede">
                {step === 'phone'
                  ? `Enter the mobile number ${look.studio} has for you. We’ll send a 6-digit code to it.`
                  : `Enter the 6-digit code we sent to ${phoneTyped(shown)} to open quote ${number}.`}
              </p>
            </div>
          </div>

          {step === 'phone' ? (
            <form ref={form} className={styles.form} onSubmit={(e) => { e.preventDefault(); void ask() }} noValidate>
              <TextField label="Your mobile number" value={phoneTyped(phone)} onChange={(v) => { setPhone(digitsOnly(v).slice(0, 8)); setPhoneError(null) }}
                         type="tel" inputMode="tel" numeric="digits" autoComplete="tel-national" error={phoneError ?? undefined} />
              <button type="submit" className={styles.go} disabled={busy} data-testid="quote-code-send">Send me a code</button>
            </form>
          ) : (
            <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void open() }} noValidate>
              <CodeBoxes value={code} onChange={(c) => { setCode(c); setCodeError(null) }} onEnter={() => void open()} invalid={!!codeError} testId="quote-code-digit" firstRef={firstBox} />
              {codeError ? <p className={styles.error} role="alert" data-testid="quote-code-error">{codeError}</p> : null}
              {sent?.demo ? <p className={styles.line} data-testid="quote-code-demo">{QUOTE_CODE_DEMO}</p> : null}
              <button type="submit" className={styles.go} disabled={busy} data-testid="quote-code-open">Open my quote</button>
              <p className={styles.line}>
                {left > 0 ? `No code yet? You can ask for a new one in ${left} ${left === 1 ? 'second' : 'seconds'}.`
                  : <>No code yet? <button type="button" className={styles.link} onClick={() => void ask(true)} disabled={busy}>Send a new code</button></>}
              </p>
            </form>
          )}

          <div className={styles.foot}>
            {step === 'code' ? (
              <>
                <p className={styles.footStrong}>Not your number?</p>
                <p className={styles.line}>{`Ask your designer at ${look.studio} to update it. Only the numbers your studio has added can open this quote.`}</p>
                <p className={styles.line}><button type="button" className={styles.link} onClick={() => { setStep('phone'); setPhone(''); setSent(null) }} data-testid="quote-code-other">Use another number</button></p>
              </>
            ) : <p className={styles.line}>Only the numbers your studio has added can open this quote.</p>}
            <PortalFoot links={look.links} studio={look.studio} inline />
          </div>
        </div>
      </div>
    </PageReveal>
  )
}
