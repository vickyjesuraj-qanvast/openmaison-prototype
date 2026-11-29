'use client'

import { useEffect, useRef, useState } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { DropdownDivider, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import type { Definition } from '@/components/om/definition-list'
import styles from './definition-cards.module.css'

/**
 * (the phone pass 2026-11-29 — Vicky: "fix all the pages … purely from the mobile experience pov"; REG-7385, the phone standard's rule 2) The
 * studio's definitions on a phone — Settings › Questionnaire's questions and Lead management's Custom fields: one card a question, never the
 * desk's three-column table squeezed to 390. The head line: the drag handle, the question and its kind (with its options), the ⋮ at the top-right;
 * then Required and Active, each switch with its own word, on one line. The order tools moved into the ⋮ — Move up · Move down · Edit · Delete,
 * the row's four icon buttons' own words (R-266) — and the handle still drags (motion's Reorder, the house list's). The desk's table
 * (components/om/definition-list.tsx `DefinitionTable`) is untouched: the host draws both and the width picks one (`.phoneOnly` / `.deskOnly`),
 * so the server's first paint is already the phone's. The handles are this list's own (`<testId>-card`), the desk's keep theirs.
 */
export function DefinitionCards<T>({ items, defOf, label, testId, canEdit, named, onItems, onFlag, onMove, onEdit, onDelete, onOrder }: {
  items: T[]
  defOf: (t: T) => Definition
  label: string
  testId: string
  canEdit: boolean
  named: (d: Definition) => string
  onItems: (next: T[]) => void
  onFlag: (t: T, patch: { required?: boolean; active?: boolean }) => void
  onMove: (t: T, dir: 'up' | 'down') => void
  onEdit: (t: T) => void
  onDelete: (t: T) => void
  onOrder: (before: T[], next: T[]) => void
}) {
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const anchor = useRef<HTMLElement | null>(null)
  const latest = useRef(items); useEffect(() => { latest.current = items })
  const before = useRef<T[] | null>(null)
  const dropped = () => {
    const prev = before.current; before.current = null
    const now = latest.current
    if (!prev || prev.map((t) => defOf(t).id).join() === now.map((t) => defOf(t).id).join()) return
    onOrder(prev, now)
  }
  const at = items.findIndex((t) => defOf(t).id === menuFor)
  const open = at >= 0 ? items[at]! : null
  const d = open ? defOf(open) : null
  return (
    <>
      <Reorder.Group as="ul" axis="y" values={items} onReorder={onItems} className={styles.cards} aria-label={label} data-testid={`${testId}-cards`}>
        {items.map((t, i) => {
          const def = defOf(t)
          return (
            <Card key={def.id || `new-${i}`} item={t} d={def} testId={testId} canEdit={canEdit} handle={`Drag ${named(def)} to reorder`} menuOpen={menuFor === def.id}
                  onOpen={() => onEdit(t)} onFlag={(p) => onFlag(t, p)} onLift={() => { before.current = latest.current }} onDrop={dropped}
                  onMenu={(el) => { anchor.current = el; setMenuFor((m) => (m === def.id ? null : def.id)) }} more={`More options for ${named(def)}`} />
          )
        })}
      </Reorder.Group>
      <PortalMenu open={!!open} anchor={anchor} onClose={() => setMenuFor(null)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={d?.name ?? ''}>
        {open && d ? (
          <>
            <DropdownItem disabled={at === 0} onSelect={() => { setMenuFor(null); onMove(open, 'up') }} testId={`${testId}-card-up`}>Move up</DropdownItem>
            <DropdownItem disabled={at === items.length - 1} onSelect={() => { setMenuFor(null); onMove(open, 'down') }} testId={`${testId}-card-down`}>Move down</DropdownItem>
            <DropdownItem onSelect={() => { setMenuFor(null); onEdit(open) }} testId={`${testId}-card-edit`}>Edit</DropdownItem>
            <DropdownDivider />
            <DropdownItem tone="danger" onSelect={() => { setMenuFor(null); onDelete(open) }} testId={`${testId}-card-delete`}>Delete</DropdownItem>
          </>
        ) : null}
      </PortalMenu>
    </>
  )
}

function Card<T>({ item, d, testId, canEdit, handle, menuOpen, more, onOpen, onFlag, onLift, onDrop, onMenu }: {
  item: T; d: Definition; testId: string; canEdit: boolean; handle: string; menuOpen: boolean; more: string
  onOpen: () => void; onFlag: (p: { required?: boolean; active?: boolean }) => void; onLift: () => void; onDrop: () => void; onMenu: (el: HTMLElement) => void
}) {
  const controls = useDragControls()
  const [dragging, setDragging] = useState(false)
  return (
    <Reorder.Item as="li" value={item} dragListener={false} dragControls={controls} className={styles.card} data-testid={`${testId}-card`} data-active={d.active || undefined} data-dragging={dragging || undefined}
                  onDragStart={() => { setDragging(true); onLift() }} onDragEnd={() => { setDragging(false); onDrop() }}>
      <div className={styles.head}>
        {canEdit ? <button type="button" className={styles.handle} aria-label={handle} onPointerDown={(e) => controls.start(e)}><Icon name="drag_indicator" size={20} weight={300} /></button> : null}
        <span className={styles.text}>
          {canEdit ? <button type="button" className={styles.name} onClick={onOpen}>{d.name}</button> : <span className={styles.name}>{d.name}</span>}
          <span className={styles.meta}>{d.type}{d.options.length ? ` · ${d.options.join(' · ')}` : ''}</span>
        </span>
        {canEdit ? (
          <span className={styles.kebab}>
            <Tooltip label="More options" disabled={menuOpen}>
              <IconButton icon="more_vert" label={more} variant="bare" size={24} iconSize={24} iconWeight={300} aria-haspopup="menu" aria-expanded={menuOpen}
                          onClick={(e) => onMenu(e.currentTarget)} data-testid={`${testId}-card-menu`} />
            </Tooltip>
          </span>
        ) : null}
      </div>
      <div className={styles.flags}>
        <label className={styles.flag}><Switch size="sm" isSelected={d.required} isDisabled={!canEdit} aria-label={`${d.name} required`} onChange={(on: boolean) => onFlag({ required: on })} /><span aria-hidden>Required</span></label>
        <label className={styles.flag}><Switch size="sm" isSelected={d.active} isDisabled={!canEdit} aria-label={`${d.name} active`} onChange={(on: boolean) => onFlag({ active: on })} /><span aria-hidden>Active</span></label>
      </div>
    </Reorder.Item>
  )
}
