'use client'

import { usePathname } from 'next/navigation'   // (S42 audit A-10)
import { STAMP_HELP } from '@/lib/contracts/countersign'   // (UAT round 2026-11-01, rows 621 · 623)

/* (pending modules S17) a client module: a ghost reads who is signed in (useViewerShape — the app shell's seed) to draw the page they'll see */
import type { ReactNode } from 'react'
import { Bone } from '@/components/shell/skeleton'
import { GhostChip, GhostDisclosure, GhostField, GhostTable, GhostTextButton, HelpLines, Line, Slot, Words, cycle, deskOnly, labelled, phoneOnly, type Col, type PhoneRows } from '@/components/shell/ghost-kit'
import { LibraryGhostFor } from '@/components/company/templates/library-ghost-for'
import { PLAN_TABS, PRICE_BOOK_TABS, TEMPLATE_KINDS } from '@/lib/company/sections'
import { LISTING_SIMULATED_READ, SIMULATED_WORDS } from '@/lib/services/registry'   // (pending modules S34) the Integrations cards' stand-in lines · (the restore 2026-10-31, R-262)
import { CompanyGhostFrame } from './company-ghost-frame'
import { useCredits } from '@/components/credits/credits-client'   // (pending modules S19) Plan & billing's auto top-up, on or off
import { fmtCredits } from '@/lib/credits/model'
import { sgd, topupPrice } from '@/lib/credits/plans'
import profile from './profile-view.module.css'
import members from './members-view.module.css'
import bank from './questionnaire-view.module.css'
import defs from '@/components/om/definition-list.module.css'   // (pending modules S17) the bank is the studio's definitions list
import defCards from './definition-cards.module.css'   // (the phone pass 2026-11-29 — REG-7385) a phone's cards
import { FOLD_WORDS, FoldWordsGhost } from '@/components/om/phone-fold'   // (REG-7380)
import note from './read-only-note.module.css'
import integ from './integrations-view.module.css'
import { INTAKE_READ } from './integrations-read'   // (UAT round 2026-11-02, row 640)
import plan from './plan/plan.module.css'
import { useUsageShape } from './plan/usage-shape'   // (the calm UI build 2026-10-27 — 5-38, lane B5-R)
import tile from '@/components/om/stat-tile.module.css'
import { knobOf } from '@/lib/menu/model'
import { INTEGRATIONS_DEMO_LINE } from '@/lib/company/copy'
import { QANVAST_REVIEWS_DOOR, REVIEW_LINK_HELP } from '@/lib/company/review-link'   // (pending modules S14) · (S41b-5) Reviews' door
import { CASETRUST_ROW_HELP, ENTITY_GST_WORDS, ENTITY_QR_HELP, MEMBER_LIST, MEMBERS_LINKS, MEMBERS_READ_ONLY, MEMBERS_VISIBILITY, PROFILE_DETAILS_HELP, PROFILE_ENTITIES_HELP, PROFILE_REGISTRATIONS_HELP, PROFILE_TAGLINE_HELPER, profileSocialHelp } from '@/lib/company/copy'   // (pending modules S17)
import { linkedText } from '@/lib/settings/copy'
import { BANK_HELP } from '@/lib/company/question-bank'
import { CASETRUST_ID, STUDIO_ACTIONS } from '@/lib/compliance/studio-actions'
import { CERTIFICATE_WORDS } from '@/lib/compliance/certificates'   // (the pending pass 2026-11-03, PL item 3) the Certificate column's words
import { useSeedFlag, useSeedStudio, useSeedWords, useViewerShape } from '@/lib/ghost-shape'
import { WEBHOOK_PLATFORMS } from '@/lib/settings/types'
import { LISTING_WORDS, qanvastConnectionText } from '@/lib/qanvast-listing/model'   // (pending modules S37)
import qv from './qanvast-listing.module.css'

/**
 * (REG-708) Company's page ghosts — one per page, each the page's own layout: its cards, grids and rows keep the page's own classes and
 * bones stand where the words and controls land, at every width (the page's stylesheet moves them). The route's `loading.tsx` draws it
 * and the page hands the same one to its PageReveal, so nothing changes between the two and the reveal lands in place. Counts are the
 * usual page's — a ghost can't know the studio's — and the crossfade takes care of the rest. A card's title and help are the page's own words
 * (`Words`: the letters hidden, the lines drawn), so they wrap as the page wraps them at every width; keep them in step with the page.
 */

const TEMPLATE_TABS = TEMPLATE_KINDS.map((k) => k.label)

/** Company › Profile: Discard · Save; the Company details card (the two-column fields, the tagline, the social links), then (one-home
    N-07) Registrations & accreditations' card table, then Issuing entities — the studio's own first, with (N-13) its GST switch and GST Reg. No.
    (pending modules S17) Every sentence the page always prints is its own (lib/company/copy.ts), each registration its own name and line, and a
    phone's Recorded / Done take their names' room — so the cards fall where the page's fall at 390 as at 1440.
    (the restore 2026-10-31, R-259 · R-261) one page again, as the page draws it — no tabs; the details' help with its field codes. */
