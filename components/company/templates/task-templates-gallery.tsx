'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DropdownDivider, DropdownItem } from '@/components/leads/dropdown'
import { useRun } from '@/components/leads/tasks/use-run'
import { Icon } from '@/components/om/icon'
import { PickLeadDialog } from '@/components/contracts/pick-lead-dialog'
import { templateKind } from '@/lib/company/sections'
import type { TaskTemplateRow, TaskTemplatesData } from '@/lib/company/task-templates'
import { addTaskTemplateToLead, createTaskTemplate, deleteTaskTemplate, deleteTaskTemplatesForever, duplicateTaskTemplate, emptyTaskTemplateTrash, renameTaskTemplate, restoreTaskTemplates } from '@/app/company/task-templates-actions'
import { LibraryGallery, newIdOf, reasonOf, settle, type LibraryItem } from './library-gallery'
import styles from './library-gallery.module.css'
import { templateChangeBlock, templatePurgeBlock, templateRestoreBlock } from '@/lib/company/template-rules'
import { folderBlock, type Folder } from '@/lib/company/folder-libraries'
import { useHere } from '@/components/om/use-here'
import { countOf, wordsFor } from '@/lib/menu/model'
import { MetaChip } from '@/components/om/meta-chip'
import { usualDeleteLine, usualNoSteps, usualRefusal } from '@/lib/leads/usual-todos'   // (To-dos round 2, 2026-11-20 — D12) your usual to-dos
import { useAddedUndo, useUsualMark } from '@/components/leads/tasks/usual-todos'

type Row = TaskTemplateRow & LibraryItem
/* (One Settings 2026-11-28, fx13-f — Vicky: "go with your recommendations") Settings' list leaves this list a 1074 frame at 1440; it needs 1120, so
   Updated by rests there (one press away in Column settings). The
   width is the window it fits with nothing beside the page (its need + the 126 of rail and gutters) — inside the frame read less the list. */
const REST_BELOW = { by: 1246 } as const
const toRow = (t: TaskTemplateRow): Row => ({ ...t, title: t.name, updatedAt: t.updatedAt ?? t.createdAt })

/**
 * Company › Templates › Tasks (REG-538): the checklists the team saves from a lead's tasks — a card per template with its
 * first steps, "n steps · keeps members / description", "Added to n leads"; New template ▾ (Blank · From a lead's tasks…);
 * the kebab's "Add to a lead…". Open lands in the task template editor. Manage Templates in the Tasks tab comes here.
 * (the to-do consistency round 2026-11-20 — #2 · D1 · D4; his "please make sure all the task related are absolutely consistent") The card's
 * excerpt draws each to-do with the list's ring (K4: a square means choose, never done), the words count to-dos in the studio's word ("3 to-dos
 * · keeps members…", the list's To-dos column, "No to-dos yet"), the ⋮ says "Add to a lead or project…" and answers with one Undo, and Delete
 * names whose usual to-dos the template is.
 */
