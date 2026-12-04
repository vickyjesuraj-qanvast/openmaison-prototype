'use client'

import { usePlanLock } from '@/components/credits/credits-client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { backLabel, withFrom } from '@/lib/nav'
import { copyText } from '@/lib/clipboard'
import { Reorder, useDragControls } from 'motion/react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { carrySnackbar, useComingSoon, useSnackbar } from '@/components/om/snackbar'   // (Yash's designs 2026-11-05, B2) carrySnackbar: Archive's words reach the page the editor closes to
import { Dropdown, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { MaisonAiSheet } from '@/components/shell/maison-ai'
import { GHOST_MIN_MS, PageReveal } from '@/components/shell/page-reveal'
import { MaisonFab } from '@/components/shell/maison-fab'
import { couldnt, refusalOf, useRun } from '@/components/leads/tasks/use-run'
import { applyTemplateDefaults, archiveQuote, createVariationFromQuote, deleteQuotes, duplicateQuote } from '@/app/leads/quotes-actions'
import { RETRY_MS, WriteTrackContext, type WriteTracker } from '@/components/om/write-track'   // (B1) "Saving…" · "Not saved — retrying"
import { notSavedWords } from '@/lib/quotes/edit-words'   // (Cut 8 2026-11-05 — Yash's condition on rbh2) "Not saved — <the rule>"
import { DeleteQuotesDialog } from '@/components/leads/quotes/delete-dialog'
import { RenameQuoteDialog } from './rename-dialog'
import { clientViewFromDesign, clientViewWords, parseClientView } from '@/lib/templates/client-view'
import { tradeNotesPlain } from '@/lib/settings/trade-notes'
import { KitColorDoorContext } from '@/components/templates/kit-color-door'   // (pending calls 2026-11-03, v1-hex)
import { kitColorDoorFor } from '@/lib/templates/brand'
import { saveQuoteAsTemplate, setQuoteTemplate, updateQuoteTemplateVersion } from '@/app/company/templates-actions'
import { SaveAsTemplateDialog, TemplateCard, TemplateUpdateBanner } from './template-bar'
import { ClientViewPane } from './client-view-pane'
import { TemplatePicker, defaultPick } from '@/components/templates/template-picker'
import { fallbackDesignClient } from '@/lib/templates/presets'

/** The built-in client design a quote with no template prints through — one instance, so the pane's memo holds. */
const FALLBACK_CLIENT_DESIGN = fallbackDesignClient()
import { Dialog } from '@/components/om/dialog'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { useScrollLock } from '@/components/om/use-scroll-lock'
import { SendContractDialog } from '@/components/contracts/editor/dialogs'
import { readingSections } from '@/components/templates/render/slices'
import { QuoteScreen, type ScreenFolds, type ScreenMenuAction } from '@/components/quotes/screen/quote-screen'
import { SectionList, type SectionRow } from '@/components/quotes/screen/section-list'
import { SectionScreenContext, type SectionScreen } from '@/components/quotes/screen/screen-context'
import { nextStep, reminderMessage, type NextPrimary } from '@/lib/quotes/next-step'
import { htmlToPlain } from '@/lib/quotes/items-model'
import { firstName } from '@/lib/contracts/model'
import { docDataFromRecords, quoteGstRate, type DocData } from '@/lib/templates/data'
import { clientColumnsOf, viewForTemplate } from '@/lib/templates/picker'
import { sectionNotePlaces, sectionPicturePlaces } from '@/lib/templates/item-sections'   // (SN — Yash's INV-115) · (Urban Home's sheet 2026-11-21 — UHD-154)
import { updateItemsPrefs } from '@/app/quotes/items-actions'
import { MOBILE, TABLET_DOWN, useMediaQuery } from '@/lib/breakpoint'
import type { ItemsView } from '@/lib/quotes/items-model'
import { approveQuote, requestQuoteChanges, restoreQuoteVersion, reviseQuote, saveQuoteGeneral, saveQuoteSections, undoApproveQuote, undoReviseQuote, type ApproveUndo, type GeneralPatch } from '@/app/quotes/actions'
import { ApprovalBar, DeclinedBanner, SentBanner } from './quote-bars'
import { ApprovalMark, approvalTone, approvalWords, type ApprovalWho } from '@/components/om/approval-mark'   // (Round 19, ASK-C — REG-8000)
import { CountersignBar, ToCountersignChip } from '@/components/contracts/countersign/countersign-bar'   // (UAT round 2026-11-01, rows 621 · 623)
import { CountersignDialog } from '@/components/contracts/countersign/countersign-dialog'
import { LineCommentsDrawer } from './line-comments'
import { addLineComment, deleteLineComment, editLineComment } from '@/app/quotes/comment-actions'
import { isRefusal, orThrow } from '@/lib/company/template-rules'   // (S44Z) an action's refusal into the caller's own failure line
import type { QuoteItemComment } from '@/lib/db/schema'
import { NoteDialog } from '@/components/templates/editor/review-bar'
import { readiness } from '@/lib/templates/readiness'
import { agreedDeleteRule, archivesInstead, canDeleteQuote, DELETE_RULE, keepsItsClientView, keepsItsLines, keepsItsTemplate, linesLockRule, offersQuoteSent, REVIEW_RULE, SIGNED_TEMPLATE_RULE, revertBlock, STATUS_BLOCK_META, statusBlock, validityPassed } from '@/lib/quotes/policy'
import { MetaChip } from '@/components/om/meta-chip'   // (Cut 9 2026-11-07 — G1) the state, read — the Quote screen's slot for a member who may not change it
import { QuoteLockContext, lockAsk, type QuoteLock } from './items/lock-context'   // (the pending calls build 2026-11-03 — card c06)
import { parseTradeVendors } from '@/lib/quotes/trade-vendors'   // (card v1-contractor-per-category)
import { confirmKeyOf, confirmLink } from '@/lib/quotes/confirm'
import { useQuoteSend } from '@/components/quotes/send/use-quote-send'
import { ChecksSheet } from '@/components/quotes/send/approval-checks'   // (UAT round 2026-11-01, item 7)
import { approvalRoute, firstOf, heldFromDownloads, holdWho, holdWords, mayApprove, memberOnWords, studioApproverNames } from '@/lib/quotes/approval-route'
import { linesOnTypical, sendChecks, type SendCheck } from '@/lib/quotes/send-checks'
import { SendButton } from '@/components/quotes/send/send-button'
import { useViewLink } from '@/components/quotes/send/view-link'
import { useQuoteStatus } from '@/components/leads/quotes/use-quote-status'
import { moveStageHref } from '@/lib/leads/move-link'
import { keptSteps, lineChanges } from './items/line-change'
import { changeMarkOf, kitColorMap, type ItemsBlock } from '@/lib/templates/model'   // (UAT round 2026-11-01, wave A — item 5) · (pending calls 2026-11-03, v1-hex) kitColorMap
import { ReviseDialog } from './revise-dialog'
import { VersionHistoryDrawer } from './version-history'
import { gradeName, gradesJson as gradesJsonOf, gradesOf, inGrade, pickOf, type QuoteGrades } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1)
import { displayDate, displayDateLong, displayDateNear, fieldDateWords, inputDate, money, parseInputDate, savedLabel, possessive } from '@/lib/format'
import { duration, scrollBehavior } from '@/lib/motion'
import { quoteStatuses, viewedSince, type QuoteStatus } from '@/lib/leads/quote-filters'
import { quoteStatusLabel } from '@/lib/quotes/status-words'   // (the calm UI build 2026-10-27, T-01 · 4-04) the status set on screen
import type { QuoteEditorData } from '@/lib/quotes/editor'
import type { QuoteItem, QuotePayment } from '@/lib/db/schema'
import { SECTION_KEYS, SECTION_LABELS, arrivalSections, arrivalTab, generalLine, isFixedSection, pinFixed, type QuoteSectionState, type SectionKey } from '@/lib/quotes/sections'
import { EditorHeader, type HeaderMenuAction } from './editor-header'
import { EditorTabs } from './editor-tabs'
import { CreateStrip, useStripExpanded } from './create-strip'
import { useQuoteMaison } from './use-quote-maison'
import { useTextMaison } from './use-text-maison'
import type { WritingCommand } from '@/components/writing/writing-help'
import type { WritingAction } from '@/lib/writing/propose'
import { SectionCard } from './section-card'
import { GeneralInfo, type GeneralState } from './general-info'
import { ItemsCard, type ItemsSeed } from './items/items-section'
import { AreasCard } from './areas/areas-section'   // (UAT round 2026-11-01, wave B — item 2) Home & areas
import { AreasRead } from './areas/areas-read'   // (Cut 9 2026-11-07 — G1)
import { HomeAreasContext } from './areas/areas-context'
import { homeLine } from '@/lib/areas/model'
import { PaymentsCard, type PaymentsSeed } from './payments/payments-section'
import { PaymentAskBar } from './payments/payment-ask'   // (UAT round 2026-11-01, rows 554 · 642)
import { usePaymentAsk } from './payments/payment-ask-store'
import { BlankQtyContext } from './items/blank-qty-context'
import { FilesCard, type FilesSeed } from './files/files-section'
import { TextCard, type TextSeed } from './text/text-section'
import { SignatureCard, type SignatureSeed } from './signature/signature-section'
import { ActivityBody } from './activity/activity-section'
import { countedLines, flattenItems, money2, parseDiscounts, pct, quoteTotals, type NamedDiscount } from '@/lib/quotes/math'
import { changeSummary, snapshotState, summaryText, usesRNames, versionPhrase, versionState, versionTitle } from '@/lib/quotes/diff'   // (S44F — NB-02 (b)) · (UAT round 2026-11-01, wave A — item 5) a version's name
import { LIVE_STUDIO_TOKENS, quoteTokenValues, type TextContext, type TextKind, type TokenValues } from '@/lib/quotes/text'
import { isFixedRow, paymentAmounts, splitWord, toRows } from '@/lib/quotes/payments'
import { scheduleAnchors } from '@/lib/quotes/payments'
import { EditorSkeleton } from './editor-skeleton'
import { VariationContext } from './items/variation-context'
import { VariationBar, VariationReasonField } from './variation-bar'
import { isApprovedVariation, signedMoney, variationDeleteBlock, variationLabel } from '@/lib/projects/money'
import { MARK_RULE, REVISE_VO_RULE } from '@/lib/projects/invoices-model'
import { markVariationApproved, undoVariationApproval } from '@/app/projects/money-actions'
import { MarkApprovedDialog } from '@/components/projects/money/money-dialogs'
import { memberSignatureOf } from '@/lib/quotes/signature'
import { movedSinceSigning } from '@/lib/quotes/contract-value'
import { changesPayments } from '@/lib/settings/types'   // (the pending calls build 2026-11-03, card p1-b1) the payment schedule's tick, through the resolver
import styles from './quote-editor.module.css'

/** Header 76 + tab strip 48: what a section scrolls under when a tab selects it. */
const STICKY = 76 + 48
const AUTOSAVE_MS = 600
/** (Quotes on the move, P-02) A touch tablet held sideways: the section list is the left pane, the open section the right. */
const SPLIT = '(min-width: 768px) and (max-width: 1024px) and (orientation: landscape)'
/** (P-02) The section list's words and the section screens' bars — the plain words the drawn screen 3 uses. */
const SCREEN_LABELS: Record<SectionKey, string> = { general: 'General info', areas: 'Measurements', items: 'Items', payment: 'Payment schedule', files: 'Files', terms: 'Terms and conditions', notes: 'Additional notes', signature: 'Signature', activity: 'Activity' }
/** The first line of a text, for a row's summary. */
const firstLine = (plain: string, max = 56): string => { const l = plain.split('\n').map((x) => x.trim()).find(Boolean) ?? ''; return l.length > max ? `${l.slice(0, max - 1).trimEnd()}…` : l }

/* "Saved 2 mins ago" (1201:33811) — the header's own wording, from the last write's stamp: (the calm UI build 2026-10-27, 4-43) the house
   `savedLabel` (lib/format.ts), one "Saved …" for every editor */

/**
 * Quote editor (Figma 1271:40301, page 1260:31139) — phase 1: the page shell, General Info and the section frame.
 * Specs: design-source/context/quote-editor/. The editor owns its state: every General Info change lands in the local
 * copy at once and is written 600 ms after the last keystroke (autosave — the header's "Saved n mins ago" is the
 * last write's stamp); the server never re-renders under a half-typed field. Sections collapse and — the five movable
 * ones — reorder, remembered per quote (owner 2026-09-11); General Info and Items open by default, the rest collapsed. The
 * status pill sits in the header (REG-404, the page's own frame 1260:31139 draws it there and General Info's slot empty).
 * Every section is live: Items (REG-415), the Payment Schedule (REG-418), Files (REG-419), Terms and Conditions / Additional
 * Notes (REG-420), Signature and Activity (REG-421).
 */
