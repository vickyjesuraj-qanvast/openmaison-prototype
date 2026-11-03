'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { ChipRail } from '@/components/om/chip-rail'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { CLIENT_TOOLS, HATCHES, LAYERS, SIDE_COLOR, SWATCHES, SYMBOL_GROUPS, SYMBOLS, TOOL_HINT, WEIGHTS, type HatchKey, type Side } from '@/lib/projects/floor-plan-model'
import type { CanvasTool } from './plan-canvas'
import chipStyles from '@/components/om/chips.module.css'
import styles from './floor-plan.module.css'

/**
 * (gaps build G, G-Q4 · G-Q5 · G-Q6) The tools over the plan — the house chips (REG-614) on the house rail, words not glyphs (an elderly owner
 * reads "Box" sooner than a square): Select first, the shapes, then Erase. A Zone or a Stamp opens its own row of choices under the tools
 * (progressive disclosure: ten stamps never crowd the first row). At the row's end: the colour and thickness (the role's colour by default,
 * 1.0 F-195), the layer a new mark goes on (the studio's), Undo, and Set the scale. The client's row is the short set (G-Q6).
 */
const STUDIO_ORDER: readonly CanvasTool[] = ['select', 'pen', 'rect', 'arrow', 'text', 'pin', 'photo', 'hatch', 'cloud', 'callout', 'symbol', 'dimension', 'erase']
const CLIENT_ORDER: readonly CanvasTool[] = ['select', ...CLIENT_TOOLS, 'erase']
/** (Projects on the move 2026-11-02, P-14) A phone's mark-up frame: these five on the row, every other tool and the row's end under More ▾. */
const ROW_TOOLS: readonly CanvasTool[] = ['select', 'pen', 'rect', 'arrow', 'text']
/** (the pending pass 2026-11-03, B-P1) The client's frame on their portal: the Pin — their question, the page's first ask ("drop a pin where you
    have a question") — on the row in Text's place; Text, Photo and Erase under More ▾. */
const CLIENT_ROW_TOOLS: readonly CanvasTool[] = ['select', 'pin', 'pen', 'rect', 'arrow']
export const TOOL_WORD: Record<CanvasTool, string> = {
  select: 'Select', pen: 'Pen', rect: 'Box', arrow: 'Arrow', text: 'Text', pin: 'Pin', photo: 'Photo', hatch: 'Zone', cloud: 'Cloud', callout: 'Callout', symbol: 'Stamp', dimension: 'Measure', erase: 'Erase', scale: 'Scale',
}
/** The line under the plan: what the picked tool does, in a sentence. */
export function toolLine(tool: CanvasTool, touch: boolean, scaled: boolean): string {
  const tap = touch ? 'Tap' : 'Click'
  if (tool === 'select') return `${tap} a mark to open it; drag your own to move it. ${touch ? 'Pinch' : 'Pinch, or hold Ctrl and scroll,'} to zoom.`
  if (tool === 'erase') return `${tap} one of your own marks to delete it — Undo puts it back.`
  if (tool === 'scale') return 'Mark both ends of a length you know, then type it.'
  if (tool === 'dimension' && !scaled) return 'Set the scale first — it takes two taps and a length.'
  return `${TOOL_HINT[tool]}.`
}

