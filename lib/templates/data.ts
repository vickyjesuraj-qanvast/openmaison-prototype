import { commercialOf } from '@/lib/leads/enums'   // (S42 B-05)
/**
 * What a template renders: one quote's data in the shape the document blocks read (REG-486). Built from the records
 * (`docDataFromRecords`), or the sample quote the template editor shows by default, or nothing (`EMPTY_DATA`). Client-safe.
 */
import type { Member, Quote, QuoteItem, QuotePayment } from '@/lib/db/schema'
import type { PaperCountersign } from '@/lib/contracts/countersign'   // (UAT round 2026-11-01, rows 621 · 623)
import { displayDate } from '@/lib/format'
import { DEFAULT_SPLIT_ID, paymentAmounts, presetRows, PRESET_SPLITS, scheduleAnchors, type PaymentSplit } from '@/lib/quotes/payments'
import { resolveTokens } from '@/lib/quotes/text'
import { parseDiscounts, quoteTotals, rollUp, withoutParts, type NamedDiscount, type PartsSum, type QuoteTotals } from '@/lib/quotes/math'
import { EMPTY_ENTITY, type IssuingEntity, type StudioDetails, type TemplateDefaults } from './model'
import { type ItemChange, type LineHistory, type LineWas, type PaymentHistory, type PaymentWas } from '@/lib/quotes/diff'
import type { PrintSums } from './item-sections'
import { type MemberSignature } from '@/lib/quotes/signature'
import { livePrepared, parsePrepared } from '@/lib/quotes/prepared'
import { gradesOf, hasSecond, inGrade, pickOf, type GradeNo, type TwoGradesRule } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1) two grades
import { tradeKey } from '@/lib/settings/types'

export type DocItem = Pick<QuoteItem, 'id' | 'parentId' | 'kind' | 'position' | 'name' | 'description' | 'qty' | 'unit' | 'costMinor' | 'markupMinor' | 'discountPct' | 'gstPct' | 'room' | 'category' | 'section' | 'visibility' | 'status' | 'thumb' | 'icon' | 'rebateMinor'> & Partial<Pick<QuoteItem, /** (the pending calls build 2026-11-03 — card p1-c1) a S$ discount */ 'discountMode' | 'discountMinor'>> & {
  optional: boolean
  /** Round 1 of the testers' asks: the printed word (REG-555), the kit colour (REG-556), the formatted description (REG-557), no number (REG-558). */
  printAs: string | null; printAsText: string | null; highlight: string | null; noNumber: boolean; descriptionHtml: string | null
  /** (REG-585) A section that prints as one line for the client. */
  printOneLine: boolean
  /** (REG-595) On a revision: what this line is since the kept version, and what a changed line was. */
  change?: ItemChange
  was?: LineWas
  /** (S44F — NB-01) Every version's mark: when it came in, changed, was removed — "Every version" in the client view's Changes. */
  history?: LineHistory
  /** (S44T — call C1) On a section: priced after the contract — printed after the main items, out of the totals. */
  pricedAfter?: boolean
  /** (S44T — call C2's print side) The name with its emphasis and kit colours; null = the plain name. */
  nameHtml?: string | null
  /** (UAT round 2026-11-01 — item 6a, rows 509 · 568 · 593) "Client qty": words printed in place of the quantity ("—" = nothing); null = the number */
  qtyText?: string | null
  /** (Cut 9 2026-11-07 — 1.0's 84c2e2ca6) The line's Optional figure; never in any total. On a client page: the figure where the print shows it, 0 where the line holds one the
      print doesn't show (its money cells still print empty, `printsNoMoney`), absent otherwise. */
  optionalMinor?: number | null
  /** (UAT round 2026-11-01 — item 3, REG-3913) A line built from parts: their sums — its total is theirs. The parts themselves never reach the
      document (`docDataFromRecords` leaves them out); a client page gets the total only, where its price prints (`clientSafe`). */
  parts?: PartsSum | null
  /** (UAT round 2026-11-01, wave C — item 1) On a line in one of the quote's graded trades, while the client hasn't chosen: its second grade's figures
      (cost and markup — on a client page its price folded into the cost, as the first grade's — and a built-up line's parts' sums in that grade).
      Unset = the line reads the same in both grades. The renderer prints the second grade through `docInGrade`. */
  g2?: { costMinor: number; markupMinor: number; parts?: PartsSum | null } | null
}
export type DocPayment = { name: string; description: string | null; pct: number; amountMinor: number; due: string; /** (parity map, MI-021) the first row is a fixed fee, not a share */ fixed?: boolean
  /** (S44T — UAT row 310) a fixed row's own word where the % prints ("Design Fee"); unset = "Fixed fee" */ label?: string
  /** (S44F — NB-02 (a)) On a revision: the milestone since the last version — new, removed (struck, out of the total) or changed — and what it was */
  change?: ItemChange; was?: PaymentWas
  /** (S44F — NB-01) every version's mark on the milestone */ history?: PaymentHistory
  /** (UAT round 2026-11-01, wave C — item 1) the second grade's amount for the stage — the shares are shared, each grade's grand total × its share */
  amount2Minor?: number }
