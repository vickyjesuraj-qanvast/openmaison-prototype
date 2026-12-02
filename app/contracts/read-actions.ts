'use server'

import { fetchContractOptions, fetchContractTemplateOptions, fetchDeletedContracts, fetchStandardDocs, type ContractPickerData, type StandardDoc } from '@/lib/contracts/queries'
import { fetchFolders } from '@/lib/company/folders'
import { fetchBrand } from '@/lib/templates/queries'
import { offDesk } from '@/lib/quotes/desk'   // (S44Z) the editors' role rule on the server
import type { TypicalLine } from '@/lib/quotes/send-checks'

/* (REG-534) Reads the client asks for on demand — the template picker's list and the Deleted Contracts sheet — as server actions
   (lib/contracts/queries is server-only). (S44Z) The studio's reads answer nothing for a role that keeps off contracts (Marketing — ON_DESK),
   as a list read under Who sees leads answers nothing; the signing page's one read below asks no role (a client has none). */
export async function fetchContractTemplateOptionsAction(): Promise<ContractPickerData> {
  if (await offDesk()) return { templates: [], folders: [] }
  const [templates, folders, brand] = await Promise.all([fetchContractTemplateOptions(), fetchFolders('contracts'), fetchBrand()])   // (REG-664)
  /* (the calm UI build 2026-10-27, 4-38) + the letterhead the cards draw their page under — a read, as the gallery's page reads it */
  return { templates, folders: folders.map((f) => ({ id: f.id, name: f.name, parentId: f.parentId })), paper: { brand: brand.kit, studio: brand.details } }
}
export async function fetchDeletedContractsAction(leadId: string | null) { return (await offDesk()) ? [] : fetchDeletedContracts(leadId) }
export async function fetchContractOptionsAction() { return (await offDesk()) ? [] : fetchContractOptions() }   // (REG-538) New template › From a contract…
export async function fetchStandardDocsAction(): Promise<StandardDoc[]> { return (await offDesk()) ? [] : fetchStandardDocs() }   // (pending modules S03) Send together's standard PDFs
/** (Cut 9 2026-11-07 — Dane's Q-05) The lines of the quotes these documents name that follow a room on typical measurements — Send together's and a
    contract's "Before it goes", read as the dialog opens. Ids and names only; a quote this member may not open answers nothing. */
export async function fetchTypicalLinesAction(quoteIds: string[]): Promise<TypicalLine[]> {
  if (await offDesk()) return []
  const ids = [...new Set((Array.isArray(quoteIds) ? quoteIds : []).filter((x): x is string => typeof x === 'string'))].slice(0, 40)
  if (!ids.length) return []
  const [{ db }, { quotes }, { and, inArray, isNull }, { fetchTypicalLines }, { canOpenLead, fetchViewer }] = await Promise.all([import('@/lib/db'), import('@/lib/db/schema'), import('drizzle-orm'), import('@/lib/areas/queries'), import('@/lib/leads/visibility')])
  const viewer = await fetchViewer()
  const rows = await db.select({ id: quotes.id, leadId: quotes.leadId }).from(quotes).where(and(inArray(quotes.id, ids), isNull(quotes.deletedAt)))
  const lines = await Promise.all(rows.map(async (q) => ((await canOpenLead(viewer, q.leadId)) ? fetchTypicalLines(q.id, q.leadId) : [])))
  return lines.flat()
}
/** (S42 B-03) Whether the signing code is the prototype's stand-in (no text goes, any six digits sign) — the studio's Send dialogs say so. */
export async function signingCodeIsDemoAction(): Promise<boolean> {
  const { isStandInProvider } = await import('@/lib/auth/provider')
  return isStandInProvider()
}

/** (the sales demo 2026-11-30, Q6) The draft contract a quote already has, if any — "Send to sign" offers it before it makes another. Newest first;
    a quote this member may not open answers nothing. */
export async function draftContractOfQuoteAction(quoteId: string): Promise<{ id: string; title: string } | null> {
  if (await offDesk() || typeof quoteId !== 'string') return null
  const [{ db }, { contracts, quotes }, { and, desc, eq, isNull }, { canOpenLead, fetchViewer }] = await Promise.all([import('@/lib/db'), import('@/lib/db/schema'), import('drizzle-orm'), import('@/lib/leads/visibility')])
  const [q] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, quoteId))
  if (!q || !(await canOpenLead(await fetchViewer(), q.leadId))) return null
  const [c] = await db.select({ id: contracts.id, title: contracts.title }).from(contracts)
    .where(and(eq(contracts.fromQuoteId, quoteId), eq(contracts.status, 'Draft'), isNull(contracts.deletedAt), isNull(contracts.archivedAt))).orderBy(desc(contracts.createdAt)).limit(1)
  return c ?? null
}
