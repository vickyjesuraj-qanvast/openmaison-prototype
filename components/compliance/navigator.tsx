'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { NOTE_MAX, type RegistrationNote } from '@/lib/compliance/notes'   // (parity map, TD-110)
import { restoreRegistrationNote, setRegistrationNote } from '@/lib/compliance/notes-actions'
import { Button } from '@/components/ds'
import { FoldText } from '@/components/om/phone-fold'   // (the phone pass 2026-11-29 — REG-7330) the intro's phone fold
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { MetaChip } from '@/components/om/meta-chip'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { Chips } from '@/components/om/chips'
import { ChipRail } from '@/components/om/chip-rail'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { TabSearchEmpty } from '@/components/leads/tasks/tab-search-empty'
import { CompanyShell } from '@/components/company/company-shell'
import { ItemHead, ItemRow } from '@/components/projects/compliance/item-row'
import { useMaisonAi } from '@/lib/maison-ai'
import { withFrom } from '@/lib/nav'
import { displayDateNear } from '@/lib/format'
import { filterByQuery } from '@/lib/search'
import { COMPLIANCE_PHASES, KIND_LABEL, groupByCategory, itemsFor, type ComplianceKind, type CompliancePhase } from '@/lib/compliance/model'
import { STUDIO_ACTIONS, fillStudio, type StudioAction } from '@/lib/compliance/studio-actions'
import { onRecordWords, recordCountLine, studioAnswers } from '@/lib/compliance/studio-proof'   // (UAT round 4, rows 468 · 583)
import type { NavigatorData } from '@/lib/compliance/queries'
import { CertificateLink } from '@/components/company/registration-certificate'   // (the pending pass 2026-11-03, PL item 3)
import { NavigatorGhost } from './navigator-ghost'
import compliance from '@/components/projects/compliance/compliance.module.css'
import styles from './navigator.module.css'

export type NavigatorTab = 'studio' | 'rules'
const KINDS: ComplianceKind[] = ['hdb', 'condo', 'landed']

/**
 * (gaps build I, I-Q12 — 1.0's Compliance Navigator, F-273, its ticks kept in the browser) Tools › Compliance Navigator, on Company's frame:
 * **Your studio** — the studio's own five steps (the HDB contractors' directory, CaseTrust, bizSAFE, BCA licensed contractors, ACRA
 * BizFile+), each with what you need and the steps with the studio's name and UEN from Company › Profile, the official link, and To do / Done
 * with who and when; **Rules by home** — Singapore's checklist by HDB flat, condo and landed home, phase and words, read-only (each project
 * ticks its own on its Compliance tab). (one-home N-07) To do / Done is read from the studio's one record of registrations, recorded on
 * Company › Profile (Owners and Admins, with Undo) — the card's Record as done opens it there.
 * (parity map, TD-110 — 1.0's Internal notes on each action) Each step keeps a **Notes** line: where the application stands, in the studio's
 * words ("Applied on 12 Jan — waiting for HDB to respond."). Owners and Admins add and change it on the card, with Undo; everyone reads it.
 * (the calm UI build 2026-10-27, 6-02 · 6-13) Your studio: each card = its sentence-case title and line (the whole head opens the steps, its
 * chevron at the end — no "Show the steps"), and a ⋮ that also holds Record as done · Add a note (Owners and Admins); Rules by home: the count
 * says how many you must follow, and a one-column list has no "Rule" head. (the restore 2026-10-31, R-361…R-367) Back as before the calm UI
 * build: the intro's whole sentence, each card's agency tag, its whole about, "+ Add a note" and Record in Company › Profile on the card; Rules
 * by home's "Rules for an HDB flat" head with the search beside it, and the count line's "…on its Compliance tab".
 */
