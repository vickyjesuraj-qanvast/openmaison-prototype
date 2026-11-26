/**
 * Fields a template's text can carry — `{client_name}`, `{quote_number}`, `{page}` … — and what each resolves to on a quote
 * (REG-486, the Claude Design's field chips). Client-safe.
 */
import { displayDate, displayDateFull, displayDateFullWeekday, displayTime, wallOf } from '@/lib/format'
import { money2 } from '@/lib/quotes/math'
import { docEntity, docLetterhead, docOffersTwo, docTotalsOf, printNric, type DocData, type DocTotals } from './data'
import { SOCIAL_KEYS, type DateFormat } from './model'

export const FIELD_GROUPS: { label: string; fields: { key: string; label: string }[] }[] = [
  { label: 'Client', fields: [
    { key: 'client_name', label: 'Client name' }, { key: 'client_salutation', label: 'Salutation' }, { key: 'client_phone', label: 'Client phone' }, { key: 'client_email', label: 'Client email' },
    { key: 'site_address', label: 'Site address' }, { key: 'property_type', label: 'Property type' }, { key: 'nric', label: 'NRIC' }, { key: 'customer_id', label: 'Customer ID' },
    { key: 'client_company', label: 'Company' }, { key: 'client_uen', label: 'Company UEN' },   // (pending modules S05 — testers' L-3) a commercial client's
    { key: 'client_2_name', label: 'Second client' }, { key: 'client_2_nric', label: 'Second client NRIC' },
  ] },
  { label: 'Quote', fields: [
    { key: 'quote_number', label: 'Quote number' }, { key: 'quote_title', label: 'Quote title' }, { key: 'version', label: 'Version' }, { key: 'date', label: 'Date' }, { key: 'valid_until', label: 'Valid until' },
    { key: 'validity_days', label: 'Validity (days)' }, { key: 'project_ref', label: 'Project ref' },
    { key: 'remarks', label: 'Remarks' }, { key: 'signed_date', label: 'Signed date' },   // (S44T — UAT rows 321 · 331) General Info's Remarks; the day the client signed (empty until then)
    /* (UAT round 2026-11-01 — row 556, Style ID's "On this ___ day of ___ year ___") the signed date's parts, empty until the client signs or confirms */
    { key: 'signed_day', label: 'Signed day' }, { key: 'signed_month', label: 'Signed month' }, { key: 'signed_year', label: 'Signed year' },
    /* (UAT round 2026-11-01, rows 621 · 623) the studio's countersign — who and the day, empty until it countersigns (as {signed_date} for the client) */
    { key: 'countersigned_date', label: 'Countersigned date' }, { key: 'countersigned_by', label: 'Countersigned by' },
    /* (S44G — a bug fix) the five money fields are back in Insert a field: the comment above had run on over them, so the menu (and
       FIELD_LABEL) lost Item count · Subtotal · GST amount · GST rate · Grand total */
    { key: 'item_count', label: 'Item count' }, { key: 'subtotal', label: 'Subtotal' }, { key: 'gst_amount', label: 'GST amount' }, { key: 'gst_rate', label: 'GST rate' }, { key: 'total', label: 'Grand total' },
  ] },
  { label: 'Studio', fields: [
    { key: 'studio_name', label: 'Studio name' }, { key: 'studio_address', label: 'Address' }, { key: 'studio_phone', label: 'Phone' }, { key: 'studio_fax', label: 'Fax' }, { key: 'studio_email', label: 'Email' },
    { key: 'studio_website', label: 'Website' }, { key: 'studio_uen', label: 'UEN / Co. Reg. No.' }, { key: 'studio_gst', label: 'GST Reg. No.' }, { key: 'studio_licence', label: 'HDB licence' },
    { key: 'studio_tagline', label: 'Tagline' }, { key: 'studio_social', label: 'Social links' },
    { key: 'studio_footer', label: 'Footer line' },   // (pending modules S11) the issuing entity's footer line (Company › Profile › More details)
  ] },
  { label: 'Bank', fields: [{ key: 'bank_name', label: 'Bank' }, { key: 'bank_account_name', label: 'Account name' }, { key: 'bank_account', label: 'Account number' }, { key: 'bank_swift', label: 'SWIFT' }, { key: 'paynow', label: 'PayNow' }] },
  { label: 'People', fields: [{ key: 'prepared_by', label: 'Prepared by' }, { key: 'prepared_by_phone', label: 'Prepared by · phone' }, { key: 'prepared_by_role', label: 'Prepared by · role' }, { key: 'prepared_by_email', label: 'Prepared by · email' }] },
  { label: 'Page', fields: [{ key: 'page', label: 'Page number' }, { key: 'pages', label: 'Page count' }] },
]
export const FIELD_LABEL: Record<string, string> = Object.fromEntries(FIELD_GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.label])))

