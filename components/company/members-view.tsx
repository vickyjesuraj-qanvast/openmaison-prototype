'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { GHOST_MIN_MS } from '@/components/shell/page-reveal'
import { readInviteParams } from '@/lib/leads/task-links'   // (parity map, TD-019)
import { Avatar } from '@/components/om/avatar'
import { MetaChip } from '@/components/om/meta-chip'
import { InfoTip } from '@/components/om/info-tip'
import { ScopePill } from '@/components/om/scope-pill'
import { PortalMenu } from '@/components/om/portal-menu'
import { FootStart } from '@/components/om/surface-parts'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { useTableColumns } from '@/components/om/table-columns'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { MOBILE, TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { MemberCards, MembersTable, RowVerb, memberColumnDefs, type MemberLine, type MemberMenuItem, type MemberScope } from './members-table'
import { MemberPanel, type PanelSection } from './member-panel'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { Dialog } from '@/components/om/dialog'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { useSnackbar } from '@/components/om/snackbar'
import { CompanyShell } from './company-shell'
import { MembersGhost } from './company-ghosts'
import { ROLES, isRole, type Role } from '@/lib/leads/enums'
import { onLeads } from '@/lib/settings/roles'   // (parity map, FB-114)
import { runsStudio } from '@/lib/leads/assign-policy'
import { addBlock, deactivateBlock, detailsBlock, firstNameOf, reactivateBlock, roleChangeBlock, seatBlock, takesNewSeat } from '@/lib/company/member-rules'
import { displayDate, isSgPhone, phoneDigits, phoneTyped, titleCaseName, possessive } from '@/lib/format'
import type { MembersData, MemberRow } from '@/lib/company/members'
import { addMember, contactElsewhere, cancelMemberInvitation, deactivateMember, inviteMemberAgain, reactivateMember, saveMemberDetails, sendMemberInvitation, setMemberAccepting, setMemberCapacity, setMemberManager, setMemberPreferences, setMemberRole, type Released } from '@/app/company/members-actions'
import { INVITE_DAYS, channelWords, channelsFor, inviteLine, inviteStateOf, joinPath, waitingOn, type InviteState } from '@/lib/company/invitations'   // (pending modules S09)
import { copyText } from '@/lib/clipboard'
import { openPlans, openSeats } from '@/components/credits/credits-client'
import { SeatFullNote, SeatRest, SeatRestRow, seatWords, useSeats } from './seat-note'   // (REG-4965 · REG-4968) the plan's seats, one piece
import { opensWorkspace } from '@/lib/settings/roles'
import { MemberDetailsFields, detailsErrors, draftChanged, draftOf, hasErrors, type DetailsDraft } from './member-details-fields'   // (pending modules S01)
import { withFrom } from '@/lib/nav'
import { payNowShown } from '@/lib/finance/model'   // (simplify round 2)
import { PayNowDialog } from './paynow-dialog'   // (pending modules S14) one dialog, two doors
import { VISIBILITY_HREF } from '@/lib/settings/types'   // (pending modules S14) Who sees leads' one home
import { MemberRoleField, memberRoleFacts } from './member-role-field'   // (the pending calls build 2026-11-03, card p1-b1)
import { roleBoxWords } from '@/lib/settings/role-editor'   // (Members calm 2026-11-22) the Role box's words, on the list too
import type { MemberRolesData } from '@/lib/settings/role-data'
import { CAPACITY_MAX, CAPACITY_MIN, capacityOf, clampCapacity, seesWorkload, setsCapacity } from '@/lib/projects/workload'   // (one-home N-17)
import { ReadOnlyNote } from './read-only-note'
import { EMAIL_RE, MSG } from '@/lib/forms'
import { Button, Switch } from '@/components/ds'
import { linkedText } from '@/lib/settings/copy'
import { PreferencesDialog } from './preferences-dialog'
import { HelpLink } from './help-link'
import { SignatureSettings, type SignatureDraft } from '@/components/quotes/editor/signature/signature-section'
import { saveMemberSignature } from '@/app/quotes/signature-actions'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { parsePreferences, summarisePreferences, type LeadPreferences } from '@/lib/company/preferences'
import { MEMBER_LIST, MEMBER_PANEL, MEMBER_WORDS, MEMBERS_HELP, MEMBERS_LINKS, MEMBERS_READ_ONLY, MEMBERS_VISIBILITY } from '@/lib/company/copy'   // (pending modules S17) the words the ghost reads too
import { landlineOnlyKey } from '@/lib/auth/model'   // (S44O — row 344) a member's only sign-in key is a mobile
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for its to-dos
import styles from './members-view.module.css'

/* (the calm UI build 2026-10-27 — W-057) a Designer with no Manager: the select's value, said as a studio says it (the stored value is null) */
const NOBODY = MEMBER_WORDS.noManager
/* (one-home N-17) A member's project capacity, as Settings › Projects › Workload counts it: 1 to 20, or the studio's default. */
const CAPACITY_COUNTS = Array.from({ length: CAPACITY_MAX - CAPACITY_MIN + 1 }, (_, i) => `${i + CAPACITY_MIN} ${i + CAPACITY_MIN === 1 ? 'project' : 'projects'}`)
const listNames = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

/**
 * Company › Members (REG-601, no mock — Profile's card shell on the DS): one row per member — avatar, name and email, the Role
 * select (Owner · Admin · Manager · Designer), "Reports to" for a Designer (one of the Managers), the leads they hold. Owners
 * and Admins change roles and reporting lines; everyone else reads. The last Owner cannot be demoted. What a Manager may
 * assign and who sees which leads follow from here (Settings › Leads › Who sees leads).
 * (Members calm 2026-11-22 — Vicky: "this members page looks soo overwhelming and out of our design standard compared to other listing and edit
 * detailed/edit pages. Fix this as well.") The house's list and edit panel: the page header with Add member (its one filled button) and the roles
 * paragraph as an ⓘ beside the title; a scope pill (Active · Invited · Deactivated, each with its count) and Column settings over the house
 * listing table (members-table.tsx) — one quiet row a member, its tools waiting for the pointer; a row opens the member's panel (member-panel.tsx)
 * where every control the row carried at rest now sits, with the same rule, refusal, save and Undo as before (nothing below changed but where
 * it is drawn); the list's foot keeps the two doors to Settings › Roles & access. The ledger: .claude/calm-build/uh-r7/MB/outcome.md.
 */
export function MembersView({ data, from, roles }: { data: MembersData; from?: string; /** (p1-b1) the studio's roles table for the Role box */ roles?: MemberRolesData }) {
  const T = wordsFor('todo')
  const L = MEMBER_LIST
  const router = useRouter()
  const snackbar = useSnackbar()
  const [rows, setRows] = useState<MemberRow[]>(data.members)
  /* (sweep S4 #1) the server's answer is the list: Add member, Deactivate and Reactivate show their result as the page refreshes */
  const [seed, setSeed] = useState(data.members)
  if (data.members !== seed) { setSeed(data.members); setRows(data.members) }
  const canEdit = runsStudio(data.viewer.role)
  /* (REG-612, parity Q-27) Open to new leads + preferences: Owners and Admins for anyone, a member for themself. */
  const [prefsFor, setPrefsFor] = useState<MemberRow | null>(null)
  /* (pending modules S27 — api:designer-portfolio-profiles) a member's public card — the About page's entry (gaps build H) with their years and
     their work — is one page of its own, their Public profile: Owners and Admins open anyone's, a member their own */
  const openProfile = (m: MemberRow) => router.push(withFrom(`/company/members/${m.id}/profile`, '/company/members'))
  const mayPrefs = (m: MemberRow) => canEdit || m.isYou
  const toggleAccepting = async (m: MemberRow, on: boolean) => {
    const prev = rows
    setRows((rs) => rs.map((x) => (x.id === m.id ? { ...x, acceptingLeads: on } : x)))
    try { await setMemberAccepting(m.id, on); snackbar({ message: on ? `${m.name} is open to new leads` : `${m.name} isn’t taking new leads` }); router.refresh() }   // (the calm UI build 2026-10-27 — W-142) the row's own words
    catch { setRows(prev); snackbar({ message: `Couldn’t change whether ${m.name} takes new leads — please try again` }) }
  }
  const savePrefs = async (prefs: LeadPreferences, specialty: string) => {
    const m = prefsFor; if (!m) return
    const cleared = Object.keys(prefs).length === 0 && !specialty.trim()
    setPrefsFor(null)
    const prev = rows
    setRows((rs) => rs.map((x) => (x.id === m.id ? { ...x, leadPreferences: Object.keys(prefs).length ? JSON.stringify(prefs) : null, specialty: specialty.trim() || null } : x)))
    try { await setMemberPreferences(m.id, { preferences: prefs, specialty }); snackbar({ message: cleared ? 'Lead preferences cleared' : 'Lead preferences saved' }); router.refresh() }
    catch { setRows(prev); snackbar({ message: 'Couldn’t save the preferences — please try again' }) }
  }
  const active = rows.filter((m) => m.isActive)
  const inactive = rows.filter((m) => !m.isActive)
  const managers = active.filter((m) => m.role === 'Manager')
  const activeOwners = active.filter((m) => m.role === 'Owner').length
  const viewer = data.viewer
  /* (REG-646, settings parity Q-06) The Owner rules: an Admin never offers Owner; a row the viewer may not change says why. */
  const roleOptions = viewer.role === 'Owner' ? [...ROLES] : ROLES.filter((r) => r !== 'Owner')
  /* (Dane UAT 2.11) An Owner's own row says how ownership passes — the rule is unchanged: another member is made an Owner first, then they
     change this one's role. Every other refusal keeps the rule's own words. */
  const OWN_OWNER = 'You’re the studio’s Owner — make another member an Owner, then they can change your role.'
  const roleBlock = (m: MemberRow) => (canEdit ? (m.id === viewer.id && viewer.role === 'Owner' ? OWN_OWNER : null) ?? roleChangeBlock(viewer, m, m.role as Role, activeOwners) ?? (m.role === 'Owner' && viewer.role !== 'Owner' ? 'Only an Owner makes or unmakes an Owner' : null) : 'Only Owners and Admins set roles')
  const changeRole = async (m: MemberRow, role: string) => {
    if (!isRole(role) || role === m.role) return
    if (seatRefused(m, role)) return   // (REG-4965) into a seat with none free: said, never sent
    const prev = rows
    setRows((rs) => rs.map((x) => (x.id === m.id ? { ...x, role, managerId: role === 'Designer' ? x.managerId : null, reportsTo: role === 'Designer' ? x.reportsTo : null } : x.managerId === m.id && role !== 'Manager' ? { ...x, managerId: null, reportsTo: null } : x)))
    try {
      const r = await setMemberRole(m.id, role as Role)
      if ('error' in r) { setRows(prev); snackbar({ message: r.error }); return }
      snackbar({ message: role === 'Accounting' || role === 'Marketing' ? `${m.name} is now in ${role}` : `${m.name} is now ${role === 'Owner' || role === 'Admin' ? 'an' : 'a'} ${role}` }); router.refresh()   // (parity map, FB-114) invented copy · (S44O — C6) in Marketing
    } catch { setRows(prev); snackbar({ message: 'Couldn’t change the role — please try again' }) }
  }
  /* Add member — name, phone, email, role; the rules decide the roles offered. */
  const [adding, setAdding] = useState<{ name: string; phone: string; email: string; role: Role; managerId: string | null; tried: boolean } | null>(null)
  /* (parity map, TD-019 — 1.0's Member Invite task) An ask to add someone outside the studio (the bell's `invite_requested`, the Owners' task)
     lands here with `?add=<name>&phone=<8 digits>`: Add member opens filled in, for whoever may add members, once the page shows; the
     address drops the ask so a refresh doesn't open it again. */
  const params = useSearchParams()
  /* (S42 audit A-08) ⌘K's Create › Add a member lands with `?new=1`: Add member opens empty, the same way */
  const [landing] = useState(() => (canEdit ? readInviteParams(params) ?? (params.get('new') === '1' ? { name: '', phone: '' } : null) : null))
  useEffect(() => {
    if (!landing) return
    try { const u = new URL(window.location.href); u.searchParams.delete('add'); u.searchParams.delete('phone'); u.searchParams.delete('new'); window.history.replaceState(null, '', u.toString()) } catch { /* the address is a convenience */ }
    const t = window.setTimeout(() => setAdding({ name: landing.name, phone: landing.phone, email: '', role: 'Designer', managerId: null, tried: false }), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landing])
  /* (UX audit S6) The member just added: their row comes into view and pulses once (REG-575's attention look), and the snackbar's action
     opens their Reports to — the next step a Designer needs. */
  const [fresh, setFresh] = useState<string | null>(() => { const o = params.get('open'); return o === 'me' ? data.members.find((x) => x.isYou)?.id ?? null : o })   // (pending modules S09) the bell's "joined the studio" lands on their row · (S42 audit A-08) ⌘K's "Open to new leads" lands on your own (`me`)
  useEffect(() => {
    if (!params.get('open')) return
    try { const u = new URL(window.location.href); u.searchParams.delete('open'); window.history.replaceState(null, '', u.toString()) } catch { /* the address is a convenience */ }
  }, [params])
  /* (pending modules S40 — api:designer-portfolio-profiles) A member's Public profile opens their lead preferences here (`?prefs=<id>`): their
     specialty is what clients read as Known for. The dialog opens once the page shows, for whoever may set them (Owners and Admins for anyone,
     a member for themself — REG-612), and the address drops the ask so a refresh doesn't open it again; Back returns to the profile. */
  const [prefsLanding] = useState(() => { const id = params.get('prefs'); const m = id ? data.members.find((x) => x.id === id) : undefined; return m && (canEdit || m.isYou) && onLeads(m.role) && m.isActive ? m : null })
  useEffect(() => {
    if (!params.get('prefs')) return
    try { const u = new URL(window.location.href); u.searchParams.delete('prefs'); window.history.replaceState(window.history.state, '', u.toString()) } catch { /* the address is a convenience */ }
  }, [params])
  useEffect(() => {
    if (!prefsLanding) return
    const t = window.setTimeout(() => setPrefsFor(prefsLanding), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [prefsLanding])
  useEffect(() => {
    if (!fresh || !rows.some((m) => m.id === fresh)) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.querySelector(`[data-member-id="${CSS.escape(fresh)}"]`)?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
    const t = window.setTimeout(() => setFresh(null), 1600)
    return () => window.clearTimeout(t)
  }, [fresh, rows])
  /* ── (Members calm 2026-11-22) The list and the member's panel ── */
  const phone = useMediaQuery(MOBILE)
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone   // (the house's touch-tablet set, `om.columns.members.tablet`)
  /* (Calm rule 5) the columns a role acts on: Projects for whoever sees the Workload view; Leads and New leads for whoever assigns them (Owners,
     Admins, a Manager for their team) — a Designer finds them in Column settings and on each member's panel */
  const viewerRole = data.viewer.role
  /* (REG-7186) two sets — the quiet list's, and the one for a list with a row's verb showing (a wider trail; Projects may rest): which one
     applies is known once the shown rows are, below */
  const workload = seesWorkload(viewerRole), assignsLeads = runsStudio(viewerRole) || viewerRole === 'Manager'
  const quietDefs = useMemo(() => memberColumnDefs(workload, assignsLeads), [workload, assignsLeads])
  const verbDefs = useMemo(() => memberColumnDefs(workload, assignsLeads, true), [workload, assignsLeads])
  /* the member whose panel is open — a row's press, the ⋮'s Open, a door's `?open=` (once the page shows, their row lit as before) */
  const [openId, setOpenId] = useState<string | null>(null)
  const [landed] = useState(() => (fresh && data.members.some((m) => m.id === fresh) ? fresh : null))
  useEffect(() => {
    if (!landed) return
    const t = window.setTimeout(() => setOpenId(landed), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landed])
  /* Active (everyone in the team, those still to come in with them) · Invited (only those still to come in) · Deactivated — `?scope=` keeps it;
     a door to a deactivated member lands on their list */
  const [scope, setScopeState] = useState<MemberScope>(() => {
    const q = params.get('scope')
    if (q === 'invited' || q === 'deactivated') return q
    return landed && data.members.find((m) => m.id === landed)?.isActive === false ? 'deactivated' : 'active'
  })
  const setScope = (next: MemberScope) => {
    setScopeState(next)
    try { const u = new URL(window.location.href); if (next === 'active') u.searchParams.delete('scope'); else u.searchParams.set('scope', next); window.history.replaceState(window.history.state, '', u.toString()) } catch { /* the address is a convenience */ }
  }
  const [scopeOpen, setScopeOpen] = useState(false)
  const [columnsOpen, setColumnsOpen] = useState(false)
  /* the Snackbar's "Set who they report to" after Add member (UX audit S6): their panel opens and its Reports to opens its list, the keyboard's
     way (the field opens on ↓ as it does on a press) — once the panel has slid in and taken focus */
  const openReportsTo = (id: string) => {
    setOpenId(id)
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-reports-to="${CSS.escape(id)}"] [role="combobox"]`)
      if (!el) return
      el.focus({ preventScroll: true })
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    }, 450)
  }
  const [busy, setBusy] = useState(false)
  /* (UAT round 2026-11-02, rows 648 + 344) the person may already use OpenMaison with another studio — Add member never refuses them; the note
     says so as the mobile or the email is typed (the other studio's name only), once it reads as a mobile or an email */
  const lookupKey = adding ? [isSgPhone(phoneDigits(adding.phone)) ? phoneDigits(adding.phone) : '', EMAIL_RE.test(adding.email.trim()) ? adding.email.trim().toLowerCase() : ''].join('|') : '|'
  const [elsewhere, setElsewhere] = useState<{ key: string; studios: string[] } | null>(null)
  useEffect(() => {
    if (lookupKey === '|') return
    const [phone = '', email = ''] = lookupKey.split('|')
    const t = window.setTimeout(() => { void contactElsewhere({ phone, email }).then((r) => setElsewhere({ key: lookupKey, studios: 'error' in r ? [] : r.studios }), () => {}) }, 400)
    return () => window.clearTimeout(t)
  }, [lookupKey])
  const otherStudios = elsewhere?.key === lookupKey ? elsewhere.studios : []
  /* (sweep S4 #23) the house messages (lib/forms.ts) — the lead form's words for a name, a phone and an email */
  const addErrors = adding ? {
    name: adding.name.trim() ? undefined : MSG.required,
    phone: adding.phone && !isSgPhone(phoneDigits(adding.phone)) ? MSG.phone : landlineOnlyKey(adding) ?? undefined,   // (S44O — row 344) their only sign-in key is a mobile
    email: adding.email && !EMAIL_RE.test(adding.email.trim()) ? MSG.email : undefined,
  } : {}
  const submitAdd = async () => {
    if (!adding || busy || seatFull) return
    if (addErrors.name || addErrors.phone || addErrors.email) { setAdding({ ...adding, tried: true }); return }
    setBusy(true)
    try {
      const designer = adding.role === 'Designer'
      const mgr = designer && adding.managerId ? managers.find((x) => x.id === adding.managerId) ?? null : null
      const r = await addMember({ name: adding.name, phone: adding.phone, email: adding.email, role: adding.role, managerId: mgr?.id ?? null })
      if ('error' in r) { snackbar({ message: r.error }); return }
      const name = titleCaseName(adding.name), id = r.id ?? null   // (Dane UAT 2.07) as the server saved it
      setAdding(null); if (id) setFresh(id); router.refresh()
      const added = adding.role === 'Accounting' || adding.role === 'Marketing' ? `${name} added in ${adding.role}` : `${name} added as ${adding.role === 'Owner' || adding.role === 'Admin' ? 'an' : 'a'} ${adding.role}`   // (pending modules S09, a bug fix) it read “added as a Accounting”
      /* (pending modules S09) and invited — the snackbar says how it went; the row keeps saying it until they come in */
      const via = r.invited?.length ? ` — invitation sent by ${channelWords(r.invited)}` : r.invited ? ' — invitation not sent: no mobile or email' : ''
      /* (UX audit S6) the next step rides the snackbar: a Designer who reports to nobody yet is one press from their Reports to */
      snackbar(mgr ? { message: `${added}, reporting to ${mgr.name}${via}` }
        : designer && id && managers.length ? { message: `${name} added${r.invited?.length ? ' and invited' : ''}`, actionLabel: 'Set who they report to', onAction: () => openReportsTo(id) }   // the role is the dialog's; the line keeps to the 344 bar
        : { message: `${added}${via}` })
    } catch { snackbar({ message: 'Couldn’t add the member — please try again' }) } finally { setBusy(false) }
  }
  /* Deactivate — the member's open work named first; Undo brings them straight back. */
  const [leaving, setLeaving] = useState<MemberRow | null>(null)
  const reactivate = async (m: MemberRow, undo?: Released) => {
    try {
      const r = await reactivateMember(m.id, undo)
      if ('error' in r) { snackbar({ message: r.error }); return }
      snackbar({ message: undo ? `${m.name} is back` : `${m.name} reactivated — back in every picker` }); router.refresh()
    } catch { snackbar({ message: `Couldn’t reactivate ${m.name} — please try again` }) }
  }
  const deactivate = async () => {
    const m = leaving; if (!m) return
    setLeaving(null)
    try {
      const r = await deactivateMember(m.id)
      if ('error' in r) { snackbar({ message: r.error }); return }
      setOpenId((o) => (o === m.id ? null : o))   // (Members calm 2026-11-22) their panel closes with them; Undo brings them back
      snackbar({ message: `${m.name} deactivated`, actionLabel: 'Undo', onAction: () => { void reactivate(m, r.released) } }); router.refresh()
    } catch { snackbar({ message: `Couldn’t deactivate ${m.name} — please try again` }) }
  }
  const leaveMessage = (m: MemberRow) => {
    const work = [m.openLeads ? `${m.openLeads} open ${m.openLeads === 1 ? 'lead' : 'leads'}` : '', m.openQuotes ? `${m.openQuotes} ${m.openQuotes === 1 ? 'quote' : 'quotes'} in progress` : ''].filter(Boolean).join(' and ')
    const one = m.openLeads + m.openQuotes === 1
    /* (sweep S4 #6) what the deactivation lets go is named before it is confirmed — their team, the backup approver's seat */
    const team = m.role === 'Manager' ? active.filter((x) => x.managerId === m.id).map((x) => x.name) : []
    const lets = [team.length ? `${listNames(team)} will report to nobody` : '', data.backupApproverIds.includes(m.id) ? 'they stop being the backup approver for quotes' : ''].filter(Boolean).join(', and ')
    return `${m.name} leaves every picker and stops getting new leads. ${work ? `Their ${work} ${one ? 'stays' : 'stay'} with them — reassign ${one ? 'it' : 'them'} from the listing.` : 'Nothing open is on their name.'}${lets ? ` ${lets.charAt(0).toUpperCase()}${lets.slice(1)}; Undo gives ${team.length + (data.backupApproverIds.includes(m.id) ? 1 : 0) === 1 ? 'it' : 'them'} back.` : ''} Their notes, ${T.many} and history stay as they are; Reactivate brings them back.`
  }
  /* (pending modules S01 — his "build all of them" 2026-10-11) Edit details: an Owner or an Admin fixes another member's name, email, phone and
     photo (an Owner's, only an Owner) — Add member's fields and checks, and (1.0) never another member's name, email or phone. Your own are on
     Your profile. The dialog closes once the save lands; Undo saves the details back as they were. */
  const [editing, setEditing] = useState<{ m: MemberRow; draft: DetailsDraft; tried: boolean } | null>(null)
  const [editBusy, setEditBusy] = useState(false)
  const saveDetails = async () => {
    const e = editing
    if (!e || editBusy) return
    if (hasErrors(detailsErrors(e.draft))) { setEditing({ ...e, tried: true }); return }
    if (!draftChanged(e.draft, e.m)) { setEditing(null); return }
    setEditBusy(true)
    try {
      const r = await saveMemberDetails(e.m.id, { name: e.draft.name, email: e.draft.email, phone: e.draft.phone, ...(e.draft.photo !== undefined ? { photo: e.draft.photo } : {}) })
      if ('error' in r) { snackbar({ message: couldnt('save the details', refusalOf(r.error)) }); return }   // the dialog keeps what was typed
      setEditing(null); router.refresh()
      snackbar({ message: `${possessive(r.after.name)} details are saved`, actionLabel: 'Undo', onAction: () => {
        void saveMemberDetails(e.m.id, { name: r.before.name, email: r.before.email, phone: r.before.phone, photoId: r.before.photoId }).then((u) => {
          if ('error' in u) snackbar({ message: couldnt('put the details back', refusalOf(u.error)) }); else router.refresh()
        }, () => snackbar({ message: couldnt('put the details back') }))
      } })
    } catch { snackbar({ message: couldnt('save the details') }) } finally { setEditBusy(false) }
  }
  /* The press beside a name (a pencil keeps the row's line as it was): your own opens Your profile; an Owner's or an Admin's opens Edit details;
     a row they may not change says why in its tooltip. (the restore 2026-10-31, R-241 · R-242) back beside the name — the calm build had moved
     it into the row's ⋮ and a member drawer, both gone with it. (Members calm 2026-11-22) beside the name the member's panel is titled with —
     its head's pencil, before the close (the house panel's 24 head action, DrawerAction's) */
  const editPress = (m: MemberRow) => {
    if (m.isYou) return <Tooltip label="Edit your details on Your profile"><IconButton icon="edit" label="Edit your details on Your profile" size={24} variant="bare" iconSize={24} onClick={() => router.push(withFrom('/profile', '/company/members'))} data-testid="member-your-profile" /></Tooltip>
    if (!canEdit) return null
    const why = detailsBlock(viewer, m)
    return why ? <Tooltip label={why}><IconButton icon="edit" label={`Edit ${possessive(m.name)} details — ${why}`} size={24} variant="bare" iconSize={24} aria-disabled="true" data-testid="member-edit" /></Tooltip>
      : <Tooltip label="Edit details"><IconButton icon="edit" label={`Edit ${possessive(m.name)} details`} size={24} variant="bare" iconSize={24} onClick={() => setEditing({ m, draft: draftOf(m), tried: false })} data-testid="member-edit" /></Tooltip>
  }
  /* (UX audit S11) Your own signature, set here as in a quote's Signature section — the same dialog and the same save. */
  const [signing, setSigning] = useState<SignatureDraft | null>(null)
  const saveSignature = async () => {
    const v = signing
    if (!v || !v.name.trim() || (v.kind !== 'type' && !v.data)) return   // (Dane UAT 6.23) a drawing or an uploaded picture
    try {
      const r = await saveMemberSignature({ kind: v.kind, name: v.name.trim(), data: v.kind === 'type' ? null : v.data })
      if ('error' in r) { snackbar({ message: couldnt('save the signature', r.error) }); return }   // the dialog stays with the picture
      setSigning(null); snackbar({ message: 'Signature saved — it prints on the quotes you prepare' }); router.refresh()
    }
    catch { snackbar({ message: 'Couldn’t save the signature — please try again' }) }   // the dialog stays with what was drawn or typed
  }
  /* (one-home N-17) How many running projects a member can carry at once — the Workload view measures them against it, and its Set capacity
     writes the same column. Owners and Admins set it (I-Q3); everyone else reads it. */
  const setsCap = setsCapacity(viewer.role)
  const defaultCap = MEMBER_WORDS.usual(data.defaultCapacity)   // (the calm UI build 2026-10-27 — W-389) "4 (studio usual)", was "Studio default · 4"
  const capLabel = (m: MemberRow) => { const n = clampCapacity(m.projectCapacity); return n === null ? defaultCap : CAPACITY_COUNTS[n - CAPACITY_MIN] ?? defaultCap }
  const changeCapacity = async (m: MemberRow, label: string) => {
    const n = label === defaultCap ? null : Number(label.split(' ')[0]) || null
    if ((clampCapacity(m.projectCapacity) ?? null) === n) return
    const prev = rows
    setRows((rs) => rs.map((x) => (x.id === m.id ? { ...x, projectCapacity: n } : x)))
    try {
      const r = await setMemberCapacity(m.id, n)
      if ('error' in r) { setRows(prev); snackbar({ message: couldnt('change the capacity', refusalOf(r.error)) }); return }
      /* (W-350) plain words: "Sarah takes up to 4 projects (the studio usual)" */
      snackbar({ message: n === null ? `${m.name} takes up to ${data.defaultCapacity} ${data.defaultCapacity === 1 ? 'project' : 'projects'} (the studio usual)` : `${m.name} takes up to ${n} ${n === 1 ? 'project' : 'projects'}` })
    } catch { setRows(prev); snackbar({ message: `Couldn’t change how many projects ${m.name} runs — please try again` }) }
  }
  /* (simplify round 2 · F1 §6.9.3) A member's PayNow — what the studio pays their claims and commission to: Finance's pay dialogs show it with
     its copy. Owners and Admins see and set anyone's, a member their own (the server hands no one else's number to the page). Blank takes it
     off; a saved change answers with Undo. */
  const mayPayNow = (m: MemberRow) => canEdit || m.isYou
  /* (pending modules S14) the dialog is the house piece Your profile opens too (components/company/paynow-dialog.tsx) */
  const [payNowFor, setPayNowFor] = useState<MemberRow | null>(null)
  const openPayNow = (m: MemberRow) => setPayNowFor(m)
  /* ── (pending modules S09 — his "build all of them" 2026-10-11; 1.0's Pending Invitations: Resend · Cancel) A member still to come in: their
     row says who invited them, how it went and how long the link stays open; Send again · Copy link · Cancel the invitation (Undo). ── */
  const inviteOf = (m: MemberRow) => data.invites[m.id] ?? null
  const stateOf = (m: MemberRow): InviteState | null => inviteStateOf(inviteOf(m), m, data.now)
  const mayInvite = (m: MemberRow) => canEdit && !(m.role === 'Owner' && viewer.role !== 'Owner')   // an Owner's invitation, only an Owner's to send or cancel
  const [inviteBusy, setInviteBusy] = useState<string | null>(null)
  const sendInvite = async (m: MemberRow) => {
    if (inviteBusy) return
    const again = stateOf(m) === 'pending' || stateOf(m) === 'expired'
    setInviteBusy(m.id)
    try {
      const r = await sendMemberInvitation(m.id)
      if ('error' in r) { snackbar({ message: couldnt('send the invitation', refusalOf(r.error)) }); return }
      snackbar({ message: `Invitation sent ${again ? 'again ' : ''}to ${m.name} — by ${channelWords(r.channels)}` }); router.refresh()
    } catch { snackbar({ message: couldnt('send the invitation') }) } finally { setInviteBusy(null) }
  }
  const copyInvite = (token: string) => {
    void copyText(`${window.location.origin}${joinPath(token)}`).then(() => snackbar({ message: 'Invitation link copied' }), () => snackbar({ message: couldnt('copy the link') }))
  }
  const cancelInvite = async (m: MemberRow) => {
    if (inviteBusy) return
    setInviteBusy(m.id)
    try {
      const r = await cancelMemberInvitation(m.id)
      if ('error' in r) { snackbar({ message: couldnt('cancel the invitation', refusalOf(r.error)) }); return }
      setOpenId((o) => (o === m.id ? null : o))   // (Members calm 2026-11-22)
      router.refresh()
      snackbar({ message: `Invitation to ${m.name} cancelled`, actionLabel: 'Undo', onAction: () => {
        void reactivateMember(m.id, r.released).then((u) => {
          if ('error' in u) snackbar({ message: couldnt('bring the invitation back', refusalOf(u.error)) })
          else { snackbar({ message: `${possessive(m.name)} invitation is back` }); router.refresh() }
        }, () => snackbar({ message: couldnt('bring the invitation back') }))
      } })
    } catch { snackbar({ message: couldnt('cancel the invitation') }) } finally { setInviteBusy(null) }
  }
  const inviteAgain = async (m: MemberRow) => {
    if (inviteBusy) return
    setInviteBusy(m.id)
    try {
      const r = await inviteMemberAgain(m.id)
      if ('error' in r) { snackbar({ message: couldnt('invite them again', refusalOf(r.error)) }); return }
      setFresh(m.id); router.refresh()
      snackbar({ message: r.channels.length ? `${m.name} is invited again — by ${channelWords(r.channels)}` : `${m.name} is back — add a mobile number or an email to send the invitation` })
    } catch { snackbar({ message: couldnt('invite them again') }) } finally { setInviteBusy(null) }
  }
  /* (pending modules S09 · AI credits Q-13, kept as 1.0 has it) Seats are never checked — the plan's seats and the members who use the AI tools
     (Accounting takes none, REG-1669) are said where the team is changed, with the way to Plans; nothing is refused.
     (REG-4875, card p1-a5 — reverses REG-1780) Add member IS refused once every seat is used, as PLG enforces it — the dialog's line becomes the
     reason, Add member rests and says "Add a seat first"; a member who takes no seat (Accounting, Marketing) is never refused for seats. The
     server says the same words (members-actions.ts `addMember`). The page's own line and Change seats stay as they were. */
  /* (REG-4965 · REG-4968) the plan's seats as the viewer reads them — one piece with Hangouts' Invite someone new (seat-note.tsx) */
  const seats = useSeats()
  const seatLimit = seats.limit
  const seatTakers = active.filter((m) => opensWorkspace(m.role)).length
  const seatCount = (n: number) => `${n} ${n === 1 ? 'seat' : 'seats'}`
  const seatWho = seats.who
  /* (pending modules S19 — 1.0's Add-a-seat dialog) the Owner on an active Pro — Studio changes the seats here; any other plan, in Plans */
  const seatsHere = seats.here
  /* (REG-4875) the seat the member being added would take, when none is free — the dialog's line and Add member's rest */
  const seatFull = adding ? seatBlock(seatLimit, seatTakers, opensWorkspace(adding.role), firstNameOf(titleCaseName(adding.name))) : null
  /* (REG-4965, his answer on sx6 — "As recommended") a Deactivated member whose role takes a seat comes back only to a free one, and a member in
     Accounting or Marketing moves into a role that takes one only while one is free — Add member's words. Reactivate / Invite again rest with
     the line on a hover or a tap (Change seats beside them where Add member offers it); a refused role change says it in the snackbar, with
     Change seats as its action there. The server refuses the same way (setMemberRole · reactivateMember · inviteMemberAgain). */
  const backBlock = (m: MemberRow) => seatBlock(seatLimit, seatTakers, opensWorkspace(m.role), firstNameOf(m.name))
  const seatRefused = (m: MemberRow, to: string): boolean => {
    if (!takesNewSeat(opensWorkspace(m.role), opensWorkspace(to))) return false
    const full = seatBlock(seatLimit, seatTakers, true, firstNameOf(m.name))
    if (!full) return false
    snackbar({ message: seatWords(full, seats), ...(seatsHere ? { actionLabel: 'Change seats', onAction: () => openSeats() } : {}) })
    return true
  }
  const changeManager = async (m: MemberRow, name: string) => {
    const mgr = name === NOBODY ? null : managers.find((x) => x.name === name) ?? null
    if ((mgr?.id ?? null) === (m.managerId ?? null)) return
    const prev = rows
    setRows((rs) => rs.map((x) => (x.id === m.id ? { ...x, managerId: mgr?.id ?? null, reportsTo: mgr?.name ?? null } : x)))
    try { await setMemberManager(m.id, mgr?.id ?? null); snackbar({ message: mgr ? `${m.name} now reports to ${mgr.name}` : `${m.name} has no manager now` }); router.refresh() }   // (W-057)
    catch { setRows(prev); snackbar({ message: `Couldn’t change who ${m.name} reports to — please try again` }) }
  }
  /* ── (Members calm 2026-11-22) What each row says and offers — the rules above, read once a member; the table, the phone card and the panel draw
     them. Nothing here is a new rule: each word is what the row said, each press the one the row had, now one press away. ── */
  const teamWords = (m: MemberRow) => MEMBER_WORDS.team(active.filter((x) => x.managerId === m.id).map((x) => x.name))
  const roleLine = (m: MemberRow) => (m.role === 'Accounting' ? 'Keeps the books' : m.role === 'Marketing' ? 'Looks after the leads' : 'Runs the studio')   /* (parity map, FB-114 · S44O — C6) invented copy, the row's own */
  const capOf = (m: MemberRow) => capacityOf(m, data.defaultCapacity)
  const roleWordsOf = (m: MemberRow) => {
    if (!roles) return { words: m.role, tip: null as string | null }
    const f = memberRoleFacts(m, roles)
    return { words: roleBoxWords(f.roleName, f.lines.length), tip: f.lines.length ? f.lines.join(' · ') : null }
  }
  const chipOf = (m: MemberRow): MemberLine['chip'] => {
    const ist = stateOf(m)
    if (ist === 'pending' || ist === 'unsent') return { words: L.invited, tone: 'yellow' }
    if (ist === 'expired') return { words: L.expired, tone: 'default' }
    if (ist === 'none') return { words: L.notInvited, tone: 'default' }
    return null
  }
  const copyEmail = (m: MemberRow) => {
    if (!m.email) return
    void copyText(m.email).then(() => snackbar({ message: L.emailCopied }), () => snackbar({ message: couldnt('copy the email') }))
  }
  const mayProfile = (m: MemberRow) => canEdit || (m.isYou && onLeads(m.role))
  /* an invitation's verb — the row's tools and the panel say it alike */
  const inviteVerb = (m: MemberRow) => (stateOf(m) === 'pending' || stateOf(m) === 'expired' ? L.menu.sendAgain : L.menu.send)
  /* a deactivated member's verb — Reactivate, or Invite again for an invitation cancelled before they came in; refused, it rests with its words */
  const backVerb = (m: MemberRow, where: 'row' | 'panel'): ReactNode => {
    if (!canEdit) return null
    const back = reactivateBlock(viewer, m)
    const cancelled = stateOf(m) === 'cancelled'
    const label = cancelled ? L.menu.inviteAgain : L.menu.reactivate
    const seatHeld = back ? null : backBlock(m)   // (REG-4965) no seat free for them: the verb rests and says why
    if (back) return <Tooltip label={back}><span><Button appearance="text" isDisabled>{label}</Button></span></Tooltip>
    if (seatHeld) return <SeatRestRow label={label} line={seatHeld} seats={seats} testId={cancelled ? 'member-invite-again-seat-rest' : 'member-reactivate-seat-rest'} />
    return where === 'panel'
      ? <Button variant="secondary" appearance="outlined" isDisabled={inviteBusy === m.id} onPress={() => { void (cancelled ? inviteAgain(m) : reactivate(m)) }} data-testid={cancelled ? 'member-invite-again' : 'member-reactivate'}>{label}</Button>
      : <RowVerb label={label} busy={inviteBusy === m.id} onPress={() => { void (cancelled ? inviteAgain(m) : reactivate(m)) }} testId={cancelled ? 'member-invite-again' : 'member-reactivate'} />
  }
  const menuOf = (m: MemberRow): MemberMenuItem[] => {
    const items: MemberMenuItem[] = [{ label: L.menu.open, run: () => setOpenId(m.id), testId: 'member-menu-open' }]
    if (!m.isActive) {
      if (canEdit) {
        const back = reactivateBlock(viewer, m), seatHeld = back ? null : backBlock(m), cancelled = stateOf(m) === 'cancelled'
        const why = back ?? (seatHeld ? seatWords(seatHeld, seats) : null)
        items.push({ label: cancelled ? L.menu.inviteAgain : L.menu.reactivate, run: () => { void (cancelled ? inviteAgain(m) : reactivate(m)) }, disabled: !!why, help: why ?? undefined })
      }
    } else {
      const ist = stateOf(m), inv = inviteOf(m)
      if (waitingOn(ist) && ist && mayInvite(m)) {
        items.push({ label: inviteVerb(m), run: () => { void sendInvite(m) } })
        if (inv?.token && ist !== 'expired') items.push({ label: L.menu.copyLink, run: () => copyInvite(inv.token!) })
      }
      if (mayProfile(m)) items.push({ label: L.menu.publicProfile, run: () => openProfile(m) })
    }
    if (m.email) items.push({ label: L.menu.copyEmail, run: () => copyEmail(m) })
    if (m.isActive && canEdit) {
      const ist = stateOf(m)
      const invited = ist === 'pending' || ist === 'unsent' || ist === 'expired'
      if (invited) { if (mayInvite(m)) items.push({ label: L.menu.cancel, run: () => { void cancelInvite(m) }, tone: 'danger' }) }
      else if (!m.isYou) {
        const leaveBlock = deactivateBlock(viewer, m, activeOwners)
        items.push({ label: L.menu.deactivate, run: () => setLeaving(m), tone: leaveBlock ? undefined : 'danger', disabled: !!leaveBlock, help: leaveBlock ?? undefined })
      }
    }
    return items
  }
  const lineOf = (m: MemberRow): MemberLine => {
    const rw = roleWordsOf(m)
    const leads = onLeads(m.role)
    const ist = stateOf(m), invited = waitingOn(ist) && !!ist
    return {
      m, role: rw.words, roleTip: rw.tip,
      reportsTo: m.role === 'Designer' ? m.reportsTo ?? NOBODY : m.role === 'Manager' ? teamWords(m) : null,
      projects: m.projectCount !== null && leads ? L.projects(m.projectCount, capOf(m)) : null,
      projectsLong: m.projectCount !== null && leads ? MEMBER_PANEL.projects(m.projectCount, capOf(m)) : null,
      newLeads: leads ? (m.acceptingLeads ? L.open : L.notTaking) : null,
      signature: leads ? (m.signatureKind ? L.set : L.notSet) : null,
      portal: m.portalShown ? L.shown : null,
      chip: chipOf(m),
      verb: invited && mayInvite(m) ? <RowVerb label={inviteVerb(m)} busy={inviteBusy === m.id} onPress={() => { void sendInvite(m) }} testId="member-invite-send" /> : undefined,
      menu: menuOf(m),
    }
  }
  /* a deactivated member's line under their name — since when (the Role column says the role); a phone's card says both, the old row's words */
  const sinceOf = (m: MemberRow): string | null => {
    const inv = inviteOf(m), cancelled = stateOf(m) === 'cancelled'
    return cancelled && inv?.cancelledAt ? MEMBER_PANEL.cancelledOn(displayDate(new Date(inv.cancelledAt))) : m.deactivatedAt ? MEMBER_PANEL.deactivatedOn(displayDate(new Date(m.deactivatedAt))) : null
  }
  const inactiveLineOf = (m: MemberRow): MemberLine => {
    const since = sinceOf(m)
    return {
      ...lineOf(m), chip: null,
      line: since ?? m.role,
      cardLine: `${m.role}${since ? ` · ${since.charAt(0).toLowerCase()}${since.slice(1)}` : ''}`,
      verb: backVerb(m, 'row') ?? undefined,
    }
  }
  const invitedRows = active.filter((m) => waitingOn(stateOf(m)))
  const shownRows = scope === 'deactivated' ? inactive : scope === 'invited' ? invitedRows : active
  const lines = shownRows.map((m) => (scope === 'deactivated' ? inactiveLineOf(m) : lineOf(m)))
  /* (One Settings follow-up 2026-11-28, REG-7186) a shown row with a verb (Send again, Reactivate) widens the trail to the pair's: Projects rests
     where the six and the pair wouldn't fit (memberColumnDefs `verbs`) */
  const columnPrefs = useTableColumns('members', lines.some((l) => l.verb) ? verbDefs : quietDefs, phone, touchTablet)
  const counts = { active: active.length, invited: invitedRows.length, deactivated: inactive.length }
  const scopeLabel = `${L.scopes[scope]} · ${counts[scope]}`
  const scopeAnchor = useRef<HTMLSpanElement>(null)
  const listLabel = scope === 'deactivated' ? 'Deactivated members' : L.title

  /* ── The panel: the open member, every control the row carried at rest ── */
  const pm = openId ? rows.find((x) => x.id === openId) ?? null : null
  const panel = pm ? panelParts(pm) : null
  function panelParts(m: MemberRow): { identity: ReactNode; notice: ReactNode; sections: PanelSection[]; foot: ReactNode } {
    const leads = onLeads(m.role)
    const facts = [
      ...(m.isActive ? [] : [m.role]),
      MEMBER_PANEL.leads(m.leadCount),
      ...(m.isActive && m.projectCount !== null && leads ? [MEMBER_PANEL.projects(m.projectCount, capOf(m))] : []),
    ].join(' · ')
    const phoneShown = (canEdit || m.isYou) && m.phone ? phoneTyped(m.phone) : null   // a colleague's number only to whoever may change it, as PayNow
    const identity = (
      <div className={styles.pIdentity}>
        <Avatar name={m.name} color={m.color} size={40} tooltip={false} />
        <span className={styles.pWho}>
          {m.email ? <span className={styles.pEmail}>{m.email}</span> : null}
          {phoneShown ? <span className={styles.pLine}>{phoneShown}</span> : null}
          <span className={styles.pLine}>{facts}</span>
        </span>
      </div>
    )
    if (!m.isActive) {
      const day = sinceOf(m) ?? L.scopes.deactivated
      const notice = (
        <p className={styles.pNotice} data-testid="member-deactivated">
          <Icon name="history" size={18} weight={300} className={styles.inviteIcon} />
          <span className={styles.inviteText}>{`${day} — out of every picker and every team. Their leads, quotes, notes and ${T.many} still carry their name.`}</span>
        </p>
      )
      return { identity, notice, sections: [], foot: backVerb(m, 'panel') }
    }
    const ist = stateOf(m), inv = inviteOf(m)
    const invited = ist === 'pending' || ist === 'unsent' || ist === 'expired'   // an invitation waits: Cancel the invitation is their remove
    const notice = waitingOn(ist) && ist ? (
      <div className={styles.pNotice} data-testid="member-invite" data-state={ist}>
        <Icon name={ist === 'expired' ? 'schedule' : 'mail'} size={18} weight={300} className={styles.inviteIcon} />
        <span className={styles.inviteText}>{inviteLine(inv, ist, data.now)}</span>
        {mayInvite(m) ? (
          <span className={styles.pNoticeActions}>
            <Button appearance="text" isDisabled={inviteBusy === m.id} onPress={() => { void sendInvite(m) }} data-testid="member-invite-send">{inviteVerb(m)}</Button>
            {inv?.token && ist !== 'expired' ? <Button appearance="text" onPress={() => copyInvite(inv.token!)} data-testid="member-invite-copy">Copy link</Button> : null}
            {invited ? <Button appearance="text" isDisabled={inviteBusy === m.id} onPress={() => { void cancelInvite(m) }} data-testid="member-invite-cancel">Cancel invitation</Button> : null}
          </span>
        ) : null}
      </div>
    ) : null
    const block = roleBlock(m)
    const sections: PanelSection[] = []
    /* Role & team — Role (its menu's last row: Exceptions…), Reports to for a Designer, a Manager's team, the other roles' line */
    sections.push({ key: 'role', title: MEMBER_PANEL.sections.role, testId: 'member-panel-role', body: (
      <div className={styles.pFields}>
        <span className={styles.pField} data-testid="member-role">
          <MemberRoleField member={m} block={block} options={block ? [...ROLES] : roleOptions} roles={roles} onBuiltin={(v) => { void changeRole(m, v) }} refuse={(base) => seatRefused(m, base)} />
        </span>
        {m.role === 'Designer' ? (
          <span className={styles.pField} data-reports-to={m.id}>
            <TextField label="Reports to" mode="select" size="s" options={[NOBODY, ...managers.map((x) => x.name)]} value={m.reportsTo ?? NOBODY} disabled={!canEdit} onChange={(v) => { void changeManager(m, v) }} />
          </span>
        ) : m.role === 'Manager' ? <p className={styles.pNote} data-testid="member-team">{teamWords(m)}</p>
        : <p className={styles.pNote}>{roleLine(m)}</p>}
      </div>
    ) })
    /* New leads — (REG-612) open to new leads, (one-home N-17) Max projects, the preferences and their editor. (parity map, FB-114) Accounting is on no
       lead and no project: no new leads to take, no projects to carry, no preferences, no quote to sign */
    if (leads) sections.push({ key: 'leads', title: MEMBER_PANEL.sections.leads, testId: 'member-panel-leads', body: (
      <div className={styles.pFields}>
        <span className={styles.pSwitchRow}>
          <label className={styles.switchLabel}>
            <Switch size="sm" isSelected={m.acceptingLeads} isDisabled={!mayPrefs(m)} aria-label={`${m.name} open to new leads`} onChange={(on: boolean) => { void toggleAccepting(m, on) }} />
            <span>Open to new leads</span>
          </label>
          {/* (the calm UI build 2026-10-27 — W-142) "Not taking new leads", in quiet words where the chip was */}
          {!m.acceptingLeads ? <span className={styles.metaText} data-testid="member-closed">{MEMBER_WORDS.closed}</span> : null}
        </span>
        <span className={styles.pField} data-testid="member-capacity">
          <TextField label={MEMBER_WORDS.capacity} mode="select" size="s" options={[defaultCap, ...CAPACITY_COUNTS]} value={capLabel(m)} disabled={!setsCap} onChange={(v) => { void changeCapacity(m, v) }} />
        </span>
        <div className={styles.pBlock} data-testid="member-prefs">
          <span className={styles.pBlockHead}>
            <span className={styles.pKey}>{MEMBER_PANEL.preferences}</span>
            {mayPrefs(m) ? <Button appearance="text" onPress={() => setPrefsFor(m)}>Preferences</Button> : null}
          </span>
          <span className={styles.pValue}>{[m.specialty, summarisePreferences(parsePreferences(m.leadPreferences))].filter(Boolean).join(' · ') || 'No preferences set'}</span>
        </div>
      </div>
    ) })
    /* Payments — (simplify round 2 · F1 §6.9.3) their PayNow, for whoever may set it; (UX audit S11, REG-421) the signature's state — your own opens
       Signature Settings here, anyone else's names where they add it */
    const sig = m.signatureKind || !leads ? null : m.isYou ? (
      <span className={styles.pRow} data-testid="member-signature"><span className={styles.pKey}>Signature</span><Button appearance="text" onPress={() => setSigning({ kind: 'type', name: m.name, data: '' })}>{MEMBER_WORDS.addSignature}</Button></span>
    ) : (
      <Tooltip label={`${m.name} adds it from Signature on any quote they prepare`}><span className={styles.pRow} tabIndex={0} data-testid="member-signature"><span className={styles.pValue}>Signature: not set</span></span></Tooltip>
    )
    if (mayPayNow(m) || sig) sections.push({ key: 'pay', title: MEMBER_PANEL.sections.pay, testId: 'member-panel-pay', body: (
      <div className={styles.pFields}>
        {mayPayNow(m) ? (
          <span className={styles.pRow} data-testid="member-paynow">
            <span className={styles.pKey}>{MEMBER_PANEL.payNow}</span>
            <span className={styles.pValue}>{m.paynow ? payNowShown(m.paynow) : MEMBER_PANEL.noPayNow}</span>
            <Button appearance="text" onPress={() => openPayNow(m)} data-testid="member-paynow-edit">{m.paynow ? 'Change' : 'Add PayNow'}</Button>
          </span>
        ) : null}
        {sig}
      </div>
    ) })
    /* Client portal — (gaps build H, H-Q22) on the About page; (pending modules S27) their Public profile, Owners and Admins anyone's, a member their own */
    sections.push({ key: 'portal', title: MEMBER_PANEL.sections.portal, testId: 'member-panel-portal', body: (
      <span className={styles.pRow}>
        {m.portalShown ? <MetaChip>On the About page</MetaChip> : <span className={styles.pValue}>{MEMBER_PANEL.notShown}</span>}
        {mayProfile(m) ? <Button appearance="text" onPress={() => openProfile(m)} data-testid="member-about">Public profile</Button> : null}
      </span>
    ) })
    const leaveBlock = deactivateBlock(viewer, m, activeOwners)
    const foot = canEdit && !m.isYou && !invited ? (
      <FootStart>{leaveBlock ? <Tooltip label={leaveBlock}><span><Button variant="secondary" appearance="outlined" isDisabled>Deactivate</Button></span></Tooltip>
        : <Button variant="secondary" appearance="outlined" onPress={() => setLeaving(m)} data-testid="member-deactivate">Deactivate</Button>}</FootStart>
    ) : null
    return { identity, notice, sections, foot }
  }

  const tune = phone ? null : <Tooltip label="Column settings"><IconButton icon="tune" label="Column settings" onClick={() => setColumnsOpen(true)} data-testid="members-columns" /></Tooltip>
  return (
    <CompanyShell title="Members" from={from} skeleton={<MembersGhost />}
                  /* (Members calm 2026-11-22) the roles paragraph, word for word, as the ⓘ beside the title — its link's sentence is the list's foot */
                  after={<InfoTip label={L.rulesLabel} text={linkedText(MEMBERS_HELP)} testId="members-rules" />}
                  actions={canEdit ? <Button iconStart={<Icon name="person_add" size={20} />} onPress={() => setAdding({ name: '', phone: '', email: '', role: 'Designer', managerId: null, tried: false })}>Add member</Button> : null}>
      <div className={styles.layout} data-testid="members">
        {canEdit ? null : <ReadOnlyNote text={MEMBERS_READ_ONLY} />}   {/* (sweep S4 #16) · (pending modules S01) details */}
        {/* (the restore 2026-10-31, R-254) the list's title, "People and roles" — now the house list toolbar's (a lead's tabs, Tools: the title at the
            start, the list's tools at the end): which members it shows — every list with its count — and Column settings */}
        <section className={styles.list} aria-labelledby="members-title">
        {/* (the consistency round 2026-11-25 — A4-11, REG-6349) which members the list shows is the scope pill on the LEFT, as every list's (Leads,
            Projects, To-dos, Issues): the list's title, then the pill beside it; the tools (Column settings) keep the right end */}
        <div className={styles.bar}>
          <span className={styles.barStart}>
            <h2 id="members-title" className={styles.barTitle}>{L.title}</h2>
            <span className={styles.scopeAnchor} ref={scopeAnchor} data-testid="members-scope">
              <ScopePill label={scopeLabel} open={scopeOpen} scoped={scope !== 'active'} onClick={() => setScopeOpen((o) => !o)} />
            </span>
            <PortalMenu open={scopeOpen} anchor={scopeAnchor} onClose={() => setScopeOpen(false)} align="left" width={MENU_WIDTH.standard} role="menu" sheetTitle={L.scopeTitle}>
              {(['active', 'invited', 'deactivated'] as const).map((k) => (
                <DropdownItem key={k} role="menuitemradio" checked={scope === k} meta={String(counts[k])} testId={`members-scope-${k}`} onSelect={() => { setScopeOpen(false); setScope(k) }}>{L.scopes[k]}</DropdownItem>
              ))}
            </PortalMenu>
          </span>
          <span className={styles.barEnd}>
            {/* (the phone pass 2026-11-29 — REG-7404, parity) a phone's header draws no ⓘ beside the title, so How roles work stands at the list
                bar's end, where Column settings stands at a desk */}
            {phone ? <InfoTip label={L.rulesLabel} text={linkedText(MEMBERS_HELP)} testId="members-rules-phone" /> : tune}
          </span>
        </div>
        {/* (pending modules S09) more members use the AI tools than the plan has seats: said, with the way to Plans — never a refusal */}
        {canEdit && seatLimit != null && seatTakers > seatLimit ? (
          <p className={styles.seats} data-testid="members-seats">
            <Icon name="info" size={18} weight={300} className={styles.seatsIcon} />
            <span>{`${seatTakers} members use the AI tools and your plan has ${seatCount(seatLimit)}.`}{seatWho ? ` ${seatWho} changes the plan’s seats.` : ''}</span>
            {seatWho ? null : seatsHere ? <Button appearance="text" onPress={() => openSeats()} data-testid="members-seats-change">Change seats</Button> : <Button appearance="text" onPress={() => openPlans()} data-testid="members-seats-plans">See plans</Button>}
          </p>
        ) : null}
        {/* (REG-646) Deactivated members: kept with their records, out of every picker; Reactivate brings them back with their role */}
        {scope === 'deactivated' ? <p className={styles.scopeHelp}>Out of every picker and every team. Their leads, quotes, notes and {T.many} still carry their name.</p> : null}
        {lines.length === 0 ? <p className={styles.empty} data-testid="members-empty">{scope === 'deactivated' ? L.emptyDeactivated : L.emptyInvited}</p>
          : phone ? <MemberCards lines={lines} onOpen={(m) => setOpenId(m.id)} freshId={fresh} inactive={scope === 'deactivated'} label={listLabel} />
          : <MembersTable lines={lines} columns={columnPrefs.columns} onReorder={columnPrefs.reorder} onOpen={(m) => setOpenId(m.id)} openId={openId} freshId={fresh} inactive={scope === 'deactivated'} tablet={touchTablet} label={listLabel} />}
        {/* the two doors to Settings › Roles & access: who sees which leads (the paragraph's last sentence, its link) and what each role can do */}
        <p className={styles.listFoot}>
          <span>{MEMBERS_VISIBILITY.lead}<HelpLink href={VISIBILITY_HREF} testId="members-visibility-link">{MEMBERS_VISIBILITY.link}</HelpLink>{MEMBERS_VISIBILITY.end}</span>
          <span aria-hidden>·</span>
          <HelpLink href={MEMBERS_LINKS.rolesHref} testId="members-roles-link" standalone>{MEMBERS_LINKS.roles}</HelpLink>
        </p>
        </section>
      </div>
      <ColumnSettingsDrawer open={columnsOpen} onClose={() => setColumnsOpen(false)} pinning={{ max: 3 }} columns={columnPrefs.all} onSave={columnPrefs.save} onReset={columnPrefs.reset} />
      <MemberPanel open={!!pm} title={pm ? `${pm.name}${pm.isYou ? ' (you)' : ''}` : ''} label={pm ? MEMBER_PANEL.label(pm.name) : ''} memberId={pm?.id ?? null} onClose={() => setOpenId(null)}
                   actions={pm && pm.isActive ? editPress(pm) : undefined} identity={panel?.identity ?? null} notice={panel?.notice ?? null} sections={panel?.sections ?? []} foot={panel?.foot ?? null} />
      <PreferencesDialog open={!!prefsFor} member={prefsFor} onClose={() => setPrefsFor(null)} onSave={savePrefs} />
      <SignatureSettings open={!!signing} value={signing} onChange={setSigning} onClose={() => setSigning(null)} onSave={() => { void saveSignature() }} />
      <PayNowDialog owner={payNowFor ? { id: payNowFor.id, name: payNowFor.name, isYou: payNowFor.isYou, paynow: payNowFor.paynow ?? null } : null} onClose={() => setPayNowFor(null)} />
      <ConfirmDialog open={!!leaving} title={leaving ? `Deactivate ${leaving.name}?` : ''} message={leaving ? leaveMessage(leaving) : ''} confirmLabel="Deactivate" tone="danger"
                     onConfirm={() => { void deactivate() }} onCancel={() => setLeaving(null)} />
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing ? `Edit ${possessive(editing.m.name)} details` : 'Edit details'} size="modal" width={600}
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setEditing(null)} isDisabled={editBusy}>Cancel</Button><Button onPress={() => { void saveDetails() }} isDisabled={editBusy} data-testid="member-edit-save">{editBusy ? 'Saving…' : 'Save'}</Button></>}>
        {editing ? (
          <div className={styles.editForm} data-testid="member-edit-dialog">
            <MemberDetailsFields member={editing.m} draft={editing.draft} onChange={(draft) => setEditing({ ...editing, draft })} tried={editing.tried} own={false} onLeads={onLeads(editing.m.role)} marketing={editing.m.role === 'Marketing'} layout="dialog" />
          </div>
        ) : null}
      </Dialog>
      <Dialog open={!!adding} onClose={() => setAdding(null)} title="Add member" size="modal" width={600}
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setAdding(null)}>Cancel</Button>
                {/* (REG-4875) no seat free: Add member rests and says why on a hover or a tap — the line above says what to do */}
                {seatFull ? <SeatRest label="Add member" testId="add-member-seat-rest" />
                  : <Button onPress={() => { void submitAdd() }} isDisabled={busy}>{busy ? 'Adding…' : 'Add member'}</Button>}</>}>
        {adding ? (
          <div className={styles.addForm} data-testid="add-member">
            <TextField label="Name" required value={adding.name} maxLength={60} autoFocus onChange={(v) => setAdding({ ...adding, name: v })} error={adding.tried ? addErrors.name : undefined} />
            <TextField label="Role" mode="select" options={roleOptions} value={adding.role} onChange={(v) => { if (isRole(v) && !addBlock(viewer, v)) setAdding({ ...adding, role: v }) }} />
            {/* (Dane UAT 2.07) No "Optional" — the required field wears its star, as on the lead form (REG-451) */}
            <TextField label="Phone" value={phoneTyped(adding.phone)} numeric="digits" maxLength={9} inputMode="tel" onChange={(v) => setAdding({ ...adding, phone: phoneDigits(v) })} error={adding.tried ? addErrors.phone : undefined} helper="A mobile signs them in and gets the invitation" />
            <TextField label="Email" value={adding.email} maxLength={120} inputMode="email" onChange={(v) => setAdding({ ...adding, email: v })} error={adding.tried ? addErrors.email : undefined} helper="Printed as their email on the quotes they prepare" />
            {/* (UX audit S6) A Designer's manager, picked as they are added — who they report to decides who assigns their leads */}
            {adding.role === 'Designer' && managers.length ? (
              <TextField label="Reports to" mode="select" options={[NOBODY, ...managers.map((x) => x.name)]} value={managers.find((x) => x.id === adding.managerId)?.name ?? NOBODY}
                         onChange={(v) => setAdding({ ...adding, managerId: managers.find((x) => x.name === v)?.id ?? null })} helper="Their Manager assigns them leads and sees their team’s" />
            ) : null}
            {/* (pending modules S09) what Add member sends, read live from what is typed — and, when it applies, the plan's seats */}
            {(() => {
              const first = titleCaseName(adding.name.trim()) || 'them'   // (the sales demo 2026-11-30, F15) the full name — a Singapore name's first word is the surname
              const reach = channelsFor({ phone: phoneDigits(adding.phone), email: EMAIL_RE.test(adding.email.trim()) ? adding.email : '' })
              return (
                <div className={styles.addNotes}>
                  <p className={styles.addNote} data-testid="add-member-invite"><Icon name="mail" size={18} weight={300} className={styles.inviteIcon} /><span>{reach.length ? `We’ll send ${first} an invitation by ${channelWords(reach)} — a link to join, open for ${INVITE_DAYS} days.` : `Add a mobile number or an email to send ${first} an invitation — or add them now and send it later.`}</span></p>
                  {otherStudios.length ? <p className={styles.addNote} data-testid="add-member-elsewhere"><Icon name="storefront" size={18} weight={300} className={styles.inviteIcon} /><span>{`${adding.name.trim() ? `${titleCaseName(adding.name).split(/\s+/)[0]} already uses` : 'This person already uses'} OpenMaison with ${otherStudios.join(' and ')} — they’ll pick your studio when they sign in.`}</span></p> : null}   {/* (row 648) *(invented copy)* */}
                  {/* (REG-4875) the line is the reason now: every seat used — add one first (the Owner here, on Pro — Studio; else who changes them) */}
                  {seatFull ? <SeatFullNote line={seatFull} seats={seats} testId="add-member-seats" change={{ testId: 'add-member-seats-change' }} /> : null}   {/* (REG-4968) the shared piece, unchanged */}
                </div>
              )
            })()}
          </div>
        ) : null}
      </Dialog>
    </CompanyShell>
  )
}
