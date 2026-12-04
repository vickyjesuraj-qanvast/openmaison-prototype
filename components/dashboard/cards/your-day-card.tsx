'use client'

import { useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { ChipRail } from '@/components/om/chip-rail'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSheetLayout } from '@/components/om/sheet'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { AiMark } from '@/components/writing/writing-help'
import { useAfterCall } from '@/components/dashboard/after-call'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { setTasksDone, undoTasksDone } from '@/app/leads/tasks-actions'
import { TaskPanelAnywhere } from '@/components/leads/tasks/task-panel-anywhere'   // (the to-do consistency round 2026-11-20, K5) a to-do opens here
import { DASHBOARD } from '@/lib/dashboard/model'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the studio's word for its to-dos
import { askMaisonAi } from '@/lib/maison-ai'
import { agendaOrder, dayActOf, dayExtrasOf, dotsOf, leftOf, type AgendaItem, type DayData } from '@/lib/dashboard/cards'
import { CardFrame } from './card-frame'
import styles from './cards.module.css'

/** Rows of a day before its "Show n more" (a phone shows four). */
const DAY_SHOWN = 6
const DAY_SHOWN_PHONE = 4

/**
 * (the Dashboard redesigned, 2026-10-26 — his marks P-06 · P-14; lane D3) **Your day** — "What do I do today?": My tasks and Coming up merged.
 * A day pressed shows its own agenda in place. Today's meetings (Prepare me asks Maison AI; a place has Directions), calls due (Call · WhatsApp
 * — the call remembered, so *Log the call* is offered on return), the member's tasks (late first, red; the tick completes with Undo — the Tasks
 * tab's own `setTasksDone` / `undoTasksDone`), the milestones starting and ending, the Hangouts; Accounting's week is the money due in it.
 *
 * (the calm pass, 2026-10-26 — the Claude Design option with his corrections, brief-calm.md § 1 · § 2; lane C3) The week sits in the card's head
 * (the day shown a tint, never a solid block); the count beside the title is what is still ahead on the day shown; each row reads across a time
 * column ("10:00 AM" · "by 4:30 PM" · "5 days late" in red), a tick circle for a task or a dot for a meeting, the title and one caption, and **one
 * action at most** — Call, the house Row's text button with its glyph (2026-10-27: it was outlined, this page's alone), or Directions as a
 * text link. What he marked Build and the row has no room for (WhatsApp, Prepare me) is in the row's ⋮, shown on the row's hover or focus at a
 * desk and always under a finger.
 *
 * (the to-do consistency round 2026-11-20 — his "make sure all the task related are absolutely consistent across the prototype") A to-do's row
 * speaks as the To-dos list does: the time column in its due words (`dueChip` less the day the week strip names — "4:30 PM", "Sun 15 Nov ·
 * late" in red), the caption the client first ("Benjamin Han · P-2026-002"), and **a press opens the to-do's own panel here** (the shared
 * `TaskPanelAnywhere`; its Open in To-dos carries `?from=/dashboard`) — the row keeps its link for a new tab. The card's frame is as it was.
 */
