'use client'

import { useSearchParams } from 'next/navigation'
import { GhostChips, GhostField, Line, Slot, Words } from '@/components/shell/ghost-kit'
import { useSeedCount, useSeedFlag, useSeedWords } from '@/lib/ghost-shape'
import { GhostLines } from '../ghost-lines'
import { Bone, GhostSheet } from '@/components/shell/skeleton'
import { DesignerCardGhost } from '@/components/portfolio/designer-card-ghost'
import { AREAS, BUDGET_BANDS, HOME_STATUSES, KEY_TIMES, STYLES, keyLabel } from '@/lib/hangouts/model'
import { AGAIN_LINE, MOBILE_HELP } from './public-words'
import sign from '@/components/contracts/sign/signing-page.module.css'
import styles from './public.module.css'

/**
 * (REG-708; pending modules S27) The public pages' ghost — ONE ghost per page, drawn by its loading.tsx and by its PageReveal alike (neither
 * sets the record's words): the studio's letterhead, the event's card (its eyebrow, its title, its line, when · where · the tables), then the
 * booking form — every label and every choice the form always prints in its own words, the shifts as chips — and who they'll meet (the
 * studio's page); or the homeowner's chat with their designer's card (`own`). The page's own classes; data is bars.
 */
export function HangoutPublicGhost({ own = false }: { own?: boolean }) {
  /* (round 6 2026-11-22 — pm2-s27) a homeowner's own page: its layout's seed (lib/ghost-shapes.server.ts `fetchHangoutOwnGhostSeed`) — the title in its
     own words, and "booked already" when the address says `again` (the page's own line under it) */
  const again = useSearchParams()?.get('again') === '1'
  const client = useSeedWords('hangout.own.client'), titled = useSeedWords('hangout.own.title')
  const ownTitle = again && client ? `You’re booked already, ${client}` : titled
  const eventName = useSeedWords('hangout.own.event')
  return (
    <GhostSheet label="Loading the page">
      <div className={`${sign.page} ${styles.root}`}>
        <div className={sign.top}><span className={sign.brand}><Bone w={28} h={28} r={4} /><Line w={96} lh={20} h={12} className={sign.studio} /></span></div>
        <div className={styles.body}>
          <div className={styles.column}>
            <div className={styles.card}>
              {own && eventName ? <Words className={sign.eyebrow}>{eventName}</Words> : <Line w={180} lh={16} h={10} className={sign.eyebrow} />}
              {own ? (ownTitle ? <Words as="div" className={sign.cardTitle}>{ownTitle}</Words> : <Line w={240} lh={24} h={18} className={sign.cardTitle} />) : <GhostLines className={`${sign.cardTitle} ${styles.ghostLines}`} lh={24} h={18} lines={[330, [110, 'phone']]} />}
              {own ? (again ? <Words as="p" className={styles.text}>{AGAIN_LINE}</Words> : null) : <GhostLines className={`${styles.text} ${styles.ghostLines}`} lines={[500, [120, 'phone']]} />}
              <Facts own={own} />
            </div>
            {own ? <OwnChat /> : <Book />}
          </div>
        </div>
      </div>
    </GhostSheet>
  )
}

/** When (the day, the hours under it) · where (the venue, the address under it) · the tables — the page's facts, their sub-lines its own class.
    (round 6 2026-11-22) A homeowner's own page sets them in their own words from its layout's seed, so a venue or an address that wraps on a
    narrow phone wraps in the ghost too. */