export function ProfileGhost() {
  const runs = useViewerShape('role.runs')
  const studio = useSeedStudio()   // (pending modules S31) the social links' example is the studio's own handle
  return (
    <CompanyGhostFrame title={60} actions={runs ? [{ desk: 92 }, { desk: 126 }] : []} label="Loading the company profile">   {/* (REG-4862) Discard · Save changes — (the phone pass 2026-11-29, REG-7204) a phone saves from its foot bar, so its header draws no pair */}
      {runs ? null : <ReadOnlyGhost />}
      <div className={profile.layout}>
        <div className={profile.form}>
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Company details</Words><Words as="p" className={profile.cardHelp}>{PROFILE_DETAILS_HELP}</Words></div>
            <div className={profile.details}>
              {[false, false, true, false, false, false, false, false].map((wide, i) => <div key={i} className={wide ? profile.detailWide : undefined}><GhostField /></div>)}
              <div className={profile.detailWide}><GhostField say={PROFILE_TAGLINE_HELPER} /></div>
            </div>
            <div className={profile.cardHead}><Words as="h3" className={profile.subTitle}>Social links</Words><Words as="p" className={profile.cardHelp}>{profileSocialHelp(studio)}</Words></div>
            <div className={profile.details}>{[0, 1, 2, 3, 4].map((i) => <div key={i}><GhostField /></div>)}</div>
            {/* (pending modules S14) Reviews: the review link across */}
            <div className={profile.subGroup}>
              <div className={profile.cardHead}><Words as="h3" className={profile.subTitle}>Reviews</Words><Words as="p" className={profile.cardHelp}>{REVIEW_LINK_HELP(knobOf('qanvastPartner') === 'on')}</Words></div>
              <div className={profile.details}><div className={profile.detailWide}><GhostField /></div></div>
              {runs && knobOf('qanvastPartner') === 'on' ? <Words as="p" className={profile.cardHelp}>{`${QANVAST_REVIEWS_DOOR.lead}${QANVAST_REVIEWS_DOOR.link}${QANVAST_REVIEWS_DOOR.end}`}</Words> : null}
            </div>
          </section>
          {/* (one-home N-07) the studio's registrations: registration · recorded · done, one row each */}
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Registrations &amp; accreditations</Words><Words as="p" className={profile.cardHelp}>{linkedText(PROFILE_REGISTRATIONS_HELP)}</Words></div>
            <div className={profile.regTable}>
              <div className={profile.regHead}><Bone w={84} h={10} /><Bone w={64} h={10} /><Bone w={72} h={10} /><span className={profile.regCol}><Bone w={32} h={10} /></span></div>   {/* (the pending pass 2026-11-03, PL item 3) + Certificate */}
              {STUDIO_ACTIONS.map((a, i) => (
                <div key={a.id} className={profile.regRow}>
                  <span className={profile.regName}><Words>{a.title}</Words><Words className={profile.regHelp}>{a.id === CASETRUST_ID ? CASETRUST_ROW_HELP : a.subtitle}</Words></span>
                  <span {...labelled(profile.regWho, 'Recorded')}><Line w={cycle([96, 16, 96, 16, 16], i)} lh={16} h={10} style={{ display: 'inline-flex', verticalAlign: 'top' }} /></span>   {/* who and when once recorded, else "—" — (pending modules S37) set on the line's top, as the words are: on a phone, beside the cell's "Recorded · " label, the inline box sat on its baseline and each row drew 1px taller than the page's */}
                  {/* (the pending pass 2026-11-03, PL item 3) the certificate's cell — Add certificate for Owners and Admins (the demo keeps none), else "—" */}
                  <span {...labelled(profile.regCert, CERTIFICATE_WORDS.column)}>{runs ? <GhostTextButton icon label={CERTIFICATE_WORDS.add} /> : <Line w={16} lh={16} h={10} />}</span>
                  <span {...labelled(profile.regCol, 'Done')}><Slot kind="switch" /></span>
                </div>
              ))}
            </div>
          </section>
          {knobOf('qanvastPartner') === 'on' ? <ListingGhost /> : null}   {/* (pending modules S37) Listed on Qanvast, after the registrations */}
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Issuing entities &amp; bank details</Words><Words as="p" className={profile.cardHelp}>{PROFILE_ENTITIES_HELP}</Words></div>
            <div className={profile.entity}>
              <div className={profile.entityHead}><Line w={236} lh={20} h={14} /></div>
              <div className={profile.details}>{[0, 1, 2, 3, 4].map((i) => <div key={i}><GhostField /></div>)}</div>
              {/* (one-home N-13) the studio's GST switch */}
              <span className={profile.switchRow}><Slot kind="switch" /><span><Words>{ENTITY_GST_WORDS.label}</Words>{' '}<Words className={profile.cardHelp}>{ENTITY_GST_WORDS.help}</Words></span></span>
              <div className={profile.details}><div><GhostField /></div></div>   {/* …and its GST Reg. No. */}
              <div className={profile.qrRow}><Bone w={96} h={96} r={4} /><Words className={profile.cardHelp}>{ENTITY_QR_HELP.none}</Words></div>
              <div className={profile.qrRow}><Bone w={96} h={96} r={4} /><Words className={profile.cardHelp}>{`Company stamp · ${STAMP_HELP.none}`}</Words></div>   {/* (UAT round 2026-11-01, rows 621 · 623) the company's stamp */}
              <GhostTextButton label="More details" iconEnd />   {/* (parity map, FB-103) the entity's More details press, closed */}
            </div>
          </section>
          {/* (gaps build H, H-Q21) About the studio, for clients — the year, the story, the awards, the photos */}
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>About the studio, for clients</Words><Line w="70%" lh={20} h={12} /></div>
            <div><GhostField w={200} /></div>
            <Bone w="100%" h={240} r={8} />
            <div className={profile.qrRow}>{[0, 1, 2].map((i) => <Bone key={i} w={120} h={90} r={4} />)}</div>
          </section>
        </div>
      </div>
    </CompanyGhostFrame>
  )
}