export function TaskTemplatesGallery({ data, from, folders = [] }: { data: TaskTemplatesData; from?: string; folders?: Folder[] }) {
  const { templates, deleted, leads, now } = data
  const router = useRouter()
  const { run, fail } = useRun()
  const [addFor, setAddFor] = useState<string | null>(null)
  /* the folder open when "From a lead’s tasks…" was pressed (undefined = closed) — the template made from the lead is filed there */
  const [fromLead, setFromLead] = useState<string | null | undefined>(undefined)
  const kind = templateKind('tasks')!
  const T = wordsFor('todo')   // (Call it…, REG-5469) the studio's word for its to-dos
  const here = useHere('/company/templates/tasks')   // (round 3) the open folder and search ride along
  const open = useCallback((id: string) => router.push(`/templates/tasks/${id}?from=${encodeURIComponent(here)}`), [router, here])
  /* (wave E, E7) a refusal answers { error: the rule } — said after "Couldn’t …", never an editor opened on "[object Object]" */
  const create = async (fn: () => Promise<unknown>, what: string) => { try { open(await newIdOf(fn())) } catch (e) { fail(what, reasonOf(e)) } }
  /* (the calm UI build 2026-10-27, the UI audit's 4-36 · T-06) the steps' due dates ride the same words — they were a capitals tag beside the name */
  const keeps = (t: TaskTemplateRow) => [t.keepMembers ? 'members' : null, t.keepDescription ? 'descriptions' : null, t.tasks.some((s) => s.dueDays !== null) ? 'due dates' : null].filter(Boolean).join(' · ')
  const usedLine = (t: TaskTemplateRow) => `Added to ${t.usedBy} ${t.usedBy === 1 ? 'lead' : 'leads'}`
  /* (To-dos round 2, 2026-11-20 — D12) your usual to-dos: one template a member marks for themselves — a ⋮ row to mark it or stop, a
     "Your usual" chip on that card (and its list row); a lead's and a project's New to-do ▾ then offer it first. A member's own choice, so
     it never asks the template's change rule; a role that never adds to-dos on a record (Accounting) keeps none. */
  const usualMark = useUsualMark()
  const usualId = data.usualId ?? null
  const mayUse = !usualRefusal(data.viewer.role)
  const usualRow = (t: TaskTemplateRow) => (!mayUse ? []
    : t.id === usualId ? [{ label: 'Stop using as my usual', onSelect: () => usualMark.stop() }]
    : [{ label: `Use as my usual ${T.many}`, onSelect: () => usualMark.make(t.id), disabled: t.tasks.length === 0, title: t.tasks.length === 0 ? usualNoSteps() : undefined }])
  /* (D1) Add to a lead or project… answers "n to-dos added" with one Undo that takes exactly those away (the snackbar's Open went — its one
     action is the Undo; the record's To-dos are on its page) */
  const added = useAddedUndo()
  const whereName = (leadId: string | null) => (leadId ? leads.find((l) => l.id === leadId)?.name ?? null : null)
  /* (the bug-hunt 2026-11-21, R1-21) the picker names each record apart — a project by its number — and picks by id */
  const pickable = leads.map((l) => ({ id: l.id, name: l.label }))

  return (
    <LibraryGallery<Row> kind={kind} from={from} folders={{ library: 'tasks', list: folders, block: folderBlock(data.viewer) }} items={templates.map(toRow)} deleted={deleted.map(toRow)} now={now} ariaLabel={`${T.One} templates`} mayChange={(t) => templateChangeBlock(data.viewer, t.createdBy)} tableKey="task-templates" restBelow={REST_BELOW}
      newMenu={(close, place) => (<>   {/* (Dane UAT 3.03) a template made inside a folder is filed there */}
        <DropdownItem onSelect={() => { close(); void create(() => createTaskTemplate({ source: { kind: 'blank' }, folderId: place.folderId }), 'create the template') }}>Blank template</DropdownItem>
        <DropdownDivider />
        <DropdownItem onSelect={() => { close(); setFromLead(place.folderId) }}>From a lead’s {T.many}…</DropdownItem>
      </>)}
      filters={[{ key: 'used', label: 'In use', test: (t) => t.usedBy > 0 }, { key: 'unused', label: 'Not used yet', test: (t) => t.usedBy === 0 }]} filterLabel="Use"   /* (the calm UI build 2026-10-27, W-383) named by what it filters */
      searchText={(t) => t.tasks.map((s) => s.title).join(' ')}
      thumb={(t) => (
        <span className={styles.checklist}>
          {/* (the to-do consistency round 2026-11-20 — K4) the list's ring, quiet — a template's to-do can't be done here */}
          {t.tasks.slice(0, 4).map((s) => <span key={s.id} className={styles.checkRow}><Icon name="radio_button_unchecked" size={16} weight={300} /><span className={styles.checkText}>{s.title}</span></span>)}
          {t.tasks.length > 4 ? <span className={styles.checkMore}>+{t.tasks.length - 4} more</span> : null}
          {t.tasks.length === 0 ? <span className={styles.checkMore}>{`No ${T.many} yet`}</span> : null}
        </span>
      )}
      glyph={(t) => <span className={styles.glyphChecks}>{Array.from({ length: Math.min(4, Math.max(1, t.tasks.length)) }).map((_, i) => <span key={i} className={styles.glyphCheck} />)}</span>}
      meta={(t) => `${countOf(t.tasks.length, 'todo')}${keeps(t) ? ` · keeps ${keeps(t)}` : ''}`}
      usage={(t) => (t.usedBy === 0 ? 'Not used yet' : usedLine(t))}
      /* (the restore 2026-10-31, R-227 · R-228) the card's foot is the gallery's own again — its usage ("Not used yet" too) · edited … by … */
      usageWord={(t) => (t.usedBy === 0 ? '--' : `${t.usedBy} lead${t.usedBy === 1 ? '' : 's'}`)}
      columns={[
        { key: 'steps', label: T.Many, track: '110px', sortable: (t) => t.tasks.length, cell: (t) => <span>{t.tasks.length}</span> },   /* (the to-do consistency round) the studio's word; the key stays, saved column settings keep it */
        { key: 'keeps', label: 'Keeps', track: '220px', cell: (t) => <span className={`${styles.oneLine} ${styles.muted}`}>{keeps(t) || '—'}</span> },
        { key: 'used', label: 'Used by', track: '140px', sortable: true, cell: (t) => (t.usedBy > 0 ? <span>{t.usedBy} lead{t.usedBy === 1 ? '' : 's'}</span> : <span className={styles.muted}>Not used yet</span>) },
      ]}
      onOpen={(t) => open(t.id)}
      kebab={(t) => [{ label: 'Add to a lead or project…', onSelect: () => setAddFor(t.id), disabled: t.tasks.length === 0, title: t.tasks.length === 0 ? usualNoSteps() : undefined }, ...usualRow(t)]}
      chips={(t) => (mayUse && t.id === usualId ? <MetaChip kind="fact">Your usual</MetaChip> : null)}
      onDuplicate={(t) => create(() => duplicateTaskTemplate(t.id), 'duplicate the template')}
      onRename={(t, name) => renameTaskTemplate(t.id, name)}
      onDelete={(t) => deleteTaskTemplate(t.id)}
      /* (D4) the confirm names whose usual to-dos it is, before the rest of what it says */
      deleteMessage={(t) => [usualDeleteLine(data.usualBy?.[t.id], data.viewer.id), t.usedBy ? `The ${T.many} it already added to ${t.usedBy} ${t.usedBy === 1 ? 'lead stay' : 'leads stay'}. You can restore the template from Deleted templates.` : 'You can restore it from Deleted templates.'].filter(Boolean).join(' ')}
      onRestore={(ids) => restoreTaskTemplates(ids)} onDeleteForever={(ids) => deleteTaskTemplatesForever(ids)} onEmptyTrash={() => emptyTaskTemplateTrash()}
      /* (verify round 3) the Deleted sheet offers only what the server allows — Restore and Delete Forever on a template the viewer wrote (or
         any, for an Owner or an Admin), the rule said in the row with its author's name; Empty Trash counts only those */
      restoreBlock={(t) => templateRestoreBlock(data.viewer, t.createdBy, t.author)} purgeRule={(t) => templatePurgeBlock(data.viewer, t.createdBy, t.author)}
      deletedMeta={{ label: T.Many, value: (t) => countOf(t.tasks.length, 'todo') }}
      empty={{ title: `No ${T.one} templates yet`, help: `Save a lead’s ${T.many} as a template from its ${T.place} tab, or start a blank checklist here.`,
        /* (REG-735) the first run carries New ▾'s rows */
        start: () => ({ primary: { label: 'Blank template', icon: 'add', onPress: () => { void create(() => createTaskTemplate({ source: { kind: 'blank' } }), 'create the template') } },
          secondary: { label: `From a lead’s ${T.many}…`, onPress: () => setFromLead(null) } }) }}>
      <PickLeadDialog open={!!addFor} onClose={() => setAddFor(null)} leads={pickable} allowStudio title={`Add these ${T.many} to which lead or project?`} confirmLabel={`Add ${T.many}`}
                      label="Lead or project" placeholder="Choose a lead or project"   /* (the to-do consistency round) a project's to-dos are its lead's: its client's name is in the list */
                      onPick={(leadId) => { const id = addFor; setAddFor(null); if (id) void run(`add the ${T.many}`, async () => { const v = await settle(addTaskTemplateToLead(id, leadId)); const ids = Array.isArray(v) ? v : []; if (!ids.length) return; added(ids, `${countOf(ids.length, 'todo')} added${leadId ? (whereName(leadId) ? ` to ${whereName(leadId)}` : '') : ` to the studio’s ${T.many}`}`) }) }} />
      <PickLeadDialog open={fromLead !== undefined} onClose={() => setFromLead(undefined)} leads={pickable} allowStudio title={`Whose open ${T.many} become the template?`} confirmLabel="Create template"
                      onPick={(leadId) => { const folderId = fromLead ?? null; setFromLead(undefined); void create(() => createTaskTemplate({ source: { kind: 'lead', leadId }, folderId }), 'create the template') }} />
    </LibraryGallery>
  )
}
