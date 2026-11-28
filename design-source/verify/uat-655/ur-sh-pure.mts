// UAT round 2026-11-02 · SH — the pure rules behind rows 632 and 650 (row 416's words are checked in the browser: they live in client modules).
// Run: npx tsx design-source/verify/uat-655/ur-sh-pure.mts — prints "n passed · m failed".
import { askChips, matchQuestion } from '../../../lib/maison-ai/intents.ts'
import { boardFileName, boardFinishes, materialWords, ownForBoard, readBoardAsk, roomNamed, styleNamed, styleForWords } from '../../../lib/maison-ai/board.ts'
import { COLOUR_STYLES, MODEL_COLOURS, OWN_COLOURS, PLANNER_DOOR, SAMPLE_COLOURS, colourChoices, labelsFor, scaleBar } from '../../../lib/floorplan-3d/model.ts'

let pass = 0, fail = 0
const ok = (c: unknown, what: string, more?: unknown) => { if (c) { pass++; console.log(`  ✓ ${what}`) } else { fail++; console.log(`  ✗ ${what}${more !== undefined ? ` — ${JSON.stringify(more)}` : ''}`) } }
const intent = (q: string) => matchQuestion(q, { projectId: null, milestoneId: null })?.id ?? null

console.log('650 · a moodboard asked in words')
for (const q of ['moodboard for a Japandi living room', 'A Japandi living room moodboard', 'make a mood board for Kevin Ng', 'show me warm wood finishes', 'show me white marble', 'colour palette for an industrial kitchen', 'the Scandi look for the bedroom', 'Moodboard'])
  ok(intent(q) === 'moodboard', `“${q}” asks for a board`, intent(q))
for (const [q, id] of [['render a room from a photo', 'attach'], ['read this PDF', 'attach'], ['Which leads need attention?', 'leads_attention'], ['Draft a follow-up for Kevin', 'draft_message'], ['What is overdue?', 'late']] as const)
  ok(intent(q) === id, `“${q}” keeps its own answer (${id})`, intent(q))
ok(intent('quote template colours') !== 'moodboard' && intent('change the colours on my invoice') !== 'moodboard', 'a quote’s, a template’s or an invoice’s colours are never a moodboard')
ok(askChips({ money: false, project: false, milestone: false }).includes('A Japandi living room moodboard'), 'the box offers a moodboard among its questions')
ok(!askChips({ money: false, project: false, milestone: false, desk: true }).some((c) => /moodboard/i.test(c)) && !askChips({ money: true, project: false, milestone: false, leads: false }).some((c) => /moodboard/i.test(c)), '…never to Marketing or Accounting (the AI Visualizer is not theirs)')