export function Navigator({ data, tab, from, kind }: { data: NavigatorData; tab: NavigatorTab; from?: string; /** `?kind=` — the Rules' first kind of home */ kind?: ComplianceKind }) {
  const tabs = [{ label: 'Your studio', href: '/compliance' }, { label: 'Rules by home', href: '/compliance?tab=rules' }]
  const router = useRouter()
  useMaisonAi([
    { label: 'Which of the studio’s steps are still to do?', answer: () => Promise.resolve({
      title: `${STUDIO_ACTIONS.filter((a) => !data.states[a.id]?.done).length} still to do`,
      text: 'The studio’s own registrations, from this page.',
      rows: STUDIO_ACTIONS.filter((a) => !data.states[a.id]?.done).map((a) => ({ id: a.id, label: a.title, meta: a.organisation, href: `/compliance#${a.id}` })) }) },
    { label: 'Show the rules for an HDB flat', run: () => router.push('/compliance?tab=rules&kind=hdb') },
    { label: 'Which projects have compliance to do?', run: () => router.push('/projects') },
  ])
  return (
    <CompanyShell title="Compliance Navigator" tabs={tabs} activeHref={tab === 'rules' ? '/compliance?tab=rules' : '/compliance'} from={from} crumb="Apps" skeleton={<NavigatorGhost tab={tab} />}>
      {tab === 'rules' ? <RulesByHome first={kind ?? 'hdb'} data={data} /> : <YourStudio data={data} />}
    </CompanyShell>
  )
}

function YourStudio({ data }: { data: NavigatorData }) {
  const router = useRouter()
  const [open, setOpen] = useState<string | null>(null)
  /* (one-home N-07) The studio's registrations are recorded once, on Company › Profile — this page reads that record and opens it there,
     on the registrations card, with the way back here (a hash stays last). */
  const profile = `${withFrom('/company/profile', '/compliance')}#registrations`
  const states = data.states
  const done = STUDIO_ACTIONS.filter((a) => states[a.id]?.done).length
  return (
    <div className={styles.page} data-testid="navigator-studio">
      {/* (the restore 2026-10-31, R-361) the intro as it was before the calm UI build: what the page is, how many are done, and that the steps
          carry the studio's name and UEN from Company › Profile, where each is recorded */}
      {/* (the phone pass 2026-11-29 — REG-7330) on a phone the first sentence and "More" — the rest one press away, in place (the house fold).
          (REG-7803, bug fix — found by the PLG port's pj lane) The space before the link rides at the start of `after`: the fold trims its text, so a
          trailing space was lost on a phone once opened ("…fromSettings › Profile"); the desk reads the same words as before. */}
      <FoldText as="p" className={styles.intro} min={0} testId="navigator-progress" pressTestId="navigator-intro-more"
                after={<>{' '}<button type="button" className={styles.link} onClick={() => router.push(profile)}>Settings › Profile</button>{data.mayChange ? ', where each one is recorded as done.' : '. Owners and Admins record them there.'}</>}>
        {`The studio’s own registrations and accreditations — ${done} of ${STUDIO_ACTIONS.length} done. The steps carry ${data.legalName || 'your company’s name'}${data.uen ? ` and UEN ${data.uen}` : ''} from`}
      </FoldText>
      <div className={styles.actions}>
        {STUDIO_ACTIONS.map((a) => <StudioCard key={a.id} a={a} data={data} profile={profile} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />)}
      </div>
    </div>
  )
}

/** One of the studio's steps (6-02): the head opens its steps; the ⋮ holds Record as done · Add a note. (the restore 2026-10-31, R-362…R-365)
    Back as before the calm UI build: the agency tag in the head, the whole about, "+ Add a note" on the card, and Record in Company › Profile
    beside the official portal — the ⋮'s rows stay, a second door to each. */
