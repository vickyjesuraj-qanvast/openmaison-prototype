'use client'

import { moduleLabel } from '@/lib/settings/modules'   // (One Settings 2026-11-28) the row's name in the studio's word (Quote rules · Quotation rules)
import { createContext, useContext, useRef, useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog, FootStart } from '@/components/om/dialog'
import { WritingHelp } from '@/components/writing/writing-help'
import { descriptionSources, sectionNoteSources, type BookWords } from '@/lib/writing/sources'
import { htmlToPlain, keptText, narrowNameHtml, plainToHtml } from '@/lib/quotes/items-model'

/** (card v1x-name-spaces) A name's plain words with its runs of spaces kept — its breaks read as one space, its ends trimmed. */
const keepRuns = (html: string) => htmlToPlain(html.replace(/<br\s*\/?>/gi, ' ')).replace(/\n+/g, ' ').trim()
import { kitTextColors } from '@/lib/templates/kit-html'
import { sanitizeRichHtml } from '@/lib/rich-html'
import type { ItemPatch } from '@/app/quotes/items-actions'
import { isBlankHtml } from '@/lib/quotes/text'
import { isNoteHtml } from '@/lib/settings/types'
import { RichEditor, type RichEditorHandle } from '../text/rich-editor'
import styles from './items-section.module.css'


/** (pending modules S29) My Items' words, for the writing help's Use My Items' words / Add what's missing on a line (the Items section provides
    the live items it holds; never their cost). */
export const WritingBookContext = createContext<readonly BookWords[]>([])

/* (S44I — call C2) the brand kit's text colours (`kitTextColors`) live in lib/templates/kit-html.ts — one list with the template editor's Text block (S44G) */

/**
 * Expand on an active line (owner 2026-09-16, REG-444: "expand definition was to open in a modal and write the description in a
 * bigger window, maybe our 400 modal window"): the S 400 form dialog titled Description over the line's name, Cancel · Save.
 * (REG-557, the testers' ask) The box is the in-house rich editor the Terms and Notes sections use — bullets, numbered lists,
 * bold, italic, underline — so a line's description and a section's note print with their shape. Save writes both the HTML
 * and its plain text through the row's own patch (autosave, undo); text with no formatting stays plain, as before.
 * (S44I — call C2 as recommended, his ask 2026-10-15) On a line it is *Words on this line*: the name above — bold, italic, underline,
 * strike and line breaks — the description below, each with the brand kit's text colours (no free hex; REVERSES REG-557's "no colour
 * inside text"). The plain name stays the line's name for search, the X-Ray and exports. (M3) A description keeps its paragraphs, blank
 * lines and alignment. Nothing changed, nothing is written.
 */
