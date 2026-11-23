import { currentMenu, menuOpens, placeShows, tabShows, type MenuState, type TabKind } from '@/lib/menu/model'
import { withFrom } from '@/lib/nav'

/**
 * (the to-do doors, 2026-11-23 — REG-6100…, found shooting Urban Home's set-up; Vicky: "yes go ahead and build it", on the narrow fix)
 * **For to-dos only: a door stays open when the person can reach the to-do some other way.** Settings › Menu lets a studio hide a lead's or a
 * project's To-dos tab from a role (REG-5470), and on 19 Nov a hidden tab closed its other doors. Urban Home hides a project's To-dos tab from
 * Designers but keeps the To-dos place (`/tasks`), which lists and opens every one of a designer's to-dos — so their bell said "it's not yours to
 * open now" of their own to-dos, and the Schedule lost its to-dos column. Now a to-do's door is, in order:
 *   1. the record's To-dos tab while the role opens it — today's address, unchanged;
 *   2. else the To-dos place while the role opens it — the to-do open over the list (`/tasks?open=<id>`), or the record's to-dos narrowed on it
 *      (`/tasks?scope=all&lead=<lead>` — a project's to-dos are its lead's);
 *   3. else closed — the 19 Nov rule.
 * Only the studio's menu opens the second door: a role whose own reach keeps it off a record's to-dos (Accounting on a project, Marketing on a
 * Won lead) is answered as before. Every other tab keeps the 19 Nov rule; with every tab open (OpenMaison's menu) nothing changes. Pure and
 * client-safe — the server reads the studio's menu into place first (`loadMenu`), the browser has it installed.
 */

const TODO_TAB = /^\/(leads|projects)\/([^/?#]+)\/tasks\/?$/

/** A lead's or a project's To-dos tab address (`/leads/<id>/tasks…`, `/projects/<id>/tasks…`): its record and query; null for any other address. */
export function todoTabOf(href: string): { kind: TabKind; id: string; query: URLSearchParams } | null {
  const [path = '', rest = ''] = href.split('?')
  const m = TODO_TAB.exec(path.split('#')[0]!)
  if (!m) return null
  return { kind: m[1] === 'leads' ? 'lead' : 'project', id: decodeURIComponent(m[2]!), query: new URLSearchParams(rest.split('#')[0]) }
}

/** The To-dos place's address: one to-do open over the list (`open`, its comments with `panel`), or one record's to-dos — narrowed to its lead,
    every member's (the visit's scope All), its add row on that lead and open when `add`. */
export function todoPlaceHref(o: { open?: string | null; panel?: string | null; leadId?: string | null; add?: boolean }): string {
  const enc = encodeURIComponent
  if (o.open) return `/tasks?open=${enc(o.open)}${o.panel ? `&panel=${enc(o.panel)}` : ''}`
  if (o.leadId) return `/tasks?scope=all&lead=${enc(o.leadId)}${o.add ? '&add=1' : ''}`
  return o.add ? '/tasks?add=1' : '/tasks'
}

/** Whether the studio's menu closes a lead's or a project's To-dos tab for this role and keeps the To-dos place — so the record's to-dos open
    there instead (the second door). False whenever the tab shows, and for a role the menu never answers (Owners, Marketing, Accounting). */
export function viaTodoPlace(role: string | null | undefined, kind: TabKind, s: MenuState = currentMenu()): boolean {
  return !tabShows(s, kind, 'tasks', role) && placeShows(s, 'todo', role)
}

/** Where one record's to-dos open for a role: its To-dos tab (with the way back, `from`) while the role opens it, else the To-dos place
    narrowed to its lead, else null. `add` lands on the add row (the tab's `?new=1`, the place's `?add=1`). */
export function todoListDoor(role: string | null | undefined, rec: { kind: TabKind; id: string; leadId: string }, o: { from?: string; add?: boolean } = {}, s: MenuState = currentMenu()): string | null {
  const tab = `/${rec.kind === 'lead' ? 'leads' : 'projects'}/${rec.id}/tasks`
  if (!viaTodoPlace(role, rec.kind, s)) return menuOpens(role, tab, s) ? withFrom(o.add ? `${tab}?new=1` : tab, o.from) : null
  return todoPlaceHref({ leadId: rec.leadId, add: o.add })
}

/** Where one to-do opens for a role: on its record's To-dos tab (`?open=`, with the way back) while the role opens it, else on the To-dos
    place, else null. A studio to-do (no record) is the place's own. */
export function todoDoor(role: string | null | undefined, rec: { kind: TabKind; id: string } | null, taskId: string, o: { from?: string; panel?: string } = {}, s: MenuState = currentMenu()): string | null {
  if (!rec) return menuOpens(role, '/tasks', s) ? todoPlaceHref({ open: taskId, panel: o.panel }) : null
  const tab = `/${rec.kind === 'lead' ? 'leads' : 'projects'}/${rec.id}/tasks`
  if (!viaTodoPlace(role, rec.kind, s)) return menuOpens(role, tab, s) ? withFrom(`${tab}?open=${encodeURIComponent(taskId)}${o.panel ? `&panel=${encodeURIComponent(o.panel)}` : ''}`, o.from) : null
  return todoPlaceHref({ open: taskId, panel: o.panel })
}

/**
 * A door already written as an address — a bell row's, a ⌘K result's, a notice's: the address itself while the studio's menu opens it (every
 * address, the 19 Nov rule's `menuOpens`), else — for a to-do on a closed To-dos tab — the To-dos place with that to-do open, else null. A
 * To-dos tab address that names no to-do keeps its own address when the place takes over (its page knows the record's lead and narrows the
 * place to it — app/projects/[id]/[tab]/page.tsx), so the door is never lost.
 */
export function doorOf(role: string | null | undefined, href: string, s: MenuState = currentMenu()): string | null {
  if (menuOpens(role, href, s)) return href
  const t = todoTabOf(href)
  if (!t || !viaTodoPlace(role, t.kind, s)) return null
  const open = t.query.get('open')
  return open ? todoPlaceHref({ open, panel: t.query.get('panel') }) : href
}
