'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Checkbox } from '@/components/ds'
import { SALES_DEMO } from '@/lib/demo/sales'
import { TextField } from '@/components/om/text-field'
import { CodeBoxes, emptyCode } from '@/components/om/code-boxes'
import { Icon } from '@/components/om/icon'
import { useSheetLayout } from '@/components/om/sheet'
import { carrySnackbar, useSnackbar } from '@/components/om/snackbar'
import { landedLine } from '@/lib/trial/policy'
import { PageReveal } from '@/components/shell/page-reveal'
import { Bone, GhostSheet } from '@/components/shell/skeleton'
import { Words } from '@/components/shell/ghost-kit'
import { focusWhenLive } from '@/components/portal/portal-sign-in'
import Link from 'next/link'
import { chooseSignInStudio, requestSignInCode, signInWithCode, type StudioChoice } from '@/app/sign-in/actions'
import { ChoiceCard } from '@/components/om/choice-card'   // (UAT round 2026-11-02, row 648) Choose a studio
import { CODE_LENGTH, RESEND_S, SIGN_IN, SIGN_IN_NOTICE } from '@/lib/auth/model'
import { SIGN_UP_PATH, isSignInReason, type SignInReason } from '@/lib/auth/paths'
import { forgetStudio } from '@/lib/auth/forget'
import { HANDOFF_KEY, SIGN_UP } from '@/lib/studios/model'
import { digitsOnly, phoneTyped } from '@/lib/format'
import portal from '@/components/portal/portal.module.css'
import { TermsLine, TermsLineGhost } from './terms-line'
import { site } from '@/lib/site/model'
import { PERSONAS, personaOf } from '@/lib/studios/personas'   // (the studio switch 2026-11-24) a studio's own sign-in, named
import styles from './sign-in.module.css'

const NOTICE_ICON: Record<SignInReason, string> = { out: 'logout', ended: 'schedule', deactivated: 'lock', qanvast: 'link_off' }
/** (UAT round 2026-11-02, rows 648 + 344) the Choose a studio step's words *(invented copy)* */
const STUDIO_LEDE = (n: number) => `You’re in ${n} studios on OpenMaison. Which one do you want to open?`
/* (the consistency round 2026-11-25 — REG-6392, A2-22) where the studio menu is — (Round 19 — SH-19, REG-8199) said per width: a phone's is the picture at the top right, a desk's the studio's mark at the rail's foot *(invented copy)* */
const studioRemember = (phone: boolean) => `We’ll open it for you next time on this browser — switch any time from the studio menu (${phone ? 'your picture, top right' : 'the studio’s mark, bottom left'}).`
const noticeText = (r: SignInReason) => { const n = SIGN_IN_NOTICE[r]; return n.line ? `${n.title}. ${n.line}` : `${n.title}.` }
/** (the studio switch 2026-11-24) the page's heading — a studio's own sign-in address names it *(invented copy: "Sign in to {studio}")* */
const headingOf = (studio: string | null | undefined) => (studio ? `Sign in to ${studio}` : 'Sign in to OpenMaison')
/* (REG-708) the demo's who-to-try line is the studio's data: the page tells this browser's ghosts its words, so the loader that paints before
   the page wraps it as the page will; before any visit, the base demo's own line */
const HINT_KEY = 'om.ghost.sign-in.hint'
const BASE_HINT = 'Dane, the studio’s Owner, signs in with dane@demostudio.sg.'   // (the restore 2026-10-31, R-27) the demo's second line, whole
const noStore = () => () => {}
/* (the consistency round 2026-11-25 — REG-6392) a studio's own sign-in keeps its own line — its member by mobile — under its own key */
const hintKeyOf = (studio: string | null | undefined) => (studio ? `${HINT_KEY}.${studio}` : HINT_KEY)
/** Only digits and spaces so far: a mobile number — it shows grouped ("9123 4567") after its +65. */
const typingNumber = (raw: string) => /^[\d\s]+$/.test(raw)

/**
 * (pending modules S30 — his "build all of them" 2026-10-11; card onboarding:studio-sign-in; 1.0's /login) Signing in to the studio's app:
 * the mobile number or the work email, then the 6-digit code sent to it — resend after 30 seconds, paste the code, Keep me signed in for 30
 * days (1.0's, ticked by default). The client portal's sign-in is the pattern (its page, its boxes, its words); this one wears OpenMaison's
 * mark. A number nobody in the studio has says so with who to ask; the stand-in says plainly that no message is sent and any six digits work.
 * Already signed in, the page is never shown (the server sends you home); signed out, every studio page comes here and returns after.
 */
