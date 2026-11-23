import { isAccounting } from '@/lib/settings/roles'
import { wordsFor } from '@/lib/menu/model'

/**
 * (To-dos round 2, 2026-11-20 — D12, lane D; his word "go with all your recommendations and build it" on the Urban Home report's tab
 * "2 · To-dos") **Your usual to-dos** — a member marks ONE of the studio's to-do templates as the set they add on most records; a lead's and a
 * project's New to-do ▾ then offers it first ("Your usual to-dos · 5", the titles under it), and an empty To-dos tab offers it beside its own
 * ways in. Applying it is From a template's own apply (`applyTemplate`), nothing new on the record.
 *
 * The record: one settings value, `usual_todos` = `{ [memberId]: templateId }` — no migration. A deleted template's entry stays (Restore brings
 * the usual back); a template with no steps is never offered. Set from Company › Templates › To-dos (a template's ⋮), Save as a template's
 * checkbox, and the Choose a template dialog's rows. Pure and client-safe; the reads and writes are lib/leads/usual-todos-server.ts and
 * app/leads/usual-todos-actions.ts.
 */

export const USUAL_TODOS_KEY = 'usual_todos'
/** (D14's rule) The app shell's seed key (lib/ghost-shapes.server.ts): the signed-in member has a usual set a record's To-dos offers — the empty
    tab's loading ghost then draws its three buttons (components/leads/detail/tab-ghosts.tsx `FirstRunTabGhost`). The server knows it exactly
    (it is the member's, not the record's), so no browser memory is needed. */
export const USUAL_SHAPE_KEY = 'todos.usual'

/** Whose usual set is which template: member id → template id. */
export type UsualMap = Record<string, string>
/** The usual set as the tab offers it — the template's id, its name and its steps' titles in order (the count is their length). */
export type UsualTodos = { id: string; name: string; titles: string[] }

/** The stored value, read defensively: only string → string pairs survive. */
export function parseUsualMap(v: unknown): UsualMap {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: UsualMap = {}
  for (const [k, id] of Object.entries(v as Record<string, unknown>)) if (k && typeof id === 'string' && id) out[k] = id
  return out
}

/** A member's usual set among the studio's live templates — null when none is set, the one set is deleted, or it has no steps yet. */
export function usualOf(map: UsualMap, memberId: string | null | undefined,
  templates: readonly { id: string; name: string; deletedAt?: Date | null; tasks: readonly { title: string }[] }[]): UsualTodos | null {
  const id = memberId ? map[memberId] : undefined
  const t = id ? templates.find((x) => x.id === id && !x.deletedAt) : undefined
  if (!t) return null
  const titles = t.tasks.map((s) => s.title.trim()).filter(Boolean)
  return titles.length ? { id: t.id, name: t.name, titles } : null
}

/**
 * Why this member may not keep a usual set, else null. Accounting's to-dos are their own and the studio's — they never add to-dos on a lead's or
 * a project's To-dos, the only places the set is offered (lib/settings/roles.ts `opensPath`). Every other role adds there; Marketing too, on the
 * leads they work (From a template is in their New to-do ▾).
 */
export function usualRefusal(role: string | null | undefined): string | null {
  return isAccounting(role) ? `Your role doesn’t add ${wordsFor('todo').many} to leads or projects` : null
}
/** A template with nothing in it can't be anyone's usual set — the gallery's own words for an empty checklist ("Add to a lead or project…").
    (the to-do consistency round 2026-11-20) in the studio's word, read when said — it said "Add a step first". */
export const usualNoSteps = () => `Add a ${wordsFor('todo').one} first`

/**
 * (the to-do consistency round 2026-11-20 — D4, round 2's held question) The Delete confirm of a template that is someone's usual set names
 * them, so nobody deletes a colleague's usual to-dos unawares — "It’s the usual to-dos for Germaine and Hui Min." · "It’s your usual to-dos."
 * · "It’s the usual to-dos for you and Germaine." (invented copy). The template stays restorable, and Restore brings their usual back; null
 * when it is nobody's.
 */
export function usualDeleteLine(people: readonly { id: string; name: string }[] | undefined, viewerId: string | null | undefined): string | null {
  if (!people?.length) return null
  const T = wordsFor('todo')
  const mine = people.some((p) => p.id === viewerId)
  const others = people.filter((p) => p.id !== viewerId).map((p) => p.name)
  if (mine && !others.length) return `It’s your usual ${T.many}.`
  const names = [...(mine ? ['you'] : []), ...others]
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
  return `It’s the usual ${T.many} for ${list}.`
}

/**
 * The menu row's second line (todo-c3-usual.png): the steps' titles as the template spells them, joined by commas, up to about three lines of
 * the 320 menu — what doesn't fit is counted ("+2 more"), never cut without a number. The first title always shows.
 */
export function usualHelp(titles: readonly string[], max = 120): string {
  const shown: string[] = []
  for (const t of titles) {
    if (shown.length && [...shown, t].join(', ').length > max) break
    shown.push(t)
  }
  const more = titles.length - shown.length
  return more > 0 ? `${shown.join(', ')}, +${more} more` : shown.join(', ')
}
