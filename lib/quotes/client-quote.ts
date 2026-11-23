import 'server-only'   // libSQL never reaches the browser
import { and, eq, inArray, isNull, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadFiles, quotes } from '@/lib/db/schema'
import { fallbackDesign, type QuotePreviewData } from '@/lib/templates/queries'
import { docEntity, docInGrade, docOffersTwo, docTotals, type DocData, type DocItem } from '@/lib/templates/data'
import { optionalFigureIds, pricedLineIds, printSums } from '@/lib/templates/item-sections'   // (S44F — NB-03) · (Cut 9) the Optional figure
import { sectionPicturesOn, type BrandKit, type TemplateDesign } from '@/lib/templates/model'
import type { ClientView } from '@/lib/templates/client-view'
import { isConfirmKey } from './confirm'
import { cleanRichHtml, sanitizeRichHtml } from '@/lib/rich-html'   // (S44Q, triage §12.1)
import { clientFileAddress, studioFileId } from '@/lib/leads/file-share'   // (the bug-hunt 2026-11-21, R3-5)

/*
 * (pending modules S04 — card held:quotes; S02's and S03's notes) What a client link sends the client's browser about a quote: the print's
 * own fields and nothing of the studio's. Every client page that shows a quote reads through here — the confirmation link (`/confirm/<token>`),
 * the quote an agreement signs (`/sign/<token>/quote`) and the view-only link (`/quote/<token>`). Before S04 the first two sent the studio's
 * whole preview: each line's cost and mark-up apart, its rebate, vendor, website link, price-book id and stamps, the quote's and the lead's
 * ids, every published template's design, the readiness check.
 */

/** The quote as a client link shows it. No id: the page acts through its own link's token. */
export type ClientQuote = {
  quote: { number: string; title: string; status: string; version: number; confirmedAt: number | null; confirmedBy: string | null; kind: string }
  data: DocData
  design: TemplateDesign
  brand: BrandKit
  view: ClientView
}

/**
 * The document data as the client's browser gets it. A line arrives as the print reads it (`DocItem`): its price as one figure (cost and
 * mark-up folded into the cost — `unitPriceMinor` = cost + mark-up, all the print and the totals read), no rebate, none of the row's own record
 * (its quote's id, the vendor, the website link, the price book's id, the client's earlier pick, the stamps). A line the print never shows
 * (hidden from the client, while the client view doesn't list hidden lines without prices) keeps only what the totals need — no name, no words,
 * no picture. Of the studio's entities only the one the quote prints keeps its bank details; the studio's own stays first, for the letterhead.
 */
/*
 * (S44F — NB-03, 1.0 `quotes/port` 4a805a184: what the client view hides never leaves the server) …and a line's price reaches the browser only
 * when the print shows it: with *One amount per section* or *The total only* no line carries a price, nor does a line hidden from the client,
 * shown without a price, printed as a word (FOC · Inclusive …), folded into a section printed as one line, declined or not printed at all. The
 * totals, the section sums and the folded sums the page prints come worked out (`sums` — `docTotals` reads them; never cost or margin), from the
 * same `sections()` the print draws with.
 */