/** (S44T — UAT row 310) What a fixed row prints where a share prints its %. */
export const fixedWord = (p: Pick<DocPayment, 'label'>) => p.label?.trim() || 'Fixed fee'
export type DocData = {
  quote: {
    number: string; title: string; version: number; date: Date | null; validUntil: Date | null; projectRef: string; customerId: string; nric: string
    propertyType: string; siteAddress: string; gstEnabled: boolean; gstRate: number; additionalDiscountMode: 'pct' | 'amount'; additionalDiscountValue: number
    /** (REG-559) The named discounts after the additional one. */
    discounts: NamedDiscount[]
    termsHtml: string; notesHtml: string; status: string
    /** (REG-562) The issuing entity the quote is raised under; null = the studio itself. */
    issuingEntity: string | null
    /** (S44O — call C3) how its GST is rounded — the rule stamped on the quote when it went out; unset = today's (lib/quotes/math.ts `gstRuleOf`) */
    gstRule?: string | null
    /** (the pending calls build 2026-11-03 — card p1-c13) the grand total rounded: the step in whole dollars and the way (`quotes.total_round_*`) */
    totalRoundStep?: number | null; totalRoundMode?: string | null
    /** (Projects round 5, F-06) A variation order prints as one: the template's "Quotation" reads "Variation order" (fields.ts `resolveFields`). */
    kind?: 'quote' | 'variation'
    /** (fix-D, D-08 · G-12) A variation order's contract: the signed quote's number it changes ("to contract OM-10009"). */
    variationOf?: string | null
    /** (gaps build B, item 7 — 1.0 G-149) A variation order's reason for the change, printed under its title. */
    changeReason?: string | null
    /** (parity map, SC-094 — 1.0's "timeline impact days") the days a variation order adds to the schedule, printed after its reason */
    timelineDays?: number | null
    /** (gaps build B, item 14) A variation order prints the studio's invoice paper too: its header and footer notes and its terms block
        (Settings › Projects › Invoices — the entity's own, else the studio's). */
    paper?: { header: string; footer: string; termsTitle: string; terms: string; /* (parity map, MI-065) */ acceptance?: { title: string; text: string } | null; accent?: string | null } | null
    /** (S44T — UAT row 331) The day the client signed — `{signed_date}`; null until signed. (UAT round 2026-11-01 — row 556) …or the moment
        they confirmed the quote, on its link or as marked by the studio, while it is Confirmed; `signedHow` says which. */
    signedAt?: Date | null
    signedHow?: 'signed' | 'confirmed' | null
    /** (S44T — UAT row 321) General Info's Remarks — `{remarks}`. */
    remarks?: string
  }
  client: { name: string; salutation: string; phone: string; email: string; /** (pending modules S05 — testers' L-3) a commercial client's company and UEN, from the lead */ company?: string; uen?: string }
  /** (REG-588) A second client (co-owners): printed with the first, named on the signing link. */
  client2: { name: string; nric: string } | null
  studio: StudioDetails
  preparedBy: { name: string; phone: string; role: string; /** (REG-560) `{prepared_by_email}` */ email: string; /** (REG-618, parity Q-25) every member on the lead, for "Prepared by: every member" */ team?: string[] }
  items: DocItem[]
  payments: DocPayment[]
  memberSignature: MemberSignature | null   // (Dane UAT 6.23) drawn, typed or an uploaded picture
  clientSignature: { name: string } | null
  /** (UAT round 2026-11-01, rows 621 · 623) The studio's half when it signs after the client: its line empty with "{Studio} signs after you",
      or countersigned — the kept mark, the time and the issuing company's stamp. Unset = the studio signs before (its mark prints, as always). */
  countersign?: PaperCountersign | null
  /**
   * (S44F — NB-03) On a client page only: the totals and the sums the print shows, worked out on the server (`clientSafe`) — the lines came
   * without the prices the view never prints. Never cost or margin (zero). Unset everywhere the studio reads its own quote.
   */
  sums?: { totals: DocTotals; print: PrintSums; /** (wave C — item 1) the second grade's, while the quote offers two */ totals2?: DocTotals; print2?: PrintSums }
  /**
   * (UAT round 2026-11-01, wave C — item 1, his option B and answer a) Two grades: what the quote offers — the two names and what they grade —
   * and the grade the client chose. While none is chosen the print offers both (the graded band in two columns, two totals, two amounts a stage);
   * once chosen, the lines ARE that grade (`docDataFromRecords`) and the paper prints it alone and says so. Unset = one price, as always.
   */
  grades?: DocGrades | null
  /** (UAT round 2026-11-01, wave A — item 5, Urban Home's Q-N7a "Keep the R1, R2, R3 dates and labels at the top") The revisions before the
      version shown — each its version, the day it began and the words typed when it was revised — set only while the template marks changes with
      revision numbers, the one look that prints them (lib/templates/queries.ts). */
  revisions?: DocRevision[]
}
export type DocRevision = { version: number; at: number; note: string | null }
/** (wave C — item 1) The grades a document carries: names, what they grade, the chosen one and who chose it. */
export type DocGrades = { names: [string, string]; noun: string; picked: GradeNo | null; pickedBy?: string | null }
/** (wave C — item 1) Whether the document offers two grades to choose from — the two-column print. */
export const docOffersTwo = (d: Pick<DocData, 'grades'>): boolean => !!d.grades && !d.grades.picked
/** (wave C — item 1) The document as a grade prices it: the first as it is; the second with every graded line's second figures — and, on a client
    page, the server's second-grade sums. Every block (Items, Totals, Summary, Payments) reads a grade through here. */
