import { planFromTemplate } from '@/lib/planner/templates'
import { lookLabel, type Look, type PlaceRoom } from '@/lib/planner/photo'
import { styleByName } from '@/lib/visualizer/styles'

/*
 * (REG-2800) Tools › Floorplan to 3D Isometric — 1.0's module (`/tools/floorplan-3d-isometric`, Beta; spec docs/features/floorplan-3d/spec.md on
 * deployment/qanvast · plg) on its own page again: a floor-plan photo, straightened and cleaned in the browser; the rooms it holds; Dollhouse or
 * Top-down; an image model draws the 3D view to download. Pure and client-safe — the page, its ghost and the probe read it.
 *
 * The prototype has no image model, so (his pick 2026-10-23, "Sample floor plans with ready-made renders") sample plans carry views made ahead by
 * the image model 1.0 uses (Nano Banana 2 on Weave, 1.0's prompts — scripts/floorplan-3d/sample-inputs.mts), and say so; a studio's own plan is straightened for real and the page says plainly that reading its rooms
 * and drawing it need the image model (the seam: lib/floorplan-3d/service.ts `setFloorplanRenderer`). Nothing is charged — 1.0 charged none.
 */

export type { Look, PlaceRoom }

/** 1.0's two looks, in its words (`STYLE_OPTIONS`), with its two example pictures. */
export const LOOK_CHOICES: readonly { value: Look; label: string; line: string; example: string }[] = [
  { value: 'dollhouse', label: 'Dollhouse', line: 'Angled cutaway — walls with height, the classic 3D look.', example: '/floorplan-3d/look-dollhouse.jpg' },
  { value: 'top', label: 'Top-down', line: 'Straight-down view — reads like the plan, fully furnished.', example: '/floorplan-3d/look-top.jpg' },
]

export type SamplePlan = {
  key: string
  /** the home it is — the card's name and the download's */ name: string
  /** what kind of picture it is — the card's second line */ line: string
  /** the plan as a studio would receive it */ plan: string
  /** the planner flat it is drawn from — its rooms are the "We found" chips */ template: string
  /** the ready-made renders, per look — Regenerate shows the next take */ renders: Record<Look, readonly string[]>
}
const takes = (key: string, look: Look, n: number) => Array.from({ length: n }, (_, i) => `/floorplan-3d/samples/${key}-${look}-${i + 1}.jpg`)
/** The sample plans: S28's photo of a printed HDB 4-Room on a desk (what the straightening is for) and two plans saved from a PDF
    (scripts/floorplan-3d/sample-plans.mts), each a planner flat so its rooms are its own. A sample shows only once it has views, and offers
    only the looks it has (his call 2026-10-23, "Ship HDB 4-Room only": Weave's free runs drew the HDB 4-Room's two Dollhouse takes; the rest
    wait for renders — add the files and their count here and the sample or the look appears). *(invented copy: the names' second lines)* */
export const SAMPLE_PLANS: readonly SamplePlan[] = [
  { key: 'hdb-4-room', name: 'HDB 4-Room', line: 'A photo of a printed plan, taken at an angle', plan: '/planner/demo/floor-plan-photo-waterway-sunrise.jpg', template: 'hdb-4', renders: { dollhouse: takes('hdb-4-room', 'dollhouse', 2), top: [] } },
  { key: 'hdb-3-room', name: 'HDB 3-Room', line: 'A plan saved from a PDF', plan: '/floorplan-3d/samples/hdb-3-room.png', template: 'hdb-3', renders: { dollhouse: [], top: [] } },
  { key: 'condo-3-bedroom', name: 'Condo 3-Bedroom', line: 'A plan saved from a PDF, with a balcony', plan: '/floorplan-3d/samples/condo-3-bedroom.png', template: 'condo-3', renders: { dollhouse: [], top: [] } },
]
/** The looks a sample has views for, in 1.0's order. */
export const sampleLooks = (s: SamplePlan) => LOOK_CHOICES.filter((l) => s.renders[l.value].length > 0)
/** (2026-10-27) Why a look can't be picked, or null when it can: both looks are always offered (1.0), and a sample without views of one says
    so in its card — a studio's own plan is drawn in either by the image model. *(invented copy)* */
export const lookNotReady = (s: SamplePlan | null, look: Look): string | null =>
  s && !s.renders[look].length ? `This sample has no ${lookLabel(look).toLowerCase()} view yet` : null
