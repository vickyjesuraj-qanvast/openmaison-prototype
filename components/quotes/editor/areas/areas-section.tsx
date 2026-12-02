'use client'

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ClipboardEvent, type Dispatch, type FocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type SetStateAction } from 'react'
import { Button, Checkbox, Link, SegmentedButton, SegmentedButtonItem, Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { InfoTip } from '@/components/om/info-tip'
import { TextField } from '@/components/om/text-field'
import { Chips } from '@/components/om/chips'
import { Dialog } from '@/components/om/dialog'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { TABLET_DOWN, useMediaQuery } from '@/lib/breakpoint'
import { isRefusal, type Refusal } from '@/lib/company/template-rules'
import type { LeadFile, QuoteItem } from '@/lib/db/schema'
import { cleanName, editFigure, excludedOf, figure, fromUnit, isAreaUnit, isExclusion, lineCount, linesUsing, measuresOf, parseRef, readTyped, showsLevel, UNIT_LABEL, valueOf, AREA_UNITS, type AreaShape, type AreaUnit, type HomeAreas, type Measure, type MeasureFrom, type MeasureKey, type Room } from '@/lib/areas/model'
import { ceilingOf, ceilingOk, ceilingText, floorWorked, heightOf, isNewRoomName, levelSuggestions, hasSize, lengthOk, lengthText, roomNameSuggestions, usualFor, usualRooms, wallWorked, type ProposedRoom } from '@/lib/areas/sizes'
import { keptWords } from '@/lib/areas/words'
import { looksLikeFloorPlan } from '@/lib/planner/photo'
import { addMeasure, addRoom, addRooms, changeRooms, deleteRoom, deleteRooms, duplicateRooms, layoutRooms, renameMeasure, orderRooms, readHomeAreas, removeMeasure, setCeiling, setExclusionArea, setOpeningsEstimate, undoAreas, updateRoom, type AreasDone, type AreasUndo, type RoomPatch } from '@/app/leads/areas-actions'
import { SectionCard } from '../section-card'
import { atEdge, focusCell } from '../items/grid-keys'
import { useRowDrag, type DragRow } from '../items/row-drag'
import { parseBlock } from '@/lib/quotes/clipboard'
import { pastedMm, readSum, roomsFromBlock, sumTyped } from '@/lib/areas/paste'
import { areaWorking, workFigure, type Working } from '@/lib/areas/working'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import drawerStyles from '@/components/om/column-settings.module.css'
import { useTableColumns, type TableColumnDef } from '@/components/om/table-columns'
import { DetailBulkBar } from '@/components/leads/tasks/detail-bulk-bar'
import { copyText } from '@/lib/clipboard'
import { toTsv } from '@/lib/quotes/clipboard'
import { roomAcross, roomDown } from './areas-keys'
import { coverNote, useNoteCover } from './typical-note'
import { leadFileAsFile, readPlanFile } from './read-plan-file'
import { ReviewRooms, type ReviewRow, type ReviewState } from './review-rooms'
import styles from './areas.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/**
 * (UAT round 2026-11-01, wave B — item 2: "The home's areas, kept on the lead"; Urban Home's rows 500 · 588 · 572 · 577 · 644 and Q-N6) The quote
 * editor's "Home & areas" section, right after General info (his answer on row 572: a section of its own, not the left panel).
 *
 * (Dane's Home & areas round, 2026-11-05 — the ideation page https://claude.ai/artifact/GS5DLHdabQha5RjVtRbf59; waits for Vicky's sign-off in
 * HOME-AREAS-REVIEW-2026-11-05.md) Rooms are measured the way a designer measures and filled from what the studio already has:
 *   · an empty home offers its ways in — Read the floor plan (a plan in the lead's Files, or one picked), the lead's 3D layout, the usual rooms
 *     for its property type, or rooms typed by hand — and every reading goes through a review before anything is saved (`review-rooms.tsx`);
 *   · the desk's table: Room · Length × Width (mm) · Floor · Wall · the home's named measures, in ONE unit with a switch (m² · ft² · mm², per
 *     browser — row 500's mm² one press away), Source while a figure came from somewhere, Used by once a line follows a room, and a Total row.
 *     Every box is drawn as a box; Floor and Wall worked out from the size read in grey until typed over;
 *   · the foot says how walls are worked out (the home's ceiling height, with Change) and how a line follows a room (= in its Qty);
 *   · ≤1024 the rooms stay cards and a room opens in a sheet, now with its length and width first.
 * The key lives on the LEAD (`lead_rooms`); drafts follow a change with an Undo; a quote the client already has keeps its figures until revised.
 */

/* the unit the table shows, per browser (`om.areas.unit`) — read through a store so the server's first frame (m²) never mismatches */
const UNIT_KEY = 'om.areas.unit'
const unitListeners = new Set<() => void>()
function readUnit(): AreaUnit { try { const v = localStorage.getItem(UNIT_KEY); return isAreaUnit(v) ? v : 'm2' } catch { return 'm2' } }
function writeUnit(u: AreaUnit) { try { localStorage.setItem(UNIT_KEY, u) } catch { /* the choice lasts this visit */ } unitListeners.forEach((f) => f()) }
const useAreaUnit = (): AreaUnit => useSyncExternalStore((f) => { unitListeners.add(f); return () => { unitListeners.delete(f) } }, readUnit, () => 'm2')

/** A lead's file that reads as a floor plan (its name or its folder), PDFs and pictures only. */
function planFilesOf(files: readonly LeadFile[]): LeadFile[] {
  const folder = new Map(files.filter((f) => f.kind === 'folder').map((f) => [f.id, f.name]))
  return files.filter((f) => f.kind !== 'folder' && !f.deletedAt && looksLikeFloorPlan(f.name, f.parentId ? [folder.get(f.parentId) ?? ''] : []))
}

export function AreasCard({ quoteId, leadId, leadName, propertyType, files = [], home, setHome, open, onToggle, lines, onReload, onShowLines, follows = true, locked = false }: {
  quoteId: string
  /** This quote follows its areas (a Draft) — else its linked lines keep their figures until it is revised, and the room's sheet (a phone) and the section's note (the desk) say so. */
  follows?: boolean
  /** (Cut 9 2026-11-07) A Confirmed or Signed quote: its lines are locked (`keepsItsLines`), so the section's how-to lines rest. The rooms are the home's and stay editable. */
  locked?: boolean
  leadId: string
  leadName: string
  /** (Dane's round) the home's property type — the usual rooms and sizes come from the planner's flat for it */
  propertyType?: string | null
  /** (Dane's round) the lead's files — a floor plan among them is offered to read */
  files?: readonly LeadFile[]
  home: HomeAreas
  setHome: Dispatch<SetStateAction<HomeAreas>>
  open: boolean
  onToggle: () => void
  /** This quote's lines, live — "Used by n lines". */
  lines: QuoteItem[]
  /** A write moved (or unlinked) lines of this quote — the Items card reads its lines again. */
  onReload: () => void
  /** "Used by 3 lines": the Items table shows only those lines, under these words (item 7's Show lines). */
  onShowLines: (ids: string[], label: string) => void
}) {
  const snackbar = useSnackbar()
  const touch = useMediaQuery(TABLET_DOWN)
  const unit = useAreaUnit()
  /* (Cut 9 2026-11-07 — Dane's item 25) Okay covers the rooms typical at that moment; a typical room added afterwards brings the note, the ⚠ and the
     yellow figures back for that room alone (lib/areas/note-cover.ts). A home dismissed in the old format: its rooms at this first read are covered. */
  const cover = useNoteCover(leadId)
  useEffect(() => { if (cover === '*') coverNote(leadId, home.rooms.map((r) => r.id)) }, [cover, leadId, home.rooms])
  const marked = (room: Pick<Room, 'id'>) => cover !== '*' && !cover.has(room.id)
  const noteRooms = home.rooms.filter((r) => r.source === 'usual' && marked(r))
  const finger = useMediaQuery('(hover: none)')
  const measures = useMemo(() => measuresOf(home.shape), [home.shape])
  const [levelFor, setLevelFor] = useState<string | null>(null)   // a room's ⋮ › Set its level: the column (or the field) comes in for it
  const levels = showsLevel(home.rooms) || levelFor !== null
  const [measureOpen, setMeasureOpen] = useState(false)
  const [ceilingOpen, setCeilingOpen] = useState(false)
  const [roomOpen, setRoomOpen] = useState<string | null>(null)   // ≤1024: the room in its sheet
  const [focusId, setFocusId] = useState<{ id: string; n: number } | null>(null)
  const [review, setReview] = useState<ReviewState | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const first = leadName.trim().split(/\s+/)[0] ?? leadName
  const planFiles = useMemo(() => planFilesOf(files), [files])
  const usual = useMemo(() => usualRooms(propertyType), [propertyType])
  /* ── writes: in order, one after the other; the key the server answers lands once nothing else waits (a figure typed meanwhile is kept) ── */
  const pending = useRef(0)
  const chain = useRef<Promise<unknown>>(Promise.resolve())
  const undo = (u: AreasUndo) => {
    void (async () => {
      try {
        const r = await undoAreas(u, quoteId)
        if (isRefusal(r)) { snackbar({ message: couldnt('undo', r.error) }); return }
        setHome(r.home)
        if (r.reload) onReload()
      } catch (e) { snackbar({ message: couldnt('undo', refusalOf(e)) }) }
    })()
  }
  const write = <T extends AreasDone>(what: string, fn: () => Promise<T | Refusal>): Promise<T | null> => {
    pending.current++
    const p = chain.current.then(async () => {
      let r: T | Refusal
      try { r = await fn() } catch (e) { r = { error: refusalOf(e) ?? '' } }
      pending.current--
      if (isRefusal(r)) {
        snackbar({ message: couldnt(what, r.error || null) })
        try { const back = await readHomeAreas(leadId); if (!isRefusal(back)) setHome(back) } catch { /* the key stays as typed until the next read */ }
        return null
      }
      if (pending.current === 0) setHome(r.home)
      if (r.reload) onReload()
      if (r.message) snackbar({ message: r.message, actionLabel: 'Undo', onAction: () => undo(r.undo) })
      return r
    })
    chain.current = p.catch(() => null)
    return p
  }
  const patchLocal = (roomId: string, p: RoomPatch) => setHome((h) => ({ ...h, rooms: h.rooms.map((r) => (r.id === roomId ? patched(r, p, h.ceilingMm ?? null, !!h.shape.noOpenings) : r)) }))
  const patch = (room: Room, p: RoomPatch, what: string) => { patchLocal(room.id, p); void write(what, () => updateRoom(room.id, p, quoteId)) }
  const setFigure = (room: Room, m: Measure, u: AreaUnit, value: number | null) => patch(room, { set: { m: m.key, unit: u, value } }, `change ${possessive(room.name)} ${m.name.toLowerCase()}`)
  const setSize = (room: Room, side: 'length' | 'width' | 'height', value: number | null) => patch(room, { size: { [side]: value } }, `change ${possessive(room.name)} size`)
  const add = (afterId?: string) => {
    void write('add the room', () => addRoom(leadId, { afterId: afterId ?? null, quoteId })).then((r) => { if (r && 'id' in r) { if (touch) setRoomOpen(String(r.id)); else setFocusId((f) => ({ id: String(r.id), n: (f?.n ?? 0) + 1 })) } })
  }
  const remove = (room: Room) => { setHome((h) => ({ ...h, rooms: h.rooms.filter((r) => r.id !== room.id) })); setRoomOpen(null); void write(`remove ${room.name}`, () => deleteRoom(room.id, quoteId)) }
  const dropMeasure = (m: Measure) => void write(m.named ? `delete ${m.name}` : `hide ${m.name}`, () => removeMeasure(leadId, m.key, quoteId))
  /* (Cut 9 2026-11-07, a bug fix — the house rule, sweep 2026-09-25) the dialog closes once its save lands: a name refused keeps what was typed */
  const newMeasure = async (name: string, from: MeasureFrom = 'wall') => { const r = await write(from === 'none' ? 'add the measurement' : 'add the exclusion', () => addMeasure(leadId, name, quoteId, from)); if (r) setMeasureOpen(false) }
  const moveExclusion = (m: Measure, to: MeasureFrom) => void write(`move ${m.name}`, () => setExclusionArea(leadId, m.key, to, quoteId))
  /* (Dane, 2026-11-06) an exclusion's head ⋮ › Rename… — the dialog closes once the name lands; a refusal keeps it open with the rule */
  const [renaming, setRenaming] = useState<Measure | null>(null)
  const renameExclusion = async (m: Measure, name: string): Promise<string | null> => {
    let r: Awaited<ReturnType<typeof renameMeasure>>
    try { r = await renameMeasure(leadId, m.key, name, quoteId) } catch (e) { r = { error: refusalOf(e) ?? '' } }
    if (isRefusal(r)) return r.error || couldnt(`rename ${m.name}`, null)
    setHome(r.home)
    if (r.message) snackbar({ message: r.message, actionLabel: 'Undo', onAction: () => undo(r.undo) })
    setRenaming(null)
    return null
  }
  const saveCeiling = (mm: number | null) => { setCeilingOpen(false); void write('change the usual height', () => setCeiling(leadId, mm, quoteId)) }

  /* ── the ways in: every one ends in the review (nothing is saved until "Add n rooms") ── */
  const openArea = () => { if (!open) onToggle() }
  const reviewUsual = () => {
    openArea()
    setReview({ title: `Typical room measurements for ${usual.flatName === 'Landed house' ? 'a landed house' : `an ${usual.flatName}`}`, subtitle: 'Data on dimensions taken from the 3D Planner tool.', ceilingMm: home.ceilingMm ?? null,
      rows: usual.rooms.map((r) => ({ ...r, ticked: true })) })   // (invented copy)
  }
  const reviewLayout = async () => {
    openArea()
    setReview({ title: 'Rooms from the 3D layout', ceilingMm: home.ceilingMm ?? null, rows: [], reading: true })   // (invented copy)
    try {
      const r = await layoutRooms(leadId)
      if (isRefusal(r)) { setReview({ title: 'Rooms from the 3D layout', ceilingMm: null, rows: [], error: r.error }); return }
      setReview({ title: `Rooms from ${r.name}`, subtitle: 'Their walls, doors and windows come with them', ceilingMm: home.ceilingMm ?? null, rows: r.rooms.map((x) => ({ ...x, ticked: true })) })   // (invented copy)
    } catch (e) { setReview({ title: 'Rooms from the 3D layout', ceilingMm: null, rows: [], error: couldnt('read the layout', refusalOf(e)) }) }
  }
  const reviewPlan = async (file: File | null) => {
    if (!file) { snackbar({ message: 'Couldn’t open that file' }); return }   // (invented copy)
    openArea()
    const title = `Rooms from ${file.name}`
    setReview({ title, ceilingMm: home.ceilingMm ?? null, rows: [], reading: true })
    const read = await readPlanFile(file)
    if ('error' in read) { setReview({ title, ceilingMm: null, rows: [], error: read.error }); return }
    if (!read.rooms.length) {
      setReview({ title, ceilingMm: null, rows: [], error: `No room names found on ${file.name}. A clearer photo or a PDF reads better — or start from the usual rooms for ${usual.flatName}.` })   // (invented copy)
      return
    }
    /* each room read: its printed size; no size printed → the usual size for its kind, said so; then the usual rooms the plan didn't name, unticked */
    const rows: ReviewRow[] = read.rooms.map((r) => {
      if (r.lengthMm && r.widthMm) return { name: r.name, kind: r.kind, lengthMm: r.lengthMm, widthMm: r.widthMm, floorM2: r.floorM2, openingsM2: null, source: 'plan', ticked: true, note: `“${r.sizeText}” on the plan` }
      if (r.floorM2 !== null) return { name: r.name, kind: r.kind, lengthMm: null, widthMm: null, floorM2: r.floorM2, openingsM2: null, source: 'plan', ticked: true, note: `“${r.sizeText}” on the plan · no lengths, so no wall area` }
      const u = usualFor(r.kind, propertyType)
      return u ? { ...u, name: r.name, ticked: true, note: 'No size printed · a typical size' } : { name: r.name, kind: r.kind, lengthMm: null, widthMm: null, floorM2: null, openingsM2: null, source: 'plan', ticked: true, note: 'No size printed' }   // (invented copy)
    })
    const left = new Map<string, number>()
    for (const r of read.rooms) left.set(r.kind, (left.get(r.kind) ?? 0) + 1)
    for (const u of usual.rooms) {
      const k = u.kind ?? ''
      const n = left.get(k) ?? 0
      if (n > 0) { left.set(k, n - 1); continue }
      rows.push({ ...u, ticked: false, note: 'Not found on the plan' })   // (invented copy)
    }
    const shownTotal = read.totalM2
    setReview({ title, subtitle: 'Read from the words on the plan — check each room before adding it. You can still change its measurements after.', ceilingMm: read.ceilingMm ?? home.ceilingMm ?? null, rows,
      foot: shownTotal ? `the plan says ${figure(shownTotal, unit)} ${UNIT_LABEL[unit]}` : undefined })   // (invented copy)
  }
  const readLeadFile = async (f: LeadFile) => { void reviewPlan(await leadFileAsFile(f.id, f.name, f.mime)) }
  const saveReview = (rows: ProposedRoom[], ceilingMm: number | null) => { setReview(null); void write('add the rooms', () => addRooms(leadId, rows, { quoteId, ceilingMm })) }

  /* a room just added takes the caret in its name, its words selected (the Items table's attention, REG-573) */
  useEffect(() => {
    if (!focusId) return
    let tries = 0
    const tick = () => {
      const el = document.querySelector<HTMLInputElement>(`[data-areas] [data-room-id="${CSS.escape(focusId.id)}"] input[data-col="name"]`)
      if (!el) { if (++tries < 40) requestAnimationFrame(tick); return }
      el.focus(); el.select()
    }
    requestAnimationFrame(tick)
  }, [focusId])

  const usedBy = (roomId: string) => linesUsing(lines.filter((l) => l.kind !== 'group'), roomId)
  const showUsed = (room: Room) => { const ids = usedBy(room.id).map((l) => l.id); if (ids.length) onShowLines(ids, `Lines using ${room.name}`) }   // (invented copy)

  /* ── (Dane, 2026-11-06) the desk's table follows the Items table: Column settings, ticks + bulk bar, fill down, paste, rows dragged ── */
  const tableMeasures = useMemo(() => measuresOf({ ...home.shape, hidden: [] }), [home.shape])   // Floor and Wall hide per member, in Column settings
  const anyUsed = home.rooms.some((r) => usedBy(r.id).length > 0)
  const colDefs = useMemo<TableColumnDef[]>(() => [
    { key: 'name', label: 'Room / Area', track: '', locked: true },
    ...(levels ? [{ key: 'level', label: 'Level', track: '' }] : []),
    { key: 'length', label: 'Length', track: '' }, { key: 'width', label: 'Width', track: '' }, { key: 'height', label: 'Height', track: '' },
    /* (Cut 9 2026-11-07) Floor and Wall, then a measure of the studio's own (Ceiling, Skirting), a figure like theirs */
    ...tableMeasures.filter((m) => !isExclusion(m)).map((m) => ({ key: `m:${m.key}`, label: columnName(m), track: '' })),
    ...(anyUsed ? [{ key: 'used', label: 'Used by', track: '' }] : []),
    /* (Dane, 2026-11-06) the added columns that come off an area are exclusions, the table's right-most group */
    ...tableMeasures.filter(isExclusion).map((m) => ({ key: `m:${m.key}`, label: `${m.name} (excluded)`, track: '' })),
  ], [levels, anyUsed, tableMeasures])
  const C = useTableColumns('quote-areas', colDefs)
  /* (Cut 9 2026-11-07, a bug fix) ⋮ › Set level on a table whose member hid Level in Table settings: the press had nowhere to land. It brings the column back. */
  const levelOff = C.all.some((c) => c.key === 'level' && !c.visible)
  useEffect(() => { if (levelFor && levelOff) C.save(C.all.map((c) => (c.key === 'level' ? { ...c, visible: true } : c))) })
  const cols = colDefs.map((d) => d.key).filter((k) => C.columns.some((c) => c.key === k))   // (Dane, 2026-11-06) show / hide only: the table's own order, whatever an earlier order saved
  const [colsOpen, setColsOpen] = useState(false)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const selected = useMemo(() => new Set([...picked].filter((id) => home.rooms.some((r) => r.id === id))), [picked, home.rooms])
  const selectedRooms = home.rooms.filter((r) => selected.has(r.id))
  const [levelOpen, setLevelOpen] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const many = (n: number) => `${n} ${n === 1 ? 'room' : 'rooms'}`
  const colPatch = (key: string, from: Room): RoomPatch | null => {
    if (key === 'level') return { level: from.level ?? null }
    if (key === 'length' || key === 'width' || key === 'height') return { size: { [key]: from[key] ?? null } }
    const m = tableMeasures.find((x) => `m:${x.key}` === key)
    return m ? { set: { m: m.key, unit: 'm2', value: valueOf(from, m.key) } } : null
  }
  const writeMany = (what: string, patches: { id: string; patch: RoomPatch }[], adds: (ProposedRoom & { level?: string | null })[] = []) => {
    if (!patches.length && !adds.length) return
    setHome((h) => ({ ...h, rooms: h.rooms.map((r) => patches.filter((x) => x.id === r.id).reduce((acc, x) => patched(acc, x.patch, h.ceilingMm ?? null, !!h.shape.noOpenings), r)) }))
    void write(what, () => changeRooms(leadId, { patches, adds, quoteId }))
  }
  const fillDown = (key: string, from: Room, to: Room[]) => { const p = colPatch(key, from); if (p) writeMany('fill the rooms', to.map((t) => ({ id: t.id, patch: p }))) }
  /* a block pasted over the table: from the cell it lands in, across the visible columns and down the rooms; rows past the last become rooms */
  const pasteBlock = (roomId: string, key: string, block: string[][]) => {
    const editable = cols.filter((k) => k !== 'used')
    const start = editable.indexOf(key), r0 = home.rooms.findIndex((r) => r.id === roomId)
    if (start < 0 || r0 < 0) return
    const rows = block.length > 1 && (block[0] ?? []).every((c) => !c.trim() || readSum(c) === undefined) && (block[0] ?? []).some((c) => /room|area|name|level|length|width|height|floor|wall/i.test(c)) ? block.slice(1) : block   // a header row stays out
    const patches: { id: string; patch: RoomPatch }[] = []
    const adds: (ProposedRoom & { level?: string | null })[] = []
    rows.forEach((row, i) => {
      const room = home.rooms[r0 + i]
      const add: ProposedRoom & { level?: string | null } = { name: '', kind: null, lengthMm: null, widthMm: null, heightMm: null, floorM2: null, openingsM2: null, source: null, level: null }
      row.forEach((text, j) => {
        const k = editable[start + j]
        if (!k) return
        const t = text.trim()
        if (k === 'name') { if (!t) return; if (room) patches.push({ id: room.id, patch: { name: t } }); else add.name = t }
        else if (k === 'level') { if (room) patches.push({ id: room.id, patch: { level: t || null } }); else add.level = t || null }
        else if (k === 'length' || k === 'width' || k === 'height') {
          const mm = t ? pastedMm(t) : null
          if (t && mm === null) return
          if (room) patches.push({ id: room.id, patch: { size: { [k]: mm } } }); else if (k === 'length') add.lengthMm = mm; else if (k === 'width') add.widthMm = mm; else add.heightMm = mm
        } else {
          const m = tableMeasures.find((x) => `m:${x.key}` === k)
          const v = readSum(t)
          if (!m || v === undefined) return
          if (room) patches.push({ id: room.id, patch: { set: { m: m.key, unit, value: v } } }); else if (m.key === 'floor' && v !== null) add.floorM2 = fromUnit(v, unit)
        }
      })
      if (!room && (add.name || add.lengthMm || add.widthMm || add.floorM2)) adds.push(add)
    })
    writeMany('paste the rows', patches, adds)
  }
  const reorder = (ids: string[]) => {
    setHome((h) => ({ ...h, rooms: ids.map((id) => h.rooms.find((r) => r.id === id)).filter((r): r is Room => !!r) }))
    void write('move the room', () => orderRooms(leadId, ids, quoteId))
  }
  const removeTicked = () => {
    const ids = [...selected]
    setHome((h) => ({ ...h, rooms: h.rooms.filter((r) => !selected.has(r.id)) })); setPicked(new Set())
    void write(`remove ${many(ids.length)}`, () => deleteRooms(leadId, ids, quoteId))
  }
  const duplicateOne = (room: Room) => { void write(`duplicate ${room.name}`, () => duplicateRooms(leadId, [room.id], quoteId)) }   // (Dane, 2026-11-06) the row's ⋮ › Duplicate
  const duplicateTicked = () => {
    const ids = home.rooms.filter((r) => selected.has(r.id)).map((r) => r.id)
    setPicked(new Set())
    void write(`duplicate ${many(ids.length)}`, () => duplicateRooms(leadId, ids, quoteId))   // (Dane, 2026-11-06) each copy right under its room
  }
  const copyTicked = () => {
    const keys = cols.filter((k) => k !== 'used')
    const label = (k: string) => (k === 'name' ? 'Room / Area' : k === 'level' ? 'Level' : k === 'length' ? 'Length (mm)' : k === 'width' ? 'Width (mm)' : k === 'height' ? 'Height (mm)' : `${(() => { const m = tableMeasures.find((x) => `m:${x.key}` === k); return m ? columnName(m) : '' })()} (${UNIT_LABEL[unit]})`)
    const value = (k: string, r: Room): string | number | null => {
      if (k === 'name') return r.name
      if (k === 'level') return r.level ?? ''
      if (k === 'length' || k === 'width' || k === 'height') return lengthOk(r[k]) ? Math.round(r[k] as number) : null
      const m = tableMeasures.find((x) => `m:${x.key}` === k)
      const v = m ? valueOf(r, m.key, home.shape) : null   // Floor / Wall after exclusions; an exclusion as a minus
      return v === null ? null : (m && isExclusion(m) ? -1 : 1) * Number(editFigure(v, unit).replace(/,/g, ''))
    }
    const rows = [keys.map(label), ...selectedRooms.map((r) => keys.map((k) => value(k, r)))]
    void copyText(toTsv(rows)).then(() => snackbar({ message: `${many(selectedRooms.length)} copied, paste them into a sheet` }), () => snackbar({ message: couldnt('copy the rooms', null) }))   // (invented copy)
  }
  const reviewPasted = (text: string): string | null => {
    const rows = roomsFromBlock(text)
    if (!rows.length) return 'No rooms found. Copy the rows from your sheet, with each room’s name, length and width.'   // (invented copy)
    setPasteOpen(false); openArea()
    setReview({ title: `${rows.length === 1 ? '1 room' : `${rows.length} rooms`} from your sheet`, subtitle: 'Check each room before adding it. You can still change its measurements after.', ceilingMm: home.ceilingMm ?? null,
      rows: rows.map((r) => ({ ...r, ticked: true, note: r.lengthMm && r.widthMm ? undefined : 'No size in the sheet' })) })   // (invented copy)
    return null
  }
  const hidden = home.shape.hidden
  const floorTotal = home.rooms.reduce((n, r) => n + (r.floor ?? 0), 0)
  const note = home.rooms.length ? `${home.rooms.length} ${home.rooms.length === 1 ? 'room' : 'rooms'}${home.rooms.some((r) => r.floor !== null) ? ` · floor area ${figure(floorTotal, unit)} ${UNIT_LABEL[unit]}` : ''}` : null
  /* (Cut 9 2026-11-07 — Dane's C-06) a quote past Draft keeps its lines' quantities: the desk says what the phone's room sheet says, in the note place of the open section */
  const kept = follows ? 0 : lineCount(lines.filter((l) => l.kind !== 'group' && !!parseRef(l.qtyRef)))
  /* (Cut 9 2026-11-07 — Dane's C-05) only what is true: Enter past the last room adds one (`roomDown`'s 'add'), with a keyboard; Level is in Table settings only once
     the home uses levels (`colDefs`) and only while its member has it off. Never on a locked quote. */
  const hint = locked ? '' : [finger ? null : 'Enter adds another room', levelOff ? 'Level is in Table settings' : null].filter(Boolean).join(' · ')   // (invented copy)

  /* the ways in, as menu rows — the head's "Add rooms from…" and the touch ⋮ */
  const fromRows = (close: () => void) => (
    <>
      {planFiles.map((f) => <DropdownItem key={f.id} onSelect={() => { close(); void readLeadFile(f) }} testId="areas-read-lead-file">{`Read ${f.name}`}</DropdownItem>)}
      <DropdownItem onSelect={() => { close(); picker.current?.click() }} testId="areas-read-plan">{planFiles.length ? 'Read another floor plan…' : 'Read a floor plan…'}</DropdownItem>
      {home.layout ? <DropdownItem onSelect={() => { close(); void reviewLayout() }} testId="areas-from-layout">{`Rooms from ${home.layout.name}`}</DropdownItem> : null}
      <DropdownItem onSelect={() => { close(); reviewUsual() }} testId="areas-from-usual">{`Typical measurements for ${usual.flatName}`}</DropdownItem>
    </>
  )
  const fromRef = useRef<HTMLSpanElement>(null)
  const [fromMenu, setFromMenu] = useState(false)
  const measureRef = useRef<HTMLSpanElement>(null)
  const [barMenu, setBarMenu] = useState(false)
  /* (Dane, 2026-11-06) the unit switch is the house segmented button, as Tasks' "All · Leads · Projects" */
  const unitSwitch = (
    <span data-testid="areas-unit">
      <SegmentedButton aria-label="Show areas in" selectedKeys={[unit]} onSelectionChange={(keys) => { const k = [...keys][0]; if (typeof k === 'string' && isAreaUnit(k)) writeUnit(k) }}>
        {AREA_UNITS.map((u) => <SegmentedButtonItem key={u} id={u}>{UNIT_LABEL[u]}</SegmentedButtonItem>)}
      </SegmentedButton>
    </span>
  )
  /* (Dane, 2026-11-06 — invented copy) the section is a help, never a step: an "Optional" fact chip on the head's right side, while the home has no rooms */
  const optional = <span className={styles.optionalWord} data-testid="areas-optional">Optional</span>   // (Dane, 2026-11-11) plain words, as Terms' "Show in client view", no chip
  const tools = !home.rooms.length ? null : touch ? (
    <>
      <Tooltip label="Add room"><IconButton icon="add" label="Add room" variant="bare" onClick={() => add()} data-testid="areas-add-room" /></Tooltip>
      <span ref={measureRef}>
        <Tooltip label="More options" disabled={barMenu}><IconButton icon="more_vert" label="More options for Measurements" variant="bare" aria-haspopup="menu" aria-expanded={barMenu} onClick={() => setBarMenu((o) => !o)} data-testid="areas-more" /></Tooltip>
      </span>
      <PortalMenu open={barMenu} anchor={measureRef} onClose={() => setBarMenu(false)} role="menu" align="right" width={MENU_WIDTH.wide} sheetTitle="Measurements">
        {fromRows(() => setBarMenu(false))}
        <DropdownItem onSelect={() => { setBarMenu(false); setCeilingOpen(true) }}>{`Usual height · ${ceilingText(home.ceilingMm)}`}</DropdownItem>
        <DropdownItem onSelect={() => { setBarMenu(false); setMeasureOpen(true) }} testId="areas-add-measure">Other measurements</DropdownItem>
        {measures.filter((m) => m.named).map((m) => <DropdownItem key={`r-${m.key}`} onSelect={() => { setBarMenu(false); setRenaming(m) }}>{`Rename ${m.name}`}</DropdownItem>)}   {/* (Dane, 2026-11-06) a phone has no column heads: Rename here */}
        {measures.map((m) => <DropdownItem key={m.key} tone={m.named ? 'danger' : undefined} onSelect={() => { setBarMenu(false); dropMeasure(m) }}>{m.named ? `Remove ${m.name}` : `Hide ${m.name}`}</DropdownItem>)}   {/* (Dane, 2026-11-06) Remove, named here because the list holds every exclusion */}
      </PortalMenu>
    </>
  ) : (
    /* (the simplify pass 2026-11-02, REG-4565) on a folded section the head's buttons open it first — saved per quote, as a press on its line
       is — so the new room's name or the measure's dialog (inside the section's body) is in sight */
    <>
      {/* (Dane, 2026-11-06) a folded section hides the unit switch — there is nothing to show in a unit */}
      {/* (Dane, 2026-11-06) the Items table's Column settings: order and show, per member */}
      {open ? <Tooltip label="Table settings"><IconButton icon="tune" label="Table settings" onClick={() => setColsOpen(true)} data-testid="areas-columns" /></Tooltip> : null}
      {/* (Dane, 2026-11-06) one Add ▾ (Create ▾ at first) in place of "Add rooms from…" and "+ Add room" — the Items card's Create */}
      <span ref={fromRef}>
        <Button variant="primary" appearance="outlined" aria-haspopup="menu" aria-expanded={fromMenu}
                iconEnd={<span className={styles.chev} data-open={fromMenu || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
                onPress={() => { if (!open) onToggle(); setFromMenu((o) => !o) }} data-testid="areas-create">Add</Button>
      </span>
      <PortalMenu open={fromMenu} anchor={fromRef} onClose={() => setFromMenu(false)} role="menu" align="right" width={MENU_WIDTH.detail} sheetTitle="Add">
        <DropdownItem onSelect={() => { setFromMenu(false); if (!open) onToggle(); add() }} testId="areas-add-room">New room</DropdownItem>
        {/* (Dane, 2026-11-06) Add a measure moves into Add ▾ as "Other measurements"; (Cut 9 2026-11-07) its dialog adds an exclusion or a measure of its own, so the row reads that again */}
        <DropdownItem onSelect={() => { setFromMenu(false); if (!open) onToggle(); setMeasureOpen(true) }} testId="areas-add-measure">Other measurements</DropdownItem>
        <DropdownDivider />
        {fromRows(() => setFromMenu(false))}
        {/* (Dane, 2026-11-06) rooms from a spreadsheet, checked in the review before they are added */}
        <DropdownItem onSelect={() => { setFromMenu(false); setPasteOpen(true) }} testId="areas-paste">Paste rooms…</DropdownItem>
      </PortalMenu>
    </>
  )

  return (
    <SectionCard id="section-areas" title="Measurements" open={open} onToggle={onToggle} actions={home.rooms.length ? tools : optional} note={touch ? null : open ? (kept ? keptWords(kept) : null) : note}>
      <div className={styles.body} data-areas="" data-testid="areas-section">
        {!home.rooms.length ? (
          <Doors first={first} planFiles={planFiles} layout={home.layout ?? null} usualName={usual.flatName}
                 onReadFile={(f) => void readLeadFile(f)} onPick={() => picker.current?.click()} onFile={(f) => void reviewPlan(f)} onLayout={() => void reviewLayout()} onUsual={reviewUsual} onAdd={() => add()} />
        ) : touch ? (
          <>
            <CheckReminder rooms={noteRooms} onDismiss={() => coverNote(leadId, noteRooms.map((r) => r.id))} />
            <ul className={styles.cards} data-testid="areas-cards">
              {home.rooms.map((room) => (
                <RoomCard key={room.id} room={room} mark={marked(room)} measures={measures} shape={home.shape} used={lineCount(usedBy(room.id))} level={levels}
                          onOpen={() => setRoomOpen(room.id)} onUsed={() => showUsed(room)} onRemove={() => remove(room)} onDuplicate={() => duplicateOne(room)} onLevel={() => { setLevelFor(room.id); setRoomOpen(room.id) }} />
              ))}
            </ul>
            <span className={styles.addRow}><Button variant="primary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={() => add()}>Add room</Button></span>
          </>
        ) : (
          <>
          {/* (Dane, 2026-11-06) the table's how-to as the card's first row, under its top bar — the Items card's note line */}
          {/* (Cut 9 2026-11-07, a bug fix) never on a locked quote: its Qty cells take nothing typed */}
          {locked ? null : <p className={styles.tipBand} role="note" data-testid="areas-tip"><Icon name="info" size={20} weight={300} /><span>In the Items section, type = in an item line’s Qty to link it to the measurements below.</span></p>}
          <CheckReminder rooms={noteRooms} onDismiss={() => coverNote(leadId, noteRooms.map((r) => r.id))} />
          <AreasTable home={home} marks={marked} propertyType={propertyType} measures={tableMeasures} cols={cols} unit={unit} levelFor={levelFor} usedBy={usedBy}
                      selected={selected} onSelect={(id, on) => setPicked((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })}
                      onSelectAll={(on) => setPicked(on ? new Set(home.rooms.map((r) => r.id)) : new Set())}
                      onName={(room, v) => patch(room, { name: v }, `rename ${room.name}`)} onLevel={(room, v) => patch(room, { level: v }, `set ${possessive(room.name)} level`)} onLevelDone={() => setLevelFor(null)}
                      onFigure={setFigure} onSize={setSize} onAddAfter={(id) => add(id)} onAdd={() => add()} onRemove={remove} onDuplicate={duplicateOne} onSetLevel={(room) => setLevelFor(room.id)}
                      onWorked={(room, m) => patch(room, { worked: m }, `work out ${possessive(room.name)} ${m}`)}
                      onUsed={showUsed} onDropMeasure={dropMeasure}
                      onFill={fillDown} onPasteBlock={pasteBlock} onReorder={reorder} onAddColumn={() => setMeasureOpen(true)} onMoveExclusion={moveExclusion} onRenameExclusion={setRenaming} />
          {hint ? <p className={`${styles.foot} ${styles.hint}`} data-testid="areas-hint">{hint}</p> : null}
          <DetailBulkBar count={selected.size} onClear={() => setPicked(new Set())} actions={[
            { label: 'Set level', onClick: () => setLevelOpen(true) },
            { label: 'Duplicate', onClick: duplicateTicked },
            { label: 'Copy', onClick: copyTicked },
            { label: 'Delete', tone: 'danger', onClick: removeTicked },
          ]} />
          </>
        )}
        <input ref={picker} type="file" hidden accept="application/pdf,.pdf,image/*,.heic,.heif" data-testid="areas-plan-input"
               onChange={(e) => { const f = e.target.files?.[0] ?? null; e.target.value = ''; if (f) void reviewPlan(f) }} />
      </div>
      <RenameExclusionDialog m={renaming} onClose={() => setRenaming(null)} onSave={renameExclusion} />
      <MeasureDialog open={measureOpen} hidden={touch ? hidden : []} onClose={() => setMeasureOpen(false)} onAdd={newMeasure} />
      {/* (Dane, 2026-11-06) the unit switch moved off the head into Column settings, as its first section */}
      <ColumnSettingsDrawer open={colsOpen} onClose={() => setColsOpen(false)} columns={C.all} onSave={C.save} onReset={C.reset} reorder={false} title="Table settings" help={false}
                            after={<div className={`${drawerStyles.group} ${styles.drawerSections}`}>
                              <div className={`${drawerStyles.divider} ${styles.drawerRule}`} />
                              {/* (Dane, 2026-11-06) after Manage columns: the home's height, then the member's unit */}
                              <div className={drawerStyles.eyebrow}>Default internal height of property</div>
                              <div className={styles.drawerField}><UsualHeightField mm={home.ceilingMm ?? null} onSave={saveCeiling} /></div>
                              <div className={`${drawerStyles.divider} ${styles.drawerRule}`} />
                              {/* (Dane, 2026-11-06) whether a doors-and-windows estimate comes off every room's wall area */}
                              <div className={drawerStyles.eyebrow}>Exclusions</div>
                              <div className={styles.switchRow}>
                                <span className={styles.switchText}><span className={styles.switchLabel}>Door and window estimates</span><span className={styles.switchHelp}>Typical measurements or what the 3D layout came with. Turn it off to enter only your own exclusions.</span></span>
                                <Switch size="sm" isSelected={!home.shape.noOpenings} onChange={(on: boolean) => void write('change the doors and windows estimate', () => setOpeningsEstimate(leadId, on, quoteId))} aria-label="Door and window estimates" data-testid="areas-openings" />
                              </div>
                              <div className={`${drawerStyles.divider} ${styles.drawerRule}`} />
                              <div className={drawerStyles.eyebrow}>Area unit preference</div><div className={styles.unitRow}>{unitSwitch}</div>
                            </div>} />
      <LevelDialog open={levelOpen} count={selected.size} rooms={home.rooms} onClose={() => setLevelOpen(false)}
                   onSave={(v) => { setLevelOpen(false); writeMany('set the level', selectedRooms.map((r) => ({ id: r.id, patch: { level: v } }))) }} />
      <PasteRoomsDialog open={pasteOpen} onClose={() => setPasteOpen(false)} onRead={reviewPasted} />
      <CeilingDialog open={ceilingOpen} mm={home.ceilingMm ?? null} onClose={() => setCeilingOpen(false)} onSave={saveCeiling} />
      <ReviewRooms state={review} unit={unit} existing={home.rooms.map((r) => r.name)} onClose={() => setReview(null)} onSave={saveReview} />
      {(() => {
        const room = roomOpen ? home.rooms.find((r) => r.id === roomOpen) : null
        return room ? <RoomSheet key={room.id} room={room} rooms={home.rooms} propertyType={propertyType} usualMm={home.ceilingMm ?? null} measures={measures} shape={home.shape} level={levels} lines={lines} follows={follows} onClose={() => { setRoomOpen(null); setLevelFor(null) }}
                                 onName={(v) => patch(room, { name: v }, `rename ${room.name}`)} onLevel={(v) => patch(room, { level: v }, `set ${possessive(room.name)} level`)}
                                 onSize={(side, v) => setSize(room, side, v)} onFigure={(m, u, v) => setFigure(room, m, u, v)} onRemove={() => remove(room)} /> : null
      })()}
    </SectionCard>
  )
}

/** A room with a patch applied, as the screen shows it at once (the server answers the same — app/leads/areas-actions.ts `settled`). */
function patched(r: Room, p: RoomPatch, ceilingMm: number | null, /** (Dane, 2026-11-06) Doors and windows off */ noOpenings = false): Room {
  const out: Room = { ...r, extra: { ...r.extra } }
  if (p.name !== undefined) out.name = cleanName(p.name) || r.name
  if (p.level !== undefined) out.level = p.level === null ? null : cleanName(p.level, 30) || null
  if (p.size) {
    const had = hasSize(r)
    if (p.size.length !== undefined) out.length = p.size.length
    if (p.size.width !== undefined) out.width = p.size.width
    if (p.size.height !== undefined) out.height = p.size.height
    if (!had && hasSize(out)) out.floorOwn = false
    if (out.source === 'usual' && (p.size.length !== undefined || p.size.width !== undefined)) out.source = null
  }
  if (p.worked === 'floor') out.floorOwn = false
  if (p.worked === 'wall') out.wallOwn = false
  if (p.checked) out.source = null
  if (p.set) {
    const m2 = p.set.value === null ? null : fromUnit(p.set.value, p.set.unit)
    if (p.set.m === 'floor') { out.floor = m2; out.floorOwn = m2 !== null || !hasSize(out) }
    else if (p.set.m === 'wall') { out.wall = m2; out.wallOwn = m2 !== null }
    else if (m2 === null) delete out.extra[p.set.m]
    else out.extra[p.set.m] = m2
  }
  if (hasSize(out)) {
    const L = out.length as number, W = out.width as number
    if (!out.floorOwn) out.floor = (L * W) / 1_000_000
    if (!out.wallOwn) out.wall = Math.max(0, (2 * (L + W) / 1000) * (heightOf(out.height, ceilingMm) / 1000) - (noOpenings ? 0 : out.openings ?? 0.9 * 2.1))   // its level's ceiling, else the home's; (Dane, 2026-11-06 — his Q2) a wall exclusion of its own: no standard door-and-window allowance
  }
  return out
}

/* ── the first run: the ways in (the ideation page's P-1) ── */
function Doors({ first, planFiles, layout, usualName, onReadFile, onPick, onFile, onLayout, onUsual, onAdd }: {
  first: string; planFiles: LeadFile[]; layout: { id: string; name: string } | null; usualName: string
  onReadFile: (f: LeadFile) => void; onPick: () => void; onFile: (f: File) => void; onLayout: () => void; onUsual: () => void; onAdd: () => void
}) {
  const [over, setOver] = useState(false)
  const plan = planFiles[0] ?? null
  return (
    <div className={styles.doors} data-testid="areas-empty">
      <div className={styles.doorsHead}>
        <span className={styles.doorsTitle}>{`No room measurements yet for ${possessive(first)} home`}</span>
        <span className={styles.doorsLine}>Add each room’s size once. We work out its floor and wall areas, and every quote for this home can use them. In a line’s Qty, type = and pick a room — the quantity then follows that room’s measurements and updates when they change.</span>
      </div>
      <div className={styles.doorRow}>
        <div className={styles.door} data-main="" data-over={over || undefined} data-testid="areas-door-plan"
             onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
             onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f) }}>
          <span className={styles.doorTitle}>Upload a floor plan</span>
          <span className={styles.doorLine}>We read each room and its measurements from the plan.</span>
          {plan ? (
            <span className={styles.planFile}>
              <Icon name={plan.kind === 'pdf' ? 'picture_as_pdf' : 'image'} size={20} />
              <span className={styles.planName}>{plan.name}<small>In this lead’s Files</small></span>
              <Button variant="primary" appearance="filled" onPress={() => onReadFile(plan)} data-testid="areas-door-read">Read it</Button>
            </span>
          ) : null}
          <span className={styles.doorFoot}>{plan ? 'Or drop another PDF or photo here · ' : 'Drop a PDF or photo here · '}<button type="button" className={styles.linkBtn} onClick={onPick} data-testid="areas-door-pick">Choose a file</button></span>
        </div>
        {layout ? (
          <div className={styles.door} data-testid="areas-door-layout">
            <span className={styles.doorTitle}>From the 3D layout</span>
            <span className={styles.doorLine}>{`${possessive(layout.name)} rooms with their walls, doors and windows.`}</span>
            <span className={styles.doorAct}><Button variant="primary" appearance="outlined" onPress={onLayout}>Use its rooms</Button></span>
          </div>
        ) : null}
        <div className={styles.door} data-testid="areas-door-usual">
          <span className={styles.doorTitle}>{`Start from typical ${usualName === 'Landed house' ? 'landed house' : usualName} sizes`}</span>
          <span className={styles.doorLine}>Rooms with typical measurements, marked so you know to check them against the real home.</span>
          <span className={styles.doorAct}><Button variant="primary" appearance="outlined" onPress={onUsual}>Use these rooms</Button></span>
        </div>
        <div className={styles.door}>
          <span className={styles.doorTitle}>Measure rooms myself</span>
          <span className={styles.doorLine}>Type each room’s length and width. Floor and wall areas are worked out for you.</span>
          <span className={styles.doorAct}><Button variant="primary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={onAdd} data-testid="areas-first-room">Add room</Button></span>
        </div>
      </div>
    </div>
  )
}

/* ── the desk's table: the listing's core (frame · head · cells), rows typed into like the Items table's ──
   (Dane, 2026-11-06 — "the Measurements table should follow the Items table") its columns come from Column settings (order · show, no pins),
   a leading cell holds the row's drag handle and its tick (the bulk bar), the Room / Area column stays in sight while the table scrolls
   sideways, a block copied from a sheet pastes over the rooms from the cell it lands in (rows past the last become rooms), a figure's
   corner square drags its value down (⌘D takes the room above's), and a figure box takes a sum ("3000+600"). */
/** (Dane, 2026-11-06) a column's name: "Floor area" · "Wall area" for the two built in; a measurement the studio added keeps its own */
/** (Dane, 2026-11-06 — invented copy) Exclude's info button, left of the band's word. */
const EXCLUDE_TIP = 'Parts to minus off a room’s floor or wall area'
const columnName = (m: Measure) => (m.named ? m.name : `${m.name} area`)
const FILLABLE = (k: string) => k === 'level' || k === 'length' || k === 'width' || k === 'height' || k.startsWith('m:')
const trackOf = (key: string, measures: Measure[]) => {
  if (key === 'name') return 'minmax(180px, 260px)'
  if (key === 'level') return '140px'
  if (key === 'length' || key === 'width' || key === 'height') return '104px'   // (Dane, 2026-11-06) fit to the head's word, the unit on the band
  if (key === 'used') return '104px'
  const m = measures.find((x) => `m:${x.key}` === key)
  return `${Math.max(104, Math.ceil((m ? columnName(m) : '').length * (m?.named ? 8.5 : 7.5)) + (m?.named ? 64 : 36))}px`   // (Dane, 2026-11-06) as narrow as the head's words: the 12px caption, p16 each side (+ the ⋮ on a measure the studio added, whose name is typed in any case and reads in capitals — W, M — so it gets a wider allowance)
}
function AreasTable({ home, marks, propertyType, measures, cols, unit, levelFor, usedBy, selected, onSelect, onSelectAll, onName, onLevel, onLevelDone, onFigure, onSize, onAddAfter, onAdd, onRemove, onDuplicate, onSetLevel, onWorked, onUsed, onDropMeasure, onMoveExclusion, onRenameExclusion, onFill, onPasteBlock, onReorder, onAddColumn }: { /** (Dane, 2026-11-06 · Cut 9 2026-11-07) the ⚠ by a typical room's name and its yellow figures — off once the note covered that room */ marks: (room: Room) => boolean; /** (Cut 9) the names a new room's box offers read the flat */ propertyType?: string | null;
  home: HomeAreas; measures: Measure[]; unit: AreaUnit; levelFor: string | null
  /** the visible columns in the member's order (Column settings) — `name` first, measures as `m:<key>` */
  cols: string[]
  /** a level cell left — the column a room's ⋮ brought in goes again while no room has a level */
  onLevelDone: () => void
  usedBy: (roomId: string) => QuoteItem[]
  selected: ReadonlySet<string>; onSelect: (id: string, on: boolean) => void; onSelectAll: (on: boolean) => void
  onName: (room: Room, v: string) => void; onLevel: (room: Room, v: string | null) => void
  onFigure: (room: Room, m: Measure, unit: AreaUnit, v: number | null) => void
  onSize: (room: Room, side: 'length' | 'width' | 'height', v: number | null) => void
  onAddAfter: (id: string) => void; /** (Dane, 2026-11-06) the line under the last room */ onAdd: () => void; onRemove: (room: Room) => void; onDuplicate: (room: Room) => void; onSetLevel: (room: Room) => void; onUsed: (room: Room) => void
  onWorked: (room: Room, m: 'floor' | 'wall') => void
  onDropMeasure: (m: Measure) => void
  /** a column's value from one room to others (the corner square's drag, ⌘D) */
  onFill: (key: string, from: Room, to: Room[]) => void
  /** a block pasted into a cell: the rows from that room down, the columns from that one across */
  onPasteBlock: (roomId: string, key: string, block: string[][]) => void
  onReorder: (ids: string[]) => void
  /** (Dane, 2026-11-06) the head's + after the last column — the Items table's "Add column": here a new measurement */
  onAddColumn: () => void
  /** (Dane, 2026-11-06) an exclusion's head ⋮ › Take off the other area; (Cut 9) or nothing */
  onMoveExclusion: (m: Measure, to: MeasureFrom) => void
  onRenameExclusion: (m: Measure) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const rooms = home.rooms
  const measureOf = (key: string) => measures.find((m) => `m:${m.key}` === key) ?? null
  /* (Dane, 2026-11-06) a light yellow on a room's exclusion and the area it comes off, only in the rooms that have one, so the pair reads together */
  const has = (room: Room, x: Measure) => (room.extra[x.key] ?? 0) > 0
  const tinted = (room: Room, m: Measure) => (m.named ? isExclusion(m) && has(room, m) : measures.some((x) => isExclusion(x) && (x.from ?? 'wall') === m.key && has(room, x)))   // (Cut 9) a measure of its own takes nothing off: no tint
  /* the × sits between Length and Width only while they stand side by side */
  const withTimes = cols.flatMap((k, i) => (k === 'width' && cols[i - 1] === 'length' ? ['times', k] : [k]))
  const firstMeasure = cols.find((k) => k.startsWith('m:'))
  /* the band's groups over the columns after the tick cell: each run of one group is one cell spanning it (the + column is Exclude's); (Cut 9) a measure of its own is Other's, between Area and Exclude */
  const groupOf = (k: string): 'dims' | 'area' | 'other' | 'excl' | null => (k === 'length' || k === 'times' || k === 'width' || k === 'height' ? 'dims' : k === 'm:floor' || k === 'm:wall' ? 'area' : measureOf(k)?.from === 'none' ? 'other' : k.startsWith('m:') || k === 'add' || k === 'filler' ? 'excl' : null)   // the free width after the + is Exclude's too, so its name never crops
  const bandSegments = [...withTimes.filter((k) => k !== 'name'), 'add', 'filler'].reduce<{ group: 'dims' | 'area' | 'other' | 'excl' | null; span: number }[]>((acc, k) => {
    const g = groupOf(k)
    const last = acc[acc.length - 1]
    if (last && last.group === g) last.span++
    else acc.push({ group: g, span: 1 })
    return acc
  }, [])
  const tracks = ['64px', ...withTimes.map((k) => (k === 'times' ? '20px' : trackOf(k, measures))), '52px', 'minmax(0, 1fr)', '56px'].join(' ')

  /* the keyboard grid (grid-keys.ts, REG-475): Tab steps across, Enter / ↓ ↑ walk the column; Enter past the last room adds one after it;
     ⌘D takes the room above's value (the Items table's fill down) */
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement) || !el.hasAttribute('data-edit') || !root.current) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
      const key = el.closest<HTMLElement>('[data-key]')?.dataset.key ?? ''
      const id = el.closest<HTMLElement>('[data-room-id]')?.dataset.roomId
      const i = rooms.findIndex((r) => r.id === id)
      const above = i > 0 ? rooms[i - 1] : undefined
      if (!FILLABLE(key) || !above || i < 0) return
      e.preventDefault(); el.blur(); onFill(key, above, [rooms[i]!]); return
    }
    const go = (t: ReturnType<typeof roomDown>) => {
      if (t === 'add') { const last = rooms.at(-1); if (last) { el.blur(); onAddAfter(last.id) } return }
      if (t) focusCell(t, scroller.current)
    }
    if (e.key === 'Enter') { e.preventDefault(); go(roomDown(root.current, el, e.shiftKey ? -1 : 1)) }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const t = roomDown(root.current, el, e.key === 'ArrowDown' ? 1 : -1); if (t !== 'add') go(t) }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && atEdge(el, e.key === 'ArrowRight' ? 1 : -1)) { const t = roomAcross(root.current, el, e.key === 'ArrowRight' ? 1 : -1); if (t) { e.preventDefault(); focusCell(t, scroller.current) } }
  }
  /* a block from a sheet (tabs or several lines) lands from this cell; a single value pastes into the box as typed */
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement) || !el.hasAttribute('data-edit')) return
    const text = e.clipboardData.getData('text/plain')
    if (!text.includes('\t') && !text.trim().includes('\n')) return
    const key = el.closest<HTMLElement>('[data-key]')?.dataset.key
    const id = el.closest<HTMLElement>('[data-room-id]')?.dataset.roomId
    if (!key || !id) return
    e.preventDefault(); el.blur()
    onPasteBlock(id, key, parseBlock(text))
  }
  const totalOf = (m: Measure) => { const v = rooms.map((r) => valueOf(r, m.key, home.shape)).filter((x): x is number => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) : null }
  /* (Dane, 2026-11-06) the frozen edges: the ⋮ at the right while columns run past it, Room / Area at the left once scrolled (the Tasks table's rule) */
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const mark = () => { el.toggleAttribute('data-overflow', el.scrollWidth > el.clientWidth + 1); el.toggleAttribute('data-at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 1); el.toggleAttribute('data-scrolled', el.scrollLeft > 0) }
    mark()
    const ro = new ResizeObserver(mark)
    ro.observe(el)
    if (root.current) ro.observe(root.current)
    el.addEventListener('scroll', mark, { passive: true })
    return () => { ro.disconnect(); el.removeEventListener('scroll', mark) }
  }, [])

  /* ── the corner square: press, drag down (or up) over the rooms, let go — the column's value lands in each (one write, one Undo) ── */
  const [fill, setFill] = useState<{ key: string; from: number; to: number } | null>(null)
  const startFill = (key: string, roomId: string, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.preventDefault(); e.stopPropagation()
    const from = rooms.findIndex((r) => r.id === roomId)
    if (from < 0) return
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    let to = from
    setFill({ key, from, to })
    const move = (ev: PointerEvent) => {
      const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-room-id]')
      const i = row && root.current?.contains(row) ? rooms.findIndex((r) => r.id === row.dataset.roomId) : -1
      if (i >= 0 && i !== to) { to = i; setFill({ key, from, to }) }
    }
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up)
      setFill(null)
      const lo = Math.min(from, to), hi = Math.max(from, to)
      const targets = rooms.slice(lo, hi + 1).filter((_, j) => lo + j !== from)
      if (targets.length) onFill(key, rooms[from]!, targets)
    }
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up)
  }
  const inFill = (key: string, i: number) => !!fill && fill.key === key && i !== fill.from && i >= Math.min(fill.from, fill.to) && i <= Math.max(fill.from, fill.to)

  /* ── a row dragged by its handle (the Items table's drag, row-drag.ts): ticked rooms go with it ── */
  const dragRows = useRef<DragRow[]>([])
  useEffect(() => { dragRows.current = rooms.map((r) => ({ id: r.id, parentId: null, kind: 'item', bucket: null, open: false, hasSubs: false })) })
  const R = useRowDrag({ root, rowsRef: dragRows, onDrop: (id, slot, carried) => {
    const moving = [...rooms.filter((r) => r.id === id || carried.includes(r.id)).map((r) => r.id)]
    const rest = rooms.map((r) => r.id).filter((x) => !moving.includes(x))
    const k = slot.anchorId ? rest.indexOf(slot.anchorId) : -1
    const at = k < 0 ? rest.length : slot.where === 'before' ? k : k + 1
    onReorder([...rest.slice(0, at), ...moving, ...rest.slice(at)])
  } })
  const allOn = rooms.length > 0 && rooms.every((r) => selected.has(r.id))

  const head = (k: string) => {
    if (k === 'times') return <div key={k} role="columnheader" className={styles.hCell} aria-hidden="true" />
    if (k === 'name') return <div key={k} role="columnheader" className={`${styles.hCell} ${styles.pinName}`} data-pin-edge=""><span className={styles.hLabel}>Room / Area</span></div>
    if (k === 'level') return <div key={k} role="columnheader" className={styles.hCell}><span className={styles.hLabel}>Level</span></div>
    if (k === 'length' || k === 'width' || k === 'height') return <div key={k} role="columnheader" className={styles.hNum} data-key-head={k}><span className={styles.hLabel}>{k === 'length' ? 'Length' : k === 'width' ? 'Width' : 'Height'}</span></div>
    if (k === 'used') return <div key={k} role="columnheader" className={styles.hCell}><span className={styles.hLabel}>Used by</span></div>
    const m = measureOf(k)
    if (!m) return null
    return (
      <div key={k} role="columnheader" className={styles.hNum} data-measure-start={k === firstMeasure ? '' : undefined}>
        <span className={styles.hLabel}>{columnName(m)}</span>
        {/* (Dane, 2026-11-06 — his pick) Floor and Wall hide in Column settings, per member; a measure the studio added is deleted here */}
        {m.named ? <MeasureMenu m={m} onDrop={() => onDropMeasure(m)} onMove={(to) => onMoveExclusion(m, to)} onRename={() => onRenameExclusion(m)} /> : null}
      </div>
    )
  }
  const handle = (k: string, room: Room) => (FILLABLE(k) ? <span className={styles.fillHandle} data-fill-handle aria-hidden onPointerDown={(e) => startFill(k, room.id, e)} /> : null)
  const cell = (k: string, room: Room, i: number) => {
    const est = room.source === 'usual'
    const fillOn = inFill(k, i) || undefined
    if (k === 'times') return <div key={k} role="cell" className={`${styles.cell} ${styles.times}`} aria-hidden="true">×</div>
    if (k === 'name') return <div key={k} role="cell" className={`${styles.cell} ${styles.cName} ${styles.pinName}`} data-pin-edge="" data-key={k}><NameCell room={room} rooms={rooms} propertyType={propertyType} onCommit={(v) => onName(room, v)} />{est && marks(room) ? <TypicalMark /> : null}</div>
    if (k === 'level') return <div key={k} role="cell" className={`${styles.cell} ${styles.fillable}`} data-key={k} data-fill={fillOn}><LevelCell value={room.level ?? ''} rooms={rooms} label={`Level of ${room.name}`} autoFocus={levelFor === room.id} onCommit={(v) => onLevel(room, v.trim() || null)} onLeave={onLevelDone} />{handle(k, room)}</div>
    if (k === 'length' || k === 'width') return <div key={k} role="cell" className={`${styles.cell} ${styles.cNum} ${styles.fillable}`} data-key={k} data-fill={fillOn}><LengthCell mm={room[k] ?? null} col={k} label={`${k === 'length' ? 'Length' : 'Width'} of ${room.name} in mm`} placeholder={k === 'length' ? 'Length' : 'Width'} est={est} marks={marks(room)} onCommit={(v) => onSize(room, k, v)} />{handle(k, room)}</div>
    if (k === 'height') return <div key={k} role="cell" className={`${styles.cell} ${styles.cNum} ${styles.fillable}`} data-key={k} data-fill={fillOn}><LengthCell mm={room.height ?? null} col="height" label={`Height of ${room.name} in mm`} placeholder={lengthText(ceilingOf(home.ceilingMm))} usual={ceilingOf(home.ceilingMm)} est={false} onCommit={(v) => onSize(room, 'height', v)} />{handle(k, room)}</div>
    if (k === 'used') {
      const used = usedBy(room.id)
      return <div key={k} role="cell" className={styles.cell} data-key={k}>{used.length ? <button type="button" className={styles.used} onClick={() => onUsed(room)} data-testid="areas-used">{lineCount(used)} {lineCount(used) === 1 ? 'line' : 'lines'}</button> : null}</div>
    }
    const m = measureOf(k)
    if (!m) return null
    const worked = (m.key === 'floor' && floorWorked(room)) || (m.key === 'wall' && wallWorked(room))
    return (
      <div key={k} role="cell" className={`${styles.cell} ${styles.cNum} ${styles.fillable}`} data-measure-start={k === firstMeasure ? '' : undefined} data-key={k} data-fill={fillOn} data-tint={tinted(room, m) ? '' : undefined}>
        {(() => {
          /* (Dane, 2026-11-06) Floor / Wall read after the room's exclusions, what they took off in grey under; typed into, the area before them.
             An exclusion reads with its minus. */
          const less = m.named ? 0 : excludedOf(room, home.shape, m.key === 'floor' ? 'floor' : 'wall')
          const box = <FigureCell m2={valueOf(room, m.key)} shown={m.named ? undefined : valueOf(room, m.key, home.shape)} minus={isExclusion(m)} unit={unit} col={`${m.key}-${unit}`} label={`${m.name} of ${room.name} in ${UNIT_LABEL[unit]}`} worked={worked} est={est && marks(room)} onCommit={(v) => onFigure(room, m, unit, v)} />
          const fig = less > 0 ? <span className={styles.figStack}>{box}<span className={styles.less} data-testid="areas-less">{`− ${figure(less, unit)}`}</span></span> : box
          /* (Dane, 2026-11-06) the working behind Floor area / Wall area, from an ⓘ at the cell's start */
          const work = m.named ? null : areaWorking(room, m.key === 'floor' ? 'floor' : 'wall', home.shape, home.ceilingMm ?? null)
          return work && work.lines.length ? <>{fig}<WorkingTip working={work} unit={unit} /></> : fig
        })()}
        {handle(k, room)}
      </div>
    )
  }
  const total = (k: string) => {
    if (k === 'name') return <div key={k} role="cell" className={`${styles.cell} ${styles.pinName}`} data-pin-edge="">{`Total · ${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`}</div>
    const m = k.startsWith('m:') ? measureOf(k) : null
    if (!m) return <div key={k} role="cell" className={styles.cell} />
    const t = totalOf(m)
    return <div key={k} role="cell" className={`${styles.cell} ${styles.cNum} ${styles.totalFig}`} data-measure-start={k === firstMeasure ? '' : undefined}>{t === null ? '' : `${isExclusion(m) ? '− ' : ''}${figure(t, unit)}`}</div>
  }
  return (
    <>
    <div className={styles.frame} ref={scroller} data-testid="areas-table">
      <div ref={root} className={styles.grid} role="table" aria-label="Measurements" style={{ gridTemplateColumns: tracks }} onKeyDown={onKey} onPaste={onPaste} data-kb-own="">
        {/* (Dane, 2026-11-06) the groups named over their heads — Dimensions · Area · Exclude — the Items table's band */}
        <div className={styles.band} data-testid="areas-band">   {/* (Dane, 2026-11-06) no longer aria-hidden: Exclude's info button is in it */}
          <div className={`${styles.bandCell} ${styles.pinSel}`} />
          <div className={`${styles.bandCell} ${styles.pinName}`} />
          {bandSegments.map((g, i) => <div key={i} className={styles.bandCell} data-group={g.group ?? undefined} style={{ gridColumn: `span ${g.span}` }}>{g.group ? <span className={styles.bandName}>{g.group === 'excl' ? <span className={styles.bandTip}><InfoTip size={24} label="What Exclude is for" text={EXCLUDE_TIP} testId="areas-exclude-tip" /></span> : null}{g.group === 'dims' ? 'Dimensions' : g.group === 'area' ? 'Area' : g.group === 'other' ? 'Other' : 'Exclude'} <span className={styles.hUnit}>({g.group === 'dims' ? 'mm' : UNIT_LABEL[unit]})</span></span> : null}   {/* (Dane, 2026-11-06) the unit once, on its group */}</div>)}
          <div className={`${styles.bandCell} ${styles.pinEnd}`} />
        </div>
        <div className={styles.head} role="row">
          <div role="columnheader" className={`${styles.hCell} ${styles.pinSel}`}>
            <span className={styles.check}><Checkbox isSelected={allOn} isIndeterminate={!allOn && rooms.some((r) => selected.has(r.id))} onChange={(on: boolean) => onSelectAll(on)} aria-label="Select all rooms" /></span>
          </div>
          {withTimes.map(head)}
          <div role="columnheader" className={`${styles.hCell} ${styles.colAdd}`}>
            <Tooltip label="Add exclusion">
              <button type="button" className={styles.addColumn} aria-label="Add exclusion" onClick={onAddColumn} data-testid="areas-add-column"><Icon name="add_box" size={20} weight={300} /></button>
            </Tooltip>
          </div>
          <div role="columnheader" className={styles.hCell} aria-hidden="true" />
          <div role="columnheader" className={`${styles.hCell} ${styles.pinEnd}`} aria-label="Actions" />
        </div>
        {rooms.map((room, i) => {
          const d = R.rowProps(room.id)
          const on = selected.has(room.id)
          return (
            <div key={room.id} role="row" className={styles.row} data-room-id={room.id} data-drag-id={room.id} data-testid="areas-row"
                 data-selected={on || undefined} data-dragging={d.dragging || undefined} data-carried={d.carried || undefined} style={d.dragStyle}>
              <div role="cell" className={`${styles.cell} ${styles.pinSel}`}>
                <Tooltip label="Drag to reorder">
                  <button type="button" className={styles.handle} aria-label={`Drag to reorder ${room.name}`} onPointerDown={(e) => R.start(room.id, e, on && selected.size > 1 ? [...selected].filter((x) => x !== room.id) : [])} data-testid="areas-drag">
                    <Icon name="drag_indicator" size={20} weight={300} />
                  </button>
                </Tooltip>
                <span className={styles.check}><Checkbox isSelected={on} onChange={(v: boolean) => onSelect(room.id, v)} aria-label={`Select ${room.name}`} /></span>
              </div>
              {withTimes.map((k) => cell(k, room, i))}
              <div role="cell" className={`${styles.cell} ${styles.colAdd}`} /><div role="cell" className={`${styles.cell} ${styles.filler}`} />
              <div role="cell" className={`${styles.cell} ${styles.cKebab} ${styles.pinEnd}`}><RoomMenu room={room} levels={cols.includes('level')} onRemove={() => onRemove(room)} onDuplicate={() => onDuplicate(room)} onSetLevel={() => onSetLevel(room)} onWorked={(m) => onWorked(room, m)} /></div>
            </div>
          )
        })}
        {/* (Dane, 2026-11-06) "+ Add room" under the last room — the Tasks list's "New task" line (902:26450) */}
        <div role="row" className={`${styles.row} ${styles.addLine}`}>
          <div role="cell" className={styles.addCell}>
            <Link variant="primary" iconStart={<Icon name="add" size={20} />} onPress={onAdd} data-testid="areas-add-line">Add room</Link>
          </div>
        </div>
        <div role="row" className={`${styles.row} ${styles.totals}`} data-testid="areas-total">
          <div role="cell" className={`${styles.cell} ${styles.pinSel}`} />
          {withTimes.map(total)}
          <div role="cell" className={`${styles.cell} ${styles.colAdd}`} /><div role="cell" className={`${styles.cell} ${styles.filler}`} /><div role="cell" className={`${styles.cell} ${styles.pinEnd}`} />
        </div>
      </div>
    </div>
    </>
  )
}