export function docInGrade(d: DocData, grade: GradeNo): DocData {
  if (grade === 1 || !docOffersTwo(d)) return d
  return {
    ...d,
    items: d.items.map((i) => (i.g2 ? { ...i, costMinor: i.g2.costMinor, markupMinor: i.g2.markupMinor, ...(i.g2.parts !== undefined ? { parts: i.g2.parts } : {}) } : i)),
    payments: d.payments.map((p) => (typeof p.amount2Minor === 'number' ? { ...p, amountMinor: p.amount2Minor } : p)),
    ...(d.sums ? { sums: { totals: d.sums.totals2 ?? d.sums.totals, print: d.sums.print2 ?? d.sums.print } } : {}),
  }
}
/** (wave C — item 1) A grade's totals on the document. */
export const docTotalsOf = (d: DocData, grade: GradeNo): DocTotals => docTotals(docInGrade(d, grade))
export type DocTotals = QuoteTotals & { itemCount: number }

/** The lines that price on the document: optional lines never count (REG-492). (S44F — NB-03) A client page reads the server's totals. */
export function docTotals(d: DocData): DocTotals {
  if (d.sums) return d.sums.totals
  return quoteTotals(d.items.filter((i) => !i.optional && i.change !== 'removed'), { additionalDiscountMode: d.quote.additionalDiscountMode, additionalDiscountValue: d.quote.additionalDiscountValue, gstEnabled: d.quote.gstEnabled, discounts: d.quote.discounts, gstRule: d.quote.gstRule, totalRoundStep: d.quote.totalRoundStep ?? null, totalRoundMode: d.quote.totalRoundMode ?? null })   // (S44O — C3) the quote's own GST rounding · (card p1-c13) its rounded total
}
/** (REG-562) The entity a document prints bank details for: the quote's Issuing Entity by name, else the studio's own (the first). */
export function docEntity(d: DocData): IssuingEntity | null {
  const list = d.studio.entities
  if (!list.length) return null
  return (d.quote.issuingEntity ? list.find((e) => e.name === d.quote.issuingEntity) : null) ?? list[0] ?? null
}
/** (REG-618, parity Q-26) The letterhead a document prints: the studio's own, or — for a quote raised under another entity — that entity's
    name, logo and registration numbers, its address falling back to the studio's. A registration number never inherits (1.0's rule). */
export type DocLetterhead = {
  name: string; address: string; uen: string; gstReg: string; logo: string | null; own: boolean
  /** (pending modules S11 — card held:quote-templates; 1.0's `resolveIssuingLetterhead`) The entity's look and contacts, as its invoices print
      them (`paperExtrasOf`): its tagline, phone, email and website, else the studio's; the footer line its papers end with, else the studio's
      own entity's; its accent colour — another entity's own only (null = the brand kit's and the template's, as for the studio itself). */
  tagline: string; phone: string; email: string; website: string; footer: string; accent: string | null
}
export function docLetterhead(d: DocData): DocLetterhead {
  const e = docEntity(d)
  const first = d.studio.entities[0] ?? null
  const own = !e || e === first
  const s = d.studio
  if (own || !e) return { name: s.name, address: s.address, uen: s.uen, gstReg: (e && !e.gstRegistered) || s.gstRegistered === false ? '' : s.gstReg, logo: null, own: true,   // (REG-645) the studio's own registration
    tagline: s.tagline, phone: s.phone, email: s.email, website: s.website, footer: first?.footer ?? '', accent: null }
  return { name: e.name || s.name, address: e.address || s.address, uen: e.uen, gstReg: e.gstRegistered ? e.gstReg : '', logo: e.logo, own: false,
    tagline: e.tagline || s.tagline, phone: e.phone || s.phone, email: e.email || s.email, website: e.website || s.website, footer: e.footer || first?.footer || '', accent: e.accent || null }
}

export const DEMO_STUDIO: StudioDetails = {
  name: 'Demo Studio Pte Ltd', address: '12 Jalan Besar #03-01, Singapore 208789', phone: '+65 6222 0188', fax: '+65 6222 0189', email: 'hello@demostudio.sg', website: 'www.demostudio.sg',
  uen: '201234567M', gstReg: 'M90371234', licence: 'HB-09-1234A',
  tagline: '', social: '', socials: {}, entities: [EMPTY_ENTITY('Demo Studio Pte Ltd')],   // (REG-562) filled in Company › Profile; nothing invented here
}

const dueLabel = (kind: string, at: Date | null) => (kind === 'approval' ? 'On signing' : at ? (kind === 'estimate' ? `~ ${displayDate(at)}` : displayDate(at)) : '')

/**
 * (S44Q — row 256, his UAT ask 2026-10-15) The rate `{gst_rate}` prints: the one the quote's GST-bearing lines carry (the most of them; a tie goes to
 * the higher), never simply the first line's — a 0% line (zero-rated, or on the client's behalf) says nothing about the quote's GST. With no
 * line bearing GST: the studio's rate (Settings › Quotes & pricing › GST), else 9. Optional lines, lines out of the quote and lines that print a
 * word (FOC · Inclusive …) or go on the client's behalf (no GST of their own) never count.
 */
export function quoteGstRate(items: Pick<DocItem, 'kind' | 'gstPct' | 'optional' | 'status' | 'printAs'>[], studioRate?: number | null): number {
  const counts = new Map<number, number>()
  for (const i of items) if (i.kind === 'item' && !i.optional && i.status !== 'Declined' && (!i.printAs || i.printAs === 'package') && i.gstPct > 0) counts.set(i.gstPct, (counts.get(i.gstPct) ?? 0) + 1)   // (UAT row 521, wave A) a package is priced and taxed as any line
  let best: number | null = null, most = 0
  for (const [rate, n] of counts) if (n > most || (n === most && best !== null && rate > best)) { best = rate; most = n }
  return best ?? (typeof studioRate === 'number' && Number.isFinite(studioRate) ? studioRate : 9)
}

