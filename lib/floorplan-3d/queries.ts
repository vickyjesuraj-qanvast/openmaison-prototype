import 'server-only'
import { and, asc, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { studioMaterials } from '@/lib/db/schema'
import type { PlanMaterial } from './model'

/** (UAT round 2026-11-02, row 632) The studio's own materials for Floorplan to 3D Isometric's colour choice — Company › Materials' active ones,
    by name, their colours only (a swatch photo never rides to the page). Floors and walls first: they are most of a plan's colour. */
export async function fetchPlanMaterials(): Promise<PlanMaterial[]> {
  const rows = await db.select({ name: studioMaterials.name, category: studioMaterials.category, hex: studioMaterials.hex }).from(studioMaterials)
    .where(and(isNull(studioMaterials.deletedAt), eq(studioMaterials.isActive, true))).orderBy(asc(studioMaterials.name))
  const rank = (c: string) => (/floor|lamin|tile/i.test(c) ? 0 : /paint|wall/i.test(c) ? 1 : 2)
  return rows.sort((a, b) => rank(a.category) - rank(b.category)).slice(0, 8)
}
