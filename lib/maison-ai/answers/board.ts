import 'server-only'
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, projectRooms, projects, renderJobs, studioMaterials, visualizerDesigns } from '@/lib/db/schema'
import { canOpenLead, refusesPath } from '@/lib/leads/visibility'
import { roleGate } from '@/lib/settings/roles'
import { titleCaseName, possessive } from '@/lib/format'
import { RENDERED_STYLES, STYLE_NAMES, styleSlug } from '@/lib/visualizer/styles'
import { SAMPLE_ROOMS } from '@/lib/visualizer/samples'
import { chipCss, fromCatalogue } from '@/lib/visualizer/materials'
import { materialImage, versionsOf } from '@/lib/visualizer/queries'
import type { MaisonAnswer, MaisonBoard, MaisonBoardPicture, MaisonBoardSwatch, MaisonDoor } from '@/lib/maison-ai'
import { BOARD_ROOM_NAME, boardFileName, boardFinishes, ownForBoard, readBoardAsk, sentence, type BoardRoom } from '../board'
import { ON_LEADS, go, type Ctx } from './common'
import { peopleNamed } from './work'

/*
 * (UAT round 2026-11-02, row 650 — Urban Home's mAIson bot "returned only text, with no images or visual layout, which isn't what a designer
 * expects from a moodboard") A moodboard asked in the Ask box — the dock on the Dashboard or the sheet on every page — is answered with a
 * **picture board**, by rule from what the studio has: the look in rooms (the client's own versions in the AI Visualizer when the ask is about a
 * lead or a project, and the Visualizer's sample rooms — the owner's photos made ahead in every look (the pending pass 2026-11-03, B-T1: all 25,
 * by the engine's restyle; 1.0's five were made first) — each said to be what it is), the look's
 * finishes from the Visualizer's catalogue and the studio's own from Company › Materials, its five colours, and the doors: the client's design
 * with its own Moodboard (the Visualizer's, with their finishes) and Save to their Files. 1.0's Meeting Copilot drew a collage with an image
 * model (src/app/api/copilot/moodboard/route.ts, filed as "Moodboard — {title}.png"); here nothing is drawn by a model and nothing is charged.
 * A model plugged in at `readQuestion` reads the same ask; an image model for a collage would be the developers' slot beside the Visualizer's.
 */

