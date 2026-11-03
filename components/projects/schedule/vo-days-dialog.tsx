'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { ChoiceCard } from '@/components/om/choice-card'
import { dayLabel, daysWord, followersOf, moveWith, nextWeekday, plural, rangeLabel, type Milestone } from '@/lib/projects/schedule-model'
import { asksPastEnd } from '@/lib/projects/schedule-rules'
import { milestoneForStage, voMilestoneTitle } from '@/lib/projects/schedule-variations'
import type { VoDayAsk } from '@/lib/projects/schedule'
import m from './moment.module.css'

type Way = 'move' | 'add' | 'shorten'
const DAYS_MAX = 365
const workday = (n: number) => { let d = n; while ([0, 6].includes(new Date(d * 86_400_000).getUTCDay())) d++; return d }

/**
 * (parity map, SC-094 — his "build everything that's in 1.0" 2026-10-10; 1.0's VO "timeline impact days", E-253) An approved variation order's
 * extra days — "VO-3 adds 3 days — move what follows?": the house Dialog over one choice, the milestone the days go on (the running one first,
 * then a paused one, else the next to start), with what the move does said before the press. **Move the schedule** makes it that many days longer and the move
 * carries what follows (the Schedule's own rule); a Designer's or a Manager's press on a stage under way asks an Owner or an Admin for the days
 * instead (simplify Q-18, kept) and the button says so. **Not now** leaves the dates as they are. Closes only once its answer lands.
 * INVENTED COPY: the title, the lede, the preview line, "Ask for the days", "Not now".
 *
 * (UAT round 4 2026-11-02, row 559 — Style ID: "VOs (both additions and deductions) are not being reflected in the project plan") The dialog
 * grows the order's WORK: **Add its work to the schedule** — a milestone "VO-1 · {its title}" after the one picked (its stage's: "Carpentry
 * fabrication" for a carpentry order), as long as its own days or its lines' estimate, what followed the picked one waiting for it; and, for an
 * order that takes work out, **Take n days off a milestone** — the stage its lines leave runs shorter and what follows comes forward. The
 * choices show as cards when there is more than one; an order with its own days opens on Move (as before), one with only work on Add, one that
 * only takes out on Shorten. Every answer is one sentence with one Undo. INVENTED COPY (REG-4420…): the cards' words, the previews, the buttons.
 */
