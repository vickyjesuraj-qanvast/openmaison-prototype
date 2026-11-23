'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'
import { revalidateEveryLead } from '@/lib/leads/queries'
import { usualRefusal } from '@/lib/leads/usual-todos'
import { TEMPLATE_GONE_LINE } from '@/lib/company/template-rules'
import { usualMarkRefusal, writeUsualFor } from '@/lib/leads/usual-todos-server'

/**
 * (To-dos round 2, 2026-11-20 — D12) **Your usual to-dos**: the signed-in member marks one of the studio's to-do templates as their usual set,
 * or stops (null). A refusal answers `{ error: <the rule> }` — the template isn't the studio's (gone) or is in the trash, it has no steps, or the
 * member's role never adds to-dos on a lead or a project (Accounting). Answers the template it replaced, so the snackbar's Undo puts it back.
 * Only the member's own entry is ever written; nothing on a template or a record changes.
 */
export async function setUsualTodos(templateId: string | null): Promise<{ ok: true; previous: string | null } | { error: string }> {
  if (templateId !== null && (typeof templateId !== 'string' || !templateId || templateId.length > 80)) return { error: TEMPLATE_GONE_LINE }
  const me = await sessionMemberId()
  const [m] = await db.select({ role: members.role }).from(members).where(eq(members.id, me)).limit(1)
  const no = templateId ? await usualMarkRefusal(m?.role, templateId) : usualRefusal(m?.role)
  if (no) return { error: no }
  const was = await writeUsualFor(me, templateId)
  /* (the bug-hunt 2026-11-21, R1-16) the Undo puts back only a set that could be marked again — one since deleted (or emptied) was no usual set
     the member had: the Undo clears the mark instead of failing on it */
  const previous = was && !(await usualMarkRefusal(m?.role, was)) ? was : null
  revalidateEveryLead()   // a lead's and a project's New to-do ▾ and empty To-dos tab
  revalidatePath('/tasks')
  revalidatePath('/company/templates/tasks')
  return { ok: true, previous }
}
