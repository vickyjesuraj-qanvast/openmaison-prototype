// The to-do doors (2026-11-23 — REG-6100…6109): lib/menu/todo-door.ts's rule, checked without a server, for every role the menu answers, with
// OpenMaison's menu, Urban Home's (a project's To-dos · Client · Design hidden from Designers, the To-dos place kept), a lead's To-dos hidden too,
// and the To-dos place hidden as well. Usage: npx tsx design-source/verify/todo-doors-2026-11-23/td-door-pure.mts
import { DEFAULT_STATE, menuOpens, parseMenu, type MenuState } from '../../../lib/menu/model'
import { doorOf, todoDoor, todoListDoor, todoPlaceHref, todoTabOf, viaTodoPlace } from '../../../lib/menu/todo-door'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more === undefined ? '' : JSON.stringify(more)) } }
const state = (v: unknown): MenuState => ({ config: parseMenu(v), facts: { hasProject: true } })
const UH = { roles: { dashboard: { Designer: false }, company: { Designer: false }, tools: { Designer: false }, messages: { Designer: false } },
  tabs: { lead: {}, project: { tasks: { Designer: false }, client: { Designer: false }, design: { Designer: false } } }, opensOn: { lead: {}, project: { Designer: 'schedule' } } }
const UH_LEAD = { ...UH, tabs: { ...UH.tabs, lead: { tasks: { Designer: false } } } }
const NO_PLACE = { ...UH_LEAD, roles: { ...UH.roles, todo: { Designer: false } } }
const ROLES = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing', 'Accounting'] as const
const P = 'p-1', L = 'l-1', T = 't-1'
const ptab = `/projects/${P}/tasks?open=${T}`, ltab = `/leads/${L}/tasks?open=${T}`

console.log('— the address reader')
ok(JSON.stringify(todoTabOf(ptab)) === JSON.stringify({ kind: 'project', id: P, query: {} }) && todoTabOf(ptab)!.query.get('open') === T, 'a project’s To-dos tab with a to-do')
ok(todoTabOf(`/leads/${L}/tasks`)?.kind === 'lead' && todoTabOf(`/leads/${L}/tasks/`)?.kind === 'lead', 'a lead’s To-dos tab, with or without its slash')
ok(todoTabOf(`/projects/${P}/compliance`) === null && todoTabOf(`/projects/${P}/schedule?open=${T}`) === null && todoTabOf('/tasks?open=x') === null && todoTabOf(`/projects/${P}/tasks/x`) === null, 'never Compliance (a To-dos tab view that isn’t to-dos), another tab, the place, or a record inside')
ok(todoPlaceHref({ open: 'a b' }) === '/tasks?open=a%20b' && todoPlaceHref({ open: T, panel: 'comments' }) === `/tasks?open=${T}&panel=comments`, 'the place for one to-do (its comments too)')
ok(todoPlaceHref({ leadId: L }) === `/tasks?scope=all&lead=${L}` && todoPlaceHref({ leadId: L, add: true }) === `/tasks?scope=all&lead=${L}&add=1`, 'the place for one record’s to-dos — every member’s, the add row when asked')

console.log('— OpenMaison’s menu: nothing changes, for any role')
for (const r of ROLES) {
  ok(!viaTodoPlace(r, 'project', DEFAULT_STATE) && !viaTodoPlace(r, 'lead', DEFAULT_STATE), `${r}: the record’s tab is the door`)
  ok(doorOf(r, ptab, DEFAULT_STATE) === ptab && doorOf(r, ltab, DEFAULT_STATE) === ltab, `${r}: an address stays as written`)
  ok(todoDoor(r, { kind: 'project', id: P }, T, {}, DEFAULT_STATE) === ptab && todoDoor(r, { kind: 'project', id: P }, T, { from: '/x' }, DEFAULT_STATE) === `${ptab}&from=%2Fx`, `${r}: a to-do’s door is its tab (the way back rides it)`)
  ok(todoListDoor(r, { kind: 'project', id: P, leadId: L }, {}, DEFAULT_STATE) === `/projects/${P}/tasks` && todoListDoor(r, { kind: 'project', id: P, leadId: L }, { add: true }, DEFAULT_STATE) === `/projects/${P}/tasks?new=1`, `${r}: the record’s to-dos are its tab`)
}