/** (REG-592) A date as the template's page says it prints — the quote's date, Valid until, the signed and countersigned dates and the
    revisions' days alike. (pending calls 2026-11-03 — card v1x-date-zero) `longPad`: "07 September 2026", the day in two digits. */
export function docDate(x: Date, dateFormat: DateFormat = 'short'): string {
  if (dateFormat === 'weekday') return displayDateFullWeekday(x)
  if (dateFormat === 'long') return displayDateFull(x)
  if (dateFormat === 'longPad') { const s = displayDateFull(x); return wallOf(x).day < 10 ? `0${s}` : s }   // (Vicky's fixes 2026-11-26 — one clock)
  return displayDate(x)
}

export type PageInfo = { page: number; pages: number }

/** Every field's value on this quote; `{page}` and `{pages}` come from the page being drawn. */
export function fieldValues(d: DocData, t: DocTotals, page: PageInfo = { page: 1, pages: 1 }, dateFormat: DateFormat = 'short'): Record<string, string> {
  const salutation = d.client.salutation || (d.client.name ? d.client.name.split(' ')[0] ?? '' : '')
  const gstRate = d.quote.gstEnabled ? `${d.quote.gstRate}%` : ''
  const bank = docEntity(d)
  const head = docLetterhead(d)   // (REG-618, parity Q-26) the quote's issuing entity's letterhead
  // (REG-618, parity Q-20) The networks as typed, joined; the old one-line field while none is filled.
  const social = SOCIAL_KEYS.filter((k) => k !== 'website').map((k) => d.studio.socials?.[k]).filter((v): v is string => !!v).join(' · ') || d.studio.social   // the website has its own {studio_website}
  // (REG-618, parity Q-25) Settings › Quotes › Prepared by: the member, every member on the lead, or the studio.
  const mode = d.studio.preparedByMode ?? 'member'
  const preparedName = mode === 'studio' ? head.name : mode === 'team' && d.preparedBy.team?.length ? d.preparedBy.team.join(' · ') : d.preparedBy.name
  const fmtDate = (x: Date) => docDate(x, dateFormat)   // (REG-592) · (pending calls 2026-11-03, v1x-date-zero) one rule for every printed date
  /* (UAT round 2026-11-01, wave C — item 1) a money field while two grades are offered: both grades' figures, each named — the paper never prints one
     grade's total as if it were the quote's; once chosen, the chosen one's (the document already is that grade) */
  const t2 = docOffersTwo(d) && d.grades ? docTotalsOf(d, 2) : null
  const both = (f: (x: DocTotals) => number) => (t2 && d.grades ? `${d.grades.names[0]} ${money2(f(t))} · ${d.grades.names[1]} ${money2(f(t2))}` : money2(f(t)))
  return {
    /* (REG-588) With a second client, {client_name} prints both — "Mr Tan & Mrs Tan" — and {nric} both numbers; the second stands alone under its own fields. */
    client_name: d.client2 ? `${d.client.name} & ${d.client2.name}` : d.client.name, client_salutation: salutation, client_phone: d.client.phone, client_email: d.client.email,
    /* (UAT round 2026-11-01 — row 537) an NRIC prints masked, "SXXXX567D" — "SXXXX" when none is on file (a second client's only when there is one) */
    site_address: d.quote.siteAddress, property_type: d.quote.propertyType, nric: d.client2?.nric ? [printNric(d.quote.nric), printNric(d.client2.nric)].join(' / ') : printNric(d.quote.nric), customer_id: d.quote.customerId,
    client_2_name: d.client2?.name ?? '', client_2_nric: d.client2 ? printNric(d.client2.nric) : '',
    client_company: d.client.company ?? '', client_uen: d.client.uen ?? '',   // (pending modules S05)
    quote_number: d.quote.number, quote_title: d.quote.title, version: `v${d.quote.version}`, date: d.quote.date ? fmtDate(d.quote.date) : '', valid_until: d.quote.validUntil ? fmtDate(d.quote.validUntil) : '',
    remarks: d.quote.remarks ?? '', signed_date: d.quote.signedAt ? fmtDate(d.quote.signedAt) : '',   // (S44T — rows 321 · 331)
    ...signedParts(d.quote.signedAt ?? null),   // (UAT round 2026-11-01 — row 556)
    countersigned_date: d.countersign?.state === 'done' ? fmtDate(new Date(d.countersign.at)) : '', countersigned_by: d.countersign?.state === 'done' ? d.countersign.name : '',   // (rows 621 · 623)
    validity_days: d.quote.validUntil && d.quote.date ? String(Math.max(0, Math.round((d.quote.validUntil.getTime() - d.quote.date.getTime()) / 86_400_000))) : '', project_ref: d.quote.projectRef,
    item_count: String(t.itemCount), subtotal: both((x) => x.subtotalMinor), gst_amount: both((x) => x.gstMinor), gst_rate: gstRate, total: both((x) => x.totalMinor),   // (UAT round 2026-11-01, wave C — item 1) "E1 S$… · E0 S$…" while the client chooses
    /* (pending modules S11 — card held:quote-templates) a quote raised under another issuing entity prints that entity's contacts, tagline and
       footer line wherever the template names the studio's, each falling back to the studio's — as its invoices do */
    studio_name: head.name, studio_address: head.address, studio_phone: head.phone, studio_fax: d.studio.fax, studio_email: head.email, studio_website: head.website,
    studio_uen: head.uen, studio_gst: head.gstReg, studio_licence: d.studio.licence, studio_tagline: head.tagline, studio_social: social, studio_footer: head.footer,
    bank_name: bank?.bankName ?? '', bank_account_name: bank?.accountName ?? '', bank_account: bank?.accountNo ?? '', bank_swift: bank?.swift ?? '', paynow: bank?.payNow ?? '',
    prepared_by: preparedName, prepared_by_phone: d.preparedBy.phone, prepared_by_role: mode === 'member' ? d.preparedBy.role : '', prepared_by_email: mode === 'studio' ? head.email : d.preparedBy.email,
    page: String(page.page), pages: String(page.pages),
    /* (Projects round 5) not a field a studio types — it tells `resolveFields` the document is a variation order */
    ...(d.quote.kind === 'variation' ? { [DOC_KIND]: 'variation', [DOC_OF]: d.quote.variationOf ?? '' } : {}),
  }
}

