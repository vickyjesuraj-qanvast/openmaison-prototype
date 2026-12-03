'use client'

import { useMemo, useRef, useState } from 'react'
import { useLiveApply } from '@/components/om/use-live-apply'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Checkbox, Radio, RadioGroup, SearchBar } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { useOverflow } from '@/components/om/use-overflow'
import { Avatar } from '@/components/om/avatar'
import { bottomSheet, modalPanel, overlayFade } from '@/lib/motion'
import { SOURCES } from '@/lib/leads/enums'
import { propertyTypeGroups } from '@/lib/leads/property-types'   // (UAT round 2026-11-02, row 655) the studio's own types, in the mock's groups
import { usePropertyTypes } from '@/components/leads/property-types-context'
import { EMPTY_FILTERS, QUICK_FILTERS, activeGroups, parseDMY, type DatePreset, type LeadFilters, type QuickFilter } from '@/lib/leads/filters'
import { DateField } from '@/components/om/date-field'
import type { Member } from '@/lib/db/schema'
import styles from './filters-modal.module.css'
import { useScrollLock } from '@/components/om/use-scroll-lock'
import { useDialogFocus, useEscapeLayer } from '@/components/om/surface'
import { useSheetLayout } from '@/components/om/sheet'
import { MSG } from '@/lib/forms'
import { SurfaceFoot, SurfaceHead, surfaceClasses } from '@/components/om/dialog'
import { sourceWords } from '@/lib/studios/partner-words'   // (round 18 lane F, REG-7980) the stored source keeps the filter; the words are the studio's

export type FilterGroup = 'sort' | 'quick' | 'propertyTypes' | 'sources' | 'assignees' | 'date'
type Tab = FilterGroup
const TABS: { key: Tab; label: string }[] = [
  { key: 'sort', label: 'Sort' },
  { key: 'quick', label: 'Quick filters' },   /* (REG-608) 1.0's smart views */
  { key: 'propertyTypes', label: 'Property type' },
  { key: 'sources', label: 'Source' },
  { key: 'assignees', label: 'Members' },   /* REG-290 */
  { key: 'date', label: 'Date' },
]
const PRESETS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Today' }, { key: '7d', label: 'Last 7 days' }, { key: '30d', label: 'Last 30 days' }, { key: 'month', label: 'This month' }, { key: 'custom', label: 'Custom' },   /* (REG-610, parity L-27) */
]

/**
 * (parity P-17, B-14) The Members pane — the people a list narrows to: each one's 40 avatar, name and role ("Owner (you)" on your own row),
 * a tick at the end, the whole row the press. One pane for every Filters modal that filters by people (this one, Projects › Filters), so the
 * two can't drift: it is this modal's own markup and classes, lifted out unchanged (REG-290).
 */
