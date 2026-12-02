// Round 16 (the sales demo 2026-11-30) · lane Q — the pure rules, checked without a server: a Confirmed or Signed quote never goes back to
// Draft (Q4, `revertBlock`), "a" / "an" before a grade's name (Q21, `aGrade`), and Draft with Maison AI's plan (Q11, `draftPlan`): quantities in
// sqft and ft run worked from the home (never a bare 1), a trade the Price book has nothing for is said and not drafted at S$0, the title is the works' name.
// Usage: npx tsx design-source/verify/sales-demo-2026-11-30/sd-q-pure.mts
import { revertBlock } from '../../../lib/quotes/policy'
import { aGrade } from '../../../lib/quotes/grades'
import { draftPlan, type DraftBookItem } from '../../../lib/quotes/draft'
import { SIGN_CODE_DEMO, signCodeLine } from '../../../lib/contracts/model'
import { presetByKey } from '../../../lib/templates/presets'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

// Q4
ok(!!revertBlock({ target: 'Draft', current: 'Confirmed' }) && /revise/i.test(revertBlock({ target: 'Draft', current: 'Confirmed' })!), 'Q4: Confirmed → Draft is refused, pointing to Revise')
ok(!!revertBlock({ target: 'Draft', current: 'Signed' }) && /^Signed/.test(revertBlock({ target: 'Draft', current: 'Signed' })!), 'Q4: Signed → Draft is refused, and says Signed')
ok(revertBlock({ target: 'Draft', current: 'Sent to Client' }) === null && revertBlock({ target: 'Draft', current: 'Approved' }) === null, 'Q4: a sent or approved quote still goes back to Draft')
ok(revertBlock({ target: 'Sent to Client', current: 'Signed' }) === null, 'Q4: only Draft is guarded here (other moves have their own rules)')
ok(revertBlock({ target: 'Draft', current: 'Signed', variation: true }) === null, 'Q4: a variation order keeps its own rules')

// Q21
ok(aGrade('E0') === 'an' && aGrade('E1') === 'an' && aGrade('A') === 'an' && aGrade('H1') === 'an' && aGrade('B2') === 'a' && aGrade('Premium') === 'a' && aGrade('Standard') === 'a' && aGrade('Oak') === 'an', 'Q21: “an E0 / an A / an H1 / a B2 / a Premium”', [aGrade('E0'), aGrade('B2'), aGrade('Premium')])

// Q11
const it = (id: string, name: string, category: string, unit: string, cost: number): DraftBookItem => ({ id, name, description: null, category, unit, costMinor: cost, markupMinor: Math.round(cost * 0.2) })
const book: DraftBookItem[] = [
  it('h', 'Hack existing floor tiles', 'Hacking', 'sqft', 250), it('t', 'Supply & lay floor tiles', 'Tiling', 'sqft', 1100),
  it('f', 'Vinyl flooring', 'Flooring', 'sqft', 600), it('c', 'Built-in wardrobe', 'Carpentry', 'ft run', 18000), it('p', 'Paint walls and ceilings', 'Painting', 'sqft', 150),
]
const sizes = { totalSqft: 900, byKind: { living: 180, dining: 90, kitchen: 80, bedroom: 300, bathroom: 60, other: 190 }, from: 'lead' as const, flat: null }
const brief = 'Whole flat renovation: hack the bathroom floor, re-tile it, vinyl flooring throughout, built-in wardrobes, repaint everything, plus new plumbing'
const plan = draftPlan(brief, { propertyType: 'HDB 4-Room', book, sections: [], sizes })
const lines = plan.groups.flatMap((g) => g.kind === 'trade' ? g.lines : [])
const measured = lines.filter((l) => /^(sqft|ft run)$/i.test(l.unit ?? ''))
ok(measured.length >= 3 && measured.every((l) => l.qty > 1), 'Q11: lines counted in sqft or ft run take a quantity worked from the home, never a bare 1', measured.map((l) => `${l.name} ${l.qty}`))
ok(lines.every((l) => l.unitPriceMinor > 0 && !l.needsPrice), 'Q11: no S$0 line when the book can price the rest', lines.filter((l) => l.unitPriceMinor <= 0).map((l) => l.name))
ok(plan.left.some((n) => /plumb/i.test(n)), 'Q11: a trade the brief names that the book has nothing for (Plumbing) is said, not drafted at S$0', plan.left)
ok(!!plan.title && !/Olivia|client/i.test(plan.title) && /renovation|hack|floor|carpentry|paint/i.test(plan.title), 'Q11: the title is the works’ name', plan.title)
const small = draftPlan(brief, { propertyType: 'HDB 4-Room', book, sections: [], sizes: { ...sizes, totalSqft: 450, byKind: Object.fromEntries(Object.entries(sizes.byKind).map(([k, v]) => [k, v / 2])) } })
const q = (p: typeof plan, n: RegExp) => p.groups.flatMap((g) => g.kind === 'trade' ? g.lines : []).find((l) => n.test(l.name))?.qty ?? 0
ok(q(plan, /flooring/i) > q(small, /flooring/i), 'Q11: a bigger home drafts a bigger quantity', [q(plan, /flooring/i), q(small, /flooring/i)])
const briefed = draftPlan('Repaint the whole flat, 1,200 sqft', { propertyType: 'HDB 4-Room', book, sections: [], sizes })
ok(q(briefed, /paint/i) > q(draftPlan('Repaint the whole flat, 600 sqft', { propertyType: 'HDB 4-Room', book, sections: [], sizes }), /paint/i), 'Q11: an area in the brief rescales the quantities', [q(briefed, /paint/i)])

// Q19 — the code step's demo line is quiet and honest
ok(/^In this demo, /.test(SIGN_CODE_DEMO) && !/demo only|prototype/i.test(SIGN_CODE_DEMO + signCodeLine(true)) && /no text is sent/.test(SIGN_CODE_DEMO), 'Q19: the signing code line says “In this demo, …” and that no text is sent', SIGN_CODE_DEMO)
ok(signCodeLine(false) === 'A one-time code on their phone confirms it’s them.', 'Q19: a live studio’s line is unchanged')

// Q22 — the Letter house style’s cover letter is a title block in the flow (page 1 only), not three texts in the repeating header
const letter = presetByKey('letter').design()
const header = letter.blocks.find((b: { kind: string }) => b.kind === 'header') as { elements?: { kind: string; text?: string }[] } | undefined
ok(!!header && !(header.elements ?? []).some((e) => e.kind === 'text' && /Dear Sir|kind perusal|Quotation for renovation/i.test(e.text ?? '')), 'Q22: the Letter style’s repeating header carries no cover letter')
ok(letter.blocks.some((b: { kind: string }) => b.kind === 'title') && JSON.stringify(letter.blocks).includes('Dear Sir / Mdm'), 'Q22: the cover letter stands once, in a title block')

const dup = draftPlan('Retile the bathroom', { propertyType: 'HDB 4-Room', book: [...book, it('t2', 'Supply & lay floor tiles', 'Tiling', 'sqft', 1100)], sections: [], sizes })
ok(dup.groups.flatMap((g) => g.kind === 'trade' ? g.lines : []).filter((l) => /lay floor tiles/.test(l.name)).length === 1, 'Q11: an item the Price book holds twice drafts once')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
