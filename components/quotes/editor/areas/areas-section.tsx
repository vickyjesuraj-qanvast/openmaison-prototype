'use client'

import { useEffect, useMemo, useRef, useState, type Dispatch, type FocusEvent, type KeyboardEvent, type SetStateAction } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { TextField } from '@/components/om/text-field'
import { Chips } from '@/components/om/chips'
import { Dialog } from '@/components/om/dialog'
import { EmptyState } from '@/components/om/empty-state'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSnackbar } from '@/components/om/snackbar'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { TABLET_DOWN, useMediaQuery } from '@/lib/breakpoint'
import { isRefusal, type Refusal } from '@/lib/company/template-rules'
import type { QuoteItem } from '@/lib/db/schema'
import { cleanName, editFigure, figure, fromUnit, homeLine, lineCount, linesUsing, measuresOf, readTyped, showsLevel, UNIT_LABEL, valueOf, type AreaUnit, type HomeAreas, type Measure, type MeasureKey, type Room } from '@/lib/areas/model'
import { addMeasure, addRoom, deleteRoom, readHomeAreas, removeMeasure, undoAreas, updateRoom, type AreasDone, type AreasUndo, type RoomPatch } from '@/app/leads/areas-actions'
import { SectionCard } from '../section-card'
import { atEdge, focusCell } from '../items/grid-keys'
import { roomAcross, roomDown } from './areas-keys'
import cells from '../items/items-table.module.css'
import styles from './areas.module.css'

/**
 * (UAT round 2026-11-01, wave B — item 2: "The home's areas, kept on the lead"; Urban Home's rows 500 · 588 · 572 · 577 · 644 and Q-N6) The quote
 * editor's "Home & areas" section, right after General info (his answer on row 572: a section of its own, not the left panel), drawn as the
 * proposal's option B:
 *   · the desk: a table typed into like the Items table — Room, Level (once a level is used), then each measure in its units (Floor mm² · m² · ft²,
 *     Wall m² · ft², the home's named measures m² · ft²), "Used by" and the room's ⋮; type in any unit and the others follow; Enter walks the
 *     column and past the last room adds one; a measure's ⋮ hides Floor or Wall, or deletes one the studio added, with Undo;
 *   · a phone and a touch tablet (≤1024): the rooms as cards — a card opens the room in a sheet, the unit picked beside the figure being typed,
 *     its other units and the lines it moves said under it;
 *   · the key lives on the LEAD (`lead_rooms`): every quote and revision of the home reads it. When an area changes the home's draft quotes
 *     follow — their linked lines move — with an Undo; a quote the client already has keeps its figures until it is revised.
 */