export function VoDaysDialog({ open, vo, list, today, role, onClose, onMove, onAdd, onShorten, onNotNow }: {
  open: boolean
  vo: VoDayAsk | null
  list: Milestone[]
  today: number
  /** The viewer's role — whether a stage under way asks for the days instead. */
  role: string
  onClose: () => void
  /** Resolves true once the move (or the ask) lands. */
  onMove: (milestoneId: string) => Promise<boolean>
  /** (UAT row 559) The order's work as a milestone after this one, this many days long. */
  onAdd: (afterId: string, days: number) => Promise<boolean>
  /** (UAT row 559) This many days off this milestone. */
  onShorten: (milestoneId: string, days: number) => Promise<boolean>
  onNotNow: () => Promise<boolean>
}) {
  const open_ = list.filter((x) => x.status !== 'done')
  /* the running one first (under way), then a paused one, then the next to start */
  const first = open_.find((x) => x.status === 'in_progress') ?? open_.find((x) => x.status === 'blocked') ?? open_.find((x) => x.status === 'not_started') ?? null
  const ways: Way[] = vo ? [...(vo.days > 0 ? ['move' as const] : []), ...(vo.work?.adds ? ['add' as const] : []), ...(vo.work?.takes ? ['shorten' as const] : [])] : []
  const stageOne = vo?.work ? milestoneForStage(list, vo.work.stage) : null
  const lessOne = vo?.work ? milestoneForStage(open_, vo.work.lessStage) : null
  const pickFor = (w: Way): string | null => w === 'add' ? (stageOne ?? first ?? list[list.length - 1] ?? null)?.id ?? null
    : w === 'shorten' ? (lessOne ?? first)?.id ?? null : first?.id ?? null
  const daysFor = (w: Way) => (w === 'add' ? String(vo?.work?.days || vo?.days || 1) : w === 'shorten' ? String(vo?.work?.less || 1) : '')
  const [way, setWay] = useState<Way>('move')
  const [pick, setPick] = useState<string | null>(null)
  const [days, setDays] = useState('')
  const [busy, setBusy] = useState(false)
  const [was, setWas] = useState(false)
  if (open !== was) {
    setWas(open)
    if (open) { const w = ways[0] ?? 'move'; setWay(w); setPick(pickFor(w)); setDays(daysFor(w)); setBusy(false) }
  }
  const choose = (w: Way) => { setWay(w); setPick(pickFor(w)); setDays(daysFor(w)) }
  if (!vo) return null
  /* two milestones of one name read apart by their dates (the panel's B-51) */
  const pool = way === 'add' ? list : open_
  const label = (x: Milestone) => (pool.filter((o) => o.title === x.title).length > 1 ? `${x.title} (${rangeLabel(x.start, x.end)})` : x.title)
  const chosen = pool.find((x) => x.id === pick) ?? null
  const n = Math.round(Number(days))
  const daysOk = Number.isFinite(n) && n >= 1 && n <= DAYS_MAX
  const asks = way === 'move' && chosen ? asksPastEnd(role, chosen, today, chosen.end + vo.days) : false
  const follow = chosen ? followersOf(list, chosen.id).length : 0
  const run = async (f: () => Promise<boolean>) => { if (busy) return; setBusy(true); const ok = await f(); setBusy(false); if (ok) onClose() }
  /* what Add does, before the press: the order's milestone after the picked one, and what then moves */
  const addPlan = way === 'add' && chosen && daysOk ? (() => {
    const s = workday(Math.max(nextWeekday(chosen.end), today))
    const id = '__vo__'
    const mine: Milestone = { ...chosen, id, title: '', start: s, end: s + n - 1, status: 'not_started', followsId: chosen.id, gap: s - chosen.end, after: [] }
    const moved = moveWith([...list.map((x) => (x.followsId === chosen.id ? { ...x, followsId: id } : x)), mine], id, mine.start, mine.end)
    return { start: s, end: s + n - 1, moved: moved.followed.length }
  })() : null
  const less = way === 'shorten' && chosen && daysOk ? Math.min(n, chosen.end - chosen.start) : 0
  const voTitle = voMilestoneTitle(vo.number, vo.title)
  const title = vo.days > 0 ? `${vo.number} adds ${daysWord(vo.days)}` : `${vo.number} changes the work`
  const primary = way === 'add' ? { label: busy ? 'Saving…' : 'Add to the schedule', testId: 'vo-days-add', ok: !!chosen && daysOk, press: () => { if (chosen && daysOk) void run(() => onAdd(chosen.id, n)) } }
    : way === 'shorten' ? { label: busy ? 'Saving…' : 'Take the days off', testId: 'vo-days-shorten', ok: !!chosen && less > 0, press: () => { if (chosen && less > 0) void run(() => onShorten(chosen.id, less)) } }
      : { label: busy ? 'Saving…' : asks ? 'Ask for the days' : 'Move the schedule', testId: 'vo-days-move', ok: !!chosen, press: () => { if (chosen) void run(() => onMove(chosen.id)) } }
  return (
    <Dialog open={open} onClose={onClose} title={title} subtitle={vo.title} width={600} size="form"
            footer={<>
              <FootStart><Button appearance="text" onPress={() => { void run(onNotNow) }} isDisabled={busy} data-testid="vo-days-not-now">Not now</Button></FootStart>
              <Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button>
              <Button onPress={primary.press} isDisabled={busy || !primary.ok} data-testid={primary.testId}>{primary.label}</Button>
            </>}>
      <div className={m.sheet} data-testid="vo-days-dialog" data-way={way}>
        <p className={m.line} data-tone="strong">
          {way === 'move' ? `The client approved ${vo.number} — move what follows? Pick the milestone the extra days go on: it runs ${daysWord(vo.days)} longer, and every milestone that moves with it follows.`
            : way === 'add' ? `The client approved ${vo.number} — put its work on the schedule? ${vo.work?.words ? `It adds ${vo.work.words}. ` : ''}It becomes its own milestone after the one you pick, and what followed that one waits for it.`
              : `The client approved ${vo.number}, which takes work out — take its days off the schedule? The milestone you pick runs shorter, and what follows comes forward.`}
        </p>
        {ways.length > 1 ? (
          <div role="radiogroup" aria-label="What to do with the schedule" className={m.region} data-testid="vo-days-ways">
            {ways.map((w) => (
              <ChoiceCard key={w} selected={way === w} onSelect={() => choose(w)} testId={`vo-days-way-${w}`}
                          title={w === 'move' ? `Make a milestone ${daysWord(vo.days)} longer` : w === 'add' ? 'Add its work to the schedule' : `Take ${daysWord(vo.work?.less || 1)} off a milestone`}
                          help={w === 'move' ? 'The days go on the milestone you pick; what follows moves with it.'
                            : w === 'add' ? `A milestone “${voTitle}” — ${vo.work?.own ? `${daysWord(vo.work.days)}, the order’s own` : `about ${daysWord(vo.work?.days || 1)}, from its lines`}.`
                              : `It takes out ${vo.work?.lessWords || plural(vo.work?.takes ?? 0, 'line')} — the milestone you pick runs shorter; what follows comes forward.`} />
            ))}
          </div>
        ) : null}
        {pool.length ? (
          <>
            <TextField label={way === 'add' ? 'After' : 'Milestone'} mode="select" value={chosen ? label(chosen) : ''} options={pool.map(label)} onChange={(v) => setPick(pool.find((x) => label(x) === v)?.id ?? null)} name="vo-days-milestone" />
            {way !== 'move' ? (
              <TextField label={way === 'add' ? 'Days it takes' : 'Days to take off'} value={days} onChange={(v) => setDays(v.slice(0, 3))} numeric="digits" inputMode="numeric" name="vo-days-length"
                         error={days && !daysOk ? `1 to ${DAYS_MAX} days` : undefined} />
            ) : null}
            {chosen ? (
              <p className={m.line} data-testid="vo-days-preview">
                {way === 'add' ? (addPlan ? `“${voTitle}” runs ${rangeLabel(addPlan.start, addPlan.end)}, after ${chosen.title}${addPlan.moved ? `; ${plural(addPlan.moved, 'milestone')} move${addPlan.moved === 1 ? 's' : ''} with it` : ''}.` : 'Say how many days it takes.')
                  : way === 'shorten' ? (less > 0 ? `${chosen.title} ends ${dayLabel(chosen.end - less)} instead of ${dayLabel(chosen.end)}${follow ? `; ${plural(follow, 'milestone')} come${follow === 1 ? 's' : ''} forward with it` : ''}.` : `${chosen.title} is one day long already.`)
                    : asks
                      ? `${chosen.title} is under way — an Owner or an Admin approves its new last day, ${dayLabel(chosen.end + vo.days)}.`
                      : `${chosen.title} ends ${dayLabel(chosen.end + vo.days)} instead of ${dayLabel(chosen.end)}${follow ? `; ${plural(follow, 'milestone')} move${follow === 1 ? 's' : ''} with it` : ''}.`}
              </p>
            ) : null}
          </>
        ) : <p className={m.line}>Every milestone is done — the dates stay as they are.</p>}
      </div>
    </Dialog>
  )
}
