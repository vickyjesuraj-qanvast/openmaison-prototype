// The pending pass 2026-11-03 · PL — the pure rules of items 1–3, checked without a server: the New brief's figures from the studio's decided
// leads (lib/leads/brief-figures.ts · briefs.ts), the one budget band rule (lib/leads/budget-bands.ts), the quieter defaults' difference
// (lib/notifications/model.ts), what a certificate may be (lib/compliance/certificates.ts).
// Usage: npx tsx design-source/verify/uat-655/up-pl-pure.mts
import { MIN_DECIDED, MIN_SIDE, NO_FIGURES, briefFiguresFor, halfWithin, moreOften, timesMoreOften, type BriefFigures, type DecidedLead } from '../../../lib/leads/brief-figures'
import { briefsFor, type BriefLead } from '../../../lib/leads/briefs'
import { BUDGET_BANDS, budgetBand } from '../../../lib/leads/budget-bands'
import { reachedOf } from '../../../lib/leads/sales'
import { CHANNELS, SUGGESTED_RULES as DEFAULT_RULES, EVENTS, IN_APP_ONLY, changesFromDefaults } from '../../../lib/notifications/model'   // (Studio notifications as 1.0 has it 2026-11-30, a deliberate change — REG-7444) the quieter defaults are SUGGESTED_RULES now; the count still measures from them
import { CERTIFICATE_TYPES, certificateHref, certificateKind } from '../../../lib/compliance/certificates'

let pass = 0, fail = 0
const ok = (c: boolean, name: string) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name) } }
const text = (b: { text: { t: string }[] } | undefined) => (b ? b.text.map((r) => r.t).join('') : '')

/* ── item 1 · the brief's figures read the studio's record ─────────────────────────────────────────────────────────────────────────── */
console.log('item 1 · the New brief says only what the decided leads hold')
ok(MIN_DECIDED === 10 && MIN_SIDE === 3, 'a comparison needs 10 decided leads, at least 3 on each side')
ok(timesMoreOften({ hit: 4, n: 5 }, { hit: 1, n: 5 }) === '4.0', '4 of 5 against 1 of 5 → "4.0"')
ok(timesMoreOften({ hit: 4, n: 5 }, { hit: 1, n: 4 }) === null, '9 in the comparison → left out')
ok(timesMoreOften({ hit: 2, n: 2 }, { hit: 1, n: 10 }) === null, 'two on a side → left out')
ok(timesMoreOften({ hit: 3, n: 5 }, { hit: 0, n: 5 }) === null, 'the other side never did it → no "N×" to quote')
ok(timesMoreOften({ hit: 2, n: 5 }, { hit: 2, n: 5 }) === null && timesMoreOften({ hit: 1, n: 5 }, { hit: 3, n: 5 }) === null, 'as often, or less → left out (never "1.0×", never "less")')
ok(timesMoreOften({ hit: 52, n: 100 }, { hit: 50, n: 100 }) === null && timesMoreOften({ hit: 53, n: 100 }, { hit: 50, n: 100 }) === '1.1', 'a ratio that rounds to 1.0 is left out; 1.06 reads "1.1"')
ok(moreOften({ hit: 3, n: 5 }, { hit: 1, n: 5 }) && !moreOften({ hit: 1, n: 5 }, { hit: 1, n: 5 }) && !moreOften({ hit: 3, n: 4 }, { hit: 1, n: 5 }), 'a sweet spot: more often, with enough on both sides')