/** A room's name — committed on leaving, Esc puts it back; a name is never left empty. (Cut 9 2026-11-07 — Dane's A-04) While the room is new ("Room 7") or its box
    is emptied, the Level box's pills: the Planner's room names, the caret stays in the box, they narrow as it types, one press sets the name (then Length, the next
    box in the row) or the studio types its own (lib/areas/sizes.ts `roomNameSuggestions`). */
function NameCell({ room, rooms, propertyType, onCommit }: { room: Room; rooms: readonly Room[]; propertyType?: string | null; onCommit: (v: string) => void }) {
  const value = room.name
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const cancelled = useRef(false)
  const picked = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const offers = draft !== null && (isNewRoomName(value) || !draft.trim())
  const others = rooms.filter((r) => r.id !== room.id)
  const pills = offers ? roomNameSuggestions(others, propertyType, draft === value ? '' : draft) : []
  const pick = (v: string) => {
    picked.current = true; setOpen(false); onCommit(v); setDraft(null)
    const el = input.current, table = el?.closest<HTMLElement>('[role="table"]')
    const next = el && table ? roomAcross(table, el, 1) : null
    if (next) next.focus(); else el?.blur()
  }
  return (
    <>
      <input ref={input} className={`${styles.box} ${styles.word}`} data-edit="" data-col="name" aria-label={`Name of ${value}`} value={draft ?? value} autoComplete="off"
             {...(offers ? { role: 'combobox', 'aria-expanded': open && pills.length > 0, 'aria-haspopup': 'listbox' as const, 'aria-controls': listId } : {})}
             onFocus={(e) => { setDraft(value); setOpen(true); e.currentTarget.select() }} onChange={(e) => { setDraft(e.target.value); setOpen(true) }}
             onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
             onBlur={() => { setOpen(false); const c = cancelled.current, p = picked.current; cancelled.current = false; picked.current = false; if (!c && !p && draft !== null && draft.trim() && draft.trim() !== value.trim()) onCommit(draft); setDraft(null) }} />
      <PortalMenu open={open && pills.length > 0} anchor={input} onClose={() => setOpen(false)} role="presentation" width={MENU_WIDTH.detail} autoFocus={false} id={listId}>
        <div className={styles.levelPills} onMouseDown={(e) => e.preventDefault()} data-testid="areas-name-pills">
          <Chips label="Suggested room names" value={null} options={pills} onChange={pick} className={styles.pillRow} />
        </div>
      </PortalMenu>
    </>
  )
}