export function AreasCard({ quoteId, leadId, leadName, home, setHome, open, onToggle, lines, onReload, onShowLines, follows = true }: {
  quoteId: string
  /** This quote follows its areas (a Draft) — else its linked lines keep their figures until it is revised, and the room's sheet says so. */
  follows?: boolean
  leadId: string
  leadName: string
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
  const measures = useMemo(() => measuresOf(home.shape), [home.shape])
  const [levelFor, setLevelFor] = useState<string | null>(null)   // a room's ⋮ › Set its level: the column (or the field) comes in for it
  const levels = showsLevel(home.rooms) || levelFor !== null
  const [measureOpen, setMeasureOpen] = useState(false)
  const [roomOpen, setRoomOpen] = useState<string | null>(null)   // ≤1024: the room in its sheet
  const [focusId, setFocusId] = useState<{ id: string; n: number } | null>(null)
  const first = leadName.trim().split(/\s+/)[0] ?? leadName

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
  const patchLocal = (roomId: string, p: RoomPatch) => setHome((h) => ({ ...h, rooms: h.rooms.map((r) => (r.id === roomId ? patched(r, p) : r)) }))
  const patch = (room: Room, p: RoomPatch, what: string) => { patchLocal(room.id, p); void write(what, () => updateRoom(room.id, p, quoteId)) }
  const setFigure = (room: Room, m: Measure, unit: AreaUnit, value: number | null) => patch(room, { set: { m: m.key, unit, value } }, `change ${room.name}’s ${m.name.toLowerCase()}`)
  const add = (afterId?: string) => {
    void write('add the room', () => addRoom(leadId, { afterId: afterId ?? null, quoteId })).then((r) => { if (r && 'id' in r) { if (touch) setRoomOpen(String(r.id)); else setFocusId((f) => ({ id: String(r.id), n: (f?.n ?? 0) + 1 })) } })
  }
  const remove = (room: Room) => { setHome((h) => ({ ...h, rooms: h.rooms.filter((r) => r.id !== room.id) })); setRoomOpen(null); void write(`remove ${room.name}`, () => deleteRoom(room.id, quoteId)) }
  const dropMeasure = (m: Measure) => void write(m.named ? `delete ${m.name}` : `hide ${m.name}`, () => removeMeasure(leadId, m.key, quoteId))
  const newMeasure = (name: string) => { setMeasureOpen(false); void write('add the measure', () => addMeasure(leadId, name, quoteId)) }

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
  const hidden = home.shape.hidden
  const note = home.rooms.length ? `${homeLine(home.rooms)} · kept with ${leadName}’s home, so every quote of it uses these` : null   // the drawing's line

  /* the head's tools: the desk's two buttons; on the move the screen bar's + and ⋮ (the rooms' cards are the body) */
  const measureRef = useRef<HTMLSpanElement>(null)
  const [barMenu, setBarMenu] = useState(false)
  const actions = !home.rooms.length ? null : touch ? (
    <>
      <Tooltip label="Add room"><IconButton icon="add" label="Add room" variant="bare" onClick={() => add()} data-testid="areas-add-room" /></Tooltip>
      <span ref={measureRef}>
        <Tooltip label="More options" disabled={barMenu}><IconButton icon="more_vert" label="More options for Home & areas" variant="bare" aria-haspopup="menu" aria-expanded={barMenu} onClick={() => setBarMenu((o) => !o)} data-testid="areas-more" /></Tooltip>
      </span>
      <PortalMenu open={barMenu} anchor={measureRef} onClose={() => setBarMenu(false)} role="menu" align="right" width={MENU_WIDTH.wide} sheetTitle="Home & areas">
        <DropdownItem onSelect={() => { setBarMenu(false); setMeasureOpen(true) }} testId="areas-add-measure">Add a measure</DropdownItem>
        {measures.map((m) => <DropdownItem key={m.key} tone={m.named ? 'danger' : undefined} onSelect={() => { setBarMenu(false); dropMeasure(m) }}>{m.named ? `Delete ${m.name}` : `Hide ${m.name}`}</DropdownItem>)}
      </PortalMenu>
    </>
  ) : (
    /* (the simplify pass 2026-11-02, REG-4565) on a folded section the head's two buttons open it first — saved per quote, as a press on its line
       is — so the new room's name or the measure's dialog (inside the section's body) is in sight */
    <>
      <Button variant="primary" appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => { if (!open) onToggle(); setMeasureOpen(true) }} data-testid="areas-add-measure">Add a measure</Button>
      <Button variant="primary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={() => { if (!open) onToggle(); add() }} data-testid="areas-add-room">Add room</Button>
    </>
  )

  return (
    <SectionCard id="section-areas" title="Home & areas" open={open} onToggle={onToggle} actions={actions} note={touch ? null : note}>
      <div className={styles.body} data-areas="" data-testid="areas-section">
        {!home.rooms.length ? (
          <EmptyState icon="home" title={`No rooms yet for ${first}’s home`} kb={false} primaryLook="outlined" testId="areas-empty"
                      help="Add the rooms once — their floor and wall areas in mm², m² or ft². Every quote of this home uses them, and a line’s Qty follows one when you type = in it."
                      primary={{ label: 'Add room', icon: 'add', onPress: () => add(), testId: 'areas-first-room' }} />
        ) : touch ? (
          <>
            <ul className={styles.cards} data-testid="areas-cards">
              {home.rooms.map((room) => (
                <RoomCard key={room.id} room={room} measures={measures} used={lineCount(usedBy(room.id))} level={levels}
                          onOpen={() => setRoomOpen(room.id)} onUsed={() => showUsed(room)} onRemove={() => remove(room)} onLevel={() => { setLevelFor(room.id); setRoomOpen(room.id) }} />
              ))}
            </ul>
            <span className={styles.addRow}><Button variant="primary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={() => add()}>Add room</Button></span>
          </>
        ) : (
          <AreasTable home={home} measures={measures} levels={levels} levelFor={levelFor} hidden={hidden} usedBy={usedBy}
                      onName={(room, v) => patch(room, { name: v }, `rename ${room.name}`)} onLevel={(room, v) => patch(room, { level: v }, `set ${room.name}’s level`)} onLevelDone={() => setLevelFor(null)}
                      onFigure={setFigure} onAddAfter={(id) => add(id)} onRemove={remove} onSetLevel={(room) => setLevelFor(room.id)}
                      onUsed={showUsed} onDropMeasure={dropMeasure} />
        )}
      </div>
      <MeasureDialog open={measureOpen} hidden={hidden} onClose={() => setMeasureOpen(false)} onAdd={newMeasure} />
      {(() => {
        const room = roomOpen ? home.rooms.find((r) => r.id === roomOpen) : null
        return room ? <RoomSheet key={room.id} room={room} measures={measures} level={levels} lines={lines} follows={follows} onClose={() => { setRoomOpen(null); setLevelFor(null) }}
                                 onName={(v) => patch(room, { name: v }, `rename ${room.name}`)} onLevel={(v) => patch(room, { level: v }, `set ${room.name}’s level`)}
                                 onFigure={(m, unit, v) => setFigure(room, m, unit, v)} onRemove={() => remove(room)} /> : null
      })()}
    </SectionCard>
  )
}

