import 'server-only'
import { and, desc, eq, gte, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projectUpdates, projects } from '@/lib/db/schema'

export type SiteUpdate = { id: string; projectId: string; projectName: string; title: string; author: string | null; at: number; files: number }

/** (pending modules S39) The studio's published site updates — what each project's Updates tab shows as published (its client reads them), on
    live projects and leads, newest first; since a moment, or all of them. The one rule the Dashboard's card and Company › Reports › Studio
    health count by. */
export function publishedSiteUpdateRows(since?: Date) {
  return db.select({ id: projectUpdates.id, projectId: projectUpdates.projectId, title: projectUpdates.title, authorId: projectUpdates.authorId, publishedAt: projectUpdates.publishedAt, projectName: projects.name, leadId: leads.id })
    .from(projectUpdates).innerJoin(projects, eq(projects.id, projectUpdates.projectId)).innerJoin(leads, eq(leads.id, projects.leadId))
    .where(and(eq(projectUpdates.status, 'published'), isNull(projectUpdates.deletedAt), isNull(projects.deletedAt), isNull(leads.deletedAt), ...(since ? [gte(projectUpdates.publishedAt, since)] : [])))
    .orderBy(desc(projectUpdates.publishedAt))
}
