'use client'

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Reorder, useDragControls } from 'motion/react'
import { Link, Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Avatar } from '@/components/om/avatar'
import { MetaChip } from '@/components/om/meta-chip'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { Chips } from '@/components/om/chips'
import { EmptyState } from '@/components/om/empty-state'
import { PortalMenu } from '@/components/om/portal-menu'
import { Drawer, DrawerAction, DrawerRule } from '@/components/om/drawer'
import { useSheetLayout } from '@/components/om/sheet'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { useSnackbar } from '@/components/om/snackbar'
import { useMediaQuery } from '@/lib/breakpoint'
import { PageReveal } from '@/components/shell/page-reveal'
import { LibraryEditorGhost } from './library-editor-ghost'
import { MaisonFab } from '@/components/shell/maison-fab'
import { MaisonAiSheet } from '@/components/shell/maison-ai'
import type { MaisonSuggestion } from '@/lib/maison-ai'
import { AssignPopover } from '@/components/leads/assign-popover'
import { TagPicker } from '@/components/leads/tasks/tag-picker'
import { ManageTagsDialog } from '@/components/leads/tasks/manage-tags-dialog'
import { AddTagsLink, TitleField } from '@/components/leads/tasks/tasks-table'
import { InPlaceText } from '@/components/leads/tasks/task-panel'
import { useAddedUndo } from '@/components/leads/tasks/usual-todos'
import { createTag, deleteTag, renameTag } from '@/app/leads/tasks-actions'
import { PickLeadDialog } from '@/components/contracts/pick-lead-dialog'
import { Dropdown, DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { savedLabel } from '@/lib/contracts/model'
import { BLANK_TASK_TITLE } from '@/lib/leads/task-title'
import { usualDeleteLine, usualNoSteps } from '@/lib/leads/usual-todos'
import type { Member, Tag } from '@/lib/db/schema'
import type { TaskTemplateEditorData, TaskTemplateStep } from '@/lib/company/task-templates'
import { addTaskTemplateToLead, deleteTaskTemplate, duplicateTaskTemplate, saveTaskTemplate } from '@/app/company/task-templates-actions'
import { LibraryHeader } from '../library-header'
import { TEMPLATE_STEP_MAX, isRefusal, templateStepsLine } from '@/lib/company/template-rules'
import { couldnt, refusalOf, useRun } from '@/components/leads/tasks/use-run'
import { countOf, wordsFor } from '@/lib/menu/model'
import page from '@/components/contracts/editor/contract-editor.module.css'
import lib from './library-editor.module.css'
import tt from '@/components/leads/tasks/tasks-table.module.css'
import tc from '@/components/leads/tasks/task-card.module.css'
import tp from '@/components/leads/tasks/task-panel.module.css'
import styles from './task-template-editor.module.css'

const AUTOSAVE_MS = 600
type Step = TaskTemplateStep & { key: string }
const keyOf = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const newStep = (title: string): Step => ({ id: '', key: keyOf(), title, description: null, kind: 'General', memberIds: [], tagIds: [], dueDays: null, sortOrder: 0 })
/** (Dane UAT 3.20) The Tags picker opens fixed at its own 352 under its button, as the Tasks tab's tags cell places it (lead-tasks.tsx
    `tagsPos`): the field, the list (8 rows before it scrolls) and Manage Tags, kept inside the window. */
const tagsPlace = (el: HTMLElement, tagCount: number) => {
  /* (responsive audit 2026-10-23, W4-24) a finger's rows are the picker's 44, not the mouse's 36 — counted at 36, the picker kept 32px too
     little room and ran past the bottom of a phone held sideways */
  const row = window.matchMedia('(hover: none)').matches ? 44 : 36
  const r = el.getBoundingClientRect(), h = 48 + 16 + Math.min(tagCount * row, 8 * row) + 1 + 44
  return { top: Math.max(8, Math.min(r.bottom + 4, window.innerHeight - h - 20)), left: Math.max(8, Math.min(r.left, window.innerWidth - 352 - 20)) }
}
/** (responsive audit 2026-10-23, W4-24) The Assign Member card (400 wide, up to 440 tall) opens under its button, kept inside the window as the Tags
    picker is — at 768 and 1024 it opened 92px past the right edge. */
const assignPlace = (el: HTMLElement) => {
  const r = el.getBoundingClientRect(), h = Math.min(440, window.innerHeight - 16)
  return { top: Math.max(8, Math.min(r.bottom + 4, window.innerHeight - h - 8)), left: Math.max(8, Math.min(r.left, window.innerWidth - 400 - 8)) }
}

/* ── (the to-do consistency round 2026-11-20 — K7) A template's due, in words. A template's to-do is due a number of days after it is added to a
   lead or a project: "Same day" · "1 day after" · "n days after" · "No due date" on the row and the panel, the whole sentence ("Due 3 days after
   it’s added") its tooltip and its name (invented copy). ── */
export const dueShort = (d: number | null): string => (d == null ? 'No due date' : d === 0 ? 'Same day' : d === 1 ? '1 day after' : `${d} days after`)
export const dueSentence = (d: number | null): string => (d == null ? 'No due date' : d === 0 ? 'Due the same day it’s added' : `Due ${d === 1 ? '1 day' : `${d} days`} after it’s added`)
/** The panel's presets (K7): Same day · 1 day after · 3 days after · 7 days after, then a digits box for any other (0–365), and No due date. */
const DUE_PRESETS = [0, 1, 3, 7] as const
const NO_DUE = 'none'

/**
 * The to-do template editor (REG-538) — (the to-do consistency round 2026-11-20 — #1; his word "the tasks template creation and the edit view looks
 * totally off from the tasks ui that we created now … please make sure all the task related are absolutely consistent") **it reads and edits like
 * the to-do list.** The page keeps its frame (the header: crumbs, the name typed in place, its chips, Saved, Done — the page's one filled button —,
 * ⋮ Add to a lead or project… · Duplicate · Delete, ✕). The card: "To-dos" with its count, the help line, one quiet line with the two Keep switches,
 * then each to-do as the list's row — a quiet ring that gives its place to the drag handle under the pointer, the title, a notes glyph when it has
 * a description, faces + person_add, the due in the template's words, tags as words or "+ Add tags", ⋮ (Edit · Move up · Move down · Duplicate ·
 * Remove, with Undo). A press on a row opens its panel — the to-do panel's anatomy on the house Drawer (a sheet on a phone). "+ New to-do" at the
 * list's end adds as the list's add row does. It replaced a form: each step a bordered box with five fields, a number, a trash (the ledger in the
 * round's outcome).
 */
export function TaskTemplateEditor({ data, from }: { data: TaskTemplateEditorData; from?: string }) {
  const { template, team, tags, leads, now } = data
  const T = wordsFor('todo')   // (Call it…, REG-5469) the studio's word for its to-dos
  const router = useRouter()
  const snackbar = useSnackbar()
  const phone = useSheetLayout()
  const [name, setName] = useState(template.name)
  const [keepMembers, setKeepMembers] = useState(template.keepMembers)
  const [keepDescription, setKeepDescription] = useState(template.keepDescription)
  const [steps, setSteps] = useState<Step[]>(() => template.tasks.map((t) => ({ ...t, key: t.id })))
  const [updatedAt, setUpdatedAt] = useState((template.updatedAt ?? template.createdAt).getTime())
  const [clock, setClock] = useState(now)
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 30_000); return () => clearInterval(t) }, [])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  /* (Dane UAT 3.20) The studio's tags, kept here as the Tasks tab keeps them: Enter on a new name in a picker makes the tag and ticks it; Manage
     Tags opens the same Manage Tags dialog. The tag actions refresh the lead pages only, so this page refreshes itself (use-run). */
  const { run } = useRun()
  const [manageTags, setManageTags] = useState(false)
  const [deletingTag, setDeletingTag] = useState<string | null>(null)
  const added = useAddedUndo()   // (D1) Add to a lead or project… answers with one Undo

  /* The list's moments: the panel open on one to-do (and its Due asked for), the row whose ⋮ is open, the add row, the row just added / moved */
  const [openKey, setOpenKey] = useState<string | null>(null)
  /* (the bug-hunt 2026-11-21, R1-15) the row whose Due was pressed — the presets take the caret for that opening only */
  const [dueAsk, setDueAsk] = useState<{ key: string; n: number } | null>(null)
  const [menuKey, setMenuKey] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [addKey, setAddKey] = useState(0)
  const [fresh, setFresh] = useState<{ key: string; n: number } | null>(null)
  useEffect(() => { if (!fresh) return; const t = window.setTimeout(() => setFresh((f) => (f === fresh ? null : f)), 1500); return () => window.clearTimeout(t) }, [fresh])
  /* One Assign Member card and one Tags picker for the rows (the panel keeps its own Tags picker, hung under its row as the to-do panel's) */
  const [assign, setAssign] = useState<{ key: string; pos: { top: number; left: number } } | null>(null)
  const [tagsFor, setTagsFor] = useState<{ key: string; el: HTMLElement; pos: { top: number; left: number } } | null>(null)
  /* (Dane UAT 3.20) While open, the picker follows its button as the page scrolls, and closes once the button leaves the window (the
     listing's anchored popovers, checklist › Fields). */
  const tagCount = tags.length
  useEffect(() => {
    if (!tagsFor) return
    const el = tagsFor.el
    const follow = () => {
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) { setTagsFor(null); return }
      setTagsFor((t) => (t && t.el === el ? { ...t, pos: tagsPlace(el, tagCount) } : t))
    }
    document.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => { document.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow) }
  }, [tagsFor, tagCount])

  const dirty = useRef(false)
  const latest = useRef({ name, keepMembers, keepDescription, steps }); useEffect(() => { latest.current = { name, keepMembers, keepDescription, steps } })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    if (!dirty.current) return
    dirty.current = false
    const l = latest.current
    try { const r = await saveTaskTemplate(template.id, { name: l.name, keepMembers: l.keepMembers, keepDescription: l.keepDescription, steps: l.steps.map((s) => ({ id: s.id || undefined, title: s.title, description: s.description, kind: s.kind, memberIds: s.memberIds, tagIds: s.tagIds, dueDays: s.dueDays })) }); if (isRefusal(r)) snackbar({ message: r.error }); else setUpdatedAt(r) }   /* (fix-G) the library's rule refuses a member who may not change it */
    catch { snackbar({ message: 'Couldn’t save the template — please try again' }) }
  }, [template.id, snackbar])
  const flushRef = useRef(flush); useEffect(() => { flushRef.current = flush })
  const queue = useCallback(() => { dirty.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void flushRef.current() }, AUTOSAVE_MS) }, [])
  useEffect(() => () => { void flushRef.current() }, [])
  const patch = (key: string, p: Partial<Step>) => { setSteps((ss) => ss.map((s) => (s.key === key ? { ...s, ...p } : s))); queue() }
  const pulse = (key: string) => setFresh((f) => ({ key, n: (f?.n ?? 0) + 1 }))

  /* The rows' moves: the add row's Enter (a blank one is "Follow up", the house rule), Duplicate, Move up / down, Remove — with Undo (REG-542's
     rule for the template editors: every remove answers with an Undo). */
  /* (the bug-hunt 2026-11-21, R1-19) a template holds up to 60 to-dos (the save's own rule) — one more is refused here, in its words */
  const full = () => { if (steps.length < TEMPLATE_STEP_MAX) return false; snackbar({ message: templateStepsLine() }); return true }
  const addTitled = (title: string) => { if (full()) { setAdding(false); return } const st = newStep(title); setSteps((ss) => [...ss, st]); queue(); pulse(st.key); setAddKey((k) => k + 1) }
  const startAdd = () => { if (full()) return; setAdding(true); setAddKey((k) => k + 1) }
  const duplicate = (key: string) => {
    const i = steps.findIndex((s) => s.key === key), st = steps[i]
    if (!st || full()) return
    const copy: Step = { ...st, id: '', key: keyOf(), memberIds: [...st.memberIds], tagIds: [...st.tagIds] }
    setSteps((ss) => { const n = [...ss]; n.splice(i + 1, 0, copy); return n }); queue(); pulse(copy.key)
    snackbar({ message: `${T.One} duplicated` })
  }
  const move = (key: string, by: -1 | 1) => {
    setSteps((ss) => { const i = ss.findIndex((s) => s.key === key), j = i + by; if (i < 0 || j < 0 || j >= ss.length) return ss; const n = [...ss]; const [st] = n.splice(i, 1); n.splice(j, 0, st!); return n })
    queue(); pulse(key)
  }
  const remove = (key: string) => {
    const i = steps.findIndex((s) => s.key === key), st = steps[i]
    if (!st) return
    setSteps((ss) => ss.filter((s) => s.key !== key)); queue()
    if (openKey === key) setOpenKey(null)
    snackbar({ message: `${T.One} removed`, actionLabel: 'Undo', onAction: () => {
      setSteps((ss) => (ss.some((s) => s.key === st.key) ? ss : [...ss.slice(0, i), st, ...ss.slice(i)])); queue(); pulse(st.key)
    } })
  }
  const createAndTick = (key: string, name: string) =>
    run('add the tag', async () => { const id = await createTag(name); if (typeof id !== 'string') return id; setSteps((ss) => ss.map((s) => (s.key === key && !s.tagIds.includes(id) ? { ...s, tagIds: [...s.tagIds, id] } : s))); queue(); return undefined }, undefined, { refresh: true })   // (the bug-hunt 2026-11-21, R1-13) a refusal says its rule
  /* A deleted tag leaves every to-do here at once — the template never keeps a tag the studio no longer has. */
  const dropTag = (id: string) => run('delete the tag', async () => { await deleteTag(id); setSteps((ss) => ss.map((s) => (s.tagIds.includes(id) ? { ...s, tagIds: s.tagIds.filter((t) => t !== id) } : s))); queue() }, 'Tag deleted', { refresh: true })
  const backHref = from ?? '/company/templates/tasks'
  const close = () => { void flushRef.current(); router.push(backHref) }
  const usedBy = template.usedBy
  const openPanel = (key: string, due = false) => { setMenuKey(null); setOpenKey(key); setDueAsk((a) => (due ? { key, n: (a?.n ?? 0) + 1 } : null)) }
  const openAssign = (key: string, el: HTMLElement) => { setTagsFor(null); setAssign((a) => (a?.key === key ? null : { key, pos: assignPlace(el) })) }
  const openTags = (key: string, el: HTMLElement) => { setAssign(null); setTagsFor((t) => (t?.key === key ? null : { key, el, pos: tagsPlace(el, tags.length) })) }
  /* (invented copy) why Members says "The lead’s members" and the picker waits, while Keep team members is off */
  const membersOff = `These ${T.many} go to the members of the lead or project they’re added to — switch Keep team members on to choose`
  const assignStep = assign ? steps.find((s) => s.key === assign.key) ?? null : null
  const tagsStep = tagsFor ? steps.find((s) => s.key === tagsFor.key) ?? null : null
  const panelStep = openKey ? steps.find((s) => s.key === openKey) ?? null : null
  const panelIndex = panelStep ? steps.indexOf(panelStep) : -1

  /* (pending modules S10 — card held:maison-ai, "eight editors open an empty Maison AI sheet") The template's Maison AI, by rule from the page:
     what it adds (its to-dos in order, with the day each falls due and who has it), what is missing (a to-do with no title, no due day, no one on
     it while members are kept), and Add to a lead or project — the kebab's own dialog. *(invented copy: the answers' titles and lines)*
     (the to-do consistency round 2026-11-20) in the studio's word — it said "Step n", "steps". */
  const aiFabRef = useRef<HTMLSpanElement>(null)
  const who = (ids: string[]) => (keepMembers && ids.length ? ids.map((id) => team.find((m) => m.id === id)?.name.split(' ')[0] ?? 'A member').join(', ') : keepMembers ? 'No one yet' : 'The lead’s members')
  const missing = steps.flatMap((st, i) => {
    if (!st.title.trim()) return [{ id: st.key, label: `${T.One} ${i + 1} has no title`, meta: `It would add as an empty ${T.one}` }]
    const gaps = [...(st.dueDays == null ? ['no due day'] : []), ...(keepMembers && !st.memberIds.length ? ['no one on it — the lead’s members get it'] : [])]
    return gaps.length ? [{ id: st.key, label: st.title, meta: `${gaps.join(' · ').replace(/^./, (c) => c.toUpperCase())}` }] : []
  })
  const maison: MaisonSuggestion[] = [
    { label: 'What will it add to a lead?', answer: () => Promise.resolve(steps.length
      ? { title: `${countOf(steps.length, 'todo')}, in this order`, text: `${keepMembers ? 'Each goes to the members named on it.' : 'Each goes to the lead’s members.'} ${keepDescription ? 'Descriptions go with them.' : 'Descriptions stay behind.'}`,
          rows: steps.map((st, i) => ({ id: st.key, label: st.title.trim() || `${T.One} ${i + 1}`, meta: `${dueSentence(st.dueDays)} · ${who(st.memberIds)}` })) }
      : { title: `No ${T.many} yet`, text: `Add a ${T.one} — each becomes ${T.a} on the lead it is added to.` }) },
    { label: 'Is anything missing?', answer: () => Promise.resolve(missing.length
      ? { title: `${countOf(missing.length, 'todo')} to look at`, text: 'Each adds as it is — fill them in here first.', rows: missing }
      : { title: 'Nothing is missing', text: steps.length ? `Every ${T.one} has a title and a due day.` : `Add a ${T.one} to begin.` }) },
    steps.length
      ? { label: 'Add it to a lead', run: () => setAddOpen(true) }
      : { label: 'Add it to a lead', answer: { title: `Add a ${T.one} first`, text: `A template with no ${T.many} adds nothing to a lead.` } },
  ]

  /* The one row's anatomy, shared by the desk's row and the phone's card */
  const rowProps = (st: Step, i: number): RowProps => ({
    step: st, index: i, count: steps.length, team, tags, keepMembers, keepDescription, membersOff,
    menuOpen: menuKey === st.key, picking: assign?.key === st.key || tagsFor?.key === st.key || menuKey === st.key || openKey === st.key,
    fresh: fresh?.key === st.key,
    onOpen: (due) => openPanel(st.key, due), onMenu: () => setMenuKey((k) => (k === st.key ? null : st.key)), onMenuClose: () => setMenuKey(null),
    onAssign: (el) => openAssign(st.key, el), onTags: (el) => openTags(st.key, el),
    onMove: (by) => move(st.key, by), onDuplicate: () => duplicate(st.key), onRemove: () => remove(st.key), onDrop: () => queue(),
  })
  const reorder = (next: Step[]) => { setSteps(next); queue() }
  const empty = steps.length === 0 && !adding

  return (
    <PageReveal skeleton={<LibraryEditorGhost kind="tasks" />}>
      <div className={page.page} data-testid="task-template-editor">
        <LibraryHeader crumbs={[{ label: 'Settings', href: '/company/profile' }, { label: 'Templates', href: '/company/templates/quotes' }, { label: T.Many, href: '/company/templates/tasks' }]} title={name.trim() || 'Untitled template'}
                       /* (the close-out round 2026-10-31, C-123 · 4-17) the name once, renamed in the header — the second row that repeated it is gone */
                       titleEdit={{ value: name, label: 'Template name', placeholder: 'Template name', maxLength: 120, onChange: (v) => { setName(v); queue() }, onDone: () => { void flushRef.current() } }}
                       /* (the restore 2026-10-31, R-231 · R-232) the count and the usage tag; (the to-do consistency round) the count in the studio's word ("3 to-dos", was "3 steps") */
                       chips={<><MetaChip kind="fact">{countOf(steps.length, 'todo')}</MetaChip><MetaChip kind="fact">{usedBy === 0 ? 'Not used yet' : `Added to ${usedBy} ${usedBy === 1 ? 'lead' : 'leads'}`}</MetaChip></>}
                       savedLabel={savedLabel(updatedAt, clock)} primary={{ label: 'Done', onPress: close }} primaryCloses
                       menu={<>
                         {/* (the to-do consistency round) a project's to-dos are its lead's — the dialog lists them by the client's name */}
                         <DropdownItem onSelect={() => setAddOpen(true)} disabled={steps.length === 0} help={steps.length === 0 ? usualNoSteps() : undefined}>Add to a lead or project…</DropdownItem>   {/* (REG-728) the reason in the row */}
                         <DropdownDivider />
                         <DropdownItem onSelect={() => { void flushRef.current().then(() => duplicateTaskTemplate(template.id)).then((id) => { if (isRefusal(id)) { snackbar({ message: couldnt('duplicate the template', refusalOf(id.error)) }); return } snackbar({ message: 'Template duplicated' }); router.push(`/templates/tasks/${id}${from ? `?from=${encodeURIComponent(from)}` : ''}`) }, () => snackbar({ message: 'Couldn’t duplicate the template — please try again' })) }}>Duplicate</DropdownItem>
                         <DropdownDivider />
                         <DropdownItem tone="danger" onSelect={() => setDeleteOpen(true)}>Delete</DropdownItem>
                       </>} onClose={close} />
        <div className={`${lib.body} ${styles.body}`}>   {/* (REG-5660) the To-dos page's width, not the paper's 816 column */}
          <div className={`${lib.card} ${styles.board}`}>
            {/* The card's head: the to-dos and their count (the house group count), what the template does (it said "Use Template adds these…",
                a button that no longer exists) */}
            <div className={`${lib.cardHead} ${styles.head}`}>
              <span className={lib.cardTitle}>{T.Many}<span className={styles.countDot} aria-hidden>·</span><span className={styles.countAfterDot} aria-label={countOf(steps.length, 'todo')} data-testid="template-count">{steps.length}</span></span>
              <span className={lib.cardHelp}>{`From a template adds these to a lead or a project as open ${T.many}, in this order.`}</span>
            </div>
            {/* (the close-out round 2026-10-31, C-123 · 4-17) the two Keep switches lead the to-dos they shape — one quiet line */}
            <div className={styles.keeps} data-testid="task-template-keeps">
              <label className={styles.keep}>Keep team members <Switch size="sm" isSelected={keepMembers} onChange={(v: boolean) => { setKeepMembers(v); queue() }} aria-label="Keep team members" /></label>
              <label className={styles.keep}>Keep descriptions <Switch size="sm" isSelected={keepDescription} onChange={(v: boolean) => { setKeepDescription(v); queue() }} aria-label="Keep descriptions" /></label>
            </div>
            {empty ? (
              /* The empty list: the house empty state, its way in outlined — Done is the page's one filled button */
              <div className={styles.empty}>
                <EmptyState icon="task_alt" title={`No ${T.many} yet`} tone="plain" primaryLook="outlined" testId="template-empty"
                            help={`Each becomes an open ${T.one} on the lead or project the template is added to.`}
                            primary={{ label: `New ${T.one}`, icon: 'add', onPress: startAdd, testId: 'template-empty-add' }} />
              </div>
            ) : phone ? (
              <div className={styles.phoneBody}>
                <Reorder.Group as="div" axis="y" values={steps} onReorder={reorder} className={styles.list} role="list" aria-label={T.Many} data-kb-list="template-todo">
                  {steps.map((st, i) => <StepCard key={st.key} {...rowProps(st, i)} />)}
                </Reorder.Group>
                {adding ? (
                  <div role="row" className={styles.phoneAdd} data-testid="template-add-row">
                    <div role="cell" className={`${tt.cell} ${styles.phoneAddCell}`} data-editing="">
                      <TitleField key={`add-${addKey}`} initial="" onSubmit={addTitled} onCancel={() => setAdding(false)} closeOnBlur blankAs={BLANK_TASK_TITLE} />
                    </div>
                  </div>
                ) : null}
                <div className={styles.phoneFoot} data-testid="template-add"><Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={startAdd}>{`New ${T.one}`}</Link></div>
              </div>
            ) : (
              <>
                <div className={styles.table} role="table" aria-label={T.Many} data-kb-list="template-todo">
                  {/* the list's head: the leading column, then T.One · Members · Due · Tags; the ⋮'s band after them */}
                  <div className={`${tt.head} ${styles.headRow}`} role="row">
                    <div className={`${tt.hCell} ${styles.cLead}`} role="columnheader" aria-label="Order" />
                    <div className={`${tt.hCell} ${styles.cTitle}`} role="columnheader"><span className={tt.hLabel}>{T.One}</span></div>
                    <div className={`${tt.hCell} ${styles.cMembers}`} role="columnheader"><span className={tt.hLabel}>Members</span></div>
                    <div className={`${tt.hCell} ${styles.cDue}`} role="columnheader"><span className={tt.hLabel}>Due</span></div>
                    <div className={`${tt.hCell} ${styles.cTags}`} role="columnheader"><span className={tt.hLabel}>Tags</span></div>
                    <div className={`${tt.hCell} ${tt.hActions}`} role="columnheader" aria-label="Actions" />
                  </div>
                  <Reorder.Group as="div" axis="y" values={steps} onReorder={reorder} className={styles.rows} role="rowgroup">
                    {steps.map((st, i) => <StepRow key={st.key} {...rowProps(st, i)} />)}
                  </Reorder.Group>
                  {adding ? (
                    /* the list's add row (frame 194): the field in the title cell — Enter adds and keeps the field for the next, Esc leaves, a blank
                       Enter adds "Follow up" (card v1-blank-task) */
                    <div className={`${tt.row} ${styles.row}`} role="row" data-add="" data-testid="template-add-row">
                      <div className={`${tt.cell} ${styles.cLead}`} role="cell"><span className={styles.ring} aria-hidden><Icon name="radio_button_unchecked" size={24} weight={300} /></span></div>
                      <div className={`${tt.cell} ${styles.cTitle}`} role="cell" data-editing="">
                        <TitleField key={`add-${addKey}`} initial="" onSubmit={addTitled} onCancel={() => setAdding(false)} closeOnBlur blankAs={BLANK_TASK_TITLE} />
                      </div>
                      <div className={`${tt.cell} ${styles.cMembers}`} role="cell" />
                      <div className={`${tt.cell} ${styles.cDue}`} role="cell" />
                      <div className={`${tt.cell} ${styles.cTags}`} role="cell"><AddTagsLink inert /></div>
                    </div>
                  ) : null}
                </div>
                {/* the list's foot: "+ New to-do" */}
                <div className={tt.foot} data-testid="template-add">
                  <Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={startAdd}>{`New ${T.one}`}</Link>
                </div>
              </>
            )}
          </div>
        </div>
        {/* The rows' Assign Member card and Tags picker — one each, for the row (or the panel) that opened it */}
        <AssignPopover open={!!assignStep && keepMembers} team={team} value={assignStep?.memberIds ?? []} position={assign?.pos ?? null} onClose={() => setAssign(null)}
                       subject={assignStep?.title} onApply={(ids) => { if (assign) patch(assign.key, { memberIds: ids }); setAssign(null) }} />
        <TagPicker open={!!tagsStep} tags={tags} value={tagsStep?.tagIds ?? []} anchor={tagsFor?.el ?? null} position={tagsFor?.pos ?? null}
                   onChange={(ids) => { if (tagsFor) patch(tagsFor.key, { tagIds: ids }) }} onCreate={(n) => { if (tagsFor) void createAndTick(tagsFor.key, n) }}
                   onManage={() => { setTagsFor(null); setManageTags(true) }} onClose={() => setTagsFor(null)} />
        <StepPanel step={panelStep} index={panelIndex} count={steps.length} team={team} tags={tags} keepMembers={keepMembers} keepDescription={keepDescription} membersOff={membersOff}
                   dueAsk={dueAsk} onClose={() => setOpenKey(null)} onPatch={(p) => { if (panelStep) patch(panelStep.key, p) }}
                   onAssign={(el) => { if (panelStep) openAssign(panelStep.key, el) }} onCreateTag={(n) => { if (panelStep) void createAndTick(panelStep.key, n) }}
                   onManageTags={() => setManageTags(true)} onDuplicate={() => { if (panelStep) duplicate(panelStep.key) }} onRemove={() => { if (panelStep) remove(panelStep.key) }} />
        <PickLeadDialog open={addOpen} onClose={() => setAddOpen(false)} leads={leads.map((l) => ({ id: l.id, name: l.label }))} allowStudio   /* (the bug-hunt 2026-11-21, R1-21) each record named apart */ title={`Add these ${T.many} to which lead or project?`} confirmLabel={`Add ${T.many}`}
                        label="Lead or project" placeholder="Choose a lead or project"
                        onPick={(leadId) => {
                          setAddOpen(false)
                          const where = leadId ? leads.find((l) => l.id === leadId)?.name ?? null : null
                          /* (D1) "n to-dos added" with one Undo that takes exactly those away; the page reads itself again after each (its usage tag) */
                          void run(`add the ${T.many}`, async () => {
                            await flushRef.current()
                            const r = await addTaskTemplateToLead(template.id, leadId)
                            if (isRefusal(r)) return r   /* (REG-5472, a bug fix) a refusal says its rule */
                            added(r, `${countOf(r.length, 'todo')} added${leadId ? (where ? ` to ${where}` : '') : ` to the studio’s ${T.many}`}`, () => router.refresh())
                            router.refresh()
                            return r
                          })
                        }} />
        {/* (D4) the confirm names whose usual to-dos it is, before the rest of what it says */}
        <ConfirmDialog open={deleteOpen} title={`Delete ${name.trim() || 'this template'}?`} confirmLabel="Delete" tone="danger"
                       message={[usualDeleteLine(data.usualBy, data.viewerId), usedBy ? `The ${T.many} it already added to ${usedBy} ${usedBy === 1 ? 'lead stay' : 'leads stay'}. You can restore the template from Deleted templates.` : 'You can restore it from Deleted templates.'].filter(Boolean).join(' ')}
                       onCancel={() => setDeleteOpen(false)} onConfirm={() => { setDeleteOpen(false); void deleteTaskTemplate(template.id).then((r) => { if (isRefusal(r)) { snackbar({ message: couldnt('delete the template', refusalOf(r.error)) }); return } snackbar({ message: 'Template deleted' }); router.push('/company/templates/tasks') }, () => snackbar({ message: 'Couldn’t delete the template — please try again' })) }} />
        {/* (Dane UAT 3.20) The Tasks tab's Manage Tags and its delete confirm, as they are there (902:27709). */}
        <ManageTagsDialog open={manageTags} tags={tags} onClose={() => setManageTags(false)}
                          onRename={(id, name) => { void run('rename the tag', () => renameTag(id, name), undefined, { refresh: true }) }}
                          onDelete={setDeletingTag}
                          onCreate={(name) => { void run('add the tag', () => createTag(name), undefined, { refresh: true }) }} />
        <ConfirmDialog open={!!deletingTag} title="Delete Tag" confirmLabel="Yes" cancelLabel="No" nested
                       message={`Are you sure you want to delete this tag? It will be removed from every ${T.one}. This action cannot be undone.`}
                       onCancel={() => setDeletingTag(null)} onConfirm={() => { const id = deletingTag; setDeletingTag(null); if (id) void dropTag(id) }} />
        <MaisonAiSheet open={aiOpen} suggestions={maison} onClose={() => setAiOpen(false)} anchorRef={aiFabRef} />   {/* (pending modules S10) the shell's one sheet; the FAB's own press toggles it (REG-153) */}
        <span ref={aiFabRef} style={{ display: 'contents' }}><MaisonFab onPress={() => setAiOpen((o) => !o)} /></span>
      </div>
    </PageReveal>
  )
}