/** A room with a patch applied, as the screen shows it at once (the server answers the same). */
function patched(r: Room, p: RoomPatch): Room {
  const out = { ...r, extra: { ...r.extra } }
  if (p.name !== undefined) out.name = cleanName(p.name) || r.name
  if (p.level !== undefined) out.level = p.level === null ? null : cleanName(p.level, 30) || null
  if (p.set) {
    const m2 = p.set.value === null ? null : fromUnit(p.set.value, p.set.unit)
    if (p.set.m === 'floor') out.floor = m2
    else if (p.set.m === 'wall') out.wall = m2
    else if (m2 === null) delete out.extra[p.set.m]
    else out.extra[p.set.m] = m2
  }
  return out
}

/* ── the desk's table: the listing's core (frame · head · cells), rows typed into like the Items table's ── */
function AreasTable({ home, measures, levels, levelFor, usedBy, onName, onLevel, onLevelDone, onFigure, onAddAfter, onRemove, onSetLevel, onUsed, onDropMeasure }: {
  home: HomeAreas; measures: Measure[]; levels: boolean; levelFor: string | null; hidden: string[]
  /** a level cell left — the column a room's ⋮ brought in goes again while no room has a level */
  onLevelDone: () => void
  usedBy: (roomId: string) => QuoteItem[]
  onName: (room: Room, v: string) => void; onLevel: (room: Room, v: string | null) => void
  onFigure: (room: Room, m: Measure, unit: AreaUnit, v: number | null) => void
  onAddAfter: (id: string) => void; onRemove: (room: Room) => void; onSetLevel: (room: Room) => void; onUsed: (room: Room) => void
  onDropMeasure: (m: Measure) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  /* each measure's first column carries its ⋮ in the head (28 more), so "Floor mm²" and "Wall m²" read whole beside it */
  const tracks = ['minmax(180px, 1fr)', ...(levels ? ['112px'] : []), ...measures.flatMap((m) => m.units.map((u, i) => `${Math.max(u === 'mm2' ? 136 : 104, Math.ceil(`${m.name} ${UNIT_LABEL[u]}`.length * 8) + 44) + (i === 0 ? 28 : 0)}px`)), '120px', '56px'].join(' ')   // a named measure's head reads whole
  /* the keyboard grid (grid-keys.ts, REG-475): Tab steps across, Enter / ↓ ↑ walk the column; Enter past the last room adds one after it */
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement) || !el.hasAttribute('data-edit') || !root.current) return
    const go = (t: ReturnType<typeof roomDown>) => {
      if (t === 'add') { const last = home.rooms.at(-1); if (last) { el.blur(); onAddAfter(last.id) } return }
      if (t) focusCell(t, scroller.current)
    }
    if (e.key === 'Enter') { e.preventDefault(); go(roomDown(root.current, el, e.shiftKey ? -1 : 1)) }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const t = roomDown(root.current, el, e.key === 'ArrowDown' ? 1 : -1); if (t !== 'add') go(t) }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && atEdge(el, e.key === 'ArrowRight' ? 1 : -1)) { const t = roomAcross(root.current, el, e.key === 'ArrowRight' ? 1 : -1); if (t) { e.preventDefault(); focusCell(t, scroller.current) } }
  }
  return (
    <>
    <div className={styles.frame} ref={scroller} data-testid="areas-table">
      <div ref={root} className={styles.grid} role="table" aria-label="Home & areas" style={{ gridTemplateColumns: tracks }} onKeyDown={onKey} data-kb-own="">
        <div className={styles.head} role="row">
          <div role="columnheader" className={styles.hCell}><span className={styles.hLabel}>Room</span></div>
          {levels ? <div role="columnheader" className={styles.hCell}><span className={styles.hLabel}>Level</span></div> : null}
          {measures.map((m, mi) => m.units.map((u, ui) => (
            <div key={`${m.key}:${u}`} role="columnheader" className={styles.hNum} data-measure-start={mi > 0 && ui === 0 ? '' : undefined}>
              <span className={styles.hLabel}>{m.name} {UNIT_LABEL[u]}</span>
              {ui === 0 ? <MeasureMenu m={m} onDrop={() => onDropMeasure(m)} /> : null}
            </div>
          )))}
          <div role="columnheader" className={styles.hCell}><span className={styles.hLabel}>Used by</span></div>
          <div role="columnheader" className={styles.hCell} aria-label="Actions" />
        </div>
        {home.rooms.map((room) => {
          const used = usedBy(room.id)
          return (
            <div key={room.id} role="row" className={styles.row} data-room-id={room.id} data-testid="areas-row">
              <div role="cell" className={`${styles.cell} ${styles.cName}`}><WordCell value={room.name} col="name" label={`Name of ${room.name}`} onCommit={(v) => onName(room, v)} /></div>
              {levels ? <div role="cell" className={styles.cell}><WordCell value={room.level ?? ''} col="level" label={`Level of ${room.name}`} placeholder="e.g. Level 2" autoFocus={levelFor === room.id} onCommit={(v) => onLevel(room, v.trim() || null)} onLeave={onLevelDone} /></div> : null}
              {measures.map((m, mi) => m.units.map((u, ui) => (
                <div key={`${m.key}:${u}`} role="cell" className={`${styles.cell} ${styles.cNum}`} data-measure-start={mi > 0 && ui === 0 ? '' : undefined}>
                  <FigureCell m2={valueOf(room, m.key)} unit={u} col={`${m.key}-${u}`} label={`${m.name} of ${room.name} in ${UNIT_LABEL[u]}`} onCommit={(v) => onFigure(room, m, u, v)} />
                </div>
              )))}
              <div role="cell" className={styles.cell}>
                {used.length ? <button type="button" className={styles.used} onClick={() => onUsed(room)} data-testid="areas-used">{lineCount(used)} {lineCount(used) === 1 ? 'line' : 'lines'}</button> : <span className={styles.muted}>—</span>}
              </div>
              <div role="cell" className={`${styles.cell} ${styles.cKebab}`}><RoomMenu room={room} levels={levels} onRemove={() => onRemove(room)} onSetLevel={() => onSetLevel(room)} /></div>
            </div>
          )
        })}
      </div>
    </div>
    <p className={styles.foot}>Type in any unit; the others follow (m² = mm² ÷ 1,000,000 · ft² = m² × 10.764).</p>
    </>
  )
}

