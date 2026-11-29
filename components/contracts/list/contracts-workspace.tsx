'use client'

import { useRememberShape } from '@/lib/ghost-shape'
import { rememberContractPdf, useRememberContractPdfs } from '@/components/contracts/editor/contract-route-ghost'   // (S42 B-17)
import { copyText } from '@/lib/clipboard'
import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Dropdown, DropdownItem } from '@/components/leads/dropdown'
import { useRouter } from 'next/navigation'
import { withFrom } from '@/lib/nav'
import { PageReveal } from '@/components/shell/page-reveal'
import { PageHeader } from '@/components/shell/page-header'
import { ContractsListGhost } from '@/components/shell/list-ghosts'
import { useComingSoon, useSnackbar } from '@/components/om/snackbar'
import { TabSearchEmpty } from '@/components/leads/tasks/tab-search-empty'
import { DetailBulkBar } from '@/components/leads/tasks/detail-bulk-bar'
import { useRun } from '@/components/leads/tasks/use-run'
import { ContractsToolbar } from '@/components/leads/contracts/contracts-toolbar'
import { ContractsTable, contractColumnDefs, type ContractRowAction } from '@/components/leads/contracts/contracts-table'
import { ContractsEmpty } from '@/components/leads/contracts/contracts-empty'
import { CONTRACT_SORT_WORDS, ContractsFiltersModal } from '@/components/leads/contracts/contracts-filters-modal'
import { DeleteContractsDialog } from '@/components/leads/contracts/delete-dialog'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { useTableColumns } from '@/components/om/table-columns'
import { MOBILE, TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import type { Contract } from '@/lib/db/schema'
import { EMPTY_CONTRACT_FILTERS, activeContractFilterCount, applyContractFilters, nextHeadSort, searchContracts, sortByHead, type ContractFilters, type ContractHeadSort, type ContractStatus } from '@/lib/leads/contract-filters'
import type { StudioContractsData } from '@/lib/contracts/queries'
import { awaitingLine, bundleMessage, contractLink, firstName, reminderMessage } from '@/lib/contracts/model'
import { contractStatusLabel } from '@/lib/contracts/status-words'
import { linkExpired } from '@/lib/contracts/link'
import { moveStageHref } from '@/lib/leads/move-link'
import { SendBundleDialog } from '@/components/contracts/send-bundle-dialog'
import { archiveContract, deleteContracts, listArchivedContracts, setContractStatus, unarchiveContracts } from '@/app/leads/contracts-actions'
import { ArchivedContractsSheet } from '@/components/contracts/archived-contracts-sheet'
import { createContractDoc, deleteContractsForever, emptyContractTrash, renewSigningLink, reopenSigningLink, restoreContracts, sendBundle, shareContractLink, stopSigningLink, takeLeadNumber } from '@/app/contracts/actions'
import { numberChangeOf } from '@/lib/contracts/recipient'   // (the pending calls build 2026-11-03, card c33)
import { orThrow } from '@/lib/company/template-rules'   // (S44Z) an action's refusal into the caller's own failure line
import { useOpenSignedCopy } from '@/components/contracts/use-signed-copy'
import { canDeleteContract, CONTRACT_DELETE_RULE, contractsDeletedLine, unsignBlock } from '@/lib/contracts/policy'
import { bundleBlockLine, quoteSendBlock, SEND_BLOCK_WORDS, sendBlock } from '@/lib/contracts/readiness'
import { MarkSignedDialog, SendContractDialog } from '@/components/contracts/editor/dialogs'
import { markContractSigned } from '@/app/contracts/actions'
import { UnsignDialog } from '@/components/contracts/unsign-dialog'
import { fetchContractTemplateOptionsAction, fetchDeletedContractsAction, fetchStandardDocsAction } from '@/app/contracts/read-actions'
import { ContractTemplatePicker } from '@/components/contracts/contract-template-picker'
import { ImportContractDialog, type ImportPick } from '@/components/contracts/import-contract-dialog'
import { DeletedContractsSheet } from '@/components/contracts/deleted-contracts-sheet'
import { PickLeadDialog } from '@/components/contracts/pick-lead-dialog'
import { NewContractSheet, type NewContractKind } from '@/components/contracts/new-contract-sheet'
import pageStyles from '@/app/leads/leads.module.css'
import styles from '@/components/quotes/list/quotes-workspace.module.css'
import toolbarStyles from '@/components/om/tab-toolbar.module.css'   // (REG-6344) the house menu anchor for the header's New contract
import { usePaperDownload } from '@/components/om/use-paper-download'   // (UAT round 2026-11-01, row 612)

type Pending = { kind: 'blank' } | { kind: 'template'; templateId: string | null } | ({ kind: 'import' } & ImportPick)   /* (pending modules S03) the PDF itself — (S46D) or a file of the lead's Files */

/**
 * Tools › Contracts (REG-534; the quotes list's twin, REG-422): every live contract in the studio — the Contracts tab's
 * toolbar, table (plus a Lead column linking to the lead's tab), filters and dialogs — with New Contract asking which lead
 * first. Rows open the editor; Preview and Share the preview; Copy Link the signing link.
 */
export function ContractsWorkspace({ data }: { data: StudioContractsData }) {
  const { contracts, leads, now } = data
  useRememberContractPdfs(contracts.map((c) => ({ id: c.id, pdf: c.source === 'uploaded' })))   // (S42 B-17) a PDF contract's loader draws its PDF
  useRememberShape('tools.contracts', contracts.length === 0)   // (UX audit build) the shape this list opened on — its loading ghost draws the same one next time
  const router = useRouter()
  const snackbar = useSnackbar()
  const comingSoon = useComingSoon()
  const { run, fail, refresh } = useRun()
  const leadName = useMemo(() => new Map(contracts.map((c) => [c.id, c.leadName])), [contracts])
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ContractFilters>(EMPTY_CONTRACT_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const phone = useMediaQuery(MOBILE)
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone   // (Contracts on the move, C4 — P-08) a touch tablet opens with its own default set, remembered apart
  const defs = useMemo(() => contractColumnDefs(true), [])
  const columnPrefs = useTableColumns('studio-contracts', defs, phone, touchTablet)
  /* (C4 — P-07) the quote a contract signs: its number and amount on the phone card */
  const quoteOf = useCallback((c: Contract) => { const q = c.fromQuoteId ? data.quotes[c.fromQuoteId] : null; return q ? { number: q.number, amountMinor: q.amountMinor, closed: q.closed ?? null } : null }, [data.quotes])   // (UAT round 2026-11-01, rows 514 · 515)
  /* (C4 — P-09 · A-10) New contract on a phone: who first — the leads with the newest contract activity lead the list — then the kind; the
     picker and Import then make it for that lead without the desk's lead question. */
  const [whoOpen, setWhoOpen] = useState(false)
  const [whoLead, setWhoLead] = useState<string | null>(null)
  const recentLeads = useMemo(() => [...contracts].sort((a, b) => (b.updatedAt ?? b.createdAt).getTime() - (a.updatedAt ?? a.createdAt).getTime()).map((c) => c.leadId).filter((id, i, all) => all.indexOf(id) === i).slice(0, 5), [contracts])
  const filterCount = activeContractFilterCount(filters)
  /* (REG-634, contracts parity E-125) the studio list searches the lead's name as well */
  /* (pending modules S03) a head's own order — ONE sort with Filters' (the projects table's rule) */
  const [headSort, setHeadSort] = useState<ContractHeadSort>(null)
  const onSort = (key: Parameters<typeof nextHeadSort>[1]) => { setHeadSort((h) => nextHeadSort(h, key)); setFilters((f) => (f.sort === 'newest' ? f : { ...f, sort: 'newest' })) }
  const applyFilters = (next: ContractFilters) => { if (next.sort !== filters.sort) setHeadSort(null); setFilters(next) }
  const visible = useMemo(() => sortByHead(searchContracts(applyContractFilters(contracts, filters, now), query, (c) => [c.leadName, c.fromQuoteId ? data.quotes[c.fromQuoteId]?.number : null, contractStatusLabel(c.status)].filter(Boolean).join(' '))   /* (the calm UI build 2026-10-27, 4-26 · W-612) the box says client · title · quote number — it finds them, and the status as it reads */, headSort), [contracts, filters, query, now, headSort, data.quotes])
  const nothingMatches = contracts.length > 0 && visible.length === 0 && (query.trim() !== '' || filterCount > 0)
  /* (Contracts on the move, C4 — P-07) a phone's selection: a hold on a card selects it, the bulk bar deletes; what leaves the view leaves it */
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const visibleIds = useMemo(() => new Set(visible.map((c) => c.id)), [visible])
  /* (the consistency round 2026-11-25 — A4-09, REG-6345) …and at a desk and a tablet too, as its twin Apps › Quotes: the table's tick boxes, the same
     bulk bar (Delete through the same confirm); what leaves the view leaves the selection */
  if (selected.size && [...selected].some((id) => !visibleIds.has(id))) setSelected(new Set([...selected].filter((id) => visibleIds.has(id))))   // render-phase adjust
  const toggleAll = useCallback(() => setSelected((s) => (visible.length && visible.every((c) => s.has(c.id)) ? new Set() : new Set(visible.map((c) => c.id)))), [visible])
  const toggleSelect = useCallback((id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n }), [])
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [deletedOpen, setDeletedOpen] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const [creating, setCreating] = useState(false)   /* (Dane UAT 8.02) the lead question reads "Creating…" until the editor takes over */
  const [unsign, setUnsign] = useState<{ contract: Contract; to: 'Draft' | 'Sent to Client' } | null>(null)   /* (REG-631, parity Q-04) */
  const [marking, setMarking] = useState<Contract | null>(null)   /* (sweep S2 #3) Signed from a list asks for its date and copy */
  const [markPick, setMarkPick] = useState<import('@/lib/quotes/grade-pick-server').PickAsk | null>(null)   // (UAT round 2026-11-01, wave C — item 1)
  const [archivedOpen, setArchivedOpen] = useState(false)   /* (sweep S2 · U-07) */
  const loadArchived = useCallback(() => listArchivedContracts(null), [])
  /* (REG-634, parity E-125) Send together from the studio list: the lead first (those with two or more documents to sign), then the tab's dialog. */
  const bundleable = useMemo(() => contracts.filter((c) => c.status !== 'Signed' && !c.toRead), [contracts])   // (S44R, C9) a letter to read signs nothing
  /* (UX audit C2) the quote a contract names keeps it from going out while it is a Draft under required approval — checked here first, as Send is */
  const quoteBlockOf = useCallback((c: Contract) => quoteSendBlock(c.fromQuoteId ? data.quotes[c.fromQuoteId] : null, data.approvalRequired, data.canApprove), [data.quotes, data.approvalRequired, data.canApprove])
  const sayQuoteBlock = (c: Contract, why: string) => snackbar({ message: why, ...(c.fromQuoteId ? { actionLabel: 'Open the quote', onAction: () => router.push(withFrom(`/quotes/${c.fromQuoteId}`, '/contracts')) } : {}) })
  const bundleLeads = useMemo(() => leads.filter((l) => { const n = bundleable.filter((c) => c.leadId === l.id && !sendBlock(c) && !quoteBlockOf(c)).length; return n >= 2 || (n >= 1 && data.standardDocs > 0) }), [leads, bundleable, quoteBlockOf, data.standardDocs])   // (sweep S2 #7) two that can go out — (pending modules S03) or one and a standard PDF
  /* (UX audit C4) Send together's greyed row names what holds it back — on the first lead with two or more documents to sign */
  const bundleBlock = useMemo(() => {
    if (bundleLeads.length) return null
    const held = leads.map((l) => bundleable.filter((c) => c.leadId === l.id)).find((docs) => docs.length >= 2)
    return held ? bundleBlockLine(held.map((c) => ({ title: `${c.title} (${c.leadName})`, why: sendBlock(c) ?? quoteBlockOf(c) }))) : 'needs a lead with two documents ready to go'
  }, [bundleLeads, leads, bundleable, quoteBlockOf])
  /* (UX audit C5) "Awaiting signature (n)" — a press narrows the list to what is out for signature, a second press lets go */
  const awaitingCount = contracts.filter((c) => c.status === 'Sent to Client' && !c.toRead).length   // (S44R, C9) a letter to read awaits no signature
  const awaitingOn = filters.status.length === 1 && filters.status[0] === 'Sent to Client'
  const [remind, setRemind] = useState<{ c: (typeof contracts)[number]; open: boolean } | null>(null)   // the last one stays while the dialog closes
  const reminding = remind?.c ?? null
  /* (the pending calls build 2026-11-03, card c33) the lead's number changed after the contract was made — the reminder says so, one press away */
  const remindNumber = reminding && !reminding.toRead ? numberChangeOf({ recipientPhone: reminding.recipientPhone, leadPhone: reminding.leadPhone, name: reminding.recipientName || reminding.leadName }) : null
  const closeRemind = () => setRemind((r) => (r ? { ...r, open: false } : r))
  /* (UX audit C1) a contract marked signed leads on to Won while its lead isn't there */
  const wonNext = (c: Contract) => { const stage = contracts.find((x) => x.id === c.id)?.leadStage; return stage && stage !== 'Won' ? { actionLabel: 'Move to Won', onAction: () => router.push(moveStageHref(c.leadId, 'won', { contract: c.id })) } : {} }
  const [bundlePick, setBundlePick] = useState(false)
  const [bundleLead, setBundleLead] = useState<string | null>(null)
  const bundleDocs = useMemo(() => bundleable.filter((c) => c.leadId === bundleLead), [bundleable, bundleLead])
  const statusBlock = useCallback((c: Contract, to: ContractStatus) => (to !== 'Signed' && c.status === 'Signed' ? unsignBlock(c, data.viewer) : null), [data.viewer])
  const deleteBlock = useCallback((c: Contract) => (canDeleteContract(data.viewer, c) ? null : CONTRACT_DELETE_RULE), [data.viewer])   /* (REG-634, parity Q-21) */
  const from = '/contracts'
  const paperPdf = usePaperDownload(from)   // (UAT round 2026-11-01, row 612)
  const openEditor = (id: string) => router.push(withFrom(`/contracts/${id}`, from))

  /* New Contract: the kind first, then the lead, then the editor. (Dane UAT 8.02, REG-659) The lead question stays, reading "Creating…", until
     the contract exists and its editor takes over the page; a refusal leaves it open to try again. One contract per press (RACE-05). */
  const createFor = async (leadId: string, p: Pending) => {
    if (creating) return
    setCreating(true)
    try {
      const id = await orThrow(createContractDoc(p.kind === 'blank' ? { leadId } : p.kind === 'template' ? { leadId, templateId: p.templateId } : { leadId, upload: { fileName: p.fileName, signed: p.signed, title: p.title, file: p.file ?? null, fromFileId: p.fromFileId ?? null } }))
      snackbar({ message: p.kind === 'import' ? (p.signed ? 'Signed contract imported' : 'Contract imported') : 'Contract created' })
      rememberContractPdf(id, p.kind === 'import')   // (S42 B-17)
      openEditor(id)
    } catch { fail('create the contract'); setCreating(false) }
  }
  const onNew = (kind: 'blank' | 'template' | 'import') => {   // (pending modules S03) Create with AI is gone, as the card recommends
    if (kind === 'blank') setPending({ kind: 'blank' })
    else if (kind === 'template') setPickerOpen(true)
    else setImportOpen(true)
  }
  /* (C4 — P-09) the phone's steps: the lead is known before the kind, so a pick in the picker or the Import sheet makes the contract at once */
  const startFor = (leadId: string, kind: NewContractKind) => {
    if (kind === 'blank') { void createFor(leadId, { kind: 'blank' }); return }
    setWhoOpen(false); setWhoLead(leadId)
    if (kind === 'template') setPickerOpen(true); else setImportOpen(true)
  }
  const openSignedCopy = useOpenSignedCopy('/contracts')
  const loadStandard = useCallback(() => fetchStandardDocsAction(), [])
  /* (pending modules S03 — 1.0's cancel) Stop the signing link: back to Draft, the address dead; Undo puts the same link back */
  const stop = (c: Contract) => {
    void stopSigningLink(c.id).then((r) => {
      if ('error' in r) { fail('stop the link', r.error); return }
      refresh()
      snackbar({ message: r.docs.length > 1 ? `The signing link is stopped — its ${r.docs.length} documents are Drafts again` : `The signing link is stopped — ${c.recipientName || leadName.get(c.id) || 'the client'}’s link no longer opens`, actionLabel: 'Undo',
        onAction: () => { void run('put the link back', () => reopenSigningLink(r), 'The signing link is back') } })
    }, () => fail('stop the link'))
  }
  const onStatus = (c: Contract, status: ContractStatus) => {
    if (status === c.status) return
    if (c.status === 'Signed' && status !== 'Signed') { setUnsign({ contract: c, to: status }); return }   // (REG-631, parity Q-04) asks first
    /* (sweep S2 #3) the status menu keeps Send's checks, and Signed goes through Mark as signed — its date and its copy, as the editor asks */
    if (status === 'Sent to Client' && c.status === 'Draft') {
      const why = sendBlock(c); if (why) { snackbar({ message: SEND_BLOCK_WORDS[why] ?? 'It can’t go out yet' }); return }
      const q = quoteBlockOf(c); if (q) { sayQuoteBlock(c, q); return }
    }
    if (status === 'Signed') { setMarking(c); return }
    if (status === 'Draft' && c.status === 'Sent to Client') { stop(c); return }   // (pending modules S03) the link ends — said, with Undo
    void run('change the status', () => setContractStatus(c.id, status), `Contract marked ${contractStatusLabel(status)}`)
  }
  const rowMenu = (c: Contract, action: ContractRowAction) => {
    if (action === 'share') router.push(withFrom(`/contracts/${c.id}/preview`, from))
    else if (action === 'copy') {
      /* (REG-631, parity Q-07) Copying a Draft's link shares it — Sent to Client from then on. (REG-633, E-118: a bundled document copies the bundle's link) */
      /* (UX audit C8, supersedes sweep S2 #2's order) Send's checks first, then the copy, then the share — never Sent over a copy that failed */
      if (c.status === 'Draft') {
        const why = sendBlock(c); if (why) { snackbar({ message: SEND_BLOCK_WORDS[why] ?? 'It can’t go out yet' }); return }
        const q = quoteBlockOf(c); if (q) { sayQuoteBlock(c, q); return }
      }
      const write = copyText(contractLink(c))
      if (c.status === 'Draft') void write.then(() => { void run('share the link', () => shareContractLink(c.id), 'Signing link copied — the contract is waiting for signature now') }, () => snackbar({ message: 'Couldn’t copy the link — the contract stays a Draft' }))
      /* (pending modules S03) a copy is a send: a link past its window opens again for the studio's days */
      else if (c.status === 'Sent to Client' && linkExpired(c, Date.now())) void write.then(() => { void run('open the link again', () => renewSigningLink(c.id, 'copy'), `Signing link copied — it opens for ${data.linkDays} days from now`) }, () => fail('copy the link'))
      else void write.then(() => snackbar({ message: 'Signing link copied' }), () => fail('copy the link'))
    }
    else if (action === 'remind') setRemind({ c: contracts.find((x) => x.id === c.id) ?? { ...c, leadName: '', leadStage: '', leadPhone: '' }, open: true })
    else if (action === 'signed') setMarking(c)
    else if (action === 'stop') stop(c)
    else if (action === 'signedCopy') openSignedCopy(c)
    else if (action === 'pdf') paperPdf({ path: `/contracts/${c.id}/preview`, id: c.id, name: c.title })   /* (UAT round 2026-11-01, row 612) the paper without opening it, as the quote lists — Print still opens it */
    else if (action === 'print') router.push(withFrom(`/contracts/${c.id}/preview?print=1`, from))
    else if (action === 'archive') void run('archive the contract', () => archiveContract(c.id), { message: 'Contract archived', actionLabel: 'Undo', onAction: () => { void run('restore the contract', () => archiveContract(c.id, true), 'Contract restored') } })
    else setDeleting([c.id])
  }
  const loadDeleted = useCallback(() => fetchDeletedContractsAction(null), [])
  const loadTemplates = useCallback(() => fetchContractTemplateOptionsAction(), [])

  return (
    <PageReveal skeleton={<ContractsListGhost />}>   {/* (REG-708) the page's own ghost, as its loading.tsx */}
      <div className={pageStyles.body} style={{ position: 'relative' }} data-testid="contracts-workspace">
        {/* (the consistency round 2026-11-25 — A4-08 · A4-09, REG-6344) Apps › Contracts takes its twin's frame: the page header's one filled button,
            "+ New contract ▾" (its three ways in, the toolbar's menu moved up); a phone keeps the toolbar's "+" that asks who first (C4 — P-09) */}
        <PageHeader title="Contracts" actions={phone || contracts.length === 0 ? undefined : <NewContractButton onNew={onNew} />} />
        <div className={styles.frame}>
          <ContractsToolbar createInHeader={!phone} onColumns={phone ? undefined : () => setColumnsOpen(true)} bare={contracts.length === 0} query={query} onQuery={setQuery} onNew={onNew} onWho={() => setWhoOpen(true)} onFilter={() => setFiltersOpen(true)} filterCount={filterCount}
                            /* (the phone pass 2026-11-29 — B13, REG-7276) a phone's sort lives in the toolbar's ⋮ (the desk sorts by its heads) */
                            sort={{ value: headSort, base: CONTRACT_SORT_WORDS[filters.sort], onChange: (s) => { setHeadSort(s); if (s) setFilters((f) => (f.sort === 'newest' ? f : { ...f, sort: 'newest' })) } }}
                            onMenu={(a) => (a === 'templates' ? router.push(withFrom('/company/templates/contracts', from)) : a === 'archived' ? setArchivedOpen(true) : a === 'deleted' ? setDeletedOpen(true) : a === 'bundle' ? setBundlePick(true) : a === 'settings' ? router.push(`${withFrom('/settings?section=quotes', from)}#contracts`) : comingSoon())}
                            bundleBlock={bundleBlock}   /* (UX audit C4) */
                            awaiting={{ count: awaitingCount, on: awaitingOn, onToggle: () => setFilters((f) => ({ ...f, status: awaitingOn ? [] : ['Sent to Client'] })) }} />
          {contracts.length === 0 ? (
            <ContractsEmpty primaryLook="outlined" onFromScratch={() => setPending({ kind: 'blank' })} onFromTemplate={() => setPickerOpen(true)} onImport={() => onNew('import')} />
          ) : nothingMatches ? (
            <TabSearchEmpty noun="contracts" searching={query.trim() !== ''} onClearAll={() => { setQuery(''); setFilters(EMPTY_CONTRACT_FILTERS) }} />
          ) : (
            <ContractsTable columns={columnPrefs.columns} onReorder={columnPrefs.reorder} contracts={visible} quoteOf={quoteOf} onStatus={onStatus} onView={(c) => openEditor(c.id)} onRowMenu={rowMenu} statusBlock={statusBlock} deleteBlock={deleteBlock} now={now} sort={headSort} onSort={onSort}
                            leadOf={(c) => ({ name: leadName.get(c.id) ?? '', href: withFrom(`/leads/${c.leadId}/contracts`, from) })}
                            selected={selected} onToggleSelect={toggleSelect} onToggleAll={phone ? undefined : toggleAll} />
          )}
        </div>
        <PickLeadDialog open={bundlePick} onClose={() => setBundlePick(false)} leads={bundleLeads} title="Send together — which lead?" whoList={{ recent: recentLeads }} onPick={(leadId) => { setBundlePick(false); setBundleLead(leadId) }} />
        <SendBundleDialog open={!!bundleLead} onClose={() => setBundleLead(null)} contracts={bundleDocs} quoteBlock={quoteBlockOf} loadStandard={loadStandard}
                          defaults={{ name: bundleDocs[0]?.recipientName || bundleDocs[0]?.leadName || '', phone: bundleDocs[0]?.recipientPhone || '' }} leadPhone={bundleDocs[0]?.leadPhone ?? null}   /* (Cut 3 follow-ups — px1) */
                          draft={(name, titles, link) => bundleMessage({ clientFirst: firstName(name), studio: data.studioName, titles, link })}
                          onShare={({ bundleId, contractIds, templateIds, name, phone }) => { void run('share the link', () => sendBundle(bundleId, contractIds, { name, phone }, { templateIds }), 'Signing link copied — the documents are waiting for signature now') }}
                          onSend={({ bundleId, contractIds, templateIds, name, phone, message }) => {
                            setBundleLead(null)
                            window.open(`https://wa.me/65${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
                            void run('send the documents', () => sendBundle(bundleId, contractIds, { name, phone }, { templateIds }), `${contractIds.length + templateIds.length} documents sent under one link`)
                          }} />
        <ArchivedContractsSheet open={archivedOpen} onClose={() => setArchivedOpen(false)} load={loadArchived} crumb="Apps / Contracts" showLead
                              onUnarchive={async (ids) => { const r = await orThrow(unarchiveContracts(ids)); snackbar({ message: r.restored > 1 ? `${r.restored} contracts unarchived` : 'Contract unarchived' }); refresh() }} />
      <MarkSignedDialog open={!!marking} onClose={() => { setMarking(null); setMarkPick(null) }} today={new Date(now)} pick={markPick} contractId={marking?.id ?? null}
                        onSave={async (o) => { const m = marking; if (!m) return
                          /* (UAT round 2026-11-01, wave C — item 1) the quote it names offers two grades: the dialog asks which one the client chose */
                          let asked = false
                          /* (S44R — UAT row 358, call C7) a signature that started the project says so, with the way there; else Move to Won as before */
                          const ok = await run('mark the contract signed', async () => { const r = await markContractSigned(m.id, o)
                            if (r && 'pick' in r && r.pick && !o.grade) { setMarkPick(r.pick); asked = true; return }
                            if (r && 'started' in r) snackbar({ message: `${m.title} marked Signed — ${r.started.words}`, actionLabel: 'Open project', onAction: () => router.push(`/projects/${r.started.projectId}`) })
                            else if (!(r && 'error' in r)) snackbar({ message: `${m.title} marked Signed`, ...wonNext(m) })
                            return r }, undefined, { refresh: true }); if (ok && !asked) { setMarking(null); setMarkPick(null) } }} />
      {/* (UX audit C5) Send a reminder: the Send dialog with the same link and a nudge — WhatsApp opens on the press */}
      <SendContractDialog open={!!remind?.open} onClose={closeRemind} title={reminding && awaitingLine(reminding, now)?.expired ? 'Send the link again' : 'Send a reminder'}
                          subtitle={reminding ? `${reminding.title} is still waiting for a signature. Send on WhatsApp opens your chat with the client, the same link in the message — it opens for ${data.linkDays} days from now.` : ''}
                          link={reminding ? contractLink(reminding) : ''} defaults={{ name: reminding?.recipientName || reminding?.leadName || '', phone: reminding?.recipientPhone || '' }}
                          draft={(name) => reminderMessage({ clientFirst: firstName(name), studio: data.studioName, title: reminding?.title ?? 'agreement', link: reminding ? contractLink(reminding) : '' })}
                          onMarkSigned={() => { const r = reminding; closeRemind(); if (r) setMarking(r) }}
                          numberChange={remindNumber}
                          onSend={({ name, phone, message }) => {
                            window.open(`https://wa.me/65${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
                            const r = reminding
                            const moving = !!remindNumber && phone === remindNumber.now   // (c33) "Use {new}" pressed: the live link's code moves to it — the same link
                            closeRemind()
                            /* (pending modules S03 — 1.0's resend) the reminder opens the link's window again, from now */
                            if (r) void run('renew the link', () => (moving ? takeLeadNumber(r.id).then((t) => ('error' in t ? t : renewSigningLink(r.id, 'whatsapp'))) : renewSigningLink(r.id, 'whatsapp')), `Reminder sent to ${name}`, moving ? { refresh: true } : undefined)
                          }} />
      <UnsignDialog to={unsign?.to ?? null} signedAt={unsign?.contract.signedAt ?? null} onCancel={() => setUnsign(null)}
                      onConfirm={() => { const u = unsign; setUnsign(null); if (u) void run('change the status', () => setContractStatus(u.contract.id, u.to), `Contract marked ${contractStatusLabel(u.to)}`) }} />
        <ColumnSettingsDrawer open={columnsOpen} onClose={() => setColumnsOpen(false)} pinning={{ max: 3 }} columns={columnPrefs.all} onSave={columnPrefs.save} onReset={columnPrefs.reset} />
        <ContractsFiltersModal open={filtersOpen} value={filters} now={now} onApply={applyFilters} onClose={() => setFiltersOpen(false)}
                               headSort={headSort ? ({ status: 'Status', created: 'Created', sent: 'Sent', updated: 'Updated' } as const)[headSort.key] : null} onClearHead={() => setHeadSort(null)} />
        {/* (C4 — P-07) the phone's bulk bar: the Quotes cards' — Delete through the same confirm */}
        <DetailBulkBar count={selected.size} actions={[{ label: 'Delete', tone: 'danger', onClick: () => setDeleting([...selected]) }]} onClear={() => setSelected(new Set())} />
        <DeleteContractsDialog open={!!deleting} count={deleting?.length ?? 1} onNo={() => setDeleting(null)}
                               onYes={() => { const ids = deleting; setDeleting(null); setSelected(new Set()); if (ids) void run('delete', async () => { const r = await orThrow(deleteContracts(ids)); snackbar({ message: contractsDeletedLine(r) }) }) }} />
        <ContractTemplatePicker open={pickerOpen} onClose={() => { setPickerOpen(false); setWhoLead(null) }} load={loadTemplates} busy={creating}
                                onUse={(templateId) => { if (whoLead) { void createFor(whoLead, { kind: 'template', templateId }); return } setPickerOpen(false); setPending({ kind: 'template', templateId }) }}
                                onStarter={() => { if (whoLead) { void createFor(whoLead, { kind: 'template', templateId: null }); return } setPickerOpen(false); setPending({ kind: 'template', templateId: null }) }} />
        <ImportContractDialog open={importOpen} onClose={() => { setImportOpen(false); setWhoLead(null) }} onImport={(o) => { setImportOpen(false); if (whoLead) { void createFor(whoLead, { kind: 'import', ...o }); return } setPending({ kind: 'import', ...o }) }} />
        {/* (C4 — P-09) the phone's New contract: who it is for, then how to start — the picker and Import above make it for that lead */}
        <NewContractSheet open={whoOpen} onClose={() => setWhoOpen(false)} leads={leads} recent={recentLeads} busy={creating} onStart={startFor} />
        <PickLeadDialog open={!!pending} onClose={() => setPending(null)} leads={leads} busy={creating} whoList={{ recent: recentLeads }} onPick={(leadId) => { const p = pending; if (p && leadId) void createFor(leadId, p) }} />
        <DeletedContractsSheet open={deletedOpen} onClose={() => setDeletedOpen(false)} load={loadDeleted} crumb="Apps / Contracts" showLead
                               onRestore={(ids) => run('restore', () => restoreContracts(ids), ids.length === 1 ? 'Contract restored' : `${ids.length} contracts restored`)}
                               onDeleteForever={(ids) => run('delete', () => deleteContractsForever(ids), 'Contract deleted forever')}
                               onEmptyTrash={() => run('empty the trash', () => emptyContractTrash(null), 'Trash emptied')} />
      </div>
    </PageReveal>
  )
}

/** (the consistency round 2026-11-25 — A4-08 · A4-09, REG-6344) The page header's "+ New contract ▾" — the house create button, filled, the plus
    first and the chevron that says it holds kinds (R8), its menu the toolbar's three rows word for word (From the studio agreement · From a template ·
    Import a file). C presses it (REG-713). */
function NewContractButton({ onNew }: { onNew: (kind: 'blank' | 'template' | 'import') => void }) {
  const [open, setOpen] = useState(false)
  const pick = (kind: 'blank' | 'template' | 'import') => () => { setOpen(false); onNew(kind) }
  return (
    <span className={toolbarStyles.menuWrap}>
      <Button iconStart={<Icon name="add" size={20} />} iconEnd={<Icon name="keyboard_arrow_down" size={20} />} aria-haspopup="menu" aria-expanded={open}
              data-kb="create" data-kb-label="New contract" data-testid="contracts-new" onPress={() => setOpen((o) => !o)}>New contract</Button>
      <Dropdown open={open} onClose={() => setOpen(false)} align="right" sheetTitle="New contract">
        <DropdownItem onSelect={pick('blank')}>From the studio agreement</DropdownItem>
        <DropdownItem onSelect={pick('template')}>From a template</DropdownItem>
        <DropdownItem onSelect={pick('import')}>Import a file</DropdownItem>
      </Dropdown>
    </span>
  )
}
