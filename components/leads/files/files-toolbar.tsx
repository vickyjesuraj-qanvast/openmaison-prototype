'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { FolderCrumbs } from '@/components/om/folders/folder-crumbs'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { SegmentedIconToggle } from '@/components/om/segmented'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { useSheetLayout } from '@/components/om/sheet'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import type { FileRow } from '@/lib/leads/file-model'
import { ReachMark } from './files-grid'   // (UAT round 2026-11-02, row 639) the open folder's eye
import grid from './files-grid.module.css'
import styles from './files-toolbar.module.css'

/** (the sales demo 2026-11-30 — section C) the row rests with its reason in it, never a press that answers "Coming soon" (invented copy) */
const DRIVE_REASON = 'Not connected in this demo'

export type FilesView = 'list' | 'grid'

export type FilesToolbarProps = {
  /** (REG-735) The list is empty (not filtered): only the title and ⋮ — the empty card carries the ways in, and search, Filters and
      the columns have nothing to act on yet. The first record brings them back. */
  bare?: boolean
  /** (REG-664) The way from the top down to the open folder (frame 91) — empty at the root ("All Files"). */
  trail: FileRow[]
  /** A crumb or Back (up one level): the folder to open, null = All Files. */
  onGo: (folderId: string | null) => void
  /** (REG-664) New Folder, beside New File — the tab could make a folder only from the empty state or inside the Move dialog. */
  onNewFolder: () => void
  /** Breadcrumb kebab (931:39719 → folder menu 200×118): Move · Rename · Delete — (row 639) and Show this folder to {client}. */
  onFolderMenu: (action: 'move' | 'rename' | 'delete' | 'show') => void
  /** (UAT round 2026-11-02, row 639) the open folder's Show this folder to {client} / Stop showing row — null hides it */
  show?: { label: string; help: string; disabled: boolean } | null
  query: string
  onQuery: (q: string) => void
  /** New File menu (931:40128): From Local Files · From Google Drive. (pending modules S05 — the card's "'Company Files' names a home that
      does not exist") From Company Files is gone: no studio-wide files library exists to pick from. Drive stays the developers' (OAuth). */
  onNew: (kind: 'local' | 'drive') => void
  /** filter_list (931:40164) — (UX audit 2026-09-30, T9) opens Files › Filters (Type · Owner · Updated); no mock, the Tasks panes. */
  onFilter: () => void
  /** Active filter groups — the badge on the filter button (the tab toolbars' pattern). */
  filterCount?: number
  /** Column settings (REG-454) — only in the list view, and never on a phone. */
  onColumns?: () => void
  view: FilesView
  onView: (view: FilesView) => void
  /** Header kebab (931:40139, 200×46): Deleted Files. */
  onMenu: (action: 'deleted') => void
  /** (simplify S-03 · Q-02) On a project: the Files & notes group's view switch in the "All Files" title's place — inside a folder the crumbs
      stand there as before (they lead back to All Files). */
  views?: ReactNode
  /** (pending modules S06) the viewer reads only (Accounting): search, Filters, the columns and the view — nothing that adds or changes a file */
  readOnly?: boolean
  /** (Leads on the move, L4 — P-11 · C-09) A phone's first action: the camera at once, the photos landing in the open folder. */
  onPhoto?: () => void
  /** (the Projects polish 2026-11-26 — Vicky: "every other view ends with its New") On a project the row ends with its create, as the project's
      other views (R8): search · Filters · the columns · the view · New folder · + New file ▾ · ⋮ (a phone: search · the camera · ⋮). (round 15
      2026-11-27, call 9) A lead's tab too — one grammar on both record pages (the mock, 931:40157, drew New file ▾ first). */
  newLast?: boolean
}

/**
 * Lead Details › Files — toolbar row (931:40157 "Section items" 1244×36 H g16; spec design-source/context/lead-files/
 * 01-toolbar-empty-list.txt "Toolbar row"): "All Files" 16/Bold (931:40159) · New File ▾ (931:40161 primary outlined,
 * trailing keyboard_arrow_down 20) · Search 280 (931:40163) · filter_list 36 (931:40164) · Segmented view_list / view_kanban
 * (931:40165) · more_vert 36 (931:40166).
 * Folder open (frame 91, 931:39719): the title becomes the breadcrumb row — arrow_back 24/Light · "All Files" 16/Regular
 * secondary · "/" · folder name 16/Bold · more_vert 20/Light (Move · Rename · Delete).
 * Copied from components/leads/contracts/contracts-toolbar.tsx — same geometry, the Files copy + the segmented view toggle.
 * Menus toggle on their own trigger (REG-153); every icon-only control carries a Tooltip (REG-75).
 */