/**
 * (UAT round 2026-11-01 — row 537, Style ID; 1.0's `maskNric` on port/styleid-uat-2026-10-26) The NRIC as a quote prints it — never the whole
 * number: an NRIC / FIN keeps its first letter and its last four, the middle as X — "SXXXX567D" — and "SXXXX" when none is on file, as Style
 * ID's own quote prints it; anything else keeps only its last four ("XXXX4567"). Idempotent: a masked value masks to itself. The document's data
 * carries only this form (`docDataFromRecords`), so no client page ever receives the number.
 */
export const NRIC_NONE = 'SXXXX'
export function printNric(v: string | null | undefined): string {
  const t = (v ?? '').replace(/\s+/g, '').toUpperCase()
  if (!t || t === NRIC_NONE) return NRIC_NONE
  if (/^[STFGM]\d{7}[A-Z]$/.test(t)) return `${t[0]}XXXX${t.slice(5)}`
  if (/^[STFGM]X{4}\d{3}[A-Z]$/.test(t)) return t   // already masked
  if (t.length <= 4) return t
  return `${'X'.repeat(t.length - 4)}${t.slice(-4)}`
}

/** One stored line as the document reads it. */
export const toDocItem = (i: QuoteItem): DocItem => ({ ...i, optional: !!i.optional, printAs: i.printAs ?? null, printAsText: i.printAsText ?? null, highlight: i.highlight ?? null, noNumber: !!i.noNumber, descriptionHtml: i.descriptionHtml ?? null, printOneLine: !!i.printOneLine })

/** (UAT round 2026-11-01 — row 556) When the client said yes on the record: the signing (Signed), else the confirmation (Confirmed, on the
    link or marked by the studio); nothing before. */
export function signedMoment(q: Pick<Quote, 'status' | 'signedAt' | 'confirmedAt'>): { signedAt: Date | null; signedHow: 'signed' | 'confirmed' | null } {
  if (q.status === 'Signed') { const at = q.signedAt ?? q.confirmedAt ?? null; return { signedAt: at, signedHow: at ? 'signed' : null } }
  if (q.status === 'Confirmed' && q.confirmedAt) return { signedAt: q.confirmedAt, signedHow: 'confirmed' }
  return { signedAt: null, signedHow: null }
}