const ORDINAL = (n: number) => { const t = n % 100; return `${n}${t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}` }
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** (UAT round 2026-11-01 — row 556) The signed date's parts for a sentence the studio writes round them — "On this {signed_day} day of
    {signed_month} year {signed_year}" → "On this 21st day of October year 2026"; empty until the client signs or confirms. */
export function signedParts(at: Date | null): { signed_day: string; signed_month: string; signed_year: string } {
  const w = at ? wallOf(at) : null   // (Vicky's fixes 2026-11-26 — one clock) the day it was signed in Singapore
  return w ? { signed_day: ORDINAL(w.day), signed_month: MONTH_NAMES[w.month] ?? '', signed_year: String(w.year) } : { signed_day: '', signed_month: '', signed_year: '' }
}
/** (UAT round 2026-11-01 — rows 558 · 620) The line under the client's signature once they said yes: "Signed 21 Oct ’26 · 3:42 PM" (the date as
    the page prints dates), or "Confirmed …" for a quote they confirmed; null before. */
export function signedAtLine(d: Pick<DocData, 'quote'>, values: Record<string, string>): string | null {
  const at = d.quote.signedAt
  if (!at || !d.quote.signedHow) return null
  return `${d.quote.signedHow === 'confirmed' ? 'Confirmed' : 'Signed'} ${values.signed_date || displayDate(at)} · ${displayTime(at)}`
}

