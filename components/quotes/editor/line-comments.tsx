'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { withFrom } from '@/lib/nav'
import { commentTasks, makeCommentTask, type CommentTask } from '@/app/quotes/comment-actions'
import { Button } from '@/components/ds'
import { Drawer } from '@/components/om/drawer'
import { Icon } from '@/components/om/icon'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { CommentAvatar } from '@/components/leads/tasks/comments-panel'
import { relativeTime } from '@/lib/format'
import type { Member, QuoteItemComment } from '@/lib/db/schema'
import styles from '@/components/leads/tasks/comments-panel.module.css'
import own from './line-comments.module.css'
import { wordsFor } from '@/lib/menu/model'

/**
 * (REG-627, quote editor parity Q-30) Comments on the quote's lines — the Tasks comments panel (902:28619) for a line: the drawer, the
 * thread, the composer in the footer, "Clients can’t see these comments". Opened on a line (its ⋯ › Comment, or the count beside its
 * name) it is that line's thread, with "All comments" as the way back; from the header's Comments it lists every line that has a thread,
 * and the composer asks which line. Edit on one's own comments, Delete on all — the Tasks rule.
 */
export function LineCommentsDrawer({ open, lines, comments, focus, me, members, now, onFocus, onClose, onAdd, onEdit, onDelete, readOnly = false }: {
  /** (Cut 9 2026-11-07 — G1) A member who reads the quote only to answer it reads the thread: no composer, no row's ⋮ (the note on Request changes is theirs to write). */
  readOnly?: boolean
  open: boolean
  lines: { id: string; name: string }[]
  comments: QuoteItemComment[]
  /** The line whose thread is open; null = every thread. */
  focus: string | null
  me: Member | null
  members: Member[]
  now: number
  onFocus: (itemId: string | null) => void
  onClose: () => void
  onAdd: (itemId: string, body: string) => void
  onEdit: (id: string, body: string) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = useState('')
  const [target, setTarget] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null)
  const live = new Set(lines.map((l) => l.id))
  const nameOf = (id: string) => lines.find((l) => l.id === id)?.name || 'Item'
  const shown = comments.filter((c) => live.has(c.itemId) && (!focus || c.itemId === focus))
  const threads = focus ? [focus] : [...new Set(shown.map((c) => c.itemId))]
  const postTo = focus ?? target ?? threads[0] ?? lines[0]?.id ?? null
  const submit = () => { const body = draft.trim(); if (!body || !postTo) return; onAdd(postTo, body); setDraft('') }
  const saveEdit = () => { if (!editing) return; const body = editing.body.trim(); if (body) onEdit(editing.id, body); setEditing(null) }
  const author = (id: string) => members.find((m) => m.id === id) ?? null
  /* (UAT round 2026-11-01, row 512) a comment becomes a task — Make a task, the client asks' piece; made, its kebab opens it and a quiet line
     under the comment names it. The links are read when the drawer opens, and kept as each press answers. */
  const router = useRouter(); const pathname = usePathname(); const search = useSearchParams().toString()
  const here = search ? `${pathname}?${search}` : pathname
  const snackbar = useSnackbar()
  const T = wordsFor('todo')
  const quoteId = comments[0]?.quoteId ?? null
  const [tasks, setTasks] = useState<Record<string, CommentTask>>({})
  const [making, setMaking] = useState<string | null>(null)
  useEffect(() => {
    if (!open || !quoteId) return
    let live = true
    void commentTasks(quoteId).then((t) => { if (live) setTasks(t) }).catch(() => {})
    return () => { live = false }
  }, [open, quoteId])
  const openTask = (t: CommentTask) => router.push(withFrom(t.href, here))
  const makeTask = async (c: QuoteItemComment) => {
    const had = tasks[c.id]; if (had) { openTask(had); return }
    if (making) return
    setMaking(c.id)
    try {
      const r = await makeCommentTask(c.id)
      if ('error' in r) { snackbar({ message: couldnt(`make the ${T.one}`, r.error) }); return }
      setTasks((t) => ({ ...t, [c.id]: r }))
      snackbar({ message: r.made ? `${T.One} made — ${r.title}` : `This comment has its ${T.one} already`, actionLabel: 'Open', onAction: () => openTask(r) })   // (invented copy)
    } catch (e) { snackbar({ message: couldnt(`make the ${T.one}`, refusalOf(e)) }) } finally { setMaking(null) }
  }

  return !open ? null : (
    <Drawer open crumb={focus ? 'Comments / ' : undefined} onBack={focus ? () => onFocus(null) : undefined} title={focus ? nameOf(focus) : 'Comments'} label={focus ? `Comments on ${nameOf(focus)}` : 'Comments'} onClose={onClose}
            footer={readOnly ? undefined :
              <div className={styles.composer} data-testid="line-comment-composer">
                <CommentAvatar member={me} />
                <div className={styles.composerCol}>
                  {!focus && lines.length ? (
                    <TextField label="Comment on" mode="select" size="s" options={lines.map((l) => l.name || 'Item')} value={postTo ? nameOf(postTo) : ''}
                               onChange={(v) => setTarget(lines.find((l) => (l.name || 'Item') === v)?.id ?? null)} />
                  ) : null}
                  <TextField className={styles.field} label="Write a comment" placeholder="Write a comment" value={draft} onChange={setDraft}
                             onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } }} />
                  <div className={styles.composerRow}>
                    <span className={styles.privacy}>Clients can’t see these comments</span>
                    <Button onPress={submit} isDisabled={!draft.trim() || !postTo}>Send</Button>
                  </div>
                </div>
              </div>
            }>
      <div className={styles.thread} data-testid="line-comments">
        {/* (the restore 2026-10-31, R-194 — the calm UI build's 4-49 had dropped the count while empty and shortened the line) the head's count at
            every count, and the empty line's way in: a line's own ⋯ menu */}
        <span className={styles.count}>{shown.length === 1 ? '1 comment' : `${shown.length} comments`}{focus ? '' : threads.length ? ` · ${threads.length} ${threads.length === 1 ? 'item' : 'items'}` : ''}</span>
        {!shown.length ? <p className={own.empty}>{focus ? 'No comments on this item yet. Ask your team about it below.' : 'No comments on this quote’s items yet. Comment on an item from its ⋯ menu, or pick one below.'}</p> : null}
        {threads.map((itemId) => (
          <section key={itemId} className={own.group} aria-label={`Comments on ${nameOf(itemId)}`}>
            {focus ? null : (
              <button type="button" className={own.lineHead} onClick={() => onFocus(itemId)}>
                <Icon name="comment" size={16} weight={300} /><span className={own.lineName}>{nameOf(itemId)}</span><Icon name="chevron_right" size={18} />
              </button>
            )}
            {shown.filter((c) => c.itemId === itemId).map((c) => {
              const mine = c.authorId === me?.id
              const a = author(c.authorId)
              const isEditing = editing?.id === c.id
              return (
                <div key={c.id} className={styles.comment} data-testid="line-comment">
                  <CommentAvatar member={a} />
                  <div className={styles.textCol}>
                    <div className={styles.meta}>
                      <span className={styles.author}>{mine ? 'You' : a?.name ?? 'Member'}</span>
                      <span className={styles.time}>{relativeTime(c.createdAt, new Date(now))}</span>
                      {readOnly ? null : <CommentMenu open={menuFor === c.id} mine={mine} onToggle={() => setMenuFor((m) => (m === c.id ? null : c.id))} onClose={() => setMenuFor(null)}
                                   task={tasks[c.id] ? 'open' : 'make'} onTask={() => { setMenuFor(null); void makeTask(c) }}
                                   onEdit={() => { setMenuFor(null); setEditing({ id: c.id, body: c.body }) }} onDelete={() => { setMenuFor(null); onDelete(c.id) }} />}
                    </div>
                    {isEditing && editing ? (
                      <div className={styles.editBlock}>
                        <TextField className={styles.field} label="" value={editing.body} autoFocus onChange={(v) => setEditing((e) => (e ? { ...e, body: v } : e))}
                                   onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveEdit() } if (e.key === 'Escape') { e.preventDefault(); setEditing(null) } }} />
                        <div className={styles.editRow}>
                          <Button size="sm" variant="secondary" appearance="outlined" onPress={() => setEditing(null)}>Cancel</Button>
                          <Button size="sm" onPress={saveEdit}>Save</Button>
                        </div>
                      </div>
                    ) : <p className={styles.body}>{c.body}</p>}
                    {/* (row 512) the task this comment became — the house link, one quiet line */}
                    {tasks[c.id] ? (
                      <Link className={own.task} href={withFrom(tasks[c.id]!.href, here)} data-testid="line-comment-task">
                        <Icon name="task" size={16} weight={300} /><span className={own.taskText}>{tasks[c.id]!.done ? `${T.One} done` : T.One} · {tasks[c.id]!.title}</span>
                      </Link>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </section>
        ))}
      </div>
    </Drawer>
  )
}

/** (REG-728) A comment's kebab: its menu opens through the body portal (PortalMenu), as every row menu does — the inline one sat inside
 *  the drawer's scroller. The trigger stays the Tasks thread's; Delete is the house row's danger tone (the same red). */
function CommentMenu({ open, mine, task, onTask, onToggle, onClose, onEdit, onDelete }: { open: boolean; mine: boolean; /** (row 512) */ task: 'make' | 'open'; onTask: () => void; onToggle: () => void; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const anchor = useRef<HTMLDivElement>(null)
  return (
    <div ref={anchor} className={styles.kebabWrap}>
      <Tooltip label="Comment actions" disabled={open}>
        <button type="button" className={styles.kebab} aria-label="Comment actions" aria-haspopup="menu" aria-expanded={open} onClick={onToggle}>
          <Icon name="more_horiz" size={20} />
        </button>
      </Tooltip>
      <PortalMenu open={open} anchor={anchor} onClose={onClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle="Comment">
        {/* (UAT round 2026-11-01, row 512) the client asks' row: made once, it opens what it made */}
        <DropdownItem onSelect={onTask}><span data-testid="line-comment-make-task">{task === 'open' ? `Open the ${wordsFor('todo').one}` : `Make ${wordsFor('todo').a}`}</span></DropdownItem>
        {mine ? <DropdownItem onSelect={onEdit}>Edit</DropdownItem> : null}
        <DropdownItem tone="danger" onSelect={onDelete}>Delete</DropdownItem>
      </PortalMenu>
    </div>
  )
}