function StudioCard({ a, data, profile, open: isOpen, onToggle }: { a: StudioAction; data: NavigatorData; profile: string; open: boolean; onToggle: () => void }) {
  const [today] = useState(() => Date.now())   // (the sales demo 2026-11-30, F20) this year's year stays off a day on screen
  const router = useRouter()
  const s = data.states[a.id]
  const note = data.notes[a.id] ?? null
  const cert = data.certificates?.[a.id] ?? null   // (the pending pass 2026-11-03, PL item 3)
  const [menu, setMenu] = useState(false)
  const [noting, setNoting] = useState(false)
  const menuRef = useRef<HTMLButtonElement | null>(null)
  const stepsId = `${a.id}-steps`
  /* (UAT round 4, row 583 — Urban Home: "the step should open a completed view, not the guide") a done registration opens its RECORD first —
     Done, since when and by whom (or what proves it: "UEN on record"), its note — and the guide (what it is, what you'll need, the steps, the
     official portal) folds under "How it was done". Record in Company › Profile, where it is taken off, stays where it was. */
  const done = !!s?.done
  const portal = <Button variant="secondary" appearance="outlined" iconStart={<Icon name="open_in_new" size={20} />} onPress={() => window.open(a.primary.url, '_blank', 'noopener')} data-testid="navigator-portal">{a.primary.label}</Button>
  return (
    <section id={a.id} className={styles.card} aria-label={a.title} data-testid="navigator-action" data-done={s?.done ? '' : undefined}>
      <div className={styles.cardHead}>
        <h3 className={styles.cardHeading}>
          <button type="button" className={styles.headToggle} aria-expanded={isOpen} aria-controls={stepsId} onClick={onToggle} data-testid="navigator-steps-toggle">
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>{a.title}</span>
              <span className={styles.cardSub}>{a.subtitle}</span>
            </span>
            <span className={styles.agency} data-testid="navigator-agency"><MetaChip>{a.short}</MetaChip></span>
            <Icon name="expand_more" size={24} weight={300} className={styles.chev} />
          </button>
        </h3>
        {data.mayChange ? (
          <>
            <Tooltip label="More actions" disabled={menu}>
              <IconButton icon="more_vert" label={`More actions for ${a.title}`} variant="bare" iconSize={20} iconWeight={300} aria-haspopup="menu" aria-expanded={menu} onClick={(e) => { menuRef.current = e.currentTarget; setMenu((m) => !m) }} data-testid="navigator-menu" />
            </Tooltip>
            <PortalMenu open={menu} anchor={menuRef} onClose={() => setMenu(false)} role="menu" align="right" width={MENU_WIDTH.wide} sheetTitle={a.title}>
              {/* (one-home N-07 · the calm UI build, W-337) the door to the one record of it, on Company › Profile */}
              <DropdownItem onSelect={() => { setMenu(false); router.push(profile) }} help="In Settings › Profile">{s?.done ? 'Open the record' : 'Record as done'}</DropdownItem>
              {!note ? <DropdownItem onSelect={() => { setMenu(false); setNoting(true) }}>Add a note</DropdownItem> : null}
            </PortalMenu>
          </>
        ) : null}
      </div>
      <span className={styles.state} data-testid="navigator-state">
        {s?.done ? <MetaChip color="green" icon="check_circle">Done</MetaChip> : <MetaChip color="yellow">To do</MetaChip>}
        {done && s ? <span data-testid="navigator-record-line">{s.evidence ?? onRecordWords({ by: s.byName }, displayDateNear(new Date(s.at), today))}</span>
          : s ? <span>{`${s.byName ? `${s.byName} · ` : ''}${displayDateNear(new Date(s.at), today)}`}</span> : null}
        {/* (the pending pass 2026-11-03, PL item 3 — PJ's held question 2) the certificate kept with the record, added on Company › Profile: its
            name opens it */}
        {cert ? <CertificateLink certificate={cert} testId="navigator-certificate" /> : null}
      </span>
      {done ? null : <p className={styles.about}>{a.about}</p>}
      {/* `key` — opened from the ⋮ or its own + Add a note it starts empty; its own Edit starts from the note (a fresh block each time it opens) */}
      <RegistrationNoteBlock key={noting ? 'edit' : 'read'} actionId={a.id} title={a.short} note={note} mayChange={data.mayChange} editing={noting} onEditing={setNoting} />
      {done ? (
        <button type="button" className={styles.toggle} aria-expanded={isOpen} aria-controls={stepsId} onClick={onToggle} data-testid="navigator-how">
          How it was done<Icon name={isOpen ? 'expand_less' : 'expand_more'} size={16} />
        </button>
      ) : null}
      {isOpen ? (
        <div id={stepsId} className={styles.open}>
          {done ? <p className={styles.about}>{a.about}</p> : null}
          <div className={styles.steps} data-testid="navigator-steps">
            <div className={styles.stepsCol}><span className={styles.stepsLabel}>What you’ll need</span><ul className={styles.list}>{a.need.map((x, i) => <li key={i}>{fillStudio(x, data.legalName, data.uen)}</li>)}</ul></div>
            <div className={styles.stepsCol}><span className={styles.stepsLabel}>Step by step</span><ol className={styles.list} data-ordered="">{a.steps.map((x, i) => <li key={i}>{fillStudio(x, data.legalName, data.uen)}</li>)}</ol></div>
          </div>
          {done ? <div className={styles.buttons}>{portal}</div> : null}
        </div>
      ) : null}
      <div className={styles.buttons}>
        {done ? null : portal}
        {/* (one-home N-07) Mark done / Back to to do were a second place to record it: the door to the one place instead */}
        {data.mayChange ? <Button variant="primary" appearance="text" iconStart={<Icon name="edit" size={20} />} onPress={() => router.push(profile)} data-testid="navigator-record">{done ? 'Open the record in Settings › Profile' : 'Record in Settings › Profile'}</Button> : null}
      </div>
    </section>
  )
}

