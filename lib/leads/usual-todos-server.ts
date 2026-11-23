import 'server-only'
import { eq, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/db'
import { settings, taskTemplates, templateTasks } from '@/lib/db/schema'
import { TEMPLATE_DELETED_LINE, TEMPLATE_GONE_LINE } from '@/lib/company/template-rules'
import { USUAL_TODOS_KEY, usualNoSteps, parseUsualMap, usualRefusal, type UsualMap } from './usual-todos'

/**
 * (To-dos round 2, 2026-11-20 — D12) Your usual to-dos on the server: the `usual_todos` setting read, and one member's entry written in ONE
 * statement on the row (Settings › Studio's setup list's way, app/settings/setup-actions.ts) so two members marking theirs at once never undo
 * each other. The rule for a mark lives here too, so the action and Save as a template's checkbox ask the same question.
 */

/** Every member's usual set (member id → template id). */
export async function readUsualMap(): Promise<UsualMap> {
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, USUAL_TODOS_KEY)).limit(1)
  if (!row) return {}
  try { return parseUsualMap(JSON.parse(row.value)) } catch { return {} }
}

/* a member's key in the map — quoted, so any id is one path step */
const memberPath = (id: string) => `$."${id.replace(/["\\]/g, '')}"`
/** `value` as the row's JSON, made first when the studio has none (a value that isn't JSON starts again from `{}`). */
const upsert = (expr: (v: SQL) => SQL, now: Date) =>
  db.insert(settings).values({ key: USUAL_TODOS_KEY, value: expr(sql`'{}'`), updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value: expr(sql`(case when json_valid(${settings.value}) then ${settings.value} else '{}' end)`), updatedAt: now } })

/** Mark `templateId` as the member's usual set, or (null) clear it. Answers what it was before, for an Undo. */
export async function writeUsualFor(memberId: string, templateId: string | null): Promise<string | null> {
  const previous = (await readUsualMap())[memberId] ?? null
  const now = new Date()
  await upsert((v) => (templateId ? sql`json_set(${v}, ${memberPath(memberId)}, ${templateId})` : sql`json_remove(${v}, ${memberPath(memberId)})`), now)
  return previous
}

/**
 * Why this member may not make this template their usual set, else null: their role never adds to-dos on a record (`usualRefusal`); the
 * template isn't one of the studio's (gone) or sits in the trash; it has no steps to add.
 */
export async function usualMarkRefusal(role: string | null | undefined, templateId: string): Promise<string | null> {
  const byRole = usualRefusal(role)
  if (byRole) return byRole
  const [t] = await db.select({ deletedAt: taskTemplates.deletedAt }).from(taskTemplates).where(eq(taskTemplates.id, templateId)).limit(1)
  if (!t) return TEMPLATE_GONE_LINE
  if (t.deletedAt) return TEMPLATE_DELETED_LINE
  const [n] = await db.select({ n: sql<number>`count(*)` }).from(templateTasks).where(eq(templateTasks.templateId, templateId))
  return Number(n?.n ?? 0) > 0 ? null : usualNoSteps()
}

/** Whether a record's To-dos offers this member a usual set right now — their mark, on a live template with steps, and a role that adds there
    (the empty tab's ghost seed, lib/ghost-shapes.server.ts). */
export async function offersUsual(memberId: string, role: string | null | undefined): Promise<boolean> {
  const id = (await readUsualMap())[memberId]
  return !!id && !(await usualMarkRefusal(role, id))
}
