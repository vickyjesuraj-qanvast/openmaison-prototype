// (the menu default, 2026-11-23 — REG-6110…6118) The model's rules, pure: OpenMaison's menu is the old rail; a saved Leads-first menu keeps B2.
//   npx tsx design-source/verify/menu-default-2026-11-23/menu-default-pure.mts
import { DEFAULT_MENU, PLACES, footPlaces, isDefaultMenu, menuHome, menuOpens, menuRows, parseMenu, phoneDock, placeShows, withDashboardAuto, withOn, withTick, type MenuState, type Place } from '../../../lib/menu/model'
import { LEADS_FIRST_MENU } from '../../../scripts/repair-r202-demo-menu'

let pass = 0, fail = 0
const ok = (c: boolean, m: string) => { if (c) { pass++; console.log('  ✓', m) } else { fail++; console.log('  ✗', m) } }
const state = (stored: unknown, hasProject: boolean): MenuState => ({ config: parseMenu(stored), facts: { hasProject } })
const top = (s: MenuState, role: string) => menuRows(s, role).map((r) => (r.kind === 'line' ? '|' : r.place.key)).join(' ')
const foot = (s: MenuState, role: string) => footPlaces(s, role).map((p) => p.key).join(' ')
const dock = (s: MenuState, role: string) => {
  const shown = menuRows(s, role).flatMap((r) => (r.kind === 'place' && r.place.key !== 'messages' ? [r.place] : []))
  return phoneDock(s, [...shown, ...footPlaces(s, role).filter((p: Place) => p.key === 'tools')]).map((p) => p.key).join(' ')
}

console.log('A new studio — no saved menu, no project yet')
const fresh = state(null, false)
/* (One Settings 2026-11-27, a deliberate change) Finance and Reports are places of their own, just before Settings (Company's key) — and (found stale on the base: the studio knobs'
   REG-7012 gave Designers Company's defaults again) a Designer's menu is the Owner's */