/** The lead the ask is about: one it names, else the page it was asked on (a lead's, or a project's) — only one the viewer opens. */
async function clientOf(c: Ctx, question: string): Promise<{ id: string; name: string; style: string | null } | null> {
  const named = (await peopleNamed(c, question)).filter((n) => n.score >= 2)
  let id: string | null = named.length === 1 ? named[0]!.id : null
  if (!id && c.projectId) id = (await db.select({ leadId: projects.leadId }).from(projects).where(eq(projects.id, c.projectId)).limit(1))[0]?.leadId ?? null
  if (!id && c.from) { const m = /^\/leads\/([^/?#]+)/.exec(c.from); if (m && !['imports', 'insights'].includes(m[1]!)) id = decodeURIComponent(m[1]!) }
  if (!id || !(await canOpenLead(c.viewer, id))) return null
  const [l] = await db.select({ id: leads.id, name: leads.name, style: leads.style }).from(leads).where(and(eq(leads.id, id), isNull(leads.deletedAt))).limit(1)
  return l ? { id: l.id, name: titleCaseName(l.name), style: l.style } : null
}

/** The client's design and its newest live versions — the pictures that are theirs, and the version whose Moodboard the door opens. */
async function clientVersions(leadId: string) {
  const [d] = await db.select({ id: visualizerDesigns.id }).from(visualizerDesigns).where(and(eq(visualizerDesigns.leadId, leadId), eq(visualizerDesigns.kind, 'lead'), isNull(visualizerDesigns.deletedAt))).limit(1)
  if (!d) return { designId: null, versions: [] as { key: string; roomId: string; room: string; n: number; descriptor: string; imageUrl: string; at: number }[] }
  const rooms = await db.select({ id: projectRooms.id, name: projectRooms.name }).from(projectRooms).where(and(eq(projectRooms.designId, d.id), isNull(projectRooms.deletedAt))).orderBy(asc(projectRooms.position))
  const jobs = rooms.length ? await db.select().from(renderJobs).where(inArray(renderJobs.roomId, rooms.map((r) => r.id))) : []
  const versions = rooms.flatMap((r) => versionsOf(jobs.filter((j) => j.roomId === r.id)).filter((v) => !v.deleted)
    .map((v) => ({ key: v.key, roomId: r.id, room: r.name, n: v.n, descriptor: v.descriptor, imageUrl: v.imageUrl, at: v.createdAt })))
  return { designId: d.id, versions: versions.sort((a, b) => b.at - a.at) }
}

export async function moodboardAnswer(c: Ctx, question: string): Promise<MaisonAnswer> {
  if (c.acct) return { title: 'Not for Accounting', text: ON_LEADS }
  if (await refusesPath('/visualizer', c.viewer)) return { title: 'Not for your role', text: roleGate(c.viewer.role).help }   // the AI Visualizer's own roles
  const client = await clientOf(c, question)
  const ask = readBoardAsk(question, client?.style ?? null)
  const first = client ? client.name.split(/\s+/)[0]! : null
  if (!ask.style && !ask.materials.length) {
    /* nothing points at a look: 1.0's five sample looks (`RENDERED_STYLES`), as questions — each answers with its board (every look has its
       sample rooms since the pending pass 2026-11-03; the five stay the short list of examples) */
    return { title: 'Which look?', text: `Name a look or a material — like “a Japandi living room” or “warm wood finishes”${client ? `; ${possessive(first)} lead has no style on record yet` : ''}.`,
      chips: [...RENDERED_STYLES.map((s) => `A ${s} moodboard${client ? ` for ${first}` : ''}`), 'Warm wood finishes'] }
  }
  const style = ask.style
  const room: BoardRoom | null = ask.room
  const lookName = style ? style.name : null
  const title = style && ask.from !== 'words' ? `${style.name}${room ? ` ${BOARD_ROOM_NAME[room].toLowerCase()}` : ''}` : sentence(question.replace(/^(please\s+)?(can you\s+)?(show|make|create|give|find|pull together|put together)(\s+me)?\s+(a\s+)?(mood ?board\s+(of|for|with)\s+)?/i, '').replace(/[?.!]+$/, '')).slice(0, 60)

  /* ── the pictures: the client's own versions first, then the sample rooms made ahead in the look (the asked room first) ── */
  const pictures: MaisonBoardPicture[] = []
  let door: MaisonDoor | null = null
  if (client) {
    const { designId, versions } = await clientVersions(client.id)
    const inLook = lookName ? versions.filter((v) => v.descriptor.toLowerCase().includes(lookName.toLowerCase())) : []
    for (const v of [...inLook, ...versions.filter((x) => !inLook.includes(x))].slice(0, 2)) pictures.push({ key: `v:${v.key}`, src: v.imageUrl, caption: `${possessive(first)} ${v.room.toLowerCase()} · V${v.n}`, kind: 'version' })
    const top = inLook[0] ?? versions[0]
    if (designId && top) door = { label: 'Open in AI Visualizer › Moodboard', href: go(c, `/visualizer/${designId}?room=${encodeURIComponent(top.roomId)}&v=${encodeURIComponent(top.key)}&board=1`), testId: 'maison-board-visualizer' }
    else if (designId) door = { label: `Open ${possessive(first)} design`, href: go(c, `/visualizer/${designId}`), testId: 'maison-board-visualizer' }
  }
  /* (the pending pass 2026-11-03, B-T1) every look a sample room was made ahead in — all 25 now; a look with none says so below */
  if (lookName) {
    const rooms = [...SAMPLE_ROOMS].sort((a, b) => (a.key === room ? -1 : b.key === room ? 1 : 0))
    for (const r of rooms) {
      if (pictures.length >= 4) break
      const src = r.looks[lookName]
      if (src) pictures.push({ key: `s:${r.key}:${styleSlug(lookName)}`, src, caption: `Sample ${r.name.toLowerCase()} · ${lookName}`, kind: 'sample' })
    }
  }

  /* ── the finishes: the catalogue's, then the studio's own ── */
  const own = await db.select({ id: studioMaterials.id, name: studioMaterials.name, category: studioMaterials.category, hex: studioMaterials.hex, finish: studioMaterials.finish, imageUrl: studioMaterials.imageUrl })
    .from(studioMaterials).where(and(isNull(studioMaterials.deletedAt), eq(studioMaterials.isActive, true))).orderBy(asc(studioMaterials.name))
  const ours = ownForBoard(own, ask, 2)
  const swatches: MaisonBoardSwatch[] = [
    ...ours.map((m) => { const image = materialImage(m); return { key: `own:${m.id}`, name: m.name, sub: `${m.category} · ours`, css: image ? `center / cover no-repeat url("${image}")` : m.hex, hex: m.hex, own: true, image } }),
    ...boardFinishes(ask, 6 - ours.length).map((item) => { const m = fromCatalogue(item); return { key: item.id, name: item.name, sub: item.category, css: chipCss(m), hex: m.hex, own: false, pattern: m.pattern ?? null } }),
  ].slice(0, 6)   // six: two rows in the sheet, one in the dock
  const palette = style ? style.colorPalette.slice(0, 5) : [...new Set(swatches.map((s) => s.hex))].slice(0, 5)

  /* ── what each picture is, said once ── */
  const said = [
    pictures.some((p) => p.kind === 'version') ? `${possessive(first)} pictures are their own versions in the AI Visualizer` : null,
    pictures.some((p) => p.kind === 'sample') ? `the rooms are the AI Visualizer’s sample rooms, made ahead in ${lookName}` : null,
    `the finishes are from its catalogue${ours.length ? ' and your Settings › Materials' : ''}`,
  ].filter((x): x is string => !!x)
  const noLookPictures = lookName && !SAMPLE_ROOMS.some((r) => r.looks[lookName]) && !pictures.length
  const note = `${sentence(said.join('; '))}.${noLookPictures ? ` No sample room is drawn in ${lookName} — the AI Visualizer draws a room of yours in it from a photo.` : ''}`
  const board: MaisonBoard = {
    title: style ? style.name : title,
    line: style ? (ask.from === 'words' ? `The closest look to “${title.toLowerCase()}” — ${style.description.toLowerCase()}` : ask.from === 'lead' ? `${possessive(first)} style on record — ${style.description.toLowerCase()}` : style.description) : undefined,
    pictures, swatches, palette, note,
    ...(client && !c.desk ? { save: { leadId: client.id, client: first!, name: boardFileName(`${title}${client ? ` for ${client.name}` : ''}`) } } : {}),
  }
  const doors: MaisonDoor[] = [
    door ?? { label: 'Open the AI Visualizer', href: go(c, '/visualizer'), testId: 'maison-board-visualizer' },
    ...(ours.length || !own.length ? [] : [{ label: 'Settings › Materials', href: go(c, '/company/materials') }]),
  ]
  const others = STYLE_NAMES.filter((n) => n !== lookName && (RENDERED_STYLES as readonly string[]).includes(n)).slice(0, 3)
  return {
    title: style && ask.from !== 'words' ? `A ${title} moodboard${client ? ` for ${first}` : ''}` : `${title}${client ? ` for ${first}` : ''}`,
    text: client ? `Pictures, finishes and colours for ${first} — save the board to their Files, or open their design for its own Moodboard.` : 'Pictures, finishes and colours — open the AI Visualizer to make it in a room of yours.',
    board, doors,
    chips: others.map((n) => `A ${n} moodboard${client ? ` for ${first}` : ''}`),
  }
}