const d = (id: string, o: Partial<DecidedLead>): DecidedLead => ({ id, won: false, met: false, sameDay: false, propertyType: 'HDB 4-Room', budgetMinor: 7_000_000, ...o })
const studio: DecidedLead[] = [
  // contacted the same day: 4 of 5 reached Met
  d('a1', { sameDay: true, met: true, won: true }), d('a2', { sameDay: true, met: true, won: true }), d('a3', { sameDay: true, met: true }), d('a4', { sameDay: true, met: true }), d('a5', { sameDay: true }),
  // contacted later: 1 of 5 reached Met
  d('b1', { met: true, propertyType: 'Condo 3-bedder' }), d('b2', { propertyType: 'Condo 3-bedder' }), d('b3', { propertyType: 'Landed — Terrace', budgetMinor: 20_000_000 }), d('b4', { propertyType: 'Condo 3-bedder' }), d('b5', { propertyType: 'HDB 3-Room', budgetMinor: 4_000_000 }),
  // never contacted: out of the same-day comparison
  d('c1', { sameDay: null }),
]
const lead = { id: 'new', propertyType: 'HDB 4-Room', budgetMinor: 6_500_000 }
const f = briefFiguresFor(lead, studio)
ok(f.sameDayMet === '4.0', `same-day: the contacted decided leads, 4 of 5 against 1 of 5 → "4.0" (got ${f.sameDayMet})`)
ok(f.decided === 11, 'every decided lead counts in the record (the lead itself left out)')
ok(f.sweetSpot, 'HDB 4-Room at S$65K: like-for-like leads (same type, same band) were won more often than the rest → sweet spot')
ok(f.likeMet === null || /^\d+\.\d$/.test(f.likeMet), `…and their Met rate against the rest, when it says more often (got ${f.likeMet})`)
const self = briefFiguresFor({ id: 'a1', propertyType: 'HDB 4-Room', budgetMinor: 6_500_000 }, studio)
ok(self.decided === 10, 'a decided lead is never compared with itself')
ok(briefFiguresFor(lead, studio.slice(0, 9)).sameDayMet === null, 'nine decided leads → no figure')
ok(!briefFiguresFor({ ...lead, budgetMinor: 0 }, studio).sweetSpot && !briefFiguresFor({ ...lead, propertyType: '' }, studio).sweetSpot, 'no budget, or no property type → no sweet spot')
ok(!briefFiguresFor({ ...lead, propertyType: 'Condo 3-bedder' }, studio).sweetSpot, 'a type the studio doesn’t win more often → no sweet spot')
ok(briefFiguresFor({ ...lead, propertyType: 'Condo 3-bedder' }, studio).likeMet === null, 'no sweet spot → no like-for-like figure')