/** The samples the page offers — those with a view to show. */
export const READY_SAMPLES: readonly SamplePlan[] = SAMPLE_PLANS.filter((s) => sampleLooks(s).length > 0)
export const samplePlan = (key: string | null | undefined) => SAMPLE_PLANS.find((s) => s.key === key) ?? null
/** A sample's rooms — its plan's own, from the flat it is drawn from. */
export const sampleRooms = (s: SamplePlan): PlaceRoom[] => planFromTemplate(s.template).rooms.map((r) => ({ name: r.name, kind: r.kind }))

/** "HDB 4-Room — Dollhouse.jpg" — the download, named for the plan and the look (1.0 saved every render as "3d-floor-plan.png"). */
export const renderFileName = (name: string, look: Look, ext: string) => `${name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Floor plan'} — ${lookLabel(look)}.${ext}`

/** The largest picture a studio's own plan may be (1.0's input cap, 10 MB). */
export const PLAN_MAX_BYTES = 10 * 1024 * 1024

/** The page's words, once — the page and its ghost both set them (REG-708: a ghost's bars wrap where the page's words do). 1.0's own words
    where it had them (its subtitle, How it works, the upload box, the pipeline's three steps). */
export const FP3D_WORDS = {
  title: 'Floorplan to 3D Isometric',
  hero: 'Turn any floor plan photo into a marketing-ready 3D view',
  sub: 'Dollhouse or Top-down — in under a minute.',   // (the calm UI build, 6-22) the looks by the cards' own names
  steps: [
    ['Upload any photo of a floor plan', ' — we straighten and clean it automatically.'],
    ['We read the rooms', '; you confirm the counts with one glance.'],
    ['Pick Dollhouse or Top-down', ' and get the 3D view in about 30 seconds.'],   // (the calm UI build, 6-22) the looks by the cards' own names
  ] as const,
  drop: 'Drop the floor plan here or browse',
  dropHelp: 'A photo is fine — any angle, even a picture of paper on a desk. JPG, PNG, WebP, HEIC or PDF.',
  get: 'What you’ll get',
  samples: 'Or try a sample plan',
  pipeline: ['Read the plan', 'Confirm the rooms', '3D render'] as const,
  /** (2026-10-27, REG-3073) the prototype's two lines about a studio's own plan — before the upload (under the drop box), and after it
      *(invented copy)* */
  prototypeHint: 'In this demo, your own plan is straightened but not drawn in 3D — the sample plan goes all the way.',
  held: 'Your plan is ready for its next step: reading the rooms and drawing it in 3D. That step isn’t part of this demo — the sample plan shows the result.',
  /** under a sample's view — its name, and that its views were made ahead (the restore 2026-10-31, R-379: back from the calm UI build's
      "Sample plan — ready-made views") */
  sampleNote: (name: string) => `Sample · ${name} — its views were made ahead with the image model the live app uses.`,
  /** (the calm UI build, 6-22) the wait for a sample's view */
  sampleWait: 'A sample plan’s views are ready-made — a moment.',
}

/* ── (UAT round 2026-11-02, row 632 — Builders Plus: "Allow them to choose colour, add scale to the Floor plan with naming, etc.") ──────────
   1.0 drew every plan in its prompt's own look ("modern, tasteful interior style", LOCKED_ISO_PROMPT) and wrote NO TEXT on the render — no
   colour choice, no names, no scale. 2.0 adds the three where they can be true:
   · **Colours** — picked on Confirm and sent with the render through the image model's slot (lib/floorplan-3d/service.ts `render({ colours })`):
     the model's own choice (1.0's), a few of the AI Visualizer's styles as palettes (the house's one vocabulary of looks), and the studio's
     own materials from Company › Materials when it has any. A sample's views were drawn ahead in the model's own colours, and say so.
   · **Room names and a scale** — drawn by 2.0 over a Top-down view whose rooms the model placed (`labels` · `scale` on its answer); a
     Dollhouse view's angle doesn't map, so it offers the 3D Space Planner, which traces the plan with names, sizes and a ruler (S28). ── */

/** A colour choice as the render request carries it: its palette (wall · accent · wood · metal · pop, the Visualizer's order) and, for the
    studio's own, its materials by name. An empty palette is the model's own choice. */