/** (Dane's round) The Level box: no hint at rest; while it is typed in, pills under it — the levels this home uses, then Ground floor ·
    Level 1 · Level 2 — one press sets the level, or the studio types its own. The pills open through the house PortalMenu (a menu inside the
    table's sideways scroller would be clipped), keep the caret in the box (autoFocus off, presses don't take focus) and narrow as it types. */
function LevelCell({ value, rooms, label, autoFocus, onCommit, onLeave }: { value: string; rooms: readonly Room[]; label: string; autoFocus?: boolean; onCommit: (v: string) => void; onLeave?: () => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const cancelled = useRef(false)
  const picked = useRef(false)
  const ref = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const typed = draft ?? value
  const pills = levelSuggestions(rooms, typed)
  const pick = (v: string) => { picked.current = true; setOpen(false); onCommit(v); setDraft(null); input.current?.blur() }
  return (
    <span ref={ref} className={styles.levelCell}>
      <input ref={input} className={`${styles.box} ${styles.word}`} data-edit="" data-col="level" aria-label={label} autoFocus={autoFocus} value={typed} autoComplete="off" role="combobox"
             aria-expanded={open && pills.length > 0} aria-haspopup="listbox" aria-controls={listId}
             onFocus={(e) => { setDraft(value); setOpen(true); e.currentTarget.select() }} onChange={(e) => { setDraft(e.target.value); setOpen(true) }}
             onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
             onBlur={() => { setOpen(false); const c = cancelled.current, p = picked.current; cancelled.current = false; picked.current = false; if (!c && !p && draft !== null && draft.trim() !== value.trim()) onCommit(draft); setDraft(null); onLeave?.() }} />
      <PortalMenu open={open && pills.length > 0} anchor={ref} onClose={() => setOpen(false)} role="presentation" width={280} autoFocus={false} id={listId}>
        <div className={styles.levelPills} onMouseDown={(e) => e.preventDefault()} data-testid="areas-level-pills">
          <LevelPills rooms={rooms} typed={typed} onPick={pick} />
        </div>
      </PortalMenu>
    </span>
  )
}
/** The level pills themselves — the house Chips, a press picks (Dane's round). */
function LevelPills({ rooms, typed, onPick }: { rooms: readonly Room[]; typed: string; onPick: (v: string) => void }) {
  const pills = levelSuggestions(rooms, typed)
  if (!pills.length) return null
  return <Chips label="Suggested levels" value={null} options={pills} onChange={onPick} className={styles.pillRow} />
}

/** A length cell — "3,300" at rest, the bare figure while typed in; digits only (REG-150); empty clears it. 100 mm to 100 m. */
function LengthCell({ mm, col, label, placeholder, est, marks = true, usual, onCommit }: { mm: number | null; col: string; label: string; placeholder: string; est: boolean; /** (Dane, 2026-11-06) the dashed edge — off once the note is dismissed; a retype still counts as measured */ marks?: boolean; /** (the Height box) the home's usual height, shown in grey while the room has none of its own */ usual?: number; onCommit: (v: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const start = useRef('')
  const cancelled = useRef(false)
  const typed = useRef(false)   // (Dane, 2026-11-06) a typical length typed again as it was still counts as measured — there is no "checked" any more
  return (
    <input className={`${styles.box} ${styles.fig}`} data-edit="" data-col={col} inputMode="numeric" aria-label={label} placeholder={placeholder} data-est={est && marks && lengthOk(mm) ? '' : undefined} data-worked={usual !== undefined && !lengthOk(mm) ? '' : undefined} value={draft ?? (usual !== undefined && !lengthOk(mm) ? lengthText(usual) : lengthText(mm))}
           onFocus={(e) => { const s = lengthOk(mm) ? String(Math.round(mm)) : ''; start.current = s; typed.current = false; setDraft(s); const el = e.currentTarget; requestAnimationFrame(() => { if (document.activeElement === el) el.select() }) }}
           onChange={(e) => { typed.current = true; setDraft(sumTyped(e.target.value)) }}
           onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
           onBlur={() => { const c = cancelled.current; cancelled.current = false; if (!c && draft !== null && (draft !== start.current || (est && typed.current))) { const v = readSum(draft); if (v === null) onCommit(null); else if (v !== undefined && (usual !== undefined ? ceilingOk(v) : lengthOk(v))) onCommit(v) } setDraft(null) }} />
  )
}

/** A figure cell — "29.00" / "29,000,000" at rest, the plain figure while typed in; digits only (REG-150); empty clears it. A figure worked out
    from the room's size reads in grey with no box until it is typed over. */
function FigureCell({ m2, shown, minus, unit, col, label, worked, est, onCommit }: { m2: number | null; /** (Dane, 2026-11-06) the figure at rest when it differs from the one typed (Floor / Wall after exclusions) */ shown?: number | null; /** an exclusion: its minus at rest */ minus?: boolean; unit: AreaUnit; col: string; label: string; worked?: boolean; est?: boolean; onCommit: (v: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const start = useRef('')
  const cancelled = useRef(false)
  return (
    <input className={`${styles.box} ${styles.fig}`} data-edit="" data-col={col} inputMode="decimal" aria-label={label} placeholder="—" data-worked={worked ? '' : undefined} data-est={est && !worked && m2 !== null ? '' : undefined} value={draft ?? (minus ? (m2 === null ? '' : `− ${figure(m2, unit)}`) : figure(shown !== undefined ? shown : m2, unit))}
           onFocus={(e) => { const s = editFigure(m2, unit); start.current = s; setDraft(s); const el = e.currentTarget; requestAnimationFrame(() => { if (document.activeElement === el) el.select() }) }}
           onChange={(e) => setDraft(sumTyped(e.target.value))}
           onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
           onBlur={() => { const c = cancelled.current; cancelled.current = false; if (!c && draft !== null && draft !== start.current) { const v = readSum(draft); if (v !== undefined) onCommit(v) } setDraft(null) }} />
  )
}

/** (Dane, 2026-11-06) The ⓘ beside a Floor area / Wall area figure: its working in a small panel (the house PortalMenu) — the area from the
    room's size, the door-and-window estimate, each exclusion, then what the table shows. A mouse opens it by pointing; a press or a tap too. */
function WorkingTip({ working, unit }: { working: Working; unit: AreaUnit }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={ref} className={styles.workTip} data-open={open || undefined} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <IconButton icon="info" label={`How ${working.title} is worked out`} size={24} iconSize={16} iconWeight={300} variant="bare" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="areas-working" />
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="presentation" width={320} autoFocus={false} sheetTitle={working.title}>
        <WorkingLines working={working} unit={unit} />
      </PortalMenu>
    </span>
  )
}
/** The working's lines — the table's panel and the phone's room sheet read the same. */
function WorkingLines({ working, unit, bare }: { working: Working; unit: AreaUnit; /** in the room's sheet: no title */ bare?: boolean }) {
  return (
    <div className={styles.working} data-testid="areas-working-lines">
      {bare ? null : <div className={styles.workTitle}>{working.title}</div>}
      {working.lines.map((l, i) => <div key={i} className={styles.workRow}><span>{l.label}</span><span>{workFigure(l, unit)}</span></div>)}
      <div className={`${styles.workRow} ${styles.workTotal}`}><span>{working.lines.length > 1 ? 'Shown in the table' : ''}</span><span>{working.total === null ? '—' : `= ${figure(working.total, unit)} ${UNIT_LABEL[unit]}`}</span></div>
    </div>
  )
}

/** (Dane, 2026-11-06) The bulk bar's Set level: one level for every ticked room — typed, or one press on a level this home uses. */
function LevelDialog({ open, count, rooms, onClose, onSave }: { open: boolean; count: number; rooms: readonly Room[]; onClose: () => void; onSave: (level: string | null) => void }) {
  const [v, setV] = useState('')
  const close = () => { setV(''); onClose() }
  const save = (level: string) => { setV(''); onSave(level.trim() ? cleanName(level, 30) : null) }
  return (
    <Dialog open={open} onClose={close} title={`Set level for ${count === 1 ? '1 room' : `${count} rooms`}`} size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button onPress={() => save(v)} data-testid="areas-level-save">Save</Button></>}>
      <div className={styles.sheet}>
        <TextField label="Level" value={v} onChange={setV} autoFocus helper="Leave it empty to clear the level" />
        <LevelPills rooms={rooms} typed={v} onPick={save} />
      </div>
    </Dialog>
  )
}

/** (Dane, 2026-11-06) An exclusion's Rename: one box, the name as it is; Save waits for the server and shows its refusal under the box. */
function RenameExclusionDialog({ m, onClose, onSave }: { m: Measure | null; onClose: () => void; onSave: (m: Measure, name: string) => Promise<string | null> }) {
  const [v, setV] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const close = () => { setV(null); setError(null); onClose() }
  const name = v ?? m?.name ?? ''
  const save = async () => { if (!m || busy) return; setBusy(true); const e = await onSave(m, name); setBusy(false); setError(e); if (!e) setV(null) }
  return (
    <Dialog open={!!m} onClose={close} title={m && !isExclusion(m) ? 'Rename measurement' : 'Rename exclusion'} size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button isDisabled={!cleanName(name, 30) || busy} onPress={() => void save()} data-testid="areas-rename-save">Save</Button></>}>
      <div className={styles.sheet}>
        <TextField label={m && !isExclusion(m) ? 'What to measure' : 'What to exclude'} value={name} onChange={(x) => { setV(x); setError(null) }} autoFocus error={error ?? undefined} />
      </div>
    </Dialog>
  )
}

/** (Dane, 2026-11-06) Add ▾ › Paste rooms…: rows copied from a sheet — a name, then length, width and height — read, then checked in the review. */
function PasteRoomsDialog({ open, onClose, onRead }: { open: boolean; onClose: () => void; /** null when the rows were read (the review opens), else why not */ onRead: (text: string) => string | null }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const close = () => { setText(''); setError(null); onClose() }
  const go = () => { const e = onRead(text); setError(e); if (!e) setText('') }
  return (
    <Dialog open={open} onClose={close} title="Paste rooms" size="form" width={600} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button isDisabled={!text.trim()} onPress={go} data-testid="areas-paste-read">Continue</Button></>}>
      <div className={styles.sheet}>
        <TextField label="Rows from your sheet" value={text} onChange={(v) => { setText(v); setError(null) }} multiline={8} autoFocus error={error ?? undefined}
                   helper="Copy the rows in Excel or Google Sheets and paste them here. Each row is a room: its name, then length, width and height in mm or metres." />
      </div>
    </Dialog>
  )
}

/** (Dane, 2026-11-06) Column settings › Usual height: the home's usual height in mm, saved on leaving the box or on Enter (every room
    without a height of its own works its wall area out from it — for every quote of this home). */
function UsualHeightField({ mm, onSave }: { mm: number | null; onSave: (mm: number | null) => void }) {
  const [v, setV] = useState<string | null>(null)
  const text = v ?? String(ceilingOf(mm))
  const n = Number(text.replace(/,/g, ''))
  const ok = ceilingOk(n)
  const commit = () => { if (v !== null && ok && n !== ceilingOf(mm)) onSave(n); setV(null) }
  return (
    <TextField label="Height (mm)" value={text} onChange={setV} numeric="digits" onBlur={commit}
               onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit() } }}
               error={v !== null && !ok ? 'Between 1,500 and 10,000 mm' : undefined}
               helper="Rooms without a height of their own use it, in every quote for this home. An HDB flat is usually 2,600." />
  )
}

