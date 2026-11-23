import 'server-only'
import { and, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { doorOf, todoTabOf } from '@/lib/menu/todo-door'

/**
 * (the to-do doors, 2026-11-23 — REG-6100…) Doors written as addresses, for one member's role — the bell's rows, a notice's members
 * (lib/notifications/emit.ts `reachable`). A stored to-do notice names its LEAD's To-dos tab (`/leads/<lead>/tasks?open=<id>`), and a Won lead's
 * To-dos tab is its project's (the lead's tab page sends it there, one-home N-10) — so a to-do's door is judged where it lands: on the project's
 * tab. While that tab opens, the address stays as written (today's door); else the To-dos place, else null (lib/menu/todo-door.ts `doorOf`).
 * Any other address: itself while the studio's menu opens it, else null — the 19 Nov rule. The menu must be in place (`loadMenu`).
 */
export async function doorsOf(role: string | null | undefined, hrefs: readonly string[]): Promise<Map<string, string | null>> {
  const leadIds = [...new Set(hrefs.flatMap((h) => { const t = todoTabOf(h); return t?.kind === 'lead' ? [t.id] : [] }))]
  const live = leadIds.length
    ? new Map((await db.select({ id: projects.id, leadId: projects.leadId }).from(projects).where(and(inArray(projects.leadId, leadIds), isNull(projects.deletedAt)))).map((p) => [p.leadId, p.id]))
    : new Map<string, string>()
  const out = new Map<string, string | null>()
  for (const h of hrefs) {
    const t = todoTabOf(h)
    const pid = t?.kind === 'lead' ? live.get(t.id) : undefined
    if (!t || !pid) { out.set(h, doorOf(role, h)); continue }
    const q = t.query.toString()
    const carried = `/projects/${pid}/tasks${q ? `?${q}` : ''}`
    const door = doorOf(role, carried)
    out.set(h, door === carried ? h : door)   // the project's tab opens: the address as written, which lands there
  }
  return out
}