/** A word cell (a room's name, its level) — text at rest, the Items table's box while typed in; committed on leaving, Esc puts it back. */
function WordCell({ value, col, label, placeholder, autoFocus, onCommit, onLeave }: { value: string; col: string; label: string; placeholder?: string; autoFocus?: boolean; onCommit: (v: string) => void; /** after every leave, changed or not */ onLeave?: () => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const cancelled = useRef(false)
  return (
    <input className={`${cells.input} ${styles.word}`} data-edit="" data-col={col} aria-label={label} placeholder={placeholder} autoFocus={autoFocus} value={draft ?? value}
           onFocus={(e) => { setDraft(value); e.currentTarget.select() }} onChange={(e) => setDraft(e.target.value)}
           onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
           onBlur={() => { const c = cancelled.current; cancelled.current = false; if (!c && draft !== null && draft.trim() !== value.trim() && (draft.trim() || col === 'level')) onCommit(draft); setDraft(null); onLeave?.() }} />
  )
}

/** A figure cell — "29.00" / "29,000,000" at rest, the plain figure while typed in; digits only (REG-150); empty clears it. */
function FigureCell({ m2, unit, col, label, onCommit }: { m2: number | null; unit: AreaUnit; col: string; label: string; onCommit: (v: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const start = useRef('')
  const cancelled = useRef(false)
  return (
    <input className={`${cells.input} ${styles.fig}`} data-edit="" data-col={col} inputMode="decimal" aria-label={label} value={draft ?? figure(m2, unit)}
           onFocus={(e) => { const s = editFigure(m2, unit); start.current = s; setDraft(s); const el = e.currentTarget; requestAnimationFrame(() => { if (document.activeElement === el) el.select() }) }}
           onChange={(e) => setDraft(e.target.value.replace(unit === 'mm2' ? /[^0-9,]/g : /[^0-9.,]/g, ''))}
           onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; e.currentTarget.blur() } }}
           onBlur={() => { const c = cancelled.current; cancelled.current = false; if (!c && draft !== null && draft !== start.current) { const v = readTyped(draft); if (v !== undefined) onCommit(v) } setDraft(null) }} />
  )
}

