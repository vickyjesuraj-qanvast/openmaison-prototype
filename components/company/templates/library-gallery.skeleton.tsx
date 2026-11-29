import type { CSSProperties } from 'react'
import { GhostBandFit } from '@/components/shell/ghost-band-fit'   // (Vicky's fixes 2026-11-26, F1)
import { Bone } from '@/components/shell/skeleton'
import { phoneOnly } from '@/components/shell/ghost-kit'
import folderStyles from '@/components/om/folders/folder-card.module.css'
import gallery from './quote-templates-gallery.module.css'
import table from './templates-table.module.css'
import styles from './library-gallery.module.css'
import emptyStyles from '@/components/om/empty-state.module.css'
import pillStyles from '@/components/om/scope-pill.module.css'
import { Icon } from '@/components/om/icon'

/** A bone whose box the stylesheet sizes per width (the pill is 114 × 36 at a desk, 72 × 36 on a touch tablet or a phone). */
const Box = ({ cls }: { cls: string }) => <span className={`${styles.gBox} ${cls}`}><Bone w="100%" style={{ height: '100%' }} /></span>

/** (the calm UI build 2026-10-27 — the closing regression) A scope pill or its to-do twin as a bone the pill's own size: the house pill's box
    (scope-pill.module.css) holds its words unseen and the bone covers it, so it is as wide as "Type: All ▾" at every width — the UI audit's 4-24
    took the narrow bar's short label away — and a to-do's short "1" stands ≤1024 as the page's does. */
export type GhostPill = { label: string; short?: string; icon?: string; todo?: boolean }
function PillBone({ label, short, icon, todo = false }: GhostPill) {
  return (
    <span className={styles.gPillBox}>
      <span className={pillStyles.pill} data-tone={todo ? 'attention' : undefined} data-short={short !== undefined || undefined} style={{ visibility: 'hidden' }}>
        {icon ? <Icon name={icon} size={18} weight={300} /> : null}
        <span className={pillStyles.label}>{label}</span>
        {short !== undefined ? <span className={pillStyles.short}>{short}</span> : null}
        {todo ? null : <span className={pillStyles.chev}><Icon name="keyboard_arrow_down" size={20} /></span>}
      </span>
      <Bone w="100%" r={4} className={styles.gPillBone} style={{ height: '100%' }} />
    </span>
  )
}

/**
 * (REG-708) The Folders group's ghost on the house folder card's own classes (components/om/folders/folder-card): the group's head (the
 * select-all box and "Folders" — `check`), then the folder cards on the host's track (`min`: the galleries' 248, the Files tab's 299).
 */
export function GhostFolderGroup({ count, min, check = false, head = true, headClass }: { count: number; /** the host's track; none = the card's own (299, 220 narrow) */ min?: number; check?: boolean; /** (the calm UI build 2026-10-27) FolderGroup's `head` */ head?: boolean; /** (the phone pass 2026-11-29) the head's own class — a desk-only head */ headClass?: string }) {
  return (
    <div className={folderStyles.group}>
      {head ? <div className={`${folderStyles.groupHead}${headClass ? ` ${headClass}` : ''}`}>{check ? <><Bone w={18} h={18} style={{ margin: 3 }} /><Bone w={50} h={14} /></> : <Bone w={64} h={16} className={styles.gLine} />}</div> : null}
      <div className={folderStyles.row} style={min ? ({ '--folder-min': `${min}px`, '--folder-min-narrow': `${min}px` } as CSSProperties) : undefined}>
        {Array.from({ length: Math.min(count, 12) }, (_, i) => (
          <div key={i} className={`${folderStyles.folder} ${styles.gFolder}`}><span className={styles.gPick}><Bone w={24} h={24} /></span><Bone w={24} h={24} /><span className={styles.gFolderText}><Bone w="60%" h={14} className={styles.gFolderName} /><Bone w="36%" h={10} className={styles.gFolderCount} /></span></div>
        ))}
      </div>
    </div>
  )
}

/**
 * (verify round 1, F166 · the Materials ghost) The house library gallery's ghost body — its toolbar, its Folders row and its cards — drawn on
 * the gallery's OWN classes (the toolbar, the folder group and row, the card grid, the 220 / 160 thumb band, the card body), so at every width
 * the bones stand where the page lands: two cards a row at 390, one at 320, the kebab-free body a phone gets. The host draws its header (and
 * an intro) around it; `loading.tsx` and the page's PageReveal draw the same thing.
 */