/** (pending modules S37) Company › Profile › Listed on Qanvast, in the state the server says the card lands in (the app shell's seed) — its
    head, the line that says where it stands, What Qanvast has, the presses an Owner or an Admin gets and, while one waits, the demo's plays. */
function ListingGhost() {
  const runs = useViewerShape('role.runs')
  const listed = useSeedFlag('qanvast.listed', true)
  const waiting = useSeedFlag('qanvast.waiting', false)
  const asked = useSeedFlag('qanvast.asked', false)
  const outside = useSeedFlag('qanvast.outside', true)
  const standIn = useSeedFlag('qanvast.standin', true)
  const state = listed ? 'listed' : waiting ? 'waiting' : asked ? 'needs_changes' : 'not_applied'
  return (
    <section className={profile.card}>
      <div className={profile.cardHead}>
        <div className={qv.titleRow}>
          <Words as="h2" className={profile.cardTitle}>{LISTING_WORDS.title}</Words>
          <span className={qv.chips}><GhostChip label={LISTING_WORDS.chip[state]} />{listed && waiting ? <GhostChip label="Changes waiting" /> : null}{listed && asked ? <GhostChip label="Changes asked" /> : null}</span>
        </div>
        <Words as="p" className={profile.cardHelp}>{listed ? LISTING_WORDS.helpListed : LISTING_WORDS.helpNot}</Words>
        {standIn ? <Words className={qv.hint}>{runs ? SIMULATED_WORDS.listing : LISTING_SIMULATED_READ}</Words> : null}   {/* (S42E, E-21) as the card says it · (the restore 2026-10-31, R-262) */}
      </div>
      {listed ? <Words as="p" className={qv.state}>{outside ? LISTING_WORDS.outside : 'Listed since 13 Oct ’26.'}</Words> : null}
      {waiting ? <Words as="p" className={listed ? qv.stateQuiet : qv.state}>{listed ? 'Your changes of 13 Oct ’26 wait for Qanvast’s review — your listing stays as it is meanwhile.' : 'Sent on 13 Oct ’26 by Dane Lim. Qanvast usually answers within 3–5 working days — Owners and Admins hear it in the bell.'}</Words> : null}
      {asked ? (
        <div className={qv.ask}><Bone w={20} h={20} r={4} /><span className={qv.askText}><Line w={240} lh={16} h={10} /><Line w="70%" lh={20} h={12} /></span></div>
      ) : null}
      {listed && !outside ? <span className={qv.morePress}><GhostTextButton label={LISTING_WORDS.what} iconEnd /></span> : null}
      {runs ? (
        <div className={qv.actions}>
          {state === 'not_applied' ? <Slot kind="btn" w={164} /> : null}
          {asked ? <Slot kind="btn" w={164} /> : null}
          {asked ? <GhostTextButton label={listed ? LISTING_WORDS.keepListing : LISTING_WORDS.closeAsk} /> : null}
          {listed && !waiting && !asked ? <Slot kind="btn" w={178} /> : null}
          {waiting ? <span data-text-press=""><GhostTextButton label={listed ? LISTING_WORDS.withdrawChanges : LISTING_WORDS.withdraw} /></span> : null}
        </div>
      ) : null}
      {runs && standIn && waiting ? (
        <div className={qv.demo}>
          <Words className={qv.hint}>{LISTING_WORDS.demoLead}</Words>
          <span className={qv.demoPresses}><GhostTextButton icon label={listed ? LISTING_WORDS.playApproved : LISTING_WORDS.playListed} /><GhostTextButton icon label={LISTING_WORDS.playChanges} /></span>
        </div>
      ) : null}
    </section>
  )
}

/** (pending modules S17) The one read-only line a Company page draws above its cards for whoever may only read it (ReadOnlyNote). */
function ReadOnlyGhost({ text = 'Only Owners and Admins change these.' }: { text?: string }) {
  return <p className={note.note}><Bone w={20} h={20} r={4} /><Words>{text}</Words></p>
}

/* (Members calm 2026-11-22) Company › Members as the house list: the demo studio's nine (a ghost can't know the studio's) — who each one is, the
   role's words, the reporting line's, and (for whoever assigns leads) the leads, the projects against their capacity and whether they take new
   leads; the row's tools wait for the pointer, so a resting row draws none (a finger keeps its ⋮). */
/* (the sales demo 2026-12-02, pm2-s17) `wraps`: the member who runs a team — a phone's card line ("Team: …") runs to a second line */
const MEMBER_GHOST: readonly { name: number; email: number; role: number; line: number; wraps?: boolean }[] = [
  { name: 64, email: 140, role: 44, line: 0 }, { name: 60, email: 150, role: 40, line: 0 }, { name: 52, email: 132, role: 56, line: 128, wraps: true },
  { name: 40, email: 124, role: 64, line: 76 }, { name: 66, email: 160, role: 64, line: 76 }, { name: 62, email: 146, role: 64, line: 44 },
  { name: 48, email: 136, role: 64, line: 44 }, { name: 78, email: 132, role: 66, line: 0 }, { name: 64, email: 156, role: 76, line: 0 },
] as const

/** Company › Members: the title with its ⓘ and Add member; the list's bar (the scope pill, Column settings); the house listing table — one quiet row a
    member (the face, name and email · Role · Reports to · Leads · Projects · New leads), or a phone's cards; the foot's two doors. */