export function MembersPane({ team, value, onToggle }: { team: readonly FilterMember[]; value: readonly string[]; onToggle: (id: string) => void }) {
  return (
    <>
      <span className={styles.sectionTitle}>Members</span>
      <div className={styles.list}>
        {team.map((m) => (
          <div key={m.id} className={styles.rowTwo} role="button" tabIndex={0} onClick={() => onToggle(m.id)}
               onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(m.id) } }}>
            <Avatar name={m.name} color={m.color} size={40} tooltip={false} />
            <span className={styles.rowText}>
              <span className={styles.rowName}>{m.name}</span>
              <span className={styles.rowRole}>{m.isYou ? `${m.role} (you)` : m.role}</span>
            </span>
            <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <Checkbox isSelected={value.includes(m.id)} onChange={() => onToggle(m.id)} aria-label={m.name} />
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

/** A member as the Members pane lists them. */
export type FilterMember = Pick<Member, 'id' | 'name' | 'color' | 'role' | 'isYou'>

export function FiltersModal({
  open, value, team, onClose, onApply, now, sources = SOURCES, resultCount, withSort = true, only, propertyTypes: extraTypes = [], noun = 'lead',}: {
  /** (UAT round 2026-11-02, rows 597 · 608) The groups to offer — Reports › Leads narrows by Property type · Source · Members alone (its range
   *  is the page's own chips); every group when left out, as the listing has it. */
  only?: readonly FilterGroup[]
  /** (row 655) Property types the records carry that the studio's list doesn't name (an old import) — offered after the list's own. */
  propertyTypes?: readonly string[]
  /** What Done counts on a phone — "Show 9 leads" (the reports count leads too). */
  noun?: string
  /** (the calm UI build 2026-10-27 — audit 2-43, T-04) The table's heads sort, so its Filters drop the Sort tab; the kanban and the phone's cards,
   *  which have no heads, keep it (Newest / Oldest at the top) */
  withSort?: boolean
  /** (Leads on the move, L3 — A-11) How many leads the live filters leave — the phone sheet's Done says it: "Show 9 leads". */
  resultCount?: number
  /** (REG-599) The sources to offer: the studio's live list plus any retired source still on a lead (the caller computes it). */
  sources?: readonly string[]
  open: boolean
  value: LeadFilters
  team: readonly FilterMember[]
  onClose: () => void
  onApply: (f: LeadFilters) => void
  /** Day-granular clock for the pickers' "today" ring. */
  now: number
}) {
  useScrollLock(open)   // the page never scrolls behind this surface
  /* (REG-287) aria-modal told assistive tech the page behind was inert while nothing held focus in: Tab walked
     straight out of the panel. Same policy as Dialog / the Move stage window (components/om/surface.ts) — Esc
     closes this surface only while it is the topmost one (an open date picker owns Esc first), focus moves into
     the panel on open, Tab cycles inside it, and the opener gets focus back on close. */
  const panelRef = useRef<HTMLDivElement>(null)
  useEscapeLayer(open, panelRef, onClose)
  useDialogFocus(open, panelRef)
  const [scrollRef, bodyScrolls] = useOverflow()   // the footer's shadow follows the body's scroll (REG-322)
  /* (REG-353) ≤767 this is the canvas' Filters bottom sheet (1g, 2o): it rises off the bottom edge and the
     160px category rail lies down as a scrolling tab strip over the options. */
  const sheet = useSheetLayout()
  const shows = (g: Tab) => (!only || only.includes(g)) && (g !== 'sort' || withSort)
  const tabs = TABS.filter((t) => shows(t.key))
  const firstTab: Tab = tabs[0]?.key ?? 'propertyTypes'
  /* (UAT round 2026-11-02, row 655) the studio's property types — offered and retired (a retired one is still on leads to filter by) — in the
     mock's groups, then any the records carry that the list doesn't name */
  const studioTypes = usePropertyTypes()
  const typeGroups = useMemo(() => {
    const groups = propertyTypeGroups(studioTypes)
    const named = new Set(groups.flat())
    const extra = [...new Set(extraTypes.filter((t) => t && !named.has(t)))]
    return extra.length ? [...groups, extra] : groups
  }, [studioTypes, extraTypes])
  const [tab, setTab] = useState<Tab>(firstTab)
  const [draft, setDraft] = useState<LeadFilters>(value)
  const [q, setQ] = useState('')
  const [wasOpen, setWasOpen] = useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) { setDraft(value); setTab(firstTab); setQ('') }
  }

  const dots = activeGroups(draft)
  const toggle = (key: 'propertyTypes' | 'sources' | 'assignees', v: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(v) ? d[key].filter((x) => x !== v) : [...d[key], v] }))
  const toggleQuick = (k: QuickFilter) => setDraft((d) => ({ ...d, quick: d.quick.includes(k) ? d.quick.filter((x) => x !== k) : [...d.quick, k] }))   /* (REG-608) */
  const matches = (s: string) => !q.trim() || s.toLowerCase().includes(q.trim().toLowerCase())
  const custom = draft.datePreset === 'custom'
  const today = useMemo(() => new Date(now), [now])
  // DateField only ever holds a picker-chosen date, so the only rule left is the range order.
  const fromD = parseDMY(draft.from), toD = parseDMY(draft.to)
  const rangeBad = custom && !!fromD && !!toD && fromD.getTime() > toD.getTime()
  const dateInvalid = rangeBad
  /* (REG-464) Every change filters the list behind the modal as it happens; an inverted date range waits until it is fixed. */
  useLiveApply(open, draft, value, !dateInvalid, onApply)
  const rangeError = rangeBad ? MSG.dateRange : undefined

  /* (REG-729) The DS SearchBar, filled — the hand-rolled box drew no focus ring (outline: 0). */
  const searchBox = (
    <SearchBar size="md" appearance="filled" placeholder="Search" aria-label="Search options" value={q} onChange={setQ} className={styles.search} />
  )

  return (
    <AnimatePresence>
      {open ? (
        <motion.div className={styles.overlay} variants={overlayFade} initial="initial" animate="animate" exit="exit"
                    onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
          {/* (REG-287) focus lands on the panel on open (surface.ts) and the ring belongs to its controls — the shared
              panel's `outline: none` (surfaceClasses.panel), the rule Dialog and the Move stage window carry. */}
          <motion.div ref={panelRef} className={`${surfaceClasses.panel} ${styles.panel}`} variants={sheet ? bottomSheet : modalPanel} role="dialog" aria-modal aria-label="Filters"
                      tabIndex={-1}>
            {sheet ? <span className={surfaceClasses.grabber} aria-hidden /> : null}
            {/* (REG-725) the house head and foot */}
            <SurfaceHead title="Filters" onClose={onClose} />
            {sheet ? (
              /* (Leads on the move, L3 — A-11, the Quotes / Contracts pattern) On a phone: ONE scrolling sheet, every group a row of the house Chips —
                 Sort by · Property type · Source · Members · Dates — the desk's two panes (a rail of six tabs inside a 390 screen, its height jumping
                 with the tab) gone. The same draft, applied live (REG-464). The To do scopes live on the pill (Quick filters show here only while one
                 is on, so it can be let go). */
              <div ref={scrollRef} className={styles.sheetBody} data-testid="lead-filters-sheet">
                {!only || shows('sort') ? (
                <section className={styles.sheetGroup} aria-label="Sort by">
                  <span className={styles.sectionTitle}>Sort by</span>
                  <Chips label="Sort by" options={[{ value: 'newest', label: 'Newest at the top' }, { value: 'oldest', label: 'Oldest at the top' }]} value={draft.sort}
                         onChange={(v) => setDraft((d) => ({ ...d, sort: v as LeadFilters['sort'] }))} />
                </section>
                ) : null}
                {draft.quick.length && shows('quick') ? (
                  <section className={styles.sheetGroup} aria-label="Quick filters">
                    <span className={styles.sectionTitle}>Quick filters</span>
                    <Chips multiple label="Quick filters" options={QUICK_FILTERS.map((f) => ({ value: f.key, label: f.label }))} value={draft.quick}
                           onChange={(v) => setDraft((d) => ({ ...d, quick: v as QuickFilter[] }))} />
                  </section>
                ) : null}
                {shows('propertyTypes') ? (
                <section className={styles.sheetGroup} aria-label="Property type">
                  <span className={styles.sectionTitle}>Property type</span>
                  <Chips multiple label="Property type" options={typeGroups.flat()} value={draft.propertyTypes}
                         onChange={(v) => setDraft((d) => ({ ...d, propertyTypes: v }))} />
                </section>
                ) : null}
                {shows('sources') ? (
                <section className={styles.sheetGroup} aria-label="Source">
                  <span className={styles.sectionTitle}>Source</span>
                  <Chips multiple label="Source" options={sources.map((s) => ({ value: s, label: sourceWords(s) }))} value={draft.sources} onChange={(v) => setDraft((d) => ({ ...d, sources: v }))} />
                </section>
                ) : null}
                {shows('assignees') ? (
                <section className={styles.sheetGroup} aria-label="Members">
                  <MembersPane team={team} value={draft.assignees} onToggle={(id) => toggle('assignees', id)} />
                </section>
                ) : null}
                {shows('date') ? (
                <section className={styles.sheetGroup} aria-label="Dates">
                  <span className={styles.sectionTitle}>Dates</span>
                  <Chips label="Dates" options={PRESETS.map((p) => ({ value: p.key, label: p.label }))} value={draft.datePreset}
                         onChange={(k) => setDraft((d) => {
                           const next = d.datePreset === k ? null : (k as DatePreset)
                           return { ...d, datePreset: next, ...(next === 'custom' ? {} : { from: '', to: '' }) }
                         })} />
                  {custom ? (
                    <div className={styles.sheetDates}>
                      <DateField label="From date" value={draft.from} today={today} error={rangeBad || undefined}
                                 onChange={(v) => setDraft((d) => ({ ...d, from: v, datePreset: 'custom' }))} />
                      <DateField label="To date" value={draft.to} today={today} error={rangeError}
                                 onChange={(v) => setDraft((d) => ({ ...d, to: v, datePreset: 'custom' }))} />
                    </div>
                  ) : null}
                </section>
                ) : null}
              </div>
            ) : (
            <div className={styles.body}>
              <div className={styles.rail} role="tablist" aria-label="Filter groups">
                {tabs.map((t) => (
                  <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={styles.tab}
                          data-active={tab === t.key || undefined} onClick={() => { setTab(t.key); setQ('') }}>
                    <span>{t.label}</span>
                    {dots[t.key] ? <span className={styles.tabDot} aria-label="Has selections" /> : null}
                  </button>
                ))}
              </div>
              <div ref={scrollRef} className={styles.content} role="tabpanel">
                {tab === 'sort' ? (
                  <>
                    <span className={styles.sectionTitle}>Sort by</span>
                    <RadioGroup aria-label="Sort by" value={draft.sort} onChange={(v) => setDraft((d) => ({ ...d, sort: v as LeadFilters['sort'] }))}>
                      <div className={styles.sortRow}><Radio value="newest">Newest at the top</Radio></div>
                      <div className={styles.sortRow}><Radio value="oldest">Oldest at the top</Radio></div>
                    </RadioGroup>
                  </>
                ) : tab === 'quick' ? (
                  <>
                    <span className={styles.sectionTitle}>Quick filters</span>
                    <div className={styles.list}>
                      {/* (Dane's UAT 12.07) Two lines — the name, then its meaning in 12 under it (the Members pane's row) — growing with the
                          words: printed inline in a fixed 44 row, the first one ran to three lines over the next at 390. */}
                      {QUICK_FILTERS.map((f) => (
                        <div key={f.key} className={`${styles.rowTwo} ${styles.rowGrow}`} role="button" tabIndex={0} onClick={() => toggleQuick(f.key)}
                             onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleQuick(f.key) } }} data-testid={`quick-${f.key}`}>
                          <span className={styles.rowText}>
                            <span className={styles.rowName}>{f.label}</span>
                            <span className={styles.rowRole}>{f.help}</span>
                          </span>
                          <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                            <Checkbox isSelected={draft.quick.includes(f.key)} onChange={() => toggleQuick(f.key)} aria-label={f.label} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : tab === 'propertyTypes' ? (
                  <>
                    {searchBox}
                    <span className={styles.sectionTitle}>Property types</span>
                    <div className={styles.list}>
                      {typeGroups.map((group, gi) => {
                        const items = group.filter(matches)
                        if (items.length === 0) return null
                        return (
                          <div key={gi}>
                            {gi > 0 && typeGroups.slice(0, gi).some((g) => g.some(matches)) ? <div className={styles.groupRule} /> : null}
                            {items.map((p) => (
                              <div key={p} className={styles.row} role="button" tabIndex={0} onClick={() => toggle('propertyTypes', p)}
                                   onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle('propertyTypes', p) } }}>
                                <span>{p}</span>
                                <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                  <Checkbox isSelected={draft.propertyTypes.includes(p)} onChange={() => toggle('propertyTypes', p)} aria-label={p} />
                                </span>
                              </div>
                            ))}
                          </div>
                        )
                      })}
                      {!typeGroups.flat().some(matches) ? <span className={styles.noMatch}>No property types match “{q}”.</span> : null}
                    </div>
                  </>
                ) : tab === 'sources' ? (
                  <>
                    {searchBox}
                    <span className={styles.sectionTitle}>Sources</span>
                    <div className={styles.list}>
                      {sources.filter(matches).map((s) => (
                        <div key={s} className={styles.row} role="button" tabIndex={0} onClick={() => toggle('sources', s)}
                             onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle('sources', s) } }}>
                          <span>{sourceWords(s)}</span>
                          <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                            <Checkbox isSelected={draft.sources.includes(s)} onChange={() => toggle('sources', s)} aria-label={s} />
                          </span>
                        </div>
                      ))}
                      {!sources.some(matches) ? <span className={styles.noMatch}>No sources match “{q}”.</span> : null}
                    </div>
                  </>
                ) : tab === 'assignees' ? (
                  <MembersPane team={team} value={draft.assignees} onToggle={(id) => toggle('assignees', id)} />
                ) : (
                  <>
                    <span className={styles.sectionTitle}>Dates</span>
                    {/* (REG-729) the house chip group (REG-614), single — pressing the chosen chip again clears it, as before */}
                    <Chips label="Dates" options={PRESETS.map((p) => ({ value: p.key, label: p.label }))} value={draft.datePreset}
                           onChange={(k) => setDraft((d) => {
                             const next = d.datePreset === k ? null : (k as DatePreset)
                             return { ...d, datePreset: next, ...(next === 'custom' ? {} : { from: '', to: '' }) }
                           })} />
                    <div className={styles.dateRow}>
                      <DateField label="From date" value={draft.from} today={today} error={rangeBad || undefined}
                                 onChange={(v) => setDraft((d) => ({ ...d, from: v, datePreset: 'custom' }))} />
                      <DateField label="To date" value={draft.to} today={today} error={rangeError}
                                 onChange={(v) => setDraft((d) => ({ ...d, to: v, datePreset: 'custom' }))} />
                    </div>
                  </>
                )}
              </div>
            </div>
            )}
            <SurfaceFoot shadow={bodyScrolls}>
              <Button variant="secondary" appearance="outlined" onPress={() => setDraft(EMPTY_FILTERS)}>Clear</Button>
              {/* (REG-464) The draft is already applied — Done only closes. (Leads on the move, A-11) On a phone it says what the list now holds. */}
              <Button onPress={onClose} data-testid="filters-done">{sheet && resultCount !== undefined ? `Show ${resultCount} ${noun}${resultCount === 1 ? '' : 's'}` : 'Done'}</Button>
            </SurfaceFoot>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