export function clientSafe(doc: DocData, view: ClientView, design: TemplateDesign, pictures: ReadonlyMap<string, string> = new Map()): DocData {
  /* (the bug-hunt 2026-11-21, R3-5) a picture from the lead's files at the address a signed-out client opens (`clientPicturesOf`) */
  const picture = (t: string | null | undefined) => (t ? pictures.get(t) ?? t : null)
  const unseen = (i: DocItem) => i.visibility === 'hidden' && view.hiddenItems !== 'no-price'
  const t = docTotals({ ...doc, sums: undefined })
  /* (UAT round 2026-11-01, wave C — item 1) two grades offered: the second grade's totals and sums too, worked out here — never its cost */
  const two = docOffersTwo(doc)
  const doc2 = two ? docInGrade({ ...doc, sums: undefined }, 2) : null
  const t2 = doc2 ? docTotals(doc2) : null
  const sums: NonNullable<DocData['sums']> = { totals: { ...t, costMinor: 0, marginMinor: 0, marginPct: 0 }, print: printSums(design, doc, view),
    ...(doc2 && t2 ? { totals2: { ...t2, costMinor: 0, marginMinor: 0, marginPct: 0 }, print2: printSums(design, doc2, view) } : {}) }
  const priced = pricedLineIds(design, doc, view)
  const figures = optionalFigureIds(design, doc, view)   // (Cut 9 — 1.0's 84c2e2ca6) a client-facing figure, only where the print shows it
  /* (UAT round 2026-11-01, QP1 — row 518) a line's photo reaches the client's page only while the print shows photos */
  const photosPrint = view.photos && design.blocks.some((x) => x.kind === 'items' && !x.hidden && x.photos)
  /* (Urban Home's sheet 2026-11-21 — UHD-154) a section's picture reaches it only while the print shows section pictures — (the bug-hunt
     2026-11-21, R3-5) and both, a picture from the lead's files, at an address a signed-out client opens (`pictures`, the file's share link) */
  const picturesPrint = design.blocks.some((x) => x.kind === 'items' && !x.hidden && sectionPicturesOn(x))
  const noMoney = <T extends { unitPriceMinor: number; totalMinor: number; optionalMinor?: number | null; g2?: { unitPriceMinor: number; totalMinor: number } }>(w: T | undefined, keep: boolean, figure = false): T | undefined => {
    if (!w) return w
    const out = keep ? w : { ...w, unitPriceMinor: 0, totalMinor: 0, ...(w.g2 ? { g2: { unitPriceMinor: 0, totalMinor: 0 } } : {}) }   // (wave C — item 1) its second grade's old figures too
    if (figure || out.optionalMinor === undefined) return out
    const { optionalMinor: _o, ...rest } = out   // (Cut 9) an old Optional figure leaves only where the print strikes it
    return rest as T
  }
  const printed = docEntity(doc)
  const entities = doc.studio.entities
    .filter((e, k) => k === 0 || e === printed)
    .map((e) => (e === printed ? e : { ...e, bankName: '', accountName: '', accountNo: '', payNow: '', payNowQr: null, swift: '', branch: '' }))
  return {
    ...doc,
    /* (S44Q, triage §12.1) the Terms and Notes reach the client's browser through the house allowlist, as the print draws them */
    quote: { ...doc.quote, termsHtml: sanitizeRichHtml(doc.quote.termsHtml), notesHtml: sanitizeRichHtml(doc.quote.notesHtml) },
    studio: { ...doc.studio, entities },
    /* (UAT round 2026-11-01 — item 3, REG-3913) a part never reaches a client page (the document leaves them out; this keeps it so whatever fed it) */
    items: doc.items.filter((i) => i.kind !== 'part').map((i): DocItem => {
      const hide = unseen(i)
      const keep = priced.has(i.id)   // (S44F — NB-03) its price prints
      return {
        id: i.id, parentId: i.parentId, kind: i.kind, position: i.position, name: hide ? '' : i.name, description: hide ? null : i.description, qty: i.qty, unit: hide ? null : i.unit,
        costMinor: keep ? i.costMinor + i.markupMinor : 0, markupMinor: 0, discountPct: i.discountPct, gstPct: i.gstPct, room: i.room, category: i.category, section: i.section,
        visibility: i.visibility, status: i.status, thumb: hide ? null : picture(i.kind === 'group' ? (picturesPrint && !i.parentId ? i.thumb : null) : !photosPrint ? null : i.thumb), icon: hide ? null : i.icon, rebateMinor: 0, optional: i.optional, printAs: i.printAs, printAsText: hide ? null : i.printAsText,
        highlight: i.highlight, noNumber: i.noNumber, descriptionHtml: hide ? null : cleanRichHtml(i.descriptionHtml), printOneLine: i.printOneLine,   // (S44Q) the allowlist's markup only
        ...(i.change ? { change: i.change } : {}), ...(i.was && !hide ? { was: noMoney(i.was, keep, figures.has(i.id)) } : {}),
        ...(i.history && !hide ? { history: { ...i.history, ...(i.history.first ? { first: noMoney(i.history.first, keep, figures.has(i.id)) } : {}) } } : {}),   // (S44F — NB-01) every version's marks, their old figures only where the price prints
        ...(i.pricedAfter ? { pricedAfter: true } : {}), ...(i.nameHtml && !hide ? { nameHtml: i.nameHtml } : {}),   // (S44T — calls C1 · C2) estimates stay out of the client's total; a name's emphasis prints (allowlisted at print)
        ...(i.qtyText && !hide ? { qtyText: i.qtyText } : {}),   // (UAT round 2026-11-01 — item 6a, package R6) the Client qty prints — nothing internal (the markup's rule, the supplier's GST) is copied
        ...(typeof i.optionalMinor === 'number' && !hide ? { optionalMinor: figures.has(i.id) ? i.optionalMinor : 0 } : {}),   // (Cut 9 — 1.0's 84c2e2ca6) where it prints; elsewhere only that the line holds one
        /* (the pending calls build 2026-11-03 — card p1-c1) a line's S$ discount, as the print shows it — only where its price prints */
        ...((i as { discountMode?: string | null }).discountMode === 'amount' ? { discountMode: 'amount', discountMinor: keep ? (i as { discountMinor?: number }).discountMinor ?? 0 : 0 } : {}),
        /* (item 3, row 419) a built-up line whose price prints: its total exactly as its parts make it (its price per unit is rounded for show) — never
           what they cost, how many there are or what they are */
        ...(i.parts && keep ? { parts: { costMinor: 0, totalMinor: i.parts.totalMinor, rebateMinor: 0, count: 0 } } : {}),
        /* (wave C — item 1) a graded line's second grade as its first: its price folded into the cost — only where the price prints; elsewhere only
           that it has one (the print draws its band and sums per grade from the server's), never what it costs */
        ...(two && i.g2 ? { g2: keep ? { costMinor: i.g2.costMinor + i.g2.markupMinor, markupMinor: 0, ...(i.g2.parts ? { parts: { costMinor: 0, totalMinor: i.g2.parts.totalMinor, rebateMinor: 0, count: 0 } } : {}) } : { costMinor: 0, markupMinor: 0 } } : {}),
      }
    }),
    sums,
    /* (wave C — item 1) the grades the quote offers and the one chosen — who chose only once one is */
    grades: doc.grades ? { names: doc.grades.names, noun: doc.grades.noun, picked: doc.grades.picked, pickedBy: doc.grades.picked ? doc.grades.pickedBy ?? null : null } : null,
  }
}