export function MembersGhost() {
  const runs = useViewerShape('role.runs')
  const manager = useSeedFlag('dashboard.manager', false)   // (the shell's seed) a Manager's list carries Leads, Projects and New leads too
  const assigns = runs || manager
  return (
    <CompanyGhostFrame title={86} actions={runs ? [{ fold: 143 }] : []} after={['icon']} label="Loading members">   {/* (the phone pass 2026-11-29, REG-7205) Add member is its glyph on the title's line on a phone */}
      <div className={members.layout}>
        {runs ? null : <ReadOnlyGhost text={MEMBERS_READ_ONLY} />}
        <div className={members.list}>
        <div className={members.bar}>
          {/* (the consistency round 2026-11-25, REG-6349) the title and the scope pill on the left, Column settings at the right — as the page */}
          <span className={members.barStart}><Words as="h2" className={members.barTitle}>{MEMBER_LIST.title}</Words><Slot kind="btn" w={122} /></span>
          <span className={members.barEnd}><Slot kind="icon" desk /></span>
        </div>
        <GhostTable className={deskOnly} rows={MEMBER_GHOST.length} cols={[
          { basis: 260, grow: 260, head: 52, cell: (r) => ({ node: <><Bone w={36} h={36} r={4} /><span className={members.whoText}><Line w={MEMBER_GHOST[r]!.name} lh={20} h={12} /><Line w={MEMBER_GHOST[r]!.email} lh={16} h={10} /></span></> }) },
          { basis: 200, grow: 200, head: 30, cell: (r) => MEMBER_GHOST[r]!.role },
          { basis: 218, grow: 218, head: 76, cell: (r) => (MEMBER_GHOST[r]!.line || 12) },   /* (One Settings 2026-11-28, fx13-f) the page's 218 */
          ...(assigns ? [
            { basis: 96, grow: 96, head: 40, cell: 16 },
            { basis: 116, grow: 116, head: 58, cell: (r: number) => (MEMBER_GHOST[r]!.line === 0 && r > 6 ? 12 : 36) },
            { basis: 136, grow: 136, head: 66, cell: (r: number) => (r === 1 ? 64 : r > 6 ? 12 : 34) },
          ] : []),
          { basis: 48, head: null, cell: null },
        ]} />
        <ul className={`${members.cards} ${phoneOnly}`}>
          {MEMBER_GHOST.map((m, i) => (
            <li key={i} className={members.mCard}>
              <div className={members.mHead}><Bone w={36} h={36} r={4} /><span className={members.whoText}><Line w={m.name + 16} lh={24} h={16} /><Line w={m.role + 20} lh={20} h={12} /></span></div>
              {m.wraps ? <span style={{ display: 'block' }}><Line w="94%" lh={20} h={12} /><Line w="46%" lh={20} h={12} /></span> : <Line w={cycle(['64%', '52%', '72%', '58%', '48%'], i)} lh={20} h={12} />}
              <span className={members.mKebab}><Bone w={24} h={24} r={4} /></span>   {/* (the phone pass 2026-11-29 — REG-7383) the ⋮ in the card's corner */}
            </li>
          ))}
        </ul>
        <p className={members.listFoot}><Words>{linkedText(MEMBERS_VISIBILITY)}</Words><span aria-hidden>·</span><Words>{MEMBERS_LINKS.roles}</Words></p>
        </div>
      </div>
    </CompanyGhostFrame>
  )
}

/** Company › Questionnaire: the Question bank card — title and Add question, the help, then the bank's table (question · Required · Active ·
    the row's tools) — (pending modules S17) the studio's definitions list (components/om/definition-list), its own classes. */
export function QuestionnaireGhost() {
  const runs = useViewerShape('role.runs')
  return (
    /* (the calm UI build 2026-10-27 — 5-29 · W-329) New question in the page header; the card is "Questions", its one line and How this works */
    <CompanyGhostFrame title={134} actions={runs ? [{ fold: 140 }] : []} label="Loading the questions">   {/* (the phone pass 2026-11-29, REG-7205) New question is its glyph on the title's line on a phone */}
      <div className={bank.layout}>
        {runs ? null : <ReadOnlyGhost text="Only Owners and Admins change the questions." />}
        <section className={bank.card}>
          <div className={bank.cardHead}>
            <div className={bank.titleRow}><Words as="h2" className={bank.cardTitle}>Questions</Words></div>
            <FoldWordsGhost as="p" className={bank.cardHelp} text={BANK_HELP} />   {/* (the restore 2026-10-31, R-265) the whole help at a desk · (the phone pass 2026-11-29 — REG-7380) a phone's first sentence and More */}
          </div>
          {/* (the phone pass 2026-11-29 — REG-7385) a phone draws one card a question, as the page does — inside the page's own width switch
              (a wrapper each, as questionnaire-view.tsx draws them: the switch's display never meets the table's or the cards' own) */}
          <div className={defCards.phoneOnly}><ul className={defCards.cards}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <li key={i} className={defCards.card}>
                <div className={defCards.head}>{runs ? <span className={defCards.handle}><Bone w={20} h={20} r={4} /></span> : null}<span className={defCards.text}><Line w={cycle([150, 176, 140, 132, 180, 150], i)} lh={24} h={14} /><Line w={cycle([72, 48, 52, 96, 64], i)} lh={20} h={12} /></span>{runs ? <span className={defCards.kebab}><Bone w={24} h={24} r={4} /></span> : null}</div>
                <div className={defCards.flags}><span className={defCards.flag}><Slot kind="switch" /><Line w={60} lh={20} h={12} /></span><span className={defCards.flag}><Slot kind="switch" /><Line w={40} lh={20} h={12} /></span></div>
              </li>
            ))}
          </ul></div>
          <div className={defCards.deskOnly}><div className={defs.table} data-reorder={runs || undefined}>
            <div className={defs.head}><Bone w={64} h={10} /><span className={defs.col}><Bone w={56} h={10} /></span><span className={defs.col}><Bone w={40} h={10} /></span><span className={defs.actionsHead} /></div>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className={defs.row} data-active="">
                {/* (Dane UAT 3.38) the drag handle first, as the page draws it for Owners and Admins */}
                {/* a question wraps to a second line in a phone's narrow column, as most of the demo's do */}
                {/* (the calm UI build 2026-10-27 — a bug fix) the type is a line of body-s words, no longer a chip (16, was 20); (the restore
                    2026-10-31, R-266) the row's four tools again — Move up · Move down · Edit · Delete, 24 each (the house list's, RS1) */}
                <span className={defs.lead}>{runs ? <span className={defs.handle}><Bone w={20} h={20} r={4} /></span> : null}<span className={defs.text}><span style={{ display: 'flex', flexDirection: 'column' }}><Line w={cycle([150, 176, 140, 132, 180, 150, 188, 170], i)} lh={20} h={12} /><Line w={cycle([60, 84, 48, 72], i)} lh={20} h={12} className={phoneOnly} /></span><span className={defs.meta}><Line w={cycle([72, 48, 52, 96, 64], i)} lh={16} h={10} /></span></span></span>
                <span className={defs.col}><Slot kind="switch" /></span>
                <span className={defs.col}><Slot kind="switch" /></span>
                <span className={defs.actions}>{runs ? [0, 1, 2, 3].map((j) => <Bone key={j} w={24} h={24} r={4} />) : null}</span>
              </div>
            ))}
          </div></div>
        </section>
      </div>
    </CompanyGhostFrame>
  )
}