export function PlanToolbar({
  side, tool, onTool, symbol, onSymbol, pattern, onPattern, style, onStyle, layer, onLayer, counts, canUndo, onUndo, onScale, scaled, disabled = false, compact = false,
}: {
  side: Side
  tool: CanvasTool
  onTool: (t: CanvasTool) => void
  symbol: string | null
  onSymbol: (k: string) => void
  pattern: HatchKey
  onPattern: (k: HatchKey) => void
  style: { color: string | null; weight: 1 | 2 | 3; dashed: boolean }
  onStyle: (s: { color: string | null; weight: 1 | 2 | 3; dashed: boolean }) => void
  /** the studio's drawing layer (the client's marks always go on Client requests) */
  layer?: string
  onLayer?: (k: string) => void
  counts?: Map<string, number>
  canUndo: boolean
  onUndo: () => void
  onScale?: () => void
  scaled?: boolean
  disabled?: boolean
  /** (Projects on the move 2026-11-02, P-14) a phone's mark-up frame: ONE row — Select · Pen · Box · Arrow · Text, then More ▾ holding the other
      tools, the colour and thickness, the layer new marks go on, Undo and the scale (every control the desk's two rows carry, one press further) */
  compact?: boolean
}) {
  const order = side === 'studio' ? STUDIO_ORDER : CLIENT_ORDER
  const [styleOpen, setStyleOpen] = useState(false)
  const [layerOpen, setLayerOpen] = useState(false)
  const styleRef = useRef<HTMLSpanElement>(null)
  const layerRef = useRef<HTMLSpanElement>(null)
  const color = style.color ?? SIDE_COLOR[side]
  const picked = tool === 'scale' ? 'dimension' : tool
  const layerName = LAYERS.find((l) => l.key === layer)?.label ?? 'General'
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLSpanElement>(null)
  const rowTools = side === 'client' ? CLIENT_ROW_TOOLS : ROW_TOOLS
  const inMore = compact && !rowTools.includes(picked)
  /* the colour and the layer open their own menus — from More on a phone (its sheet closes first), from their buttons on the desk's row */
  const styleAnchor = compact ? moreRef : styleRef
  const layerAnchor = compact ? moreRef : layerRef
  const styleMenu = (
    <PortalMenu open={styleOpen} anchor={styleAnchor} onClose={() => setStyleOpen(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle="Colour and thickness">
      <DropdownLabel>Colour</DropdownLabel>
      <DropdownItem role="menuitemradio" checked={!style.color} selected={!style.color} onSelect={() => { onStyle({ ...style, color: null }); setStyleOpen(false) }}>
        <span className={styles.menuSwatch}><span className={styles.swatchDot} style={{ ['--swatch' as string]: SIDE_COLOR[side] }} aria-hidden />{side === 'studio' ? 'The studio’s colour' : 'Your colour'}</span>
      </DropdownItem>
      {SWATCHES.filter((s) => s.hex !== SIDE_COLOR[side]).map((s) => (
        <DropdownItem key={s.hex} role="menuitemradio" checked={style.color === s.hex} selected={style.color === s.hex} onSelect={() => { onStyle({ ...style, color: s.hex }); setStyleOpen(false) }}>
          <span className={styles.menuSwatch}><span className={styles.swatchDot} style={{ ['--swatch' as string]: s.hex }} aria-hidden />{s.label}</span>
        </DropdownItem>
      ))}
      <DropdownDivider />
      <DropdownLabel>Thickness</DropdownLabel>
      {WEIGHTS.map((w) => <DropdownItem key={w.key} role="menuitemradio" checked={style.weight === w.key} onSelect={() => { onStyle({ ...style, weight: w.key }); setStyleOpen(false) }}>{w.label}</DropdownItem>)}
      <DropdownDivider />
      <DropdownItem role="menuitemcheckbox" checked={style.dashed} onSelect={() => { onStyle({ ...style, dashed: !style.dashed }); setStyleOpen(false) }}>Dashed line</DropdownItem>
    </PortalMenu>
  )
  const layerMenu = side === 'studio' && onLayer ? (
    <PortalMenu open={layerOpen} anchor={layerAnchor} onClose={() => setLayerOpen(false)} align="right" width={MENU_WIDTH.detail} role="menu" sheetTitle="New marks go on">
      <DropdownLabel>New marks go on</DropdownLabel>
      {LAYERS.map((l) => (
        <DropdownItem key={l.key} role="menuitemradio" checked={layer === l.key} selected={layer === l.key} onSelect={() => { onLayer(l.key); setLayerOpen(false) }}
                      help={l.studioOnly ? 'The client never sees these' : undefined} meta={counts?.get(l.key) ? String(counts.get(l.key)) : undefined}>
          {l.label}
        </DropdownItem>
      ))}
    </PortalMenu>
  ) : null
  const subRows = (
    <>
      {tool === 'hatch' ? (
        <ChipRail label="Zone"><Chips label="Zone" options={HATCHES.map((h) => ({ value: h.key, label: `${h.label} · ${h.hint}` }))} value={pattern} onChange={(v) => onPattern(v as HatchKey)} testId="plan-zone-chips" /></ChipRail>
      ) : null}
      {tool === 'symbol' ? (
        <ChipRail label="Stamp">
          <Chips label="Stamp" options={SYMBOL_GROUPS.flatMap((g) => SYMBOLS.filter((s) => s.group === g.key).map((s) => ({ value: s.key, label: s.label })))} value={symbol} onChange={onSymbol} testId="plan-stamp-chips" />
        </ChipRail>
      ) : null}
    </>
  )
  if (compact) {
    const later = (open: () => void) => () => { setMoreOpen(false); window.setTimeout(open, 0) }
    return (
      <div className={styles.tools} data-testid="plan-tools" data-compact="">
        <div className={styles.toolRow} data-compact="">
          <div className={styles.toolChips}>
            <ChipRail label="Tools">
              <Chips label="Tools" className={styles.compactChips} options={order.filter((t) => rowTools.includes(t)).map((t) => ({ value: t, label: TOOL_WORD[t] }))} value={inMore ? null : picked}
                     disabled={disabled} onChange={(v) => onTool(v as CanvasTool)} testId="plan-tool-chips" />
            </ChipRail>
          </div>
          <span ref={moreRef} className={styles.anchor}>
            <button type="button" className={`${chipStyles.chip} ${styles.moreChip}`} data-selected={inMore || undefined} aria-haspopup="menu" aria-expanded={moreOpen} disabled={disabled}
                    onClick={() => setMoreOpen((o) => !o)} data-testid="plan-tools-more">
              {inMore ? TOOL_WORD[picked] : 'More'}<Icon name="expand_more" size={18} />
            </button>
          </span>
          <PortalMenu open={moreOpen} anchor={moreRef} onClose={() => setMoreOpen(false)} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle="More tools">
            <DropdownLabel>Tools</DropdownLabel>
            {order.filter((t) => !rowTools.includes(t)).map((t) => (
              <DropdownItem key={t} role="menuitemradio" checked={picked === t} selected={picked === t} onSelect={() => { setMoreOpen(false); onTool(t) }}>{TOOL_WORD[t]}</DropdownItem>
            ))}
            <DropdownDivider />
            <DropdownItem onSelect={later(() => setStyleOpen(true))}>
              <span className={styles.menuSwatch}><span className={styles.swatchDot} style={{ ['--swatch' as string]: color }} aria-hidden />Colour and thickness</span>
            </DropdownItem>
            {side === 'studio' && onLayer ? <DropdownItem meta={layerName} onSelect={later(() => setLayerOpen(true))}>New marks go on</DropdownItem> : null}
            <DropdownItem disabled={!canUndo} onSelect={() => { setMoreOpen(false); onUndo() }}>Undo your last mark</DropdownItem>
            {onScale ? <DropdownItem onSelect={() => { setMoreOpen(false); onScale() }}>{scaled ? 'Set the scale again' : 'Set the scale'}</DropdownItem> : null}
          </PortalMenu>
          {styleMenu}
          {layerMenu}
        </div>
        {subRows}
      </div>
    )
  }
  return (
    <div className={styles.tools} data-testid="plan-tools">
      <div className={styles.toolRow}>
        <div className={styles.toolChips}>
          {/* (the restore 2026-10-31, R-138) every tool on the row in words again (the calm build's "More tools ▾" is gone) */}
          <ChipRail label="Tools">
            <Chips label="Tools" options={order.map((t) => ({ value: t, label: TOOL_WORD[t] }))} value={picked} disabled={disabled}
                   onChange={(v) => onTool(v as CanvasTool)} testId="plan-tool-chips" />
          </ChipRail>
        </div>
        <div className={styles.toolEnd}>
          <span ref={styleRef} className={styles.anchor}>
            <Tooltip label="Colour and thickness" disabled={styleOpen}>
              <button type="button" className={styles.swatchButton} aria-haspopup="menu" aria-expanded={styleOpen} aria-label="Colour and thickness" disabled={disabled}
                      onClick={() => setStyleOpen((o) => !o)} data-testid="plan-style">
                <span className={styles.swatchDot} style={{ ['--swatch' as string]: color }} aria-hidden />
                <Icon name="expand_more" size={18} />
              </button>
            </Tooltip>
            {styleMenu}
          </span>
          {side === 'studio' && onLayer ? (
            <span ref={layerRef} className={styles.anchor}>
              <Button variant="secondary" appearance="outlined" iconEnd={<Icon name="expand_more" size={18} />} onPress={() => setLayerOpen((o) => !o)} isDisabled={disabled}
                      aria-haspopup="menu" aria-expanded={layerOpen} data-testid="plan-layer">
                <span className={styles.layerWord}>{layerName}</span>
              </Button>
              {layerMenu}
            </span>
          ) : null}
          <Tooltip label="Undo your last mark" keys="mod+z"><IconButton icon="undo" label="Undo your last mark" disabled={!canUndo || disabled} onClick={onUndo} data-testid="plan-undo" /></Tooltip>
          {onScale ? <Tooltip label={scaled ? 'Set the scale again' : 'Set the scale'}><IconButton icon="open_in_full" label={scaled ? 'Set the scale again' : 'Set the scale'} selected={tool === 'scale'} disabled={disabled} onClick={onScale} data-testid="plan-scale-button" /></Tooltip> : null}
        </div>
      </div>
      {subRows}
    </div>
  )
}
