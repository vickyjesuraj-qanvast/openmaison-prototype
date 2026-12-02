import 'server-only'
import { and, eq, inArray, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { wallOf, greetName } from '@/lib/format'
import { floorPlanComments, floorPlanMarks, leadFileRenders, leadFiles, leadMessages, leads, projectFloorPlans, projectMessages, projectMilestones, projectPayments, projectSelectionOptions, projectSelections, projectTickets, projectUpdateFiles, projectUpdates, projects, ticketReplies, type LeadFile } from '@/lib/db/schema'
import { sendStored, standInOf, storedBytes, storedThumb } from '@/lib/leads/file-store'   // (gaps build E, item 1)
import { downloadName, shownFolderOf, type ClientReach } from '@/lib/leads/file-model'
import { titleCaseName } from '@/lib/format'
import { isStudioOnly } from '@/lib/projects/floor-plan-model'
import { messageFileIds } from '@/lib/projects/message-lines'
import { LINK_CACHE } from '@/lib/visualizer/picture-store'
import { portalPath } from './model'
import { isSharedChoicePicture } from '@/lib/projects/choices'
import { isOwnProof } from '@/lib/projects/payments-portal'
import { isClientFloorPlanFile } from '@/lib/projects/floor-plan'   // (gaps build G)
import { isClientTicketFile } from '@/lib/projects/tickets'   // (gaps build H)
import { isClientMessageFile } from '@/lib/projects/messages'
import type { PortalVisitor } from './session'
import { CLOSED_FILE_KINDS, closedReachWords, hiddenOf, homeHidden, type SectionKey } from './sections'
import { closedLeadIds } from './closed'   // (REG-5454) a project in Deleted projects
import { sharedFileKind, type SharedFileKind } from './file-kinds'   // (REG-5442)
import { fetchPortalSections } from './sections-queries'

/*
 * (Projects round 4a) The portal's own way to open a lead file — `/my/<address>/file/<fileId>` (app/my/[slug]/file/[fileId]/route.ts),
 * checked on the server like every portal request: the address, Live / Paused, the session (a client, or a studio preview), the file on
 * one of the visitor's homes, live (not trashed, not a folder) — and a rule that lets the client see it. Today's signed `/f/<token>` link is
 * left as it is for files sent on WhatsApp; the portal's own pages use this one.
 *
 * `PORTAL_FILE_RULES` is a REGISTRY: round 4a's rule is "marked Shown to client"; round 4b appends "media of a published update" (and later
 * rounds theirs). A file passes when any rule says yes.
 */
export type PortalFileRule = ((file: LeadFile) => boolean | Promise<boolean>) & { section?: SectionKey }
/** (Projects round 9, Q-45) A rule that belongs to one of the portal's sections: while the studio has it switched off, the rule lets nothing
    through. A rule a later round appends wraps itself the same way (`inSection('money', …)`). */
export const inSection = (section: SectionKey, rule: (file: LeadFile) => boolean | Promise<boolean>): PortalFileRule => Object.assign(rule, { section })
export const PORTAL_FILE_RULES: PortalFileRule[] = [
  /* (r4a) the lead's Files › Show to client — (UAT round 2026-11-02, row 639) or a folder above it shown to the client: what's inside it, and
     what is added later, shows */
  inSection('files', (f) => shownThroughFiles(f)),
  inSection('choices', (f) => isSharedChoicePicture(f.id)),   // (Projects round 8) the picture of an option on a choice shared with the client
  inSection('money', (f) => isOwnProof(f.id, f.leadId)),   // (Projects round 6) the bank's confirmation the client sent with I have paid — off with the Money section (round 9)
  /* (r4b) a picture, video or document of a PUBLISHED update of the lead's project — never a draft's, one in review, sent back or withdrawn */
  inSection('updates', async (f) => (await db.select({ id: projectUpdateFiles.fileId }).from(projectUpdateFiles).innerJoin(projectUpdates, eq(projectUpdates.id, projectUpdateFiles.updateId))
    .innerJoin(projects, eq(projects.id, projectUpdates.projectId))
    .where(and(eq(projectUpdateFiles.fileId, f.id), eq(projects.leadId, f.leadId), eq(projectUpdates.status, 'published'), isNull(projectUpdates.deletedAt), isNull(projects.deletedAt))).limit(1)).length > 0),
  /* (gaps build G, G-Q1) a live plan's original, or a photo on a mark (or its thread) the client can see — never one on Studio only */
  inSection('floor-plan', (f) => isClientFloorPlanFile(f.id, f.leadId)),
  /* (gaps build H, H-Q7 · H-Q12) a photo on one of the home's issues (never on an internal note), a photo of a message still there */
  inSection('issues', (f) => isClientTicketFile(f.id, f.leadId)),
  inSection('messages', (f) => isClientMessageFile(f.id, f.leadId)),
]

/** (UAT round 2026-11-02, row 639) Whether the client has this file through Files — its own mark or a folder above it shown (the opened mark the
    file route keeps reads it: a file shown with its folder is new until opened, as one shown on its own). */
export async function shownThroughFiles(f: LeadFile): Promise<boolean> {
  return !!f.shownToClientAt || !!shownFolderOf(f, await leadFolders(f.leadId))
}

/** The lead's folders, by id — the ancestors a file's Files rule reads (a folder shown to the client shows what's inside it). */
async function leadFolders(leadId: string): Promise<Map<string, Pick<LeadFile, 'id' | 'name' | 'parentId' | 'kind' | 'shownToClientAt' | 'deletedAt'>>> {
  const rows = await db.select({ id: leadFiles.id, name: leadFiles.name, parentId: leadFiles.parentId, kind: leadFiles.kind, shownToClientAt: leadFiles.shownToClientAt, deletedAt: leadFiles.deletedAt })
    .from(leadFiles).where(and(eq(leadFiles.leadId, leadId), eq(leadFiles.kind, 'folder')))
  return new Map(rows.map((r) => [r.id, r]))
}

/* ── (UAT round 2026-11-02, row 639 + 646 — Urban Home's O-1 · O-2) Every way the client reaches a lead's files, with the reason — the rules
      above read for the whole lead at once, so Files can mark each file the client can open and say why. The same tables and the same tests as
      each rule (the probe holds the two together); a section switched off on Company › Client portal lets nothing of its own through, here as
      there. Files marked Shown — their own mark or their folder's — keep their mark while the Files page is off, and say it is off. ── */

/** "Kitchen before the wall comes down.jpg" → the update of 3 Nov … — the lines the eye's tooltip says *(invented copy)*. */
const day = (d: Date | null | undefined) => { if (!d) return ''; const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const w = wallOf(d); return `${w.day} ${M[w.month]}` }   // (Vicky's fixes 2026-11-26 — one clock)
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** For each of `rows` (a lead's live files and folders) the ways its client reaches it — empty when only the studio sees it. */
export async function clientReachOf(leadId: string, rows: Pick<LeadFile, 'id' | 'name' | 'parentId' | 'kind' | 'shownToClientAt' | 'deletedAt' | 'createdAt'>[]): Promise<Map<string, ClientReach[]>> {
  const out = new Map<string, ClientReach[]>()
  if (!rows.length) return out
  const add = (id: string, r: ClientReach) => { const list = out.get(id); if (!list) out.set(id, [r]); else if (!list.some((x) => x.why === r.why)) list.push(r) }
  const [[lead], sections, trashed] = await Promise.all([db.select({ name: leads.name }).from(leads).where(eq(leads.id, leadId)).limit(1), fetchPortalSections(), closedLeadIds([leadId])])
  const first = greetName(titleCaseName(lead?.name ?? '')) || 'The client'
  /* (REG-5454, 2026-11-13 — Yash's rule) the project is in Deleted projects: what it leaves on the client's portal is off here too, as a section the
     studio switched off is — and of the files it shows, none reaches the client (`CLOSED_FILE_KINDS` is empty): each keeps its mark (Restore
     brings it back) and says why, as a file on a switched-off Files page does. Their proof of payment stays (Payments). */
  const closed = trashed.has(leadId)
  const hidden = new Set<string>(homeHidden(hiddenOf(sections), closed))
  const byId = new Map(rows.map((r) => [r.id, r]))
  /* Files › Show to client — its own mark, or its folder's */
  const off = hidden.has('files') ? ' — the portal’s Files page is switched off' : closed && !CLOSED_FILE_KINDS.length ? closedReachWords(first) : ''
  for (const r of rows) {
    if (r.deletedAt) continue
    if (r.shownToClientAt) { add(r.id, { kind: 'shown', why: `Shown to ${first}${r.kind === 'folder' ? ', with everything in it' : ''}${off}` }); continue }
    const folder = shownFolderOf(r, byId)
    if (folder) add(r.id, { kind: 'folder', why: `Shown to ${first} with the folder “${folder.name}”${off}`, folderId: folder.id, folder: folder.name })
  }
  const fileIds = rows.filter((r) => r.kind !== 'folder' && !r.deletedAt).map((r) => r.id)
  if (!fileIds.length) return out
  const mine = new Set(fileIds)
  const [choices, proofs, ups, plans, tickets, replies, messages, early] = await Promise.all([
    /* (Projects round 8) the picture of an option on a choice shared with the client */
    hidden.has('choices') ? Promise.resolve([]) : db.select({ fileId: projectSelectionOptions.fileId, title: projectSelections.title }).from(projectSelectionOptions)
      .innerJoin(projectSelections, eq(projectSelections.id, projectSelectionOptions.selectionId))
      .where(and(inArray(projectSelectionOptions.fileId, fileIds), isNull(projectSelectionOptions.deletedAt), isNull(projectSelections.deletedAt), inArray(projectSelections.status, ['shared', 'chosen', 'declined']))),
    /* (Projects round 6) the bank's confirmation the client sent with I have paid */
    hidden.has('money') ? Promise.resolve([]) : db.select({ fileId: projectPayments.proofFileId }).from(projectPayments).innerJoin(projects, eq(projects.id, projectPayments.projectId))
      .where(and(inArray(projectPayments.proofFileId, fileIds), eq(projectPayments.source, 'client'), eq(projects.leadId, leadId))),
    /* (r4b) a published update's media */
    hidden.has('updates') ? Promise.resolve([]) : db.select({ fileId: projectUpdateFiles.fileId, at: projectUpdates.publishedAt, made: projectUpdates.createdAt, milestone: projectMilestones.title }).from(projectUpdateFiles)
      .innerJoin(projectUpdates, eq(projectUpdates.id, projectUpdateFiles.updateId)).innerJoin(projects, eq(projects.id, projectUpdates.projectId))
      .leftJoin(projectMilestones, eq(projectMilestones.id, projectUpdates.milestoneId))   // (row 646) the work the update belongs to
      .where(and(inArray(projectUpdateFiles.fileId, fileIds), eq(projects.leadId, leadId), eq(projectUpdates.status, 'published'), isNull(projectUpdates.deletedAt), isNull(projects.deletedAt))),
    /* (gaps build G) a live plan — its original, and the photos on its marks (and their threads) the client can see */
    hidden.has('floor-plan') ? Promise.resolve([]) : db.select({ id: projectFloorPlans.id, name: projectFloorPlans.name, fileId: projectFloorPlans.fileId }).from(projectFloorPlans).where(and(eq(projectFloorPlans.leadId, leadId), isNull(projectFloorPlans.putAwayAt))),
    /* (gaps build H) a photo on one of the home's issues, or on an answer that isn't an internal note */
    hidden.has('issues') ? Promise.resolve([]) : db.select({ subject: projectTickets.subject, photos: projectTickets.photos }).from(projectTickets).where(eq(projectTickets.leadId, leadId)),
    hidden.has('issues') ? Promise.resolve([]) : db.select({ subject: projectTickets.subject, photos: ticketReplies.photos }).from(ticketReplies).innerJoin(projectTickets, eq(projectTickets.id, ticketReplies.ticketId)).where(and(eq(projectTickets.leadId, leadId), eq(ticketReplies.internal, false))),
    /* (parity map, P-G) a photo or a file of a message still there — the client's conversation, and the lead's before Won */
    hidden.has('messages') ? Promise.resolve([]) : db.select({ photos: projectMessages.photos, attachments: projectMessages.attachments }).from(projectMessages).where(and(eq(projectMessages.leadId, leadId), eq(projectMessages.channel, 'client'), isNull(projectMessages.deletedAt))),
    hidden.has('messages') ? Promise.resolve([]) : db.select({ attachments: leadMessages.attachments }).from(leadMessages).where(and(eq(leadMessages.leadId, leadId), isNull(leadMessages.deletedAt))),
  ])
  for (const c of choices) if (c.fileId) add(c.fileId, { kind: 'choice', why: `Seen in the choice “${c.title}”` })
  for (const p of proofs) if (p.fileId) add(p.fileId, { kind: 'proof', why: `${first} sent it with a payment` })
  for (const u of ups) add(u.fileId, { kind: 'update', why: `Seen in the update of ${day(u.at ?? u.made)}${u.milestone ? ` — ${u.milestone}` : ''}` })   // (row 646) and the work it shows
  if (plans.length) {
    for (const p of plans) if (p.fileId && mine.has(p.fileId)) add(p.fileId, { kind: 'floor-plan', why: `Seen as the floor plan “${p.name}”` })
    const marks = (await db.select({ id: floorPlanMarks.id, planId: floorPlanMarks.planId, shape: floorPlanMarks.shape, layer: floorPlanMarks.layer }).from(floorPlanMarks)
      .where(and(inArray(floorPlanMarks.planId, plans.map((p) => p.id)), isNull(floorPlanMarks.deletedAt)))).filter((m) => !isStudioOnly(m.layer))
    const planName = (planId: string) => plans.find((p) => p.id === planId)?.name ?? 'the plan'
    for (const m of marks) for (const id of ids((m.shape as { photos?: unknown } | null)?.photos)) if (mine.has(id)) add(id, { kind: 'floor-plan', why: `Seen on a mark on the floor plan “${planName(m.planId)}”` })
    if (marks.length) {
      const comments = await db.select({ markId: floorPlanComments.markId, photos: floorPlanComments.photos }).from(floorPlanComments).where(and(inArray(floorPlanComments.markId, marks.map((m) => m.id)), isNull(floorPlanComments.deletedAt)))
      for (const c of comments) for (const id of ids(c.photos)) if (mine.has(id)) add(id, { kind: 'floor-plan', why: `Seen on a mark on the floor plan “${planName(marks.find((m) => m.id === c.markId)?.planId ?? '')}”` })
    }
  }
  for (const t of [...tickets, ...replies]) for (const id of ids(t.photos)) if (mine.has(id)) add(id, { kind: 'issue', why: `Seen in the issue “${t.subject}”` })
  for (const m of [...messages, ...early]) for (const id of messageFileIds(m)) if (mine.has(id)) add(id, { kind: 'message', why: `Seen in the messages with ${first}` })
  return out
}

/** The portal address of a file the client may open. */
export const portalFileHref = (slug: string, fileId: string) => portalPath(slug, `file/${fileId}`)

/** The file, when this visitor may open it through the portal; null otherwise (it answers not found — never why). */
export async function portalFileFor(visitor: PortalVisitor, fileId: string): Promise<LeadFile | null> {
  const leadIds = visitor.links.map((l) => l.leadId)
  if (!leadIds.length) return null
  const [f] = await db.select().from(leadFiles)
    .where(and(eq(leadFiles.id, fileId), inArray(leadFiles.leadId, leadIds), isNull(leadFiles.deletedAt), ne(leadFiles.kind, 'folder'))).limit(1)
  if (!f) return null
  const hidden0 = hiddenOf(await fetchPortalSections())   // (Projects round 9) a section switched off lets nothing of its own through
  /* (REG-5442, 2026-11-12) a closed project's home keeps Payments and its documents — (REG-5452, Yash's rule) and no file the studio shared:
     `CLOSED_FILE_KINDS` is empty, so the Files rule lets nothing of it through (its kind is read only when the list names some) */
  const shut = !!visitor.closed?.includes(f.leadId)
  const hidden = homeHidden(hidden0, shut)
  for (const rule of PORTAL_FILE_RULES) {
    if ((rule.section && hidden.includes(rule.section)) || !await rule(f)) continue
    if (shut && rule.section === 'files' && (!CLOSED_FILE_KINDS.length || !CLOSED_FILE_KINDS.includes(await sharedKindOf(f)))) continue
    return f
  }
  return null
}

/** (REG-5442) What a shared file is, as the client's Files files it (lib/portal/file-kinds.ts `sharedFileKind`): its folders' names, nearest first,
    and whether the Visualizer made it. */
async function sharedKindOf(f: LeadFile): Promise<SharedFileKind> {
  const [folders, [render]] = await Promise.all([leadFolders(f.leadId), db.select({ id: leadFileRenders.fileId }).from(leadFileRenders).where(eq(leadFileRenders.fileId, f.id)).limit(1)])
  const trail: string[] = []
  for (let at = f.parentId, n = 0; at && n < 12; n++) { const x = folders.get(at); if (!x) break; trail.push(x.name); at = x.parentId }
  return sharedFileKind({ name: f.name, kind: f.kind, render: !!render, folders: trail })
}

/** The file's bytes, as it was uploaded (gaps build E, item 1 — one storage path, lib/leads/file-store.ts): a picture, a PDF that opens, a video
    that plays (by the range a player asks for — Safari asks before it plays), a spreadsheet that downloads under its name. `thumb`: the picture
    of a file that is not one (a PDF's first page, a video's first frame), for a grid's tile. A demo stand-in sends the picture it shows. */
export async function serveLeadFile(f: Pick<LeadFile, 'id' | 'name' | 'kind' | 'thumb' | 'mime'>, req: Request, o: { thumb?: boolean } = {}): Promise<Response> {
  if (o.thumb) return sendStored(await storedThumb(f.id), req, { name: `${f.name}.jpg`, cache: LINK_CACHE }) ?? new Response('Not found', { status: 404 })
  const sent = sendStored(await storedBytes(f.id), req, { name: downloadName(f.name, f.mime), cache: LINK_CACHE })
  if (sent) return sent
  const stand = standInOf(f.thumb) ?? (f.kind === 'pdf' ? '/figma-assets/file-pdf.svg' : f.kind === 'image' ? '/figma-assets/file-thumb-1.png' : null)
  return stand ? Response.redirect(new URL(stand, req.url), 307) : new Response('Not found', { status: 404 })
}