export function QuoteEditor({ data, from, section, apply, restored, drafted = false, send: sendOnArrival, unarchive = false }: { data: QuoteEditorData; /** (Yash's designs 2026-11-05, B2) `?unarchive=1` — Archive's Undo, carried to the page the editor closed to: the quote comes back, and so does the person */ unarchive?: boolean; /** (simplify round 2, R2-A) `?send=confirm` — Money's *Send VO-n*: Send ▾ › Send for confirmation opens on arrival */ send?: string; /** (REG-625) back from Bring back: the version that returned, said once */ restored?: number; /** (fix-C, C-13) a variation order drafted from a pick on Choices — its confirmation said here, once */ drafted?: boolean; from?: string; /** (REG-490) the preview's Open links land on a section */ section?: string; /** (REG-579) the template whose new version this quote just moved to — the "Apply defaults · Keep mine" question opens on arrival */ apply?: string }) {
  const { contract, quote, lead, siblings, members, quoteApproval, items, priceBook, priceBookSections, trades, teamIds, versions, studio, files, me, payments, quoteFiles, textTemplates, paymentSplits, activity, now, brand, studioDetails, rules, canApprove, changes } = data
  const paymentsLocked = !changesPayments(me, rules.paymentLock)   /* (REG-589) · (the pending calls build 2026-11-03, p1-b1) the studio's tick for the role, or the member's exception */
  /* (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`: "a manager can open a lead they hold a pending approval on … read-only") The viewer reads this quote only
     because it waits on their answer (lib/quotes/review-reach.ts): every section reads through the one lock, nothing is written but Approve · Request
     changes, and no door opens its lead. The server refuses the rest. Everyone else's page is byte-identical. */
  const reviewOnly = !!data.reviewOnly
  const router = useRouter()
  const xrayLock = usePlanLock('quote_xray')   // (pending modules S19 — 1.0's plan gating) Quote X-Ray is Pro
  /* (pending modules S19 — 1.0's plan gating: the template editor is Pro — making templates and picking one for a quote) a press on a Free
     studio opens the lock card; the quote keeps printing as it does (its template, or the studio's default) — nothing sent changes */
  const tplLock = usePlanLock('template_editor')
  const openPicker = () => { if (tplLock.locked) { tplLock.open(); return } setPickerOpen(true) }
  const openSaveAs = () => { if (tplLock.locked) { tplLock.open(); return } setSaveAsOpen(true) }
  const comingSoon = useComingSoon()
  const snackbar = useSnackbar()
  const { run, fail } = useRun()
  /* (REG-489) The template the quote prints through, pinned to a version; the banner offers the newer one. */
  const [templateState, setTemplateState] = useState(data.templateState)
  const [templateBusy, setTemplateBusy] = useState(false)
  const [bannerKept, setBannerKept] = useState(false)
  const [saveAsOpen, setSaveAsOpen] = useState(false)
  /* (REG-496) Change / the strip's Templates open the picker; a change on a grouped table asks whether to regroup the template's way. */
  const [pickerOpen, setPickerOpen] = useState(false)
  const [regroup, setRegroup] = useState<{ view: ItemsView; label: string } | null>(null)
  const [forceView, setForceView] = useState<{ key: ItemsView; nonce: number } | null>(null)
  /* (REG-497) The live client view beside the sections (a drawer on a tablet). */
  const [clientView, setClientView] = useState(false)
  const [gstOn, setGstOn] = useState(true)   /* the Items card reports its GST switch on mount and on change; the text context prints "inclusive of GST" only when on */
  const [bookTick, setBookTick] = useState(0)   /* (REG-662) the Create strip's My Items opens the Price book modal (it opened Add Item's dropdown, REG-522) */
  /* (REG-538) The kebab's own dialogs — Rename · Duplicate · Delete · Export — and the contract template picker. */
  const [exportTick, setExportTick] = useState(0)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  /* (REG-565) Version History and Revise: the drawer, the confirm, the version the header prints. */
  const [historyOpen, setHistoryOpen] = useState(false)
  const [reviseOpen, setReviseOpen] = useState(false)
  const [version, setVersion] = useState(quote.version)
  /* (UAT round 2026-11-01, wave A — item 5, his answer c) one name for a version: R1, R2 … where the quote's number carries the studio's mark, else version 2, 3 */
  const revisionMark = data.revisionMark ?? 'none'
  const rNames = usesRNames(quote.number, version, revisionMark)
  const vTitle = (v: number) => versionTitle(v, rNames), vPhrase = (v: number) => versionPhrase(v, rNames)
  /* (REG-538) Change template on a Draft asks whether the template's defaults land too; the REG-497 regroup question waits behind it. */
  const [applyTpl, setApplyTpl] = useState<{ id: string; name: string; regroup: { view: ItemsView; label: string } | null } | null>(() => (apply && data.templateState.current && data.templateState.current.id === apply && data.quote.status === 'Draft' ? { id: data.templateState.current.id, name: data.templateState.current.name, regroup: null } : null))
  /* (REG-579) The `apply` flag is one-shot: it leaves the address once read, so a reload never asks again. */
  /* (REG-625, parity Q-25) Back from Bring back: say so once, then the flag leaves the address, as `apply` does. */
  useEffect(() => {
    if (!restored) return
    snackbar({ message: `${vTitle(Number(restored))} is back — the draft holds its lines again${paymentsLocked ? '; its payment schedule stays as the studio keeps it' : ''}` })   // (UAT round 2026-11-01, rows 554 · 642; invented copy) the lock kept the schedule
    const u = new URL(window.location.href); u.searchParams.delete('restored'); router.replace(`${u.pathname}${u.search}`, { scroll: false })
  }, [restored, router, snackbar])   // eslint-disable-line react-hooks/exhaustive-deps -- paymentsLocked is the page's own, fixed while it is open
  /* (fix-C, C-13) Drafted from a pick on Choices: the confirmation arrives with the order (a snackbar raised before the move died with the tab) */
  useEffect(() => {
    if (!drafted) return
    snackbar({ message: `${data.quote.number} drafted from the pick — check its line, then send it for approval` })
    const u = new URL(window.location.href); u.searchParams.delete('drafted'); router.replace(`${u.pathname}${u.search}`, { scroll: false })
  }, [drafted, data.quote.number, router, snackbar])
  useEffect(() => { if (!apply) return; const u = new URL(window.location.href); if (!u.searchParams.has('apply')) return; u.searchParams.delete('apply'); router.replace(`${u.pathname}${u.search}`, { scroll: false }) }, [apply, router])
  const [seedNonce, setSeedNonce] = useState(0)   /* bumps when defaults land: the seeded cards remount on their new seeds */
  const [textVisible, setTextVisible] = useState({ terms: quote.termsVisible, notes: quote.notesVisible })   /* the two "Show in client view" switches, for the live pane */
  /* (pending modules S29) the Terms and Notes as they are typed (Maison AI's writing suggestions read them) and the sheet's way into each one's
     writing help */
  const [texts, setTexts] = useState<Record<TextKind, string>>({ terms: quote.termsHtml ?? '', notes: quote.notesHtml ?? '' })
  const [writeCmd, setWriteCmd] = useState<Record<TextKind, WritingCommand | null>>({ terms: null, notes: null })
  const tabletDown = useMediaQuery(TABLET_DOWN)
  /* ── (Quotes on the move, P-01 · P-02 · Q-01 · Q-02 — his "please go ahead" 2026-10-22) On a phone and a touch tablet (≤1024) the address
     opens the QUOTE SCREEN (read first); Edit is the section list (`?edit=1`), a row its section's own screen (`?edit=<key>`), so Back works
     (REG-465). The address moves by the browser's own history (no server round trip — the editor keeps every section mounted and live,
     the hosts show one at a time); a landscape tablet holds the list as the left pane and the open section beside it. ── */
  const searchParams = useSearchParams()
  const editParam = searchParams.get('edit')
  /* (UAT round 2026-11-01, rows 621 · 623) the countersign: the bar, the chip, the dialog — opened at once from the bell's or the Dashboard's
     row (`?countersign=1`) */
  const cs = data.countersign ?? null
  const [csOpen, setCsOpen] = useState(() => searchParams.get('countersign') === '1')
  const split = useMediaQuery(SPLIT)
  const isSectionKey = (k: string | null): k is SectionKey => !!k && (SECTION_KEYS as readonly string[]).includes(k) && k !== 'activity' && !(data.variation && k === 'payment')
  const openKey: SectionKey | null = tabletDown && isSectionKey(editParam) ? editParam : null
  const editing = tabletDown && editParam !== null
  const shownKey: SectionKey | null = openKey ?? (editing && split ? 'general' : null)   // the landscape pane rests on General info until a row is picked
  const mode: 'desk' | 'read' | 'list' | 'section' = !tabletDown ? 'desk' : openKey ? 'section' : editing ? 'list' : 'read'
  const setEdit = useCallback((v: string | null, how: 'push' | 'replace') => {
    const u = new URL(window.location.href)
    if (v === null) u.searchParams.delete('edit'); else u.searchParams.set('edit', v)
    u.searchParams.delete('section')
    const url = `${u.pathname}${u.search}`
    const st = { omEdit: v === null ? null : v === '1' ? 'list' : 'section' }   // our own mark on the entry (Next keeps its tree beside it), so Back knows what it undoes
    if (how === 'push') window.history.pushState(st, '', url); else window.history.replaceState(st, '', url)
  }, [])
  /* (the pending pass 2026-11-03 — the editor's lint, no change in behaviour) the autosave's flush, as a ref declared before the first
     callback that reads it: declared below (with `flush`) it was read here before it existed, so the compiler took the ref for a plain value
     handed to a hook and its write in the effect for a mutation. It holds the latest `flush` from the first commit on (the effect by the
     autosave); nothing calls it before then — every caller is a press, a timer or a page leaving. */
  const flushRef = useRef<() => Promise<void>>(async () => {})
  const openEdit = () => { void flushRef.current(); setEdit('1', 'push') }
  const openSection = useCallback((k: SectionKey) => { setEdit(k, split && window.history.state?.omEdit ? 'replace' : 'push') }, [setEdit, split])   // the pane swaps in place; a phone pushes, so ← is Back
  const backToList = useCallback(() => { if (window.history.state?.omEdit === 'section') window.history.back(); else setEdit('1', 'replace') }, [setEdit])
  const doneEditing = useCallback(() => { void flushRef.current(); if (window.history.state?.omEdit) window.history.back(); else setEdit(null, 'replace') }, [setEdit])
  /* (REG-490) Preview's "Open" lands on a section: on the move that is the section's screen — the address says so from then on */
  useEffect(() => { if (tabletDown && editParam === null && isSectionKey(section ?? null)) setEdit(section as SectionKey, 'replace') }, [tabletDown, editParam, section, setEdit])   // eslint-disable-line react-hooks/exhaustive-deps -- isSectionKey reads only the data's shape
  useScrollLock(mode === 'list' || mode === 'section')   // the Quote screen behind keeps its place
  /* (P-01) the Quote screen's foot: the FAB and the snackbar rest above it (the house offset, REG-302) */
  useEffect(() => {
    if (mode !== 'read') return
    const root = document.documentElement.style
    root.setProperty('--bottom-dock', '78px')   // 72 (12 + 48 + 12) + 6, the offset's own rule
    return () => { root.removeProperty('--bottom-dock') }
  }, [mode])
  /* (Round 19, DOC-30 — REG-8101) At a desk the Items table's sideways bar holds the window's bottom edge while the table scrolls sideways: the snackbar
     and the Maison AI button rest 24 above it (the house `--bottom-dock`, as above the Quote screen's foot), not on its edge over the head of the table. */
  useEffect(() => {
    if (mode !== 'desk') return
    const root = document.documentElement.style
    const place = () => {
      const bar = document.querySelector<HTMLElement>('[data-side-scroll][data-on]')
      const r = bar?.getBoundingClientRect()
      if (r && r.height > 0 && r.bottom >= window.innerHeight - 1 && r.top < window.innerHeight) root.setProperty('--bottom-dock', `${Math.round(r.height)}px`); else root.removeProperty('--bottom-dock')
    }
    place()
    const mo = new MutationObserver(place)
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-on'], subtree: true })
    window.addEventListener('scroll', place, { passive: true, capture: true }); window.addEventListener('resize', place)
    return () => { mo.disconnect(); window.removeEventListener('scroll', place, { capture: true }); window.removeEventListener('resize', place); root.removeProperty('--bottom-dock') }
  }, [mode])
  /* (responsive audit 2026-10-23, W5-06) A phone's Items screen pins its foot (the totals over Add section · Add item): the FAB and the
     snackbar rest above it as above the Quote screen's foot (the house offset, REG-302) — the FAB sat on Add item and an Undo on the two
     adds. The offset follows the foot (it wraps at 320, grows with a discount line); a foot that does not reach the screen's bottom with
     the FAB's room below it, or does not pin (a phone held sideways), leaves the house places. While lines are ticked the bulk bar and
     the lifted totals own the bottom (the FAB's own bulk-bar step would land on the totals), so the FAB steps out until the bar goes — and on
     a phone so short its foot does not pin (sideways), where it would rest on the adds at the section's end. The list's end keeps the
     button's room (items-touch-foot.module.css), so the last line's ⋮ scrolls clear of it. */
  const phoneWidth = useMediaQuery(MOBILE)
  const overFoot = mode === 'section' && !split && openKey === 'items' && phoneWidth
  const [footLift, setFootLift] = useState(0)
  const [ticking, setTicking] = useState(false)
  const [footStill, setFootStill] = useState(false)   // the foot does not pin (a short phone held sideways): the button would rest on it at the end
  useEffect(() => {
    if (!overFoot) return
    const foot = document.querySelector<HTMLElement>('[data-testid="items-touch-foot"]')
    if (!foot) return
    const root = document.documentElement.style
    const place = () => {
      const r = foot.getBoundingClientRect()
      const pinned = getComputedStyle(foot).position === 'sticky'
      const lift = pinned && r.bottom > window.innerHeight - 80 ? Math.round(window.innerHeight - r.top) : 0   // 80 = the FAB's 16 + 48 + 16
      setFootStill(!pinned)
      if (lift) root.setProperty('--bottom-dock', `${lift + 6}px`); else root.removeProperty('--bottom-dock')
      setFootLift(lift)
      setTicking(document.body.hasAttribute('data-om-bulk-bar'))
    }
    const ro = new ResizeObserver(place)
    ro.observe(foot)
    if (foot.parentElement) ro.observe(foot.parentElement)
    const mo = new MutationObserver(place)
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-om-bulk-bar'] })
    window.addEventListener('resize', place)
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener('resize', place); root.removeProperty('--bottom-dock') }   // the state goes stale harmlessly: it is read only while overFoot
  }, [overFoot])

  /* ── state ── */
  const [status, setStatus] = useState(quote.status)
  /* (the close-out round 2026-10-31) a signed quote keeps its template: the card, the Quote screen's ⋮ and the print note offer no picker; a
     way in that stays (the Create strip's Templates) says why instead of opening one — and the server refuses it too */
  const openTemplates = () => { if (keepsItsTemplate(status)) { snackbar({ message: couldnt('change the template', SIGNED_TEMPLATE_RULE) }); return } openPicker() }
  /* (REG-624, parity Q-22 · Q-04) The approval on the record — who sent it, the approver's last note — and when the client got it. */
  const [record, setRecord] = useState(() => ({
    submittedBy: quote.submittedBy, submittedAt: quote.submittedAt?.getTime() ?? null, sentAt: quote.sentAt?.getTime() ?? null,
    reviewNote: quote.reviewNote, reviewedBy: quote.reviewedBy, reviewedAt: quote.reviewedAt?.getTime() ?? null,
    clientSentAt: quote.clientSentAt?.getTime() ?? null, confirmedAt: quote.confirmedAt?.getTime() ?? null, confirmedBy: quote.confirmedBy,
    confirmedVia: quote.confirmedVia, confirmedMarkedBy: quote.confirmedMarkedBy,   // (S44F — NB-04) marked by hand, by whom
    approverId: quote.approverId, submitNote: quote.submitNote, approvedBy: quote.approvedBy,   // (UAT round 2026-11-01, item 7) who it was sent to, the sender's note, who approved it
  }))
  const [changesDismissed, setChangesDismissed] = useState(false)
  const [bringBack, setBringBack] = useState<number | null>(null)   /* (REG-625) the version waiting on its confirm */
  /* (REG-627, parity Q-30) The team's comments on the lines: the drawer, which thread it shows, and the threads themselves. */
  const [comments, setComments] = useState<QuoteItemComment[]>(data.lineComments)
  const [commentsView, setCommentsView] = useState<{ open: boolean; focus: string | null }>({ open: false, focus: null })
  const commentCounts = useMemo(() => { const m: Record<string, number> = {}; for (const c of comments) m[c.itemId] = (m[c.itemId] ?? 0) + 1; return m }, [comments])
  const [changesOpen, setChangesOpen] = useState(false)
  const [approvalBusy, setApprovalBusy] = useState(false)
  const nameOf = (id: string | null | undefined) => (id ? members.find((m) => m.id === id)?.name ?? null : null)
  const [general, setGeneral] = useState<GeneralState>(() => ({
    title: quote.title,
    preparedBy: quote.preparedBy,
    validUntil: quote.validUntil ? inputDate(quote.validUntil) : '',
    projectRef: quote.projectRef ?? '',
    nric: quote.nric ?? '',
    customerId: quote.customerId ?? '',
    propertyType: quote.propertyType ?? lead.propertyType,
    siteAddress: quote.siteAddress ?? lead.propertyAddress ?? '',
    client2Name: quote.client2Name ?? '', client2Nric: quote.client2Nric ?? '',   // (REG-588)
    remarks: quote.remarks ?? '',   // (S44T — row 321)
  }))
  /* (UAT round 2026-11-01, wave B — item 2) the home's areas key — the lead's, live as Home & areas is typed into; the Items table's Qty reads it */
  const [home, setHome] = useState(data.home)
  const areasCtx = useMemo(() => ({ home, units: data.units }), [home, data.units])
  /* a quote that never laid its sections out opens Home & areas while the home has rooms, folded while it has none (the head says it is there);
     (the simplify pass 2026-11-02, his pick Q1 — REG-4560) one that already has lines opens where its work is: General info and Home & areas
     folded to a line each, Items open below them; a saved layout opens as saved; a link to General info (`?section=general`) keeps it open */
  const [sections, setSections] = useState<QuoteSectionState[]>(() => arrivalSections(quote.sections, { lines: items.filter((i) => i.kind === 'item').length, rooms: data.home.rooms.length, section }))
  const { updatedAt, setUpdatedAt, clock, setClock, stamp } = useSavedClock((quote.updatedAt ?? quote.createdAt).getTime(), now)   // (the pending pass 2026-11-03) the "Saved …" label's times
  const [active, setActive] = useState<SectionKey>(() => arrivalTab(sections))   // (REG-4562) Items, past the folded lines above it
  const [statusOpen, setStatusOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const fabRef = useRef<HTMLSpanElement>(null)
  const [itemCount, setItemCount] = useState(items.filter((i) => i.kind === 'item').length)
  // The quote's live total and lines (the Items section reports them): the Payment Schedule's amounts and its AI schedule follow.
  const [amountMinor, setAmountMinor] = useState(quote.amountMinor)
  /* (UAT round 2026-11-01, wave C — item 1) the quote's offer of two grades, live as the Items card switches it — the client pane, the checks at
     Send, Version History and the revision words read it */
  const [gradesLive, setGradesLive] = useState<string | null>(() => { const g = gradesOf(quote); return g ? gradesJsonOf(g) : null })
  const liveGrades: QuoteGrades | null = useMemo(() => gradesOf({ gradesJson: gradesLive, kind: quote.kind }), [gradesLive, quote.kind])
  const gradePick = pickOf({ gradesJson: gradesLive, gradePick: quote.gradePick, kind: quote.kind })
  /* the second grade's total, live from the lines (Version History's current row) */
  const [fileCount, setFileCount] = useState(quoteFiles.length)
  const [lines, setLines] = useState<QuoteItem[]>(items)
  /* (pending modules S04) Maison AI's hints, by rule from the lines on screen: a row takes the grid to its line; the markup opens Set a value */
  const [itemsCommand, setItemsCommand] = useState<{ kind: 'focus' | 'setMarkup' | 'match' | /** (wave B — item 2) the lines moved with the home's areas: read them again */ 'reload' | /** (Cut 8 — c1) */ 'costTotals'; ids: string[]; n: number; /** (UAT round 2026-11-01, item 7) Show lines: the table shows only these lines, under these words */ only?: string } | null>(null)
  const [scheduleRows, setScheduleRows] = useState<QuotePayment[]>(payments)
  const payAsk = usePaymentAsk(quote.id, data.paymentAsk)   // (UAT round 2026-11-01, rows 554 · 642) the section list says an ask waits
  /* (S44F — NB-02 (b)) the quote's own pricing as the Items card holds it — Version History's "what changed" reads the live quote */
  const [livePricing, setLivePricing] = useState<{ additionalDiscountMode: string; additionalDiscountValue: number; gstEnabled: boolean; discounts: NamedDiscount[]; totalRoundStep?: number | null; totalRoundMode?: string | null }>(() => ({ additionalDiscountMode: quote.additionalDiscountMode, additionalDiscountValue: quote.additionalDiscountValue, gstEnabled: quote.gstEnabled, discounts: parseDiscounts(quote.discountsJson), totalRoundStep: quote.totalRoundStep ?? null, totalRoundMode: quote.totalRoundMode ?? null }))   // (the pending calls build 2026-11-03 — card p1-c13) the rounded total too
  /* (UAT round 2026-11-01, row 414) the quote's total before GST, live — a payment template's rule measured "before GST" reads it */
  const netMinor = useMemo(() => { const t = quoteTotals(lines, { ...livePricing, gstRule: quote.gstRule ?? null }); return t.totalMinor - t.gstMinor }, [lines, livePricing, quote.gstRule])
  const amount2Live = useMemo(() => (liveGrades ? quoteTotals(inGrade(lines, 2), { ...livePricing, gstRule: quote.gstRule ?? null }).totalMinor : null), [liveGrades, lines, livePricing, quote.gstRule])   // (wave C — item 1)

  // The saved label ages on its own clock (30 s) — `useSavedClock` below, the only place time is read on the client (no Date.now() in render).

  /* ── autosave: merge every change into one pending patch, write 600 ms after the last one, flush on leave ── */
  const pending = useRef<GeneralPatch>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /* ── (Yash's designs 2026-11-05, B1 — his "Already built 1", on the template editor's own words) the header says "Saving…" while a write is out
     and "Not saved — retrying" while an edit kept on screen waits to go again; otherwise "Saved 2 mins ago" (the house `savedLabel`). The
     sections report through the tracker (`useRun`'s writes, and the autosaves that keep a typed value: General info here, the Items cells, Terms
     and Notes); a failed one goes again in a moment and the moment the browser is back online. The snackbar's "Couldn't …" says it once. ── */
  const [writes, setWrites] = useState(0)
  const [waitingOn, setWaitingOn] = useState<ReadonlySet<string>>(() => new Set())
  const retries = useRef(new Map<string, () => void>())
  /* (Cut 8 2026-11-05 — Yash's condition on rbh2) the edits the server refused, by key, with their rule — newest last; the header says the newest */
  const [refusedOn, setRefusedOn] = useState<ReadonlyMap<string, string>>(() => new Map())
  const tracker = useMemo<WriteTracker>(() => ({
    begin: () => { setWrites((n) => n + 1); let done = false; return () => { if (done) return; done = true; setWrites((n) => Math.max(0, n - 1)) } },
    waiting: (key, retry) => {
      if (retry) retries.current.set(key, retry); else retries.current.delete(key)
      setWaitingOn((cur) => { if (cur.has(key) === !!retry) return cur; const next = new Set(cur); if (retry) next.add(key); else next.delete(key); return next })
    },
    refused: (key, reason) => {
      setRefusedOn((cur) => { if (!reason && !cur.has(key)) return cur; if (reason && cur.get(key) === reason) return cur; const next = new Map(cur); next.delete(key); if (reason) next.set(key, reason); return next })
    },
  }), [])
  useEffect(() => { const back = () => { for (const r of [...retries.current.values()]) r() }; window.addEventListener('online', back); return () => window.removeEventListener('online', back) }, [])
  /* (Cut 8 — rbh2) a refusal outranks a retry: it needs the person, a retry doesn't */
  const refusedWhy = refusedOn.size ? [...refusedOn.values()].at(-1) ?? null : null
  const saveState: 'saving' | 'failed' | 'refused' | null = refusedWhy ? 'refused' : waitingOn.size ? 'failed' : writes ? 'saving' : null
  const saveWords = refusedWhy ? notSavedWords(refusedWhy) : saveState === 'failed' ? 'Not saved — retrying' : saveState === 'saving' ? 'Saving…' : null
  const generalRetry = useRef(false)
  /* (Cut 8 — rbh2) what the server refused stays on the screen as typed and rides with the next save of General info: once that lands, all of it
     is saved and the header's "Not saved — …" clears; refused again, the header keeps the rule (the snackbar said it the first time) */
  const generalRefused = useRef<GeneralPatch | null>(null)
  const flush = async () => {
    const patch = pending.current
    pending.current = {}
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    if (Object.keys(patch).length === 0) return
    const end = tracker.begin()
    try {
      /* (Cut 8 — rbh2) the answer read as it is: `{ error }` is a refusal (never retried); a throw is a network failure or a server error (retried) */
      const r = await saveQuoteGeneral(quote.id, patch)
      if (generalRetry.current) { generalRetry.current = false; tracker.waiting('general', null) }
      if (isRefusal(r)) {
        const why = refusalOf(r.error) ?? r.error
        const again = !!generalRefused.current
        generalRefused.current = { ...(generalRefused.current ?? {}), ...patch }
        tracker.refused('general', why)
        if (!again) fail('save the quote', why)   // (B14) its rule, said once — a quote confirmed or signed elsewhere while this page was open
        return
      }
      if (generalRefused.current) { generalRefused.current = null; tracker.refused('general', null) }
      setUpdatedAt(r.updatedAt); setClock(Date.now())
    } catch {
      if (!generalRetry.current) fail('save the quote')
      generalRetry.current = true
      pending.current = { ...patch, ...pending.current }   // typed again meanwhile: the newer value goes with it
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => { void flushRef.current() }, RETRY_MS)
      tracker.waiting('general', () => { void flushRef.current() })
    } finally { end() }
  }
  useEffect(() => { flushRef.current = flush })   // (the pending pass 2026-11-03) the ref is declared above, before its first reader
  useEffect(() => {
    const onHide = () => { void flushRef.current() }
    window.addEventListener('pagehide', onHide)
    return () => { window.removeEventListener('pagehide', onHide); void flushRef.current() }
  }, [])
  const queue = (patch: GeneralPatch) => {
    if (generalRefused.current) pending.current = { ...generalRefused.current, ...pending.current }   // (Cut 8 — rbh2) the refused edit goes with the next one
    Object.assign(pending.current, patch)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flushRef.current() }, AUTOSAVE_MS)
  }
  const changeGeneral = (patch: Partial<GeneralState>) => {
    setGeneral((g) => ({ ...g, ...patch }))
    const out: GeneralPatch = {}
    if (patch.title !== undefined) out.title = patch.title
    if (patch.preparedBy !== undefined) out.preparedBy = patch.preparedBy
    if (patch.validUntil !== undefined) out.validUntil = patch.validUntil ? (parseInputDate(patch.validUntil)?.getTime() ?? null) : null
    if (patch.projectRef !== undefined) out.projectRef = patch.projectRef
    if (patch.nric !== undefined) out.nric = patch.nric
    if (patch.customerId !== undefined) out.customerId = patch.customerId
    if (patch.propertyType !== undefined) out.propertyType = patch.propertyType
    if (patch.siteAddress !== undefined) out.siteAddress = patch.siteAddress
    if (patch.client2Name !== undefined) out.client2Name = patch.client2Name   // (REG-588)
    if (patch.client2Nric !== undefined) out.client2Nric = patch.client2Nric
    if (patch.remarks !== undefined) out.remarks = patch.remarks   // (S44T — row 321)
    queue(out)
  }

  /* ── sections: collapse / reorder, persisted per quote ── */
  const sectionsRef = useRef(sections)
  useEffect(() => { sectionsRef.current = sections })
  const persistSections = (next: QuoteSectionState[]) => { if (reviewOnly) return; void run('save the layout', () => saveQuoteSections(quote.id, next)) }   // (Cut 9 — G1) a fold is this page's own for a member reading it to answer it
  const toggle = (key: SectionKey) => {
    const next = sections.map((s) => (s.key === key ? { ...s, collapsed: !s.collapsed } : s))
    setSections(next); persistSections(next)
  }
  const reorder = (keys: SectionKey[]) => {
    setSections((cur) => pinFixed(keys.map((k) => cur.find((s) => s.key === k)!).concat(cur.filter((s) => isFixedSection(s.key)))))
  }

  /* ── tabs: the strip follows the scroll; selecting a tab scrolls its section under the sticky block ── */
  // A chosen tab stays selected while its smooth scroll runs (a section near the page's end never reaches the line).
  const pinned = useRef<{ key: SectionKey; until: number } | null>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        if (pinned.current && performance.now() < pinned.current.until) { const k = pinned.current.key; setActive((a) => (a === k ? a : k)); return }
        pinned.current = null
        const line = STICKY + 25   // the first section's top edge sits 24 under the strip
        const list = sectionsRef.current
        const rects = list.map((s) => ({ key: s.key, rect: document.getElementById(`section-${s.key}`)?.getBoundingClientRect() ?? null }))
        let current: SectionKey = list[0]?.key ?? 'general'
        for (const r of rects) if (r.rect && r.rect.top <= line) current = r.key
        /* (the simplify pass 2026-11-02, REG-4562) A folded run at the page's top — General info and Home & areas folded on arrival — sits under
           the strip as one-line heads, not as the section being worked in: the spy passes over it to the first open section below while that
           one shows, so the strip marks Items. From the first open section down every rule is as before. */
        const drawn = rects.filter((r) => r.rect)
        const at = drawn.findIndex((r) => r.key === current)
        const foldedTo = (k: SectionKey) => list.find((s) => s.key === k)?.collapsed ?? false
        if (at >= 0 && drawn.slice(0, at + 1).every((r) => foldedTo(r.key))) {
          const open = drawn.slice(at + 1).find((r) => !foldedTo(r.key))
          if (open?.rect && open.rect.top < window.innerHeight) current = open.key
        }
        // At the very end of the page the sections below the line cannot scroll up to it: the one showing most wins.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
          let best = 0
          for (const r of rects) {
            if (!r.rect) continue
            const visible = Math.min(r.rect.bottom, window.innerHeight) - Math.max(r.rect.top, STICKY)
            if (visible > best) { best = visible; current = r.key }
          }
        }
        setActive((a) => (a === current ? a : current))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    /* (REG-4562) …and when the page's shape moves without a scroll: a folded line opened where it stands (General info at the top) is the
       section in view at once, as a scroll would have said */
    const ro = new ResizeObserver(onScroll)
    if (mainRef.current) ro.observe(mainRef.current)
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); ro.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [])
  const selectTab = (key: string, arrival = false) => {
    const k = key as SectionKey
    if (tabletDown) { if (isSectionKey(k)) openSection(k); return }   // (P-02) on the move a section is its own screen
    // A collapsed section opens when its tab is chosen — there is nothing to scroll to otherwise.
    const wasCollapsed = !!sections.find((s) => s.key === k)?.collapsed
    if (wasCollapsed) { const next = sections.map((s) => (s.key === k ? { ...s, collapsed: false } : s)); setSections(next); persistSections(next) }
    const el = document.getElementById(`section-${k}`)
    if (!el) return
    const scroll = () => { const top = el.getBoundingClientRect().top + window.scrollY - STICKY - 24; window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() }) }
    pinned.current = { key: k, until: performance.now() + (arrival ? 2400 : 1500) }
    scroll()
    /* A section near the page's end opens as a height animation (section-card.tsx): its target sits past the page's scrollable
       height until it has grown, and a smooth scroll asked for a place the page cannot reach yet goes nowhere. Ask again once
       the body has settled (REG-429). */
    if (wasCollapsed) setTimeout(scroll, duration.step * 1000 + 40)
    /* (the simplify pass 2026-11-02, REG-4566) an arrival's smooth scroll runs while the page is still settling — another scroll can cut it short:
       once it should have landed, a section not under the strip is asked for again */
    if (arrival) setTimeout(() => { if (Math.abs(el.getBoundingClientRect().top - STICKY - 24) > 4) scroll() }, 1200)
    setActive(k)
  }
  /* (REG-490) Arriving from the preview's "Open", the bell or a bar (`?section=`) lands on the section that needs work — (the simplify pass
     2026-11-02, REG-4566, a bug fix found on the way) through the tab press's own scroll: opened if folded, its head under the strip (a bare
     `scrollIntoView` put it under the sticky header, and a scroll cut short left the strip on Items), the strip pinned to it while it lands. On
     the move the section's own screen opens instead (the effect above). The latest `selectTab` is read when the timer fires — the section the
     Payment schedule opened on arrival is open by then. */
  const selectRef = useRef(selectTab)
  useEffect(() => { selectRef.current = selectTab })
  useEffect(() => {
    if (!section || !(SECTION_KEYS as readonly string[]).includes(section)) return
    const t = setTimeout(() => { if (window.matchMedia(TABLET_DOWN).matches || !document.getElementById(`section-${section}`)) return; selectRef.current(section, true) }, 350)
    return () => clearTimeout(t)
  }, [section])

  /* ── header actions ── */
  /* (REG-1066) a variation order is approved on its link, never signed — its pill has no Signed */
  const steps = quoteStatuses(quoteApproval).filter((s) => !(data.variation && s === 'Signed'))
  /* (REG-624, parity Q-22) The approval bar's two answers. */
  /* (Cut 8 2026-11-05 — c8, Yash's answer on the Cut 7 page, built on Vicky's word) one press stays one press — the approval bar, the checks sheet —
     and "Quote approved" carries Undo: back to Waiting for approval as it was (the approver it went to, the note, the times), refused once the quote
     moved on (`undoApproveQuote`). The house rule: an Undo takes back its own action only. */
  const approveUndo = useRef<ApproveUndo | null>(null)
  const undoApprove = () => {
    const u = approveUndo.current; if (!u) return
    void run('undo the approval', async () => { const r = await undoApproveQuote(quote.id, u); if ('error' in r) return r; approveUndo.current = null; setStatus(r.status); setRecord((x) => ({ ...x, approvedBy: u.approvedBy })); stamp(r.updatedAt) }, 'It waits for approval again')   // (invented copy — Finance's "It waits for approval again")
  }
  const approve = () => {
    setApprovalBusy(true)
    const words = record.submittedBy && record.submittedBy !== me?.id ? `Quote approved — ${nameOf(record.submittedBy) ?? 'the sender'} can send it to the client` : 'Quote approved'
    void run('approve the quote', async () => { await flushRef.current(); const r = await approveQuote(quote.id); if ('error' in r) return r; approveUndo.current = r.undo; setStatus(r.status); setRecord((x) => ({ ...x, approvedBy: r.approvedBy })); stamp(r.updatedAt) },   /* (S44Q — row 334) a refusal says its rule */
      { message: words, actionLabel: 'Undo', onAction: undoApprove }).finally(() => setApprovalBusy(false))
  }
  const requestChanges = (note: string) => {
    setChangesOpen(false)
    setApprovalBusy(true)
    void run('send the quote back', async () => {
      await flushRef.current()
      const r = await requestQuoteChanges(quote.id, note)
      if ('error' in r) return r   // (S44Q — row 334)
      setStatus(r.status); stamp(r.updatedAt)
      setRecord((x) => ({ ...x, reviewNote: note, reviewedBy: me?.id ?? null, reviewedAt: r.updatedAt })); setChangesDismissed(false)
    }, `Sent back to ${nameOf(record.submittedBy) ?? 'the sender'} with your note`).finally(() => setApprovalBusy(false))
  }
  /* (UX audit Q3) The pill's statuses go through the house status change: Sent for Approval tells the approvers, the client's statuses ask
     first, every mark answers with Undo (components/leads/quotes/use-quote-status.tsx). */
  /* (the pending pass 2026-11-03 — the editor's lint, no change in behaviour) the moment comes with the change (`at`, read where the mark
     landed), so nothing here reads the clock while React may be rendering — the stamps are the same instant they were */
  const statusChange = useQuoteStatus(({ status: s, undo, undone, at }) => {
    setStatus(s); setUpdatedAt(at); setClock(at)
    if (undone) setRecord((x) => ({ ...x, sentAt: undo.sentAt, clientSentAt: undo.clientSentAt, submittedAt: undo.submittedAt, submittedBy: undo.submittedBy, confirmedAt: undo.confirmedAt, confirmedBy: undo.confirmedBy, confirmedVia: undo.confirmedVia ?? x.confirmedVia, confirmedMarkedBy: undo.confirmedMarkedBy ?? (undo.confirmedVia !== undefined ? null : x.confirmedMarkedBy) }))
    else setRecord((x) => ({ ...x, sentAt: x.sentAt ?? at, ...(s === 'Sent for Approval' ? { submittedBy: me?.id ?? null, submittedAt: at } : {}), ...(s === 'Sent to Client' || s === 'Confirmed' || s === 'Signed' ? { clientSentAt: x.clientSentAt ?? at } : {}), ...(s === 'Confirmed' && !x.confirmedAt ? { confirmedAt: at, confirmedVia: 'marked', confirmedMarkedBy: me?.id ?? null } : {}) }))   // (S44F — NB-04) a mark is the studio's
  })
  /* (B-Q1) the pill marks a quote that may offer two grades: its offer rides with it, so Mark as confirmed asks which grade in its one dialog */
  const changeStatus = (s: QuoteStatus) => { setStatusOpen(false); statusChange.change({ id: quote.id, number: quote.number, status, gradesJson: gradesLive, kind: quote.kind }, s) }
  /* (REG-1066, F-07) Mark as approved by the client, from the pill — the Money tab's own dialog and action: when and how the client approved
     it, the contract moves and the unsent invoices follow; one sentence with Undo. Written after the editor's last change has saved. */
  const [marking, setMarking] = useState(false)
  const [markBusy, setMarkBusy] = useState(false)
  const markApproved = (o: { on: number; via: string }) => {
    setMarkBusy(true)
    void (async () => {
      try {
        await flushRef.current()
        const r = await markVariationApproved(quote.id, o)
        if ('error' in r) { snackbar({ message: couldnt(`mark ${quote.number} approved`, refusalOf(r.error)) }); return }
        setMarking(false); setStatus('Confirmed'); stamp(Date.now())
        setRecord((x) => ({ ...x, sentAt: x.sentAt ?? o.on, clientSentAt: x.clientSentAt ?? o.on, confirmedAt: o.on }))
        snackbar({ message: r.sentence, actionLabel: 'Undo', onAction: () => {
          void run('undo the approval', async () => {
            const u = await undoVariationApproval(r.undo); if ('error' in u) return u
            setStatus(r.undo.status as QuoteStatus); stamp(Date.now())
            setRecord((x) => ({ ...x, sentAt: r.undo.sentAt, clientSentAt: r.undo.clientSentAt, confirmedAt: r.undo.confirmedAt }))
          }, `${quote.number} is no longer approved`)
        } })
      } catch { snackbar({ message: couldnt(`mark ${quote.number} approved`) }) } finally { setMarkBusy(false) }
    })()
  }
  /* Preview, Download as PDF and Print open the quote through its template (REG-490); Save as Template makes a draft template
     (REG-489); Rename, Duplicate and Edit, Export and Delete are live (REG-538); Version History and Comments still answer coming soon (owner 2026-09-11). */
  const onMenu = (action: HeaderMenuAction) => {
    if ((action === 'pdf' || action === 'print' || action === 'export') && downloadHold) { snackbar({ message: downloadHold }); return }   // (the pending calls build 2026-11-03, card c26) held until approved — the desk's rows grey with the words, the phone's ⋮ says them
    if (action === 'preview') { void flushRef.current(); router.push(withFrom(`/quotes/${quote.id}/preview`, from)); return }
    if (action === 'popout') { openPreviewWindow(); return }   // (Yash's designs 2026-11-05, B15)
    if (action === 'archive') { archive(); return }   // (B2)
    /* (Round 19, ASK-E — REG-8070, Dyel's ask) a change to what the client signed: a Draft variation order on the lead — no project needed — opened at once */
    if (action === 'variation') { void flushRef.current(); void run('start the variation order', async () => { const r = await createVariationFromQuote(quote.id); if ('error' in r) return r; router.push(withFrom(`/quotes/${r.id}`, from)) }); return }
    if (action === 'pdf' || action === 'print') { void flushRef.current(); router.push(withFrom(`/quotes/${quote.id}/preview?print=1`, from)); return }
    if (action === 'template') { openSaveAs(); return }
    if (action === 'editTemplate') { editTemplate(); return }   /* (the calm UI build, 4-10) the Template card's Edit template, now the ⋮'s row */
    if (action === 'contract') { quoteSend.openContract(); return }   /* (REG-534 → REG-538) the contract template picker first; the contract reads this quote */
    if (action === 'viewLink') { viewLinkUi.open(); return }   /* (pending modules S02) */
    if (action === 'confirmLink') { const open = status === 'Approved' || status === 'Sent to Client' || status === 'Confirmed' || status === 'Signed'; void copyText(confirmLink(confirmKeyOf(quote))).then(() => snackbar({ message: open ? 'Confirmation link copied' : 'Confirmation link copied — it opens for the client once the quote is sent' }), () => snackbar({ message: 'Couldn’t copy the link — please try again' })); return }   /* (REG-587; REG-626: the link confirms only a sent quote) */
    if (action === 'xray') { if (xrayLock.locked) { xrayLock.open(); return } void flushRef.current(); router.push(`/quote-x-ray?lead=${lead.id}&quote=${quote.id}&from=${encodeURIComponent(withFrom(`/quotes/${quote.id}`, from))}`); return }   /* (REG-529) Quote X-Ray on this quote; (REG-639) the editor keeps its own origin for the way back */
    if (action === 'rename') { if (lockRule) { snackbar({ message: couldnt('rename the quote', lockRule) }); return } setRenameOpen(true); return }   // (B14) the title is one of its details
    if (action === 'duplicate') { void flushRef.current(); void run('duplicate the quote', async () => { const id = await duplicateQuote(quote.id); router.push(withFrom(`/quotes/${id}`, from)) }, 'Quote duplicated — this is the copy'); return }
    if (action === 'delete') { const agreedWhy = archivesInstead({ status, kind: data.variation ? 'variation' : 'quote' }) ? agreedDeleteRule(status) : null; if (agreedWhy ?? deleteWhy) { snackbar({ message: (agreedWhy ?? deleteWhy)! }); return } setDeleteOpen(true); return }   /* (REG-625, parity Q-28) · (Cut 8 — c9) a confirmed or signed quote is archived instead */
    if (action === 'export') { reveal('items'); setExportTick((t) => t + 1); return }   /* the Items export (REG-478) */
    if (action === 'history') { void flushRef.current(); setHistoryOpen(true); return }   /* (REG-565) */
    if (action === 'revise') { void flushRef.current(); if (!canRevise) snackbar({ message: reviseHint }); else if (voReviseBlock) snackbar({ message: couldnt(`revise ${quote.number}`, voReviseBlock) }); else setReviseOpen(true); return }
    if (action === 'comments') { setCommentsView({ open: true, focus: null }); return }   /* (REG-627, parity Q-30) every line's thread */
    comingSoon()
  }
  /* (REG-565) Revise is for a quote the client has seen (or the studio approved): a Draft never sent is simply edited. */
  const canRevise = status !== 'Draft' || !!quote.sentAt
  const reviseHint = 'A draft that was never sent is edited, not revised — Revise once it has gone out.'
  /* (fix-D, D-01 — REG-1066) An approved variation order's Revise takes the client's approval back and moves the contract: an Owner's or an
     Admin's, never on a completed project (the server's rule, said here before the dialog opens) */
  const voApproved = !!data.variation && isApprovedVariation(status)
  /* (parity map, MI-104) an approved variation order stays on the contract — its Delete reads the rule, as Money's VO row does */
  const deleteWhy = (data.variation ? variationDeleteBlock(status) : null) ?? (canDeleteQuote({ id: me?.id ?? null, role: me?.role }, quote) ? null : DELETE_RULE)
  const voReviseBlock = voApproved && data.variation ? data.variation.locked ?? (data.variation.marks ? null : REVISE_VO_RULE) : null
  const clientFirst = lead.name.trim().split(/\s+/)[0] ?? lead.name
  /* (Round 19, DOC-01 — REG-8081) the client declined this order on its link: it is the studio's again until revised (the declined fields clear on Revise) */
  const declinedVo = !!data.variation && status === 'Sent to Client' && !!quote.declinedAt
  /* (Round 19, ASK-E — REG-8071) a signed or confirmed quote's change-only door, for whoever may start a variation order; its two help lines tell it from Revise */
  const agreedQuote = !data.variation && !reviewOnly && (status === 'Signed' || status === 'Confirmed')
  const variationRow = agreedQuote && data.startsVo ? { help: `A change to what ${clientFirst} ${status === 'Signed' ? 'signed' : 'confirmed'}; ${clientFirst} approves just the change on its link.` } : null
  const reviseHelp = agreedQuote && data.startsVo ? `Reopens the whole quote; ${clientFirst} ${status === 'Signed' ? 'signs' : 'confirms'} it again.` : null
  /* (Round 19, DOC-23 — REG-8086) Signed on a lead that isn't Won yet: the desk offers the lead's next step, as the phone's Next card does */
  const offersWon = status === 'Signed' && !data.variation && !contract && !reviewOnly && lead.stage !== 'Won' && lead.stage !== 'Lost'
  /* (the pending calls build 2026-11-03 — card c06) Revise — new version, from the banner or a section's lock line: what's typed lands first */
  const pressRevise = () => { void flushRef.current(); if (voReviseBlock) snackbar({ message: couldnt(`revise ${quote.number}`, voReviseBlock) }); else setReviseOpen(true) }
  /* (card c06, his call 6) a confirmed or signed quote's lines, Terms and Notes read only — every section reads the lock; the server keeps it too */
  const lineLock: QuoteLock | null = reviewOnly ? { status, client: lead.name, variation: !!data.variation, onRevise: () => {}, review: true }   // (Cut 9 — G1) the same read-only sections, in that member's words
    : keepsItsLines(status) ? { status, client: lead.name, variation: !!data.variation, onRevise: pressRevise } : null
  const lockRule = reviewOnly ? REVIEW_RULE : keepsItsLines(status) ? linesLockRule(status, !!data.variation) : null   // (Yash's designs 2026-11-05, B14) the lock's words, for the rows that say them
  const doRevise = (note: string) => {
    setReviseOpen(false)
    const was = { version, status, record }
    void run('start the new version', async () => {
      await flushRef.current()
      const r = await reviseQuote(quote.id, note || undefined)   /* (UX audit Q10) the client's request, kept with the version it answers */
      if ('error' in r) return r
      setVersion(r.version); setStatus('Draft'); stamp(r.updatedAt); setHistoryOpen(false)
      setItemsCommand((c) => ({ kind: 'reload', ids: [], n: (c?.n ?? 0) + 1 }))   // (wave B — item 2) the new version's linked lines took the areas' figures
      setRecord({ submittedBy: null, submittedAt: null, sentAt: null, reviewNote: null, reviewedBy: null, reviewedAt: null, clientSentAt: null, confirmedAt: null, confirmedBy: null, confirmedVia: null, confirmedMarkedBy: null, approverId: null, submitNote: null, approvedBy: null })   // (REG-624) the new version starts clean
      router.refresh()
      const moved = r.contract
      snackbar(moved
        ? { message: `${vTitle(r.version)} started — ${quote.number}’s approval no longer counts: the contract is ${money2(moved.minor)} until ${clientFirst} approves ${vPhrase(r.version)}`, actionLabel: 'Undo', onAction: () => {
            void run('undo the new version', async () => {
              const u = await undoReviseQuote(moved.undo); if ('error' in u) return u
              setVersion(was.version); setStatus(was.status); setRecord(was.record); stamp(Date.now()); router.refresh()
            }, `${vTitle(was.version)} is back — ${quote.number} is approved by the client again`)
          } }
        : { message: `${vTitle(version + 1)} started — ${vPhrase(version)} is kept in Version history` })
    })
  }
  const VIEW_WORD: Record<ItemsView, string> = { none: 'your own sections', category: 'Trade', room: 'Room', section: 'Print group' }   /* (REG-567) */
  const pickTemplate = (templateId: string) => {
    setPickerOpen(false)
    setPickedTpl(null)
    if (templateId === templateState.current?.id) return
    setTemplateBusy(true)
    void run('change the template', async () => {
      await orThrow(setQuoteTemplate(quote.id, templateId))   // (the close-out round 2026-10-31) a refusal says its rule, never "Template changed"
      const t = templateState.picker.templates.find((x) => x.id === templateId) ?? null
      setTemplateState((st) => ({ ...st, current: t ? { id: t.id, name: t.name, pinned: t.version, latest: t.version, note: '', design: t.design, defaults: t.defaults, deleted: false } : null }))
      setBannerKept(false); stamp(Date.now())
      // (REG-497) A grouped table on a template that groups another way: offer to regroup the way it prints.
      const regroupAsk = t ? (() => { const v = viewForTemplate(t.design); return v !== 'none' && lines.some((l) => l.kind === 'group') ? { view: v, label: `${t.name} prints by ${VIEW_WORD[v]}` } : null })() : null
      // (REG-538) On a Draft the template's Defaults can land too — asked, never silent; the regroup question follows it.
      if (t && status === 'Draft') setApplyTpl({ id: t.id, name: t.name, regroup: regroupAsk })
      else if (regroupAsk) setRegroup(regroupAsk)
    }, 'Template changed').finally(() => setTemplateBusy(false))
  }
  const closeApply = () => { const pending = applyTpl?.regroup ?? null; setApplyTpl(null); if (pending) setRegroup(pending) }
  const doApplyDefaults = () => {
    const tpl = applyTpl; closeApply(); if (!tpl) return
    setTemplateBusy(true)
    void run('apply the template’s defaults', async () => {
      await flushRef.current()
      const r = await orThrow(applyTemplateDefaults(quote.id, tpl.id))
      setGeneral((g) => ({ ...g, validUntil: r.validUntil ? inputDate(new Date(r.validUntil)) : '' }))
      const g2 = r.gradesJson !== undefined ? gradesOf({ gradesJson: r.gradesJson, kind: quote.kind }) : undefined   // (wave C — item 1) the template's "two grades on"
      if (g2 !== undefined) setGradesLive(g2 ? gradesJsonOf(g2) : null)
      setItemsSeed((sd) => ({ ...sd, items: r.items, pricing: { ...sd.pricing, gstEnabled: r.gstEnabled }, columnsJson: r.itemsColumns, view: r.itemsView as ItemsSeed['view'], ...(g2 !== undefined ? { grades: g2 } : {}) }))
      setPaymentsSeed((sd) => ({ ...sd, rows: r.payments }))
      setTermsSeed((sd) => ({ ...sd, html: r.termsHtml ?? '' })); setNotesSeed((sd) => ({ ...sd, html: r.notesHtml ?? '' }))
      setTexts({ terms: r.termsHtml ?? '', notes: r.notesHtml ?? '' })   // (pending modules S29)
      setSignatureSeed((sd) => ({ ...sd, required: r.signatureRequired }))
      setSeedNonce((n) => n + 1); stamp(r.updatedAt)
    }, `${possessive(tpl.name)} defaults applied`).finally(() => setTemplateBusy(false))
  }
  const doRegroup = (view: ItemsView) => {
    setRegroup(null)
    void run('regroup the items', async () => { await orThrow(updateItemsPrefs(quote.id, { itemsView: view })); setForceView({ key: view, nonce: Date.now() }) }, `Items grouped by ${VIEW_WORD[view]}`)
  }
  /* (REG-496) Edit template opens the template editor in this tab with this quote as its origin: Back returns here, Preview with is this quote, Publish can update it. */
  const editTemplate = () => {
    if (tplLock.locked) { tplLock.open(); return }
    const cur = templateState.current
    if (!cur) return
    void flushRef.current()
    const here = from ? withFrom(`/quotes/${quote.id}`, from) : `/quotes/${quote.id}`
    router.push(`/templates/${cur.id}?from=${encodeURIComponent(here)}&quote=${quote.id}`)
  }
  /* (REG-497) The client's pages from the editor's own state: the lines as the table holds them, General Info as typed, the schedule as it stands. */
  const clientData: DocData = useMemo(() => docDataFromRecords({
    quote: { ...quote, gradesJson: gradesLive, title: general.title, preparedBy: general.preparedBy, validUntil: general.validUntil ? parseInputDate(general.validUntil) : null, projectRef: general.projectRef || null, nric: general.nric || null, customerId: general.customerId || null, propertyType: general.propertyType || null, siteAddress: general.siteAddress || null, status,
      client2Name: general.client2Name.trim() || null, client2Nric: general.client2Nric.trim() || null },   // (S44Q — triage §12.8) the pane names the second client as typed, not after a reload
    lead: { name: lead.name, phone: lead.phone, email: lead.email, companyName: lead.companyName, companyUen: lead.companyUen, propertyType: lead.propertyType /* (S42 B-05) */, commercial: lead.commercial /* (UAT round 2026-11-02, row 655) the studio's word */ }, studio: studioDetails, members, items: lines, payments: scheduleRows, totalMinor: amountMinor, teamIds, signer: contract?.signer ?? null, variationOf: data.variation?.contractNumber ?? null, variationPaper: data.variation?.paper ?? null,   // (REG-632, contracts parity Q-09); (fix-D, D-08)
    remarks: general.remarks,   // (S44T — row 321) the pane prints the Remarks as typed
    countersign: data.countersignPaper ?? null,   // (UAT round 2026-11-01, rows 621 · 623) the studio's line as the client's paper prints it
  }), [quote, gradesLive, general, status, lead, studioDetails, members, lines, scheduleRows, amountMinor, teamIds, contract, data.variation?.contractNumber, data.variation?.paper, data.countersignPaper])
  /* The pane's design: the quote's template, else the studio default, else the first published, else the built-in client design — one chain for the aside and the tablet drawer. */
  const clientPaneDesign = templateState.current?.design ?? templateState.picker.templates.find((t) => t.isDefault)?.design ?? templateState.picker.templates[0]?.design ?? FALLBACK_CLIENT_DESIGN
  /* (REG-538) The pane's view: the quote's own client view over the design, with the editor's Terms / Notes switches on top — Preview draws the same. */
  const clientPaneView = useMemo(() => ({ ...parseClientView(quote.clientViewJson, clientViewFromDesign(clientPaneDesign)), terms: textVisible.terms, notes: textVisible.notes }), [quote.clientViewJson, clientPaneDesign, textVisible])
  const sendReadiness = useMemo(() => readiness(clientData, clientPaneDesign, clientPaneView), [clientData, clientPaneDesign, clientPaneView])   /* (REG-626) Preview's own rules */
  /* (SN — Yash's INV-115, REG-5084) where each section's own note stands on the paper the quote prints through — the print's own sections(), so
     the Items table's mark and the Section note's snackbars never say a note prints when it doesn't */
  const notePlaces = useMemo(() => sectionNotePlaces(clientPaneDesign, clientData, clientPaneView), [clientPaneDesign, clientData, clientPaneView])
  /* (Urban Home's sheet 2026-11-21 — UHD-154) …and each top section's picture, the same way */
  const picturePlaces = useMemo(() => sectionPicturePlaces(clientPaneDesign, clientData, clientPaneView), [clientPaneDesign, clientData, clientPaneView])
  /* (Dane UAT 6.11, g-sections-trade) The template the quote prints through (its own, else the studio default — Preview's chain) and how it
     files the lines: a label view means the quote's own sections never print, and the Items card says so. */
  const printView = viewForTemplate(clientPaneDesign)
  const printTemplate = templateState.current?.name ?? templateState.picker.templates.find((t) => t.isDefault)?.name ?? null
  const printsBy = printView !== 'none' && printTemplate ? { template: printTemplate, view: printView } : null
  const itemsHaveSections = lines.some((i) => i.kind === 'group')   // (the calm UI build, 4-02) the Template card's "Prints by trade" line, only once there are sections to speak of
  /* (UX audit Q1 · Q2 · Q11) Send — every path through the quote's one Send (components/quotes/send/use-quote-send.tsx), Preview's too. */
  /* (S44F — NB-02 (b)) A revision's message says what changed since the last version — in the client's words: no line hidden from them, no
     line's money unless the client view prints a price on every line, the schedule only while it prints */
  const sendChanges = useMemo(() => {
    if (version < 2) return null
    const kept = versions.find((v) => v.version === version - 1)
    const prev = kept ? snapshotState(kept.version, kept.snapshotJson) : null
    if (!prev) return null
    const cur = versionState(version, lines, scheduleRows, { ...livePricing, totalMinor: amountMinor, gradesJson: gradesLive, gradePick })   // (wave C — item 1)
    return summaryText(changeSummary(prev, cur, { client: { prices: clientPaneView.amounts === 'lines', schedule: clientPaneView.paymentSchedule } }), { limit: 6, r: usesRNames(quote.number, version, revisionMark) })
  }, [version, versions, lines, scheduleRows, livePricing, amountMinor, clientPaneView.amounts, clientPaneView.paymentSchedule, quote.number, revisionMark, gradesLive, gradePick])
  /* ── (UAT round 2026-11-01, item 7 — rows 618 · 651 and Urban Home's Q-B5; his call d) A second pair of eyes before sending: who approves this
     quote — the studio's rule and the lead's members (lib/quotes/approval-route.ts) — and what they look at (lib/quotes/send-checks.ts), at
     Send, in the bar for whoever approves it and in the Quote screen's sheet. The checks read the lines as this member may see them (cost
     sight); "markups changed from the trade's default" waits on item 6b's trade defaults (`tradeMarkups`, R6's landing fills it). ── */
  const approvalPlace: 'lead' | 'project' = data.variation?.projectId ? 'project' : 'lead'
  const approvalWhere = data.variation?.projectName ?? `${possessive(lead.name)} lead`
  const approvalRouteNow = useMemo(() => approvalRoute({ mode: rules.approver, senderId: me?.id ?? null, leadMemberIds: teamIds, members }), [rules.approver, me?.id, teamIds, members])
  const studioNames = useMemo(() => studioApproverNames(members, rules.backupApproverIds), [members, rules.backupApproverIds])   // (the pending calls build 2026-11-03, card p1-c2) every backup approver
  /* (Round 19, DOC-09 — REG-8085) who a quote sent for approval waits on: the member it went to, else the studio's approvers — the refusals' words say it */
  const waitsOn = record.approverId ? nameOf(record.approverId) : studioNames
  const sendCheckList = useMemo(() => sendChecks(lines, { typicalLines: linesOnTypical(lines, home) /* (Cut 9 2026-11-07 — Dane's Q-05) live with the rooms */, costs: data.costs, floorPct: rules.marginFloorPct, pricing: { ...livePricing, gstRule: quote.gstRule ?? null }, tradeMarkups: data.tradeMarkups /* (item 6b, the wave's landing) the studio's trade defaults — {} for a member who doesn't see costs */, trades,
    grades: liveGrades ? [gradeName(liveGrades, 1), gradeName(liveGrades, 2)] : null, pick: gradePick }), [lines, home, data.costs, rules.marginFloorPct, livePricing, quote.gstRule, data.tradeMarkups, trades, liveGrades, gradePick])   // (wave C — item 1) R7's checks read both grades
  const canApproveThis = mayApprove({ id: me?.id ?? null, approver: canApprove }, { status, approverId: record.approverId })
  /* (Round 19, ASK-C — REG-8076) who a waiting approval waits on, as the mark reads it */
  const waitsFor: ApprovalWho = canApproveThis ? 'you' : record.approverId ? nameOf(record.approverId) : null
  /* (the pending calls build 2026-11-03 — card c26, Dyel's 1.0 approval gate) Download as PDF, Export and Print wait for the quote's approval while the
     studio holds them (Settings › Quotes & pricing › Quote approval › Downloads) — for anyone who can't approve it; the server refuses the file too */
  const downloadHold = heldFromDownloads({ on: rules.holdDownloads, approval: quoteApproval }, { kind: quote.kind, status, approverId: record.approverId }, { id: me?.id ?? null, approver: canApprove })
    ? holdWords(holdWho({ kind: quote.kind, status, approverId: record.approverId }, approvalRouteNow, members)) : null
  /* Show lines: the hook, the bar and the sheet hold a stable door — the latest `showLines` (set once `reveal` exists, below) runs on a press */
  const showLinesRef = useRef<(c: SendCheck) => void>(() => {})
  const onShowLines = useCallback((c: SendCheck) => showLinesRef.current(c), [])
  const [checksSheet, setChecksSheet] = useState(false)   // the Quote screen's checks, for whoever approves it (≤1024)
  /* who checks it, as the Quote screen's Next line says it before it is sent (invented copy) — null: the studio's approvers, as always */
  const approverWords = quoteApproval !== 'required' || canApprove ? null
    : approvalRouteNow.kind === 'one' ? `${firstOf(approvalRouteNow.member.name)}, ${memberOnWords(approvalRouteNow.senderOnLead, approvalWhere)}, checks it`
    : approvalRouteNow.kind === 'manager' ? `${firstOf(approvalRouteNow.member.name)}, your manager, checks it`   // (card c25; invented copy)
    : approvalRouteNow.kind === 'pick' ? `a member on the ${approvalPlace} you pick checks it`
    : approvalRouteNow.kind === 'alone' ? `you’re alone on the ${approvalPlace}: approve it yourself after its checks, or send it to an Owner or an Admin,` : null
  const quoteSend = useQuoteSend({
    bannerMoves: true,   // (the sales demo 2026-11-30, Q14) the sent banner carries "Move to Quote Sent" — the snackbar leaves it
    approvalAsk: { route: approvalRouteNow, studioNames, where: approvalWhere, place: approvalPlace, checks: sendCheckList, onShowLines },
    changes: sendChanges,
    quote: { id: quote.id, number: quote.number, leadId: lead.id, version, confirmToken: quote.confirmToken }, status: status as QuoteStatus, lead: { name: lead.name, phone: lead.phone }, studioName: studio.name,
    approval: quoteApproval, canApprove, readiness: sendReadiness, flush: () => flushRef.current(),
    onShowIssue: (block) => selectTab(block.section === 'payments' ? 'payment' : block.section),
    onChange: (c) => { setStatus(c.status); stamp(c.updatedAt); setRecord((x) => ({ ...x, sentAt: x.sentAt ?? c.sentAt ?? null, clientSentAt: c.clientSentAt !== undefined ? c.clientSentAt ?? null : x.clientSentAt, ...(c.submittedAt ? { submittedBy: me?.id ?? null, submittedAt: c.submittedAt } : {}),
      ...(c.approval ? { approverId: c.approval.approverId, submitNote: c.approval.note, ...(c.approval.alone ? { approvedBy: me?.id ?? null } : {}) } : {}) })) },   // (item 7)
    contractFrom: from ? withFrom(`/quotes/${quote.id}`, from) : `/quotes/${quote.id}`,
    variation: data.variation ? { change: signedMoney(amountMinor) } : null,   // (Projects round 5)
  })
  /* (pending modules S02 — 1.0's live preview link) ⋮ › Share a view-only link: the client looks, live; nothing is sent or confirmed */
  const viewLinkUi = useViewLink({ waitsOn, quote: { id: quote.id, number: quote.number, kind: quote.kind, archivedAt: quote.archivedAt, viewToken: quote.viewToken }, status, lead: { name: lead.name, phone: lead.phone },
    studioName: studio.name, approval: quoteApproval, canApprove, flush: () => flushRef.current() })
  /* (simplify round 2, R2-A — S-21's *Send VO-n* in one press) `?send=confirm`, from Money's Needs you: Send ▾ › Send for confirmation opens as
     the page reveals (GHOST_MIN_MS, never under the ghost), through the menu's own press — the readiness check first — and only where the menu
     offers it (a quote waiting for approval, or one already confirmed, lands as it is). The flag is read once (a lazy initialiser): the address
     dropping it re-renders the page but never re-runs, so never cancels, the timer that opens the dialog. */
  const [landSend] = useState(() => sendOnArrival === 'confirm')
  const sendLatest = useRef(quoteSend)
  useEffect(() => { sendLatest.current = quoteSend })
  useEffect(() => {
    if (!landSend) return
    const t = window.setTimeout(() => { const qs = sendLatest.current; if (qs.canSend && qs.kind === 'client') qs.send('confirmation') }, GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landSend])
  useEffect(() => {
    if (!landSend) return
    const u = new URL(window.location.href); if (!u.searchParams.has('send')) return
    u.searchParams.delete('send'); router.replace(`${u.pathname}${u.search}`, { scroll: false })
  }, [landSend, router])
  const clientDesign = templateState.current?.design ?? null
  const clientColumns = useMemo(() => (clientDesign ? clientColumnsOf(clientDesign) : null), [clientDesign])
  const updateTemplate = () => {
    if (tplLock.locked) { tplLock.open(); return }
    setTemplateBusy(true)
    void run('update the template version', async () => {
      const r = await orThrow(updateQuoteTemplateVersion(quote.id))
      setTemplateState((st) => (st.current ? { ...st, current: { ...st.current, pinned: r.version } } : st)); stamp(Date.now())
      /* (REG-579) The version moved; the new defaults land only when the quote says so. */
      const cur = templateState.current
      if (cur) setApplyTpl({ id: cur.id, name: cur.name, regroup: null })
    }, `Quote moved to v${templateState.current?.latest ?? ''}`).finally(() => setTemplateBusy(false))
  }
  const saveAsTemplate = (name: string, opts: { includeText: boolean; includeSections: boolean }) => {
    setTemplateBusy(true)
    void (async () => {
      try {
        await flushRef.current()
        const id = await saveQuoteAsTemplate(quote.id, name, opts)
        setSaveAsOpen(false)
        /* (Dane UAT 6.26, g-snackbar) where it went, not its name — "{name} saved as a draft template" wrapped to three lines in the 344 snackbar */
        snackbar({ message: 'Saved as a draft in Settings › Templates › Quotes', actionLabel: 'Open', onAction: () => { router.push(`/templates/${id}?from=${encodeURIComponent(`/quotes/${quote.id}`)}&quote=${quote.id}`) } })
      } catch { fail('save the template') } finally { setTemplateBusy(false) }
    })()
  }
  /* (REG-465) Close returns where the editor was opened from — the Quotes tab, Tools › Quotes, a Qanvast-origin tab — the lead's tab when nothing says. */
  const backHref = from ?? (reviewOnly ? '/dashboard' : `/leads/${lead.id}/quotes`)   // (Cut 9 — G1) the lead's tab isn't theirs to open
  const close = () => router.push(backHref)
  /* (Yash's designs 2026-11-05, B2 — his "Already built 2") ⋮ › Archive: the lists' own action and rule (`archiveQuote`, REG-625 / sweep S1), what's
     typed saved first; the editor closes to where it was opened from and the words go with it (the editors and the shell keep their own snackbar
     hosts — `carrySnackbar`). Its Undo brings the quote back and the person back into it (`?unarchive=1`). Never on a variation order. */
  const archive = () => {
    if (data.variation && !declinedVo) return   // (Round 19, DOC-01) a declined order may be archived — the banner offers it
    void run('archive the quote', async () => {
      await flushRef.current()
      const r = await archiveQuote(quote.id)
      if (r && 'error' in r) return r
      carrySnackbar(backHref, 'Quote archived', { label: 'Undo', href: `/quotes/${quote.id}?unarchive=1${from ? `&from=${encodeURIComponent(from)}` : ''}` })
      router.push(backHref)
    })
  }
  const [landUnarchive] = useState(() => unarchive)
  useEffect(() => {
    if (!landUnarchive) return
    void run('restore the quote', () => archiveQuote(quote.id, true), 'Quote restored')
    const u = new URL(window.location.href); u.searchParams.delete('unarchive'); router.replace(`${u.pathname}${u.search}`, { scroll: false })
  }, [landUnarchive])   // eslint-disable-line react-hooks/exhaustive-deps -- once, on the arrival Archive's Undo carried
  /* (Yash's designs 2026-11-05, B15 — his INV-169) ⋮ › Open preview in a new window (the desk, with a mouse): the Preview in its own window
     (`?popout=1`, named per quote, so a second press brings it forward), kept live — after each write lands the editor says "saved" on
     the quote's channel and the window reads the quote again 600 ms later. Nothing but `{ type: 'saved' }` crosses the channel. Opened in the
     press itself (a window opened after a round trip is a blocked pop-up); what's typed is saved alongside. */
  const openPreviewWindow = () => {
    const w = window.open(`/quotes/${quote.id}/preview?popout=1`, `quote-preview-${quote.id}`, 'popup,width=900,height=1200')
    if (!w) { snackbar({ message: 'Couldn’t open the preview window — allow pop-ups for this site' }); return }
    void flushRef.current()
    w.focus()
  }
  const previewChannel = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(`quote-preview-${quote.id}`)
    previewChannel.current = ch
    return () => { ch.close(); previewChannel.current = null }
  }, [quote.id])
  const savedOnce = useRef(updatedAt)
  useEffect(() => { if (updatedAt === savedOnce.current) return; savedOnce.current = updatedAt; previewChannel.current?.postMessage({ type: 'saved' }) }, [updatedAt])

  const tabs = sections.filter((s) => !(data.variation && s.key === 'payment')).map((s) => ({ key: s.key, label: s.key === 'items' ? `Items · ${itemCount}` : s.key === 'files' ? `Files · ${fileCount}` : SECTION_LABELS[s.key] }))
  const titleOf = (k: SectionKey) => (k === 'items' ? `Items · ${itemCount}` : k === 'files' ? `Files · ${fileCount}` : SECTION_LABELS[k])
  const openOf = (k: SectionKey) => !(sections.find((s) => s.key === k)?.collapsed ?? true)
  /* (the simplify pass 2026-11-02, REG-4561) General info folded says what it holds, on one line — the client (and the second), the site, who
     prepared it, until when it holds, the template it prints with; cut with an ellipsis, said in full by the house Tooltip. Open, the form says it. */
  const generalNote = generalLine({ client: lead.name, client2: general.client2Name, site: general.siteAddress, preparedBy: nameOf(general.preparedBy),
    validUntil: general.validUntil ? ((d) => (d ? displayDateNear(d, clock) : fieldDateWords(general.validUntil)))(parseInputDate(general.validUntil)) : null, template: templateState.current ? templateState.current.name : 'the studio default' })   // the Template card's own words
  const generalFolded = mode === 'desk' && !openOf('general')
  const generalOpen = openOf('general')   // (REG-4564) the reveal's ghost draws the shape the page opens in
  /* A section something needs on screen: opened on the desk, its own screen on the move (P-02). */
  const reveal = (k: SectionKey) => { if (tabletDown) { if (openKey !== k && isSectionKey(k)) openSection(k) } else if (!openOf(k)) toggle(k) }
  /* (UAT round 2026-11-01, item 7) a check's Show lines: the Items section opens and the table shows only its lines, under the check's words */
  const showLines = (c: SendCheck) => { void flushRef.current(); selectTab('items'); setItemsCommand((x) => ({ kind: 'focus', ids: c.ids, n: (x?.n ?? 0) + 1, only: c.title })) }
  useEffect(() => { showLinesRef.current = showLines })
  const maison = useQuoteMaison({
    lines,
    onGoTo: (ids) => { reveal('items'); setItemsCommand((c) => ({ kind: 'focus', ids, n: (c?.n ?? 0) + 1 })) },
    onSetMarkup: (ids) => { reveal('items'); setItemsCommand((c) => ({ kind: 'setMarkup', ids, n: (c?.n ?? 0) + 1 })) },
    book: data.priceBook,   // (pending modules S12) the lines that match My Items — the review opens from the sheet
    costs: data.costs,   // (pending modules S41b-1) no cost or margin hint for a member who doesn't see costs
    onMatch: () => { reveal('items'); setItemsCommand((c) => ({ kind: 'match', ids: [], n: (c?.n ?? 0) + 1 })) },
    onCostTotals: () => { reveal('items'); setItemsCommand((c) => ({ kind: 'costTotals', ids: [], n: (c?.n ?? 0) + 1 })) },   // (Cut 8 — c1, Yash's INV-105) the review of the line-total costs
    locked: keepsItsLines(status) || reviewOnly,   // (the pending calls build 2026-11-03 — card c06) · (Cut 9 — G1)
  })

  const bodyOf = (k: SectionKey) => {
    if (k === 'general') return <GeneralInfo value={general} lead={lead} members={members} today={new Date(now)} onChange={changeGeneral} variation={!!data.variation} onProject={!!data.variation?.projectId} extra={<>{data.variation ? <VariationReasonField quoteId={quote.id} value={data.variation.reason ?? null} approved={status === 'Confirmed' || status === 'Signed'}  readOnly={reviewOnly} /> : null}
      {/* (P-02) on the move the template's newer version is offered where the template is — the General info screen (the desk keeps it under the tabs) */}
      {mode !== 'desk' && templateState.current && templateState.current.latest > templateState.current.pinned && !bannerKept && status === 'Draft' ? <TemplateUpdateBanner current={templateState.current} busy={templateBusy} onUpdate={updateTemplate} onKeep={() => setBannerKept(true)} /> : null}
      {/* (the restore 2026-10-31, R-189) a variation order carries its Template card again, as before the calm UI build's 4-52 */}
      <TemplateCard state={templateState} busy={templateBusy} locked={tplLock.locked} onChange={openPicker} onEdit={editTemplate} onSaveAs={openSaveAs} signed={keepsItsTemplate(status)} readOnly={reviewOnly}
                    printsBy={mode === 'desk' && printsBy ? { view: printsBy.view, sections: itemsHaveSections } : null} /></>} />   // (gaps build B, item 7) a VO’s reason for the change
    if (k === 'activity') return <ActivityBody events={activity} now={now} />
    return (
      <div className={styles.soon} role="status">
        <span className={styles.soonTitle}>{SECTION_LABELS[k]}</span>
        <span>Coming soon in OpenMaison 2.0</span>
      </div>
    )
  }
  // The status pill (1271:41470, first in the header's action row — REG-404, moved 2026-09-15): outlined "Draft ▾" → the
  // studio's lifecycle (quoteStatuses), the current one marked as the tab's status menu marks it (910:36673).
  const statusPill = (
    <span className={styles.anchor}>
      <Button variant="secondary" appearance="outlined" aria-haspopup="menu" aria-expanded={statusOpen} className={`${styles.pill} ${status === 'Sent for Approval' ? `${styles.pillWaiting} ${approvalTone.ink}` : ''}`}   /* (Round 19, ASK-C) the pill takes the waiting tone */
              {...(status === 'Sent for Approval' && !data.variation ? { iconStart: <Icon name="approval" size={16} weight={400} fill={waitsFor === 'you'} /> } : {})}   /* (Round 19, REG-8411) the pill carries the approval mark's glyph itself */
              iconEnd={<span className={styles.chev} data-open={statusOpen || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
              onPress={() => setStatusOpen((o) => !o)}>
        {data.variation ? variationLabel({ status, declinedAt: declinedVo ? 1 : null }) : status === 'Sent for Approval' ? approvalWords(waitsFor) : quoteStatusLabel(status)}{/* (Round 19, REG-8411) the state is said once: while it waits the pill reads the mark's words, the header's title row no longer repeats it · (fix-D, D-24) a variation order reads the Money tab's word for its state · (Round 19, DOC-01) Declined */}
      </Button>
      {/* (REG-728) A status list: the 240 width; "current" is the row's meta — the tab's mark (910:36673), so no Selected fill.
          (REG-590) "approvers only" on Approved while the studio asks for an approver. */}
      <Dropdown open={statusOpen} onClose={() => setStatusOpen(false)} align="left" width={MENU_WIDTH.wide} sheetTitle="Status">
        {steps.map((s) => {
          /* (REG-590) Approved is an approver's; (UX audit Q3) the client's statuses wait for an approver's OK — the row says so. */
          const approverOnly = s === 'Approved' && quoteApproval === 'required' && !canApproveThis   // (item 7) the member it was sent to may
          const waits = s !== status && !!statusBlock({ target: s, current: status, approval: quoteApproval, approver: canApprove, waitsOn })
          /* (REG-1066, F-07) a variation order's approval moves the contract: into or out of Confirmed is an Owner's or an Admin's, never on a
             completed project — the row says the rule; for them Confirmed opens Mark as approved by the client (when and how) */
          const voMove = !!data.variation && s !== status && isApprovedVariation(s) !== isApprovedVariation(status)
          const voWhy = voMove && data.variation ? data.variation.locked ?? (data.variation.marks ? null : MARK_RULE) : revertBlock({ target: s, current: status, variation: !!data.variation })   // (the sales demo 2026-11-30, Q4) a quote's agreed lines go back through Revise — the row says so
          const marksIt = voMove && !voWhy && isApprovedVariation(s)
          return (
            <DropdownItem key={s} role="menuitemradio" checked={s === status} selected={false} disabled={approverOnly || waits || !!voWhy} title={voWhy ?? undefined}
                          onSelect={() => { if (marksIt) { setStatusOpen(false); setMarking(true) } else changeStatus(s) }}
                          help={marksIt ? 'Mark as approved by the client' : undefined}
                          meta={s === status ? 'current' : approverOnly ? 'approvers only' : waits ? STATUS_BLOCK_META : undefined}>
              {data.variation ? variationLabel({ status: s }) : quoteStatusLabel(s)}
            </DropdownItem>
          )
        })}
      </Dropdown>
    </span>
  )

  /* (Projects round 5, F-06) A variation order has no payment schedule of its own — its money reaches the project's unsent invoices */
  const movable = sections.filter((s) => !isFixedSection(s.key) && !(data.variation && s.key === 'payment'))
  // The Items section's seed never changes for a mounted editor (its own state takes over from the first render).
  const [itemsSeed, setItemsSeed] = useState<ItemsSeed>(() => ({
    quoteId: quote.id, leadId: lead.id, number: quote.number, entityPeers: data.entityPeers, leadName: lead.name /* (Cut 8 — c5) Issued by's question */, items, priceBook, priceBookSections, bookFolders: { items: data.libraryFolders.bookItems, sections: data.libraryFolders.bookSections }, runsBook: data.runsBook, trades, units: data.units, tradeMarkups: data.tradeMarkups, billsProject: data.billsProject, tradeNotes: tradeNotesPlain(studioDetails.tradeNotes) /* (pending calls 2026-11-03, card c30) the Section note's hint reads the trade note's plain words */, tradeNotesRaw: studioDetails.tradeNotes ?? {} /* (SN — Yash's INV-115) …and Use the trade’s note takes it as written */, brandColors: kitColorMap(brand) /* (pending calls 2026-11-03, v1-hex) the seven and the studio's own, by name */, entities: studioDetails.entities.map((e, i) => ({ name: e.name, gstRegistered: i === 0 ? studio.gstRegistered : e.gstRegistered, retired: e.retired })), roundStep: rules.roundStep, studio, files, me,
    /* (S44O — call C3) the quote's GST rounding rides the totals' pricing, so the totals card counts GST as the paper does — the rule stamped when
       it went out (`quotes.gst_rule`), today's for a quote not yet sent. (The Items package may name it in `Pricing`; it travels as it is.) */
    pricing: Object.assign({ additionalDiscountMode: quote.additionalDiscountMode === 'amount' ? 'amount' as const : 'pct' as const, additionalDiscountValue: quote.additionalDiscountValue, gstEnabled: quote.gstEnabled, issuingEntity: quote.issuingEntity, discounts: parseDiscounts(quote.discountsJson) }, { gstRule: quote.gstRule ?? null },
      { totalRoundStep: quote.totalRoundStep ?? null, totalRoundMode: quote.totalRoundMode ?? null }),   // (the pending calls build 2026-11-03 — card p1-c13) the rounded grand total
    tradeVendors: parseTradeVendors(quote.tradeVendorsJson),   // (card v1-contractor-per-category) one vendor for a whole trade
    view: quote.itemsView, density: quote.itemsDensity, columnsJson: quote.itemsColumns, labelsJson: quote.itemsLabels,
    costs: data.costs,   // (pending modules S41b-1)
    /* (UAT round 2026-11-01, wave C — item 1) the quote's offer, its client's pick and who chose, the studio's rule */
    grades: gradesOf(quote), picked: pickOf(quote), pickedBy: quote.gradePickedBy ?? null, twoGrades: data.twoGrades,
    sourceNames: data.sourceNames ?? {}, bookPriceAt: data.bookPriceAt ?? {},   // (RBI2 — Yash's INV-119 · INV-112) where each line came from, when its book price moved
  }))
  const [paymentsSeed, setPaymentsSeed] = useState<PaymentsSeed>(() => {
    const a = scheduleAnchors({ estimatedStart: lead.estimatedStartDate, quoteCreated: quote.createdAt, propertyType: quote.propertyType ?? lead.propertyType })
    return { quoteId: quote.id, rows: payments, anchors: { start: a.start.getTime(), weeks: a.weeks }, splits: paymentSplits, folders: data.libraryFolders.payments,
      ask: data.paymentAsk, fallbackSplitId: templateState.current?.defaults.paymentPreset ?? null }   // (UAT round 2026-11-01, rows 554 · 642 · 414)
  })
  const [filesSeed] = useState<FilesSeed>(() => ({ quoteId: quote.id, leadId: lead.id, files: quoteFiles, leadFiles: files, visible: quote.filesVisible }))
  const [termsSeed, setTermsSeed] = useState<TextSeed>(() => ({ quoteId: quote.id, kind: 'terms', html: quote.termsHtml ?? '', visible: quote.termsVisible, templates: textTemplates.filter((t) => t.kind === 'terms'), folders: data.libraryFolders.texts }))
  const [notesSeed, setNotesSeed] = useState<TextSeed>(() => ({ quoteId: quote.id, kind: 'notes', html: quote.notesHtml ?? '', visible: quote.notesVisible, templates: textTemplates.filter((t) => t.kind === 'notes'), folders: data.libraryFolders.texts }))
  // What a template's tokens and Write with AI resolve to — the quote's records (REG-403 / REG-420), live where the editor changes them.
  /* (S44Q, row 311) the studio's two tokens land as live fields ({studio_name} · {studio_phone}): the print names the quote's issuing entity */
  const tokens: TokenValues = useMemo(() => quoteTokenValues({
    client: lead.name, studio: studio.name, studioPhone: studio.phone,
    member: members.find((m) => m.id === general.preparedBy)?.name ?? me?.name ?? '',
  }), [lead.name, studio.name, studio.phone, members, general.preparedBy, me])
  const textContext: TextContext = useMemo(() => {
    const counted = countedLines(flattenItems(lines))
    const works: string[] = []
    for (const l of counted) { const w = (l.section ?? l.category ?? 'Works').trim() || 'Works'; if (!works.some((x) => x.toLowerCase() === w.toLowerCase())) works.push(w) }
    return {
      studio: LIVE_STUDIO_TOKENS.studio, client: lead.name, member: tokens.member, number: quote.number,   // (S44Q, row 311) "Write from this quote" names the quote's entity, live
      propertyType: general.propertyType || null, siteAddress: general.siteAddress || null,
      validUntil: general.validUntil ? parseInputDate(general.validUntil) : null, createdAt: quote.createdAt,
      totalMinor: amountMinor, gstEnabled: gstOn, gstPct: quoteGstRate(counted, studio.gstPct), works, itemCount: counted.length,   // (S44Q, row 256) the quote's rate, not its first line's
      schedule: toRows(scheduleRows), start: new Date(paymentsSeed.anchors.start), weeks: paymentsSeed.anchors.weeks,
    }
  }, [lines, studio.gstPct, lead.name, tokens.member, quote.number, quote.createdAt, general.propertyType, general.siteAddress, general.validUntil, amountMinor, scheduleRows, paymentsSeed.anchors.start, paymentsSeed.anchors.weeks, gstOn])
  /* (pending modules S29) Maison AI's writing suggestions for the Terms and Notes — each opens that section's proposal (it opens a folded section) */
  const textTemplates2 = useMemo(() => ({ terms: termsSeed.templates, notes: notesSeed.templates }), [termsSeed.templates, notesSeed.templates])
  const textMaison = useTextMaison({ texts, visible: textVisible, context: textContext, templates: textTemplates2, tokens,
    onWrite: (kind: TextKind, action: WritingAction) => { reveal(kind); setWriteCmd((c) => ({ ...c, [kind]: { action, n: (c[kind]?.n ?? 0) + 1 } })) } })
  const signer = members.find((m) => m.id === quote.preparedBy) ?? null
  const [signatureSeed, setSignatureSeed] = useState<SignatureSeed>(() => ({
    quoteId: quote.id, required: quote.clientSignatureRequired, memberName: (reviewOnly ? signer : me)?.name ?? '', studioName: studio.name, clientName: lead.name, nric: quote.nric,
    signature: memberSignatureOf(reviewOnly ? signer : me),   // (Dane UAT 6.23) drawn, typed or uploaded · (Cut 9 — G1) whoever prepared it, for a member reading it to answer it
    consent: me?.signatureConsent ?? null,   // (pending modules S03) whether it goes on their documents
  }))
  /* (UX audit Q10) On a revision the Items table tints what changed since the kept version — live, as the lines change. */
  /* (UAT round 2026-11-01, wave A — item 5, row 570) …and every revision's marks, from every kept version, in the names the quote's number uses */
  const kept = useMemo(() => keptSteps(versions), [versions])
  /* (item 5) the template marks changes with revision numbers: a revision's words print in its key — Revise and Version History say so */
  const keyedRevisions = changeMarkOf(templateState.current?.design.blocks.find((b): b is ItemsBlock => b.kind === 'items' && !b.hidden)) === 'numbers'
  const lineChangeMap = useMemo(() => lineChanges(kept, lines, version, usesRNames(quote.number, version, revisionMark), liveGrades ? [gradeName(liveGrades, 1), gradeName(liveGrades, 2)] : null), [kept, lines, version, quote.number, revisionMark, liveGrades])   // (wave C — item 1) the words name the grade
  const stripExpanded = useStripExpanded()   // the Items bulk bar centres on the section column, not the viewport (quote-editor.module.css)

  /* (REG-518) The picker's selection lives here; the dialog footer acts on it. */
  const [pickedTpl, setPickedTpl] = useState<string | null>(null)
  const pickerSel = defaultPick(templateState.picker, pickedTpl, templateState.current?.id ?? null)

  /* ── (Quotes on the move, P-01 · P-02 · Q-07) what the Quote screen and the section list read — from the editor's own live state ── */
  const here = from ? withFrom(`/quotes/${quote.id}`, from) : `/quotes/${quote.id}`
  const validUntilDate = general.validUntil ? parseInputDate(general.validUntil) : null
  const validityEnded = validUntilDate && validityPassed({ status, validUntil: validUntilDate }, clock) ? displayDate(validUntilDate) : null
  const openedSince = (() => { const seen = viewedSince({ status, sentAt: record.sentAt ? new Date(record.sentAt) : null, clientSentAt: record.clientSentAt ? new Date(record.clientSentAt) : null, clientLastViewedAt: quote.clientLastViewedAt }); return seen ? { at: seen.getTime(), count: quote.clientViewCount } : null })()
  const changesAsked = status === 'Draft' && record.reviewNote && record.reviewedAt && (!record.submittedAt || record.reviewedAt > record.submittedAt) && !changesDismissed ? { by: nameOf(record.reviewedBy), at: record.reviewedAt, note: record.reviewNote } : null
  const next = useMemo(() => nextStep({
    status, variation: !!data.variation, version, r: usesRNames(quote.number, version), approval: quoteApproval, canApprove: canApproveThis, clientFirst, validityEnded, opened: openedSince,
    checker: approverWords, checks: sendCheckList.toLook,   // (UAT round 2026-11-01, item 7)
    at: status === 'Sent to Client' ? record.clientSentAt ?? record.sentAt : status === 'Confirmed' ? record.confirmedAt : status === 'Signed' ? quote.signedAt?.getTime() ?? record.confirmedAt ?? null : null,
    waiting: status === 'Sent for Approval' ? { by: nameOf(record.submittedBy), at: record.submittedAt ?? record.sentAt, to: record.approverId && record.approverId !== me?.id ? nameOf(record.approverId) : null, toMe: !!record.approverId && record.approverId === me?.id, note: record.submitNote } : null,
    startsVo: !!variationRow,
    changes: changesAsked, confirmedBy: record.confirmedBy, markedBy: record.confirmedVia === 'marked' ? nameOf(record.confirmedMarkedBy) ?? 'the studio' : null,
    contract: contract ? { title: contract.title, status: contract.status } : null, leadStage: lead.stage,
    signedTotal: status === 'Signed' && !data.variation && movedSinceSigning({ amountMinor, signedAmountMinor: quote.signedAmountMinor }) ? money2(quote.signedAmountMinor!) : null,
    closed: data.linkClosed ?? null,   // (UAT round 2026-11-01, rows 514 · 515)
    countersign: cs?.waiting ? { at: cs.client.at, word: cs.client.word } : null,   // (UAT round 2026-11-01, rows 621 · 623)
  }, clock), [cs, approverWords, sendCheckList.toLook, data.linkClosed, status, data.variation, variationRow, version, quote.number, quoteApproval, canApproveThis, clientFirst, validityEnded, openedSince?.at, openedSince?.count, record, quote.signedAt, quote.signedAmountMinor, changesAsked?.by, changesAsked?.at, changesAsked?.note, contract, lead.stage, amountMinor, clock])   // eslint-disable-line react-hooks/exhaustive-deps -- nameOf reads members, which never change on a mounted editor
  /* the document as the client reads it, from the live client view (REG-497's data, the print's own sections) */
  const reading = useMemo(() => readingSections(clientPaneDesign, clientData, clientPaneView), [clientPaneDesign, clientData, clientPaneView])
  const lineCount = useMemo(() => countedLines(flattenItems(lines)).filter((l) => l.kind === 'item').length, [lines])
  const payRows = useMemo(() => toRows(scheduleRows), [scheduleRows])
  const payAmounts = useMemo(() => paymentAmounts(payRows, amountMinor), [payRows, amountMinor])
  const scheduleWord = splitWord(payRows).split('/').join(' / ')
  const folds: ScreenFolds = {
    payments: data.variation ? null : payRows.map((r, i) => ({ name: r.name, description: r.description, share: isFixedRow(r, i) ? money2(r.fixedMinor!) : pct(r.pct), amount: money2(payAmounts[i] ?? 0), due: r.dueAt ? displayDateLong(r.dueAt) : r.dueKind === 'approval' ? 'On approval' : null })),
    scheduleWord,
    files: { count: fileCount, names: filesSeed.files.map((f) => f.name) },
    terms: { text: htmlToPlain(texts.terms).trim(), visible: textVisible.terms },
    notes: { text: htmlToPlain(texts.notes).trim(), visible: textVisible.notes },
    signature: { member: (reviewOnly ? signer : me)?.name ?? 'You', studio: studio.name, client: lead.name, required: signatureSeed.required },   // (Cut 9 — G1) whoever prepared it, for a member reading it to answer it
    comments: comments.length, activity, activityNow: now,   // (activity by date 2026-10-24) the trail's days read from the server's time
  }
  const templateName = templateState.current?.name ?? templateState.picker.templates.find((t) => t.isDefault)?.name ?? null
  const sectionRows: SectionRow[] = sections.filter((s) => s.key !== 'activity' && !(data.variation && s.key === 'payment')).map((s) => {
    const k = s.key
    const summary = k === 'general' ? [general.title || quote.number, validUntilDate ? `valid until ${displayDateNear(validUntilDate, clock)}` : 'no valid-until date', templateName ?? 'Studio default'].join(' · ')
      : k === 'areas' ? (home.rooms.length ? homeLine(home.rooms) : 'No rooms yet')   // (wave B — item 2)
      : k === 'items' ? (() => { const n = lines.filter((l) => l.kind === 'group' && !l.parentId).length; return `S$${money(amountMinor)} · ${n ? `${n} ${n === 1 ? 'section' : 'sections'}` : 'no sections'}` })()   // the drawn screen's round figure; the hero keeps the document's cents
      : k === 'payment' ? `${scheduleWord}${payAsk.ask?.status === 'pending' ? ' · change asked' : paymentsLocked ? ' · locked' : ''}`
      : k === 'files' ? (fileCount ? `${fileCount} ${fileCount === 1 ? 'file' : 'files'} attached` : 'None attached')
      : k === 'terms' || k === 'notes' ? (() => { const t = firstLine(folds[k].text); return `${t || 'Empty'} · ${folds[k].visible ? 'shown on the print' : 'not printed'}` })()
      : `${(reviewOnly ? signer : me)?.name ?? 'You'} · ${signatureSeed.required ? 'client signs online' : 'no client signature'}`
    return { key: k, label: SCREEN_LABELS[k], count: k === 'items' ? itemCount : k === 'files' ? fileCount : null, summary }
  })
  /* the open section's screen: its bar's words (Items: "16 lines · S$49,838") and the way back to the list */
  const openScreen: SectionScreen | null = useMemo(() => (shownKey ? { onBack: backToList, title: SCREEN_LABELS[shownKey], subtitle: shownKey === 'items' ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · S$${money(amountMinor)}` : shownKey === 'areas' && home.rooms.length ? homeLine(home.rooms).replace(/ · floor [\d.,]+ m² ·/, ' · floor') : undefined } : null), [shownKey, backToList, itemCount, amountMinor, home.rooms])   // (wave B — item 2) the drawing's "6 rooms · floor 776.08 ft²"
  /* (Q-07) the foot's one primary, by state; Send and Send for signature are the quote's own Send button */
  const [remindOpen, setRemindOpen] = useState(false)
  const onPrimary = (p: NextPrimary) => {
    if (p === 'approve') { if (sendCheckList.toLook) setChecksSheet(true); else approve(); return }   // (item 7) the checks first, as a sheet
    if (p === 'countersign') { setCsOpen(true); return }   // (rows 621 · 623)
    if (p === 'remind') { void flushRef.current(); setRemindOpen(true); return }
    if (p === 'contract' && contract) { void flushRef.current(); router.push(withFrom(`/contracts/${contract.id}`, here)); return }
    if (p === 'won') { void flushRef.current(); router.push(moveStageHref(lead.id, 'won', { quote: quote.id })); return }
    if (p === 'revise') onMenu('revise')
  }
  const onScreenMenu = (a: ScreenMenuAction) => {
    if (a === 'changeTemplate') { openTemplates(); return }
    if (a === 'editTemplate') { editTemplate(); return }
    if (a === 'requestChanges') { setChangesOpen(true); return }
    if (a === 'edit') { openEdit(); return }   // (Round 19, DOC-08) the approver's Edit lives in the ⋮
    onMenu(a)
  }
  const sendRemind = ({ name, phone, message }: { name: string; phone: string; message: string }) => {
    setRemindOpen(false)
    window.open(`https://wa.me/65${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
    snackbar({ message: `Reminder sent to ${name} on WhatsApp` })
  }
  const screenOf = (k: SectionKey) => (shownKey === k ? openScreen : null)
  const kitDoor = kitColorDoorFor(me?.role, `/quotes/${quote.id}`)   // (pending calls 2026-11-03, v1-hex)

  return (
    /* (pending calls 2026-11-03 — card v1-hex) every kit colour menu on the quote (a line's Highlight ›, Words on this line) ends with the door to
       the kit's Colours — an Owner's or an Admin's; anyone else reads the rule in the row */
    <KitColorDoorContext.Provider value={kitDoor}>
    <PageReveal skeleton={<EditorSkeleton general={generalOpen ? 'open' : 'folded'} />}>   {/* (REG-4564) the reveal knows how this quote opens */}
      <div className={styles.page} data-testid="quote-editor" data-review={reviewOnly ? '' : undefined} data-strip={stripExpanded ? 'expanded' : 'collapsed'} data-shell={mode === 'desk' ? undefined : split ? 'split' : 'phone'} data-mode={mode}>
        {mode === 'desk' ? (
          <>
            <EditorHeader
              deleteBlock={deleteWhy} editTemplate={!!templateState.current && !templateState.current.deleted}
              lead={lead} quoteId={quote.id} title={general.title} number={quote.number} version={version} status={status} siblings={siblings}
              savedLabel={savedLabel(updatedAt, clock)} saveState={saveState} saveWords={saveWords}   /* (Yash's designs 2026-11-05, B1) · (Cut 8 — rbh2) 'Not saved — <the rule>' */
              renameBlock={lockRule}   /* (B14) the title is one of the details the client agreed */
              review={reviewOnly}   /* (Cut 9 — G1) */
              declined={declinedVo} variationRow={variationRow} reviseHelp={reviseHelp}   /* (Round 19) */
              canSend={quoteSend.canSend} sendQuiet={(offersQuoteSent(lead.stage, status) || offersWon) && !reviewOnly} sendKind={quoteSend.kind} sendHint={quoteSend.hint} statusSlot={cs?.waiting ? <>{statusPill}<ToCountersignChip waitsOn={cs.mine ? null : cs.rule.who === 'preparer' && cs.preparerName ? cs.preparerName : 'an Owner or an Admin'} /></> : statusPill}
              onSwitch={(id) => router.push(withFrom(`/quotes/${id}`, from))}
              onSend={quoteSend.send} onMenu={onMenu} onClose={close}
              clientViewOn={clientView} onClientView={() => setClientView((o) => !o)}
              contract={contract} contractHref={contract ? withFrom(`/contracts/${contract.id}`, here) : undefined}
              variation={data.variation ?? null} from={from} viewLink={viewLinkUi.offered} downloadHold={downloadHold}
            />
            {data.variation ? <VariationBar v={data.variation} changeMinor={amountMinor} status={status} quoteId={quote.id} first={clientFirst} /> : null}
            <EditorTabs items={tabs} active={active} onSelect={selectTab} className={styles.stickyTabs} />
            {/* (REG-579) Only a Draft is offered the newer version — a sent quote keeps the version it was sent with; its card still says "v1 · v2 published". */}
            {templateState.current && templateState.current.latest > templateState.current.pinned && !bannerKept && status === 'Draft' ? (
              <TemplateUpdateBanner current={templateState.current} busy={templateBusy} onUpdate={updateTemplate} onKeep={() => setBannerKept(true)} />
            ) : null}
            {/* (REG-624, parity Q-22) Waiting for approval — or sent back with a note, until the next send. */}
            <ApprovalBar canApprove={canApproveThis} now={clock} busy={approvalBusy} onApprove={approve} onRequestChanges={() => setChangesOpen(true)} onDismiss={() => setChangesDismissed(true)}
                         waiting={status === 'Sent for Approval' ? { by: nameOf(record.submittedBy), at: record.submittedAt ?? record.sentAt, to: record.approverId && record.approverId !== me?.id ? nameOf(record.approverId) : null, toMe: !!record.approverId && record.approverId === me?.id, note: record.submitNote } : null}
                         changes={changesAsked} checks={sendCheckList} onShowLines={onShowLines} />   {/* (UAT round 2026-11-01, item 7) who it was sent to, their note, the checks */}
            {/* (UAT round 2026-11-01, rows 554 · 642) an ask to change the locked payment schedule waits — or its answer, for whoever asked */}
            <PaymentAskBar quoteId={quote.id} seed={data.paymentAsk} now={clock} onReview={() => selectTab('payment')} />
            {/* (UAT round 2026-11-01, rows 621 · 623) the client signed first — Countersign; once done, who and when */}
            {cs ? <CountersignBar view={cs} noun={data.variation ? 'variation order' : 'quote'} onCountersign={() => setCsOpen(true)} /> : null}
            {/* (REG-624, parity Q-04) No hard lock: a quote the client has says so and offers Revise. */}
            {declinedVo ? <DeclinedBanner by={quote.declinedBy ?? null} at={quote.declinedAt!.getTime()} note={quote.declinedNote ?? null} now={clock} onRevise={pressRevise} /> : null}
            {!declinedVo && (status === 'Sent to Client' || status === 'Confirmed' || status === 'Signed') ? (
              <SentBanner status={status} version={version} r={usesRNames(quote.number, version, revisionMark)} now={clock} closed={data.linkClosed ?? null} confirmedBy={record.confirmedBy} markedBy={record.confirmedVia === 'marked' ? nameOf(record.confirmedMarkedBy) ?? 'the studio' : null} variation={!!data.variation} onRevise={pressRevise} client={lead.name}
                          onMove={offersQuoteSent(lead.stage, status) ? () => { void flushRef.current(); router.push(moveStageHref(lead.id, 'quote-sent', { quote: quote.id })) } : null}
                          validityEnded={validityEnded}
                          at={status === 'Sent to Client' ? record.clientSentAt ?? record.sentAt : status === 'Confirmed' ? record.confirmedAt : status === 'Signed' ? quote.signedAt?.getTime() ?? record.confirmedAt : null}
                          onVariation={variationRow ? () => onMenu('variation') : null}   /* (Round 19, ASK-E) */
                          onWon={offersWon ? () => { void flushRef.current(); router.push(moveStageHref(lead.id, 'won', { quote: quote.id })) } : null}   /* (Round 19, DOC-23) */
                          opened={openedSince}   /* (pending modules S04) */
                          signedTotal={status === 'Signed' && !data.variation && movedSinceSigning({ amountMinor, signedAmountMinor: quote.signedAmountMinor }) ? money2(quote.signedAmountMinor!) : null} />
            ) : null}
          </>
        ) : (
          <>
            {/* (Quotes on the move, P-01) the Quote screen — read first; the list and the section screens layer over it while editing */}
            <QuoteScreen inert={editing} review={reviewOnly} now={clock}
                         number={quote.number} title={general.title} version={version} status={status} variation={data.variation ? { projectName: data.variation.projectName } : null}
                         client={{ name: lead.name, phone: lead.phone, company: lead.propertyType === 'Commercial' ? lead.companyName ?? null : null, first: clientFirst }}
                         statusSlot={reviewOnly ? (status === 'Sent for Approval' && !data.variation ? <ApprovalMark who={waitsFor} /> : <MetaChip>{data.variation ? variationLabel({ status }) : quoteStatusLabel(status)}</MetaChip>) : cs?.waiting ? <>{statusPill}<ToCountersignChip /></> : statusPill} templateName={templateName}
                         contract={contract && !reviewOnly ? { href: withFrom(`/contracts/${contract.id}`, here), title: contract.title, status: contract.status } : null}
                         amountText={data.variation ? signedMoney(amountMinor) : liveGrades && !gradePick && amount2Live !== null ? `${gradeName(liveGrades, 1)} ${money2(amountMinor)} · ${gradeName(liveGrades, 2)} ${money2(amount2Live)}` : money2(amountMinor)} lineCount={lineCount} validUntil={validUntilDate}
                         gst={{ on: gstOn, pct: quoteGstRate(countedLines(flattenItems(lines)), studio.gstPct) }}
                         next={next} onPrimary={onPrimary}
                         primarySlot={<SendButton kind={quoteSend.kind} canSend={quoteSend.canSend} hint={quoteSend.hint} status={status} onSend={quoteSend.send} variation={!!data.variation} side="up" align="right" />}
                         onEdit={openEdit} onBack={close} backLabel={backLabel(from, { leadName: lead.name, fallback: reviewOnly ? 'Back to the Dashboard' : `Back to ${lead.name}` })}
                         onMenu={onScreenMenu}
                         menu={{ variation: variationRow, reviseHelp, canApprove: canApproveThis, waitingApproval: status === 'Sent for Approval', deleteBlock: deleteWhy, renameBlock: lockRule /* (B14) */, viewLink: viewLinkUi.offered, tplLocked: tplLock.locked, xrayLocked: xrayLock.locked, hasTemplate: !!templateState.current, templateDeleted: !!templateState.current?.deleted, keepsTemplate: keepsItsTemplate(status), held: downloadHold }}
                         reading={reading} onAsPrinted={() => { void flushRef.current(); router.push(withFrom(`/quotes/${quote.id}/preview?paper=1`, from)) }}
                         folds={folds} onComments={() => setCommentsView({ open: true, focus: null })} totalMinor={amountMinor} total2Minor={liveGrades && !gradePick && amount2Live !== null ? amount2Live : undefined} />
            {/* (P-02 · Q-02) Edit is the section list, every time; a landscape tablet keeps it as the left pane */}
            {editing ? <SectionList title={reviewOnly ? 'Quote details' : undefined} rows={sectionRows} number={quote.number} savedLabel={saveWords ?? savedLabel(updatedAt, clock)} current={shownKey} onOpen={openSection} onDone={doneEditing} pane={split} inert={mode === 'section' && !split} /> : null}
          </>
        )}
        {/* (UAT round 2026-11-01, item 7) the Quote screen's checks for whoever approves it — Request changes · Approve in its foot */}
        <ChecksSheet open={checksSheet && mode !== 'desk'} onClose={() => setChecksSheet(false)} checks={sendCheckList} busy={approvalBusy} onShowLines={onShowLines}
                     sentence={`${nameOf(record.submittedBy) ?? 'A designer'} sent this ${data.variation ? 'variation order' : 'quote'}${record.approverId === me?.id ? ' to you' : ''} for approval.`}
                     onApprove={() => { setChecksSheet(false); approve() }} onRequestChanges={() => { setChecksSheet(false); setChangesOpen(true) }} />
        <NoteDialog open={changesOpen} title="Request changes" label="What should change?" help={`Goes back to ${nameOf(record.submittedBy) ?? 'whoever sent it'} at the top of the quote; the quote returns to Draft.`} action="Send back"
                    busy={approvalBusy} required maxLength={300} onClose={() => setChangesOpen(false)} onSubmit={requestChanges} />
        <QuoteLockContext.Provider value={lineLock}>   {/* (the pending calls build 2026-11-03 — card c06) a confirmed or signed quote's lines, Terms and Notes read only */}
        <WriteTrackContext.Provider value={tracker}>   {/* (Yash's designs 2026-11-05, B1) the sections' writes reach the header's "Saving…" */}
        <div className={styles.body}>
          <div ref={mainRef} className={styles.main}>
            {/* (P-02) every section stays mounted and live on every width; on the move its host shows it only as the open screen */}
            <SectionHost screen={screenOf('general')}>
              <SectionCard id="section-general" title={titleOf('general')} open={openOf('general')} onToggle={() => toggle('general')}
                           note={generalFolded && generalNote ? generalNote : undefined} noteFull={generalFolded && generalNote ? generalNote : undefined}>   {/* (REG-4561) */}
                {bodyOf('general')}
              </SectionCard>
            </SectionHost>
            {/* (UAT round 2026-11-01, wave B — item 2) Home & areas — the home's rooms, kept on the lead, right after General info */}
            <SectionHost screen={screenOf('areas')}>
              {reviewOnly ? <AreasRead home={home} open={openOf('areas')} onToggle={() => toggle('areas')} /> : <AreasCard quoteId={quote.id} leadId={lead.id} leadName={lead.name} propertyType={general.propertyType || lead.propertyType} files={files} home={home} setHome={setHome} follows={status === 'Draft'} locked={keepsItsLines(status)} open={openOf('areas')} onToggle={() => toggle('areas')} lines={lines}
                         onReload={() => setItemsCommand((c) => ({ kind: 'reload', ids: [], n: (c?.n ?? 0) + 1 }))}
                         onShowLines={(ids, label) => { void flushRef.current(); selectTab('items'); setItemsCommand((x) => ({ kind: 'focus', ids, n: (x?.n ?? 0) + 1, only: label })) }} />}
            </SectionHost>
            <SectionHost screen={screenOf('items')}>
            <HomeAreasContext.Provider value={areasCtx}>
            <VariationContext.Provider value={!!data.variation}><BlankQtyContext.Provider value={rules.newLineQty === 'blank'}>   {/* (UAT round 2026-11-01, row 494) */}
            <ItemsCard key={`items-${seedNonce}`} exportHold={downloadHold} seed={itemsSeed} open={openOf('items')} onToggle={() => toggle('items')} exportTick={exportTick}
                       onSaved={(t, _amount) => stamp(t)} onOpenAi={() => setAiOpen(true)} onCount={setItemCount} command={itemsCommand}
                       onTotal={setAmountMinor} onLines={setLines} onPricing={(p) => { setGstOn(p.gstEnabled); setLivePricing(p) }} clientColumns={clientColumns} forceView={forceView} bookTick={bookTick} propertyType={general.propertyType || null}
                       commentCounts={commentCounts} onOpenComments={(itemId) => setCommentsView({ open: true, focus: itemId })} changes={lineChangeMap}
                       printsBy={printsBy} notePlaces={notePlaces} picturePlaces={picturePlaces} onChangeTemplate={keepsItsTemplate(status) || reviewOnly ? undefined : openPicker} onPreview={() => onMenu('preview')}
                       onGrades={(g) => setGradesLive(g ? gradesJsonOf(g) : null)} />
            </BlankQtyContext.Provider></VariationContext.Provider>
            </HomeAreasContext.Provider>
            </SectionHost>
            <Reorder.Group as="div" axis="y" values={movable.map((s) => s.key)} onReorder={reorder} className={styles.group}>
              {movable.map((s) => (
                <SectionHost key={s.key} screen={screenOf(s.key)}>
                <MovableSection fixed={reviewOnly} section={s} title={titleOf(s.key)} onToggle={() => toggle(s.key)}
                                onDrop={() => persistSections(sectionsRef.current)}
                                render={s.key === 'payment' ? (onHandle) => (
                                  <PaymentsCard key={`pay-${seedNonce}`} seed={paymentsSeed} open={!s.collapsed} onToggle={() => toggle('payment')} onHandlePointerDown={onHandle}
                                                totalMinor={amountMinor} netMinor={netMinor} askSeed={data.paymentAsk} today={new Date(now)} onSaved={stamp} onRows={setScheduleRows} locked={paymentsLocked}
                                                grades={liveGrades && !gradePick && amount2Live !== null ? { names: liveGrades.names, total2Minor: amount2Live } : null} />
                                ) : s.key === 'files' ? (onHandle) => (
                                  <FilesCard seed={filesSeed} open={!s.collapsed} onToggle={() => toggle('files')} onHandlePointerDown={onHandle} onSaved={stamp} onCount={setFileCount} />
                                ) : s.key === 'terms' || s.key === 'notes' ? (onHandle) => (
                                  <TextCard key={`${s.key}-${seedNonce}`} seed={s.key === 'terms' ? termsSeed : notesSeed} open={!s.collapsed} onToggle={() => toggle(s.key)} onHandlePointerDown={onHandle} onSaved={stamp} tokens={tokens} context={textContext}
                                            onVisible={(v) => setTextVisible((x) => ({ ...x, [s.key]: v }))}
                                            onHtml={(h) => setTexts((x) => ({ ...x, [s.key]: h }))} command={writeCmd[s.key as TextKind]} />
                                ) : s.key === 'signature' ? (onHandle) => (
                                  <SignatureCard key={`sig-${seedNonce}`} seed={signatureSeed} open={!s.collapsed} onToggle={() => toggle('signature')} onHandlePointerDown={onHandle} onSaved={stamp} nric={general.nric} />
                                ) : undefined}>
                  {bodyOf(s.key)}
                </MovableSection>
                </SectionHost>
              ))}
            </Reorder.Group>
            <SectionHost screen={null}>
              <SectionCard id="section-activity" title={titleOf('activity')} open={openOf('activity')} onToggle={() => toggle('activity')}>
                {bodyOf('activity')}
              </SectionCard>
            </SectionHost>
          </div>
          {mode === 'desk' && clientView ? (
            <aside className={styles.clientPane} aria-label="Client view">
              <ClientViewPane data={clientData} design={clientPaneDesign} brand={brand} view={clientPaneView}
                              templateName={templateState.current?.name ?? 'Studio default'} version={templateState.current?.pinned ?? null} onOpenPreview={() => onMenu('preview')} onClose={() => setClientView(false)} signed={keepsItsClientView(status)} />   {/* (the restore 2026-10-31) a signed quote keeps what the client signed */}
            </aside>
          ) : null}
          {mode === 'desk' && !reviewOnly ? <CreateStrip onOpen={(link) => { if (link === 'ai') setAiOpen(true); else if (link === 'templates') openTemplates(); else if (lineLock) snackbar({ message: lockAsk(lineLock, 'to add a line') }); else { if (!openOf('items')) toggle('items'); setBookTick((t) => t + 1) } }} /> : null}   {/* (card c06) a confirmed or signed quote takes no new lines */}
        </div>
        </WriteTrackContext.Provider>
        </QuoteLockContext.Provider>
        {/* (Q-07) Remind — a nudge on WhatsApp with the same confirmation link; nothing changes on the quote */}
        <SendContractDialog open={remindOpen} onClose={() => setRemindOpen(false)} link={confirmLink(confirmKeyOf(quote))} defaults={{ name: lead.name, phone: lead.phone }}
                            title="Send a reminder" subtitle={`A nudge on WhatsApp with the same link — the ${data.variation ? 'variation order' : 'quote'} stays as it is.`} copyDone="Confirmation link copied" phoneLabel="Client phone (WhatsApp)" sendLabel="Send on WhatsApp"
                            draft={(name) => reminderMessage({ clientFirst: firstName(name), studio: studio.name, number: quote.number, link: confirmLink(confirmKeyOf(quote)), variation: !!data.variation, validUntil: validUntilDate && !validityEnded ? displayDateLong(validUntilDate) : null })}
                            onSend={sendRemind} />
        {/* (REG-497) the live client view on a tablet went through a 400 drawer with a 328px paper (B-08); on the move the Preview page is the client's view — K3's */}
        <Dialog open={pickerOpen} onClose={() => { setPickerOpen(false); setPickedTpl(null) }} title="Choose a template" size="modal" width={1200} portal
                subtitle="The quote keeps its lines; the template decides how they print and what the client sees."
                footer={<><Button variant="secondary" appearance="outlined" onPress={() => { setPickerOpen(false); setPickedTpl(null) }}>Cancel</Button><Button onPress={() => { if (pickerSel) pickTemplate(pickerSel) }} isDisabled={!pickerSel || pickerSel === (templateState.current?.id ?? null)}>{pickerSel && pickerSel === templateState.current?.id ? 'On this quote' : 'Use this template'}</Button></>}>
          <TemplatePicker data={templateState.picker} picked={pickerSel} onPick={setPickedTpl} currentId={templateState.current?.id ?? null} now={now} onUse={pickTemplate} />
        </Dialog>
        <ConfirmDialog open={regroup !== null} title="Regroup the items the way the template prints?" tone="primary" confirmLabel={regroup ? `Group by ${VIEW_WORD[regroup.view]}` : 'Regroup'} cancelLabel="Keep my sections"
                       message={regroup ? `${regroup.label}. Your lines stay as they are; only View by changes, and you can change it back.` : ''}
                       onCancel={() => setRegroup(null)} onConfirm={() => { if (regroup) doRegroup(regroup.view) }} />
        <MaisonAiSheet open={aiOpen} suggestions={reviewOnly ? maison : [...maison, ...textMaison]} onClose={() => setAiOpen(false)} anchorRef={fabRef} />   {/* (sweep S2 #30) the FAB's own press toggles it · (pending modules S04) its hints · (S10) the shell's one sheet */}
        <SaveAsTemplateDialog open={saveAsOpen} defaultName={`${general.title || quote.number} template`} busy={templateBusy} onClose={() => setSaveAsOpen(false)} onSave={saveAsTemplate}
                              clientChanges={saveAsOpen ? clientViewWords(clientPaneView, clientViewFromDesign(clientPaneDesign)) : []} />   {/* (pending calls 2026-11-03, card c31) */}
        {/* (REG-538) Change template on a Draft: apply its defaults? — then the regroup question, if any. */}
        <ConfirmDialog open={applyTpl !== null} title={applyTpl ? `Apply ${possessive(applyTpl.name)} defaults to this quote?` : ''} tone="primary" confirmLabel="Apply defaults" cancelLabel="Keep mine"
                       message="Its payment schedule, validity, GST and signature settings, Terms and Notes templates and working columns replace what this quote has. Your lines stay as they are."
                       onCancel={closeApply} onConfirm={doApplyDefaults} />
        <RenameQuoteDialog open={renameOpen} title={general.title} onClose={() => setRenameOpen(false)} onSave={(title) => changeGeneral({ title })} />
        {/* (REG-565) Version History and the Revise confirm. */}
        <VersionHistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} current={{ version, status, amountMinor, updatedAt, gradesJson: gradesLive, gradePick, amount2Minor: liveGrades && !gradePick ? amount2Live : null, kind: quote.kind }} versions={versions} sent={data.sentVersion ?? null} members={members} changes={changes} r={rNames} keyed={keyedRevisions}
                              live={historyOpen ? { items: lines, payments: scheduleRows, pricing: { ...livePricing, totalMinor: amountMinor } } : null}
                              onCompare={(v) => { void flushRef.current(); router.push(withFrom(`/quotes/${quote.id}/preview?${v === version ? '' : `version=${v}&`}against=${v - 1}`, `/quotes/${quote.id}`)) }}   /* (S44F — NB-02 (c)) the version against the one before it; the page picks another */
                              canRevise={canRevise} hideRevise={reviewOnly} reviseHint={reviseHint} onRevise={() => setReviseOpen(true)} onOpen={(v) => { void flushRef.current(); router.push(withFrom(`/quotes/${quote.id}/preview?version=${v}`, `/quotes/${quote.id}`)) }}
                              canBringBack={status === 'Draft'} onBringBack={reviewOnly ? undefined : (v) => setBringBack(v)} />
        {/* (REG-625, parity Q-25) Bring an older version back into the Draft — its lines, schedule, pricing and texts; the page reloads on them. */}
        <ConfirmDialog open={bringBack !== null} title={`Bring back ${bringBack ? vPhrase(bringBack) : ''}?`} tone="primary" confirmLabel={`Bring back ${bringBack ? vPhrase(bringBack) : ''}`} cancelLabel="Not now"
                       message={`The draft’s lines, payment schedule, discounts, texts and title are replaced with ${bringBack ? vPhrase(bringBack) : ''}’s. ${bringBack ? vTitle(bringBack) : ''} stays in the history as it is; the draft’s own changes are not kept.`}
                       onCancel={() => setBringBack(null)} onConfirm={() => {
                         const v = bringBack; setBringBack(null); if (v === null) return
                         void run('bring the version back', async () => { await flushRef.current(); await orThrow(restoreQuoteVersion(quote.id, v)); const u = new URL(window.location.href); u.searchParams.set('restored', String(v)); window.location.assign(u.toString()) })
                       }} />
        {cs?.waiting ? <CountersignDialog open={csOpen} onClose={() => setCsOpen(false)} view={cs} kind="quote" id={quote.id} now={clock} onDone={() => router.refresh()} /> : null}   {/* (rows 621 · 623) */}
        {/* (UX audit Q10) Revise asks what the client asked for — optional, kept with the version it answers (Version History, the kept preview). */}
        <ReviseDialog open={reviseOpen} version={version} number={quote.number} r={rNames} keyed={keyedRevisions}
                      message={data.variation
                        ? `${vTitle(version)} is kept as it stands — ${variationLabel({ status })}, ${signedMoney(amountMinor)} — and opens read-only from Version history. The variation order becomes a Draft again under ${quote.number} with the same lines, ready for the changes.${voApproved ? ` Its approval stops counting: the contract goes back to ${money2(data.variation.contractMinor)} until ${clientFirst} approves ${vPhrase(version + 1)}, and the unsent invoices follow.` : ''}`
                        : `${vTitle(version)} is kept as it stands — ${quoteStatusLabel(status)}, ${money2(amountMinor)} — and opens read-only from Version history. The quote becomes a Draft again under ${quote.number} with the same lines, ready for the changes.${data.contract?.status === 'Sent to Client' ? ` ${possessive(lead.name.trim().split(/\s+/)[0] || 'The client')} signing link for ${data.contract.title} waits until ${vPhrase(version + 1)} is sent.` : ''}`}   /* (S42 B-01) said before the press: the open signing link waits for the new version */
                      onClose={() => setReviseOpen(false)} onRevise={doRevise} />
        <DeleteQuotesDialog open={deleteOpen} count={1} onNo={() => setDeleteOpen(false)}
                            onYes={() => { setDeleteOpen(false); void run('delete the quote', async () => { const r = await deleteQuotes([quote.id]); if (!('deleted' in r) || !r.deleted) { snackbar({ message: r.error ?? DELETE_RULE }); return } snackbar({ message: data.variation ? `${quote.number} deleted — find it under Payments › Deleted variation orders` : 'Quote deleted — find it under Deleted Quotes' })   /* (fix-G, G-11) a variation order comes back from its project's Money tab */; router.push(backHref) }) }} />
        {quoteSend.dialogs}
        {viewLinkUi.dialog}
        {statusChange.dialog}
        {data.variation ? (
          <MarkApprovedDialog open={marking} number={quote.number} client={lead.name.trim().split(/\s+/)[0] ?? lead.name} contractAfter={Math.max(0, data.variation.contractMinor + amountMinor)} today={new Date(now)} busy={markBusy}
                              onClose={() => setMarking(false)} onSave={markApproved} />
        ) : null}
        {/* (REG-627, parity Q-30) Comments on the lines — the Tasks comments panel for a line. */}
        <LineCommentsDrawer readOnly={reviewOnly} open={commentsView.open} focus={commentsView.focus} lines={lines.filter((l) => l.kind === 'item').map((l) => ({ id: l.id, name: l.name }))} comments={comments} me={me} members={members} now={clock}
                            onFocus={(focus) => setCommentsView((v) => ({ ...v, focus }))} onClose={() => setCommentsView({ open: false, focus: null })}
                            onAdd={(itemId, body) => { void run('add the comment', async () => { const row = await orThrow(addLineComment(quote.id, itemId, body)); setComments((c) => [...c, row]); setClock(Date.now()) }) }}
                            onEdit={(id, body) => { const was = comments.find((x) => x.id === id); setComments((c) => c.map((x) => (x.id === id ? { ...x, body, updatedAt: new Date() } : x))); void run('edit the comment', () => editLineComment(id, body)).then((ok) => { if (!ok && was) setComments((c) => c.map((x) => (x.id === id ? was : x))) }) }}   /* (sweep S1 #10) a refused edit puts the words back */
                            onDelete={(id) => { const before = comments; setComments((c) => c.filter((x) => x.id !== id)); void run('delete the comment', () => deleteLineComment(id), 'Comment deleted').then((ok) => { if (!ok) setComments(before) }) }} />
        {overFoot && (ticking || footStill) ? null : <span ref={fabRef} style={{ display: 'contents' }}><MaisonFab onPress={() => setAiOpen((o) => !o)} raised={mode === 'read' || (overFoot && footLift > 0)} /></span>}   {/* (P-01) above the Quote screen's foot · (W5-06) above the phone's Items foot */}
      </div>
    </PageReveal>
    </KitColorDoorContext.Provider>
  )
}

/**
 * (Quotes on the move, P-02) A section's host: on the desk a box-less wrapper (`display: contents`); on the move it hides its section
 * unless it is the open one, which the `SectionScreenContext` it provides turns into the section screen (section-card.tsx). Every section
 * stays mounted either way, so its state — the lines as edited, the schedule, the texts — is live for the Quote screen and never re-seeded.
 */
/**
 * (the pending pass 2026-11-03 — the editor's lint, no change in behaviour) The header's "Saved …" label's two times: when the quote was last
 * written (`updatedAt`) and the label's own clock, which ages every 30 s and starts again at a write (`stamp`). They were three lines in the
 * editor's body, where the compiler could not tell `stamp` (a write's own moment, read in handlers only) from a read while rendering; the clock
 * is read here, in the interval and at a write, as before.
 */
function useSavedClock(first: number, now: number) {
  const [updatedAt, setUpdatedAt] = useState(first)
  const [clock, setClock] = useState(now)
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 30_000); return () => clearInterval(t) }, [])
  const stamp = (t: number) => { setUpdatedAt(t); setClock(Date.now()) }
  return { updatedAt, setUpdatedAt, clock, setClock, stamp }
}