export function DescriptionDialog({ open, name, nameHtml = null, kind = 'item', value, html, onClose, onSave, tradeNote, tradeNoteHtml, onClear, nested = false, line, brandColors }: {
  open: boolean
  name: string
  /** (S44I — call C2) the name's formatted copy, when it has one */
  nameHtml?: string | null
  kind?: 'item' | 'section'
  /** The plain description, and the formatted one when the line has it. */
  value: string
  html: string | null | undefined
  onClose: () => void
  /** What changed, as a row patch: the description (text + HTML) and, on a line, the name (text + HTML). */
  onSave: (patch: ItemPatch) => void
  /** (REG-617, parity Q-08) The note the section's trade carries in Settings › Quotes — printed while this one is empty. */
  tradeNote?: string
  /** (SN — Yash's INV-115) The trade's note as written — the rich editor's HTML or plain words — for *Use the trade’s note* and the writing help */
  tradeNoteHtml?: string
  /** (SN — Yash's INV-115) A section with a note of its own: *Clear* at the foot's start saves it empty and closes (its snackbar offers Undo) */
  onClear?: () => void
  /** (REG-617) Opened from the phone's line sheet: the lighter scrim, stacked above the sheet. */
  nested?: boolean
  /** (pending modules S29) The line's own My Items item and trade — where the writing help looks for its words. */
  line?: { priceBookItemId?: string | null; category?: string | null }
  /** (S44I — call C2) the brand kit's colours by key — the colour tool's swatches */
  brandColors?: Record<string, string>
}) {
  const book = useContext(WritingBookContext)
  const startDesc = () => html || plainToHtml(value)
  const startName = () => nameHtml || escapeText(name)
  const [draft, setDraft] = useState(startDesc)
  const [nameDraft, setNameDraft] = useState(startName)
  const [first, setFirst] = useState(() => ({ desc: startDesc(), name: startName() }))
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) { const d = startDesc(), n = startName(); setDraft(d); setNameDraft(n); setFirst({ desc: d, name: n }) } }   // every opening starts from what the line holds
  const editor = useRef<RichEditorHandle>(null)
  const colors = kitTextColors(brandColors)
  const isLine = kind === 'item'
  /* (SN — Yash's INV-115, REG-5082) the trade's note as it is written: its HTML, else its plain words as paragraphs and bullets — the box takes it as
     an edit like any other, so Cancel still throws it away · (REG-5088, a bug fix) the writing help reads the same, so a formatted note proposes
     with its formatting (card c30's "a formatted note as written"; it was handed the plain words) */
  const tradeRaw = kind === 'section' ? (tradeNoteHtml?.trim() || tradeNote?.trim() || '') : ''
  const tradeAsHtml = tradeRaw ? (isNoteHtml(tradeRaw) ? tradeRaw : plainToHtml(tradeRaw)) : ''
  const useTradeNote = () => { setDraft(tradeAsHtml); editor.current?.replace(tradeAsHtml) }
  const save = () => {
    const patch: ItemPatch = {}
    if (draft !== first.desc) {
      // Plain paragraphs need no HTML: only a description with lists, emphasis or a shape plain words can't hold keeps its formatted copy.
      const kept = keptText(draft, isBlankHtml(draft))
      if (kept.text !== value || kept.html !== (html ?? null)) { patch.description = kept.text; patch.descriptionHtml = kept.html }
    }
    if (isLine && nameDraft !== first.name) {
      const narrowed = narrowNameHtml(sanitizeRichHtml(nameDraft))
      /* (the pending calls build 2026-11-03 — card v1x-name-spaces, Spaces Studio's row 327; 1.0 058aabcc9) the words keep the spaces they were typed
         with ("TV console      L 2,400 mm"), as the Items table's box does — a break still reads as a space */
      const plain = keepRuns(nameDraft) || 'Item'
      if (plain !== name || narrowed !== (nameHtml ?? null)) { patch.name = plain; patch.nameHtml = narrowed }
    }
    if (Object.keys(patch).length) onSave(patch)
    onClose()
  }
  return (
    <Dialog open={open} onClose={onClose} title={kind === 'section' ? 'Section note' : 'Words on this line'} subtitle={kind === 'section' ? name || 'New section' : undefined} size="form" width={600} portal nested={nested}
            footer={<>
              {/* (pending modules S29 — card api:ai-writing-help-quotes) the writing help on the words in this box: Improve · Shorten · Plain English, and
                  My Items' words for the line (a section: its trade's note) — each a proposal first; the box takes them, Save keeps them */}
              <FootStart>
                <WritingHelp label={kind === 'section' ? 'Section note' : 'Description'} subject={name || undefined} kind={kind === 'section' ? 'section-note' : 'description'} nested menuAlign="left" testId="description-writing"
                             sources={() => (kind === 'section' ? sectionNoteSources(tradeRaw || tradeNote) : descriptionSources({ name, priceBookItemId: line?.priceBookItemId, category: line?.category }, book))}
                             read={() => ({ html: draft })} apply={(h) => { setDraft(h); editor.current?.replace(h) }} />
                {/* (SN — Yash's INV-115, REG-5083) a section with a note of its own: Clear saves it empty and closes — the snackbar says what prints now, with Undo */}
                {kind === 'section' && onClear ? <Button variant="secondary" appearance="text" onPress={() => { onClose(); onClear() }} data-testid="section-note-clear">Clear</Button> : null}
              </FootStart>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button onPress={save}>Save</Button>
            </>}>
      {isLine ? (
        <div className={styles.descDialogArea} data-testid="words-name">
          <span className={styles.descDialogLabel}>Name</span>
          <RichEditor value={nameDraft} onChange={setNameDraft} placeholder="Type item name" label="Name" framed minHeight={56} tools="inline" colors={colors} />
        </div>
      ) : null}
      <div className={styles.descDialogArea} data-testid="words-description">
        {isLine ? <span className={styles.descDialogLabel}>Description</span> : null}
        <RichEditor ref={editor} value={draft} onChange={setDraft} placeholder={kind === 'section' ? 'A note printed under the section band' : 'Add a description'} label={kind === 'section' ? 'Section note' : 'Description'} framed minHeight={isLine ? 160 : 200} colors={colors} pictures={kind === 'section'} />
      </div>
      <p className={styles.descHint}>{kind === 'section' ? 'Prints under the section band where the template shows section notes.' : 'Bold, colours, line breaks, bullets and numbers print as you see them here. Search and exports read the name’s plain words.'}</p>
      {/* (SN — Yash's INV-115, REG-5082) beside the hint, the trade's note into the box at a press — Yash's helper sentence said what this hint says,
          so the hint stays the one sentence */}
      {kind === 'section' && tradeNote && isBlankHtml(draft) ? (
        <div className={styles.tradeNoteRow}>
          <p className={styles.descHint} data-testid="trade-note-hint">Left empty, this section prints its trade’s note from Settings › {moduleLabel('quotes')}: “{tradeNote}”</p>
          {tradeAsHtml ? <span className={styles.tradeNoteUse}><Button variant="primary" appearance="text" onPress={useTradeNote} data-testid="trade-note-use">Use the trade’s note</Button></span> : null}
        </div>
      ) : null}
    </Dialog>
  )
}

const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