/** The document's data from the records the quote editor and the preview load. */
export function docDataFromRecords(r: {
  quote: Quote; lead: { name: string; phone?: string | null; email?: string | null; /** (pending modules S05) */ companyName?: string | null; companyUen?: string | null; /** (S42 B-05) the company prints only while commercial */ propertyType?: string | null; /** (UAT round 2026-11-02, row 655) commercial by the studio's word, where the reader knows it */ commercial?: boolean }; studio: StudioDetails; members: Member[]; items: QuoteItem[]; payments: QuotePayment[]; totalMinor?: number
  /** (REG-618, parity Q-25) the lead's members, for "Prepared by: every member on the lead" */ teamIds?: string[]
  /** (REG-632, contracts parity Q-09) Who signed the contract this quote was signed through — the quote's print names them, not the lead. */ signer?: string | null
  /** (fix-D, D-08) A variation order's contract number — its print says what it changes. */ variationOf?: string | null
  /** (gaps build B, item 14) the studio's invoice paper for a variation order */ variationPaper?: { header: string; footer: string; termsTitle: string; terms: string } | null
  /** (S44T — row 321) General Info's Remarks as typed (the editor's live pane), over the quote's stored ones */ remarks?: string | null
  /** (UAT round 2026-11-01, rows 621 · 623) the studio's half — lib/contracts/countersign-server.ts `quotePaperCountersign` */ countersign?: PaperCountersign | null
}): DocData {
  /* (pending modules S04) a quote with its client prints its preparer as they were when it went out — kept on the quote (`prepared_json`);
     before that, live from the records (the quote's Prepared by, consent applied — S03) */
  const prepared = parsePrepared(r.quote.preparedJson) ?? livePrepared({ preparedBy: r.quote.preparedBy, members: r.members, teamIds: r.teamIds })
  /* (UAT round 2026-11-01, wave C — item 1) Two grades: chosen, the lines ARE that grade; not yet, each graded line carries its second figures
     (a built-up line its parts' second sums) for the print's second column */
  const offer = gradesOf(r.quote)
  const picked = pickOf(r.quote)
  const base = picked === 2 ? inGrade(r.items, 2) : r.items
  const second = offer && !picked ? new Map(withoutParts(rollUp(inGrade(r.items, 2))).map((i) => [i.id, i as QuoteItem & { parts?: PartsSum | null }])) : null
  const gradedIds = second ? new Set(r.items.filter(hasSecond).map((i) => i.id)) : null
  /* a line built from parts carries a second price when any of its parts does (its own stored second figures are its parts', `settleGrades`) */
  if (gradedIds) for (const i of r.items) if (i.kind === 'part' && i.parentId && gradedIds.has(i.id)) gradedIds.add(i.parentId)
  /* (UAT round 2026-11-01 — items 3 · 4) the document's lines: each built-up line as its parts make it, the parts left out — they never print */
  const items: DocItem[] = withoutParts(rollUp(base)).map(toDocItem).map((i) => {
    const s2 = second && gradedIds?.has(i.id) ? second.get(i.id) : undefined
    return s2 ? { ...i, g2: { costMinor: s2.costMinor, markupMinor: s2.markupMinor, ...(s2.parts ? { parts: s2.parts } : {}) } } : i
  })
  const discounts = parseDiscounts(r.quote.discountsJson)
  const rounding = { totalRoundStep: r.quote.totalRoundStep ?? null, totalRoundMode: r.quote.totalRoundMode ?? null }   // (the pending calls build 2026-11-03 — card p1-c13)
  const totals = quoteTotals(items.filter((i) => !i.optional), { additionalDiscountMode: r.quote.additionalDiscountMode, additionalDiscountValue: r.quote.additionalDiscountValue, gstEnabled: r.quote.gstEnabled, discounts, gstRule: r.quote.gstRule, ...rounding })   // (S44O — C3)
  const amounts = paymentAmounts(r.payments, r.totalMinor ?? totals.totalMinor)
  /* (wave C — item 1) each stage's second-grade amount: the shares are shared, the second grade's grand total × each */
  const totals2 = second ? quoteTotals(items.filter((i) => !i.optional).map((i) => (i.g2 ? { ...i, costMinor: i.g2.costMinor, markupMinor: i.g2.markupMinor, ...(i.g2.parts !== undefined ? { parts: i.g2.parts } : {}) } : i)), { additionalDiscountMode: r.quote.additionalDiscountMode, additionalDiscountValue: r.quote.additionalDiscountValue, gstEnabled: r.quote.gstEnabled, discounts, gstRule: r.quote.gstRule, ...rounding }) : null
  const amounts2 = totals2 ? paymentAmounts(r.payments, totals2.totalMinor) : null
  const gstRate = quoteGstRate(items, r.studio.gstPct)   // (S44Q, row 256) the quote's rate — it was the first line's, so a 0% first line printed "GST 0%"
  return {
    quote: {
      number: r.quote.number, title: r.quote.title, version: r.quote.version, date: r.quote.createdAt, validUntil: r.quote.validUntil, projectRef: r.quote.projectRef ?? '', customerId: r.quote.customerId ?? '', nric: r.quote.nric?.trim() ? printNric(r.quote.nric) : '',   // (row 537) masked here, so no page — the client's least of all — ever holds the number
      propertyType: r.quote.propertyType ?? '', siteAddress: r.quote.siteAddress ?? '', gstEnabled: r.quote.gstEnabled, gstRate, additionalDiscountMode: r.quote.additionalDiscountMode === 'amount' ? 'amount' : 'pct', additionalDiscountValue: r.quote.additionalDiscountValue, gstRule: r.quote.gstRule ?? null, ...rounding,
      discounts, termsHtml: r.quote.termsHtml ?? '', notesHtml: r.quote.notesHtml ?? '', status: r.quote.status, issuingEntity: r.quote.issuingEntity ?? null,
      kind: r.quote.kind === 'variation' ? 'variation' : 'quote',   // (Projects round 5)
      variationOf: r.quote.kind === 'variation' ? r.variationOf ?? null : null,   // (fix-D, D-08)
      changeReason: r.quote.kind === 'variation' ? r.quote.changeReason ?? null : null,   // (gaps build B, item 7)
      timelineDays: r.quote.kind === 'variation' && r.quote.timelineDays ? r.quote.timelineDays : null,   // (parity map, SC-094)
      paper: r.quote.kind === 'variation' ? r.variationPaper ?? null : null,   // (gaps build B, item 14)
      /* (S44T, row 331) `{signed_date}` — only once signed; (UAT round 2026-11-01, row 556) a quote the client confirmed fills it too, with the
         moment of the confirmation — and a signed one with no signing moment of its own (signed before S43) falls back to its confirmation */
      ...signedMoment(r.quote),
      remarks: (r.remarks !== undefined ? r.remarks : r.quote.remarks) ?? '',   // (S44T, row 321)
    },
    client: { name: r.lead.name, salutation: '', phone: r.lead.phone ? (r.lead.phone.startsWith('+') ? r.lead.phone : `+65 ${r.lead.phone.replace(/^(\d{4})(\d{4})$/, '$1 $2')}`) : '', email: r.lead.email ?? '', ...commercialOf(r.lead) },   // (S42 B-05)
    client2: r.quote.client2Name ? { name: r.quote.client2Name, nric: r.quote.client2Nric?.trim() ? printNric(r.quote.client2Nric) : '' } : null,   // (REG-588) · (row 537) masked
    studio: r.studio,
    preparedBy: { name: prepared.name, phone: r.studio.phone, role: prepared.role, email: prepared.email, team: prepared.team },
    items,
    payments: r.payments.map((p, i) => ({ name: p.name, description: p.description, pct: p.pct, amountMinor: amounts[i] ?? 0, ...(amounts2 ? { amount2Minor: amounts2[i] ?? 0 } : {}), due: dueLabel(p.dueKind, p.dueAt), ...(i === 0 && p.fixedMinor != null ? { fixed: true, ...(p.fixedLabel?.trim() ? { label: p.fixedLabel.trim() } : {}) } : {}) })),   // (S44T, row 310) the fixed row's own word · (wave C — item 1) each stage per grade
    memberSignature: prepared.signature,   // (pending modules S03) only a signature its member allowed on the quotes they prepare · (S04) as kept when it went out
    clientSignature: r.quote.status === 'Signed' ? { name: r.signer?.trim() || r.lead.name } : null,
    countersign: r.countersign ?? null,   // (UAT round 2026-11-01, rows 621 · 623)
    grades: offer ? { names: offer.names, noun: offer.noun, picked, pickedBy: r.quote.gradePickedBy ?? null } : null,   // (UAT round 2026-11-01, wave C — item 1)
  }
}