function SectionHost({ screen, children }: { screen: SectionScreen | null; children: ReactNode }) {
  return (
    <div className={styles.host} data-screen={screen ? '' : undefined}>
      <SectionScreenContext.Provider value={screen}>{children}</SectionScreenContext.Provider>
    </div>
  )
}

/**
 * One of the five reorderable sections: the drag starts from the card's handle only (dragListener off). A section that owns
 * its card (the Payment Schedule's toolbar lives in the section-top) renders through `render`, receiving the handle's start.
 */
function MovableSection({ section, title, onToggle, onDrop, render, children, fixed = false }: {
  /** (Cut 9 2026-11-07 — G1) no handle: a member reading the quote only to answer it arranges nothing */
  fixed?: boolean
  section: QuoteSectionState
  title: string
  onToggle: () => void
  onDrop: () => void
  render?: (onHandlePointerDown: ((e: React.PointerEvent<HTMLButtonElement>) => void) | undefined) => React.ReactNode
  children: React.ReactNode
}) {
  const controls = useDragControls()
  const [dragging, setDragging] = useState(false)
  return (
    <Reorder.Item as="div" value={section.key} dragListener={false} dragControls={controls} className={styles.item}
                  data-dragging={dragging || undefined}
                  onDragStart={() => setDragging(true)} onDragEnd={() => { setDragging(false); onDrop() }}>
      {render ? render(fixed ? undefined : (e) => controls.start(e)) : (
        <SectionCard id={`section-${section.key}`} title={title} open={!section.collapsed} onToggle={onToggle}
                     onHandlePointerDown={fixed ? undefined : (e) => controls.start(e)}>
          {children}
        </SectionCard>
      )}
    </Reorder.Item>
  )
}