/** (parity map, TD-110) A registration's note: read, or — for Owners and Admins — added and changed in place; a save answers with Undo, an emptied
    note is removed (and says so). (invented copy) (the restore 2026-10-31, R-363) "+ Add a note" on the card again; the card's ⋮ row (the calm
    UI build, 6-02) opens the same field — `editing` is the card's, so every door opens it. */
function RegistrationNoteBlock({ actionId, title, note, mayChange, editing, onEditing }: { actionId: string; title: string; note: (RegistrationNote & { byName: string | null }) | null; mayChange: boolean; editing: boolean; onEditing: (on: boolean) => void }) {
  const [today] = useState(() => Date.now())   // (the sales demo 2026-11-30, F20) this year's year stays off a day on screen
  const router = useRouter()
  const snackbar = useSnackbar()
  const [text, setText] = useState(() => note?.text ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    if (busy) return
    if (text.trim().length > NOTE_MAX) { setError(`Keep the note to ${NOTE_MAX} characters`); return }
    setBusy(true)
    try {
      const r = await setRegistrationNote(actionId, { text })
      if ('error' in r) { setError(r.error); return }
      onEditing(false); router.refresh()
      if ((r.before?.text ?? '') === (r.note?.text ?? '')) return
      snackbar({ message: r.note ? (r.before ? `${title} note saved` : `${title} note added`) : `${title} note removed`, actionLabel: 'Undo',
        onAction: () => { void restoreRegistrationNote(actionId, r.before).then((u) => { if ('error' in u) snackbar({ message: couldnt('put the note back', refusalOf(u.error)) }); else router.refresh() }, () => snackbar({ message: couldnt('put the note back') })) } })
    } catch { setError('Couldn’t save the note — please try again') } finally { setBusy(false) }
  }
  if (editing && mayChange) {
    return (
      <div className={styles.note} data-testid="navigator-note-edit">
        <TextField label="Notes" value={text} onChange={(v) => { setText(v); setError(null) }} multiline={3} autoFocus maxLength={NOTE_MAX + 20}
                   helper={error ? undefined : 'Where it stands — e.g. Applied on 12 Jan, waiting for HDB to respond'} error={error ?? undefined} />
        <div className={styles.noteButtons}>
          <Button variant="secondary" appearance="text" onPress={() => onEditing(false)} isDisabled={busy}>Cancel</Button>
          <Button variant="secondary" appearance="outlined" onPress={() => { void save() }} isDisabled={busy} data-testid="navigator-note-save">{busy ? 'Saving…' : 'Save note'}</Button>
        </div>
      </div>
    )
  }
  if (!note) return mayChange ? <button type="button" className={styles.toggle} onClick={() => onEditing(true)} data-testid="navigator-note-add"><Icon name="add" size={16} />Add a note</button> : null
  return (
    <div className={styles.note} data-testid="navigator-note">
      <span className={styles.stepsLabel}>Notes</span>
      <p className={styles.noteText}>{note.text}</p>
      <span className={styles.noteMeta}>
        {`${note.byName ? `${note.byName} · ` : ''}${displayDateNear(new Date(note.at), today)}`}
        {mayChange ? <button type="button" className={styles.link} onClick={() => onEditing(true)} data-testid="navigator-note-change">Edit</button> : null}
      </span>
    </div>
  )
}