/** (S04 · S44F) A link opened before the client may see the quote: the page draws an empty stage — no line, milestone, word or sum of it. */
export const withoutContent = (d: DocData): DocData => ({ ...d, items: [], payments: [], sums: undefined, grades: null, quote: { ...d.quote, termsHtml: '', notesHtml: '' } })   // (wave C — item 1) nor its grades

/** (S44Q) A design whose Text blocks carry only the allowlist's markup. */
const cleanDesignText = (d: TemplateDesign): TemplateDesign => ({ ...d, blocks: d.blocks.map((b) => (b.kind === 'text' ? { ...b, html: sanitizeRichHtml(b.html) } : b)) })

/**
 * (the bug-hunt 2026-11-21, R3-5) The pictures a client's page shows from the lead's files — a section's picture, a line's photo — are studio
 * addresses (`/files/img/<id>`, behind sign-in), so a client who isn't a signed-in member got a broken picture. Each one that is a live file of
 * the quote's own lead goes out at its signed share address (lib/leads/file-share.ts, the portal's way); any other address (the demo's pictures,
 * a Price book photo, a data URL) is the client's already and stays as it is. Keyed by the stored address, for `clientSafe`.
 */
export async function clientPicturesOf(leadId: string, doc: Pick<DocData, 'items'>): Promise<ReadonlyMap<string, string>> {
  const ids = [...new Set(doc.items.map((i) => studioFileId(i.thumb)).filter((x): x is string => !!x))]
  if (!ids.length) return new Map()
  const live = new Set((await db.select({ id: leadFiles.id }).from(leadFiles).where(and(inArray(leadFiles.id, ids), eq(leadFiles.leadId, leadId), isNull(leadFiles.deletedAt)))).map((r) => r.id))
  const out = new Map<string, string>()
  for (const i of doc.items) {
    const id = studioFileId(i.thumb), to = id && live.has(id) ? clientFileAddress(i.thumb) : null
    if (to) out.set(i.thumb!, to)
  }
  return out
}

/** The studio's preview, projected for a client link. */
export async function clientQuoteOf(p: QuotePreviewData): Promise<ClientQuote> {
  const q = p.quote
  const design = p.template?.design ?? fallbackDesign()   // (S44F) one design for the sums and the page — the fallback's block ids are new each call
  return {
    quote: { number: q.number, title: q.title, status: q.status, version: q.version, confirmedAt: q.confirmedAt, confirmedBy: q.confirmedBy, kind: q.kind ?? 'quote' },
    data: clientSafe(p.data, p.view, design, await clientPicturesOf(q.leadId, p.data)),   // (R3-5)
    /* (S44Q, triage §12.1) a Text block's words through the allowlist before they leave the studio */
    design: cleanDesignText(design),
    brand: p.brand,
    view: p.view,
  }
}

/**
 * The quote a confirmation link opens: its token — or, for a quote with no token yet (a port in flight), its id. A quote that has a token is
 * never opened by its id unless its id IS its token (a quote made before S04). Deleted quotes open nothing.
 */
export async function quoteByConfirmKey(key: string): Promise<{ id: string; leadId: string; confirmToken: string | null } | null> {
  if (!isConfirmKey(key)) return null
  const [q] = await db.select({ id: quotes.id, leadId: quotes.leadId, confirmToken: quotes.confirmToken }).from(quotes)
    .where(and(isNull(quotes.deletedAt), or(eq(quotes.confirmToken, key), and(isNull(quotes.confirmToken), eq(quotes.id, key))))).limit(1)
  return q ?? null
}
