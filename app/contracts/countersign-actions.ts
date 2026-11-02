'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contracts, leadFiles, leads, members, quotes, type Contract, type Quote } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { siteConfig } from '@/lib/config'
import { deskRefusal } from '@/lib/quotes/desk'
import { canOpenLead, fetchViewer } from '@/lib/leads/visibility'
import { revalidateLead } from '@/lib/leads/queries'
import { memberSignatureOf } from '@/lib/quotes/signature'
import { parsePrepared } from '@/lib/quotes/prepared'
import { syncPreparedSnapshot } from '@/lib/quotes/prepared-server'
import { confirmPath } from '@/lib/quotes/confirm'
import { bundleSigningPath, firstName, signingPath, tokenOf } from '@/lib/contracts/model'
import { contractFolderOf } from '@/lib/contracts/files'
import { deliver } from '@/lib/notifications/delivery'
import { fetchClientMessageRules } from '@/lib/portal/client-messages-send'
import { clientTemplateFor, composeClient } from '@/lib/portal/client-messages'
import { bundleName } from '@/lib/portal/signed-tell'
import { fetchStudio } from '@/lib/settings/queries'
import { shortStudioName } from '@/lib/settings/types'
import { countersignGroup, contractPreparer, fetchCountersignRule, quotePreparer, sweepCountersignDue } from '@/lib/contracts/countersign-server'
import { countersignRule, mayCountersign, NO_SIGNATURE_RULE, NOT_WAITING_RULE, countersignedFileId } from '@/lib/contracts/countersign'

/**
 * (UAT round 2026-11-01, rows 621 · 623 — Urban Home: "they sign it and add their stamp — they want this flow to be seamless"; the proposal's
 * item 8, answer e) Countersign and send: one press adds the countersigner's saved signature, the date and time and the issuing company's stamp
 * to every paper that waits with this one (a contract and the quote it signed, a set's documents), keeps the copy in Files › Contract & VOs and
 * sends it to the client on the channels picked, through the house delivery layer.
 *
 * Recorded beside the signed copy, never in it: `countersigned_by` / `countersigned_at`, and the mark where each record keeps its studio
 * signature (a contract's `signed_studio_signature`, a quote's kept preparer). The text the client signed and its fingerprint (`document_hash`)
 * are not touched — the countersign completes the paper, not the deal (the client's signature already won the lead and may have started the
 * project). Refused, with the rule: Marketing (the editors' rule), a lead the member may not open, a member the studio's rule doesn't name, a
 * member with no saved signature, a paper that doesn't wait.
 */
export type CountersignResult = {
  /** how many papers the press countersigned */ done: number
  /** the client's first name, for the snackbar */ clientFirst: string
  /** each channel picked and what the delivery layer did with it — sent, held, not in the plan, no address … */ sent: { channel: 'whatsapp' | 'email'; status: string }[]
} | { error: string }

