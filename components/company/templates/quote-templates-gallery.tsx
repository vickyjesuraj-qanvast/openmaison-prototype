'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { MetaChip } from '@/components/om/meta-chip'
import { ApprovalMark } from '@/components/om/approval-mark'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownDivider, DropdownItem } from '@/components/leads/dropdown'
import { useRun } from '@/components/leads/tasks/use-run'
import { TemplateThumb } from '@/components/templates/render/document'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { HouseStyleDialog } from './house-style-dialog'
import { PRESETS } from '@/lib/templates/presets'
import { RecreateDialog } from './recreate-dialog'
import { createTemplate, deleteTemplate, deleteTemplatesForever, duplicateTemplate, emptyTemplateTrash, renameTemplate, restoreTemplates, setDefaultTemplate } from '@/app/company/templates-actions'
import { LibraryGallery, newIdOf, reasonOf, type LibraryColumn, type LibraryItem } from './library-gallery'
import { templateKind } from '@/lib/company/sections'
import { TEMPLATE_DEFAULT_RULE, TEMPLATE_RUNNER_RULE } from '@/lib/company/template-rules'
import { FOLDER_RULE, type Folder } from '@/lib/company/folder-libraries'
import type { TemplatesData } from '@/lib/templates/queries'
import type { TemplateSummary } from '@/lib/templates/model'
import { ago } from '@/lib/templates/ago'
import { withFrom } from '@/lib/nav'
import styles from './quote-templates-gallery.module.css'
import table from './templates-table.module.css'
import { useHere } from '@/components/om/use-here'

type Row = LibraryItem & { t: TemplateSummary }

/** The one stamp the card's status line and the row's Updated column share: a published template's publish time, a draft's edit time. */
export const updatedStamp = (t: TemplateSummary) => (t.status === 'published' && !t.hasDraft ? t.publishedAt ?? t.updatedAt : t.updatedAt)
/* (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") Settings' list leaves this list a 1074 frame at 1440; it needs 1122, so
   Updated by rests there (one press away in Column settings). The
   width is the window it fits with nothing beside the page (its need + the 126 of rail and gutters) — inside the frame read less the list. */
const REST_BELOW = { by: 1248 } as const
const toRow = (t: TemplateSummary): Row => ({
  id: t.id, title: t.name, createdAt: new Date(t.createdAt), updatedAt: new Date(updatedStamp(t) ?? t.createdAt),
  author: t.updatedBy?.name ?? null, authorColor: t.updatedBy?.color ?? null, usedBy: t.usedBy, deletedAt: t.deletedAt ? new Date(t.deletedAt) : null, folderId: t.folderId, t,
})
/** (REG-538) The Deleted sheet names who deleted it — a quote template keeps no author. */
const toDeletedRow = (t: TemplateSummary): Row => ({ ...toRow(t), author: (t.deletedBy ?? t.updatedBy)?.name ?? null, authorColor: (t.deletedBy ?? t.updatedBy)?.color ?? null })

/**
 * Company › Templates › Quotes (REG-485): every quote template as a card — its real first page, the status (Draft · Published vN ·
 * Default), who touched it and when, how many live quotes use it — with New ▾ (Blank · a ready-made design · upload the quote sent
 * today, REG-500) and a kebab per card. A card opens the editor.
 * (REG-664) On the shared gallery now (library-gallery.tsx, REG-538 — it was modelled on this page and the two had drifted apart): the
 * same segments, ribbons, status line and menus, plus what the other libraries already had — sorting, the portal menus, the house
 * search-empty state — and folders, the owner's ask (2026-09-25), with Move to Folder and a selection for many at once.
 */