const base: BriefLead = { source: 'Qanvast', propertyType: 'HDB 4-Room', budgetMinor: 6_500_000, keyCollection: 'Collected' }
const bare = briefsFor('New', base)
ok(!/×/.test(bare.map(text).join(' ')), 'with nothing on record, no New brief quotes a figure')
ok(/Call or WhatsApp within 24h\.$/.test(text(bare[0]).trim()) && !/more often/.test(text(bare[0])), '…the first brief’s nudge stands alone, ending in a full stop')
ok(!bare.some((b) => b.tag === 'Budget fit · strong match'), '…and the Budget fit brief (its "strong match" with it) is left out')
const ALL: BriefFigures = { ...NO_FIGURES, sameDayMet: '3.1', sweetSpot: true, likeMet: '2.2', metSoonWon: '2.4', quickQuoteWon: '1.8', decideDays: 9, heardResume: '3.0', decided: 40 }
const told = briefsFor('New', { ...base, figures: ALL })
ok(/Call or WhatsApp within 24h: leads contacted same-day reach Met 3\.1× more often\./.test(text(told[0])), 'with the record’s figures: “…reach Met 3.1× more often.” (the mock’s words, the studio’s number)')
const fit = told.find((b) => b.tag === 'Budget fit · strong match')
ok(!!fit && /S\$65K on a HDB 4-Room sits in your studio's sweet spot\. Open with a matching portfolio piece: leads like this one book a meet 2\.2× more often\./.test(text(fit)), '…the Budget fit brief with its sweet spot and “leads like this one book a meet 2.2× more often”')
const spotOnly = briefsFor('New', { ...base, figures: { ...NO_FIGURES, sweetSpot: true, decided: 40 } }).find((b) => b.tag === 'Budget fit · strong match')
ok(!!spotOnly && /portfolio piece\.$/.test(text(spotOnly).trim()), 'a sweet spot with no Met figure: the nudge ends in a full stop')
ok(JSON.stringify(briefsFor('New', { ...base, figures: NO_FIGURES })) === JSON.stringify(bare), 'NO_FIGURES reads as no figures at all')
ok(briefsFor('Contacted', { ...base, figures: ALL }).every((b) => !/3\.1×|2\.2×|sweet spot/.test(text(b))), 'New’s figures stay New’s')

/* (every stage) — the coordinator's extension: no brief at any stage quotes a number the records didn't produce */
console.log('item 1 · every stage says only what the record holds')
const STAGES = ['New', 'Contacted', 'Met', 'Quote Sent', 'Won', 'On Hold', 'Lost'] as const
const leadAt = (stage: string): BriefLead => ({ ...base, ...(stage === 'Won' ? { signed: true, daysInStage: 20 } : {}), ...(stage === 'Lost' ? { lostReason: null } : {}) })
const NUMBERS = /\d(\.\d)?×|\d+%(?! of the stated figure)|★|minutes|1 time in|twice as often|within a week|within 5 years|two to three|most common reason|renegotiated|sign rate/
for (const st of STAGES) {
  const t = briefsFor(st, { ...leadAt(st), figures: NO_FIGURES }).map(text).join(' | ')
  ok(!NUMBERS.test(t), `${st}: with nothing on record, no figure, share, rating or count — ${(NUMBERS.exec(t) ?? ['none'])[0]}`)
}
ok(briefsFor('Met', { ...base, figures: NO_FIGURES }).some((b) => /^Meeting logged\. Send the quote within 5 days: start from the HDB 4-Room package and fit it to S\$65K\.$|Send the quote within 5 days: start from the HDB 4-Room package and fit it to S\$65K\./.test(text(b))), 'Met: the window’s advice stays without its figure — “Send the quote within 5 days: start from the HDB 4-Room package…”')
ok(briefsFor('Met', { ...base, figures: NO_FIGURES }).some((b) => /Quote within 10% of the stated figure\.$/.test(text(b).trim())), 'Met: “Quote within 10% of the stated figure.” — a threshold that is advice stays')
ok(briefsFor('Won', { ...leadAt('Won'), figures: NO_FIGURES }).some((b) => /Hand over to the project team within 48h: confirm the milestone schedule and site start date\./.test(text(b))), 'Won: the handover’s advice without “4.8★”')
ok(briefsFor('Quote Sent', { ...base, figures: NO_FIGURES }).some((b) => /may be comparing studios at this stage\. Send a recent client review with the follow-up\./.test(text(b))), 'Quote Sent: “… may be comparing studios at this stage.” (no “two to three”), the review nudge alone')
ok(briefsFor('Lost', { ...leadAt('Lost'), figures: NO_FIGURES }).some((b) => /may renovate again one day\. Send a short thank-you note\./.test(text(b))), 'Lost: no “within 5 years”, no “1 time in 6”')
const T = (st: string) => briefsFor(st, { ...leadAt(st), figures: ALL }).map(text).join(' | ')
ok(/Propose two slots and lock one in today: leads met within 7 days of first contact are won 2\.4× more often\./.test(T('Contacted')), 'Contacted with the record’s figure: “…are won 2.4× more often.”')
ok(/Send the quote within 5 days: quotes sent inside the window win 1\.8× more often — start from/.test(T('Met')), 'Met with the record’s figure: “…win 1.8× more often — start from …”')
ok(/Check in on day 3 and ask what would make it a yes: half of your won or lost quotes had their answer within 9 days of sending\./.test(T('Quote Sent')), 'Quote Sent with the record’s days: “…within 9 days of sending.”')
ok(/Schedule a light check-in every 2 weeks: parked leads that hear from you resume 3\.0× more often than ones left alone\./.test(T('On Hold')), 'On Hold with the record’s figure: “…resume 3.0× more often…”')
ok(briefsFor('Contacted', { ...base, figures: NO_FIGURES }).every((b) => b.tag && b.actions.length === 2), 'every brief keeps its tag and its two actions')

const DAY = 86_400_000, T0 = Date.UTC(2026, 6, 1, 2)
const at = (d: number) => T0 + d * DAY
const hist: DecidedLead[] = [
  ...[1, 2, 3, 4, 5].map((i) => d(`s${i}`, { won: i <= 4, met: true, contactedAt: at(0), metAt: at(3), quotedAt: at(5), decidedAt: at(10 + i) })),   // met soon, quoted soon: 4 of 5 won
  ...[6, 7, 8, 9, 10].map((i) => d(`l${i}`, { won: i === 6, met: true, contactedAt: at(0), metAt: at(20), quotedAt: at(40), decidedAt: at(45 + i) })),   // met late, quoted late: 1 of 5
]
const hf = briefFiguresFor(lead, hist)
ok(hf.metSoonWon === '4.0', `met within 7 days of first contact: 4 of 5 won against 1 of 5 → "4.0" (got ${hf.metSoonWon})`)
ok(hf.quickQuoteWon === '4.0', `quoted within 5 days of the meeting: 4 of 5 won against 1 of 5 → "4.0" (got ${hf.quickQuoteWon})`)
ok(hf.decideDays === 10, `half of the ten had their answer within 10 days of sending (got ${hf.decideDays})`)
ok(briefFiguresFor(lead, hist.slice(0, 9)).decideDays === null && briefFiguresFor(lead, hist.slice(0, 9)).metSoonWon === null, 'nine decided leads → no figure')
ok(halfWithin([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) === 1 && halfWithin([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) === 5 && halfWithin([3]) === null, 'half within: the lower median, never under 1 day, ten at least')
const holds: DecidedLead[] = [
  ...[1, 2, 3, 4, 5].map((i) => d(`h${i}`, { hold: { heard: true, resumed: i <= 4 } })),
  ...[6, 7, 8, 9, 10].map((i) => d(`n${i}`, { hold: { heard: false, resumed: i === 6 } })),
  d('x', { hold: null }),
]
ok(briefFiguresFor(lead, holds).heardResume === '4.0', 'parked: heard from while on hold 4 of 5 came back against 1 of 5 → "4.0"')
ok(briefFiguresFor(lead, holds.slice(0, 8)).heardResume === null, 'eight parked leads → no figure')

ok(reachedOf({ stage: 'Lost', outreachAt: null, wonAt: null }, ['Contacted', 'Met'], false) === 2 && reachedOf({ stage: 'Won', outreachAt: 1, wonAt: 2 }, [], false) === 4 && reachedOf({ stage: 'Lost', outreachAt: 1, wonAt: null }, [], true) === 3, 'reachedOf: the Sales funnel’s one rule (a move, the stage, a quote sent, Won)')
ok(budgetBand(0) === 'No budget' && budgetBand(2_900_000) === BUDGET_BANDS[0]!.label && budgetBand(6_000_000) === 'S$60,000 – S$100,000' && budgetBand(10_000_000) === 'S$100,000 and over', 'budget bands: 1.0’s four, one rule with Reports › Finance')

/* ── item 2 · the quieter defaults ─────────────────────────────────────────────────────────────────────────────────────────────────── */
console.log('item 2 · Use the quieter defaults')
ok(changesFromDefaults(DEFAULT_RULES.channels) === 0, 'the defaults differ from themselves in no place')
const loud = Object.fromEntries(EVENTS.map((e) => [e.key, { in_app: true, email: true, whatsapp: DEFAULT_RULES.channels[e.key].whatsapp }])) as typeof DEFAULT_RULES.channels
const emailsOff = EVENTS.filter((e) => !IN_APP_ONLY.has(e.key) && !DEFAULT_RULES.channels[e.key].email).length
ok(changesFromDefaults(loud) === emailsOff, `1.0’s "email everything" differs in ${emailsOff} places — every email the defaults keep off`)
const one = { ...DEFAULT_RULES.channels, new_lead: { ...DEFAULT_RULES.channels.new_lead, email: true } }
ok(changesFromDefaults(one) === 1, 'one switch on → one place')
const offer = [...IN_APP_ONLY][0]
ok(!offer || changesFromDefaults({ ...DEFAULT_RULES.channels, [offer]: { in_app: true, email: true, whatsapp: true } }) === 0, 'an in-app-only notice never counts its email or WhatsApp')
ok(CHANNELS.length === 3, 'three channels counted per event')

/* ── item 3 · a registration's certificate ─────────────────────────────────────────────────────────────────────────────────────────── */
console.log('item 3 · a registration’s certificate')
ok(['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].every((t) => CERTIFICATE_TYPES.test(t)) && !['text/html', 'image/svg+xml', 'application/zip', 'image/heic'].some((t) => CERTIFICATE_TYPES.test(t)), 'a PDF or a photo — never a page, an SVG or anything that runs (a HEIC is made a JPG first)')
ok(certificateHref('a b') === '/company/registration-file/a%20b' && !certificateHref('x').startsWith('/my/') && !certificateHref('x').startsWith('/sign'), 'served on the studio’s own address, behind sign-in')
ok(certificateKind('application/pdf') === 'PDF' && certificateKind('image/png') === 'Photo', 'its kind in a word')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
