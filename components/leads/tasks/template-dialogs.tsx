'use client'

import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button, Checkbox, Radio, RadioGroup, SearchBar, Switch } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { useOverflow } from '@/components/om/use-overflow'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { FootStart, SurfaceFoot, SurfaceHead, surfaceClasses } from '@/components/om/dialog'
import { useScrollLock } from '@/components/om/use-scroll-lock'
import { useDialogFocus, useEscapeLayer } from '@/components/om/surface'
import { useSheetLayout } from '@/components/om/sheet'
import { modalPanel, overlayFade } from '@/lib/motion'
import type { TemplateRow } from '@/lib/leads/tasks'
import styles from './template-dialogs.module.css'
import { countOf, wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { FolderCrumbs } from '@/components/om/folders/folder-crumbs'
import { FolderPickRow } from '@/components/om/folders/folder-pick-row'
import { useFolderBrowse } from '@/components/om/folders/use-folder-browse'
import type { FolderNode } from '@/lib/folders'
import { MetaChip } from '@/components/om/meta-chip'
import { useUsualTodos } from './usual-todos'   // (To-dos round 2, 2026-11-20 — D12) your usual to-dos

/* Lead Details › Tasks › templates (902:29194): Choose Template 600×600 · Save as Template 400×495 (new / existing). */

/** (the to-do consistency round 2026-11-20 — #3) Up to three of a template's titles, "·" between them, and "+n" for the rest — never cut
    without a number (Calm rule 7). */
export const titlesOf = (titles: readonly string[], max = 3): string => {
  const shown = titles.map((t) => t.trim()).filter(Boolean)
  return shown.length > max ? `${shown.slice(0, max).join(' · ')} +${shown.length - max}` : shown.join(' · ')
}

/** Modal shell shared by both dialogs. (REG-725) the house head and foot, on a panel of its own: the house Dialog's foot takes no
 *  class, and a phone needs one — Choose Template's three buttons wrap there, Manage Templates on its own line (REG-347). */
function TemplateShell({
  open, kind, title, onClose, children, footer,
}: { open: boolean; kind: 'choose' | 'save'; title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  useScrollLock(open)   // the page never scrolls behind this surface
  /* (REG-287) `aria-modal` promised assistive tech the page behind is inert, but the shell only locked scrolling:
     Tab from Select / Save walked straight back out. The app's surface policy does all three — and both dialogs get
     it here, since both render through this shell (components/om/surface.ts, as in components/om/dialog.tsx):
     Esc closes the TOPMOST surface only (the "Choose template" select menu wins first), focus moves onto the panel
     on open — Save as Template's name field autofocuses, and the hook leaves focus alone when it is already inside —
     Tab cycles inside it, and focus returns to the opener on close. */
  const panel = useRef<HTMLDivElement>(null)
  useEscapeLayer(open, panel, onClose)
  useDialogFocus(open, panel)
  const [scrollRef, bodyScrolls] = useOverflow()   // the footer's shadow follows the body's scroll (REG-322)
  const sheet = useSheetLayout()   // (REG-377) ≤767 both are bottom sheets, and wear the house grabber
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className={styles.overlay} variants={overlayFade} initial="initial" animate="animate" exit="exit"
                    onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
          {/* (REG-287) tabIndex={-1} so the panel can hold focus; the shared panel's `outline: none` (surfaceClasses.panel)
              leaves the ring to the panel's own controls. */}
          <motion.div ref={panel} className={`${surfaceClasses.panel} ${styles.panel}`} data-kind={kind} variants={modalPanel}
                      role="dialog" aria-modal aria-label={title} tabIndex={-1}>
            {sheet ? <span className={surfaceClasses.grabber} aria-hidden /> : null}
            <SurfaceHead title={title} onClose={onClose} className={styles.head} />
            <div ref={scrollRef} className={styles.body}>{children}</div>
            <SurfaceFoot shadow={bodyScrolls} className={styles.foot}>{footer}</SurfaceFoot>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

/** Choose Template (902:29198) — search · "My templates" · single-select rows · Manage Templates / Cancel / Select. */
export function ChooseTemplateDialog({
  open, templates, onSelect, onManage, onClose, folders = [],
}: {
  open: boolean
  templates: TemplateRow[]
  /** (REG-664) Templates › Tasks' folders — browsed as the gallery files them; a search looks in every folder. */
  folders?: FolderNode[]
  onSelect: (id: string) => void
  /** (the consistency round 2026-11-25 — A2-02, REG-6365) absent: the viewer's menu doesn't open Company › Templates (an Urban Home Design
      Designer) — no door that lands on a gate */
  onManage?: () => void
  onClose: () => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const browse = useFolderBrowse(folders, templates, { query: q })
  const [wasOpen, setWasOpen] = useState(false)
  // Render-phase adjust: every opening starts clean (no selection, empty search, the top of the library).
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) { setPicked(null); setQ(''); browse.go(null) }
  }
  const needle = q.trim().toLowerCase()
  const shown = needle ? browse.hereEntries.filter((t) => t.name.toLowerCase().includes(needle)) : browse.hereEntries
  const T = wordsFor('todo')
  /* (To-dos round 2, 2026-11-20 — D12) each row marks itself as your usual to-dos: a quiet "Make it my usual" under the pointer or on focus
     (always under a finger); the one marked wears "Your usual" at rest. A press marks it at once — the snackbar's Undo puts the one before back
     — and never picks the row. The mark shows the press before the page reads it back (`markedNow`, let go once the list agrees). */
  const offer = useUsualTodos()
  const usualId = offer?.usual?.id ?? null
  const [markedNow, setMarkedNow] = useState<string | null>(null)
  const [usualSeen, setUsualSeen] = useState(usualId)
  if (usualId !== usualSeen) { setUsualSeen(usualId); setMarkedNow(null) }
  const yours = markedNow ?? usualId
  /* (the bug-hunt 2026-11-21, R1-20) the rows, by template — a press on "Make it my usual" swaps it for the chip, so the caret goes to its row */
  const rowEls = useRef(new Map<string, HTMLButtonElement>())
  const makeUsual = (t: TemplateRow) => {
    setMarkedNow(t.id)
    requestAnimationFrame(() => rowEls.current.get(t.id)?.focus())
    /* (the bug-hunt 2026-11-21, R1-14) a mark that was refused or failed lets go of the chip — the one before keeps it */
    void offer?.make(t).then((ok) => { if (!ok) setMarkedNow((m) => (m === t.id ? null : m)) })
  }
  return (
    <TemplateShell open={open} kind="choose" title="Choose a template" onClose={onClose}
                   footer={<>
                     {onManage ? (
                       <FootStart>
                         <Button variant="secondary" appearance="outlined" onPress={onManage}>Manage templates</Button>
                       </FootStart>
                     ) : null}
                     <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
                     <Button isDisabled={!picked} onPress={() => { if (picked) onSelect(picked) }}>Select</Button>
                   </>}>
      <SearchBar size="md" appearance="filled" placeholder="Search" aria-label="Search templates" value={q} onChange={setQ} />
      {!browse.finding && browse.openAt ? <FolderCrumbs root="My templates" trail={browse.trail} onGo={browse.go} /> : <span className={styles.groupTitle}>My templates</span>}
      {browse.hereFolders.map((f) => <FolderPickRow key={f.id} name={f.name} holds={browse.holds(f, 'template', 'templates')} onOpen={() => browse.go(f.id)} />)}
      {shown.map((t) => {
        const on = picked === t.id
        const mine = offer?.maySet ? yours === t.id : false
        const markable = !!offer?.maySet && !mine && t.tasks.length > 0
        /* (the to-do consistency round 2026-11-20 — #3) the row says what it adds: its name with its count as the house count, and up to three of
           its to-dos' titles under it ("Measure site · Material board · First quotation +2") — New to-do ▾'s usual row's way; "Number of to-dos: 3"
           went (the count is beside the name, its words in the label) */
        const row = (
          <button key={t.id} type="button" role="radio" aria-checked={on} className={styles.tplRow} data-selected={on || undefined}
                  ref={(el) => { if (el) rowEls.current.set(t.id, el); else rowEls.current.delete(t.id) }}
                  aria-label={`${t.name}, ${countOf(t.tasks.length, 'todo')}`}
                  data-usual-space={offer?.maySet && (mine || markable) ? '' : undefined} onClick={() => setPicked(t.id)}>
            <span className={styles.tplText}>
              <span className={styles.tplHead}>
                <span className={styles.tplName}>{t.name}</span>
                <span className={styles.tplNum} aria-hidden data-testid="tpl-count">{t.tasks.length}</span>
              </span>
              <span className={styles.tplCount} data-testid="tpl-titles">{browse.where(t) ? `${browse.where(t)} · ` : ''}{titlesOf(t.tasks.map((x) => x.title)) || `No ${T.many} yet`}</span>
            </span>
            {on
              ? <Icon name="radio_button_checked" size={24} weight={400} />
              : <Icon name="radio_button_unchecked" size={24} weight={300} />}
          </button>
        )
        if (!mine && !markable) return row
        return (
          <div key={t.id} className={styles.tplItem}>
            {row}
            <span className={styles.tplUsual} data-mine={mine || undefined}>
              {mine
                ? <MetaChip kind="fact">Your usual</MetaChip>
                : <Button appearance="text" size="sm" className={styles.tplUsualBtn} onPress={() => makeUsual(t)} data-testid="tpl-make-usual"
                          aria-label={`Make ${t.name} my usual ${T.many}`}>Make it my usual</Button>}
            </span>
          </div>
        )
      })}
      {/* (the to-do consistency round 2026-11-20 — #3, a bug fix) only a search that found nothing says so — an empty search at a level that
          holds only folders said “No templates match “”.”; an empty library says so in its own words */}
      {shown.length === 0 && needle ? <span className={styles.noMatch}>No templates match “{q.trim()}”.</span> : null}
      {shown.length === 0 && !needle && browse.hereFolders.length === 0 ? <span className={styles.noMatch}>{`No ${T.one} templates yet`}</span> : null}
    </TemplateShell>
  )
}

export type SaveTemplateInput = { name?: string; templateId?: string; keepMembers: boolean; keepDescription: boolean
  /** (To-dos round 2, 2026-11-20 — D12) "Make it my usual to-dos" — saveTemplate marks the saved template as the member's usual set. */
  makeUsual?: boolean }

/** Save as Template (902:29220 new · 902:29256 existing). */
export function SaveTemplateDialog({
  open, templates, onSave, onClose,
}: {
  open: boolean
  templates: TemplateRow[]
  onSave: (v: SaveTemplateInput) => void
  onClose: () => void
}) {
  const [mode, setMode] = useState<'new' | 'existing'>('new')
  const [name, setName] = useState('')
  const [existing, setExisting] = useState('')     // template name (the select field holds display strings)
  const [keepMembers, setKeepMembers] = useState(true)
  const [keepDescription, setKeepDescription] = useState(true)
  const [banner, setBanner] = useState(true)
  /* (To-dos round 2, 2026-11-20 — D12) "Make it my usual to-dos", unticked on every opening */
  const [makeUsual, setMakeUsual] = useState(false)
  const offer = useUsualTodos()
  const [wasOpen, setWasOpen] = useState(false)
  const [seeded, setSeeded] = useState<string | null>(null)   // the template the switches below were read from
  // Render-phase adjust: the dialog stays mounted between uses — never carry a draft over.
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) { setMode('new'); setName(''); setExisting(''); setKeepMembers(true); setKeepDescription(true); setSeeded(null); setBanner(true); setMakeUsual(false) }
  }
  const target = templates.find((t) => t.name === existing)
  /* Render-phase adjust: an existing template's two switches belong to that record (keep_members / keep_description), so
     they open on its stored values — seeded true they showed "on" over a template saved with one off, and Save wrote the
     true straight back over it. New Template has no record yet and keeps the mock's both-on. */
  const seed = mode === 'existing' ? target ?? null : null
  if ((seed?.id ?? null) !== seeded) {
    setSeeded(seed?.id ?? null)
    setKeepMembers(seed ? seed.keepMembers : true)
    setKeepDescription(seed ? seed.keepDescription : true)
  }
  const canSave = mode === 'new' ? name.trim() !== '' : !!target
  const T = wordsFor('todo')
  /* an existing template that already is your usual set says so: the box ticked and resting */
  const already = mode === 'existing' && !!target && offer?.usual?.id === target.id
  const usualTick = makeUsual && !already
  const save = () => {
    if (!canSave) return
    onSave(mode === 'new'
      ? { name: name.trim(), keepMembers, keepDescription, ...(usualTick ? { makeUsual: true } : {}) }
      : { templateId: target!.id, keepMembers, keepDescription, ...(usualTick ? { makeUsual: true } : {}) })
  }
  return (
    <TemplateShell open={open} kind="save" title="Save as a template" onClose={onClose}
                   footer={<>
                     <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
                     <Button isDisabled={!canSave} onPress={save}>Save</Button>
                   </>}>
      <RadioGroup aria-label="Template" className={styles.radioRow} value={mode} onChange={(v) => setMode(v as 'new' | 'existing')}>
        <Radio value="new">New template</Radio>
        <Radio value="existing">Existing template</Radio>
      </RadioGroup>
      {mode === 'new'
        ? <TextField label={`${T.One} template name`} required value={name} onChange={setName} autoFocus />
        : <TextField label="Choose template" required value={existing} onChange={setExisting} mode="select" options={templates.map((t) => t.name)} />}
      {banner ? (
        <div className={styles.banner} role="note">
          <Icon name="info" size={20} />
          <span className={styles.bannerText}>Attachments, and comments will not be saved in the template.</span>
          <Tooltip label="Dismiss">
            <button type="button" className={styles.bannerClose} aria-label="Dismiss" onClick={() => setBanner(false)}>
              <Icon name="close" size={20} />
            </button>
          </Tooltip>
        </div>
      ) : null}
      <div className={styles.rule} />
      <div className={styles.keep}>
        <span className={styles.groupTitle}>{`${T.One} details to keep in this template`}</span>
        {/* (the to-do consistency round 2026-11-20 — #4) the editor's words for the same two switches: "Keep team members" · "Keep descriptions"
            (they said "Members" · "To-do description" here) */}
        <div className={styles.keepRow}>
          <span className={styles.keepLabel}>Keep team members</span>
          <Switch size="sm" isSelected={keepMembers} onChange={setKeepMembers} aria-label="Keep team members" />
        </div>
        <div className={styles.keepRow}>
          <span className={styles.keepLabel}>Keep descriptions</span>
          <Switch size="sm" isSelected={keepDescription} onChange={setKeepDescription} aria-label="Keep descriptions" />
        </div>
      </div>
      {offer?.maySet ? (
        <>
          <div className={styles.rule} />
          <span className={styles.usualTick}>
            <Checkbox isSelected={already || makeUsual} isDisabled={already} onChange={setMakeUsual} data-testid="save-template-usual">{`Make it my usual ${T.many}`}</Checkbox>
          </span>
        </>
      ) : null}
    </TemplateShell>
  )
}
