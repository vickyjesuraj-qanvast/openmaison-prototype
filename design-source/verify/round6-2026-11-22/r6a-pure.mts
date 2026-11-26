// Round 6 (2026-11-22) · lane A — What reaches email and WhatsApp: the pure rules (lib/notifications/model.ts · lib/settings/copy.ts).
// Run: npx tsx design-source/verify/round6-2026-11-22/r6a-pure.mts   (from the repo)
import { CHANNELS, DEFAULT_RULES, EVENTS, IN_APP_ONLY, REMINDERS_ONLY_RULES, REMINDER_EVENTS, SUGGESTED_WHATSAPP, changesFromDefaults, outsideChanges, parseRules, reachChannels, reachOf } from '../../../lib/notifications/model'
import { REACH_WORDS, reachOptions } from '../../../lib/settings/copy'

let pass = 0, fail = 0
const ok = (c: unknown, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

console.log('the reminders')
ok([...REMINDER_EVENTS].sort().join(',') === 'hold_due,project_hold_due,task_due,task_due_soon', 'the reminders: a to-do coming due or overdue, a lead’s and a project’s On Hold date', [...REMINDER_EVENTS])
ok(['task_due_soon', 'task_due', 'hold_due', 'project_hold_due'].every((k) => EVENTS.some((e) => e.key === k)), '…each one an event the table lists')

console.log('Reminders only')
const rem = REMINDERS_ONLY_RULES.channels
ok(EVENTS.every((e) => rem[e.key].email === (REMINDER_EVENTS.has(e.key) && !IN_APP_ONLY.has(e.key)) && rem[e.key].whatsapp === (REMINDER_EVENTS.has(e.key) && !IN_APP_ONLY.has(e.key))), 'email and WhatsApp on for the reminders alone')
ok(EVENTS.every((e) => rem[e.key].in_app === DEFAULT_RULES.channels[e.key].in_app), 'In app as the house has it — the choice never moves it')
ok(rem.new_lead.email === false && rem.new_lead.whatsapp === false && rem.assigned.email === false && rem.task_due_soon.whatsapp === true && rem.hold_due.email === true, 'spot-check: a new lead quiet, an assignment quiet, a to-do coming due and an On Hold date out')
ok(REMINDERS_ONLY_RULES.reach === 'reminders' && reachOf(REMINDERS_ONLY_RULES) === 'reminders', 'a new studio’s rules read Reminders only')
ok(REMINDERS_ONLY_RULES.untouchedMinutes === DEFAULT_RULES.untouchedMinutes && REMINDERS_ONLY_RULES.stopWhenClosed === DEFAULT_RULES.stopWhenClosed, '…the follow-up rules the house’s')

console.log('What OpenMaison suggests')
ok(SUGGESTED_WHATSAPP === EVENTS.filter((e) => DEFAULT_RULES.channels[e.key].whatsapp).length && SUGGESTED_WHATSAPP > 0, `its WhatsApp count is counted from the defaults (${SUGGESTED_WHATSAPP})`)
ok(reachOf(DEFAULT_RULES) === 'suggested', 'a studio that never chose (the defaults) reads What OpenMaison suggests')
const offInApp = { ...DEFAULT_RULES.channels, new_lead: { ...DEFAULT_RULES.channels.new_lead, in_app: false } }
ok(reachOf({ channels: offInApp }) === 'suggested', '…an In app switch is not the choice’s')
ok(reachChannels('suggested', offInApp).new_lead.in_app === false && reachChannels('reminders', offInApp).new_lead.in_app === false, 'a preset keeps every In app as it was')

console.log('Your own choice')
const one = { ...DEFAULT_RULES.channels, new_lead: { ...DEFAULT_RULES.channels.new_lead, email: true } }
ok(reachOf({ channels: one }) === 'own', 'one email switched by hand → Your own choice')
ok(outsideChanges(one, DEFAULT_RULES.channels) === 1, '…differs from what OpenMaison suggests in 1 place')
ok(reachOf({ channels: DEFAULT_RULES.channels, reach: 'own' }) === 'own', 'Your own choice kept on switches that equal a preset still holds')
ok(reachOf({ channels: one, reach: 'reminders' }) === 'own' && reachOf({ channels: one, reach: 'suggested' }) === 'own', 'a kept preset the switches no longer are reads Your own choice (the card is always true)')
ok(reachOf({ channels: rem, reach: undefined }) === 'reminders', 'no choice kept: the reminders’ switches read Reminders only')
ok(outsideChanges(rem, DEFAULT_RULES.channels) === EVENTS.filter((e) => !IN_APP_ONLY.has(e.key)).reduce((n, e) => n + (['email', 'whatsapp'] as const).filter((c) => rem[e.key][c] !== DEFAULT_RULES.channels[e.key][c]).length, 0), 'outsideChanges counts email and WhatsApp only')
ok(changesFromDefaults(DEFAULT_RULES.channels) === 0 && CHANNELS.length === 3, 'the pending pass’s count is unchanged')

console.log('kept with the rules (no migration)')
const stored = JSON.parse(JSON.stringify(REMINDERS_ONLY_RULES))
ok(parseRules(stored).reach === 'reminders' && reachOf(parseRules(stored)) === 'reminders', 'the choice rides in the stored JSON and reads back')
delete stored.channels.ticket_escalated
ok(parseRules(stored).channels.ticket_escalated.email === false && parseRules(stored).channels.ticket_escalated.whatsapp === false && parseRules(stored).channels.ticket_escalated.in_app === true, 'an event the stored Reminders only doesn’t name yet starts quiet (In app on)')
ok(parseRules({ channels: {} }).channels.ticket_escalated.email === true && parseRules({}).reach === undefined, 'with no choice kept, a missing event takes the house defaults, as before')
ok(parseRules({ reach: 'loud' }).reach === undefined, 'a value that isn’t one of the three is dropped')

console.log('the words')
ok(REACH_WORDS.title === 'What reaches email and WhatsApp', 'the label')
const opts = reachOptions(SUGGESTED_WHATSAPP)
ok(opts.map((o) => o.title).join(' · ') === 'Reminders only · What OpenMaison suggests · Your own choice', 'the three, in order')
ok(opts[0]!.help === 'A to-do coming due or overdue, and an On hold date. Everything else stays in the bell.', 'Reminders only’s caption, in the studio’s word for a to-do', opts[0]!.help)   // (Vicky's pending calls 2026-11-25, a deliberate change) R10-6: "On hold"
ok(opts[1]!.help === `Things addressed to one person by email, and the ${SUGGESTED_WHATSAPP} events below on WhatsApp.`, 'What OpenMaison suggests’ caption, counted', opts[1]!.help)
ok(opts[2]!.help === 'Switch each event below.' && REACH_WORDS.own.differ(3) === ' · differs from what OpenMaison suggests in 3 places' && REACH_WORDS.own.differ(1).endsWith('1 place'), 'Your own choice’s caption and its count')
ok(REACH_WORDS.done('Reminders only', 24) === 'Reminders only — 24 switches changed' && REACH_WORDS.done('What OpenMaison suggests', 1) === 'What OpenMaison suggests — 1 switch changed', 'the snackbar says what changed')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
