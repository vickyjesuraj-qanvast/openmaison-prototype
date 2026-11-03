'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadFiles } from '@/lib/db/schema'
import { uploadFile } from '@/app/leads/files-actions'
import { liveProjectOf } from '@/lib/leads/detail'
import { isRefusal, refuse, type Refusal } from '@/lib/company/template-rules'
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'
import { roleGate } from '@/lib/settings/roles'
import { boardFileName } from './board'

/*
 * (UAT round 2026-11-02, row 650) Maison AI's picture board, kept: **Save to Files** files the board — composed in the browser as one picture —
 * in the client's Files, in its Renders folder when it has one (a project's starter folder, where the AI Visualizer files a render too), else at
 * the top. Files' own upload does it (app/leads/files-actions.ts `uploadFile`), so its rules hold: Who sees leads, Accounting reads only, the
 * 8 MB cap. 1.0's Meeting Copilot filed its moodboard the same way ("Moodboard — {title}.png" in the project's files). A long picture travels
 * inside one object (the house rule). Nothing is charged.
 */
export async function saveMoodboard(input: { leadId: string; title: string; image: string }): Promise<{ id: string; folder: string | null; href: string } | Refusal> {
  const viewer = await fetchViewer()
  if (await refusesPath('/visualizer', viewer)) return refuse(roleGate(viewer.role).help)   // the board is the AI Visualizer's — its roles
  const leadId = typeof input?.leadId === 'string' ? input.leadId : ''
  const image = typeof input?.image === 'string' ? input.image : ''
  if (!leadId || !/^data:image\/(jpeg|png);base64,/.test(image)) return refuse('The board didn’t draw — try again')
  const name = boardFileName(typeof input.title === 'string' ? input.title.slice(0, 80) : '', image.startsWith('data:image/png') ? 'png' : 'jpg')
  const [renders] = await db.select({ id: leadFiles.id, name: leadFiles.name }).from(leadFiles)
    .where(and(eq(leadFiles.leadId, leadId), eq(leadFiles.kind, 'folder'), eq(leadFiles.name, 'Renders'), isNull(leadFiles.parentId), isNull(leadFiles.deletedAt))).limit(1)
  const id = await uploadFile(leadId, { parentId: renders?.id ?? null, name, image })
  if (isRefusal(id)) return id
  const project = await liveProjectOf(leadId).catch(() => null)
  return { id, folder: renders ? renders.name : null, href: project ? `/projects/${project}/files/${id}` : `/leads/${leadId}/files/${id}` }
}
