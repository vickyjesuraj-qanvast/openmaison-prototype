'use client'

import { Bone } from '@/components/shell/skeleton'
import { GhostChips, GhostField, Line, Slot, Words } from '@/components/shell/ghost-kit'
import { EMAIL_MODES, EMAIL_MODE_HELP, NEWS, NOTHING_MUTED, NOTICES_CARD, NO_EMAIL_LINE, type EmailMode } from '@/lib/notifications/personal'   // (pending modules S18)
import kit from '@/components/shell/ghost-kit.module.css'
import field from '@/components/om/text-field.module.css'
import { CompanyGhostFrame } from '@/components/company/company-ghost-frame'
import { detailsHelp, emailHelp, phoneHelp } from '@/lib/company/member-words'   // (S42 audit A-02 · A-15) the page's own words
import { useSeedStudio, useViewerShape } from '@/lib/ghost-shape'   // (pending modules S14) Accounting's page: no signature, no door to Members
import { CONSENT_HELP, CONSENT_LABEL } from '@/lib/quotes/signature'   // (calm-build regression fix F, R1) the consent row's words, as the page has them
import profile from '@/components/company/profile-view.module.css'
import photo from '@/components/company/member-photo-field.module.css'
import styles from './your-profile.module.css'
import { useOpens } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6382)

/** (pending modules S14) Your PayNow's line and the way to Members — said once for the page and its ghost. *(invented copy)* — (the restore
    2026-10-31 — R-25 · R-26 · R-24) the cards' whole sentences again, as before the calm UI build's one-liners (1-29) */
export const PAYNOW_HELP = 'Where the studio pays you — a claim paid back, your commission. Finance shows it, with a copy button, when it pays you.'
/* (the calm UI build 2026-10-27 — the audit's 1-39) the switch itself is on the page (New leads), so the way to Members names the preferences */
export const MEMBERS_LINK_HELP = 'The leads you prefer — on your row in Settings › Members'
/** (pending modules S27) the way to the member's Public profile *(invented copy)* */
/** (the consistency round 2026-11-25 — REG-6385, A2-08: nothing lost) Your own commission — Company › Finance › My commission, which a member
    opens whatever the studio's menu shows (lib/menu/model.ts `placeOfPath`) — gets its door on Your PayNow when Company isn't on the member's
    menu, where its other door lives. *(invented copy)* */
export const COMMISSION_HREF = '/company/finance/commissions'
export const COMMISSION_LINK = 'Your commission'
/* (One Settings 2026-11-27 — C10) the commission's other door is Finance now, a place of its own (it was Company › Finance): the door here shows when
   Finance isn't on the member's menu — the same answer for every menu today, as Finance takes Company's ticks */
export const commissionDoor = (opens: (href: string) => boolean, signs: boolean): boolean => signs && !opens('/company/finance') && opens(COMMISSION_HREF)
export const PUBLIC_LINK_HELP = 'What clients read about you — your card and your work — on their portal and your studio’s Hangout pages.'
/** The signature card's line, and Take new leads' words *(invented copy)* (the calm UI build's 1-39 card, W-009). (REG-4861, his call 3 — the
    pending calls build 2026-11-03) the switch reads "Open to new leads", the name the studio block's menu, the phone's You sheet and Company ›
    Members already give it (1.0's own word); its line is unchanged. */
export const SIGNATURE_HELP = 'It prints on the quotes and contracts you prepare, once you allow it. Draw it, type your name in the signature face, or upload a picture of it.'
export const TAKE_LEADS = { title: 'New leads', label: 'Open to new leads', help: 'New leads can be assigned to you' } as const

/**
 * (REG-708 · pending modules S01) Your profile's ghost — the route's loading.tsx and the page's PageReveal draw it: Discard · Save changes; Your
 * details (the photo row, the name across, email and phone with their helpers, the role line); Your signature (the 140 face, Change · Remove);
 * the way to the member's row on Members. On the page's own classes, so it wraps as the page wraps at every width.
 */