/** Company › Integrations: the cards in the page's order — Qanvast, the website form (its address and Copy), Meta Lead Ads, Webhooks.
    (pending modules S17) Each card's chip, presses and lines as the page draws them for the viewer — the presses only for whoever may change
    them — and the webhook endpoint the demo has (its counters, its four presses), so a phone's lines wrap where the page's do. */
export function IntegrationsGhost() {
  const studioRuns = useViewerShape('role.runs')
  const desk = useViewerShape('role.marketing')   // (S44O — call C6) lead capture is Marketing's to change too
  const runs = studioRuns || desk
  const qanvastListed = useSeedFlag('qanvast.listed', true)   // (pending modules S37)
  const partner = knobOf('qanvastPartner') === 'on'
  /* (the calm UI build 2026-10-27 — 5-14) the title row carries one status word; (the restore 2026-10-31, R-262) a stand-in's own line under
     the help, as the page says it */
  const head = (title: string, chip: string | null, help: string, simulated?: string) => (
    <div className={integ.cardHead}>
      <div className={integ.titleRow}><Words as="h2" className={integ.cardTitle}>{title}</Words>{chip ? <GhostChip label={chip} /> : null}</div>
      <Words as="p" className={integ.cardHelp}>{help}</Words>
      {simulated ? <GhostChip label="Demo" /> : null}   {/* (the sales demo 2026-11-30, F4) the stand-in's line is the quiet Demo tag now, as the page draws it */}
    </div>
  )
  return (
    <CompanyGhostFrame title={118} label="Loading integrations">
      <div className={integ.layout}>
        {runs ? null : <ReadOnlyGhost text="Only Owners, Admins and Marketing change how leads come in; an Owner or an Admin connects Xero." />}
        <Words as="p" className={integ.hint}>{INTEGRATIONS_DEMO_LINE(partner)}</Words>   {/* (the sales demo 2026-11-30, F4) the page's one quiet line */}
        {/* (pending modules S37) the Qanvast chip and help follow the studio's listing */}
        {partner ? <section className={integ.card}>{head('Qanvast', qanvastListed ? 'Connected' : 'Not connected', qanvastConnectionText(qanvastListed), SIMULATED_WORDS.qanvast)}</section> : null}
        <section className={integ.card}>
          {head('Website form by email', 'Connected', 'Set your website form to email this address. Each enquiry becomes a lead with the source Website, unread until someone opens it. A phone number already on a lead goes to Review imported leads instead of a second lead.', SIMULATED_WORDS.email)}
          {/* (UAT round 2026-11-02, row 640) What we read — the page's own lines */}
          <div className={integ.readNote}><Words className={integ.eyebrow}>What we read</Words><div className={integ.readList}>{INTAKE_READ.map(([k, v]) => <div key={k} className={integ.readRow}><Words className={integ.readKey}>{k}</Words><Words className={integ.readValue}>{v}</Words></div>)}</div></div>
          <div className={integ.row}><Slot kind="btn" w={285} /><Slot kind="btn" w={92} /></div>
          <div className={integ.meta}><Line w={140} lh={16} h={10} />{runs ? <GhostTextButton icon label="Try it" /> : null}</div>
        </section>
        <section className={integ.card}>
          {head('Meta Lead Ads', 'Not connected', 'Connect the Facebook page your ads run on, pick the lead forms, and every submission becomes a lead with the source Meta Ads. The form’s questions land in the lead’s fields as mapped below.', SIMULATED_WORDS.meta)}
          <div className={integ.row}><Words className={integ.rowWords}>{runs ? 'In this demo, Connect adds a sample Facebook page — no login opens.' : 'An Owner or an Admin connects the studio’s Facebook page.'}</Words>{runs ? <Slot kind="btn" w={232} /> : null}</div>
        </section>
        <section className={integ.card}>
          {head('Other forms (Zapier, Typeform…)', 'Connected · 1', 'Connect any form tool: make a link, paste it into the tool, and each answer arrives as a lead.')}
          {/* (the sales demo 2026-11-30, F4) the three steps and the accepted fields sit in the closed fold "For your developer" */}
          <GhostDisclosure title="For your developer" />
          {runs ? (
            <div className={integ.newHook}>
              <Words className={integ.eyebrow}>New link</Words>
              <div className={integ.hookForm}>{[WEBHOOK_PLATFORMS.find((p) => p.key === 'generic')?.help ?? '', 'Incoming leads are tagged with this source name.', 'Internal — not shown to clients.'].map((h) => <GhostField key={h} say={h} />)}</div>
              <div style={{ display: 'flex' }}><Slot kind="btn" w={140} /></div>   {/* a block row: an empty inline slot sat on the text's baseline 5px high */}
            </div>
          ) : null}
          <ul className={integ.hooks}>
            <li className={integ.hook}>
              <div className={integ.hookHead}><Line w={84} lh={20} h={12} /><Line w={150} lh={16} h={10} /><Line w={176} lh={16} h={10} /></div>
              <div className={integ.meta}><Line w={56} lh={16} h={10} /><Line w={52} lh={16} h={10} /><Line w={72} lh={16} h={10} /><Line w={128} lh={16} h={10} /></div>
              {runs ? <div className={integ.row}><GhostTextButton icon label="Copy link" /><GhostTextButton icon label="Try it" /><GhostTextButton icon label="Regenerate" /><GhostTextButton icon label="Revoke" /></div> : null}   {/* (the restore 2026-10-31, R-264) */}
            </li>
          </ul>
          <div className={integ.log}><Words className={integ.eyebrow}>Recent activity</Words><ul className={integ.logList}><li className={integ.logRow}><GhostChip label="Created" /><Line w={88} lh={20} h={12} /><Line w={150} lh={16} h={10} /></li></ul></div>
        </section>
      </div>
    </CompanyGhostFrame>
  )
}