/** The home's usual height — every room without a height of its own works its wall out from it (Dane's round). */
function CeilingDialog({ open, mm, onClose, onSave }: { open: boolean; mm: number | null; onClose: () => void; onSave: (mm: number | null) => void }) {
  const [v, setV] = useState<string | null>(null)
  const text = v ?? String(ceilingOf(mm))
  const n = Number(text.replace(/,/g, ''))
  const ok = ceilingOk(n)
  const close = () => { setV(null); onClose() }
  return (
    <Dialog open={open} onClose={close} title="Usual height" size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button isDisabled={!ok} onPress={() => { setV(null); onSave(n) }} data-testid="areas-ceiling-save">Save</Button></>}>
      <div className={styles.sheet}>
        <TextField label="Usual height (mm)" value={text} onChange={setV} numeric="digits" autoFocus
                   helper={ok ? `Rooms without a height of their own use ${Number((n / 1000).toFixed(2))} m. An HDB flat is usually 2,600.` : 'Between 1,500 and 10,000 mm'} />
      </div>
    </Dialog>
  )
}

/** A measure's ⋮ in its first column's head: Floor and Wall hide, a measure the studio added is deleted (row 577; 1.0's rule). */
function MeasureMenu({ m, onDrop, onMove, onRename }: { m: Measure; onDrop: () => void; /** (Dane, 2026-11-06) Rename… */ onRename?: () => void; /** (Dane, 2026-11-06) an exclusion to the other area; (Cut 9) or to nothing, and back */ onMove?: (to: MeasureFrom) => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={ref} className={styles.hMenu}>
      <Tooltip label={`${m.name} options`} disabled={open}><IconButton icon="more_vert" label={`${m.name} options`} size={24} iconSize={16} variant="bare" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid={`areas-measure-${m.key}`} /></Tooltip>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle={m.name}>
        {m.named && onRename ? <DropdownItem onSelect={() => { setOpen(false); onRename() }} testId={`areas-measure-rename-${m.key}`}>Rename</DropdownItem> : null}   {/* (Dane, 2026-11-06) */}
        {/* (Cut 9 2026-11-07; invented copy) a measure of its own can start coming off an area, and an exclusion can stop */}
        {m.named && onMove && m.from === 'none' ? (
          <>
            <DropdownItem onSelect={() => { setOpen(false); onMove('floor') }} testId={`areas-measure-move-${m.key}`}>Minus off the floor area</DropdownItem>
            <DropdownItem onSelect={() => { setOpen(false); onMove('wall') }} testId={`areas-measure-wall-${m.key}`}>Minus off the wall area</DropdownItem>
          </>
        ) : m.named && onMove ? (
          <>
            <DropdownItem onSelect={() => { setOpen(false); onMove(m.from === 'floor' ? 'wall' : 'floor') }} testId={`areas-measure-move-${m.key}`}>{m.from === 'floor' ? 'Minus off the wall area instead' : 'Minus off the floor area instead'}</DropdownItem>
            <DropdownItem onSelect={() => { setOpen(false); onMove('none') }} testId={`areas-measure-none-${m.key}`}>Minus off nothing</DropdownItem>
          </>
        ) : null}
        <DropdownItem tone={m.named ? 'danger' : undefined} onSelect={() => { setOpen(false); onDrop() }}>{m.named ? 'Remove' : `Hide ${m.name}`}</DropdownItem>
      </PortalMenu>
    </span>
  )
}