/* ── the sample quote (a 4-room HDB, in the shape of the studios' own quotes) ──
   (Dane UAT 2026-10-01, g-sample-content) The sample carries what the Items block's options act on, so each one shows on the canvas:
   its lines sit in one section per trade (the quote's own sections), two sections write a note of their own, two lines carry a photo,
   and one line is hidden from the client (no price, so every sum on the page still adds up). */
let n = 0
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const line = (category: string, room: string, name: string, qty: number, unit: string | null, cost: number, markup: number, description: string | null = null, extra: Partial<DocItem> = {}): DocItem => {
  n += 1
  return { id: `s${n}`, parentId: `sg-${slug(category)}`, kind: 'item', position: n, name, description, qty, unit, costMinor: Math.round(cost * 100), markupMinor: Math.round(markup * 100), discountPct: 0, gstPct: 9, room, category, section: null, visibility: 'visible', status: 'Pending', thumb: null, icon: null, optional: false, printAs: null, printAsText: null, highlight: null, noNumber: false, descriptionHtml: null, printOneLine: false, rebateMinor: 0, ...extra }
}
/** A section of the sample — one per trade, named as the trade, so a template that groups by trade finds its note. */
const section = (name: string, note: string | null = null): DocItem => {
  n += 1
  return { id: `sg-${slug(name)}`, parentId: null, kind: 'group', position: n, name, description: note, qty: 1, unit: null, costMinor: 0, markupMinor: 0, discountPct: 0, gstPct: 9, room: null, category: name, section: null, visibility: 'visible', status: 'Pending', thumb: null, icon: null, optional: false, printAs: null, printAsText: null, highlight: null, noNumber: false, descriptionHtml: null, printOneLine: false, rebateMinor: 0 }
}
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d)
export const SAMPLE_DATA: DocData = {
  quote: {
    number: 'OM-10042', title: '4-Room HDB renovation — Tampines', version: 1, date: D(2026, 9, 17), validUntil: D(2026, 10, 17), projectRef: 'HDB/20260917/003', customerId: 'C-0417', nric: 'S8888888A',
    propertyType: '4-room HDB', siteAddress: 'Blk 512 Tampines Central 1 #08-123, Singapore 520512', gstEnabled: true, gstRate: 9, additionalDiscountMode: 'pct', additionalDiscountValue: 0, discounts: [], issuingEntity: null,
    /* {validity_days} prints the template's own validity (New quotes › Valid for), so the sample's words never disagree with its date */
    termsHtml: '<p>This quotation is valid for {validity_days} days from the date above.</p><p>Works commence within two weeks of the deposit. The timeline is 8 to 10 weeks, subject to HDB permit approval.</p><p>Variations are quoted and agreed in writing before work begins. All prices are in Singapore dollars.</p><p>Carpentry comes with soft-closing hinges and drawer runners, ABS trimming and internal coloured PVC. Tile selection up to S$3.50 per sq ft.</p><p>Any default in payment will result in a stop of work. Please make payment to Demo Studio Pte Ltd by bank transfer or PayNow (UEN 201234567M).</p>',
    notesHtml: '<p>Electrical and air-conditioning works are quoted by the respective vendors after the site inspection.</p><p>All hacking works are subject to HDB approval and exclude any Professional Engineer fees.</p>', status: 'Draft',
  },
  client: { name: 'Mr & Mrs Tan', salutation: 'Mr & Mrs Tan', phone: '+65 9123 4567', email: 'tan.family@example.sg', company: '', uen: '' },
  studio: DEMO_STUDIO,
  preparedBy: { name: 'Dane', phone: '+65 9236 1929', role: 'Principal Designer', email: 'dane@demostudio.sg', team: ['Dane'] },
  items: [
    section('Hacking Works', 'All hacking is subject to HDB approval. Debris is cleared from site daily.'),
    line('Hacking Works', 'Living & Dining', 'Supply labour and tools to dismantle and remove existing laminate flooring and skirting', 1, 'Lot', 0, 0, 'Subject to HDB approval'),
    line('Hacking Works', 'Kitchen', 'Hack and remove existing floor and wall tiles, top and bottom cabinets', 1, 'Lot', 0, 0),
    line('Hacking Works', 'Common Bathroom', 'Dismantle existing sanitary wares and fittings; hack wall and floor tiles', 1, 'Lot', 0, 0),
    line('Hacking Works', 'Whole unit', 'Haulage and disposal of debris to an approved dumping site', 1, 'Lot', 2600, 900),
    section('Masonry Works'),
    line('Masonry Works', 'Kitchen', 'Apply cement plaster and skim coat to hacked kitchen wall', 280, 'sqft', 4.5, 2, 'Prepacked drymix wall screed and easi plaster'),
    line('Masonry Works', 'Kitchen', 'Lay R10 slip-resistant homogeneous floor tiles with skirting', 140, 'sqft', 11, 4, 'Tiles up to S$3.50 per sq ft, 600 × 600 mm'),
    line('Masonry Works', 'Common Bathroom', 'Apply 3-coat waterproofing membrane with upturn', 1, 'Lot', 180, 70),
    line('Masonry Works', 'Common Bathroom', 'Lay full-height homogeneous wall tiles', 240, 'sqft', 9, 3.5),
    line('Masonry Works', 'Common Bathroom', 'Construct bathroom entrance kerb and shower drop', 1, 'Lot', 190, 80),
    section('Carpentry Works', 'Carpentry in 18 mm plywood with laminate finish, internal coloured PVC and soft-closing hinges.'),
    line('Carpentry Works', 'Kitchen', 'Design, fabricate and install kitchen top-hung cabinet with soft-closing doors', 18.5, 'ft run', 105, 45, 'Includes a 2-tier stainless steel dish rack and bottom-row LED light', { thumb: '/uat-files/kitchen-moodboard.jpg' }),
    line('Carpentry Works', 'Kitchen', 'Design, fabricate and install kitchen bottom cabinet with drawer units and cutlery tray', 12, 'ft run', 110, 40),
    line('Carpentry Works', 'Master Bedroom', 'Design, fabricate and install full-height casement wardrobe, handleless, with rounded corners', 12.5, 'ft run', 250, 100, 'Internal coloured PVC, soft-closing hinges'),
    line('Carpentry Works', 'Living & Dining', 'Design, fabricate and install TV console with fluted panel and concealed LED strip', 11, 'ft run', 120, 48, null, { thumb: '/uat-files/fluted-panel.jpg' }),
    section('Plumbing Works'),
    line('Plumbing Works', 'Kitchen', 'Install concealed copper piping for kitchen sink and washing machine (cold water only)', 1, 'Lot', 650, 250),
    line('Plumbing Works', 'Common Bathroom', 'Install concealed copper piping for WC, bidet, basin tap and shower mixer', 1, 'Lot', 1300, 500),
    line('Plumbing Works', 'Common Bathroom', 'Supply labour to install storage water heater, shower mixer, basin and WC', 1, 'Lot', 0, 0, 'Sanitary wares supplied by the client'),
    section('Painting Works'),
    line('Painting Works', 'Whole unit', 'Paint internal walls of the entire unit with Brightcoat Vinyl Matt 5000, ceilings in Brightcoat Ceiling White', 1, 'Lot', 1300, 500, 'Four colours; two rounds, before carpentry and before handover'),
    section('Miscellaneous Works'),
    line('Miscellaneous Works', 'Whole unit', 'Provision of corrugated paper protection to flooring and door frames during works', 1, 'Lot', 320, 130),
    line('Miscellaneous Works', 'Whole unit', 'Chemical washing and general cleaning upon completion (two rounds)', 1, 'Lot', 360, 140),
    line('Miscellaneous Works', 'Whole unit', 'HDB renovation permit application (excluding P.E. endorsement)', 1, 'Lot', 0, 0),
    line('Miscellaneous Works', 'Whole unit', 'Site coordination between trades by the project designer', 1, 'Lot', 0, 0, null, { visibility: 'hidden' }),   // hidden from the client: what "Items hidden from the client" acts on
    section('Optional Works'),
    line('Optional Works', 'Living & Dining', 'Apply limewash paint to the TV feature wall and master bedhead wall', 140, 'sqft', 6, 2.5, null, { optional: true }),
    line('Optional Works', 'Whole unit', 'Cement screed and self-levelling compound before vinyl flooring (subject to site condition)', 320, 'sqft', 4.5, 2, null, { optional: true }),
  ],
  payments: [],
  memberSignature: { kind: 'type', name: 'Dane', data: null },
  clientSignature: null, client2: null,
}
/** A quote's lines without its sections — "Preview with: Sample quote · 26 lines". */
export const lineCount = (d: DocData) => d.items.filter((i) => i.kind === 'item').length