export function StudioSignIn({ next, notice, hint, demo, signUps = 'open', studio = null }: {
  next: string | null; notice: SignInReason | null
  /** (the studio switch 2026-11-24 — lane PU) a studio's own sign-in address (`/sign-in?studio=urban-home`): the page names it, and the code
      opens it for anyone who belongs there — no Choose a studio step */
  studio?: { key: string; name: string } | null
  /** the demo's line: who to try (the Owner's email) */ hint: string | null
  /** the stand-in provider — the page says so */ demo: boolean
  /** (pending modules S31) a new studio may sign up — the door under the form; paused, "No account found" says 1.0's "Contact support for
      account setup" instead */
  signUps?: 'open' | 'paused'
}) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const phoneNow = useSheetLayout()   // (Round 19 — SH-19) the studio menu's place per width
  const [step, setStep] = useState<'contact' | 'code' | 'studio'>('contact')
  /* (UAT round 2026-11-02, rows 648 + 344) a person in several studios picks one after the code — the studios' names and their role in each */
  const [choices, setChoices] = useState<StudioChoice[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  const [pickError, setPickError] = useState<string | null>(null)
  const [raw, setRaw] = useState('')
  const [contactError, setContactError] = useState<string | null>(null)
  const [noAccount, setNoAccount] = useState(false)
  const [sent, setSent] = useState<{ to: string; joining: boolean; at: number } | null>(null)
  const [code, setCode] = useState<string[]>(() => emptyCode(CODE_LENGTH))
  const [codeError, setCodeError] = useState<string | null>(null)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(0)
  const [shownNotice, setShownNotice] = useState<SignInReason | null>(notice)
  const first = useRef<HTMLInputElement | null>(null)
  const form = useRef<HTMLFormElement | null>(null)
  useEffect(() => focusWhenLive(() => (step === 'code' ? first.current : form.current?.querySelector('input'))), [step, sent])
  useEffect(() => { const k = hintKeyOf(studio?.key); try { if (hint) localStorage.setItem(k, hint); else localStorage.removeItem(k) } catch { /* the ghost keeps the base line */ } }, [hint, studio?.key])
  /* the resend clock (1.0's 30 seconds): "You can ask for a new one in 24 seconds" */
  useEffect(() => {
    if (!sent) return
    const tick = () => setLeft(Math.max(0, RESEND_S - Math.floor((Date.now() - sent.at) / 1000)))
    const t = window.setInterval(tick, 1000)
    return () => window.clearInterval(t)
  }, [sent])

  const ask = async (again = false) => {
    if (busy) return
    setBusy(true)
    try {
      const r = await requestSignInCode({ contact: raw })
      if ('error' in r) { setContactError(r.error); setNoAccount(!!r.noAccount); if (again) setStep('contact'); return }
      setContactError(null); setNoAccount(false); setShownNotice(null)
      setSent({ to: r.to, joining: r.joining, at: Date.now() }); setLeft(RESEND_S)
      setCode(emptyCode(CODE_LENGTH)); setCodeError(null)
      setStep('code')
      if (again) snackbar({ message: `A new code is on its way to ${r.to}` })
    } catch { snackbar({ message: SIGN_IN.couldntSend }) }
    finally { setBusy(false) }
  }
  const signIn = async () => {
    if (busy) return
    const value = code.join('')
    if (value.length !== CODE_LENGTH) { setCodeError(SIGN_IN.codeShort); return }
    setBusy(true)
    let landed = false
    try {
      const r = await signInWithCode({ contact: raw, code: value, remember, next, studio: studio?.key ?? null })
      if ('error' in r) { setCodeError(r.error); return }
      if ('choose' in r) { setChoices(r.choose); setPicked(r.choose[0]?.key ?? null); setPickError(null); setStep('studio'); return }   // (row 648)
      landed = true
      /* (pending modules S31) their studio is another of this prototype's — it opened: a full load, so nothing of the one before stays */
      /* (pending modules S41b-3) what came over from the website's free trial is said once, on the page they land on */
      if (r.switched) { forgetStudio(); if (r.claimed) carrySnackbar(r.to, landedLine(r.claimed)); window.location.assign(r.to); return }
      if (r.claimed) carrySnackbar(r.to, landedLine(r.claimed))
      router.replace(r.to)   // the button stays busy until their page opens
    } catch { snackbar({ message: 'Couldn’t sign you in — please try again' }) }
    finally { if (!landed) setBusy(false) }
  }
  /* (row 648) the studio picked opens — the code is not asked again (the server held it for ten minutes) */
  const open = async () => {
    if (busy || !picked) return
    setBusy(true)
    let landed = false
    try {
      const r = await chooseSignInStudio({ key: picked, next })
      if ('error' in r) { setPickError(r.error); return }
      landed = true
      if (r.switched) { forgetStudio(); if (r.claimed) carrySnackbar(r.to, landedLine(r.claimed)); window.location.assign(r.to); return }
      if (r.claimed) carrySnackbar(r.to, landedLine(r.claimed))
      router.replace(r.to)
    } catch { snackbar({ message: 'Couldn’t sign you in — please try again' }) }
    finally { if (!landed) setBusy(false) }
  }
  const back = () => { setStep('contact'); setSent(null); setCodeError(null); setChoices([]); setPickError(null) }
  /* (pending modules S31) the number or email nobody has rides to sign-up in this tab, so it isn't typed twice */
  const handOver = () => { try { if (noAccount && raw.trim()) sessionStorage.setItem(HANDOFF_KEY, raw.trim()); else sessionStorage.removeItem(HANDOFF_KEY) } catch { /* typed again */ } }
  /* paused (the platform's switch): 1.0's "Contact support for account setup", once a number has no account — shown only when it applies */
  /* (the consistency round 2026-11-25 — REG-6392, A2-19) a studio's own sign-in (Urban Home Design's link) is for that studio's people: no "New to
     OpenMaison? Start your studio" under it */
  const door = studio ? null : signUps === 'open'
    ? <p className={portal.line} data-testid="sign-in-sign-up">{SIGN_UP.door} <Link className={portal.link} href={SIGN_UP_PATH} onClick={handOver}>{SIGN_UP.doorLink}</Link></p>
    : noAccount ? <p className={portal.line} data-testid="sign-in-sign-up-paused">{`${SIGN_UP.door} ${SIGN_UP.paused}.`}</p> : null

  const lede = step === 'contact'
    ? 'Enter your mobile number or work email. We’ll send you a 6-digit code.'
    : step === 'studio' ? STUDIO_LEDE(choices.length)
    : `We sent a 6-digit code to ${sent?.to ?? ''}. ${sent?.joining ? 'Enter it to join your studio’s team.' : 'Enter it to sign in.'}`
  return (
    <PageReveal skeleton={<StudioSignInGhost demo={demo} hint={hint ?? ''} signUps={signUps} studio={studio?.name ?? null} />}>
      <div className={`${portal.page} ${portal.signinPage}`} data-testid="sign-in" data-step={step}>
        <div className={portal.signin}>
          <div className={portal.signinHead}>
            {/* (pending modules S35) the wordmark opens OpenMaison's website */}
            <Link href={site('/')} className={styles.brand} data-testid="sign-in-site">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.logo} src="/figma-assets/logo.svg" alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.wordmark} src="/figma-assets/logo-wordmark.svg" alt="OpenMaison" />
            </Link>
            <div className={portal.signinText}>
              <h1 className={portal.h1s} data-testid="sign-in-heading">{step === 'studio' ? 'Choose a studio' : headingOf(studio?.name)}</h1>
              <p className={portal.lede16} data-testid="sign-in-lede">{lede}</p>
            </div>
          </div>
          {shownNotice ? <p className={styles.notice} role="status" data-testid="sign-in-notice"><Icon name={NOTICE_ICON[shownNotice]} size={20} weight={300} />{noticeText(shownNotice)}</p> : null}

          {step === 'contact' ? (
            <form ref={form} className={portal.form} onSubmit={(e) => { e.preventDefault(); void ask() }} noValidate>
              <TextField label={SIGN_IN.contactLabel} value={typingNumber(raw) ? phoneTyped(digitsOnly(raw).slice(0, 8)) : raw}
                         onChange={(v) => { setRaw(typingNumber(v) ? digitsOnly(v).slice(0, 8) : v.slice(0, 120)); setContactError(null); setNoAccount(false) }}
                         leading={raw && typingNumber(raw) ? '+65' : undefined} autoComplete="username" error={contactError ?? undefined} />
              <button type="submit" className={portal.go} disabled={busy} data-testid="sign-in-send">{busy ? 'Sending…' : 'Send me a code'}</button>
            </form>
          ) : step === 'studio' ? (
            /* (UAT round 2026-11-02, rows 648 + 344) the sign-up's radio cards: each studio by its name, the person's role in it */
            <form className={portal.form} onSubmit={(e) => { e.preventDefault(); void open() }} noValidate>
              <div className={styles.choices} role="radiogroup" aria-label="Your studios" data-testid="sign-in-studios">
                {choices.map((c) => (
                  <ChoiceCard key={c.key} title={c.name} help={c.joining ? `${c.role} · your invitation is waiting` : c.role} selected={picked === c.key} onSelect={() => { setPicked(c.key); setPickError(null) }} testId={`sign-in-studio-${c.key}`} />
                ))}
              </div>
              {pickError ? <p className={portal.error} role="alert" data-testid="sign-in-studio-error">{pickError}</p> : null}
              <button type="submit" className={portal.go} disabled={busy || !picked} data-testid="sign-in-open">{busy ? 'Opening…' : `Open ${choices.find((c) => c.key === picked)?.name ?? 'the studio'}`}</button>
              <p className={styles.fine} data-testid="sign-in-studio-remember">{studioRemember(phoneNow)}</p>
            </form>
          ) : (
            <form className={portal.form} onSubmit={(e) => { e.preventDefault(); void signIn() }} noValidate>
              <CodeBoxes value={code} onChange={(c) => { setCode(c); setCodeError(null) }} onEnter={() => void signIn()} invalid={!!codeError} testId="sign-in-digit" firstRef={first} />
              {codeError ? <p className={portal.error} role="alert" data-testid="sign-in-code-error">{codeError}</p> : null}
              <span className={styles.check} data-testid="sign-in-remember"><Checkbox isSelected={remember} onChange={(on: boolean) => setRemember(on)}>Keep me signed in for 30 days</Checkbox></span>
              <button type="submit" className={portal.go} disabled={busy} data-testid="sign-in-go">{busy ? 'Signing in…' : 'Sign in'}</button>
              <p className={portal.line} data-testid="sign-in-resend">
                {left > 0 ? `No code yet? You can ask for a new one in ${left} ${left === 1 ? 'second' : 'seconds'}.`
                  : <>No code yet? <button type="button" className={portal.link} onClick={() => void ask(true)} disabled={busy}>Send a new code</button></>}
              </p>
            </form>
          )}

          <div className={styles.foot}>
            {step !== 'contact' ? <p className={portal.line}><button type="button" className={portal.link} onClick={back} data-testid="sign-in-back">Use another number or email</button></p>
              : noAccount ? <p className={portal.line} data-testid="sign-in-no-account">{SIGN_IN.noAccountHelp}</p> : null}
            {step === 'contact' ? door : null}
            {/* (the restore 2026-10-31 — R-27) the demo's two lines under the form again: what any code is, then who to try (the calm UI build had
                made them one grey box, 1-46) */}
            {demo ? <p className={styles.fine} data-testid="sign-in-demo">{SIGN_IN.demo}</p> : null}
            {demo && hint && !SALES_DEMO && step === 'contact' ? <p className={styles.fine} data-testid="sign-in-hint">{hint}</p> : null}
            <TermsLine testId="sign-in-terms" />
          </div>
        </div>
      </div>
    </PageReveal>
  )
}