/** A section of Plan & AI credits: the title and its help, the tools at the right, the table on the listing's model. */
function PlanSection({ title, help, tools = [], cols, rows, phone }: { title: string; help: string; tools?: number[]; cols: Col[]; rows: number; phone?: PhoneRows }) {
  return (
    <section className={plan.section}>
      <div className={plan.sectionHead}>
        <div className={plan.sectionTitles}><Words as="h2" className={plan.sectionTitle}>{title}</Words><Words className={plan.sectionHelp}>{help}</Words></div>
        {/* (pending modules S17) Column settings (the 36 glyph) is a desk's tool — a phone's cards have no columns to set */}
        <div className={plan.sectionTools}>{tools.map((w, i) => <Slot key={i} kind={w === 36 ? 'icon' : 'btn'} w={w === 36 ? undefined : w} desk={w === 36} />)}</div>
      </div>
      <GhostTable cols={cols} rows={rows} head={56} row={64} phone={phone} />   {/* (REG-727) the page's tables are cards on a phone, and so are these */}
    </section>
  )
}

/** Company › Plan & AI credits › Usage: the period pill and its dates · Export; the three tiles; By member; By tool. */
export function UsageGhost() {
  const usage = useUsageShape()   // (the calm UI build 2026-10-27 — 5-38) what By member drew last on this month · (the restore 2026-10-31) its member count
  return (
    <CompanyGhostFrame title={158} tabs={PLAN_TABS.map((t) => t.label)} label="Loading AI credits">
      <div className={plan.page}>
        {/* (pending modules S17) the Period pill — "Period: This month" at a desk, "This month" on a phone — its dates, Export */}
        <div className={plan.bar}>
          <div className={plan.barStart}><Slot kind="btn" w={186} className={deskOnly} /><Slot kind="btn" w={130} className={phoneOnly} /><Line w={91} lh={16} h={10} /></div>
          <Slot kind="btn" w={100} />
        </div>
        <div className={plan.tiles}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={tile.tile} data-size="compact">
              <Line w={cycle([110, 120, 90], i)} lh={16} h={10} />
              <Line w={cycle([80, 24, 150], i)} lh={null} h={20} className={tile.ghostValue} />
              {/* (r19 regression 2026-12-03 — REG-8355) the month's use reads its comparison as a sentence ("▲ 100% vs the month before"): on a phone's tile it wraps */}
              {i === 1 ? <HelpLines w="70%" w2="40%" /> : <Line w={cycle(['62%', '30%', '54%'], i)} lh={null} h={10} className={tile.ghostHelp} />}
              {i === 0 ? <span className={plan.tileBar} /> : null}
            </div>
          ))}
        </div>
        {/* (the restore 2026-10-31, R-314 · R-315) By member as the page draws it again: every active member (each limit a line of words and its
            ⋮ — the calm build's), the Status column always, no fold */}
        <PlanSection title="By member" help="Set a monthly limit so one person can’t use up the studio’s credits. Every active member is listed." tools={[219, 36]} rows={Math.max(1, usage.members)} phone={{ card: 191, lines: 4 }} cols={[
          { basis: 220, grow: 220, head: 52, cell: (r) => ({ node: <span className={plan.who}><Bone w={36} h={36} r="50%" /><span className={plan.whoText}><Line w={cycle([44, 56, 48, 36, 64, 58, 44], r)} lh={20} h={12} /><Line w={cycle([40, 40, 52, 56, 56, 56, 56], r)} lh={16} h={10} /></span></span> }) },
          { basis: 240, grow: 240, head: 36, cell: { node: <span className={plan.used}><Bone w="100%" h={6} r={3} style={{ maxWidth: 200 }} /><Line w={64} lh={16} h={10} /></span> } },
          { basis: 120, grow: 120, head: 64, cell: 12 },
          { basis: 170, grow: 170, head: 100, cell: (r) => ({ node: <span className={plan.limitCell}><Line w={cycle([56, 76], r)} lh={20} h={12} /><Slot kind="icon" /></span> }) },
        ]} />
      </div>
    </CompanyGhostFrame>
  )
}