export async function countersignDocument(o: { kind: 'quote' | 'contract'; id: string; whatsapp?: boolean; email?: boolean }): Promise<CountersignResult> {
  const no = await deskRefusal(); if (no) return no   // (S44Z) the editors' rule — before anything is read
  const kind = o?.kind === 'contract' ? 'contract' : o?.kind === 'quote' ? 'quote' : null
  if (!kind || typeof o.id !== 'string' || !o.id) return { error: NOT_WAITING_RULE }
  await sweepCountersignDue()
  const group = await countersignGroup(kind, o.id)
  if (!group || (!group.quotes.length && !group.contracts.length)) return { error: NOT_WAITING_RULE }
  const start: Quote | Contract | undefined = kind === 'quote' ? group.quotes.find((q) => q.id === o.id) ?? group.contracts[0] : group.contracts.find((c) => c.id === o.id) ?? group.quotes[0]
  if (!start) return { error: NOT_WAITING_RULE }
  const viewer = await fetchViewer()
  if (!(await canOpenLead(viewer, start.leadId))) return { error: 'You can’t open this lead' }
  const rule = await fetchCountersignRule()
  const preparer = 'number' in start ? quotePreparer(start) : contractPreparer(start)
  if (!mayCountersign(viewer, rule, preparer)) return { error: countersignRule(rule) }
  const me = (await db.select().from(members).where(eq(members.id, viewer.id ?? await sessionMemberId())).limit(1))[0] ?? null
  const mark = memberSignatureOf(me)   // the press is the member's yes for these papers — their saved signature, drawn, typed or uploaded
  if (!me || !mark) return { error: NO_SIGNATURE_RULE }
  const now = new Date()

  /* the record: who and when — and the mark where each paper keeps its studio signature */
  for (const c of group.contracts) {
    await db.update(contracts).set({ countersignedBy: me.id, countersignedAt: now, signedStudioSignature: JSON.stringify(mark), updatedAt: now }).where(and(eq(contracts.id, c.id), isNull(contracts.countersignedAt)))
  }
  for (const q of group.quotes) {
    await syncPreparedSnapshot(q.id)   // a decided quote keeps its preparer — made now if it never went out on record
    const [cur] = await db.select({ preparedJson: quotes.preparedJson }).from(quotes).where(eq(quotes.id, q.id)).limit(1)
    const kept = parsePrepared(cur?.preparedJson ?? null)
    await db.update(quotes).set({ countersignedBy: me.id, countersignedAt: now, ...(kept ? { preparedJson: JSON.stringify({ ...kept, signature: mark }) } : {}), updatedAt: now }).where(and(eq(quotes.id, q.id), isNull(quotes.countersignedAt)))
  }

  /* the copy in Files › Contract & VOs — its paper is the document's own page (the money papers' way, until the developers' PDF renderer keeps
     the file itself, lib/services/pdf.ts); it can't be trashed while its paper stands (Files' paper rule) */
  const folder = await contractFolderOf(db, start.leadId, now, me.id)
  for (const c of group.contracts) await db.insert(leadFiles).values({ id: countersignedFileId('contract', c.id), leadId: c.leadId, kind: 'pdf', name: `${c.title} — signed and countersigned.pdf`, thumb: null, createdAt: now, parentId: folder, ownerId: me.id, sizeBytes: null, mime: 'application/pdf', updatedAt: now }).onConflictDoNothing()
  for (const q of group.quotes) await db.insert(leadFiles).values({ id: countersignedFileId('quote', q.id), leadId: q.leadId, kind: 'pdf', name: `${q.number} — signed and countersigned.pdf`, thumb: null, createdAt: now, parentId: folder, ownerId: me.id, sizeBytes: null, mime: 'application/pdf', updatedAt: now }).onConflictDoNothing()

  /* the signed copy to the client — the studio's own words for "A signature is confirmed" (Settings › Notifications › Messages to clients),
     on the channels picked, through the house delivery layer (the outbox; a real provider is the developers' setDeliveryAdapter) */
  const [lead] = await db.select({ name: leads.name, phone: leads.phone, email: leads.email }).from(leads).where(eq(leads.id, start.leadId)).limit(1)
  const firstContract = group.contracts[0] ?? null
  const clientName = (firstContract?.signedBy ?? firstContract?.recipientName ?? (group.quotes[0]?.status === 'Confirmed' ? group.quotes[0]?.confirmedBy : null))?.trim() || lead?.name || 'there'
  const phone = (firstContract?.recipientPhone ?? lead?.phone ?? '').trim() || null
  const email = lead?.email?.trim() || null
  const path = firstContract ? (firstContract.bundleId ? bundleSigningPath(firstContract.bundleId) : signingPath(tokenOf(firstContract))) : confirmPath(group.quotes[0]!.confirmToken || group.quotes[0]!.id)
  const link = `${siteConfig.url.replace(/\/$/, '')}${path}`
  const document = group.contracts.length > 1 ? bundleName(group.contracts.map((c) => c.title)) : firstContract ? firstContract.title : `${group.quotes[0]!.kind === 'variation' ? 'variation order' : 'quote'} ${group.quotes[0]!.number}`
  const [rules, studio] = await Promise.all([fetchClientMessageRules(), fetchStudio()])
  const fields = { '{client}': firstName(clientName), '{studio}': shortStudioName(studio.name), '{document}': document, '{link}': link }
  const plain = { title: `Signed: ${document}`, line: `${document} is signed by you and countersigned by ${shortStudioName(studio.name)}. Your copy: ${link}` }   // (invented copy)
  const sent: { channel: 'whatsapp' | 'email'; status: string }[] = []
  for (const channel of (['whatsapp', 'email'] as const).filter((c) => (c === 'whatsapp' ? o.whatsapp : o.email))) {
    const msg = composeClient(channel, clientTemplateFor(rules.templates, 'client_signed', channel), fields, plain)
    const status = await deliver({ key: `cs:${kind}:${start.id}:${now.getTime()}:${channel}`, event: 'client_signed', channel, to: { memberId: null, name: clientName, email, phone }, subject: msg.subject, body: msg.body, href: link, leadId: start.leadId, notificationId: null })
    sent.push({ channel, status })
  }

  revalidateLead(start.leadId)
  revalidatePath('/quotes'); revalidatePath('/contracts'); revalidatePath('/dashboard')
  for (const q of group.quotes) { revalidatePath(`/quotes/${q.id}`); revalidatePath(`/quotes/${q.id}/preview`) }
  for (const c of group.contracts) { revalidatePath(`/contracts/${c.id}`); revalidatePath(`/contracts/${c.id}/preview`) }
  revalidatePath('/sign/[id]', 'page'); revalidatePath('/confirm/[token]', 'page')
  return { done: group.quotes.length + group.contracts.length, clientFirst: firstName(clientName), sent }
}