type RowProps = {
  step: Step; index: number; count: number; team: Member[]; tags: Tag[]; keepMembers: boolean; keepDescription: boolean; membersOff: string
  menuOpen: boolean; picking: boolean; fresh: boolean
  onOpen: (due?: boolean) => void; onMenu: () => void; onMenuClose: () => void
  onAssign: (el: HTMLElement) => void; onTags: (el: HTMLElement) => void
  onMove: (by: -1 | 1) => void; onDuplicate: () => void; onRemove: () => void; onDrop: () => void
}
const NOTES_OFF = 'Not kept — switch Keep descriptions on'   // (invented copy, the brief's words)
/** A press inside a row that isn't one of its own controls opens the panel (the list's row, D7). */
const pressOpens = (e: ReactMouseEvent<HTMLElement>, open: () => void) => {
  const t = e.target as HTMLElement
  if (!e.currentTarget.contains(t)) return
  if (t.closest('button, a, input, label, [role="menu"], [role="dialog"], [data-no-open]')) return
  open()
}

/** The ⋮'s rows — the row's and the card's: Edit · Move up · Move down · Duplicate · Remove (with Undo). */
function StepMenuItems({ p, close }: { p: RowProps; close: () => void }) {
  const go = (fn: () => void) => () => { close(); fn() }
  return (
    <>
      <DropdownItem onSelect={go(() => p.onOpen())} testId="template-step-edit">Edit</DropdownItem>
      <DropdownItem onSelect={go(() => p.onMove(-1))} disabled={p.index === 0}>Move up</DropdownItem>
      <DropdownItem onSelect={go(() => p.onMove(1))} disabled={p.index === p.count - 1}>Move down</DropdownItem>
      <DropdownItem onSelect={go(p.onDuplicate)}>Duplicate</DropdownItem>
      <DropdownItem tone="danger" onSelect={go(p.onRemove)} testId="template-step-remove">Remove</DropdownItem>
    </>
  )
}