/** A room's ⋮: Set level (until the home uses levels) · Duplicate · Remove, with Undo (Dane, 2026-11-06: the Items row's words). */
function RoomMenu({ room, levels, onRemove, onDuplicate, onSetLevel, onWorked }: { room: Room; levels: boolean; onRemove: () => void; onDuplicate: () => void; onSetLevel: () => void; onWorked?: (m: 'floor' | 'wall') => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={ref} className={styles.kebab} data-open={open || undefined}>
      <Tooltip label="More options" disabled={open}><IconButton icon="more_vert" label={`More options for ${room.name}`} variant="bare" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="areas-room-more" /></Tooltip>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" align="right" width={MENU_WIDTH.standard} sheetTitle={room.name}>
        {onWorked && hasSize(room) && room.floorOwn ? <DropdownItem onSelect={() => { setOpen(false); onWorked('floor') }} testId="areas-room-worked-floor">Work out Floor from the size</DropdownItem> : null}
        {onWorked && hasSize(room) && room.wallOwn ? <DropdownItem onSelect={() => { setOpen(false); onWorked('wall') }} testId="areas-room-worked-wall">Work out Wall from the size</DropdownItem> : null}
        {levels ? null : <DropdownItem onSelect={() => { setOpen(false); onSetLevel() }}>Set level</DropdownItem>}
        <DropdownItem onSelect={() => { setOpen(false); onDuplicate() }} testId="areas-duplicate-room">Duplicate</DropdownItem>
        <DropdownItem tone="danger" onSelect={() => { setOpen(false); onRemove() }} testId="areas-remove-room">Remove</DropdownItem>
      </PortalMenu>
    </span>
  )
}