export function YourDayCard({ data }: { data: DayData | null }) {
  const T = wordsFor('todo')
  const router = useRouter()
  const snackbar = useSnackbar()
  const phone = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the card's phone count is a ≤767 layout
  const [picked, setPicked] = useState<number | null>(null)
  const [more, setMore] = useState(false)
  /* a tick shows at once; the server's answer replaces it (a refusal puts it back) */
  const [ticks, setTicks] = useState<Record<string, boolean>>({})
  /* (the bug-hunt 2026-11-21, R1-2) …and lets go of it once the server agrees (render-phase adjust — the To-dos list's `settledOver`), so a change
     made afterwards — a reopen in the to-do's own panel, a teammate's — reads as the server says, never under a leftover tick. Ticked here this
     visit (D8's look, the check that pops in) is kept on its own. */
  const settled = Object.keys(ticks).filter((id) => { const x = data?.items.find((i) => i.taskId === id); return !x || x.done === ticks[id] })
  if (settled.length) setTicks((t) => { const n = { ...t }; for (const id of settled) delete n[id]; return n })
  const [tickedHere, setTickedHere] = useState<ReadonlySet<string>>(() => new Set())
  /* (the open items 2026-11-28, D8 — a bug fix) …and keeps its place: a to-do ticked during this visit is laid out by its row as it was before the tick
     (late, its hour), as the To-dos list lays out its `kept` ones, so the server's answer — late gone, the hour dropped, the row sorted to the day's
     end and past the fold — never moves it from under the pointer. Never remembered past the visit. */
  const [asWas, setAsWas] = useState<Record<string, Pick<AgendaItem, 'late' | 'time'>>>({})
  const markHere = (id: string, on: boolean) => setTickedHere((s) => { if (s.has(id) === on) return s; const n = new Set(s); if (on) n.add(id); else n.delete(id); return n })
  /* (P-06 · "the call is remembered so Log the call is offered on return") back on the page after a call or a WhatsApp from a row — the
     Dashboard's one after-call piece, shared with Needs you (components/dashboard/after-call.tsx) */
  const afterCall = useAfterCall()
  /* (the to-do consistency round 2026-11-20, K5) the to-do pressed, open in its own panel over the Dashboard */
  const [openTask, setOpenTask] = useState<string | null>(null)

  const today = data?.today ?? 0
  const day = picked ?? today
  const items = useMemo(() => {
    const shownNow = (data?.items ?? []).map((x) => (x.taskId && x.taskId in ticks ? { ...x, done: ticks[x.taskId]!, late: ticks[x.taskId] ? false : x.late } : x))
    if (!Object.keys(asWas).length) return shownNow
    const placeOf = (x: AgendaItem): AgendaItem => (x.taskId && x.taskId in asWas ? { ...x, ...asWas[x.taskId] } : x)
    return [...shownNow].sort((a, b) => agendaOrder(placeOf(a), placeOf(b)))
  }, [data, ticks, asWas])
  if (!data) return null
  const list = items.filter((x) => x.day === day)
  const cap = phone ? DAY_SHOWN_PHONE : DAY_SHOWN
  const shown = more ? list : list.slice(0, cap)
  const hidden = list.length - shown.length
  const left = leftOf(list)
  const weekQuiet = !items.length
  const dayName = data.week.find((w) => w.day === day)
  /* the rows keep one column for a ⋮ when any of them has one, so their actions line up — (dash-d1) `dayExtrasOf`, the rule the ghost is told by */
  const menus = shown.some(dayExtrasOf)

  const tick = async (x: AgendaItem) => {
    if (!x.taskId) return
    const id = x.taskId
    const to = !x.done
    setAsWas((w) => (id in w ? w : { ...w, [id]: { late: x.late, time: x.time } }))   // (D8) its place, as it was before its first tick here
    setTicks((t) => ({ ...t, [id]: to }))
    markHere(id, to)
    let res: Awaited<ReturnType<typeof setTasksDone>>
    const undoLocal = () => { setTicks((t) => { const n = { ...t }; delete n[id]; return n }); markHere(id, false) }
    try { res = await setTasksDone([id], to) } catch (e) { undoLocal(); snackbar({ message: couldnt(to ? `complete the ${T.one}` : `reopen the ${T.one}`, refusalOf(e)) }); return }
    /* a refusal answered as `{ error }` (the house rule) puts the tick back and says why */
    const refused = (res as unknown as { error?: unknown }).error
    if (refused) { undoLocal(); snackbar({ message: couldnt(to ? `complete the ${T.one}` : `reopen the ${T.one}`, refusalOf(refused)) }); return }
    if (!res.changed.length) { snackbar({ message: to ? `The ${T.one} is already completed` : `The ${T.one} is already open` }); router.refresh(); return }
    const back = res
    snackbar({ key: `day-tick-${id}`, message: to ? `${T.One} completed` : `${T.One} reopened`, actionLabel: 'Undo', onAction: () => {
      setTicks((t) => ({ ...t, [id]: !to }))
      markHere(id, !to)
      void undoTasksDone({ taskIds: back.changed, done: to, eventIds: back.eventIds, stamps: back.stamps })
        .then(() => router.refresh(), (e: unknown) => { setTicks((t) => ({ ...t, [id]: to })); markHere(id, to); snackbar({ message: couldnt(to ? `reopen the ${T.one}` : `complete the ${T.one}`, refusalOf(e)) }) })
    } })
    router.refresh()
  }

  const week = (
    <div className={styles.week} data-testid="day-week">
      <ChipRail label="This week" className={styles.weekRail}>
        {data.week.map((w) => {
          const isToday = w.day === today, on = w.day === day
          return (
            <button key={w.day} type="button" className={styles.dayCell} aria-pressed={on} data-today={isToday || undefined} data-testid="day-cell" data-day={w.day}
                    aria-label={`${isToday ? 'Today, ' : ''}${w.full}${w.count ? ` — ${w.count === 1 ? '1 thing' : `${w.count} things`}` : ' — nothing planned'}`}
                    onClick={() => { setPicked(w.day); setMore(false) }}>
              <span className={styles.dayName}>{w.weekday}</span>
              <span className={styles.dayDate}>{w.date}</span>
              <span className={styles.dots} aria-hidden>{Array.from({ length: dotsOf(w.count) }, (_, i) => <i key={i} />)}</span>
            </button>
          )
        })}
      </ChipRail>
    </div>
  )

  return (
    <CardFrame card="day" title="Your day" meta={left ? `${left} ahead` : undefined} legend={week} wide testId="your-day">
      <div className={styles.agenda} data-testid="day-agenda" data-menus={menus || undefined} aria-live="polite"
           aria-label={dayName ? (day === today ? `Today, ${dayName.full}` : dayName.full) : undefined}>
        {weekQuiet ? (
          <div className={styles.quiet} data-testid="day-quiet">
            <p className={styles.quietLine}>Nothing planned this week</p>
            <Button appearance="text" onPress={() => router.push(data.addHref)} data-testid="day-add" className={styles.verb}>New {T.one}</Button>   {/* (the consistency round 2026-11-25 — A4-30, R10) the one create word */}
          </div>
        ) : !list.length ? (
          <p className={styles.quietLine} data-testid="day-empty">{day === today ? 'Nothing planned today' : `Nothing planned on ${dayName?.full.split(' ')[0] ?? 'this day'}`}</p>
        ) : (
          <>
            {shown.map((x) => <AgendaRow key={x.key} x={x} ticked={!!x.taskId && tickedHere.has(x.taskId)} onTick={() => { void tick(x) }}
                                         onCall={(c) => { afterCall.remember({ leadId: x.leadId!, who: x.who ?? 'them', channel: c }) }} onOpenTask={setOpenTask} />)}
            {hidden > 0 || more ? (
              <button type="button" className={styles.moreLink} onClick={() => setMore((m) => !m)} data-testid="day-more" aria-expanded={more}>
                {more ? 'Show less' : `Show ${hidden} more`}
              </button>
            ) : null}
          </>
        )}
      </div>
      {afterCall.sheet}
      <TaskPanelAnywhere taskId={openTask} from={DASHBOARD} onClose={() => setOpenTask(null)} />
    </CardFrame>
  )
}