export function QuoteTemplatesGallery({ data, from, folders = [], initialFilter }: { data: TemplatesData; from?: string; folders?: Folder[]; /** (round 19, ST-04) open on this filter ('awaiting': Settings' count of what waits) */ initialFilter?: string }) {
  const { templates, deleted, brand, sample, now, approval, canRun } = data
  const router = useRouter()
  const { run, fail } = useRun()
  const phone = useMediaQuery(MOBILE)
  const snackbar = useSnackbar()
  /* (Dane UAT 3.03) The two dialogs New ▾ opens remember the folder that was open — the template they make is filed there */
  const [houseOpen, setHouseOpen] = useState(false)
  const [recreateOpen, setRecreateOpen] = useState(false)
  const [at, setAt] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const kind = templateKind('quotes')!
  const here = useHere('/company/templates/quotes')   // (round 3) the open folder and search ride along

  const open = (id: string) => router.push(withFrom(`/templates/${id}`, here))   /* (REG-465) Back returns here */
  /* (wave E, E7) a refusal answers { error: the rule } — said after "Couldn’t …", never an editor opened on "[object Object]" */
  const create = async (fn: (folderId: string | null) => Promise<unknown>, what: string, folderId: string | null = null) => {
    if (busy) return
    setBusy(true)
    try {
      const id = await newIdOf(fn(folderId))
      /* (Dane UAT 3.03) Made inside a folder, it is filed there (createTemplate checks the rule). A quote template keeps no author, so only an
         Owner or an Admin files one: anyone else's lands at the top of Quotes — the page stays to say where, with the way into the editor. */
      if (folderId && !canRun) {
        snackbar({ message: `The new template is in Quotes, not ${folders.find((f) => f.id === folderId)?.name ?? 'that folder'} — only an Owner or an Admin files quote templates in folders`, actionLabel: 'Open', onAction: () => router.push(`/templates/${id}`) })
        router.refresh(); return
      }
      router.push(`/templates/${id}`)
    }
    catch (e) { fail(what, reasonOf(e)) }
    finally { setBusy(false) }
  }
  const statusLine = (t: TemplateSummary) => {
    const who = t.updatedBy ? ` by ${t.updatedBy.name}` : ''
    if (t.submitted) return `Waiting for approval · ${t.submitted.by?.name ?? 'a designer'} · ${ago(t.submitted.at, now)}${t.status === 'published' ? ` · v${t.version} still prints` : ''}`   /* REG-501 */
    if (t.status === 'draft') return `Draft · edited ${ago(t.updatedAt, now)}${who}`
    /* (REG-577) With edits after the publish the line tells both in order. */
    if (t.hasDraft) return `Published v${t.version} · ${ago(t.publishedAt ?? t.updatedAt, now)} · edited ${ago(t.updatedAt, now)}${who}`
    return `Published v${t.version} · ${ago(updatedStamp(t), now)}${who}`
  }
  const usage = (t: TemplateSummary) => (t.usedBy === 0 ? 'Not used yet' : `Used by ${t.usedBy} quote${t.usedBy === 1 ? '' : 's'}`)
  const status = (t: TemplateSummary) => {
    if (t.submitted) return { word: 'Waiting for approval', tone: 'await' as const, note: `${t.submitted.by?.name ?? 'a designer'} · ${ago(t.submitted.at, now)}${t.status === 'published' ? ` · v${t.version} still prints` : ''}` }
    if (t.status === 'draft') return { word: 'Draft', tone: 'draft' as const, note: null }
    return { word: `Published v${t.version}`, tone: 'published' as const, note: t.hasDraft ? `edited since v${t.version}` : null }   /* (REG-577) */
  }
  const runner = canRun ? null : TEMPLATE_RUNNER_RULE
  /* (REG-505) The list's columns between Template and Updated: Status · Used by · Paper. */
  const columns: LibraryColumn<Row>[] = [
    { key: 'status', label: 'Status', track: '236px', sortable: (r) => (r.t.submitted ? 0 : r.t.status === 'draft' ? 1 : 2),
      cell: (r) => { const s = status(r.t); return <span className={table.status}>{s.tone === 'await' ? <span className={table.statusWord} data-tone="await"><ApprovalMark who={canRun ? 'you' : null} /></span> : <span className={table.statusWord} data-tone={s.tone}>{s.word}</span>}{s.note ? <span className={table.statusNote}>{s.note}</span> : null}</span> } },
    { key: 'used', label: 'Used by', track: '140px', sortable: true,
      cell: (r) => (r.t.usedBy > 0 ? <Link href={`/quotes?template=${r.t.id}`} className={table.usedLink} aria-label={`Quotes on ${r.t.name}`}>{r.t.usedBy} quote{r.t.usedBy === 1 ? '' : 's'}</Link> : <span className={table.muted}>Not used yet</span>) },
    { key: 'paper', label: 'Paper', track: '96px', cell: (r) => r.t.paper },
  ]
  /* (REG-666) Each template counts once, under the status its card shows — the ribbon's order: awaiting approval first, then published
     or draft — so the choices add up to All (a submitted draft was counted twice). Awaiting approval is a to-do: its chip shows while
     something here waits. */
  const filters = [
    ...(approval === 'required' || templates.some((t) => !!t.submitted) ? [{ key: 'awaiting', label: 'Waiting for approval', test: (r: Row) => !!r.t.submitted, attention: (n: number) => `${n} ${n === 1 ? 'approval' : 'approvals'}` }]   /* (the calm UI build 2026-10-27, T-01) the state reads Waiting for approval, the to-do chip counts Approvals */ : []),
    { key: 'published', label: 'Published', test: (r: Row) => r.t.status === 'published' && !r.t.submitted },
    { key: 'draft', label: 'Drafts', test: (r: Row) => r.t.status === 'draft' && !r.t.submitted },
  ]

  return (
    <LibraryGallery<Row> kind={kind} from={from} items={templates.map(toRow)} deleted={deleted.map(toDeletedRow)} now={now} ariaLabel="Quote templates" tableKey="quote-templates" restBelow={REST_BELOW}
      folders={{ library: 'quotes', list: folders, block: canRun ? null : FOLDER_RULE }}   /* canRun = an Owner or an Admin, the folder rule */
      filters={filters} filterLabel="Status" initialFilter={initialFilter}
      newMenu={(close, place) => (
        <>
          <DropdownItem onSelect={() => { close(); void create((folderId) => createTemplate({ source: { kind: 'blank' }, folderId }), 'create the template', place.folderId) }}>Blank template</DropdownItem>
          <DropdownItem onSelect={() => { close(); setAt(place.folderId); setHouseOpen(true) }}>Use a ready-made design</DropdownItem>
          <DropdownDivider />
          <DropdownItem onSelect={() => { close(); setAt(place.folderId); setRecreateOpen(true) }}>Upload my existing quote</DropdownItem>
        </>
      )}
      thumb={(r) => (
        <>
          <span className={styles.page}><TemplateThumb design={r.t.design} brand={brand} data={sample} width={phone ? 150 : 200} /></span>
          {r.t.submitted ? <span className={styles.ribbon} data-tone="await"><ApprovalMark who={canRun ? 'you' : null} /></span> : r.t.status === 'draft' ? <span className={styles.ribbon}>Draft</span> : r.t.hasDraft ? <span className={styles.ribbon} data-tone="edits">Edited since v{r.t.version}</span> : null}
        </>
      )}
      glyph={(r) => <span className={styles.listPage}><TemplateThumb design={r.t.design} brand={brand} data={sample} width={36} /></span>}   /* (REG-820) the page fills the square, top first */
      meta={(r) => statusLine(r.t)}
      usage={(r) => usage(r.t)}
      /* (the restore 2026-10-31, R-228 · R-229) the foot as before the calm build: its usage ("Not used yet" too) · the paper · rebuilt from your quote */
      foot={(r) => <>{r.t.usedBy > 0 ? <Link href={`/quotes?template=${r.t.id}`} className={styles.usedLink} aria-label={`Quotes on ${r.t.name}`}>{usage(r.t)}</Link> : usage(r.t)} · {r.t.paper}{r.t.sourceFile ? ' · rebuilt from your quote' : ''}</>}
      chips={(r) => (r.t.isDefault ? <MetaChip kind="fact">Default</MetaChip> : null)}
      columns={columns}
      onOpen={(r) => open(r.id)}
      openLabel="Edit"
      kebab={(r) => [
        { label: 'New quote from this template', onSelect: () => router.push(`/quotes?new=${r.id}`), disabled: r.t.status !== 'published', title: r.t.status !== 'published' ? 'Publish it first' : undefined },
        { label: 'Set as default', onSelect: () => { void run('set the default', () => setDefaultTemplate(r.id), `${r.t.name} is the default template`) },
          disabled: !canRun || r.t.isDefault || r.t.status !== 'published', title: !canRun ? TEMPLATE_DEFAULT_RULE : r.t.isDefault ? 'Already the default' : r.t.status !== 'published' ? 'Publish it first' : undefined },
      ]}
      onDuplicate={(r) => create(() => duplicateTemplate(r.id), 'duplicate the template')}
      onRename={(r, name) => renameTemplate(r.id, name)}
      mayChange={() => runner}
      deleteBlock={(r) => (r.t.isDefault ? 'The default can’t be deleted' : r.t.submitted ? 'Waiting for approval — approve or request changes first' : null)}
      onDelete={(r) => deleteTemplate(r.id)}
      deleteMessage={(r) => (r.t.usedBy ? `${r.t.usedBy} quote${r.t.usedBy === 1 ? ' is' : 's are'} on this template. ${r.t.usedBy === 1 ? 'It keeps' : 'They keep'} printing as ${r.t.usedBy === 1 ? 'it is' : 'they are'}; no new quote can start on it. You can restore it from Deleted templates.` : 'No quote is on it. You can restore it from Deleted templates.')}
      onRestore={(ids) => restoreTemplates(ids)}
      onDeleteForever={(ids) => deleteTemplatesForever(ids)}
      onEmptyTrash={() => emptyTemplateTrash()}
      keepReason={(r) => (r.t.usedBy > 0 ? `${r.t.usedBy} quote${r.t.usedBy === 1 ? ' prints' : 's print'} through it — restore it instead` : null)}
      restoreBlock={() => runner} purgeBlock={runner}
      deletedMeta={{ label: 'Version', value: (r) => (r.t.version ? `v${r.t.version}` : 'Never published') }}
      usageWord={(r) => (r.t.usedBy === 0 ? '--' : `${r.t.usedBy} quote${r.t.usedBy === 1 ? '' : 's'}`)}
      deletedByLabel="Deleted by" deletedUsageLabel="On quotes"
      empty={{ title: 'No templates yet', help: 'Use a ready-made design, or upload the quote you send today and we’ll rebuild it.',
        /* (REG-735) the first run carries New ▾'s rows: a studio arriving already sends a quote, so rebuilding it leads; blank second; the
           ready-made designs are the library's samples, drawn with the studio's brand — a press starts a template on one */
        start: () => ({ primary: { label: 'Upload my existing quote', icon: 'upload_file', onPress: () => { setAt(null); setRecreateOpen(true) } },
          secondary: { label: 'Blank template', onPress: () => { void create(() => createTemplate({ source: { kind: 'blank' } }), 'create the template') } } }),
        samples: { label: 'Or start from a ready-made design', node: (
          <div className={styles.ready} role="list" aria-label="Ready-made designs">
            {PRESETS.map((d) => (
              <button key={d.key} type="button" role="listitem" className={styles.readyTile} disabled={busy} data-testid="ready-made"
                      onClick={() => { void create(() => createTemplate({ name: d.name, source: { kind: 'preset', key: d.key } }), 'create the template') }}>
                <span className={styles.readyWell}><span className={styles.readyPage}><TemplateThumb design={d.design()} brand={brand} data={sample} width={phone ? 104 : 124} /></span></span>
                <span className={styles.readyName}>{d.name}</span>
              </button>
            ))}
          </div>
        ) } }}>
      <HouseStyleDialog open={houseOpen} brand={brand} sample={sample} onClose={() => setHouseOpen(false)}
                        onCreate={(key, name) => { setHouseOpen(false); void create((folderId) => createTemplate({ name, source: { kind: 'preset', key }, folderId }), 'create the template', at) }} />
      <RecreateDialog open={recreateOpen} brand={brand} sample={sample} onClose={() => setRecreateOpen(false)}
                      onCreate={(key, name, sourceFile, reading) => { setRecreateOpen(false); void create((folderId) => createTemplate({ name, source: { kind: 'preset', key, sourceFile, reading }, folderId }), 'create the template', at) }} />
    </LibraryGallery>
  )
}
