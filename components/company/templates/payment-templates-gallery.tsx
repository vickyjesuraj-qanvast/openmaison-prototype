'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DropdownDivider, DropdownItem } from '@/components/leads/dropdown'
import { useRun } from '@/components/leads/tasks/use-run'
import { MetaChip } from '@/components/om/meta-chip'
import { templateKind } from '@/lib/company/sections'
import { DEFAULT_SPLIT_ID, isFixedRow, ruleWords, splitWord, sumPct } from '@/lib/quotes/payments'
import type { PaymentTemplateRow, PaymentTemplatesData } from '@/lib/company/payment-templates'
import { createPaymentTemplate, deletePaymentTemplate, deletePaymentTemplatesForever, duplicatePaymentTemplate, emptyPaymentTemplateTrash, renamePaymentTemplate, restorePaymentTemplates } from '@/app/company/payment-templates-actions'
import { LibraryGallery, newIdOf, reasonOf, type LibraryItem } from './library-gallery'
import styles from './library-gallery.module.css'
import { templateChangeBlock, templatePurgeBlock, templateRestoreBlock } from '@/lib/company/template-rules'
import { folderBlock, type Folder } from '@/lib/company/folder-libraries'
import { useHere } from '@/components/om/use-here'
import { paymentScheduleName } from '@/lib/templates/payment-name'

type Row = PaymentTemplateRow & LibraryItem
/* (the calm UI build 2026-10-27, W-509) the seeded default reads "10/30/30/30" with its Studio default chip — the split said once */
/* (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") Settings' list leaves this list a 1074 frame at 1440; it needs 1130, so
   Updated by rests there (one press away in Column settings). The
   width is the window it fits with nothing beside the page (its need + the 126 of rail and gutters) — inside the frame read less the list. */
const REST_BELOW = { by: 1256 } as const
const toRow = (t: PaymentTemplateRow): Row => ({ ...t, title: paymentScheduleName(t.id, t.name) })
/** (the calm UI build 2026-10-27, the UI audit's 4-36 · W-049) the card's second line, only once it is used. */
const usedLine = (t: PaymentTemplateRow) => `Default on ${t.usedBy} quote ${t.usedBy === 1 ? 'template' : 'templates'}`

/**
 * Company › Templates › Payments (REG-538): the milestone splits as a library — the four presets seeded, the studio's own
 * beside them (from the Payment Schedule's "Save this split as a template", or New template ▾ here). A card draws the split
 * as one bar; the editor sets names, shares and due rules. The studio default (10/30/30/30) cannot be deleted: every fallback lands on it.
 */