/** (the calm UI build, 6-13 · W-086) "38 rules — 34 you must follow. Each project ticks its own on its Compliance tab." — the count starts as it
    always did; (the restore 2026-10-31, R-367) where each project ticks them is said again. */
export const rulesCountLine = (n: number, mandatory: number) =>
  `${n} ${n === 1 ? 'rule' : 'rules'}${n ? ` — ${mandatory === n ? (n === 1 ? 'you must follow it' : 'you must follow all of them') : `${mandatory} you must follow`}` : ''}. Each project ticks its own on its Compliance tab.`

function RulesByHome({ first, data }: { first: ComplianceKind; data: NavigatorData }) {
  const [kind, setKind] = useState<ComplianceKind>(first)
  /* (UAT round 4, rows 468 · 583) the rules the studio's record answers on every project read Done here too, and the count says how many */
  const proven = useMemo(() => studioAnswers(data.states), [data.states])
  const [phase, setPhase] = useState<CompliancePhase | 'all'>('all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const items = useMemo(() => {
    const all = itemsFor(kind).filter((i) => phase === 'all' || i.phase === phase)
    return filterByQuery(all, query, (i) => ({ fields: [i.title, i.about, i.authority, i.reference, ...i.steps] }))
  }, [kind, phase, query])
  const groups = groupByCategory(items)
  return (
    <div className={styles.page} data-testid="navigator-rules">
      {/* (the restore 2026-10-31, R-366) the head that names the kind of home, with the search beside it, as before the calm UI build · (REG-4873,
          his call 2 on c02-rs6 (e) — the pending calls build 2026-11-03) the head reads "Rules for" and the kind chips continue its sentence on its
          line ("Rules for [HDB flat] [Condo] [Landed home]") — the picked kind is said once; the search stays at the right */}
      <div className={`${styles.bar} ${styles.rulesBar}`}>
        <div className={styles.rulesFor}>
          <h2 className={`${styles.title} ${styles.rulesTitle}`} data-testid="navigator-rules-title" aria-label={`Rules for ${KIND_LABEL[kind] === 'Condo' ? 'a condo' : KIND_LABEL[kind] === 'HDB flat' ? 'an HDB flat' : 'a landed home'}`}>Rules for</h2>
          <ChipRail label="Kind of home" className={styles.rulesKinds}><Chips label="Kind of home" testId="navigator-kind" value={kind} onChange={(v) => { setKind(v as ComplianceKind); setOpen(null) }} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} /></ChipRail>
        </div>
        <div className={styles.barActions}><ToolbarSearch query={query} onQuery={setQuery} placeholder="Search the rules…" label="Search the rules" /></div>
      </div>
      <div className={styles.filters}>
        <ChipRail label="Phase"><Chips label="Phase" testId="navigator-phase" value={phase} onChange={(v) => { setPhase(v as CompliancePhase | 'all'); setOpen(null) }} options={[{ value: 'all', label: 'Every phase' }, ...COMPLIANCE_PHASES.map((p) => ({ value: p.key, label: p.label }))]} /></ChipRail>
        <p className={styles.count} data-testid="navigator-count">{rulesCountLine(items.length, items.filter((i) => i.level === 'mandatory').length)}{recordCountLine(items.filter((i) => proven[i.id]).length)}</p>
      </div>
      {items.length === 0 ? <TabSearchEmpty noun="rules" searching={!!query.trim()} onClearAll={() => { setQuery(''); setPhase('all') }} /> : (
        <div className={compliance.groups}>
          {groups.map((g) => (
            <section key={g.key} className={compliance.group} aria-label={g.label}>
              <h3 className={compliance.groupHead}>{g.label}<span className={compliance.groupHelp}>{g.help}</span></h3>
              {/* (simplify round 2) a card table with its head (REG-727), as the project's Compliance view — the rule list reads as one. (the restore
                  2026-10-31, R-134 — RS3's request) the "Rule" head is back, as the project's "Item" head */}
              <div className={compliance.table} role="table" aria-label={g.label} data-card-table="">
                <ItemHead label="Rule" actions={false} />
                {g.items.map((item) => <ItemRow key={item.id} item={item} answer={proven[item.id] ?? null} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