export function LibraryGalleryGhost({ pill = false, todos = [], filters = false, newFolder = true, folders = 0, cards = 8, footLines = 1, footLinesPhone, newW, list, first = false, rows = 0 }: {
  /** A scope pill leads the tools (the AI Visualizer's Kind) — its words, when given, size the bone as the page's pill ("Type: All"). */
  pill?: boolean | string
  /** (the calm UI build 2026-10-27) The to-do twins before the pill ("1 approval", "1" ≤1024), as the page draws them while something waits —
      on a phone they and the pill can push the tools onto a second line. */
  todos?: { label: string; short: string; icon?: string }[]
  /** The Filters button (a library with facets). */
  filters?: boolean
  newFolder?: boolean
  /** How many folder cards the open level shows (0 = no Folders row). */
  folders?: number
  cards?: number
  /** (audit 2026-09-26) Lines in the card's foot — Materials says where it is quoted and who edited it on two. */
  footLines?: 1 | 2
  /** (the pending calls build 2026-11-03, card c02-rs6 b) On a phone the card's foot wraps to this many lines (the Visualizer's rooms line). */
  footLinesPhone?: number
  /** (UX audit S12) The New button's desk width when it is not New ▾ (Materials' "New material"). */
  newW?: number
  /** (UX audit S8) The list view (the listing's table model) from 768 up — its tracks, the name column's selection box, how many rows —
      while a phone keeps the cards, as the page does. */
  list?: ListGhost
  /** (UX audit build, REG-735's first run) The library holds nothing: the bar keeps the name and ⋮, the body is the start card
      (EmptyState's own classes) — what the page opens on (lib/ghost-shape.tsx says which). */
  first?: boolean
  /** (Contracts on the move, P-10 — opt-in, Templates › Contracts) a phone and a tablet held upright land on ROWS — the gallery's `move` — so the
      ghost draws that many rows (and the folders as rows) there, and the cards from 768 up held sideways; the stylesheet picks. */
  rows?: number
}) {
  const free = !pill && !todos.length   // (the phone pass 2026-11-29 — REG-7386) no scope at the bar's left
  if (first) return (
    <>
      <div className={`${gallery.toolbar} ${styles.bar}`} aria-hidden>
        <div className={styles.where}><h2 className={styles.here}><Bone w={104} h={20} className={styles.gLine} /></h2></div>
        <div className={`${gallery.toolbarEnd} ${styles.end}`}><div className={styles.tools}><Box cls={styles.gIcon!} /></div></div>
      </div>
      <FirstRunCardGhost />
    </>
  )
  return (
    <>
      <div className={`${gallery.toolbar} ${styles.bar}`} aria-hidden>
        {/* (the phone pass 2026-11-29 — REG-7386) a phone's bar with no scope: the folders' head at its left (the group under it headless there),
            else the count — as the page draws them */}
        {free && folders > 0 ? <span className={`${styles.barFolders} ${phoneOnly}`}><Bone w={20} h={20} r={4} /><Bone w={76} h={14} className={styles.gLine} /></span> : null}
        <div className={styles.where}><h2 className={styles.here} data-phone-count={free && folders === 0 ? '' : undefined}><Bone w={104} h={20} className={styles.gLine} /></h2></div>
        {/* (wave E, gallery-9) the bar's two groups, as the page draws them — on a phone the pill at the left, the tools at the right, New
            Folder inside New ▾ */}
        <div className={`${gallery.toolbarEnd} ${styles.end}`}>
          {pill || todos.length ? (
            <div className={styles.scopes}>
              {todos.map((t) => <span key={t.label} className={styles.todo}><PillBone label={t.label} short={t.short} icon={t.icon ?? 'approval'} todo /></span>)}
              {typeof pill === 'string' ? <PillBone label={pill} /> : pill ? <Box cls={styles.gPill!} /> : null}
            </div>
          ) : null}
          <div className={styles.tools}>
            {newFolder ? <span className={styles.folderSlot} data-keep={newW ? '' : undefined}><Box cls={styles.gIcon!} /></span> : null}   {/* (pending modules S17) a plain New keeps New Folder on a phone, as the page's does */}
            <span className={`${styles.gBox} ${styles.gNew}`} style={newW ? ({ '--g-new': `${newW}px` } as CSSProperties) : undefined}><Bone w="100%" style={{ height: '100%' }} /></span>
            <Box cls={styles.gSearch!} />
            {filters ? <Box cls={styles.gIcon!} /> : null}
            {list ? <span className={`${styles.columnsTool} ${styles.gDeskOnly}`}><Box cls={styles.gIcon!} /></span> : null}
            {rows ? <span className={`${styles.gNoRows} ${styles.gViewSlot}`}><Box cls={styles.gView!} /></span> : <Box cls={styles.gView!} />}
            <Box cls={styles.gIcon!} />
          </div>
        </div>
      </div>
      {rows ? (
        <div className={`${styles.moveList} ${styles.gRows}`} aria-hidden>
          <div className={styles.moveGroup}>{Array.from({ length: rows }, (_, i) => <GhostMoveRow key={i} i={i} />)}</div>
          {folders > 0 ? <div className={styles.moveGroup}>{Array.from({ length: Math.min(folders, 6) }, (_, i) => <GhostMoveRow key={i} i={i + 1} folder />)}</div> : null}
        </div>
      ) : null}
      {list ? <span className={styles.gListOnly}><LibraryTableGhost {...list} folders={folders} /></span> : null}
      <div className={`${styles.gridStack}${list ? ` ${styles.gGridOnly}` : ''}${rows ? ` ${styles.gNoRows}` : ''}`} aria-hidden>
        {folders > 0 ? <GhostFolderGroup count={folders} min={248} headClass={free ? styles.gDeskHead : undefined} /> : null}   {/* (the restore 2026-10-31, R-233) the gallery's folders under their head again */}
        {cards > 0 ? (
          <div className={`${gallery.grid} ${styles.cards}`}>
            {Array.from({ length: cards }, (_, i) => (
              <div key={i} className={gallery.card}>
                <span className={`${gallery.thumb} ${styles.gThumb}`} />
                <span className={`${gallery.body} ${styles.cardBody}`}>
                  <span className={gallery.nameRow}><Bone w={['72%', '56%', '64%', '48%'][i % 4]!} h={14} /></span>
                  <span className={gallery.meta}><Bone w={['52%', '64%', '44%', '58%'][i % 4]!} h={12} className={styles.gLine} /></span>
                </span>
                <span className={gallery.usage}><Bone w={['66%', '50%', '60%', '46%'][i % 4]!} h={12} className={styles.gLine} />{footLines === 2 ? <Bone w={['48%', '58%', '42%', '54%'][i % 4]!} h={12} className={`${styles.gLine} ${styles.gFoot2}`} /> : null}{footLinesPhone && footLinesPhone > footLines ? Array.from({ length: footLinesPhone - footLines }, (_, n) => <Bone key={n} w={['52%', '44%', '58%'][n % 3]!} h={12} className={`${styles.gLine} ${styles.gFoot2} ${phoneOnly}`} />) : null}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </>
  )
}

/** (P-10) A row on the move as a ghost, on the row's own classes: the name over the facts line (the folder glyph before a folder's name). */
function GhostMoveRow({ i, folder = false }: { i: number; folder?: boolean }) {
  return (
    <div className={styles.moveRow}>
      <div className={styles.moveOpen}>
        <span className={styles.moveName}><Bone w={folder ? cycle([96, 120], i) : cycle(['72%', '56%', '64%', '48%'], i)} h={16} className={styles.gLine} /></span>
        <span className={styles.moveFacts}><span className={styles.moveFactsText}><Bone w={cycle(['82%', '70%', '76%', '64%'], i)} h={12} className={styles.gLine} /></span><Bone w={24} h={24} /></span>
      </div>
      <span className={styles.moveKebab}><Bone w={36} h={36} r={4} /></span>
    </div>
  )
}

/** (UX audit S8) A library's list view as a ghost: the list's own stylesheet (templates-table on the table core) — head 56, rows 60, the folder
    rows first, the name cell's selection box, glyph and name, a line per column. `tracks` are the list's default columns in order (the name's
    fluid track first); the frame is drawn as scrolled sideways, as the real one is once its columns pass the page's width. */
export type ListGhost = { tracks: string[]; rows: number; select?: boolean; cells?: (number | string)[]
  /** (One Settings 2026-11-28, fx13-f — additive) The tracks (their index in `tracks`) the page rests with a mouse where its frame is narrower than
      the list needs with them (the gallery's `restBelow`), the first at the widest. The ghost's frame is its own container, so it rests the same
      columns in the same frame — Settings' list beside it or not; a touch tablet and a phone draw every track, as their pages do. */
  rests?: number[] }
/** (fx13-f) A track's floor in px (the fluid name's 318), as the band's fit reads it */
const floorOf = (t: string) => Number(/(\d+)px/.exec(t)?.[1]) || 0
const idOf = (text: string) => { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0; return `r${(h >>> 0).toString(36)}` }
/** (fx13-f) The ghost's rests as CSS: its tracks by default, and below each width its frame needs a narrower set — the rested cells gone and the
    grid's tracks without them. Written once per table (React hoists a `<style href>` into the head, the server's markup included). */
function GhostRests({ id, tracks, steps }: { id: string; tracks: string[]; steps: { need: number; gone: number[] }[] }) {
  const sel = `[data-ghost-rests='${id}']`
  const set = (gone: number[]) => [...tracks.filter((_, i) => !gone.includes(i)), '48px'].join(' ')
  /* the container is the card's box, its 1px border each side included: the page's frame (its client width) is 2 less */
  const below = steps.map((s) => `@container om-lib-rest (max-width: ${s.need + 1}px) { ${sel} { --tracks: ${set(s.gone)}; } ${s.gone.map((i) => `${sel} > * > :nth-child(${i + 1})`).join(', ')} { display: none; } }`).join(' ')
  const css = `${sel} { --tracks: ${set([])}; } @media (hover: hover) and (min-width: 768px) { ${below} }`
  return <style href={`om-ghost-rests-${id}`} precedence="default">{css}</style>
}
function LibraryTableGhost({ tracks, rows, select = false, cells = [], folders = 0, rests = [] }: ListGhost & { folders?: number }) {
  const cols = tracks.length
  const line = (c: number, r: number) => <Bone w={cells[c] ?? cycle([56, 72, 48, 64], r + c)} h={12} />
  const name = (r: number, folder: boolean) => (
    <div className={`${table.cell} ${table.colName}`}>
      {select ? <Bone w={18} h={18} className={styles.gCheck} /> : null}
      <Bone w={36} h={36} r={4} style={{ flexShrink: 0 }} />   {/* (REG-820) the house square */}
      <Bone w={folder ? cycle([72, 88], r) : cycle(['46%', '58%', '40%', '52%', '62%', '44%'], r)} h={14} />
    </div>
  )
  /* (Vicky's fixes 2026-11-26, F1) the width the list needs — each track's floor and the ⋮'s 48 — so its band casts the shadow only below it, as
     the page's (GhostBandFit); the frame is its own container */
  /* (One Settings 2026-11-28, fx13-f) with rests, each step's need is the floors still shown, and the band's fit is the narrowest set's */
  const steps: { need: number; gone: number[] }[] = []
  for (const r of rests) { const gone = steps.at(-1)?.gone ?? []; steps.push({ need: tracks.reduce((a, t, i) => a + (gone.includes(i) ? 0 : floorOf(t)), 48), gone: [...gone, r] }) }
  const left = steps.at(-1)?.gone ?? []
  const fit = tracks.reduce((a, t, i) => a + (left.includes(i) ? 0 : floorOf(t)), 48)
  const restId = rests.length ? idOf(`${tracks.join(' ')}|${rests.join(',')}`) : null
  const card = (
    <div className={table.card} data-overflow="" data-band-fit={fit} data-ghost-rests={restId ?? undefined} aria-hidden style={{ ...(restId ? {} : { '--tracks': [...tracks, '48px'].join(' ') }), containerType: 'inline-size', containerName: 'om-lib-ghost' } as CSSProperties}>
      <div className={table.head} data-ghost-band-after="">
        {tracks.map((_, c) => <div key={c} className={`${table.hCell}${c === 0 ? ` ${table.colName}` : ''}`}>{c === 0 && select ? <Bone w={18} h={18} className={styles.gCheck} /> : null}<Bone w={c === 0 ? 40 : cycle([36, 44, 52, 40, 64], c)} h={10} /></div>)}
      </div>
      {Array.from({ length: folders + rows }, (_, r) => (
        <div key={r} className={table.row} data-ghost-band-after="">
          {name(r, r < folders)}
          {Array.from({ length: cols - 1 }, (_, c) => <div key={c} className={table.cell}>{r < folders ? (c === cols - 3 ? line(c, r) : null) : line(c, r)}</div>)}
        </div>
      ))}
    </div>
  )
  return (
    <>
    <GhostBandFit fit={fit} container="om-lib-ghost" />
    {restId ? <><GhostRests id={restId} tracks={tracks} steps={steps} /><div style={{ containerType: 'inline-size', containerName: 'om-lib-rest' }}>{card}</div></> : card}
    </>
  )
}
const cycle = <T,>(list: readonly T[], i: number): T => list[i % list.length]!

/** (UX audit build) The house first-run card's ghost (components/om/empty-state): the tinted well, the title, two lines of help, two buttons. */
export function FirstRunCardGhost() {
  return (
    <div className={emptyStyles.empty} data-tone="first" aria-hidden>
      <Bone w={72} h={72} r={8} style={{ marginBottom: 8 }} />
      <Bone w={170} h={18} />
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}><Bone w={300} h={12} /><Bone w={230} h={12} /></span>
      <span className={emptyStyles.actions}><Bone w={176} h={36} r={4} /><Bone w={132} h={36} r={4} /></span>
    </div>
  )
}