/** Company › Plan & AI credits › Plan & billing: the four boxes in the page's two stacks (REG-722: the plan and the card · top-ups and the billing details), then Invoices.
    (pending modules S17) A box's sentence that is the page's own is its words (so it wraps where the page's wraps); a figure is a line. */
type BoxRow = number | string | { say: string }
export function BillingGhost() {
  /* (pending modules S19) auto top-up as the studio has it: the live credits in the reveal, the layout's seed in a cold loader */
  const live = useCredits(null)
  const seededAuto = useSeedFlag('credits.autoTopUp', false)
  const auto = live ? live.autoTopUp : seededAuto ? { below: 500, credits: 1000 } : null
  const box = (title: number | string, rows: BoxRow[], actions: number[], facts: number, card: string, after: BoxRow[] = [], tail: ReactNode = null) => (
    <section className={plan.box} data-card={card}>
      <div className={plan.boxHead}>{typeof title === 'string' ? <Words as="h2" className={plan.boxTitle}>{title}</Words> : <Line w={title} lh={24} h={16} />}</div>
      {rows.map((r, i) => (typeof r === 'object' ? <Words key={i} as="p" className={i === 0 ? plan.boxLine : plan.boxMeta}>{r.say}</Words> : <Line key={i} w={r} lh={i === 0 ? 20 : 16} h={i === 0 ? 12 : 10} />))}
      {facts ? (
        /* (pending modules S19) the facts as the page's own dt / dd — a phone's 8 under each value is the list's rule on its dd, so bare lines
           drew the box 40px short at 390 */
        <dl className={plan.facts}>{Array.from({ length: facts }, (_, i) => [<dt key={`t${i}`}><Line w={cycle([56, 32, 28, 56, 76], i)} lh={20} h={12} /></dt>, <dd key={`d${i}`}><Line w={cycle([140, 90, 160, 250, 140], i)} lh={20} h={12} /></dd>])}</dl>
      ) : null}
      {after.map((r, i) => (typeof r === 'object' ? <Words key={i} as="p" className={plan.boxMeta}>{r.say}</Words> : <Line key={i} w={r} lh={16} h={10} />))}   {/* (pending modules S17) the line under the facts — the GST the invoice carries */}
      {actions.length ? <div className={plan.boxActions}>{actions.map((w, i) => <Slot key={i} kind="btn" w={w} />)}</div> : null}
      {tail}
    </section>
  )
  return (
    <CompanyGhostFrame title={158} tabs={PLAN_TABS.map((t) => t.label)} label="Loading the plan">
      <div className={plan.page}>
        <div className={plan.cards}>
          <div className={plan.cardCol}>
            {/* (pending modules S19) the seats line in its own words (it wraps on a phone) and Change seats between Change plan and Manage billing */}
            {box(150, [230, '46%', { say: '7 of 7 seats in use — one for each member who uses the AI tools · more seats are S$35 a month each' }], [117, 123, 131], 0, 'plan')}
            {/* (the restore 2026-10-31, R-316 · R-317) the card's line with its "(demo)", and the Dodo sentence under it */}
            {box('Payment method', [250, { say: 'Paid through Dodo Payments.' }], [115], 0, 'card')}
          </div>
          <div className={plan.cardCol}>
            {box('Top-ups', [210, { say: 'This month’s credits are used first; top-ups carry over on any plan, after a downgrade or after cancelling.' }], [215], 0, 'topups', [],
              /* (pending modules S19) the Auto top-up row under its rule: the title, the sm switch and its word, the line — off or on */
              <div className={plan.autoRow} aria-hidden>
                <div className={plan.autoHead}><Words className={plan.autoTitle}>Auto top-up</Words><span className={plan.switchLabel}><Slot kind="switch" /><Words>{auto ? 'On' : 'Off'}</Words></span></div>
                {auto
                  ? <p className={plan.boxMeta}><Words>{`When AI credits fall under ${fmtCredits(auto.below)}, add ${fmtCredits(auto.credits)} (${sgd(topupPrice(auto.credits))}) · at most once a month.`}</Words> <GhostTextButton label="Change" /></p>
                  : <Words as="p" className={plan.boxMeta}>Off — when the studio runs low, nothing is bought until you buy it.</Words>}
              </div>)}
            {box('Billing details', [], [], 5, 'billing', ['52%'])}
          </div>
        </div>
        <PlanSection title="Invoices" help="Every payment — the plan and each top-up" tools={[36]} rows={2} phone={{ card: 214, lines: 6 }} cols={[
          { basis: 140, grow: 140, head: 32, cell: 64 },
          { basis: 180, grow: 180, head: 48, cell: 110 },
          { basis: 240, grow: 240, head: 24, cell: 130 },
          { basis: 200, grow: 200, head: 44, cell: 80 },
          { basis: 120, grow: 120, head: 52, cell: 64 },
          { basis: 110, grow: 110, head: 44, cell: { slot: 'chip', w: 36 } },
          { basis: 80, grow: 80, head: 24, cell: 16 },
        ]} />
      </div>
    </CompanyGhostFrame>
  )
}

