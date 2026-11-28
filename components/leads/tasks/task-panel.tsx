'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Avatar } from '@/components/om/avatar'
import { DatePicker } from '@/components/om/date-picker'
import { PortalMenu } from '@/components/om/portal-menu'
import { Drawer, DrawerAction, DrawerRule } from '@/components/om/drawer'
import { Icon } from '@/components/om/icon'
import NextLink from 'next/link'
import { withFrom } from '@/lib/nav'
import type { TaskLead } from '@/lib/leads/tasks'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { Dropdown, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { FileTile } from '@/components/leads/move-stage/fields'
import { displayDateNear, displayDue, formatInputDateTime, parseInputDateTime } from '@/lib/format'
import type { Member, Tag } from '@/lib/db/schema'
import type { TaskRow } from '@/lib/leads/tasks'
import { clientOfTask } from '@/lib/leads/task-groups'   // (To-dos round 2, D11) the client first, the record under it — the list's words
import { TagPicker } from './tag-picker'
import { DuePresetChips } from './due-presets'
import { dueChip } from './task-card-words'
import { OutsideBadge, OutsideSection } from './outside-person'   // (gaps build, package C — M-03)
import { outsideOf } from '@/lib/leads/outside'
import { taskLinkOf } from '@/lib/leads/task-links'   // (parity map, TD-019)
import styles from './task-panel.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word

/** (fix-A, A-17) A project's to-do in none of its milestones. (To-dos round 2, D11 — REG-5545) The value and the menu's last row say what the
    list's group head says, "Not in a milestone" (was "In no milestone"). */
const NO_MILESTONE = 'Not in a milestone'

export type TaskPatch = { title?: string; description?: string; dueAt?: Date | null }
export type TaskPanelMenuAction = 'template' | 'delete'

/**
 * Task side panel (902:27363 — frames 53 · 54 · 59 · 63 · 160 · 190): a Drawer titled with the studio's word for a to-do, comment ·
 * attach_file · more_vert head actions and a sticky "Mark as done" foot. Spec: design-source/context/lead-tasks/03-panel-tags.txt.
 *
 * (To-dos round 2 — Vicky 2026-11-20, "go with all your recommendations and build it", D11 · REG-5540…5549; the drawing todo-t5-open.png,
 * right half) **The panel reads first.** The to-do's title is the panel's heading and types in place (no box at rest, the field's box while
 * typing); then ONE list of what it is — For (the client first, the record under it) · Due (short words) · Members · Tags · Milestone (a
 * project's) · Created — each value pressed to change it through the same picker as before; then Notes, plain text with a box only while
 * typing; then Outside the studio and Attachments as they were. It replaced a form: the name, the due date and the description in boxes, then
 * Members · Tags · Attachments as sections (REG-290 · REG-729 · R-99).
 * Edits commit on blur (the title, the notes) or at once (the due, tags, members, the milestone) through the callbacks — the panel keeps no
 * server state.
 */
export function TaskPanel({
  task, tags, onClose, onComments, onAttach, onMenu, onChange, onAssign, onTags, onManageTags, onToggleDone, onDetach,
  open = true, now, onCreateTag, lead, focusName = 0,
  onOpenInTasks, milestones, outside, compact = false,
}: {
  task: TaskRow
  /** The studio's members (the assign popover is the host's; the panel shows task.assignees). */
  team: Member[]
  tags: Tag[]
  onClose: () => void
  /** The rail's Tasks page (REG-466): the task's lead as the first row — a link to its Tasks tab, or "Studio"; omitted on a lead's own tab. */
  lead?: TaskLead | null
  onComments: () => void
  onAttach: () => void
  onMenu: (action: TaskPanelMenuAction) => void
  /** A save; it may answer whether it landed (`run`'s boolean) — a refused due date then goes back to the saved one. */
  onChange: (patch: TaskPatch) => void | Promise<boolean>
  onAssign: (anchor: HTMLElement) => void
  onTags: (tagIds: string[]) => void
  onManageTags: () => void
  onToggleDone: () => void
  onDetach: (fileId: string) => void
  /** Optional extras: mount state for the Drawer's slide (default open), the host's day-granular "now" for the date
   *  picker (never Date.now() in render), and the Add Tag field's "hit enter to add". */
  open?: boolean
  now?: number
  onCreateTag?: (name: string) => void
  /** (UX audit 2026-09-30, T6) Bumped by a double-click on the row's title: the title takes the caret with its text selected — rename here. */
  focusName?: number
  /** (Dane's UAT 5.05) Opened over the lead's Overview: the head's arrow goes to the full Tasks tab with this task open. */
  onOpenInTasks?: () => void
  /** (fix-A, A-17) A project's task: the milestone it sits in, picked here as in the table's cell (the only way on a phone). */
  milestones?: { options: { id: string; title: string }[]; onPick: (milestoneId: string | null) => void }
  /** (gaps build, package C — M-03) Someone outside the studio on it: add, edit, take off, send on WhatsApp — the host's dialog and actions. */
  outside?: { onAdd: () => void; onEdit: () => void; onSend: () => void; onRemove: () => void }
  /** (Leads on the move, L4 — P-10 · C-24) A phone or a touch tablet. (To-dos round 2, D11) The read-first panel is one order at every width;
      under a finger Due keeps its presets under it (Tomorrow 10:00 · In 3 days · Next week · Pick a day) and every value is a 44 target. */
  compact?: boolean
}) {
  // Day-granular "today" for the Material picker: the host's `now`, else one lazy read at mount (no Date.now() in render).
  const [mountedAt] = useState(() => new Date())
  const T = wordsFor('todo')
  const today = now !== undefined ? new Date(now) : mountedAt

  // Local drafts for the blur-committed fields, re-seeded whenever the task (or its saved text) changes — render-phase adjust pattern.
  const desc = task.description ?? ''
  const [seed, setSeed] = useState({ id: task.id, title: task.title, desc })
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(desc)
  if (seed.id !== task.id || seed.title !== task.title || seed.desc !== desc) {
    setSeed({ id: task.id, title: task.title, desc })
    setTitle(task.title)
    setDescription(desc)
  }
  const commitTitle = () => {
    const t = title.trim()
    if (!t) { setTitle(task.title); return }   // a task keeps its name — an emptied title falls back to the saved one
    if (t !== task.title) onChange({ title: t })
  }
  const commitDescription = () => {
    if (description !== desc) onChange({ description })
  }

  /* (Dane UAT 5.05) Due is a date AND a time — the field "Set a follow-up" writes (REG-608), so a follow-up at 10:00 AM can be moved
     here without losing its hour: the picker keeps the time when only the day changes, and the time row changes it. Each pick saves at
     once; the value shows the pick until the saved task catches up (a quick hour-then-minute must not read a stale day), and a refused
     save puts the saved value back. (To-dos round 2, D11) The value says it in short words ("Today · 10:00 AM", "Wed 25 Nov · 5:00 PM",
     "Sun 15 Nov · 10:00 AM · overdue"), the list's; the full date is its tooltip; a press opens the same picker with its time row. */
  const savedDue = task.dueAt ? formatInputDateTime(task.dueAt) : ''
  const [dueDraft, setDueDraft] = useState<{ id: string; value: string } | null>(null)
  if (dueDraft && (dueDraft.id !== task.id || dueDraft.value === savedDue)) setDueDraft(null)   // another task, or the save landed
  const dueValue = dueDraft && dueDraft.id === task.id ? dueDraft.value : savedDue
  const dueShown = parseInputDateTime(dueValue)
  const changeDue = (v: string) => {
    const d = parseInputDateTime(v)
    if (!d || v === dueValue) return
    setDueDraft({ id: task.id, value: v })
    const saved = onChange({ dueAt: d })
    if (saved) void saved.then((ok) => { if (!ok) setDueDraft((cur) => (cur && cur.value === v ? null : cur)) })
  }
  const [dueOpen, setDueOpen] = useState(false)
  const dueBtn = useRef<HTMLButtonElement>(null)
  const chip = dueChip(dueShown, task.done, today.getTime())

  const [menuOpen, setMenuOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [addTagEl, setAddTagEl] = useState<HTMLElement | null>(null)   // the Tags value, exempt from the picker's outside-press (REG-153)
  const [msOpen, setMsOpen] = useState(false)
  const msAnchor = useRef<HTMLSpanElement>(null)

  const actions: ReactNode = (
    <>
      {onOpenInTasks ? <DrawerAction icon="arrow_outward" label={`Open in ${T.place}`} onClick={onOpenInTasks} /> : null}
      {/* (UX audit 2026-09-30, T8) the comment icon carries its count, as the row's comment chip does */}
      <span className={styles.countHost}>
        <DrawerAction icon="comment" label={task.comments.length ? `Comments (${task.comments.length})` : 'Comments'} onClick={onComments} />
        {task.comments.length ? <span className={styles.count} aria-hidden data-testid="panel-comment-count">{task.comments.length}</span> : null}
      </span>
      <DrawerAction icon="attach_file" label="Attach files" onClick={onAttach} />
      <span className={styles.menuHost}>
        <DrawerAction icon="more_vert" label="More" expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} />
        {/* Panel kebab (frame 160): 200-wide menu → "Save as Template" · "Delete" (red). One phrase everywhere (build plan). */}
        <Dropdown open={menuOpen} onClose={() => setMenuOpen(false)} align="right" width={MENU_WIDTH.standard} sheetTitle={T.One}>
          <DropdownItem onSelect={() => { setMenuOpen(false); onMenu('template') }}>Save as a template</DropdownItem>
          <DropdownItem tone="danger" onSelect={() => { setMenuOpen(false); onMenu('delete') }}>Delete</DropdownItem>   {/* (REG-728) the row's own tone */}
        </Dropdown>
      </span>
    </>
  )

  // Footer (956,68): Buttons Primary/36/Filled leading icon radio_button_unchecked "Mark as done" (the calm UI build 2026-10-27, 1-23 · W-044 — was
  // "Mark as Completed"), full width. The mock has no done-state footer — the same button reads "Completed" with check_circle and pressing it
  // reopens the task. (To-dos round 2, D11) the panel's one filled button, as it was.
  const footer = (
    <Button className={styles.fullWidth}
            iconStart={<Icon name={task.done ? 'check_circle' : 'radio_button_unchecked'} size={20} fill={task.done} />}
            onPress={onToggleDone}>
      {task.done ? 'Completed' : 'Mark as done'}
    </Button>
  )

  /* ── For (To-dos round 2, D11 — REG-5541): the client's name first, the record under it ("P-2026-002 · HDB 5-Room" · "Lead · New"), the list's
     own words (`clientOfTask`). On the To-dos place (the host passes `lead`) it is the link to the record's To-dos, as it was (fix-A, A-20);
     on a record's own tab, and over its Overview, it reads as words — a link to the page you are on could not act (rule 4). Was "Project" /
     "Lead" / "For" by what the record is, the name then the number on one line (the calm UI build, 1-23 · W-231 · 1-16). */
  const client = clientOfTask({ lead: lead !== undefined ? lead : task.lead })
  const forRow = (
    <div className={styles.prop}>
      <dt className={styles.key}>For</dt>
      <dd className={styles.val} data-testid="panel-for">
        <span className={styles.forWho}>
          {lead && client.href
            ? <NextLink href={withFrom(client.href, '/tasks')} className={styles.leadLink}>{client.label}</NextLink>
            : <span className={styles.forName}>{client.label}</span>}
          <span className={styles.forSub}>{client.sub}</span>
        </span>
      </dd>
    </div>
  )

  /* ── Due (REG-5542) ── */
  const dueWords = chip ? chip.text : 'Set due date'
  const dueRow = (
    <div className={styles.prop} data-testid="panel-when">
      <dt className={styles.key}>Due</dt>
      <dd className={styles.val}>
        <Tooltip label={dueShown ? displayDue(dueShown) : ''} disabled={!dueShown || dueOpen}>
          <button ref={dueBtn} type="button" className={styles.link} data-tone={chip?.tone} data-testid="panel-due"
                  aria-haspopup="dialog" aria-expanded={dueOpen}
                  aria-label={dueShown ? `Due ${dueWords} (${displayDue(dueShown)}) — change` : 'Set due date'}
                  onClick={() => setDueOpen((o) => !o)}>
            <Icon name={dueShown ? 'event' : 'calendar_add_on'} size={20} />
            {dueWords}
          </button>
        </Tooltip>
        <DatePicker open={dueOpen} anchorRef={dueBtn} anchorKey={task.id} value={dueShown} today={today} label="Due date" withTime
                    onSelect={(d) => changeDue(formatInputDateTime(d))} onClose={() => setDueOpen(false)} />
      </dd>
      {compact ? (
        /* (Leads on the move, L4 — P-10 · C-06) under a finger the presets stay under the day: one tap sets the day and its hour, a second
           takes the date off again */
        <dd className={styles.wide}>
          <DuePresetChips value={dueShown} now={today.getTime()} label="Due date presets" testId="panel-due-presets"
                          onChange={(d) => { if (d) changeDue(formatInputDateTime(d)); else if (task.dueAt) void onChange({ dueAt: null }) }} />
        </dd>
      ) : null}
    </div>
  )

  /* ── Members (REG-290; mock: Assignees): Avatar 36 per member + Icon Buttons Primary/36/Outlined person_add → the host's Assign popover ── */
  const membersRow = (
    <div className={styles.prop}>
      <dt className={styles.key}>Members</dt>
      <dd className={styles.val}>
        {task.assignees.map((m) => (
          /* (REG-287) om/avatar ships 36 — the mock's "Generic 36" is the component's own size, not a resized 40. */
          <Avatar key={m.id} name={m.name} color={m.color} size={36} />
        ))}
        {/* (gaps build, package C — M-03) the outside person stands with the members, their section below says who */}
        {outsideOf(task) ? <OutsideBadge o={outsideOf(task)!} size={36} /> : null}
        {/* (Leads on the move, L4 — C-02) on a finger the house IconButton's own centred 44 box is the target */}
        <Tooltip label="Assign members">
          <IconButton icon="person_add" label="Assign members" size={36} variant="primary" aria-haspopup="dialog"
                      onClick={(e) => onAssign(e.currentTarget)} />
        </Tooltip>
      </dd>
    </div>
  )

  /* ── Tags (REG-5543): the tags as words, or "+ Add tag"; either opens the same picker, hung under the row (frame 65) ── */
  const tagWords = task.tags.map((t) => t.name).join(' · ')
  const tagsRow = (
    <div className={styles.prop}>
      <dt className={styles.key}>Tags</dt>
      <dd className={styles.val}>
        {task.tags.length ? (
          <button ref={setAddTagEl} type="button" className={styles.press} aria-haspopup="dialog" aria-expanded={pickerOpen}
                  aria-label={`Tags: ${tagWords} — change`} data-testid="panel-tags" onClick={() => setPickerOpen((o) => !o)}>
            <span className={styles.words}>{tagWords}</span>
            <Icon name="expand_more" size={20} className={styles.caret} />
          </button>
        ) : (
          <button ref={setAddTagEl} type="button" className={styles.link} aria-haspopup="dialog" aria-expanded={pickerOpen}
                  data-testid="panel-tags" onClick={() => setPickerOpen((o) => !o)}>
            <Icon name="add" size={20} />
            Add tag
          </button>
        )}
        {/* hung under the whole row (the row is its positioned box), the body's full width, as it hung under the Tags head */}
        <TagPicker open={pickerOpen} tags={tags} value={task.tags.map((t) => t.id)} anchor={addTagEl}
                   onChange={onTags} onCreate={onCreateTag}
                   onManage={() => { setPickerOpen(false); onManageTags() }}
                   onClose={() => setPickerOpen(false)} />
      </dd>
    </div>
  )

  /* ── Milestone (fix-A, A-17 · REG-5545): a project's to-do — the milestone it sits in, or "Not in a milestone"; the table cell's menu ── */
  const current = milestones ? milestones.options.find((m) => m.id === task.milestoneId) ?? null : null
  const milestoneRow = milestones ? (
    <div className={styles.prop} data-testid="panel-milestone">
      <dt className={styles.key}>Milestone</dt>
      <dd className={styles.val}>
        <span ref={msAnchor} className={styles.anchor}>
          <button type="button" className={styles.press} data-none={current ? undefined : ''} aria-haspopup="menu" aria-expanded={msOpen}
                  aria-label={`Milestone: ${current?.title ?? NO_MILESTONE} — change`} onClick={() => setMsOpen((o) => !o)}>
            <span className={styles.words}>{current?.title ?? NO_MILESTONE}</span>
            <Icon name="expand_more" size={20} className={styles.caret} />
          </button>
        </span>
        <PortalMenu open={msOpen} anchor={msAnchor} onClose={() => setMsOpen(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Milestone">
          {milestones.options.map((m) => (
            <DropdownItem key={m.id} role="menuitemradio" checked={task.milestoneId === m.id}
                          onSelect={() => { setMsOpen(false); if (task.milestoneId !== m.id) milestones.onPick(m.id) }}>{m.title}</DropdownItem>
          ))}
          <DropdownItem role="menuitemradio" checked={!current} onSelect={() => { setMsOpen(false); if (current) milestones.onPick(null) }}>{NO_MILESTONE}</DropdownItem>
        </PortalMenu>
      </dd>
    </div>
  ) : null

  /* ── Created (REG-5544): who made it · the day — was Creator (face + name) and Created on, two rows; on a finger one line at the end ── */
  const createdRow = (
    <div className={styles.prop}>
      <dt className={styles.key}>Created</dt>
      <dd className={styles.val} data-testid="panel-made-by">
        {/* (the Projects polish 2026-11-26, R1) the day it was made without this year's year — "25 Nov", "25 Nov ’25" */}
        <span className={styles.words}>{task.creator ? `${task.creator.name} · ${displayDateNear(task.createdAt, today.getTime())}` : displayDateNear(task.createdAt, today.getTime())}</span>
      </dd>
    </div>
  )

  /* (parity map, TD-019) a task that leads somewhere — the ask to add someone opens Members' Add member, filled */
  const taskLink = (() => { const to = taskLinkOf({ title: task.title, leadId: task.leadId ?? null, description: task.description ?? null }); return to ? <NextLink href={to.href} className={styles.leadLink} data-testid="task-link">{to.label}</NextLink> : null })()

  /* Attachments: FileTile tiles (frame 59 / 190; tile size from 781:58405 — the spec is silent, REG-151) + Buttons Secondary/36/Outlined "Attach Files" */
  const attachmentsBlock = (
    <section className={styles.section} aria-label="Attachments">
      <h3 className={styles.sectionTitle}>Attachments</h3>
      {task.attachments.length ? (
        <div className={styles.tiles}>
          {/* These are real lead_files rows picked in the Attach files modal, so each tile shows that file's own
              thumbnail and kind — an image named Q-101 must not be drawn as the PDF the modal never showed. */}
          {task.attachments.map((f) => <FileTile key={f.id} name={f.name} thumb={f.thumb} kind={f.kind} onDelete={() => onDetach(f.id)} />)}
        </div>
      ) : null}
      <Button className={styles.fullWidth} variant="secondary" appearance="outlined" iconStart={<Icon name="attach_file" size={20} />} onPress={onAttach}>
        Attach files
      </Button>
    </section>
  )

  return (
    <Drawer open={open} title={T.One} actions={actions} footer={footer} onClose={onClose}>
      {/* The to-do itself: its title as the heading, then one list of what it is (todo-t5-open.png, right half) */}
      <div className={styles.lead} data-compact={compact || undefined}>
        <h3 className={styles.titleHead}>
          <InPlaceText kind="title" value={title} onChange={setTitle} onDone={commitTitle} onCancel={() => setTitle(task.title)}
                       label={`${T.One} name`} focusKey={focusName} testId="panel-title" />
        </h3>
        <dl className={styles.props}>
          {forRow}
          {dueRow}
          {membersRow}
          {tagsRow}
          {milestoneRow}
          {createdRow}
        </dl>
      </div>

      <DrawerRule />

      {/* Notes (REG-5546): the description as text — a box only while it is typed; saved as it is left, as the description was */}
      <section className={styles.section} aria-label="Notes">
        <h3 className={styles.sectionTitle}>Notes</h3>
        <InPlaceText kind="notes" value={description} onChange={setDescription} onDone={commitDescription}
                     label="Notes" placeholder="Add notes: what to bring, what to ask, a link…" testId="panel-notes" />
        {taskLink}
      </section>

      {outside ? (
        <>
          <DrawerRule />
          <OutsideSection o={outsideOf(task)} onAdd={outside.onAdd} onEdit={outside.onEdit} onSend={outside.onSend} onRemove={outside.onRemove} />
        </>
      ) : null}

      <DrawerRule />

      {attachmentsBlock}
    </Drawer>
  )
}

/**
 * (To-dos round 2, D11 — REG-5540 · REG-5546) Words that read as text and type in place — the panel's title and its notes. No box at rest
 * (the hover's tint says it can be typed into; the title's pencil too, and always under a finger), the field's box (the DS field's 2px primary)
 * only while it is typed; it grows with its words. It is left by a press elsewhere or Tab (saved, as the boxes were), Enter on the title
 * (a title is one line) and Escape — the title puts its name back, as the house title field does (contracts' `HeaderTitle`); the notes keep
 * what was typed and save it. Escape here never closes the panel: this listener is registered before the Drawer's (a child's effect runs
 * before its parent's, and the Drawer re-registers on every render), and it claims the key with preventDefault, which the Drawer honours.
 */
/* (the to-do consistency round 2026-11-20) exported — the to-do template editor's panel types its title and notes in place, this one */
export function InPlaceText({ kind, value, onChange, onDone, onCancel, label, placeholder, focusKey = 0, testId }: {
  kind: 'title' | 'notes'
  value: string
  onChange: (v: string) => void
  /** Leaving the field: the host saves. */
  onDone: () => void
  /** Escape on the title: the name as it was saved, nothing saved. */
  onCancel?: () => void
  label: string
  placeholder?: string
  /** Bumped: the field takes the caret with its text selected (the row title's double-click, T6). */
  focusKey?: number
  testId?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const skip = useRef(false)   // an Escape on the title: the blur that follows saves nothing
  const latest = useRef({ kind, onCancel })
  useEffect(() => { latest.current = { kind, onCancel } })

  /* grows with its words: the box's height is its text's (its border added back) — on every change, a new width and once the fonts are in */
  const grow = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [])
  useLayoutEffect(grow, [value, grow])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let width = el.clientWidth
    const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; grow() } })
    ro.observe(el)
    void document.fonts?.ready.then(grow)
    return () => ro.disconnect()
  }, [grow])

  /* Escape leaves the field and keeps the panel open (see above) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current
      if (e.key !== 'Escape' || e.defaultPrevented || !el || document.activeElement !== el) return
      e.preventDefault()
      if (latest.current.kind === 'title') { skip.current = true; latest.current.onCancel?.() }
      el.blur()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  /* (UX audit 2026-09-30, T6) a double-click on the row's title: the caret here, the words selected */
  useEffect(() => {
    if (!focusKey) return
    const el = ref.current
    if (el) { el.focus(); el.select() }
  }, [focusKey])

  return (
    <span className={kind === 'title' ? styles.titleWrap : styles.notesWrap}>
      <textarea ref={ref} rows={1} value={value} aria-label={label} placeholder={placeholder} data-testid={testId} spellCheck
                className={kind === 'title' ? `${styles.edit} ${styles.titleEdit}` : `${styles.edit} ${styles.notesEdit}`}
                onChange={(e) => onChange(kind === 'title' ? e.target.value.replace(/[\r\n]+/g, ' ') : e.target.value)}
                onKeyDown={(e) => { if (kind === 'title' && e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }}
                onBlur={() => { if (skip.current) { skip.current = false; return } onDone() }} />
      {kind === 'title' ? <span className={styles.pencil} aria-hidden><Icon name="edit" size={20} weight={300} /></span> : null}
    </span>
  )
}