/** A row's verb beyond its one action: what the ⋮ holds. */
type Extra = { label: string; glyph: ReactNode; run: () => void; testId: string; href?: string }
const open = (href: string) => { window.open(href, '_blank', 'noopener') }
/** What a row offers beyond its one action — WhatsApp on a call, Prepare me on a meeting ahead (his Build, out of sight until wanted). */
function extrasOf(x: AgendaItem, onCall?: (channel: 'Call' | 'WhatsApp') => void): Extra[] {
  const out: Extra[] = []
  if (x.kind === 'call' && !x.done && x.wa) out.push({ label: `WhatsApp ${x.who ?? ''}`.trim(), glyph: <WaMark />, run: () => { onCall?.('WhatsApp'); open(x.wa!) }, testId: 'day-whatsapp', href: x.wa })
  if (x.prepare) out.push({ label: 'Prepare me for this meeting', glyph: <AiMark />, run: () => askMaisonAi({ text: x.prepare! }), testId: 'day-prepare' })
  return out
}

/** (the to-do consistency round 2026-11-20, K5) The to-do a row is — the member's own (`taskId`) or an outside person's on a project's Coming up
    (`task:<id>`, a dot: not theirs to tick) — whose press opens its panel here; null for a meeting, a milestone, a Hangout, money. */