/* ── what a NEW quote from the template starts with (Dane UAT 3.30, b-newquotes) ──
   The template editor draws its sample (or empty) quote with the New quotes choices laid over it — the payment split priced on the
   quote's total, the GST switch, Valid until = the quote's date + the days, the chosen Terms and Notes — the way createQuote
   (app/leads/quotes-actions.ts) starts a quote from them. A real quote picked in "Preview with" keeps its own records. */
export type NewQuoteLibrary = { splits: PaymentSplit[]; texts: { id: string; kind: string; body: string }[] }
/** The schedule a split gives this quote: the deposit on approval, the rest estimated from the quote's date (no dates without one). */
function scheduleFor(d: DocData, key: string | null, splits: PaymentSplit[]): DocPayment[] {
  const date = d.quote.date
  const rows = date ? presetRows(key ?? DEFAULT_SPLIT_ID, scheduleAnchors({ estimatedStart: null, quoteCreated: date, propertyType: d.quote.propertyType }), splits)
    : presetRows(key ?? DEFAULT_SPLIT_ID, { start: new Date(0), weeks: 0 }, splits).map((r) => ({ ...r, dueAt: null }))
  const amounts = paymentAmounts(rows, docTotals(d).totalMinor)
  const amounts2 = docOffersTwo(d) ? paymentAmounts(rows, docTotalsOf(d, 2).totalMinor) : null   // (wave C — item 1) each stage per grade, the shares shared
  return rows.map((r, i) => ({ name: r.name, description: r.description, pct: r.pct, amountMinor: amounts[i] ?? 0, ...(amounts2 ? { amount2Minor: amounts2[i] ?? 0 } : {}), due: dueLabel(r.dueKind, r.dueAt),
    ...(i === 0 && r.fixedMinor ? { fixed: true, ...(r.fixedLabel?.trim() ? { label: r.fixedLabel.trim() } : {}) } : {}) }))   // (pending calls 2026-11-03, card p1-c7) a split's fee first prints as the quote's does
}
export function withNewQuoteDefaults(base: DocData, d: TemplateDefaults, lib: NewQuoteLibrary): DocData {
  const tokens = { client: base.client.name, studio: base.studio.name, studioPhone: base.studio.phone, member: base.preparedBy.name }
  /* a text gone from its library reads as None (REG-581): the quote keeps the words written on it */
  const text = (id: string | null, kind: 'terms' | 'notes', own: string) => { const t = id ? lib.texts.find((x) => x.id === id && x.kind === kind) : null; return t ? resolveTokens(t.body, tokens) : own }
  const date = base.quote.date
  const next: DocData = { ...base, quote: {
    ...base.quote,
    gstEnabled: d.gstEnabled && base.studio.gstRegistered !== false,   // (REG-645) a studio not registered for GST starts quotes without it
    validUntil: date ? new Date(date.getTime() + d.validityDays * 86_400_000) : base.quote.validUntil,
    termsHtml: text(d.termsTemplateId, 'terms', base.quote.termsHtml), notesHtml: text(d.notesTemplateId, 'notes', base.quote.notesHtml),
  } }
  return { ...next, payments: scheduleFor(next, d.paymentPreset, lib.splits.length ? lib.splits : PRESET_SPLITS) }
}
/** The sample with the studio's details. A section's own note gives way to the studio's note for that trade (REG-617, Settings ›
    Quotes & pricing › Trades), so the canvas shows the studio's own words wherever it has written some. */