/* ── (Dane, 2026-11-06 — invented copy) measuring is the designer's job: a room still on a typical size is marked by its name, and a notice
   above the rooms counts them until every one is measured (its length or width typed). Replaces the Source column. ── */
function TypicalMark() {
  return (
    <Tooltip label="Typical measurements — measure on site">
      <span className={styles.typical} role="img" aria-label="Typical measurements — measure on site" data-testid="areas-typical"><Icon name="warning" size={18} /></span>
    </Tooltip>
  )
}
function CheckReminder({ rooms, onDismiss }: { /** the typical rooms it hasn't told this browser about yet */ rooms: Room[]; onDismiss: () => void }) {
  const n = rooms.length
  if (!n) return null
  return (
    <div className={styles.reminder} role="note" data-testid="areas-check-reminder">
      <Icon name="warning" size={20} className={styles.reminderIcon} />
      <span className={styles.reminderText}>{n === 1 ? '1 area uses typical measurements, check it on site and adjust where needed.' : `${n} areas use typical measurements, check them on site and adjust where needed.`}</span>
      <Button variant="primary" appearance="text" className={styles.reminderOk} onPress={onDismiss} data-testid="areas-check-dismiss">Okay</Button>
    </div>
  )
}

/* ── ≤1024: a room as a card — its name and ⋮, a line per measure in m² · ft², "Used by n lines" (the drawing's phone) ── */
function RoomCard({ room, mark, measures, shape, used, level, onOpen, onUsed, onRemove, onDuplicate, onLevel }: { room: Room; mark: boolean; measures: Measure[]; /** (Dane, 2026-11-06) the home's exclusions */ shape: AreaShape; used: number; level: boolean; onOpen: () => void; onUsed: () => void; onRemove: () => void; onDuplicate: () => void; onLevel: () => void}) {
  /* (Dane's round) the size first, then each area in m² · ft² as before (the unit switch is the desk's); (Dane, 2026-11-06) Floor / Wall after
     the room's exclusions, then one "Excluded" line with each exclusion's minus */
  const excluded = measures.filter(isExclusion).map((m) => { const v = valueOf(room, m.key); return v === null ? null : `${m.name} − ${figure(v, 'm2')} m²` }).filter((x): x is string => !!x)
  const lines = [hasSize(room) ? `${lengthText(room.length)} × ${lengthText(room.width)}${ceilingOk(room.height) ? ` × ${lengthText(room.height)}` : ''} mm` : null, ...measures.filter((m) => !isExclusion(m)).map((m) => { const v = valueOf(room, m.key, shape); return v === null ? null : `${m.name} ${figure(v, 'm2')} m² · ${figure(v, 'ft2')} ft²` }), excluded.length ? `Excluded: ${excluded.join(' · ')}` : null].filter((x): x is string => !!x)
  return (
    <li className={styles.card} data-room-id={room.id} data-testid="areas-card">
      <button type="button" className={styles.cardBtn} onClick={onOpen} aria-label={`Edit ${room.name}`}>
        <span className={styles.cardName}>{room.name}{level && room.level ? <span className={styles.cardLevel}> · {room.level}</span> : null}{mark && room.source === 'usual' ? <TypicalMark /> : null}</span>
        {lines.length ? lines.map((l) => <span key={l} className={styles.cardLine}>{l}</span>) : <span className={styles.cardLine} data-empty="">No size yet</span>}
      </button>
      {used ? <button type="button" className={styles.cardUsed} onClick={onUsed} data-testid="areas-used">Used by {used} {used === 1 ? 'line' : 'lines'}</button> : null}
      <span className={styles.cardMenu}><RoomMenu room={room} levels={level} onRemove={onRemove} onDuplicate={onDuplicate} onSetLevel={onLevel} /></span>
    </li>
  )
}