/** A measure's ⋮ in its first column's head: Floor and Wall hide, a measure the studio added is deleted (row 577; 1.0's rule). */
function MeasureMenu({ m, onDrop }: { m: Measure; onDrop: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={ref} className={styles.hMenu}>
      <Tooltip label={`${m.name} options`} disabled={open}><IconButton icon="more_vert" label={`${m.name} options`} size={24} iconSize={16} variant="bare" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid={`areas-measure-${m.key}`} /></Tooltip>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" width={MENU_WIDTH.standard} sheetTitle={m.name}>
        <DropdownItem tone={m.named ? 'danger' : undefined} onSelect={() => { setOpen(false); onDrop() }}>{m.named ? `Delete ${m.name}` : `Hide ${m.name}`}</DropdownItem>
      </PortalMenu>
    </span>
  )
}

/** A room's ⋮: Set its level (until the home uses levels) · Remove room — with Undo. */
function RoomMenu({ room, levels, onRemove, onSetLevel }: { room: Room; levels: boolean; onRemove: () => void; onSetLevel: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={ref} className={styles.kebab} data-open={open || undefined}>
      <Tooltip label="More options" disabled={open}><IconButton icon="more_vert" label={`More options for ${room.name}`} variant="bare" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="areas-room-more" /></Tooltip>
      <PortalMenu open={open} anchor={ref} onClose={() => setOpen(false)} role="menu" align="right" width={MENU_WIDTH.standard} sheetTitle={room.name}>
        {levels ? null : <DropdownItem onSelect={() => { setOpen(false); onSetLevel() }}>Set its level</DropdownItem>}
        <DropdownItem tone="danger" onSelect={() => { setOpen(false); onRemove() }} testId="areas-remove-room">Remove room</DropdownItem>
      </PortalMenu>
    </span>
  )
}

/* ── ≤1024: a room as a card — its name and ⋮, a line per measure in m² · ft², "Used by n lines" (the drawing's phone) ── */
function RoomCard({ room, measures, used, level, onOpen, onUsed, onRemove, onLevel }: { room: Room; measures: Measure[]; used: number; level: boolean; onOpen: () => void; onUsed: () => void; onRemove: () => void; onLevel: () => void }) {
  const lines = measures.map((m) => { const v = valueOf(room, m.key); return v === null ? null : `${m.name} ${figure(v, 'm2')} m² · ${figure(v, 'ft2')} ft²` }).filter((x): x is string => !!x)
  return (
    <li className={styles.card} data-room-id={room.id} data-testid="areas-card">
      <button type="button" className={styles.cardBtn} onClick={onOpen} aria-label={`Edit ${room.name}`}>
        <span className={styles.cardName}>{room.name}{level && room.level ? <span className={styles.cardLevel}> · {room.level}</span> : null}</span>
        {lines.length ? lines.map((l) => <span key={l} className={styles.cardLine}>{l}</span>) : <span className={styles.cardLine} data-empty="">No areas yet</span>}
      </button>
      {used ? <button type="button" className={styles.cardUsed} onClick={onUsed} data-testid="areas-used">Used by {used} {used === 1 ? 'line' : 'lines'}</button> : null}
      <span className={styles.cardMenu}><RoomMenu room={room} levels={level} onRemove={onRemove} onSetLevel={onLevel} /></span>
    </li>
  )
}

/** ≤1024: the room in a sheet (the house Dialog's form — a bottom sheet on a phone): its name, its level once used, then each measure — the
    unit picked beside the figure being typed (the drawing's m² · ft² · mm²), its other units and the lines it moves said under it. */