console.log('— Urban Home’s menu: a Designer’s project to-dos open on the To-dos place')
const uh = state(UH)
ok(viaTodoPlace('Designer', 'project', uh) && !viaTodoPlace('Designer', 'lead', uh), 'Designer: a project’s To-dos via the place; a lead’s tab stays')
ok(doorOf('Designer', ptab, uh) === `/tasks?open=${T}` && doorOf('Designer', `${ptab}&panel=comments`, uh) === `/tasks?open=${T}&panel=comments`, 'Designer: a to-do on the project opens on the place (its comments too)')
ok(doorOf('Designer', `/projects/${P}/tasks`, uh) === `/projects/${P}/tasks`, 'Designer: the project’s list keeps its address — its page narrows the place to the project’s lead')
ok(doorOf('Designer', ltab, uh) === ltab, 'Designer: a lead’s to-do keeps the lead’s tab')
ok(todoListDoor('Designer', { kind: 'project', id: P, leadId: L }, { from: '/x' }, uh) === `/tasks?scope=all&lead=${L}`, 'Designer: the project’s to-dos — the place narrowed to its lead (no way back: a place has none)')
ok(todoDoor('Designer', { kind: 'project', id: P }, T, { from: '/x' }, uh) === `/tasks?open=${T}`, 'Designer: one to-do — the place, open')
/* (the standard page 2026-11-25, a deliberate change) back to the pre-24-Nov reading: Compliance follows the To-dos tick again, on both pages (REG-6471) */
ok(doorOf('Designer', `/projects/${P}/messages`, uh) === null && doorOf('Designer', `/projects/${P}/floor-plan?plan=x`, uh) === null && doorOf('Designer', `/projects/${P}/compliance`, uh) === null, 'Designer: Client, Design and Compliance stay closed — the 19 Nov rule')
ok(doorOf('Designer', `/projects/${P}/schedule?open=m`, uh) === `/projects/${P}/schedule?open=m` && doorOf('Designer', '/dashboard', uh) === null, 'Designer: an open tab stays; a hidden place stays closed')
for (const r of ['Owner', 'Admin', 'Manager', 'Marketing', 'Accounting'] as const) ok(doorOf(r, ptab, uh) === ptab && !viaTodoPlace(r, 'project', uh), `${r}: unchanged under Urban Home’s menu`)

console.log('— a lead’s To-dos hidden too')
const uhl = state(UH_LEAD)
ok(doorOf('Designer', ltab, uhl) === `/tasks?open=${T}` && todoListDoor('Designer', { kind: 'lead', id: L, leadId: L }, { add: true }, uhl) === `/tasks?scope=all&lead=${L}&add=1`, 'Designer: a lead’s to-do and its list open on the place')
ok(menuOpens('Designer', ltab, uhl) === false, '…while the 19 Nov rule still closes the lead’s tab itself')

console.log('— the To-dos place hidden as well: closed, as on 19 Nov')
const np = state(NO_PLACE)
ok(!viaTodoPlace('Designer', 'project', np) && doorOf('Designer', ptab, np) === null && doorOf('Designer', ltab, np) === null, 'Designer: no door — the to-do’s doors close')
ok(todoDoor('Designer', { kind: 'project', id: P }, T, {}, np) === null && todoListDoor('Designer', { kind: 'project', id: P, leadId: L }, {}, np) === null, 'Designer: no to-do door, no list door')
ok(todoDoor('Designer', null, T, {}, np) === null && todoDoor('Designer', null, T, {}, uh) === `/tasks?open=${T}`, 'a studio to-do: the place’s own, closed with it')
ok(doorOf('Owner', ptab, np) === ptab, 'Owner: every door, whatever the menu')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
