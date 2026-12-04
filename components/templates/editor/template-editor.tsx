'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KitColorDoorContext } from '@/components/templates/kit-color-door'   // (pending calls 2026-11-03, v1-hex)
import { kitColorDoorFor } from '@/lib/templates/brand'
import { useShortcutsHere } from '@/lib/keys/store'
import { TEMPLATE_KEYS } from '@/lib/keys/registry'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { PaperViewer } from '@/components/quotes/confirm/paper-viewer'   // (the phone pass 2026-11-29 — REG-7395) a phone's view of the paper
import { Icon } from '@/components/om/icon'
import { Drawer } from '@/components/om/drawer'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { carrySnackbar, useSnackbar } from '@/components/om/snackbar'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { useFlagPref } from '@/lib/prefs'   // (the restore 2026-10-31, R-223) the first-visit hint's "Got it"
import { BLOCK_LABEL, defaultBlock, ELEMENT_LABEL, isCanvas, mm, PAPER_MM, type Block, type BlockKind, type TemplateDefaults, type TemplateDesign, type TemplateStatus, type TemplateVersion } from '@/lib/templates/model'
import { docTotals, EMPTY_DATA, lineCount, withNewQuoteDefaults, type DocData, type NewQuoteLibrary } from '@/lib/templates/data'
import { fieldValues } from '@/lib/templates/fields'
import { presetByKey } from '@/lib/templates/presets'
import { COVER_LOOKS, coverLook, type CoverLookKey } from '@/lib/templates/covers'
import { applyReading, parseSourceFile, type Reading, type SourceFile } from '@/lib/templates/recreate'
import { ago } from '@/lib/templates/ago'
import { savedLabel as houseSaved } from '@/lib/format'   // (the calm UI build 2026-10-27, 4-43) one "Saved …" for every editor
import type { TemplateEditorData } from '@/lib/templates/queries'
import { discardTemplateDraft, duplicateTemplate, loadQuoteDocData, publishTemplate, requestTemplateChanges, restoreTemplate, rollbackTemplate, saveTemplateDraft, setTemplateSource, setQuoteTemplate, updateQuoteTemplateVersion, submitTemplate } from '@/app/company/templates-actions'
import { ReviewBar, NoteDialog } from './review-bar'
import { isRefusal } from '@/lib/company/template-rules'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { createQuote } from '@/app/leads/quotes-actions'
import { withFrom, withApply } from '@/lib/nav'
import type { EditorOrigin } from '@/lib/templates/origin'
import { TemplateDocument, type Paginated } from '@/components/templates/render/document'
import type { Interactive, Selection } from '@/components/templates/render/canvas'
import { RecreateDialog } from '@/components/company/templates/recreate-dialog'
import { addBlock, patchBlock, patchElement, removeBlock, useHistory, type EditorDoc } from './editor-state'
import { EditorTopbar, type SourceOption, type TopbarMenuAction } from './editor-topbar'
import { StructurePane } from './structure-pane'
import { BrandPane } from './brand-pane'
import { DefaultsPane } from './defaults-pane'
import { Inspector } from './inspector'
import { PublishDialog } from './publish-dialog'
import { HistoryDrawer } from './history-drawer'
import { ReferencePane } from './reference-pane'
import { MaisonFab } from '@/components/shell/maison-fab'
import { MaisonAiSheet } from '@/components/shell/maison-ai'
import type { MaisonSuggestion } from '@/lib/maison-ai'
import styles from './template-editor.module.css'
import { orThrow } from '@/lib/company/template-rules'   // (S45C) a refused action's rule becomes the caller's "Couldn’t …"
import { withSampleRevision } from '@/lib/templates/sample-revision'   // (UAT round 2026-11-01, wave A — item 5)

type LeftTab = 'structure' | 'brand' | 'defaults'
const LEFT_TABS: LeftTab[] = ['structure', 'brand', 'defaults']
/** (REG-542) Below 1200 the two 300 / 320 panes left the page unreadably small (43% at 1025): the panes become drawers and the page takes the width. */
const NARROW = '(max-width: 1199px)'
type Source = { kind: 'sample' } | { kind: 'empty' } | { kind: 'quote'; id: string; data: DocData }
const ZOOMS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5]

/**
 * The quote template editor (REG-486; Claude Design 5a–5d / 6a–6d corrected; specs in design-source/context/quote-templates/):
 * Structure · Brand · Defaults on the left, the paginated document in the middle drawn with a real quote's data, the
 * inspector on the right. Header, footer and cover are canvases (drag, resize, type in place); the body blocks flow and
 * paginate live. Autosaved as a draft; Publish makes a version; Cmd+Z everywhere. Tablets get the panes as drawers, phones
 * read only (REG-493).
 */