/** ≤1024: the room in a sheet (the house Dialog's form — a bottom sheet on a phone): its name, its level once used, then each measure — the
    unit picked beside the figure being typed (the drawing's m² · ft² · mm²), its other units and the lines it moves said under it. */
function RoomSheet({ room, rooms, propertyType, usualMm, measures, shape, level, lines, follows, onClose, onName, onLevel, onSize, onFigure, onRemove }: {
  room: Room; /** the home's rooms — the level pills */ rooms: Room[]; /** (Cut 9) the flat a new room's names come from */ propertyType?: string | null; /** the home's usual height */ usualMm: number | null; measures: Measure[]; /** (Dane, 2026-11-06) the exclusions, for the working */ shape: AreaShape; level: boolean; lines: QuoteItem[]; follows: boolean
  onClose: () => void; onName: (v: string) => void; onLevel: (v: string | null) => void; onSize: (side: 'length' | 'width' | 'height', v: number | null) => void; onFigure: (m: Measure, unit: AreaUnit, v: number | null) => void; onRemove: () => void
}) {
  /* (Dane's round) the room's length and width first — Floor and Wall follow them */
  const [len, setLen] = useState<string | null>(null)
  const [wid, setWid] = useState<string | null>(null)
  const [hgt, setHgt] = useState<string | null>(null)
  const sizeLeave = (side: 'length' | 'width' | 'height', d: string | null, clear: () => void) => { if (d === null) return; clear(); const v = readTyped(d); const old = side === 'length' ? room.length : side === 'width' ? room.width : room.height; const fits = side === 'height' ? ceilingOk : lengthOk; if (v === null && fits(old)) onSize(side, null); else if (v !== undefined && v !== null && fits(v) && Math.round(v) !== old) onSize(side, v) }
  const [name, setName] = useState<string | null>(null)
  const [lvl, setLvl] = useState<string | null>(null)
  /* (Cut 9 2026-11-07 — Dane's A-04) a new room's names, as the desk's box offers them; always shown under the field, as Level's are here */
  const namePills = isNewRoomName(room.name) || (name !== null && !name.trim()) ? roomNameSuggestions(rooms.filter((r) => r.id !== room.id), propertyType, name ?? '') : []
  const [units, setUnits] = useState<Record<string, AreaUnit>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [focus, setFocus] = useState<MeasureKey | null>(null)
  const unitOf = (m: Measure) => units[m.key] ?? 'm2'
  const commit = (m: Measure) => {
    const d = drafts[m.key]
    if (d === undefined) return
    setDrafts((x) => { const n = { ...x }; delete n[m.key]; return n })
    if (d === editFigure(valueOf(room, m.key), unitOf(m))) return
    const v = readTyped(d); if (v !== undefined) onFigure(m, unitOf(m), v)
  }
  const leave = (m: Measure) => (e: FocusEvent<HTMLDivElement>) => { if (e.currentTarget.contains(e.relatedTarget as Node | null)) return; commit(m); setFocus((f) => (f === m.key ? null : f)) }
  const field = (m: Measure) => {
          const u = unitOf(m)
          const on = focus === m.key
          const v = valueOf(room, m.key)
          const moved = lineCount(linesUsing(lines.filter((l) => l.kind !== 'group'), room.id, m.key))
          const others = (['ft2', 'm2', 'mm2'] as AreaUnit[]).filter((x) => x !== u && m.units.includes(x)).map((x) => `${figure(v, x)} ${UNIT_LABEL[x]}`).join(' · ')   // the drawing's order: "= 100.11 ft² · 9,300,000 mm²"
          const help = on && v !== null ? `= ${others}.${moved ? (follows ? ` Moves ${moved} ${moved === 1 ? 'line' : 'lines'} in this quote.` : ` ${keptWords(moved)}`) : ''}` : undefined   // the drawing's words · (invented copy) a quote past Draft
          return (
            <div key={m.key} className={styles.measureRow} onFocus={() => setFocus(m.key)} onBlur={leave(m)}>
              <TextField label={on ? columnName(m) : `${columnName(m)} · ${UNIT_LABEL[u]}`} value={drafts[m.key] ?? editFigure(v, u)} numeric={u === 'mm2' ? 'amount' : 'decimal'} helper={help}
                         onChange={(x) => setDrafts((d) => ({ ...d, [m.key]: x }))} />
              {on ? (
                <span className={styles.units} onMouseDown={(e) => e.preventDefault()}>
                  <Chips label={`${m.name} in`} value={u} options={(['m2', 'ft2', 'mm2'] as AreaUnit[]).filter((x) => m.units.includes(x)).map((x) => ({ value: x, label: UNIT_LABEL[x] }))}
                         onChange={(x) => { commit(m); setUnits((s) => ({ ...s, [m.key]: x as AreaUnit })) }} />
                </span>
              ) : null}
              {/* (Dane, 2026-11-06) the working under Floor area / Wall area */}
              {!m.named ? (() => { const w = areaWorking(room, m.key === 'floor' ? 'floor' : 'wall', shape, usualMm); return w.lines.length ? <WorkingLines working={w} unit="m2" bare /> : null })() : null}
            </div>
          )
  }
  const areas = measures.filter((m) => !m.named), exclusions = measures.filter((m) => isExclusion(m)), others = measures.filter((m) => m.named && !isExclusion(m))
  return (
    <Dialog open onClose={() => { for (const m of measures) commit(m); onClose() }} title={room.name} size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="text" onPress={onRemove} data-testid="areas-sheet-remove">Remove</Button><Button onPress={() => { for (const m of measures) commit(m); onClose() }} data-testid="areas-sheet-done">Done</Button></>}>
      <div className={styles.sheet} data-testid="areas-sheet">
        <div className={styles.levelField}>
          <TextField label="Room" value={name ?? room.name} onChange={setName} onBlur={() => { if (name !== null && name.trim() && name.trim() !== room.name) onName(name); setName(null) }} />
          {/* a press keeps the focus where it is: leaving the field first would name the room what's half typed, and the pills would go from under the finger */}
          {namePills.length ? <div onMouseDown={(e) => e.preventDefault()} data-testid="areas-name-pills"><Chips label="Suggested room names" value={null} options={namePills} onChange={(v) => { setName(null); onName(v) }} className={styles.pillRow} /></div> : null}
        </div>
        {level ? (
          <div className={styles.levelField}>
            <TextField label="Level" value={lvl ?? room.level ?? ''} onChange={setLvl} onBlur={() => { if (lvl !== null && lvl.trim() !== (room.level ?? '')) onLevel(lvl.trim() || null); setLvl(null) }} />
            {/* (Dane's round) the same pills as the desk's Level box, always shown in the sheet — a tap sets the level */}
            <div onMouseDown={(e) => e.preventDefault()}><LevelPills rooms={rooms} typed={lvl ?? room.level ?? ''} onPick={(v) => { setLvl(null); onLevel(v) }} /></div>
          </div>
        ) : null}
        {/* (Dane, 2026-11-06) three groups, as the table's band: Dimensions (mm) · Area · Exclude */}
        <section className={styles.sheetGroup} aria-label="Dimensions in mm">
          <h3 className={styles.sheetGroupTitle}>Dimensions <span>(mm)</span></h3>
          <div className={styles.sizeRow}>
            <TextField label="Length" value={len ?? (lengthOk(room.length) ? String(Math.round(room.length)) : '')} numeric="digits" onChange={setLen} onBlur={() => sizeLeave('length', len, () => setLen(null))} />
            <TextField label="Width" value={wid ?? (lengthOk(room.width) ? String(Math.round(room.width)) : '')} numeric="digits" onChange={setWid} onBlur={() => sizeLeave('width', wid, () => setWid(null))} />
          </div>
          <TextField label="Height" value={hgt ?? (ceilingOk(room.height) ? String(Math.round(room.height)) : '')} numeric="digits" onChange={setHgt} onBlur={() => sizeLeave('height', hgt, () => setHgt(null))}
                     helper={ceilingOk(room.height) ? undefined : `Empty = the usual ${lengthText(ceilingOf(usualMm))}`} />
        </section>
        {areas.length ? <section className={styles.sheetGroup} aria-label="Area"><h3 className={styles.sheetGroupTitle}>Area</h3>{areas.map(field)}</section> : null}
        {others.length ? <section className={styles.sheetGroup} aria-label="Other"><h3 className={styles.sheetGroupTitle}>Other</h3>{others.map(field)}</section> : null}   {/* (Cut 9) a measure of its own, the band's Other */}
        {exclusions.length ? <section className={styles.sheetGroup} aria-label="Exclude"><h3 className={styles.sheetGroupTitle}>Exclude</h3>{exclusions.map(field)}</section> : null}
      </div>
    </Dialog>
  )
}