console.log('650 · what the ask names')
ok(styleNamed('a japandi living room')?.name === 'Japandi' && styleNamed('mid-century modern den')?.name === 'Mid-Century Modern' && styleNamed('a boho bedroom')?.name === 'Bohemian', 'a look by its name, the longest first, or the word people use (boho → Bohemian)')
ok(roomNamed('a japandi living room') === 'living-room' && roomNamed('master bedroom ideas') === 'bedroom' && roomNamed('kitchen palette') === 'kitchen' && roomNamed('a moodboard') === null, 'the sample room the words name')
ok(JSON.stringify(materialWords('show me warm wood finishes')) === '["wood"]' && materialWords('the scandi look').length === 0, 'the materials the words name — never a look’s other name', materialWords('show me warm wood finishes'))
const warmWood = readBoardAsk('show me warm wood finishes')
ok(warmWood.style && warmWood.from === 'words' && warmWood.warmth === 'warm' && warmWood.style.colorTemperature === 'warm', 'no look named: the closest warm look to the words', warmWood.style?.name)
ok(styleForWords(['concrete'], null)?.name === 'Industrial', 'a material few looks name decides the look (concrete → Industrial)', styleForWords(['concrete'], null)?.name)
const lead = readBoardAsk('make a moodboard for this client', 'Contemporary')
ok(lead.style?.name === 'Modern' && lead.from === 'lead', 'nothing in the words: the lead’s style on record (the lead form’s Contemporary → Modern)', lead.style?.name)
ok(readBoardAsk('make a moodboard').style === null, 'nothing anywhere: no look — the answer asks which')
const jap = boardFinishes(readBoardAsk('a Japandi living room moodboard'))
ok(jap.length === 6 && new Set(jap.map((c) => c.id)).size === 6 && Object.values(jap.reduce((m, c) => ({ ...m, [c.category]: (m[c.category] ?? 0) + 1 }), {} as Record<string, number>)).every((n) => n <= 2), 'a look’s board: six finishes, none twice, two of a kind at most', jap.map((c) => `${c.name}·${c.category}`))
const ww = boardFinishes(warmWood)
ok(ww.length >= 4 && ww.every((c) => /wood|oak|ash|teak|walnut|timber|plank|veneer/i.test(`${c.name} ${c.subcategory} ${c.description} ${c.tags.join(' ')}`) && c.colorFamily !== 'cool'), 'the materials named: every finish is one of them, in the warmth asked', ww.map((c) => `${c.name}·${c.colorFamily}`))
const own = [{ name: 'Sage Whisper paint', category: 'Paints', hex: '#9DAF94' }, { name: 'Walnut vinyl plank', category: 'Flooring', hex: '#67483A' }, { name: 'Calacatta quartz', category: 'Countertops', hex: '#E9E5DE' }]
ok(ownForBoard(own, { style: null, materials: ['walnut'] }).map((m) => m.name).join() === 'Walnut vinyl plank', 'the studio’s own: the ones the words name')
ok(ownForBoard(own, { style: readBoardAsk('japandi').style, materials: [] }).some((m) => m.name === 'Sage Whisper paint'), '…else the ones nearest the look’s colours')
ok(boardFileName('Japandi living room for Kevin Ng') === 'Moodboard — Japandi living room for Kevin Ng.jpg' && boardFileName('a/b:c') === 'Moodboard — a b c.jpg', 'the saved board’s name, safe for a file')

console.log('632 · colours, names and a scale')
const plain = colourChoices([])
ok(plain.length === 1 + COLOUR_STYLES.length && plain[0]!.key === MODEL_COLOURS && plain[0]!.palette.length === 0, 'the model’s own choice first (1.0’s), then the four palettes', plain.map((c) => c.key))
ok(plain.slice(1).every((c) => c.palette.length === 5 && c.palette.every((h) => /^#[0-9a-f]{6}$/i.test(h))), 'each palette is the AI Visualizer style’s own five colours')
const withOwn = colourChoices([...own, { name: 'Bad', category: 'Paints', hex: 'red' }])
const ours = withOwn.find((c) => c.key === OWN_COLOURS)
ok(ours && ours.materials?.length === 3 && ours.palette.length === 3 && /Settings › Materials/.test(ours.line), 'the studio’s materials as a choice of their own — a bad colour left out', ours)   // (One Settings 2026-11-28, a deliberate change) Materials is a Settings row (lib/floorplan-3d/model.ts)
ok(/model’s own colours/.test(SAMPLE_COLOURS) && PLANNER_DOOR.button === 'Open in 3D Space Planner', 'a sample says its views keep the model’s colours; the door is named for the Space Planner')
const bar = scaleBar({ metres: 10, share: 1 })
ok(bar?.metres === 2 && Math.abs(bar.share - 0.2) < 1e-9 && bar.label === '2 m', 'the scale bar: the longest round length within a third of the view', bar)
ok(scaleBar({ metres: 1, share: 1 })?.label === '50 cm' && scaleBar(null) === null && scaleBar({ metres: 0, share: 1 }) === null && scaleBar({ metres: 1000, share: 1 }) === null, '…50 cm on a close plan; none when the size is not read or too small to draw')
const labels = [{ name: 'Living', area: '24 m²', x: 0.3, y: 0.4 }, { name: 'Off', area: null, x: 1.4, y: 0.2 }, { name: ' ', area: null, x: 0.5, y: 0.5 }]
ok(labelsFor('top', labels).length === 1 && labelsFor('dollhouse', labels).length === 0, 'names only on a Top-down view, only rooms that sit on it — a Dollhouse angle never maps')

console.log(`\n${pass} passed · ${fail} failed`)
process.exit(fail ? 1 : 0)