function RoomSheet({ room, measures, level, lines, follows, onClose, onName, onLevel, onFigure, onRemove }: {
  room: Room; measures: Measure[]; level: boolean; lines: QuoteItem[]; follows: boolean
  onClose: () => void; onName: (v: string) => void; onLevel: (v: string | null) => void; onFigure: (m: Measure, unit: AreaUnit, v: number | null) => void; onRemove: () => void
}) {
  const [name, setName] = useState<string | null>(null)
  const [lvl, setLvl] = useState<string | null>(null)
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
  return (
    <Dialog open onClose={() => { for (const m of measures) commit(m); onClose() }} title={room.name} size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="text" onPress={onRemove} data-testid="areas-sheet-remove">Remove room</Button><Button onPress={() => { for (const m of measures) commit(m); onClose() }} data-testid="areas-sheet-done">Done</Button></>}>
      <div className={styles.sheet} data-testid="areas-sheet">
        <TextField label="Room" value={name ?? room.name} onChange={setName} onBlur={() => { if (name !== null && name.trim() && name.trim() !== room.name) onName(name); setName(null) }} />
        {level ? <TextField label="Level" value={lvl ?? room.level ?? ''} placeholder="e.g. Level 2" onChange={setLvl} onBlur={() => { if (lvl !== null && lvl.trim() !== (room.level ?? '')) onLevel(lvl.trim() || null); setLvl(null) }} /> : null}
        {measures.map((m) => {
          const u = unitOf(m)
          const on = focus === m.key
          const v = valueOf(room, m.key)
          const moved = lineCount(linesUsing(lines.filter((l) => l.kind !== 'group'), room.id, m.key))
          const others = (['ft2', 'm2', 'mm2'] as AreaUnit[]).filter((x) => x !== u && m.units.includes(x)).map((x) => `${figure(v, x)} ${UNIT_LABEL[x]}`).join(' · ')   // the drawing's order: "= 100.11 ft² · 9,300,000 mm²"
          const help = on && v !== null ? `= ${others}.${moved ? (follows ? ` Moves ${moved} ${moved === 1 ? 'line' : 'lines'} in this quote.` : ` ${moved} ${moved === 1 ? 'line here keeps its figure' : 'lines here keep their figures'} until the quote is revised.`) : ''}` : undefined   // the drawing's words · (invented copy) a quote past Draft
          return (
            <div key={m.key} className={styles.measureRow} onFocus={() => setFocus(m.key)} onBlur={leave(m)}>
              <TextField label={on ? m.name : `${m.name} · ${UNIT_LABEL[u]}`} value={drafts[m.key] ?? editFigure(v, u)} numeric={u === 'mm2' ? 'amount' : 'decimal'} helper={help}
                         onChange={(x) => setDrafts((d) => ({ ...d, [m.key]: x }))} />
              {on ? (
                <span className={styles.units} onMouseDown={(e) => e.preventDefault()}>
                  <Chips label={`${m.name} in`} value={u} options={(['m2', 'ft2', 'mm2'] as AreaUnit[]).filter((x) => m.units.includes(x)).map((x) => ({ value: x, label: UNIT_LABEL[x] }))}
                         onChange={(x) => { commit(m); setUnits((s) => ({ ...s, [m.key]: x as AreaUnit })) }} />
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
    </Dialog>
  )
}

/** "+ Add a measure": a name for every room of this home (Ceiling, Skirting) — in m² and ft²; a hidden Floor or Wall comes back from here. */
function MeasureDialog({ open, hidden, onClose, onAdd }: { open: boolean; hidden: string[]; onClose: () => void; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  const close = () => { setName(''); onClose() }
  const ok = !!cleanName(name, 30)
  return (
    <Dialog open={open} onClose={close} title="Add a measure" size="form" width={400} portal
            footer={<><Button variant="secondary" appearance="outlined" onPress={close}>Cancel</Button><Button isDisabled={!ok} onPress={() => { onAdd(name); setName('') }} data-testid="areas-measure-save">Add measure</Button></>}>
      <div className={styles.sheet}>
        <TextField label="Measure" value={name} onChange={setName} autoFocus helper="Every room of this home gets it, in m² and ft² — Ceiling, Skirting" />
        {hidden.length ? (
          <div className={styles.hiddenRow}>
            {hidden.map((h) => { const n = h === 'floor' ? 'Floor' : 'Wall'; return <Button key={h} variant="primary" appearance="text" onPress={() => { onAdd(n); setName('') }} data-testid={`areas-show-${h}`}>{`Show ${n} again`}</Button> })}
          </div>
        ) : null}
      </div>
    </Dialog>
  )
}