const TOKEN = /\{([a-z_]+)\}/g
/** (Projects round 5, F-06) The values' mark that the document is a variation order — a key no template can type (it has a space). */
const DOC_KIND = 'doc kind'
/** (fix-D, D-08) The contract a variation order changes — a key no template can type. */
const DOC_OF = 'doc of'
/** A variation order prints through the quote's template: the template's own words "Quotation" and "Quote" read "Variation order" in the
    case they are written in ("QUOTATION" · "Quotation No:" · "quote"). Only the template's text — never a field's value. */
const caseLike = (word: string, as: string) => (word === word.toUpperCase() ? as.toUpperCase() : word[0] === word[0]!.toUpperCase() ? as[0]!.toUpperCase() + as.slice(1) : as)
export const asVariation = (text: string) => text.replace(/\b(quotation|quote)\b/gi, (w) => caseLike(w, 'variation order'))
  /* (fix-D, D-08 · G-12) the contract's subject line ("CONTRACT FOR RENOVATION … WORKS") becomes the order's to that contract */
  .replace(/\bcontract for\b/gi, (w) => caseLike(w, 'variation order to the contract for'))
/** Whether the values print a variation order. */
export const isVariationDoc = (values: Record<string, string>) => values[DOC_KIND] === 'variation'
/** (fix-D, D-08 · G-12) A variation order's title, in the case the template's heading is written in: the document says what it is — "Variation
    order VO-1 — to contract OM-10009" — where the template's heading said "Sales Contract", "QUOTATION" or the quote's title. */
export function variationHeading(written: string, values: Record<string, string>): string {
  const of = values[DOC_OF]
  const title = `Variation order ${values.quote_number ?? ''}${of ? ` to quotation ${of}` : ''}`   // (the calm UI build 2026-10-27, W-421) OM-10009 is the quote's number
  return written.trim() && written === written.toUpperCase() && /[A-Z]/.test(written) ? title.toUpperCase() : title
}
/** (fix-D, D-08) A totals line's words on a variation order: its total is the change to the contract, its subtotal the change before GST. */
export function variationTotalsLabel(key: string, label: string, values: Record<string, string>): string {
  if (!isVariationDoc(values)) return label
  const as = key === 'total' ? 'Change to the contract' : key === 'subtotal' ? 'Change before GST' : null
  if (!as) return label
  const colon = /:\s*$/.test(label) ? ':' : ''
  const bare = label.replace(/:\s*$/, '')
  return `${bare && bare === bare.toUpperCase() && /[A-Z]/.test(bare) ? as.toUpperCase() : as}${colon}`
}
/** "{client_name}" → the value; an unknown key stays as typed so the studio sees the typo. */
export function resolveFields(text: string, values: Record<string, string>): string {
  return resolveFieldsOnly(values[DOC_KIND] === 'variation' ? asVariation(text) : text, values)
}
/** The fields alone — for a body the studio wrote itself (T&Cs, notes, a line's description), which keeps its own words on a variation order. */
export function resolveFieldsOnly(text: string, values: Record<string, string>): string {
  return text.replace(TOKEN, (m, key: string) => (key in values ? values[key]! : m))
}
/** True when the text is nothing but fields that all resolved to nothing — a "Hide if empty" element goes. */
export function isEmptyResolved(text: string, values: Record<string, string>): boolean {
  return resolveFields(text, values).replace(/[\s·,:/-]+/g, '') === '' && new RegExp(TOKEN.source).test(text)
}