export function TemplateEditor({ data, initialPreview = false, origin = null, initialTab }: { data: TemplateEditorData; initialPreview?: boolean; /** (REG-495) where the editor was opened from: a quote or a lead's Create Quote */ origin?: EditorOrigin | null; /** (UX audit S4) the left tab it opens on — Settings' "Change in … › New quotes" */ initialTab?: 'structure' | 'brand' | 'defaults' }) {
  useShortcutsHere(TEMPLATE_KEYS)   // (REG-714) the ? panel lists the template editor's own keys
  const { template, brand, studio, sample, quotes, textTemplates, paymentPresets } = data
  const kitDoor = useMemo(() => kitColorDoorFor(data.me?.role, `/templates/${template.id}`), [data.me?.role, template.id])   // (pending calls 2026-11-03, v1-hex)
  const router = useRouter()
  const snackbar = useSnackbar()
  const compact = useMediaQuery(NARROW)
  const phone = useMediaQuery(MOBILE)
  const initial = useMemo<EditorDoc>(() => ({ design: template.draft?.design ?? template.design, defaults: template.draft?.defaults ?? template.defaults }), [template])
  const { doc, set, commit, undo, redo, canUndo, canRedo } = useHistory(initial)
  const { design, defaults } = doc
  const docRef = useRef(doc); useEffect(() => { docRef.current = doc })
  const [name, setName] = useState(template.name)
  const [meta, setMeta] = useState<{ status: TemplateStatus; version: number; isDefault: boolean; versions: TemplateVersion[]; usedBy: number; submitted: typeof template.submitted; reviewNote: string | null }>({ status: template.status, version: template.version, isDefault: template.isDefault, versions: template.versions, usedBy: template.usedBy, submitted: template.submitted, reviewNote: template.reviewNote })
  /* (REG-501) Approval: a Designer submits, an Owner / Admin approves (publishes) or requests changes. */
  const gated = data.approval === 'required' && !data.canApprove
  const [deleted, setDeleted] = useState(!!template.deletedAt)   /* (REG-502) a deleted template opens read-only-ish: no publish until Restore */
  const [submitOpen, setSubmitOpen] = useState(false)
  const [changesOpen, setChangesOpen] = useState(false)
  const [publishedJson, setPublishedJson] = useState(() => (template.status === 'draft' ? null : JSON.stringify({ design: template.design, defaults: template.defaults })))
  const [sourceFile, setSourceFile] = useState<SourceFile | null>(() => parseSourceFile(template.sourceFile))
  const [now, setNow] = useState(data.now)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t) }, [])
  /* (REG-542) The editor is an app frame pinned to the viewport (template-editor.module.css); the document behind it never scrolls, so no
     overlay, portal or transient layout can push the panes off the top of the window (owner 2026-09-23: the editor "completely broken"
     — the panes' bottoms 150px into the viewport and grey below). */
  useEffect(() => { const h = document.documentElement; const prev = h.style.overflow; h.style.overflow = 'hidden'; return () => { h.style.overflow = prev } }, [])
  const [hintSeen, setHintSeen] = useFlagPref('om.tpl.hint', false)

  /* ── autosave: the draft, 900ms after the last change ── */
  const json = useMemo(() => JSON.stringify({ design, defaults, name }), [design, defaults, name])
  const [savedJson, setSavedJson] = useState(json)
  const [save, setSave] = useState<{ at: number | null; saving: boolean; error: boolean }>({ at: template.draft?.updatedAt ?? template.updatedAt, saving: false, error: false })
  const dirty = json !== savedJson
  useEffect(() => {
    if (!dirty) return
    const t = setTimeout(async () => {
      setSave((s) => ({ ...s, saving: true }))
      try { const r = await orThrow(saveTemplateDraft(template.id, { design, defaults, name, paper: design.page.paper })); setSavedJson(json); setSave({ at: r.savedAt, saving: false, error: false }) }
      catch { setSave((s) => ({ ...s, saving: false, error: true })) }
    }, 900)
    return () => clearTimeout(t)
  }, [dirty, json, design, defaults, name, template.id])
  const flush = async () => { if (json !== savedJson) { const r = await orThrow(saveTemplateDraft(template.id, { design, defaults, name, paper: design.page.paper })); setSavedJson(json); setSave({ at: r.savedAt, saving: false, error: false }) } }
  const hasChanges = publishedJson === null || JSON.stringify({ design, defaults }) !== publishedJson

  /* ── the canvas ── */
  const [selection, setSelection] = useState<Selection>(null)
  const [aiOpen, setAiOpen] = useState(false)   /* (REG-507) the rail-less editor keeps its own Maison AI pair, like the quote editor */
  const [source, setSource] = useState<Source>(() => (origin?.quote ? { kind: 'quote', id: origin.quote.id, data: origin.quote.data } : { kind: 'sample' }))   // (REG-495) opened from a quote, the canvas shows that quote
  const emptyData = useMemo<DocData>(() => ({ ...EMPTY_DATA, studio }), [studio])
  /* (Dane UAT 3.30) The Sample and the Empty quote are what a NEW quote from this template looks like: the New quotes choices lie over them
     (the split priced on the total, GST, Valid until, the chosen Terms and Notes) and follow every change on that tab. A real quote picked
     in "Preview with" keeps its own records. */
  const newQuoteLib = useMemo<NewQuoteLibrary>(() => ({ splits: data.paymentSplits, texts: textTemplates }), [data.paymentSplits, textTemplates])
  /* (UAT round 2026-11-01, wave A — item 5) the sample shows the template's revision look — R1 / R2 or one colour — once it isn't Words */
  const docData: DocData = useMemo(() => (source.kind === 'quote' ? source.data : withNewQuoteDefaults(source.kind === 'sample' ? withSampleRevision(sample, design) : emptyData, defaults, newQuoteLib)), [source, sample, emptyData, defaults, newQuoteLib, design])
  const fieldPreview = useMemo(() => fieldValues(docData, docTotals(docData), undefined, design.page.dateFormat), [docData, design.page.dateFormat])   /* (REG-569) what a {field} prints as, under the inspector's boxes */
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit')
  /* (the phone pass 2026-11-29 — REG-7395, "Paper is a viewer") a phone reads the template in the house viewer — fit to the width, one page a
     swipe, a pinch to zoom — never only the page shrunk to the screen (4px type); the page under the note stays its overview and opens it */
  const [paperOpen, setPaperOpen] = useState(false)
  const [paperW, setPaperW] = useState(0)
  const onPaperFit = useCallback((w: number) => setPaperW(w), [])
  const areaRef = useRef<HTMLDivElement>(null)
  const [areaW, setAreaW] = useState(0)
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => { for (const e of entries) setAreaW(e.contentRect.width) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const pageW = mm(PAPER_MM[design.page.paper].w)
  const fitZoom = areaW ? Math.min(1, Math.max(0.3, (areaW - 64) / pageW)) : 0.8   // (REG-542) fit never magnifies past actual size: at 1100 the page filled the width at 125% and read as a poster
  const zoom = zoomMode === 'fit' ? fitZoom : zoomMode
  const zoomTo = (d: 'in' | 'out' | 'fit' | '100') => {
    if (d === 'fit') { setZoomMode('fit'); return }
    if (d === '100') { setZoomMode(1); return }
    const i = ZOOMS.findIndex((z) => z >= zoom - 0.001)
    const next = d === 'in' ? ZOOMS[Math.min(ZOOMS.length - 1, (i < 0 ? ZOOMS.length - 1 : i) + 1)] : ZOOMS[Math.max(0, (i < 0 ? 0 : i) - 1)]
    setZoomMode(next ?? 1)
  }
  const [paginated, setPaginated] = useState<Paginated>({ pages: 1, pageOfBlock: {} })
  const onPaginated = useCallback((p: Paginated) => setPaginated((prev) => (prev.pages === p.pages && JSON.stringify(prev.pageOfBlock) === JSON.stringify(p.pageOfBlock) ? prev : p)), [])
  const [preview, setPreview] = useState(initialPreview)
  const [underlay, setUnderlay] = useState(false)
  const [underlayOpacity, setUnderlayOpacity] = useState(0.35)

  const onDesign = useCallback((fn: (d: TemplateDesign) => TemplateDesign, opts?: { coalesce?: string }) => set((d) => { const nd = fn(d.design); return nd === d.design ? d : { ...d, design: nd } }, opts), [set])
  const onDefaults = useCallback((patch: Partial<TemplateDefaults>, coalesce?: string) => set((d) => ({ ...d, defaults: { ...d.defaults, ...patch } }), coalesce ? { coalesce: `defaults:${coalesce}` } : undefined), [set])
  /* (REG-542) Removing a block or an element answers with a snackbar and Undo — a stray Backspace on a selected Items table is one press from gone. */
  const deleteBlock = useCallback((id: string) => {
    const b = docRef.current.design.blocks.find((x) => x.id === id); if (!b) return
    setSelection(null); onDesign((d) => removeBlock(d, id))
    snackbar({ message: `${BLOCK_LABEL[b.kind]} removed`, actionLabel: 'Undo', onAction: () => undo() })
  }, [onDesign, snackbar, undo])
  const deleteElement = useCallback((blockId: string, elId: string) => {
    const b = docRef.current.design.blocks.find((x) => x.id === blockId); const el = b && isCanvas(b) ? b.elements.find((x) => x.id === elId) : null; if (!b || !el) return
    setSelection({ blockId }); onDesign((d) => patchBlock(d, blockId, (x) => (isCanvas(x) ? { ...x, elements: x.elements.filter((y) => y.id !== elId) } : x)))
    snackbar({ message: `${ELEMENT_LABEL[el.kind]} removed`, actionLabel: 'Undo', onAction: () => undo() })
  }, [onDesign, snackbar, undo])
  /* (REG-618, parity Q-19) Reset this block: its settings back to a new block's, in the same place — one undo step, and the snackbar's Undo. */
  const resetBlock = useCallback((id: string) => {
    const b = docRef.current.design.blocks.find((x) => x.id === id); if (!b) return
    onDesign((d) => patchBlock(d, id, (x) => ({ ...defaultBlock(x.kind), id: x.id }) as Block))
    snackbar({ message: `${BLOCK_LABEL[b.kind]} reset`, actionLabel: 'Undo', onAction: () => undo() })
  }, [onDesign, snackbar, undo])
  /* (pending modules S11 — card held:quote-templates, 1.0's five cover presets) A look laid over the cover: its elements and background replace
     the cover's in one undo step, and the snackbar's Undo puts the cover back as it was. */
  const applyCoverLook = useCallback((id: string, key: CoverLookKey) => {
    const b = docRef.current.design.blocks.find((x) => x.id === id); if (!b || b.kind !== 'cover') return
    const look = coverLook(key, docRef.current.design.page.paper)
    onDesign((d) => patchBlock(d, id, (x) => (isCanvas(x) ? { ...x, elements: look.elements, background: look.background } : x)))
    setSelection({ blockId: id })
    snackbar({ key: 'cover-look', message: `Cover changed to ${COVER_LOOKS.find((l) => l.key === key)?.name ?? 'the look'}`, actionLabel: 'Undo', onAction: () => undo() })   // a second look replaces the line, so its Undo is the newest step
  }, [onDesign, snackbar, undo])
  const dragStart = useRef<EditorDoc | null>(null)
  const interactive = useMemo<Interactive>(() => ({
    selected: selection, zoom,
    onSelect: (s) => setSelection(s),
    onMoveElement: (blockId, elId, patch, done) => {
      if (!done) { if (!dragStart.current) dragStart.current = docRef.current; set((d) => ({ ...d, design: patchElement(d.design, blockId, elId, patch) }), { transient: true }) }
      else { const before = dragStart.current; dragStart.current = null; if (before) commit(before) }
    },
    onEditText: (blockId, elId, field, text) => set((d) => ({ ...d, design: elId ? patchElement(d.design, blockId, elId, { text } as never) : patchBlock(d.design, blockId, { [field]: text } as never) })),
  }), [selection, zoom, set, commit])

  /* ── keyboard: undo / redo / delete / escape ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t?.closest?.('[role="dialog"]')) return   // a dialog / drawer owns the keys while it is up
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') { if (typing) return; e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
      if (mod && e.key.toLowerCase() === 'y') { if (typing) return; e.preventDefault(); redo(); return }
      if (typing) return
      if (e.key === 'Escape') { setSelection(null); return }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault()
        const s = selection
        if (s.elementId) deleteElement(s.blockId, s.elementId); else deleteBlock(s.blockId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selection, undo, redo, deleteBlock, deleteElement])

  /* ── panes ── */
  const [leftTab, setLeftTab] = useState<LeftTab>(initialTab ?? 'structure')
  const [rightTab, setRightTab] = useState<'inspector' | 'reference'>('inspector')
  const [leftOpen, setLeftOpen] = useState(false)     // tablets: the panes as drawers
  const [rightOpen, setRightOpen] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [matchOpen, setMatchOpen] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  /* (Dane UAT, Figma 1546:29) Picking a part from the Page list brings it into view on the canvas when its start is off screen. */
  const revealBlock = (id: string) => requestAnimationFrame(() => {
    const area = areaRef.current
    const el = area?.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"]`)
    if (!area || !el) return
    const a = area.getBoundingClientRect(), r = el.getBoundingClientRect()
    if (r.top >= a.top && r.top <= a.bottom - 48) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    area.scrollTo({ top: Math.max(0, area.scrollTop + r.top - a.top - 24), behavior: still ? 'auto' : 'smooth' })
  })
  const selectAndInspect = (s: Selection) => { setSelection(s); if (s) revealBlock(s.blockId); if (compact && s) { setRightTab('inspector'); setRightOpen(true) } }

  const sources: SourceOption[] = [{ key: 'sample', label: 'Sample quote', sub: `${lineCount(sample)} lines` }, { key: 'empty', label: 'Empty quote' }, ...(origin?.quote && !quotes.some((q) => q.id === origin.quote!.id) ? [{ key: origin.quote.id, label: `${origin.quote.number} · ${origin.quote.leadName}`, sub: origin.quote.status }] : []), ...quotes.map((q) => ({ key: q.id, label: `${q.number} · ${q.leadName}`, sub: q.status }))]
  const pickSource = async (key: string) => {
    if (key === 'sample') { setSource({ kind: 'sample' }); return }
    if (key === 'empty') { setSource({ kind: 'empty' }); return }
    try { const d = await loadQuoteDocData(key); if (d) setSource({ kind: 'quote', id: key, data: d }); else snackbar({ message: 'That quote is gone' }) }
    catch { snackbar({ message: 'Couldn’t load the quote — please try again' }) }
  }
  const sourceKey = source.kind === 'quote' ? source.id : source.kind

  const publish = async (opts: { note: string; setDefault: boolean; updateDrafts: boolean; then: 'stay' | 'origin' }) => {
    setBusy(true)
    const wasAwaiting = !!meta.submitted
    try {
      await flush()
      const r = await publishTemplate(template.id, opts)
      /* (wave E, E7) a refusal is answered, not thrown — the rule reaches the snackbar ("only an Owner, an Admin or the backup approver …") */
      if (isRefusal(r)) { snackbar({ message: couldnt('publish', refusalOf(r.error)) }); return }
      setMeta((m) => ({ ...m, status: 'published', version: r.version, isDefault: m.isDefault || opts.setDefault, versions: [{ version: r.version, note: opts.note || (r.version === 1 ? 'First published' : ''), publishedAt: Date.now(), publishedBy: data.me ? { name: data.me.name, color: '' } : null }, ...m.versions] }))
      setPublishedJson(JSON.stringify({ design, defaults }))
      setMeta((m) => ({ ...m, submitted: null, reviewNote: null }))
      setPublishOpen(false)
      /* (REG-495) Opened from a quote: the quote moves to this template at the new version and the editor returns to it.
         Opened from a lead's Create Quote: the quote is started on this template and the quote editor opens. */
      if (opts.then === 'origin' && origin?.quote) {
        /* Already on this template: move its pinned version only (its client switches stay); otherwise pin it here. */
        if (origin.quote.templateId === template.id) await updateQuoteTemplateVersion(origin.quote.id); else await setQuoteTemplate(origin.quote.id, template.id)
        snackbar({ message: `${name} v${r.version} published — ${origin.quote.number} moved to v${r.version}` })
        /* (REG-579) The version moved; the quote's settings are its own until it says so — it asks "Apply defaults · Keep mine" on arrival. */
        router.push(withApply(origin.from ?? `/quotes/${origin.quote.id}`, template.id))
        return
      }
      if (opts.then === 'origin' && origin?.lead) {
        const id = await createQuote(origin.lead.id, template.id)
        snackbar({ message: `${name} published — quote started for ${origin.lead.name}` })
        router.push(withFrom(`/quotes/${id}`, origin.from))
        return
      }
      snackbar({ message: wasAwaiting ? `${name} approved and published${r.version > 1 ? ` as v${r.version}` : ''}` : r.version === 1 ? `${name} published` : `${name} v${r.version} published` })
      router.refresh()
    } catch { snackbar({ message: 'Couldn’t publish — please try again' }) }
    finally { setBusy(false) }
  }
  /* (REG-501) The designer's side: Publish becomes Submit for approval; the owner's side: Request changes sends it back with a note. */
  const submit = async (note: string) => {
    setBusy(true)
    try { await flush(); const r = await submitTemplate(template.id, note); if (isRefusal(r)) { snackbar({ message: couldnt('submit', refusalOf(r.error)) }); return } setMeta((m) => ({ ...m, submitted: { by: data.me ? { name: data.me.name, color: '' } : null, at: Date.now(), note }, reviewNote: null })); setSubmitOpen(false); snackbar({ message: 'Submitted for approval' }); router.refresh() }
    catch { snackbar({ message: 'Couldn’t submit — please try again' }) }
    finally { setBusy(false) }
  }
  const requestChanges = async (note: string) => {
    setBusy(true)
    try { const r = await requestTemplateChanges(template.id, note); if (isRefusal(r)) { snackbar({ message: couldnt('send the request', refusalOf(r.error)) }); return } setMeta((m) => ({ ...m, submitted: null, reviewNote: note || 'Changes requested' })); setChangesOpen(false); snackbar({ message: `Changes requested${meta.submitted?.by ? ` from ${meta.submitted.by.name}` : ''}` }); router.refresh() }
    catch { snackbar({ message: 'Couldn’t send the request — please try again' }) }
    finally { setBusy(false) }
  }
  /* (Dane UAT 3.23) Leaving a template that is not yet live — never published, or edited since — the page you land on says it was kept as a
     draft and what makes it reach quotes. A designer who still waits on approval leaves without one (the bar said so). */
  const noteDraft = (to: string) => {
    if (readOnly || deleted || (meta.status !== 'draft' && !hasChanges) || (gated && meta.submitted)) return
    const first = meta.status === 'draft'
    carrySnackbar(to, gated ? (first ? 'Saved as a draft — submit it for approval to use it on quotes' : 'Changes saved as a draft — submit them for approval to use them on quotes')
      : first ? 'Saved as a draft — publish it to use it on quotes' : 'Changes saved as a draft — publish them to use them on quotes')
  }
  const back = async () => { await flush(); const to = origin?.from ?? '/company/templates/quotes'; noteDraft(to); router.push(to) }   // the last edit is written before leaving
  const rollback = async (version: number) => {
    setBusy(true)
    try { const r = await rollbackTemplate(template.id, version); if (isRefusal(r)) { snackbar({ message: couldnt('roll back', refusalOf(r.error)) }); setBusy(false); return } snackbar({ message: `Rolled back to v${version}` }); window.location.reload() }
    catch { snackbar({ message: 'Couldn’t roll back — please try again' }); setBusy(false) }
  }
  const onMenu = async (a: TopbarMenuAction) => {
    if (a === 'gallery') { await flush(); noteDraft('/company/templates/quotes'); router.push('/company/templates/quotes'); return }
    if (a === 'start') { await flush(); router.push(`/quotes?new=${template.id}`); return }   // (REG-495) Tools › Quotes opens Create Quote on this template
    if (a === 'duplicate') { setBusy(true); try { await flush(); const id = await duplicateTemplate(template.id); router.push(`/templates/${id}`) } catch { snackbar({ message: 'Couldn’t duplicate — please try again' }); setBusy(false) } return }
    if (a === 'match') { setMatchOpen(true); return }
    if (a === 'preview') { setPreview(true); return }
    if (a === 'discard') { setDiscardOpen(true) }
  }
  const discard = async () => {
    setDiscardOpen(false); setBusy(true)
    try { const r = await orThrow(discardTemplateDraft(template.id)); if (r.removed) { router.push('/company/templates/quotes'); return } window.location.reload() }
    catch { snackbar({ message: 'Couldn’t discard — please try again' }); setBusy(false) }
  }
  const applyMatch = async (key: 'letter' | 'scope' | 'form' | 'presentation', file: string, reading?: Reading) => {
    setMatchOpen(false)
    const p = presetByKey(key)
    /* (pending modules S11) what reading the uploaded quote found — paper, columns, grouping, grand total, validity — lies on the design, and
       the whole change is one undo step the snackbar offers back */
    set((d) => { const r = applyReading(p.design(), d.defaults, reading); return { design: r.design, defaults: r.defaults } })
    setSelection(null)
    const parsed = parseSourceFile(file)
    setSourceFile(parsed); setRightTab('reference'); if (compact) setRightOpen(true)
    try { await setTemplateSource(template.id, { sourceFile: file }) } catch { snackbar({ message: 'The reference couldn’t be kept — the design still applied' }) }
    snackbar({ message: reading ? `Matched to the ${p.name} design` : `${p.name} design applied`, actionLabel: 'Undo', onAction: () => undo() })   // (S43B · F1-02) a picture is never "matched"
  }
  const detachReference = async () => { setSourceFile(null); setUnderlay(false); setRightTab('inspector'); try { await setTemplateSource(template.id, { sourceFile: null }) } catch { /* the next save carries on */ } }
  const onAddBlock = (kind: BlockKind) => { const r = addBlock(design, kind, selection?.blockId ?? null); onDesign(() => r.design); setSelection({ blockId: r.id }) }   /* built outside the updater: StrictMode runs updaters twice and the ids drifted */

  const savedLabel = save.error ? 'Not saved — retrying' : dirty ? 'Unsaved changes' : save.at ? houseSaved(save.at, Math.max(now, save.at)) : `Saved ${ago(save.at, now)}`   // (the calm UI build 2026-10-27, 4-43) the house "Saved …"
  /* (REG-542) With nothing to publish the button says so — "Published" — instead of a greyed "Publish changes" that invites a press. */
  const upToDate = !gated && !meta.submitted && meta.status !== 'draft' && !hasChanges
  /* (Dane UAT 10.14, Figma 1681:24) While a submission waits, the top bar's primary steps back to what the designer sees — a disabled
     "Awaiting approval" — and the review bar under it carries the decision (Request changes · Approve and publish), so the choice is made
     once, in one place. REG-501 otherwise as it was. */
  const reviewing = !!meta.submitted && data.canApprove
  const publishLabel = gated || reviewing ? (meta.submitted ? 'Waiting for approval' : meta.status === 'draft' ? 'Submit for approval' : 'Submit changes') : meta.status === 'draft' ? 'Publish' : upToDate ? 'Published' : 'Publish changes'
  const canPublish = !busy && !deleted && !reviewing && (gated ? !meta.submitted && (meta.status === 'draft' || hasChanges) : meta.status === 'draft' || hasChanges || !!meta.submitted)
  const onPublishPress = () => { if (gated) setSubmitOpen(true); else setPublishOpen(true) }
  const nextVersion = meta.status === 'draft' ? 1 : meta.version + 1
  /* (REG-523) While a submission waits, the designer's canvas is locked — the owner approves what was submitted, not what changed after. Approvers may still edit. */
  const awaitingLock = !!meta.submitted && !data.canApprove
  const readOnly = phone || awaitingLock

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const onTabKey = (e: React.KeyboardEvent) => {   /* (REG-542) arrow keys walk the tabs, the way a tablist should */
    const i = LEFT_TABS.indexOf(leftTab); const next = e.key === 'ArrowRight' ? LEFT_TABS[(i + 1) % LEFT_TABS.length] : e.key === 'ArrowLeft' ? LEFT_TABS[(i + LEFT_TABS.length - 1) % LEFT_TABS.length] : null
    if (next) { e.preventDefault(); setLeftTab(next); tabRefs.current[next]?.focus() }
  }
  const left = (
    <div className={styles.pane} data-testid="left-pane">
      <div className={styles.tabs} role="tablist" aria-label="Template" onKeyDown={onTabKey}>
        {LEFT_TABS.map((t) => (
          <button key={t} ref={(el) => { tabRefs.current[t] = el }} type="button" role="tab" aria-selected={leftTab === t} tabIndex={leftTab === t ? 0 : -1} className={styles.tab} data-on={leftTab === t || undefined} onClick={() => setLeftTab(t)}>{t === 'structure' ? 'Page' : t === 'brand' ? 'Brand' : 'New quotes'}{/* (the calm UI build 2026-10-27, W-274 — REG-569 named it New quotes) it read like a list of quotes */}</button>
        ))}
      </div>
      <div className={styles.paneBody} role="tabpanel">
        {leftTab === 'structure' ? <StructurePane design={design} selection={selection} pageOfBlock={paginated.pageOfBlock} pages={paginated.pages} onSelect={selectAndInspect} onDesign={onDesign} onAddBlock={onAddBlock} /> : null}
        {leftTab === 'brand' ? <BrandPane design={design} brand={brand} onDesign={onDesign} /> : null}
        {leftTab === 'defaults' ? <DefaultsPane defaults={defaults} textTemplates={textTemplates} paymentPresets={paymentPresets} onChange={onDefaults} published={meta.status !== 'draft'} unpublished={hasChanges} brandColors={brand.colors} twoGrades={data.twoGrades ?? null} /> : null}
      </div>
    </div>
  )
  const right = (
    <div className={styles.pane} data-testid="right-pane">
      {sourceFile ? (
        <div className={styles.tabs} role="tablist" aria-label="Details">
          <button type="button" role="tab" aria-selected={rightTab === 'inspector'} className={styles.tab} data-on={rightTab === 'inspector' || undefined} onClick={() => setRightTab('inspector')}>Edit</button>
          <button type="button" role="tab" aria-selected={rightTab === 'reference'} className={styles.tab} data-on={rightTab === 'reference' || undefined} onClick={() => setRightTab('reference')}>Reference</button>
        </div>
      ) : null}
      <div className={styles.paneBody}>
        {rightTab === 'reference' && sourceFile ? <ReferencePane file={sourceFile} underlay={underlay} onUnderlay={setUnderlay} opacity={underlayOpacity} onOpacity={setUnderlayOpacity} onDetach={() => { void detachReference() }} />
          : <Inspector design={design} brand={brand} selection={selection} onDesign={onDesign} onSelect={setSelection} onDeleteBlock={deleteBlock} onDeleteElement={deleteElement} onResetBlock={resetBlock} values={fieldPreview} trades={data.trades} sample={docData} onCoverLook={applyCoverLook} />}
      </div>
    </div>
  )

  /* (pending modules S10 — card held:maison-ai, "eight editors open an empty Maison AI sheet") The template's Maison AI, by rule from the page:
     whether new quotes can start from it (its status and what waits to be published, with Publish — or Submit — one press away), the quotes
     printing with it, and what a new quote starts with (the New quotes tab, a press away). *(invented copy: the answers' titles and lines)* */
  const aiFabRef = useRef<HTMLSpanElement>(null)
  const openDefaults = () => { setLeftTab('defaults'); if (compact) setLeftOpen(true) }
  const publishRow = (words: string) => ({ id: 'publish', label: gated ? `Submit ${words} for approval` : `Publish ${words}`, meta: gated ? 'An Owner or an Admin publishes it' : `As version ${meta.status === 'draft' ? 1 : meta.version + 1}`, run: onPublishPress })
  const maison: MaisonSuggestion[] = [
    { label: 'Can new quotes start from it?', answer: () => Promise.resolve(deleted
      ? { title: 'Not while it is deleted', text: 'Restore it first — the quotes already on it keep printing as they were.' }
      : meta.status === 'draft'
        ? { title: 'Not yet — it isn’t published', text: gated ? 'A new quote can start from it once an Owner or an Admin publishes it.' : 'A new quote can start from it once it is published.', rows: [publishRow('it')] }
        : hasChanges
          ? { title: `Yes — version ${meta.version}`, text: 'Your changes since aren’t on any quote yet. Quotes keep printing the published version until you publish again.', rows: [publishRow('the changes')] }
          : { title: `Yes — version ${meta.version}`, text: `New quotes start from it${meta.isDefault ? ' — it is the studio’s default' : ''}. Nothing waits to be published.` }) },
    { label: 'Which quotes print with it?', answer: { title: meta.usedBy ? `${meta.usedBy === 1 ? '1 quote prints' : `${meta.usedBy} quotes print`} with it` : 'No quote prints with it yet',
      text: 'A sent quote keeps the version it went out with; an open draft shows a banner when a new version is published, and its studio picks whether to update.' } },
    { label: 'What does a new quote start with?', answer: () => {
      const split = paymentPresets.find((x) => x.key === defaults.paymentPreset)?.label ?? 'The studio default'
      const text = (id: string | null) => (id ? textTemplates.find((t) => t.id === id)?.title ?? 'A template no longer there' : 'None')
      return Promise.resolve({ title: 'A new quote from it starts with', text: 'What the New quotes tab sets — once it is published.', rows: [
        { id: 'valid', label: `Valid for ${defaults.validityDays} days` },
        { id: 'split', label: `Payment schedule · ${split}` },
        { id: 'terms', label: `Terms · ${text(defaults.termsTemplateId)}` },
        { id: 'notes', label: `Notes · ${text(defaults.notesTemplateId)}` },
        { id: 'gst', label: defaults.gstEnabled ? 'GST on' : 'GST off' },
        { id: 'sign', label: defaults.signatureRequired ? 'The client signs online' : 'No client signature' },
        ...(defaults.starterGroups.length ? [{ id: 'groups', label: `Sections · ${defaults.starterGroups.join(', ')}` }] : []),
        { id: 'open', label: 'Change them on New quotes', run: openDefaults },
      ] })
    } },
  ]

  return (
    /* (pending calls 2026-11-03 — card v1-hex) every kit colour list here ends with the door to the kit's Colours — an Owner's or an Admin's */
    <KitColorDoorContext.Provider value={kitDoor}>
    <div className={styles.editor} data-preview={preview || undefined} data-readonly={readOnly || undefined}>
      <EditorTopbar name={name} onName={setName} status={meta.status} version={meta.version} isDefault={meta.isDefault} hasChanges={meta.status !== 'draft' && hasChanges} savedLabel={savedLabel} saving={save.saving} pages={paginated.pages}
                    source={sourceKey} sources={sources} onSource={(k) => { void pickSource(k) }} zoomLabel={`${Math.round(zoom * 100)}%`} onZoom={zoomTo}
                    canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} onHistory={() => setHistoryOpen(true)} preview={preview || readOnly} readOnly={readOnly} onPreview={setPreview}
                    onMenu={(a) => { void onMenu(a) }} publishLabel={publishLabel} canPublish={canPublish} onPublish={onPublishPress} approval={meta.submitted && (gated || reviewing) ? (reviewing ? 'you' : null) : undefined} onBack={() => { void back() }} hasReference={!!sourceFile} compact={compact}
                    originLabel={origin?.quote ? `Editing for ${origin.quote.number} · ${origin.quote.leadName}` : origin?.lead ? `For ${origin.lead.name}` : null} backLabel={origin?.quote ? `Back to ${origin.quote.number}` : origin?.lead ? `Back to ${origin.lead.name}` : 'Back to Quote templates'} canStart={meta.status === 'published'} />
      {/* (REG-542) A one-line orientation for the first visits, dismissed for good with Got it. (The restore 2026-10-31, R-223) back, as before
          the calm build; the inspector's empty state still says its three steps */}
      {!readOnly && !preview && !deleted && !hintSeen && !reviewing ? (
        <div className={styles.hint} role="note" data-testid="editor-hint">
          <Icon name="info" size={20} weight={300} />
          <span className={styles.hintText}>Click any part of the page to change it on the right. Everything is saved as you go — press <b>Publish</b> when it looks right.</span>
          <Button appearance="text" onPress={() => setHintSeen(true)}>Got it</Button>
        </div>
      ) : null}
      {readOnly ? <div className={styles.readOnlyNote}><Icon name="info" size={16} weight={300} /> <span className={styles.noteWords}>{awaitingLock && !phone ? 'Waiting for approval — the design is locked until it is published or changes are requested.' : 'Templates are edited on a tablet or computer. This is a view.'}</span>{phone && !preview ? <span className={styles.paperOpen}><Button appearance="text" iconStart={<Icon name="description" size={20} />} onPress={() => setPaperOpen(true)} data-testid="template-paper-open">See it as printed</Button></span> : null}</div> : null}
      {deleted ? (
        <div className={styles.readOnlyNote} data-testid="deleted-bar"><Icon name="delete" size={16} weight={300} /> {/* (the calm UI build 2026-10-27, W-408) a never-published draft says so — it printed nothing, so no "v0" */}{meta.status === 'draft' || !meta.version ? 'This draft is deleted.' : <>This template is deleted — the {meta.usedBy ? `${meta.usedBy} quote${meta.usedBy === 1 ? '' : 's'} on it keep` : 'quotes on it would keep'} printing v{meta.version}.</>} <Button appearance="text" isDisabled={busy} onPress={() => { setBusy(true); void restoreTemplate(template.id).then((r) => { if (isRefusal(r)) { snackbar({ message: couldnt('restore', refusalOf(r.error)) }); return } setDeleted(false); snackbar({ message: `${name} restored` }); router.refresh() }).catch(() => snackbar({ message: 'Couldn’t restore — please try again' })).finally(() => setBusy(false)) }}>Restore</Button></div>
      ) : null}
      {!readOnly && !deleted && (meta.submitted || meta.reviewNote) ? (
        <ReviewBar submitted={meta.submitted} reviewNote={meta.reviewNote} canApprove={data.canApprove} now={now} busy={busy} onApprove={() => setPublishOpen(true)} onRequestChanges={() => setChangesOpen(true)} onDismissNote={() => setMeta((m) => ({ ...m, reviewNote: null }))} />
      ) : null}
      <div className={styles.body}>
        {!preview && !compact ? <aside className={styles.left}>{left}</aside> : null}
        <div ref={areaRef} className={styles.area} data-testid="canvas-area">
          {compact && !preview && !readOnly ? (
            <div className={styles.paneToggles}>
              <Button appearance="outlined" variant="secondary" iconStart={<Icon name="view_list" size={20} />} onPress={() => setLeftOpen(true)}>Page</Button>
              <Button appearance="outlined" variant="secondary" iconStart={<Icon name="tune" size={20} />} onPress={() => setRightOpen(true)}>{selection ? 'Edit selection' : 'Edit'}</Button>
            </div>
          ) : null}
          <div className={styles.stage} onPointerDown={(e) => { if (e.target === e.currentTarget) setSelection(null) }} onClick={phone && readOnly && !preview ? () => setPaperOpen(true) : undefined}>
            {/* (Dane UAT, Figma g-watermark) the sample wears "Sample" across its pages in the editor alone — never on Preview, the print or the
                client's pages; a design with its own watermark keeps it */}
            <TemplateDocument design={design} brand={brand} data={docData} zoom={zoom} interactive={preview || readOnly ? undefined : interactive} onPaginated={onPaginated} watermark={source.kind === 'sample' && !design.page.watermark ? 'Sample' : undefined}
                              underlay={underlay && sourceFile?.data ? { src: sourceFile.data, opacity: underlayOpacity } : null} />
          </div>
        </div>
        {!preview && !compact ? <aside className={styles.right}>{right}</aside> : null}
      </div>
      {/* (round 19, ST-02 — REG-8323) a phone's view is read-only, and an Owner could not act on a submission there: the review bar is the view's foot — the
          note, Request changes, Approve and publish (the one filled button) */}
      {phone && !deleted && (meta.submitted || meta.reviewNote) ? (
        <ReviewBar foot submitted={meta.submitted} reviewNote={meta.reviewNote} canApprove={data.canApprove} now={now} busy={busy} onApprove={() => setPublishOpen(true)} onRequestChanges={() => setChangesOpen(true)} onDismissNote={() => setMeta((m) => ({ ...m, reviewNote: null }))} />
      ) : null}
      {phone ? (
        /* (the phone pass 2026-11-29 — REG-7395) the house viewer over the view: the pages fit to the width, a swipe a page, a pinch to zoom */
        <PaperViewer open={paperOpen} onClose={() => setPaperOpen(false)} title={name} subtitle={`${paginated.pages} ${paginated.pages === 1 ? 'page' : 'pages'}`} backLabel={`Back to ${name}`} onFit={onPaperFit}>
          <TemplateDocument design={design} brand={brand} data={docData} zoom={paperW ? Math.max(0.3, paperW / pageW) : 0.45} watermark={source.kind === 'sample' && !design.page.watermark ? 'Sample' : undefined} />
        </PaperViewer>
      ) : null}
      {compact ? <>
        <Drawer open={leftOpen} onClose={() => setLeftOpen(false)} title="This template" label="Template panes" width="narrow">{left}</Drawer>
        <Drawer open={rightOpen} onClose={() => setRightOpen(false)} title={rightTab === 'reference' ? 'Reference' : 'Edit'} label="Edit the selection" width="narrow">{right}</Drawer>
      </> : null}
      <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} name={name} nextVersion={nextVersion} isDefault={meta.isDefault} usedBy={meta.usedBy} busy={busy} onPublish={(o) => { void publish(o) }}
                     origin={origin?.quote && origin.quote.status !== 'Draft' ? null : origin?.quote ? { kind: 'quote', label: `${origin.quote.number} · ${origin.quote.leadName}` } : origin?.lead ? { kind: 'lead', label: origin.lead.name } : null}
                     approve={meta.submitted ? { by: meta.submitted.by?.name ?? 'A designer', note: meta.submitted.note } : null} />
      <NoteDialog open={submitOpen} title="Submit for approval" label="What changed" help="An Owner or Admin sees this with the template, then approves and publishes it or asks for changes." action="Submit" busy={busy} onClose={() => setSubmitOpen(false)} onSubmit={(n) => { void submit(n) }} />
      <NoteDialog open={changesOpen} title="Request changes" label="What to change" help={`Goes back to ${meta.submitted?.by?.name ?? 'the designer'} at the top of their editor. The template stays as it is until they submit again.`} action="Send request" busy={busy} onClose={() => setChangesOpen(false)} onSubmit={(n) => { void requestChanges(n) }} />
      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} versions={meta.versions} current={meta.version} now={now} busy={busy} canRollback={!gated && !deleted} onRollback={(v) => { setHistoryOpen(false); void rollback(v) }} />
      <RecreateDialog open={matchOpen} brand={brand} sample={sample} onClose={() => setMatchOpen(false)} onCreate={(k, _n, f, r) => { void applyMatch(k, f, r) }} applyLabel="Apply to this template" title="Upload your existing quote" />
      <ConfirmDialog open={discardOpen} title={meta.status === 'draft' ? 'Delete this draft?' : `Discard the edits since v${meta.version}?`} confirmLabel={meta.status === 'draft' ? 'Delete' : 'Discard'}
                     message={meta.status === 'draft' ? 'The template was never published; deleting it can’t be undone.' : `The template goes back to v${meta.version} as published. The edits since are lost.`}
                     onCancel={() => setDiscardOpen(false)} onConfirm={() => { void discard() }} />
      <MaisonAiSheet open={aiOpen} suggestions={maison} onClose={() => setAiOpen(false)} anchorRef={aiFabRef} />   {/* (pending modules S10) the shell's one sheet; the FAB's own press toggles it (REG-153) */}
      <span ref={aiFabRef} style={{ display: 'contents' }}><MaisonFab onPress={() => setAiOpen((o) => !o)} /></span>
    </div>
    </KitColorDoorContext.Provider>
  )
}