/** (REG-708) Sign-in's ghost — drawn by its loading.tsx and handed to its PageReveal: the mark, the title and lede, the notice the address
    names, the field and the button, the foot's demo line. */
export function StudioSignInGhost({ demo = true, hint, signUps = 'open', studio }: { demo?: boolean; /** the page's own line (its reveal); the loader reads this browser's */ hint?: string; /** (S31) the door under the form */ signUps?: 'open' | 'paused'
  /** (the studio switch 2026-11-24) the studio a studio's own sign-in names — the page hands it; the loader reads it from the address */ studio?: string | null }) {
  const params = useSearchParams()
  const reason = params.get('reason')
  const named = studio === undefined ? personaOf(params.get('studio'))?.name ?? null : studio
  const persona = studio === undefined ? personaOf(params.get('studio')) : PERSONAS.find((p) => p.name === studio) ?? null
  const base = persona ? persona.signInHint ?? '' : BASE_HINT
  const kept = useSyncExternalStore(noStore, () => { try { return localStorage.getItem(hintKeyOf(persona?.key)) ?? base } catch { return base } }, () => base)
  const line = SALES_DEMO ? '' : hint ?? kept
  return (
    <GhostSheet label="Loading">
      <div className={`${portal.page} ${portal.signinPage}`} aria-hidden>
        <div className={portal.signin}>
          <div className={portal.signinHead}>
            <span className={styles.brand}><Bone w={40} h={40} r={8} /><Bone w={136} h={22} r={4} /></span>
            <div className={portal.signinText}><Words as="h2" className={portal.h1s}>{headingOf(named)}</Words><Words as="p" className={portal.lede16}>Enter your mobile number or work email. We’ll send you a 6-digit code.</Words></div>
          </div>
          {isSignInReason(reason) ? <span className={styles.notice}><Bone w={20} h={20} r={4} /><Words>{noticeText(reason)}</Words></span> : null}
          <div className={portal.form}><Bone w="100%" h={48} r={4} /><Bone w="100%" h={52} r={4} /></div>
          {/* (S31) the way to sign up, then the demo's two lines: the stand-in's own words, then who to try */}
          <div className={styles.foot}>
            {signUps === 'open' && !named ? <Words as="p" className={portal.line}>{`${SIGN_UP.door} ${SIGN_UP.doorLink}`}</Words> : null}   {/* (REG-6392) none on a studio's own sign-in */}
            {demo ? <Words as="p" className={styles.fine}>{SIGN_IN.demo}</Words> : null}{demo && line ? <Words as="p" className={styles.fine}>{line}</Words> : null}
            <TermsLineGhost />
          </div>
        </div>
      </div>
    </GhostSheet>
  )
}
