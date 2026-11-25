import 'server-only'
import { seesProfit } from '@/lib/settings/cost-visibility'
import { dashboardContext } from './context'
import { HIDEABLE, cardsFor, greetingAt, greetingLine, switchesScope } from './frame'
import { shapeFor, type DashboardData } from './model'
import { fetchSince } from './since-queries'
import { fetchPulse } from './pulse-queries'
import { fetchInbox } from './inbox-queries'
import { fetchDay, fetchPipeline, fetchProjectsHealth, fetchSite, fetchTeam } from './cards-queries'
import { fetchDock } from './dock-queries'
import { columnsOf, lineOf } from './arrange'
import { dashWords, paneWords } from './words'   // (the consistency round 2026-11-25) the house's words over the modules'
import type { InboxRow } from './inbox'

export { myOpenTasks } from './tasks-queries'   // (S42 audit A-16) the app shell's ghost seed reads it from here

/*
 * (the Dashboard redesigned, 2026-10-26 — lane D1 owns this file) **The page as the signed-in member reads it**: the context (every module's
 * records, each read once — lib/dashboard/context.ts), then each part through its own reader, side by side; a card this role's page doesn't
 * hold, or the member hid, is never read (P-14: the page reads only what it shows). Nothing is written here — the visit's mark moves from the
 * page once it has drawn (app/dashboard/frame-actions.ts `markDashboardVisit`).
 */
export async function fetchDashboard(scopeParam?: string | null): Promise<DashboardData> {
  const ctx = await dashboardContext(scopeParam)
  const all = cardsFor(ctx.role)
  const hidden = ctx.prefs.hidden.filter((k) => all.includes(k) && HIDEABLE.includes(k))
  const cards = all.filter((k) => !hidden.includes(k))
  const has = (k: (typeof cards)[number]) => cards.includes(k)
  const [since, pulse, needs, day, pipeline, projects, team, site, dock] = await Promise.all([
    fetchSince(ctx).catch(() => null),
    has('pulse') ? fetchPulse(ctx).catch(() => null) : null,
    fetchInbox(ctx).catch(() => ({ rows: [], cleared: 0, groups: [{ key: 'all' as const, label: 'All', count: 0 }], snoozed: 0 })),
    has('day') ? fetchDay(ctx).catch(() => null) : null,
    has('pipeline') ? fetchPipeline(ctx).catch(() => null) : null,
    has('projects') ? fetchProjectsHealth(ctx).catch(() => null) : null,
    has('team') ? fetchTeam(ctx).catch(() => null) : null,
    has('site') ? fetchSite(ctx).catch(() => null) : null,
    fetchDock(ctx).catch(() => ({ chips: [], contexts: [], asks: [] })),
  ])
  /* (the consistency round 2026-11-25 — R1 · R2 · R3, A4-12 · A4-13) every line the page draws in the house's words (lib/dashboard/words.ts): this
     year's year and a weekday's comma go, "overdue" as its source says it (Overdue again 2026-11-25), a row's sum in whole dollars — the Review pane keeps its cents. Each row is a copy;
     the keys, kinds, tones and every number the page counts stay as the modules gave them. */
  const w = (t: string) => dashWords(t, ctx.now)
  const wordRow = (r: InboxRow): InboxRow => ({
    ...r, title: w(r.title), ...(r.caption ? { caption: w(r.caption) } : {}), ...(r.phrase ? { phrase: w(r.phrase) } : {}),
    ...(r.review ? { review: { ...r.review, heading: paneWords(r.review.heading, ctx.now), ...(r.review.byline ? { byline: paneWords(r.review.byline, ctx.now) } : {}), facts: r.review.facts.map((f) => ({ ...f, value: paneWords(f.value, ctx.now) })) } } : {}),
  })
  if (needs) Object.assign(needs, { rows: needs.rows.map(wordRow), ...('set' in needs && Array.isArray(needs.set) ? { set: needs.set.map(wordRow) } : {}) })
  /* a late to-do's `whenFull` stays whole — the full day and year one hover away, as every to-do list's tooltip says it (K1) */
  if (day) day.items = day.items.map((i) => ({ ...i, title: w(i.title), ...(i.caption ? { caption: w(i.caption) } : {}), ...(i.when ? { when: w(i.when) } : {}) }))
  if (projects) projects.lines = projects.lines.map((l) => ({ ...l, healthWhy: w(l.healthWhy), line: w(l.line), state: w(l.state), caption: w(l.caption), captionFull: w(l.captionFull) }))
  if (pulse) for (const f of pulse.figures) f.caption = f.caption.map((part) => ({ ...part, t: w(part.t) }))
  /* (P-02) "15 things need you, 3 of them since Friday": the fresh Since chips that stand for a row still in Needs you */
  const keys = needs.rows.map((r) => r.key)
  const tied = (since?.chips ?? []).filter((c) => c.fresh && c.rowKey && keys.some((k) => k === c.rowKey || k.includes(c.rowKey!))).length
  return {
    viewer: { id: ctx.viewer.id, first: ctx.first, role: ctx.role }, now: ctx.now, today: ctx.today,
    scope: ctx.scope, canSwitchScope: switchesScope(ctx.role), cards, hidden,
    columns: columnsOf(all, ctx.prefs.columns), line: lineOf(all, ctx.prefs.line),   // (the calm Dashboard 2026-11-21 — Arrange cards)
    greeting: { title: `${greetingAt(ctx.now)}, ${ctx.first}`, line: greetingLine({ now: ctx.now, needs: needs.rows.length, tied, fresh: since?.fresh ?? 0, sinceWords: since?.sinceWords ?? null }) },
    since, pulse, needs, day, pipeline, projects, team, site, dock,
    shape: shapeFor(ctx.role, { updates: !!site, article: false, costs: seesProfit(ctx.viewer) }),
  }
}