/** Company › Templates › Brand kit: Discard · Save changes; the lead line, Logo and marks, Colours, Fonts; the default template's preview at the right (≥1025). */
export function BrandKitGhost() {
  const runs = useViewerShape('role.runs')   // (pending modules S17) Discard · Save changes are an Owner's or an Admin's
  const previewName = useSeedWords('brand.preview.name'), previewNote = useSeedWords('brand.preview.note')   // (the sales demo 2026-12-02) the layout's seed
  return (
    <CompanyGhostFrame title={100} actions={runs ? [{ desk: 92 }, { desk: 126 }] : []} tabs={TEMPLATE_TABS} label="Loading the brand kit">   {/* (the phone pass 2026-11-29, REG-7204) Discard · Save changes leave a phone's header for its foot bar */}
      {runs ? null : <ReadOnlyGhost />}
      <div className={profile.layout}>
        <div className={profile.form}>
          {/* (the calm UI build 2026-10-27 — B4's request, 4-35 · W-184) the page's words · (the restore 2026-10-31, R-234 · R-235 — RS4b's page) its
              last sentence and the cards' helpers back */}
          <Words as="p" className={profile.lead}>Your logo, colours and fonts — every template uses them. A template can still differ on its own Brand tab.</Words>
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Logo and marks</Words><Words as="p" className={profile.cardHelp}>The logo, the company stamp and the accreditation badges a template can place. PNG, JPG or SVG.</Words></div>
            <div className={profile.marks}>
              {['Logo', 'Stamp'].map((label) => <div key={label} className={profile.mark}><Words className={profile.markLabel}>{label}</Words><Bone w="100%" h={112} r={4} /><Line w={52} lh={36} h={12} /></div>)}
              <div className={`${profile.mark} ${profile.markWide}`}>
                <Words className={profile.markLabel}>Badges</Words>
                <div className={profile.badges}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <Bone key={i} w={120} h={56} r={4} />)}<Bone w={56} h={56} r={4} /></div>
                <Line w={100} lh={36} h={12} />
              </div>
            </div>
          </section>
          <section className={profile.card}>
            <div className={profile.cardHead}><Words as="h2" className={profile.cardTitle}>Colours</Words><Words as="p" className={profile.cardHelp}>Seven named colours every template refers to by name, and your own — change one here and every template, line and text box that uses it follows.</Words></div>
            {/* (UAT round 2026-11-01, wave A — answer 5) seven with the Second accent */}
            <div className={profile.colours}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} className={profile.colour}><Bone w={48} h={48} r={4} /><span className={profile.colourField}><GhostField /></span></div>)}</div>
          </section>
        </div>
        <aside className={profile.preview} data-fold="shut">   {/* (the phone pass 2026-11-29 — REG-7390) a phone folds the two notes behind More */}
          {/* (pending modules S17) the default template's name, the hint and the note in their own words (the demo's default) — on a phone
              they stand above the cards and wrap there */}
          {/* (the sales demo 2026-12-02 — pm2-s17) the studio's default template's name and its note come from the layout's seed — never typed here */}
          {previewName ? <Words className={profile.previewLabel}>{`Default template · ${previewName}`}</Words> : <span className={profile.previewLabel}><Line w={190} lh={null} h={10} /></span>}
          <div className={profile.previewPage}><Bone w={276} h={390} r={2} /></div>
          {/* (Dane UAT 2.01 · 3.34) Preview, the hint, and the note on what the default template sets itself */}
          <span className={profile.previewOpen}><GhostTextButton icon label="Preview" /></span>
          <span className={profile.previewFold}><Words>{FOLD_WORDS.more}</Words></span>
          <span className={profile.previewHint}><Bone w={16} h={16} r={4} /><Words>Redraws as you edit. The stamp prints only where a template places it.</Words></span>
          {previewNote === '' ? null : previewNote ? <Words as="p" className={profile.previewNote}>{previewNote}</Words> : <p className={profile.previewNote}><Line w="92%" lh={16} h={10} /></p>}
        </aside>
      </div>
    </CompanyGhostFrame>
  )
}

/** A gallery page of Templates (Quotes · Contracts · Tasks · T&Cs & Notes · Payments share one loading.tsx): the tab strip, the scope pill, New Folder, New ▾, the search, the view and ⋮; the Folders row; a row of cards. */
export function TemplateLibraryGhost() {
  const path = usePathname() ?? ''
  const at = TEMPLATE_KINDS.findIndex((k) => path.startsWith(k.href))   // (S42 audit A-10) the strip starts where the page's does
  return (
    <CompanyGhostFrame title={100} tabs={TEMPLATE_TABS} active={at} label="Loading templates">
      {/* (Contracts on the move, P-10) Templates › Contracts lands on rows on a phone and a tablet held upright — its ghost draws them there */}
      <LibraryGhostFor page="templates" pill folders={2} cards={4} rows={path.startsWith('/company/templates/contracts') ? 5 : 0} />
    </CompanyGhostFrame>
  )
}

/** Company › Price book: My Items (the Kind pill and Filters) or My Sections (neither). */
export function PriceBookGhost({ sections = false }: { sections?: boolean }) {
  return (
    <CompanyGhostFrame title={100} tabs={PRICE_BOOK_TABS.map((t) => t.label)} label={sections ? 'Loading the Price book’s sections' : 'Loading the Price book’s items'}>
      <LibraryGhostFor page={sections ? 'price-book-sections' : 'price-book-items'} pill={!sections} filters={!sections} folders={sections ? 1 : 2} cards={sections ? 4 : 5} />
    </CompanyGhostFrame>
  )
}