const todoOf = (x: AgendaItem): string | null => x.taskId ?? (x.key.startsWith('task:') ? x.key.slice(5) : null)
/** (K3) A record's number ("P-2026-002") never breaks at its hyphen when a narrow card wraps the caption. */
const keepWhole = (caption: string): ReactNode[] => caption.split(/(\b[A-Z]{1,4}-\d{4}-\d{2,4}\b)/).map((part, i) => (i % 2 ? <span key={i} className={styles.keep}>{part}</span> : part))
/** (K1) A plain press — not a new tab or window (⌘ / Ctrl / Shift / the middle button keep the link's own way). */
const plainPress = (e: ReactMouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

/** One agenda row: the time column · a tick or a dot · its words, opening the record (a to-do: its panel, here) · one action · its ⋮. */
function AgendaRow({ x, ticked = false, onTick, onCall, onOpenTask }: { x: AgendaItem; /** (To-dos round 2, D8) ticked here this visit: the check pops in */ ticked?: boolean; onTick: () => void; onCall: (channel: 'Call' | 'WhatsApp') => void
  /** (the to-do consistency round 2026-11-20, K5) a to-do's press: its own panel, over the Dashboard */ onOpenTask: (taskId: string) => void }) {
  const [menu, setMenu] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const said = x.when ?? x.time ?? ''
  /* (K1) a to-do ticked here this visit is no longer overdue: its column keeps the day, quiet — what the page says of it once it reads again */
  const when = x.done ? said.replace(/ · overdue$/, '') : said
  const parts = when.split(' · ')
  const todo = todoOf(x)
  const extras = extrasOf(x, onCall)
  /* (the close-out round 2026-10-31, dash-d1) the row's one action by the rule the page tells its ghost (`dayActOf`) */
  const act = dayActOf(x)
  const call = act === 'call' ? x.tel ?? null : null
  const maps = act === 'link' ? x.maps ?? null : null
  const whenWords = when ? <span className={styles.whenInline} data-late={x.late || undefined}>{when}<span aria-hidden> · </span></span> : null
  return (
    <div className={styles.agendaRow} data-kind={x.kind} data-late={x.late || undefined} data-done={x.done || undefined} data-ticked={(ticked && x.done) || undefined} data-ended={x.ended || undefined} data-testid="day-row" data-key={x.key}>
      {/* (K1) an overdue to-do's day over its "overdue" — two lines in the column's own 88, beside the title's and the caption's (the dot between them is
          the words' own, kept for a copy and unseen) */}
      <Tooltip label={x.whenFull ?? ''} disabled={!x.whenFull}>   {/* (K1 — P4's held question 1) a late one's full day and hour, on hover or a tap */}
      <span className={styles.when} data-late={x.late || undefined} data-testid="day-when">
        {parts.length > 1 ? parts.map((w, i) => <span key={i} className={styles.whenPart}>{i ? <span className={styles.whenSep}> · </span> : null}{w}</span>) : when}
      </span>
      </Tooltip>
      <span className={styles.mark}>
        {x.taskId ? (
          <Tooltip label={x.done ? 'Mark not done' : 'Mark done'}>
            <IconButton variant="bare" icon={x.done ? 'check_circle' : 'radio_button_unchecked'} iconWeight={300} label={x.done ? `Mark “${x.title}” not done` : `Mark “${x.title}” done`} onClick={onTick} className={styles.tick} data-testid="day-tick" aria-pressed={!!x.done} />
          </Tooltip>
        ) : <span className={styles.dot} data-kind={x.kind} aria-hidden />}
      </span>
      <Link href={x.href} className={styles.words} data-testid="day-open" data-todo={todo ?? undefined}
            onClick={todo ? (e) => { if (!plainPress(e)) return; e.preventDefault(); onOpenTask(todo) } : undefined}>
        <span className={styles.title}>{x.title}</span>
        {x.caption || whenWords ? <span className={styles.caption}>{whenWords}{x.caption ? keepWhole(x.caption) : null}</span> : null}
      </Link>
      <span className={styles.act}>
        {/* (the phone pass 2026-11-29 — B1, REG-7260) a phone's Call is the row's text verb on its foot line, as the desk's and Needs you's — it was a
            square beside the words (`phone` no longer picks it) */}
        {call ? (
          <Button appearance="text" iconStart={<Icon name="call" size={20} weight={300} />} onPress={() => { onCall('Call'); window.location.assign(call) }} data-testid="day-call" data-href={call} className={styles.verb}>Call</Button>
        ) : maps ? (
          <a href={maps} target="_blank" rel="noopener noreferrer" className={styles.textLink} data-testid="day-directions" data-href={maps}>Directions</a>
        ) : null}
      </span>
      {extras.length ? (
        <span ref={anchor} className={styles.rowMore} data-open={menu || undefined}>
          <IconButton icon="more_vert" label={`More on “${x.title}”`} variant="bare" size={24} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} data-testid="day-row-menu" />
          <PortalMenu open={menu} anchor={anchor} onClose={() => setMenu(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={x.title}>
            {extras.map((e) => (
              <span key={e.testId} className={styles.menuRow} data-testid={e.testId} data-href={e.href}>
                <DropdownItem onSelect={() => { setMenu(false); e.run() }}><span className={styles.menuGlyph}>{e.glyph}{e.label}</span></DropdownItem>
              </span>
            ))}
          </PortalMenu>
        </span>
      ) : <span className={styles.rowMore} aria-hidden />}
    </div>
  )
}

/** WhatsApp's own mark, as the lead card draws it (components/leads/lead-cards.tsx). */
function WaMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/figma-assets/whatsapp-grey.svg" width={18} height={18} alt="" className={styles.wa} />
}
