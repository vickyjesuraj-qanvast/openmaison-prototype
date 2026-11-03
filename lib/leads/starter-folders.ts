import 'server-only'
import { randomUUID } from 'node:crypto'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadFiles } from '@/lib/db/schema'
import { CLIENT_STARTER_FOLDER, missingStarters } from './file-model'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/**
 * (gaps build E, item 4 — 1.0's set, H-14 · H-15) Every new project's Files opens with the starter folders — Contract & VOs · Floor plans ·
 * Renders · Quotes & BOQ · Site photos — at the root, beside the folders it files into by itself (Payments · Site updates · Choices), owned by
 * whoever made the project and stamped with the project's own moment (Activity names the set once: lib/leads/activity.ts). They are the
 * studio's own to rename, move or delete. Never one the studio already made: a live root folder of that name — or one it stands for, as an
 * older "Contract" — keeps its place and no second is made. Called once by the one writer of a project row (lib/projects/create.ts
 * `writeProjectRow`), inside New project's transaction; idempotent. (pending modules S43A) `ownerId` = whoever makes the project, read
 * before the transaction opened — never resolved in here.
 */
export async function addStarterFolders(w: typeof db | Tx, leadId: string, o: { at: Date; ownerId: string }): Promise<string[]> {
  const roots = await w.select({ name: leadFiles.name }).from(leadFiles)
    .where(and(eq(leadFiles.leadId, leadId), eq(leadFiles.kind, 'folder'), isNull(leadFiles.parentId), isNull(leadFiles.deletedAt)))
  const names = missingStarters(roots)
  /* (UAT round 2026-11-02, row 639 — Urban Home's two-folder idea, one folder away) and "Shared with client", shown to the client from the
     start: what goes in it, the client sees on their portal; everything else stays the studio's. Never a second one. */
  const have = new Set(roots.map((f) => f.name.trim().toLowerCase()))
  const client = [CLIENT_STARTER_FOLDER.name, ...CLIENT_STARTER_FOLDER.also].some((n) => have.has(n.toLowerCase())) ? null : CLIENT_STARTER_FOLDER.name
  if (!names.length && !client) return []
  await w.insert(leadFiles).values([...names, ...(client ? [client] : [])].map((name) => ({
    id: randomUUID(), leadId, kind: 'folder', name, thumb: null, createdAt: o.at, parentId: null, ownerId: o.ownerId, updatedAt: o.at,
    shownToClientAt: name === client ? o.at : null,
  })))
  return client ? [...names, client] : names
}