ok(top(fresh, 'Owner') === 'dashboard todo issues projects leads finance qanvast-ops', `the Owner's menu is the old rail, no lines, Finance in Company's place (${top(fresh, 'Owner')}) (One Settings 2026-11-27, a deliberate change) (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings live in the studio menu, off the menu's top)`)
ok(top(fresh, 'Designer') === 'dashboard todo issues projects leads finance qanvast-ops', `a Designer's: the old order, the roles' defaults kept (${top(fresh, 'Designer')}) (One Settings 2026-11-27, a deliberate change) (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings live in the studio menu, off the menu's top)`)
ok(foot(fresh, 'Owner') === 'credits tools messages notifications', `the foot: AI credits · Apps · Chat · Notifications (${foot(fresh, 'Owner')})`)
ok(PLACES.tools.label === 'Apps', 'Tools reads Apps')
ok(placeShows(fresh, 'dashboard', 'Designer') && placeShows(fresh, 'dashboard', 'Owner'), 'the Dashboard from the first day, before any project')
ok(!placeShows(fresh, 'quotes', 'Owner') && !placeShows(fresh, 'contractors', 'Owner'), 'Quotes and Contractors off the menu')
for (const r of ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing']) ok(menuHome(r, fresh) === '/dashboard', `${r} lands on the Dashboard`)
ok(dock(fresh, 'Owner') === 'dashboard leads tools projects', `the phone's dock is the mock's again: Dashboard · Leads · Apps · Projects (${dock(fresh, 'Owner')})`)
ok(dock(fresh, 'Designer') === 'dashboard leads tools projects', `…a Designer's too (${dock(fresh, 'Designer')})`)
ok(menuOpens('Owner', '/quotes', fresh) && menuOpens('Designer', '/quotes', fresh), 'Quotes sits in Apps: off the menu, its page still opens')
ok(!menuOpens('Designer', '/quotes', { ...fresh, config: withTick(fresh.config, 'quotes', 'Designer', false) }) && menuOpens('Owner', '/quotes', { ...fresh, config: withTick(fresh.config, 'quotes', 'Designer', false) }), '…closed only for a role the studio unticks')
ok(isDefaultMenu(parseMenu(null)) && isDefaultMenu(DEFAULT_MENU), 'nothing stored reads as OpenMaison’s menu')
/* (REG-6120) the Dashboard's switch: on, it waits for the first project; off, it is there from the first day — hidden only by its row's Hide for everyone */
const waits = { ...fresh, config: withDashboardAuto(fresh.config, true) }
ok(!placeShows(waits, 'dashboard', 'Owner'), 'the switch on: with no project the Dashboard waits')
const back = { ...fresh, config: withDashboardAuto(waits.config, false) }
ok(placeShows(back, 'dashboard', 'Owner') && placeShows(back, 'dashboard', 'Designer'), 'the switch off again: the Dashboard is there from the first day')
ok(!placeShows({ ...fresh, config: withOn(fresh.config, 'dashboard', false) }, 'dashboard', 'Owner'), 'Hide for everyone hides it')
ok(placeShows({ ...fresh, config: withDashboardAuto(withOn(fresh.config, 'dashboard', false), false) }, 'dashboard', 'Owner'), 'and its switch, pressed, brings it back — the switch decides when it is there')
ok(JSON.stringify(parseMenu(JSON.parse(JSON.stringify(parseMenu(DEFAULT_MENU))))) === JSON.stringify(parseMenu(DEFAULT_MENU)), 'OpenMaison’s menu saved and read back is itself')

console.log('The Leads-first menu saved (R202’s — Urban Home Design’s since 2026-11-24, the studio switch, a deliberate change)')
const demo = state(JSON.parse(JSON.stringify(parseMenu(LEADS_FIRST_MENU))), true)
/* (One Settings 2026-11-27, a deliberate change) a saved menu that predates Finance and Reports gets them just before Company at read time (and REG-7012's Designer defaults) */
ok(top(demo, 'Owner') === 'leads quotes projects todo | dashboard issues | finance qanvast-ops', `the Owner's: B2 as before, Finance in Settings' place (${top(demo, 'Owner')}) (One Settings 2026-11-27, a deliberate change) (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings live in the studio menu, off the menu's top)`)
ok(top(demo, 'Designer') === 'leads quotes projects todo | dashboard issues | finance qanvast-ops', `a Designer's: B2 as before (${top(demo, 'Designer')}) (One Settings 2026-11-27, a deliberate change) (Studio menu 2026-11-28, a deliberate change — REG-7194: Marketplace · Reports · Settings live in the studio menu, off the menu's top)`)
ok(menuHome('Owner', demo) === '/dashboard' && menuHome('Designer', demo) === '/leads' && menuHome('Manager', demo) === '/leads', 'Owners on the Dashboard, the team on Leads, as before')
ok(dock(demo, 'Owner') === 'leads quotes projects todo', `the dock: the first four, as before (${dock(demo, 'Owner')})`)
const demoNew = state({ ...JSON.parse(JSON.stringify(parseMenu(LEADS_FIRST_MENU))) }, false)
ok(!placeShows(demoNew, 'dashboard', 'Owner'), 'its Dashboard still waits for a first project (its switch on)')
ok(!isDefaultMenu(demo.config), 'and it is not OpenMaison’s menu — Put back is there to press')

console.log('A partial menu (only a difference stored, as some probes write)')
const partial = state({ roles: { credits: { Designer: true } } }, true)
ok(top(partial, 'Owner').startsWith('dashboard todo'), 'reads as OpenMaison’s menu plus the difference')
ok(foot(partial, 'Designer') === 'credits tools messages notifications', 'with the difference (AI credits for Designers)')
const turnedOn = state({ ...parseMenu(null), on: { dashboard: true } }, true)
ok(placeShows(turnedOn, 'quotes', 'Owner'), 'Quotes turned on (its off taken out of `on`) shows on the menu')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
