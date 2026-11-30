// Round 6 (2026-11-22) · lane A — What reaches email and WhatsApp: the pure rules (lib/notifications/model.ts · lib/notifications/areas.ts).
// (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7443 · 7444 · 7446) the three cards left the page, their words with
// them (REACH_WORDS · reachOptions); OpenMaison's standard is the quiet start (DEFAULT_RULES = the reminders' email and WhatsApp), the old
// defaults are SUGGESTED_RULES, kept for the server's presets; the page's Reminders row holds exactly the reminders.
// Run: npx tsx design-source/verify/round6-2026-11-22/r6a-pure.mts   (from the repo)
import { CHANNELS, DEFAULT_RULES, EVENTS, IN_APP_ONLY, REMINDERS_ONLY_RULES, REMINDER_EVENTS, SUGGESTED_RULES, SUGGESTED_WHATSAPP, changesFromDefaults, outsideChanges, parseRules, reachChannels, reachOf } from '../../../lib/notifications/model'
import { EVENT_AREAS } from '../../../lib/notifications/areas'

let pass = 0, fail = 0
const ok = (c: unknown, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

console.log('the reminders')
ok([...REMINDER_EVENTS].sort().join(',') === 'hold_due,project_hold_due,task_due,task_due_soon', 'the reminders: a to-do coming due or overdue, a lead’s and a project’s On Hold date', [...REMINDER_EVENTS])
ok(['task_due_soon', 'task_due', 'hold_due', 'project_hold_due'].every((k) => EVENTS.some((e) => e.key === k)), '…each one an event the app raises')
ok(EVENT_AREAS[0]?.key === 'reminders' && EVENT_AREAS[0].events.map((e) => e.key).sort().join(',') === [...REMINDER_EVENTS].sort().join(','), '…the page’s first row, Reminders, holds exactly them (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')

console.log('Reminders only — and OpenMaison’s standard (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
const rem = REMINDERS_ONLY_RULES.channels
ok(EVENTS.every((e) => rem[e.key].email === (REMINDER_EVENTS.has(e.key) && !IN_APP_ONLY.has(e.key)) && rem[e.key].whatsapp === (REMINDER_EVENTS.has(e.key) && !IN_APP_ONLY.has(e.key))), 'email and WhatsApp on for the reminders alone')
ok(EVENTS.every((e) => rem[e.key].in_app === SUGGESTED_RULES.channels[e.key].in_app), 'In app as the house has it — the choice never moves it')
ok(rem.new_lead.email === false && rem.new_lead.whatsapp === false && rem.assigned.email === false && rem.task_due_soon.whatsapp === true && rem.hold_due.email === true, 'spot-check: a new lead quiet, an assignment quiet, a to-do coming due and an On Hold date on')
ok(REMINDERS_ONLY_RULES.reach === 'reminders' && reachOf(REMINDERS_ONLY_RULES) === 'reminders', 'Urban Home’s stored rules read Reminders only')
ok(JSON.stringify(DEFAULT_RULES.channels) === JSON.stringify(rem) && DEFAULT_RULES.reach === undefined && reachOf(DEFAULT_RULES) === 'reminders', 'OpenMaison’s standard (no rules stored) is the quiet start — the reminders’ switches, no choice kept')
ok(REMINDERS_ONLY_RULES.untouchedMinutes === DEFAULT_RULES.untouchedMinutes && REMINDERS_ONLY_RULES.stopWhenClosed === DEFAULT_RULES.stopWhenClosed && DEFAULT_RULES.stopWhenClosed === true, '…the follow-up rules the house’s')

console.log('What OpenMaison suggests — the server’s preset, SUGGESTED_RULES')
ok(SUGGESTED_WHATSAPP === EVENTS.filter((e) => SUGGESTED_RULES.channels[e.key].whatsapp).length && SUGGESTED_WHATSAPP === 13, `its WhatsApp count is counted from the suggested set (${SUGGESTED_WHATSAPP})`)
ok(reachOf(SUGGESTED_RULES) === 'suggested', 'the suggested switches read What OpenMaison suggests')
const offInApp = { ...SUGGESTED_RULES.channels, new_lead: { ...SUGGESTED_RULES.channels.new_lead, in_app: false } }
ok(reachOf({ channels: offInApp }) === 'suggested', '…an In app switch is not the choice’s')
ok(reachChannels('suggested', offInApp).new_lead.in_app === false && reachChannels('reminders', offInApp).new_lead.in_app === false, 'a preset keeps every In app as it was')

console.log('Your own choice')
const one = { ...SUGGESTED_RULES.channels, new_lead: { ...SUGGESTED_RULES.channels.new_lead, email: true } }
ok(reachOf({ channels: one }) === 'own', 'one email switched by hand → Your own choice')
ok(outsideChanges(one, SUGGESTED_RULES.channels) === 1, '…differs from what OpenMaison suggests in 1 place')
ok(reachOf({ channels: SUGGESTED_RULES.channels, reach: 'own' }) === 'own', 'Your own choice kept on switches that equal a preset still holds')
ok(reachOf({ channels: one, reach: 'reminders' }) === 'own' && reachOf({ channels: one, reach: 'suggested' }) === 'own', 'a kept preset the switches no longer are reads Your own choice')
ok(reachOf({ channels: rem, reach: undefined }) === 'reminders', 'no choice kept: the reminders’ switches read Reminders only')
ok(changesFromDefaults(SUGGESTED_RULES.channels) === 0 && CHANNELS.length === 3, 'the pending pass’s count is measured from the suggested set')

console.log('kept with the rules (no migration)')
const stored = JSON.parse(JSON.stringify(REMINDERS_ONLY_RULES))
ok(parseRules(stored).reach === 'reminders' && reachOf(parseRules(stored)) === 'reminders', 'the choice rides in the stored JSON and reads back')
delete stored.channels.ticket_escalated
ok(parseRules(stored).channels.ticket_escalated.email === false && parseRules(stored).channels.ticket_escalated.whatsapp === false && parseRules(stored).channels.ticket_escalated.in_app === true, 'an event the stored Reminders only doesn’t name yet starts quiet')
ok(parseRules({ channels: {} }).channels.ticket_escalated.email === false && parseRules({ channels: {} }).channels.task_due_soon.whatsapp === true && parseRules({}).reach === undefined, 'with no choice kept, a missing event takes the standard — the quiet start (Studio notifications as 1.0 has it 2026-11-30, a deliberate change)')
ok(parseRules({ reach: 'loud' }).reach === undefined, 'a value that isn’t one of the three is dropped')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