/** The handle's keys: ↑ / ↓ move the to-do a place (the ⋮'s Move up / Move down without the menu). */
const handleKeys = (p: RowProps) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
  if (e.key === 'ArrowUp' && p.index > 0) { e.preventDefault(); p.onMove(-1) }
  if (e.key === 'ArrowDown' && p.index < p.count - 1) { e.preventDefault(); p.onMove(1) }
}

/**
 * One to-do of the template as the list's row (tasks-table.tsx `TaskRowView`, its classes): the leading ring (a picture) that gives its place
 * to the drag handle under the pointer · the title (a press opens the panel) and a notes glyph when it has a description · Members as faces with
 * person_add under the pointer — or "The lead’s members" while Keep team members is off · Due in the template's words · Tags as words or
 * "+ Add tags" under the pointer · ⋮ under the pointer. The row's number left the screen: it is in the row's name ("To-do 2 of 3").
 */
function StepRow(p: RowProps) {
  const { step, index, count, team, tags, keepMembers, keepDescription, membersOff, menuOpen, picking, fresh } = p
  const controls = useDragControls()
  const T = wordsFor('todo')
  const touch = useMediaQuery('(hover: none)')
  const [dragging, setDragging] = useState(false)
  const kebab = useRef<HTMLSpanElement>(null)
  const title = step.title.trim() || BLANK_TASK_TITLE
  const members = step.memberIds.map((id) => team.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const stepTags = step.tagIds.map((id) => tags.find((t) => t.id === id)).filter((t): t is Tag => !!t)
  return (
    <Reorder.Item as="div" value={step} dragListener={false} dragControls={controls} role="row" className={`${tt.row} ${styles.row}`}
                  aria-label={`${T.One} ${index + 1} of ${count}: ${title}`} data-testid="template-step" data-kb-row data-kb-id={step.key}
                  data-dragging={dragging || undefined} data-picking={picking || undefined} data-fresh={fresh || undefined}
                  onDragStart={() => setDragging(true)} onDragEnd={() => { setDragging(false); p.onDrop() }} onClick={(e: ReactMouseEvent<HTMLDivElement>) => pressOpens(e, () => p.onOpen())}>
      <div className={`${tt.cell} ${styles.cLead}`} role="cell">
        <span className={styles.ring} aria-hidden><Icon name="radio_button_unchecked" size={24} weight={300} /></span>
        <Tooltip label="Drag to reorder">
          <button type="button" className={styles.handle} aria-label={`Reorder ${T.one} ${index + 1}`} onPointerDown={(e) => controls.start(e)} onKeyDown={handleKeys(p)} data-testid="template-step-handle">
            <Icon name="drag_indicator" size={20} weight={300} />
          </button>
        </Tooltip>
      </div>
      <div className={`${tt.cell} ${styles.cTitle}`} role="cell">
        <button type="button" className={tt.titleBtn} onClick={() => p.onOpen()} data-kb-open aria-label={`Open ${title}`} data-testid="template-step-title">
          <Tooltip label={title} whenCut><span className={tt.title}>{title}</span></Tooltip>
        </button>
        {step.description ? (
          <span className={tt.chips}>
            <Tooltip label={keepDescription ? 'Has notes' : NOTES_OFF}>
              <span className={`${tt.chip} ${styles.chip}`} data-off={keepDescription ? undefined : ''} aria-label={keepDescription ? 'Has notes' : NOTES_OFF} data-testid="template-step-notes">
                <Icon name="notes" size={16} weight={300} />
              </span>
            </Tooltip>
          </span>
        ) : null}
        <button type="button" className={tt.titleRest} tabIndex={-1} aria-hidden onClick={() => p.onOpen()} />
      </div>
      <div className={`${tt.cell} ${styles.cMembers}`} role="cell" data-testid="template-step-members">
        {!keepMembers ? (
          <Tooltip label={membersOff}><span className={styles.leadMembers}>The lead’s members</span></Tooltip>
        ) : members.length === 0 ? (
          <Tooltip label="Assign members">
            <IconButton icon="person_add" variant={touch ? 'primary' : 'secondary'} label={`Assign members to ${title}`} size={24} onClick={(e) => p.onAssign(e.currentTarget)} data-testid="template-step-assign" />
          </Tooltip>
        ) : (
          <>
            <span className={tt.memberStack} aria-label={members.map((m) => m.name).join(', ')}>
              {members.slice(0, 2).map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} />)}
              {members.length > 2 ? <span className={tt.plusBox}>+{members.length - 2}</span> : null}
            </span>
            <Tooltip label="Assign members">
              <IconButton icon="person_add" variant="primary" label={`Assign members to ${title}`} size={24} className={tt.rest} onClick={(e) => p.onAssign(e.currentTarget)} data-testid="template-step-assign" />
            </Tooltip>
          </>
        )}
      </div>
      <div className={`${tt.cell} ${styles.cDue}`} role="cell">
        {step.dueDays != null ? (
          <Tooltip label={dueSentence(step.dueDays)}>
            <button type="button" className={tt.dueBtn} aria-label={`${dueSentence(step.dueDays)} — change`} onClick={() => p.onOpen(true)} data-testid="template-step-due">{dueShort(step.dueDays)}</button>
          </Tooltip>
        ) : (
          <Tooltip label="Set a due day">
            <IconButton icon="calendar_add_on" label={`Set a due day for ${title}`} size={24} className={tt.rest} onClick={() => p.onOpen(true)} data-testid="template-step-due" />
          </Tooltip>
        )}
      </div>
      <div className={`${tt.cell} ${styles.cTags}`} role="cell">
        <button type="button" className={tt.tagsBtn} aria-label={`Tags for ${title}`} onClick={(e) => p.onTags(e.currentTarget)}>
          {stepTags.length === 0 ? <AddTagsLink rest /> : (
            <span className={tt.tagWords}>
              <span className={tt.tagName}>{stepTags.slice(0, 2).map((g) => g.name).join(', ')}</span>
              {stepTags.length > 2 ? <span className={tt.tagMore}>{`+${stepTags.length - 2}`}</span> : null}
            </span>
          )}
        </button>
      </div>
      <span className={tt.actions} data-open={menuOpen || undefined}>
        <span className={tt.actionsInner}>
          <span className={tt.menuWrap} ref={kebab}>
            <span className={tt.float}>
              <Tooltip label="More actions" disabled={menuOpen}>
                <IconButton icon="more_vert" variant="primary" label={`More actions for ${title}`} aria-haspopup="menu" aria-expanded={menuOpen} onClick={p.onMenu} data-testid="template-step-menu" />
              </Tooltip>
            </span>
            <PortalMenu open={menuOpen} anchor={kebab} onClose={p.onMenuClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={title}>
              <StepMenuItems p={p} close={p.onMenuClose} />
            </PortalMenu>
          </span>
        </span>
      </span>
    </Reorder.Item>
  )
}