/** (Dane, 2026-11-06) "Add exclusion": a column every room of this home gets, taken off its floor or its wall area (a kitchen island, the
    windows); a hidden Floor or Wall comes back from here on a phone. (Cut 9 2026-11-07 — restores REG-3954, 1.0's measures; invented copy) Take off › Nothing:
    a measure of its own (Ceiling, Skirting), and the dialog says so — "Add measurement". Wall stays the default. */
function MeasureDialog({ open, hidden, onClose, onAdd }: { open: boolean; hidden: string[]; onClose: () => void; onAdd: (name: string, from?: MeasureFrom) => Promise<void> }) {
  const [name, setName] = useState('')
  const [from, setFrom] = useState<MeasureFrom>('wall')
  const [busy, setBusy] = useState(false)
  /* each opening starts empty, on Wall (render-phase adjust) */
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setName(''); setFrom('wall') } }
  const close = () => onClose()
  const send = (n: string, f?: MeasureFrom) => { setBusy(true); void onAdd(n, f).finally(() => setBusy(false)) }
  const ok = !!cleanName(name, 30) && !busy
  const own = from === 'none'
  const word = own ? 'Add measurement' : 'Add exclusion'
  return (
    <Dialog open={open} onClose={close} title={word} size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button isDisabled={!ok} onPress={() => send(name, from)} data-testid="areas-measure-save">{word}</Button></>}>
      <div className={styles.sheet}>
        <TextField label={own ? 'What to measure' : 'What to exclude'} value={name} onChange={setName} autoFocus helper={own ? 'For example Ceiling or Skirting. Every room gets a column for it, which you fill in.' : 'For example Windows or a kitchen island. Every room gets a column for it, which you fill in.'} />
        <div className={styles.levelField}>
          <span className={styles.fieldCaption}>Minus off</span>
          <Chips label="Minus off" value={from} options={[{ value: 'floor', label: 'Floor area' }, { value: 'wall', label: 'Wall area' }, { value: 'none', label: 'Nothing' }]} onChange={(v) => setFrom(v === 'floor' || v === 'none' ? v : 'wall')} />
        </div>
        {hidden.length ? (
          <div className={styles.hiddenRow}>
            {hidden.map((h) => { const n = h === 'floor' ? 'Floor' : 'Wall'; return <Button key={h} variant="primary" appearance="text" isDisabled={busy} onPress={() => send(n)} data-testid={`areas-show-${h}`}>{`Show ${n} again`}</Button> })}
          </div>
        ) : null}
      </div>
    </Dialog>
  )
}