/** (pending modules S18) Your notifications as the page is about to draw it — the reveal knows it (the view passes it); the route's loader, which
    streams before the data, draws the card as most members have it: As they happen, nothing muted. */
export type NoticesShape = { mode: EmailMode; noEmail: boolean; summary: string | null; read: boolean; muted: string
  /** (REG-4966) the news consent's line when the row shows (null: not theirs); the loader, which streams before the data, draws it for an Owner
      as most have it — off (the app shell's `role.owner` seed) */
  news?: string | null }
const NOTICES_AT_REST: NoticesShape = { mode: 'each', noEmail: false, summary: null, read: false, muted: NOTHING_MUTED }

export function YourProfileGhost({ notices = NOTICES_AT_REST }: { notices?: NoticesShape } = {}) {
  /* (pending modules S14) the page as this member gets it: Accounting prepares no quote (no signature card) and opens no Members (no door) */
  const keeper = useViewerShape('role.accounting')
  const desk = useViewerShape('role.marketing')   // (S43E W6-01) Marketing's own words, as the page says them
  const leads = !keeper && !desk
  const studio = useSeedStudio()   // (pending modules S31) the open studio's name
  const owner = useViewerShape('role.owner')
  const opens = useOpens()   // (the consistency round 2026-11-25 — REG-6382) the page's doors, drawn where they open
  const company = opens('/company/members')
  const news = notices.news !== undefined ? notices.news : owner ? NEWS.line({ on: false, at: null }) : null   // (REG-4966)
  return (
    <CompanyGhostFrame title={112} actions={[{ desk: 92 }, { desk: 126 }]} label="Loading your profile">   {/* (the phone pass 2026-11-29, REG-7204) Discard · Save changes leave a phone's header for its foot bar */}
      <div className={profile.layout}>
        <div className={profile.form}>
          <section className={profile.card}>
            {/* (the restore 2026-10-31 — R-22) the title and the card's help */}
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Your details</Words><Words as="p" className={profile.cardHelp}>{detailsHelp(leads, desk)}</Words></div>
            <div className={photo.photoRow}><Slot kind="avatar40" /><Slot kind="btn" w={140} /></div>
            <div className={profile.details}>
              <div className={profile.detailWide}><GhostField /></div>
              {/* the helpers in their own words, so they wrap where the page's do */}
              <div><span className={kit.fieldCol}><Slot kind="field" w="100%" /><span className={field.support}><Words>{emailHelp(true, leads, desk)}</Words></span></span></div>
              <div><span className={kit.fieldCol}><Slot kind="field" w="100%" /><span className={field.support}><Words>{phoneHelp(true, leads)}</Words></span></span></div>
            </div>
            {/* (the restore 2026-10-31 — R-23) your role's sentence */}
            <Words as="p" className={styles.role}>{keeper ? `You’re in Accounting at ${studio}. An Owner or an Admin sets roles.` : `You’re an Owner at ${studio}. An Owner or an Admin sets roles on Settings › Members.`}</Words>
          </section>
          {keeper ? null : <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Your signature</Words><Words as="p" className={profile.cardHelp}>{SIGNATURE_HELP}</Words></div>
            <div className={styles.signature}><Bone w="100%" h={140} r={8} className={styles.faceBone} /></div>
            <span className={profile.markActions}><Line w={96} lh={36} h={12} /><Line w={104} lh={36} h={12} /></span>
            {/* (pending modules S03) the consent switch's row — (calm-build regression fix F, R1) in the page's own words (lib/quotes/signature.ts), so
                the ghost draws what the page lands with (the calm UI build's 1-29 shortened the helper; the ghost had kept the old sentence) */}
            <div className={styles.consentRow}><span className={styles.consentText}><Words className={styles.consentLabel}>{CONSENT_LABEL}</Words><Words className={profile.cardHelp}>{CONSENT_HELP}</Words></span><Slot kind="switch" /></div>
          </section>}
          {/* (pending modules S14) Your PayNow: the value, then its Change */}
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Your PayNow</Words><Words as="p" className={profile.cardHelp}>{PAYNOW_HELP}</Words></div>
            <span className={styles.paynow}><Line w={88} lh={20} h={12} /><Line w={96} lh={36} h={12} /></span>
            {commissionDoor(opens, leads) ? <span className={styles.paynow}><Line w={140} lh={36} h={12} /></span> : null}
          </section>
          {/* (pending modules S18) Your notifications: Emails — the two chips, their line (and the summary's line with Read it · Send one now);
              Muted — its sentence and Choose what reaches you */}
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>{NOTICES_CARD.title}</Words><Words as="p" className={profile.cardHelp}>{keeper ? NOTICES_CARD.helpBooks : NOTICES_CARD.help}</Words></div>
            <div className={styles.noticeBlock}>
              <Words as="h3" className={styles.noticeHead}>{NOTICES_CARD.emails}</Words>
              <GhostChips labels={EMAIL_MODES.map((o) => o.label)} />
              <Words as="p" className={profile.cardHelp}>{EMAIL_MODE_HELP[notices.mode]}</Words>
              {notices.noEmail ? <Words as="p" className={profile.cardHelp}>{NO_EMAIL_LINE}</Words> : null}
              {notices.summary ? (
                <span className={styles.summaryLine}>
                  <Words className={styles.summaryText}>{notices.summary}</Words>
                  <span className={styles.summaryActions}>{notices.read ? <Line w={88} lh={36} h={12} /> : null}<Line w={128} lh={36} h={12} /></span>
                </span>
              ) : null}
            </div>
            <div className={styles.noticeBlock}>
              <Words as="h3" className={styles.noticeHead}>{NOTICES_CARD.muted}</Words>
              <Words as="p" className={styles.mutedLine}>{notices.muted}</Words>
              <span className={styles.chooseWrap}><Line w={208} lh={36} h={12} /></span>
            </div>
            {/* (REG-4966) the news consent's row — its label, its line and the switch */}
            {news ? <div className={styles.consentRow}><span className={styles.consentText}><Words className={styles.consentLabel}>{NEWS.label}</Words><Words className={profile.cardHelp}>{news}</Words></span><Slot kind="switch" /></div> : null}
          </section>
          {keeper || !company ? null : <div className={profile.kitLink}>
            <Bone w={40} h={40} r="var(--om-radius-full)" style={{ flexShrink: 0 }} />
            <span className={profile.kitLinkText}><Words className={profile.kitLinkTitle}>Your public profile</Words><Words className={profile.cardHelp}>{PUBLIC_LINK_HELP}</Words></span>
            <span style={{ width: 24, flexShrink: 0 }} />   {/* (the phone pass 2026-11-29, a bug fix) the page's chevron's room: at 14 on a phone the help wraps where the page's does */}
          </div>}
          {/* (the calm UI build 2026-10-27 — the audit's 1-39) New leads: the switch itself, then the way to your lead preferences on Members */}
          {keeper || desk ? null : <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>{TAKE_LEADS.title}</Words></div>
            <div className={styles.consentRow}><span className={styles.consentText}><Words className={styles.consentLabel}>{TAKE_LEADS.label}</Words><Words className={profile.cardHelp}>{TAKE_LEADS.help}</Words></span><Slot kind="switch" /></div>
            {company ? <div className={profile.kitLink}>
              <Bone w={40} h={40} r="var(--om-radius-full)" style={{ flexShrink: 0 }} />
              <span className={profile.kitLinkText}><Words className={profile.kitLinkTitle}>Lead preferences</Words><Words className={profile.cardHelp}>{MEMBERS_LINK_HELP}</Words></span>
              <span style={{ width: 24, flexShrink: 0 }} />   {/* the chevron's room, as above */}
            </div> : null}
          </section>}
        </div>
      </div>
    </CompanyGhostFrame>
  )
}