/**
 * ≤767 a to-do of the template as the phone's to-do card (task-card.tsx, its classes): the drag handle at rest in the ring's 44 place · the name
 * on up to three lines · under it the due in the template's words, who (a face and "+n", "Assign" when nobody, or "The lead’s members"), the
 * tags as words and the notes glyph · ⋮ (the same rows as a sheet). A tap opens the panel as the house sheet.
 */
function StepCard(p: RowProps) {
  const { step, index, count, team, tags, keepMembers, keepDescription, membersOff, menuOpen, fresh } = p
  const controls = useDragControls()
  const T = wordsFor('todo')
  const [dragging, setDragging] = useState(false)
  const kebab = useRef<HTMLSpanElement>(null)
  const title = step.title.trim() || BLANK_TASK_TITLE
  const members = step.memberIds.map((id) => team.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const stepTags = step.tagIds.map((id) => tags.find((t) => t.id === id)).filter((t): t is Tag => !!t)
  return (
    <Reorder.Item as="div" value={step} dragListener={false} dragControls={controls} role="listitem" className={`${tc.card} ${styles.card}`}
                  aria-label={`${T.One} ${index + 1} of ${count}: ${title}`} data-testid="template-step" data-kb-row data-kb-id={step.key}
                  data-dragging={dragging || undefined} data-fresh={fresh || undefined}
                  onDragStart={() => setDragging(true)} onDragEnd={() => { setDragging(false); p.onDrop() }} onClick={(e: ReactMouseEvent<HTMLDivElement>) => pressOpens(e, () => p.onOpen())}>
      <button type="button" className={styles.cardHandle} aria-label={`Reorder ${T.one} ${index + 1}`} onPointerDown={(e) => controls.start(e)} onKeyDown={handleKeys(p)} data-testid="template-step-handle">
        <Icon name="drag_indicator" size={20} weight={300} />
      </button>
      <div className={tc.body}>
        <button type="button" className={tc.name} onClick={() => p.onOpen()} data-kb-open data-testid="template-step-title">{title}</button>
        <span className={`${tc.meta} ${styles.cardMeta}`}>
          {step.dueDays != null ? <span className={tc.due} aria-label={dueSentence(step.dueDays)} data-testid="template-step-due"><Icon name="event" size={16} weight={300} />{dueShort(step.dueDays)}</span> : null}
          {!keepMembers ? (
            <Tooltip label={membersOff}><span className={tc.who}>The lead’s members</span></Tooltip>
          ) : members.length ? (
            <span className={tc.who} aria-label={members.map((m) => m.name).join(', ')}>
              <Avatar name={members[0]!.name} color={members[0]!.color} size={24} tooltip={false} />
              {members.length > 1 ? <span className={tc.plus}>+{members.length - 1}</span> : null}
            </span>
          ) : (
            <button type="button" className={tc.assign} onClick={(e) => p.onAssign(e.currentTarget)} data-testid="template-step-assign"><Icon name="person_add" size={20} />Assign</button>
          )}
          {stepTags.length ? <span className={styles.cardTags}>{stepTags.map((g) => g.name).join(', ')}</span> : null}
          {step.description ? <Tooltip label={keepDescription ? 'Has notes' : NOTES_OFF}><span className={styles.cardNotes} data-off={keepDescription ? undefined : ''} aria-label={keepDescription ? 'Has notes' : NOTES_OFF}><Icon name="notes" size={16} weight={300} /></span></Tooltip> : null}
        </span>
      </div>
      <span className={tc.menu} ref={kebab}>
        <IconButton icon="more_vert" label={`More actions for ${title}`} variant="bare" aria-haspopup="menu" aria-expanded={menuOpen} onClick={p.onMenu} data-testid="template-step-menu" />
        <PortalMenu open={menuOpen} anchor={kebab} onClose={p.onMenuClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={title}>
          <StepMenuItems p={p} close={p.onMenuClose} />
        </PortalMenu>
      </span>
    </Reorder.Item>
  )
}

/**
 * A to-do's panel — the to-do panel's anatomy (task-panel.tsx, its classes) on the house Drawer (a sheet on a phone): the title as the heading,
 * typed in place (`InPlaceText`); one list — Due (the template's words, then K7's presets as the house Chips, a digits box for any other day and
 * No due date) · Members (faces + person_add → the Assign Member card; "The lead’s members" while Keep team members is off) · Tags (words, or
 * "+ Add tag" → the Tags picker and Manage Tags); then Notes (the description, typed in place — read only while Keep descriptions is off). The
 * head's ⋮: Duplicate · Remove. No foot: a template's to-do can't be done, and the page's Done stays its one filled button. Every change saves
 * as the page does (its autosave).
 */
function StepPanel({ step, index, count, team, tags, keepMembers, keepDescription, membersOff, dueAsk, onClose, onPatch, onAssign, onCreateTag, onManageTags, onDuplicate, onRemove }: {
  step: Step | null; index: number; count: number; team: Member[]; tags: Tag[]; keepMembers: boolean; keepDescription: boolean; membersOff: string
  /** A row's Due pressed (its key, bumped each press): the presets take the focus when the panel shows that row */
  dueAsk: { key: string; n: number } | null
  onClose: () => void; onPatch: (p: Partial<Step>) => void; onAssign: (el: HTMLElement) => void; onCreateTag: (name: string) => void; onManageTags: () => void
  onDuplicate: () => void; onRemove: () => void
}) {
  const T = wordsFor('todo')
  /* The panel's content stays drawn while it slides away (the last to-do it showed) */
  const [held, setHeld] = useState<Step | null>(step)
  if (step && step !== held) setHeld(step)
  const st = step ?? held
  /* Drafts for the words typed in place, seeded again whenever the to-do (or its saved words) changes — the render-phase adjust */
  const desc = st?.description ?? ''
  const [seed, setSeed] = useState({ key: st?.key ?? '', title: st?.title ?? '', desc })
  const [title, setTitle] = useState(st?.title ?? '')
  const [notes, setNotes] = useState(desc)
  if (st && (seed.key !== st.key || seed.title !== st.title || seed.desc !== desc)) { setSeed({ key: st.key, title: st.title, desc }); setTitle(st.title); setNotes(desc) }
  const [dueText, setDueText] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [tagEl, setTagEl] = useState<HTMLElement | null>(null)
  const dueRow = useRef<HTMLDivElement>(null)
  /* a row's Due: the presets take the caret once the panel is there */
  useEffect(() => {
    if (!dueAsk || step?.key !== dueAsk.key) return   // (the bug-hunt 2026-11-21, R1-15) never a row opened by its title, never a closing panel
    const t = window.setTimeout(() => dueRow.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus(), 260)
    return () => window.clearTimeout(t)
  }, [dueAsk, step?.key])
  if (!st) return <Drawer open={false} title={T.One} onClose={onClose}>{null}</Drawer>
  const members = st.memberIds.map((id) => team.find((m) => m.id === id)).filter((m): m is Member => !!m)
  const stepTags = st.tagIds.map((id) => tags.find((t) => t.id === id)).filter((t): t is Tag => !!t)
  const d = st.dueDays
  const chip = d == null ? NO_DUE : (DUE_PRESETS as readonly number[]).includes(d) ? String(d) : null
  const setDue = (v: number | null) => { setDueText(null); if (v !== st.dueDays) onPatch({ dueDays: v }) }
  const commitTitle = () => { const t = title.trim(); if (!t) { setTitle(st.title); return } if (t !== st.title) onPatch({ title: t }) }
  const commitNotes = () => { const v = notes.trim() ? notes : null; if ((v ?? '') !== (st.description ?? '')) onPatch({ description: v }) }
  const tagWords = stepTags.map((t) => t.name).join(' · ')
  const actions = (
    <span className={tp.menuHost}>
      <DrawerAction icon="more_vert" label="More" expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} />
      <Dropdown open={menuOpen} onClose={() => setMenuOpen(false)} align="right" width={MENU_WIDTH.standard} sheetTitle={st.title || T.One}>
        <DropdownItem onSelect={() => { setMenuOpen(false); onDuplicate() }}>Duplicate</DropdownItem>
        <DropdownItem tone="danger" onSelect={() => { setMenuOpen(false); onRemove() }} testId="template-panel-remove">Remove</DropdownItem>
      </Dropdown>
    </span>
  )
  return (
    <Drawer open={!!step} title={T.One} actions={actions} onClose={onClose} label={`${T.One} ${index + 1} of ${count}`}>
      <div className={tp.lead} data-testid="template-panel">
        <h3 className={tp.titleHead}>
          <InPlaceText kind="title" value={title} onChange={setTitle} onDone={commitTitle} onCancel={() => setTitle(st.title)} label={`${T.One} name`} testId="template-panel-title" />
        </h3>
        <dl className={tp.props}>
          <div className={tp.prop} ref={dueRow} data-testid="template-panel-due">
            <dt className={tp.key}>Due</dt>
            <dd className={tp.val}><Tooltip label={dueSentence(d)}><span className={tp.words} aria-label={dueSentence(d)}>{dueShort(d)}</span></Tooltip></dd>
            <dd className={tp.wide}>
              <span className={styles.dueEdit}>
                <Chips label="Due" testId="template-panel-due-chips" value={chip}
                       options={[...DUE_PRESETS.map((n) => ({ value: String(n), label: dueShort(n) })), { value: NO_DUE, label: 'No due date' }]}
                       onChange={(v) => setDue(v === NO_DUE ? null : Number(v))} />
                <span className={styles.dueBox}>
                  <TextField label="Days after" size="s" numeric="digits" maxLength={3} value={dueText ?? (d != null && chip === null ? String(d) : '')}
                             onChange={(v) => { setDueText(v); if (v.trim() !== '') onPatch({ dueDays: Math.max(0, Math.min(365, Number(v))) }) }}
                             onBlur={() => setDueText(null)} />
                </span>
              </span>
            </dd>
          </div>
          <div className={tp.prop}>
            <dt className={tp.key}>Members</dt>
            <dd className={tp.val} data-testid="template-panel-members">
              {!keepMembers ? (
                <Tooltip label={membersOff}><span className={`${tp.words} ${styles.leadMembers}`}>The lead’s members</span></Tooltip>
              ) : (
                <>
                  {members.map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={36} />)}
                  <Tooltip label="Assign members">
                    <IconButton icon="person_add" label="Assign members" size={36} variant="primary" aria-haspopup="dialog" onClick={(e) => onAssign(e.currentTarget)} />
                  </Tooltip>
                </>
              )}
            </dd>
          </div>
          <div className={tp.prop}>
            <dt className={tp.key}>Tags</dt>
            <dd className={tp.val}>
              {stepTags.length ? (
                <button ref={setTagEl} type="button" className={tp.press} aria-haspopup="dialog" aria-expanded={pickerOpen} aria-label={`Tags: ${tagWords} — change`} data-testid="template-panel-tags" onClick={() => setPickerOpen((o) => !o)}>
                  <span className={tp.words}>{tagWords}</span>
                  <Icon name="expand_more" size={20} className={tp.caret} />
                </button>
              ) : (
                <button ref={setTagEl} type="button" className={tp.link} aria-haspopup="dialog" aria-expanded={pickerOpen} data-testid="template-panel-tags" onClick={() => setPickerOpen((o) => !o)}>
                  <Icon name="add" size={20} />Add tag
                </button>
              )}
              <TagPicker open={pickerOpen} tags={tags} value={st.tagIds} anchor={tagEl} onChange={(ids) => onPatch({ tagIds: ids })} onCreate={onCreateTag}
                         onManage={() => { setPickerOpen(false); onManageTags() }} onClose={() => setPickerOpen(false)} />
            </dd>
          </div>
        </dl>
      </div>
      <DrawerRule />
      <section className={tp.section} aria-label="Notes">
        <h3 className={tp.sectionTitle}>Notes</h3>
        {keepDescription ? (
          <InPlaceText kind="notes" value={notes} onChange={setNotes} onDone={commitNotes} label="Notes" placeholder="Add notes: what to bring, what to ask, a link…" testId="template-panel-notes" />
        ) : (
          <div data-testid="template-panel-notes-off">
            <p className={styles.notesOff}>{NOTES_OFF}</p>
            {st.description ? <p className={styles.notesOff}>{st.description}</p> : null}
          </div>
        )}
      </section>
    </Drawer>
  )
}