export function FilesToolbar({ trail, onGo, onNewFolder, onFolderMenu, query, onQuery, onNew, onFilter, filterCount = 0, onColumns, view, onView, onMenu, bare = false, views, readOnly = false, onPhoto, show = null, newLast = false }: FilesToolbarProps) {
  const [menu, setMenu] = useState<'new' | 'more' | 'folder' | null>(null)
  const folder = trail[trail.length - 1] ?? null
  const folderAnchor = useRef<HTMLElement | null>(null)
  const moreAnchor = useRef<HTMLSpanElement | null>(null)
  const sheet = useSheetLayout({ sideways: false })   // (REG-354) the mobile canvas' one-row toolbar
  /* (the Projects polish 2026-11-26) under a finger up to 1024 New folder is a row of the ⋮, as on a phone — the row's 44 boxes beside the view switch
     ran 10px past an upright tablet and wrapped every tool under it; the desk keeps its glyph */
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !sheet
  const pick = (fn: () => void) => () => { setMenu(null); fn() }
  if (sheet) {
    /* (Leads on the move, L4 — P-11 · C-09 · C-15 · C-16) A phone's Files toolbar is ONE row of three glyphs, so the title owns its line at 320:
       Take a photo (the filled one — the camera at once, the photos into the open folder) · Search · ⋮. The ⋮ holds the rest, one tap
       further: Choose files · New folder · Filters · Deleted Files, and inside a folder its own Move · Rename · Delete (one ⋮, never two).
       Inside a folder the title is the folder's name behind ← (up one level); the crumb's way to the top is the ← and All Files. */
    const parent = trail[trail.length - 2] ?? null
    const backTo = parent ? parent.name : 'All files'
    const camera = bare || readOnly || !onPhoto ? null : (
      /* (the calm UI build 2026-10-27 — T-03) the record page's one filled button is its header's: the camera is the toolbar's primary glyph */
      <Tooltip label="Take a photo">
        <IconButton icon="photo_camera" label="Take a photo" variant="primary" data-kb="create" data-kb-label="Take a photo" onClick={onPhoto} data-testid="files-take-photo" />
      </Tooltip>
    )
    return (
      <div className={styles.bar} data-phone="">
        {folder ? (
          <div className={styles.phoneCrumb} data-testid="files-phone-crumb">
            <Tooltip label={`Back to ${backTo}`}>
              <IconButton icon="arrow_back" label={`Back to ${backTo}`} variant="bare" size={24} iconSize={24} iconWeight={300} onClick={() => onGo(parent?.id ?? null)} />
            </Tooltip>
            <h2 className={styles.title} aria-current="page">{folder.name}</h2>
            <ReachMark row={folder} className={grid.shownMark} testId="folder-shown-mark" />   {/* (row 639) shown to the client */}
          </div>
        ) : (views ?? <h2 className={styles.title}>All files</h2>)}
        <div className={styles.actions}>
          {newLast ? null : camera}
          {bare ? null : <ToolbarSearch query={query} onQuery={onQuery} placeholder="Search name, owner, type…" label="Search files" />}
          {newLast ? camera : null}
          {readOnly && bare ? null : (
            <span className={styles.menuWrap} ref={moreAnchor}>
              <Tooltip label="More options" disabled={menu === 'more'}>
                <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={menu === 'more'} onClick={() => setMenu((m) => (m === 'more' ? null : 'more'))} data-testid="files-phone-more" />
              </Tooltip>
              {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
              <PortalMenu open={menu === 'more'} anchor={moreAnchor} onClose={() => setMenu(null)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={folder?.name ?? 'All files'}>
                {readOnly ? null : <DropdownItem onSelect={pick(() => onNew('local'))} help="From your phone’s photos or files">Choose files</DropdownItem>}
                {/* (the phone pass 2026-11-29 — B3 parity, REG-7267) the desk's New file ▾ › From Google Drive, a phone's way in too (it answers as
                    the desk's row does) */}
                {readOnly ? null : <DropdownItem onSelect={pick(() => onNew('drive'))} testId="files-phone-drive" disabled help={DRIVE_REASON}>From Google Drive</DropdownItem>}
                {readOnly ? null : <DropdownItem onSelect={pick(onNewFolder)}>New folder</DropdownItem>}
                {bare ? null : <DropdownItem onSelect={pick(onFilter)} help={filterCount ? `${filterCount} on` : undefined}>Filters</DropdownItem>}
                {readOnly ? null : <DropdownItem onSelect={pick(() => onMenu('deleted'))}>Deleted files</DropdownItem>}
                {folder && !readOnly ? (
                  <>
                    <DropdownDivider />
                    <DropdownLabel>{folder.name}</DropdownLabel>
                    {/* (fix-A, A-19) a project's own folder keeps its name and place — the rows say why */}
                    <DropdownItem onSelect={pick(() => onFolderMenu('move'))} disabled={!!folder.system} help={folder.system ?? undefined}>Move folder</DropdownItem>
                    <DropdownItem onSelect={pick(() => onFolderMenu('rename'))} disabled={!!folder.system} help={folder.system ?? undefined}>Rename folder</DropdownItem>
                    {show ? <DropdownItem onSelect={pick(() => onFolderMenu('show'))} disabled={show.disabled} help={show.help} testId="folder-show">{show.label}</DropdownItem> : null}
                    <DropdownItem tone="danger" onSelect={pick(() => onFolderMenu('delete'))} disabled={!!folder.system} help={folder.system ?? undefined}>Delete folder</DropdownItem>
                  </>
                ) : null}
              </PortalMenu>
            </span>
          )}
        </div>
      </div>
    )
  }

  const create = <FilesCreate readOnly={readOnly} menu={menu} setMenu={setMenu} onNewFolder={onNewFolder} onNew={onNew} end={newLast} pick={pick} folderGlyph={!touchTablet} />
  return (
    <div className={styles.bar}>
      {folder ? (
        /* Breadcrumb row (931:39719, H g12). (REG-664) The shared crumb: every folder on the way is a link, Back goes up one level, and
           the folder's menu (Move · Rename · Delete) opens through the portal with the folder's own name on a phone's sheet (it said
           "New Folder"). */
        <>
          <div className={styles.crumbRow}>
            <FolderCrumbs root="All files" trail={trail} onGo={onGo} menuOpen={menu === 'folder'}
                          onMenu={readOnly ? undefined : (el) => { folderAnchor.current = el; setMenu((m) => (m === 'folder' ? null : 'folder')) }} />
            <ReachMark row={folder} className={grid.shownMark} testId="folder-shown-mark" />   {/* (UAT round 2026-11-02, row 639) shown to the client */}
          </div>
          <PortalMenu open={menu === 'folder'} anchor={folderAnchor} onClose={() => setMenu(null)} align="left" width={MENU_WIDTH.standard} role="menu" sheetTitle={folder.name}>
            {/* Folder menu 200×118 (frame 91 @339,176) — verbatim order. */}
            {/* (fix-A, A-19) a project's own folder keeps its name and place — the rows say why */}
            <DropdownItem onSelect={pick(() => onFolderMenu('move'))} disabled={!!folder.system} title={folder.system ?? undefined}>Move</DropdownItem>
            <DropdownItem onSelect={pick(() => onFolderMenu('rename'))} disabled={!!folder.system} title={folder.system ?? undefined}>Rename</DropdownItem>
            {show ? <DropdownItem onSelect={pick(() => onFolderMenu('show'))} disabled={show.disabled} help={show.help} testId="folder-show">{show.label}</DropdownItem> : null}   {/* (row 639) */}
            <DropdownItem tone="danger" onSelect={pick(() => onFolderMenu('delete'))} disabled={!!folder.system} title={folder.system ?? undefined}>Delete</DropdownItem>   {/* (REG-728) the row's own tone */}
          </PortalMenu>
        </>
      ) : (views ?? <h2 className={styles.title}>All files</h2>)}
      <div className={styles.actions}>
        {bare ? null : (<>
        {newLast ? null : create}
        {/* (REG-275) The box matches the file name, its owner, its type label and what it is attached to
            (lib/leads/file-model.ts). The placeholder names those fields; the aria-label stays the plain name. */}
        <ToolbarSearch query={query} onQuery={onQuery} placeholder="Search name, owner, type…" label="Search files" />
        {/* (REG-273) `touchBtn` / `viewToggle` grow these 36px boxes to 40 at ≤767 — the icons keep their size. */}
        <span className={styles.filterWrap}>
          <Tooltip label="Filters" shortcut="filters">
            <IconButton icon="filter_list" data-kb="filters" data-kb-label="Filters" label={filterCount ? `Filters (${filterCount} active)` : 'Filters'} className={styles.touchBtn}
                        onClick={onFilter} selected={filterCount > 0} />
          </Tooltip>
          {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
        </span>
        {onColumns ? (
          /* Column settings (REG-454): the same drawer as the leads listing, after Filters — hidden ≤767 where the cards place every cell. */
          <Tooltip label="Column settings">
            <IconButton icon="tune" label="Column settings" onClick={onColumns} className={styles.touchBtn} />
          </Tooltip>
        ) : null}
        {/* Segmented Icon Button 931:40165: Start = view_list (frames 87/90 selected), End = view_kanban (frame 85 selected → grid). */}
        <span className={styles.viewToggle} data-kb="view">   {/* (REG-713) V presses the view you are not on */}
          <SegmentedIconToggle
            label="View"
            value={view}
            options={[{ value: 'list', icon: 'view_list', label: 'List view' }, { value: 'grid', icon: 'view_kanban', label: 'Grid view' }]}
            onChange={(v) => onView(v === 'list' ? 'list' : 'grid')}
          />
        </span>
        {newLast ? create : null}
        </>)}
        {readOnly ? null : <span className={styles.menuWrap}>
          <Tooltip label="More options" disabled={menu === 'more'}>
            <IconButton
              icon="more_vert" label="More options" className={styles.touchBtn}
              aria-haspopup="menu" aria-expanded={menu === 'more'}
              onClick={() => setMenu((m) => (m === 'more' ? null : 'more'))}
            />
          </Tooltip>
          <Dropdown open={menu === 'more'} onClose={() => setMenu(null)} align="right" sheetTitle="All files">
            {/* Header kebab 931:40139 (200×46): the single item — (the Projects polish 2026-11-26) and New folder under a finger, as a phone's ⋮ */}
            {touchTablet && !bare ? <DropdownItem onSelect={pick(onNewFolder)}>New folder</DropdownItem> : null}
            <DropdownItem onSelect={pick(() => onMenu('deleted'))}>Deleted files</DropdownItem>
          </Dropdown>
        </span>}
      </div>
    </div>
  )
}

/* (the Projects polish 2026-11-26) the desk's create group — New folder · New file ▾ — drawn first on a lead's tab (its mock) and last on a project's,
   "+ New file ▾" there as the project's other creates wear the + (R8). (A phone draws its own one row of glyphs above: the camera is its create.) */
function FilesCreate({ readOnly, menu, setMenu, onNewFolder, onNew, end, pick, folderGlyph = true }: {
  /** the New folder glyph beside New file ▾ (a desk); under a finger it is the ⋮'s row */
  folderGlyph?: boolean
  readOnly: boolean; menu: 'new' | 'more' | 'folder' | null; setMenu: (f: (m: 'new' | 'more' | 'folder' | null) => 'new' | 'more' | 'folder' | null) => void
  onNewFolder: () => void; onNew: (kind: 'local' | 'drive') => void; /** the group ends the row: "+ New file ▾", its menu opening to the left */ end: boolean
  pick: (fn: () => void) => () => void
}) {
  if (readOnly) return null
  return (
    <>
      {folderGlyph ? (
        <Tooltip label="New folder">
          <IconButton icon="create_new_folder" label="New folder" className={styles.touchBtn} onClick={onNewFolder} />
        </Tooltip>
      ) : null}
      <span className={styles.menuWrap}>
        <Button
          variant="primary" appearance="outlined" iconStart={end ? <Icon name="add" size={20} /> : undefined}
          iconEnd={<span className={styles.chev} data-open={menu === 'new' || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
          aria-haspopup="menu" aria-expanded={menu === 'new'} data-kb="create" data-kb-label="New file"
          onPress={() => setMenu((m) => (m === 'new' ? null : 'new'))}
        >
          New file
        </Button>
        <Dropdown open={menu === 'new'} onClose={() => setMenu(() => null)} align={end ? 'right' : 'left'} sheetTitle="New file">
          {/* New File menu 931:40128 (200×118) — verbatim order, less From Company Files (pending modules S05: no such library exists).
              (the calm UI build 2026-10-27 — T-10 · T-13 · W-564 · W-565) "New file ▾", and "From your computer" — never "local". */}
          <DropdownItem onSelect={pick(() => onNew('local'))}>From your computer</DropdownItem>
          <DropdownItem onSelect={pick(() => onNew('drive'))} disabled help={DRIVE_REASON}>From Google Drive</DropdownItem>
        </Dropdown>
      </span>
    </>
  )
}