export function sampleFor(studio: StudioDetails, preparer?: { name: string; role: string; phone: string | null; email: string | null } | null, /** (wave C — item 1) Settings › Quotes & pricing › Two grades */ twoGrades?: TwoGradesRule | null): DocData {
  const notes = studio.tradeNotes ?? {}
  /* (pending modules S31) another studio's sample is its own: the payment sentence names it (never the demo's company and UEN) and the
     sample is prepared by the member looking at it — else by the studio itself. The demo's sample stays exactly as drawn. */
  const own = studio.name !== DEMO_STUDIO.name
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const pay = `Please make payment to ${esc(studio.name)} by bank transfer or PayNow${studio.uen.trim() ? ` (UEN ${esc(studio.uen.trim())})` : ''}.`
  const quote = own ? { ...SAMPLE_DATA.quote, termsHtml: SAMPLE_DATA.quote.termsHtml.replace(DEMO_PAY_LINE, pay) } : SAMPLE_DATA.quote
  const who = preparer ?? { name: studio.name, role: '', phone: studio.phone, email: studio.email }
  const preparedBy = own ? { name: who.name, role: who.role, phone: who.phone ?? '', email: who.email ?? '', team: [who.name] } : SAMPLE_DATA.preparedBy
  const out: DocData = { ...SAMPLE_DATA, quote, preparedBy, studio, items: SAMPLE_DATA.items.map((i) => (i.kind === 'group' && notes[i.name.trim().toLowerCase()] ? { ...i, description: null } : i)) }
  return twoGrades?.on ? sampleInTwoGrades(out, twoGrades) : out
}
/**
 * (UAT round 2026-11-01, wave C — item 1: "the template editor shows the two-column form on its sample") While the studio's Two grades rule is on,
 * the sample offers its two grades — the rule's names and noun — on the sample's trade the rule names (its Carpentry Works for a rule on
 * Carpentry), else on its Carpentry Works: each of those lines' second grade a tenth dearer in cost and price, to the dollar (a sample's
 * figures, never a quote's). The schedule's second amounts follow (`scheduleFor`).
 */
function sampleInTwoGrades(d: DocData, rule: TwoGradesRule): DocData {
  const keys = rule.trades.map(tradeKey).filter(Boolean)
  const cats = [...new Set(d.items.filter((i) => i.kind === 'item' && i.category).map((i) => i.category!))]
  const hit = cats.filter((c) => keys.some((k) => tradeKey(c) === k || tradeKey(c).includes(k)))
  const graded = new Set(hit.length ? hit : cats.filter((c) => /carpentry/i.test(c)))
  const dollar = (minor: number) => Math.round((minor * 1.1) / 100) * 100
  const items = d.items.map((i) => (i.kind === 'item' && i.category && graded.has(i.category) && !i.optional && (i.costMinor || i.markupMinor) ? { ...i, g2: { costMinor: dollar(i.costMinor), markupMinor: dollar(i.costMinor + i.markupMinor) - dollar(i.costMinor) } } : i))
  const next: DocData = { ...d, items, grades: { names: [...rule.names] as [string, string], noun: rule.noun, picked: null } }
  return { ...next, payments: scheduleFor(next, DEFAULT_SPLIT_ID, PRESET_SPLITS) }
}
/** The demo sample's payment sentence — another studio's sample says its own (sampleFor). */
const DEMO_PAY_LINE = 'Please make payment to Demo Studio Pte Ltd by bank transfer or PayNow (UEN 201234567M).'
SAMPLE_DATA.payments = scheduleFor(SAMPLE_DATA, DEFAULT_SPLIT_ID, PRESET_SPLITS)   // the studio default, 10/30/30/30 — the editor lays the template's own split over it

/** A quote with nothing on it yet — every field empty, the table bare — for checking a layout's chrome. */
export const EMPTY_DATA: DocData = {
  quote: { number: '', title: '', version: 1, date: null, validUntil: null, projectRef: '', customerId: '', nric: '', propertyType: '', siteAddress: '', gstEnabled: true, gstRate: 9, additionalDiscountMode: 'pct', additionalDiscountValue: 0, discounts: [], termsHtml: '', notesHtml: '', status: 'Draft', issuingEntity: null },
  client: { name: '', salutation: '', phone: '', email: '' },
  studio: DEMO_STUDIO,
  preparedBy: { name: '', phone: '', role: '', email: '' },
  items: [], payments: [], memberSignature: null, clientSignature: null, client2: null,
}