export type PlanColours = { key: string; label: string; palette: string[]; materials?: { name: string; category: string; hex: string }[] }
export type ColourChoice = PlanColours & { /** the card's line */ line: string }
/** The model's own choice — what 1.0 drew, and what every sample was drawn in. */
export const MODEL_COLOURS = 'model'
/** The studio's materials, when it has any. */
export const OWN_COLOURS = 'ours'
/** The AI Visualizer's styles offered as palettes — light, warm, neutral and dark, one each. */
export const COLOUR_STYLES = ['Scandinavian', 'Japandi', 'Modern', 'Industrial'] as const
/** A studio material the choice can carry (Company › Materials, active). */
export type PlanMaterial = { name: string; category: string; hex: string }
const HEX = /^#[0-9a-f]{6}$/i

/** The colour choices, in their order: the model's own, the four palettes, then the studio's materials when there are any. *(invented copy:
    the model's card and the materials' card)* */
export function colourChoices(materials: readonly PlanMaterial[]): ColourChoice[] {
  const out: ColourChoice[] = [{ key: MODEL_COLOURS, label: 'The model’s choice', line: 'Modern and neutral — what it draws when you don’t pick', palette: [] }]
  for (const name of COLOUR_STYLES) {
    const st = styleByName(name)
    if (st) out.push({ key: st.id, label: st.name, line: st.description, palette: st.colorPalette.filter((h) => HEX.test(h)).slice(0, 5) })
  }
  const mine = materials.filter((m) => HEX.test(m.hex) && m.name.trim()).slice(0, 8)
  if (mine.length) out.push({ key: OWN_COLOURS, label: 'Our materials', line: `${mine.slice(0, 3).map((m) => m.name).join(' · ')}${mine.length > 3 ? ` +${mine.length - 3}` : ''} — from Settings › Materials`, palette: mine.slice(0, 5).map((m) => m.hex), materials: mine.map((m) => ({ name: m.name, category: m.category, hex: m.hex })) })
  return out
}
/** What a sample's colour choices say: its views were drawn in the model's own colours, so only that one is pressable. *(invented copy)* */
export const SAMPLE_COLOURS = 'This sample’s views were drawn in the model’s own colours — the others are for your own plan.'
/** The neutral swatches the model's own choice is drawn with on its card — the greys 1.0's prompt asks of its background, not a promise. */
export const MODEL_SWATCHES = ['#F5F5F5', '#E0E0E0', '#BDBDBD', '#9E9E9E', '#616161'] as const

/** A room's name over a Top-down view: where the model placed it (its middle, 0…1 of the picture) and its floor area when the plan's size
    was read. */
export type PlanLabel = { name: string; area: string | null; x: number; y: number }
/** The plan's size on the picture: `metres` along the picture's width is `share` of it. */
export type PlanScale = { metres: number; share: number }
/** The scale bar: a round length (0.5 · 1 · 2 · 5 · 10 · 20 m) as long as it can be within a third of the picture's width, and its words. */
export function scaleBar(s: PlanScale | null | undefined): { metres: number; share: number; label: string } | null {
  if (!s || !(s.metres > 0) || !(s.share > 0) || !Number.isFinite(s.metres / s.share)) return null
  const perMetre = s.share / s.metres
  const fits = [0.5, 1, 2, 5, 10, 20].filter((m) => m * perMetre <= 1 / 3)
  const m = fits.length ? fits[fits.length - 1]! : 0.5
  const share = m * perMetre
  if (share < 0.03 || share > 0.9) return null
  return { metres: m, share, label: m < 1 ? `${m * 100} cm` : `${m} m` }
}
/** The labels a view can show: a Top-down view's rooms that sit on the picture, each named; none on a Dollhouse view — its angle doesn't map. */
export function labelsFor(look: Look, labels: readonly PlanLabel[] | null | undefined): PlanLabel[] {
  if (look !== 'top' || !labels) return []
  return labels.filter((l) => l && typeof l.name === 'string' && l.name.trim() && l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= 1).slice(0, 40)
}
/** The door to the 3D Space Planner — for a view without names and a scale, and for a studio's own plan the prototype doesn't draw. *(invented copy)* */
export const PLANNER_DOOR = {
  title: 'Room names and a scale',
  line: 'The 3D Space Planner traces this plan with its room names, sizes and a ruler — and the finishes you pick.',
  held: 'Or trace it in the 3D Space Planner — its room names, sizes and a ruler, in 3D.',
  button: 'Open in 3D Space Planner',
} as const