export function PaymentTemplatesGallery({ data, from, folders = [] }: { data: PaymentTemplatesData; from?: string; folders?: Folder[] }) {
  const { templates, deleted, now } = data
  const router = useRouter()
  const { fail } = useRun()
  const kind = templateKind('payments')!
  const here = useHere('/company/templates/payments')   // (round 3) the open folder and search ride along
  const open = useCallback((id: string) => router.push(`/templates/payments/${id}?from=${encodeURIComponent(here)}`), [router, here])
  /* (wave E, E7) a refusal answers { error: the rule } — said after "Couldn’t …", never an editor opened on "[object Object]" */
  const create = async (fn: () => Promise<unknown>, what: string) => { try { open(await newIdOf(fn())) } catch (e) { fail(what, reasonOf(e)) } }
  const balanced = (t: PaymentTemplateRow) => Math.abs(sumPct(t.rows) - 100) < 0.005

  return (
    <LibraryGallery<Row> kind={kind} from={from} folders={{ library: 'payments', list: folders, block: folderBlock(data.viewer) }} items={templates.map(toRow)} deleted={deleted.map(toRow)} now={now} ariaLabel="Payment templates" mayChange={(t) => templateChangeBlock(data.viewer, t.createdBy)} tableKey="payment-templates" restBelow={REST_BELOW}
      newMenu={(close, place) => (<>   {/* (Dane UAT 3.03) a split made inside a folder is filed there */}
        <DropdownItem onSelect={() => { close(); void create(() => createPaymentTemplate({ source: { kind: 'blank' }, folderId: place.folderId }), 'create the template') }}>Blank split</DropdownItem>
        <DropdownDivider />
        <DropdownItem onSelect={() => { close(); void create(() => createPaymentTemplate({ source: { kind: 'copy', id: DEFAULT_SPLIT_ID }, folderId: place.folderId }), 'create the template') }}>Start from Default 10/30/30/30</DropdownItem>
      </>)}
      filters={[{ key: 'preset', label: 'Studio presets', test: (t) => t.isPreset }, { key: 'own', label: 'Your own', test: (t) => !t.isPreset }]} filterLabel="Kind"   /* (the calm UI build 2026-10-27, W-383) named by what it filters */
      searchText={(t) => t.rows.map((r) => r.name).join(' ')}
      thumb={(t) => (
        <span className={styles.split}>
          {/* (pending calls 2026-11-03, card p1-c7) a fee first reads as its amount, a short step on the bar */}
          <span className={styles.splitBar}>{t.rows.map((r, i) => <span key={i} className={styles.splitSeg} style={{ flex: `${isFixedRow(r, i) ? 12 : Math.max(r.pct, 1)} 0 0` }} />)}</span>
          <span className={styles.splitRows}>{t.rows.slice(0, 4).map((r, i) => <span key={i} className={styles.splitRow}><span>{r.name}</span><span>{isFixedRow(r, i) ? `S$${Math.round(r.fixedMinor! / 100).toLocaleString('en-SG')}` : `${Number.isInteger(r.pct) ? r.pct : r.pct.toFixed(1)}%`}</span></span>)}{t.rows.length > 4 ? <span className={styles.checkMore}>+{t.rows.length - 4} more</span> : null}</span>
        </span>
      )}
      glyph={(t) => <span className={styles.glyphSplit}>{t.rows.map((r, i) => <span key={i} style={{ flex: `${isFixedRow(r, i) ? 12 : Math.max(r.pct, 1)} 0 0` }} />)}</span>}
      /* (the calm UI build 2026-10-27, the UI audit's 4-36 · W-262) the one fact that tells the cards apart — the split, or the count of payments
         where the name already is the split */
      meta={(t) => [t.title === splitWord(t.rows) ? `${t.rows.length} ${t.rows.length === 1 ? 'payment' : 'payments'}` : splitWord(t.rows), balanced(t) ? null : `adds up to ${sumPct(t.rows)}%`,
        t.rule ? `for quotes ${ruleWords(t.rule)}` : null].filter(Boolean).join(' · ')}   /* (UAT round 2026-11-01, row 414) its rule, its basis said */
      usage={(t) => (t.usedBy === 0 ? 'Not a default anywhere' : usedLine(t))}
      /* (the restore 2026-10-31, R-227 · R-228) the card's foot is the gallery's own again — its usage ("Not a default anywhere" too) · edited … by … */
      usageWord={(t) => (t.usedBy === 0 ? '--' : `${t.usedBy} quote template${t.usedBy === 1 ? '' : 's'}`)}
      chips={(t) => <>{t.id === DEFAULT_SPLIT_ID ? <MetaChip kind="fact">Studio default</MetaChip> : null}{!balanced(t) ? <MetaChip>Not 100%</MetaChip> : null}</>}
      columns={[
        { key: 'split', label: 'Split', track: '200px', cell: (t) => <span className={styles.oneLine}>{splitWord(t.rows)}</span> },
        { key: 'milestones', label: 'Payments', track: '120px', sortable: (t) => t.rows.length, cell: (t) => <span>{t.rows.length}</span> },
        { key: 'used', label: 'Default on', track: '160px', sortable: true, cell: (t) => (t.usedBy > 0 ? <span>{t.usedBy} quote template{t.usedBy === 1 ? '' : 's'}</span> : <span className={styles.muted}>—</span>) },
      ]}
      onOpen={(t) => open(t.id)}
      onDuplicate={(t) => create(() => duplicatePaymentTemplate(t.id), 'duplicate the template')}
      onRename={(t, name) => renamePaymentTemplate(t.id, name)}
      onDelete={(t) => { if (t.id === DEFAULT_SPLIT_ID) throw new Error('default'); return deletePaymentTemplate(t.id) }}
      deleteMessage={(t) => (t.id === DEFAULT_SPLIT_ID ? 'The studio default cannot be deleted — every quote that names no split falls back to it.' : t.usedBy ? `${t.usedBy} quote ${t.usedBy === 1 ? 'template names' : 'templates name'} it — new quotes from them fall back to the studio default until you pick another. Quotes already on this split keep their schedule.` : 'Quotes already on this split keep their schedule. You can restore it from Deleted templates.')}
      onRestore={(ids) => restorePaymentTemplates(ids)} onDeleteForever={(ids) => deletePaymentTemplatesForever(ids)} onEmptyTrash={() => emptyPaymentTemplateTrash()}
      /* (verify round 3) the Deleted sheet offers only what the server allows — Restore and Delete Forever on a split the viewer made (or any,
         for an Owner or an Admin), the rule said in the row with its author's name — a preset, which no one wrote, an Owner's or an Admin's */
      restoreBlock={(t) => templateRestoreBlock(data.viewer, t.createdBy, t.author)} purgeRule={(t) => templatePurgeBlock(data.viewer, t.createdBy, t.author)}
      keepReason={(t) => (t.usedBy > 0 ? `${t.usedBy} quote ${t.usedBy === 1 ? 'template names' : 'templates name'} it — restore it instead` : null)}
      deletedMeta={{ label: 'Split', value: (t) => splitWord(t.rows) }}
      empty={{ title: 'No payment templates yet', help: 'Save a quote’s schedule as a template from its Payment schedule, or start a split here.',
        /* (REG-735) the first run carries New ▾'s rows: the studio's default split first */
        start: () => ({ primary: { label: 'Start from Default 10/30/30/30', onPress: () => { void create(() => createPaymentTemplate({ source: { kind: 'copy', id: DEFAULT_SPLIT_ID } }), 'create the template') } },
          secondary: { label: 'Blank split', onPress: () => { void create(() => createPaymentTemplate({ source: { kind: 'blank' } }), 'create the template') } } }) }} />
  )
}