function Facts({ own }: { own: boolean }) {
  const icon = <span className={styles.factIcon}><Bone w={20} h={20} r={4} /></span>
  const seed = { days: useSeedWords('hangout.own.days'), hours: useSeedWords('hangout.own.hours'), venue: useSeedWords('hangout.own.venue'), address: useSeedWords('hangout.own.address') }
  const said = own && !!seed.days
  return (
    <div className={styles.facts}>
      <span className={styles.fact}>{icon}<span className={styles.factText}>
        {said ? <Words>{seed.days!}</Words> : <Line w={84} lh={20} h={12} />}
        {said && seed.hours ? <Words className={styles.factSub}>{seed.hours}</Words> : <Line w={128} lh={20} h={12} className={styles.factSub} />}
      </span></span>
      <span className={styles.fact}>{icon}<span className={styles.factText}>
        {said && seed.venue ? <span className={styles.placeLink}><Words className={styles.placeWords}>{seed.venue}</Words><span className={styles.placeGlyph}><Bone w={16} h={16} r={4} /></span></span> : <Line w={224} lh={20} h={12} className={styles.placeLink} />}
        {said ? (seed.address ? <Words className={styles.factSub}>{seed.address}</Words> : null) : <Line w={256} lh={20} h={12} className={styles.factSub} />}
      </span></span>
      {own ? null : <span className={styles.fact}>{icon}<span className={styles.factText}><Line w={160} lh={20} h={12} /></span></span>}
    </div>
  )
}
function Ask({ label, chips }: { label: string; chips: readonly string[] }) {
  return <div className={styles.ask}><Words className={styles.askLabel}>{label}</Words><GhostChips labels={chips} /></div>
}
function Book() {
  return (
    <>
      <div className={styles.card}>
        <Words as="h2" className={styles.sectionTitle}>Book a chat</Words>
        <GhostLines className={`${styles.fine} ${styles.ghostLines}`} lh={16} h={10} lines={[480, [160, 'phone']]} />
        <div className={styles.form}>
          <GhostField />
          <GhostField say={MOBILE_HELP} />
          <GhostField />
          <div className={styles.ask}><Words className={styles.askLabel}>When you’ll come</Words><GhostChips widths={[194, 188]} /></div>
          <GhostField />
          <Ask label="New, resale or already renovated?" chips={HOME_STATUSES} />
          <Ask label="Your budget" chips={BUDGET_BANDS.map((b) => b.label)} />
          <Ask label="Your keys" chips={KEY_TIMES.map((k) => keyLabel(k))} />
          <Ask label="Where it is" chips={AREAS} />
          <Ask label="Styles you like (optional)" chips={STYLES} />
          <span className={styles.consent}><Slot kind="check" /><GhostLines className={styles.ghostLines} lines={[300, [120, 'phone']]} /></span>
          <div className={styles.actions}><Slot kind="btn" w={124} fill /></div>
        </div>
      </div>
      <div className={styles.card}>
        <Words as="h2" className={styles.sectionTitle}>Who you’ll meet</Words>
        <div className={styles.designers}><DesignerCardGhost when /><DesignerCardGhost when /><DesignerCardGhost when /></div>
      </div>
    </>
  )
}
/** A homeowner's chat(s). (round 6 2026-11-22 — pm2-s27, Vicky: "go with your recommendations") In the shape and the words its layout seeds
    (`fetchHangoutOwnGhostSeed`): as many chat cards as the page's — each its head and status in the page's words, the press or the fine line under
    it, the notes link, the designer's card in full or compact with their own lines — or the cancelled card; the studio's Message line when the
    page has one. A page with no seed (the seed's read failed) draws the booked chat as bars, as before. */
function OwnChat() {
  const seeded = useSeedFlag('hangout.own.seeded', false)
  const chats = useSeedCount('hangout.own.chats', 1)
  const words = {
    chat: useSeedWords('hangout.own.chat'), status: useSeedWords('hangout.own.status'), fine: useSeedWords('hangout.own.fine'), notes: useSeedWords('hangout.own.notes'),
    cancelled: useSeedWords('hangout.own.cancelled'), name: useSeedWords('hangout.own.name'), role: useSeedWords('hangout.own.role'), known: useSeedWords('hangout.own.known'), bio: useSeedWords('hangout.own.bio'),
  }
  const press = useSeedFlag('hangout.own.press', true), designer = useSeedFlag('hangout.own.designer', true), compact = useSeedFlag('hangout.own.compact', false)
  const work = useSeedFlag('hangout.own.work', true), contact = useSeedFlag('hangout.own.contact', true)
  if (!seeded) {
    return (
      <>
        <div className={styles.card}>
          <div className={styles.chat}>
            <Line w={240} lh={24} h={16} className={styles.sectionTitle} />
            <p className={styles.status}><span className={styles.statusIcon}><Bone w={20} h={20} r="50%" /></span><Line w={280} lh={20} h={12} /></p>
            <div className={styles.actions}><Slot kind="btn" w={152} fill /></div>
            <DesignerCardGhost />
          </div>
        </div>
        <span className={styles.contact}><Slot kind="btn" w={180} /></span>
      </>
    )
  }
  const card = (key: number) => (
    <div key={key} className={styles.card}>
      <div className={styles.chat}>
        {words.chat ? <Words as="h2" className={styles.sectionTitle}>{words.chat}</Words> : <Line w={240} lh={24} h={16} className={styles.sectionTitle} />}
        <p className={styles.status}><span className={styles.statusIcon}><Bone w={20} h={20} r="50%" /></span>{words.status ? <Words>{words.status}</Words> : <Line w={280} lh={20} h={12} />}</p>
        {press ? <div className={styles.actions}><Slot kind="btn" w={152} fill /></div> : words.fine ? <Words as="p" className={styles.fine}>{words.fine}</Words> : null}
        {words.notes ? <span className={styles.reviews}><Words>{words.notes}</Words><Bone w={16} h={16} r={4} /></span> : null}
        {designer ? <DesignerCardGhost compact={compact} words={{ name: words.name, role: words.role, known: words.known, bio: words.bio }} work={work} /> : null}
      </div>
    </div>
  )
  return (
    <>
      {chats > 0 ? Array.from({ length: chats }, (_, i) => card(i)) : <div className={styles.card}>{words.cancelled ? <Words as="p" className={styles.text}>{words.cancelled}</Words> : <Line w={320} lh={20} h={12} className={styles.text} />}</div>}
      {contact ? <span className={styles.contact}><Slot kind="btn" w={180} /></span> : null}
    </>
  )
}
