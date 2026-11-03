'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { and, eq, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { studioRegistrationFiles } from '@/lib/db/schema'
import { fetchViewer } from '@/lib/leads/visibility'
import { runsStudio } from '@/lib/leads/assign-policy'
import { DATA_URL, dataUrlSize } from '@/lib/leads/file-store'
import { FILE_UPLOAD_MAX, tooBigLine } from '@/lib/leads/file-model'
import { STUDIO_ACTIONS } from '@/lib/compliance/studio-actions'
import { CERTIFICATE_RULE, CERTIFICATE_TYPES, CERTIFICATE_WORDS } from '@/lib/compliance/certificates'
import { workspaceRefusal } from '@/lib/settings/desk'   // (S45C) the workspace's role rule

/*
 * (the pending pass 2026-11-03 — PL item 3, B-P2) A registration's certificate: add (or replace), remove, and the snackbar's Undo of each. Who may
 * is who may change the registration — Owners and Admins, Marketing refused first (`setStudioAction`'s rules); a refusal answers `{ error }`.
 * One live file per registration: adding takes the one before off softly (its id comes back for the Undo), removing is soft too. The file
 * travels inside one object (the house rule for long strings) and is checked here as the Qanvast proof files are: a PDF or a photo, 8 MB.
 */
type Refusal = { error: string }
const NOT_THERE = 'That certificate isn’t there any more'   // (invented copy)

async function changer(): Promise<{ id: string } | Refusal> {
  { const no = await workspaceRefusal(); if (no) return no }
  const v = await fetchViewer()
  return runsStudio(v.role) ? { id: v.id } : { error: CERTIFICATE_RULE }
}
const registrationOf = (id: unknown) => STUDIO_ACTIONS.find((a) => a.id === id) ?? null
function touch() {
  revalidatePath('/company/profile')
  revalidatePath('/compliance')
}

/** Add a registration's certificate — or replace the one on record (taken off softly: `replaced` is its id, for the Undo). */
export async function addRegistrationFile(input: { registration: string; name: string; dataUrl: string }): Promise<{ id: string; replaced: string | null } | Refusal> {
  const me = await changer(); if ('error' in me) return me
  const a = registrationOf(input?.registration)
  if (!a) return { error: 'That registration is not on the list any more' }
  const name = String(input?.name ?? '').trim().slice(0, 120) || 'Certificate'
  const data = String(input?.dataUrl ?? '')
  const m = DATA_URL.exec(data)
  if (!m || !CERTIFICATE_TYPES.test(m[1]!.toLowerCase())) return { error: CERTIFICATE_WORDS.pdfOrPhoto(name) }
  const size = dataUrlSize(data)
  if (size > FILE_UPLOAD_MAX) return { error: tooBigLine(name) }
  const id = randomUUID()
  const at = new Date()
  const replaced = await db.transaction(async (tx) => {
    const [was] = await tx.select({ id: studioRegistrationFiles.id }).from(studioRegistrationFiles)
      .where(and(eq(studioRegistrationFiles.registration, a.id), isNull(studioRegistrationFiles.removedAt))).limit(1)
    await tx.update(studioRegistrationFiles).set({ removedAt: at, removedBy: me.id }).where(and(eq(studioRegistrationFiles.registration, a.id), isNull(studioRegistrationFiles.removedAt)))
    await tx.insert(studioRegistrationFiles).values({ id, registration: a.id, name, mime: m[1]!.toLowerCase(), sizeBytes: size, data, addedBy: me.id, addedAt: at })
    return was?.id ?? null
  })
  touch()
  return { id, replaced }
}

/** Take a registration's certificate off (softly — Undo puts it back). */
export async function removeRegistrationFile(id: string): Promise<{ ok: true; registration: string } | Refusal> {
  const me = await changer(); if ('error' in me) return me
  const [f] = await db.update(studioRegistrationFiles).set({ removedAt: new Date(), removedBy: me.id })
    .where(and(eq(studioRegistrationFiles.id, String(id ?? '')), isNull(studioRegistrationFiles.removedAt))).returning({ registration: studioRegistrationFiles.registration })
  if (!f) return { error: NOT_THERE }
  touch()
  return { ok: true, registration: f.registration }
}

/** The snackbar's Undo. Of an add: the new file is taken off (softly, as every certificate is) and the one it replaced comes back. Of a remove:
    it comes back — taking off whatever was added for that registration since, so one certificate stays live. */
export async function undoRegistrationFile(u: { added?: string | null; restore?: string | null }): Promise<{ ok: true } | Refusal> {
  const me = await changer(); if ('error' in me) return me
  const added = typeof u?.added === 'string' ? u.added : null
  const restore = typeof u?.restore === 'string' ? u.restore : null
  if (!added && !restore) return { error: NOT_THERE }
  await db.transaction(async (tx) => {
    if (added) await tx.update(studioRegistrationFiles).set({ removedAt: new Date(), removedBy: me.id }).where(and(eq(studioRegistrationFiles.id, added), isNull(studioRegistrationFiles.removedAt)))
    if (restore) {
      const [r] = await tx.select({ registration: studioRegistrationFiles.registration }).from(studioRegistrationFiles).where(eq(studioRegistrationFiles.id, restore)).limit(1)
      if (r) {
        await tx.update(studioRegistrationFiles).set({ removedAt: new Date(), removedBy: me.id })
          .where(and(eq(studioRegistrationFiles.registration, r.registration), isNull(studioRegistrationFiles.removedAt), ne(studioRegistrationFiles.id, restore)))
        await tx.update(studioRegistrationFiles).set({ removedAt: null, removedBy: null }).where(eq(studioRegistrationFiles.id, restore))
      }
    }
  })
  touch()
  return { ok: true }
}
