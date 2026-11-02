'use client'

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { useReadOnly } from '@/components/om/read-only'
import { chipHtml, hasLooseField, insertChip, readChips } from '@/components/templates/render/field-chips'
import field from '@/components/om/text-field.module.css'
import styles from './field-box.module.css'

export type FieldBoxHandle = {
  /** Puts a field's chip where the caret last was in the box — the menu that picked it took the focus — or at the end. */
  insertField: (key: string) => void
}

/**
 * (UAT round 2026-11-01 — row 479, Urban Home) A template box whose words carry fields: the house text field's own frame, label and helper
 * (`components/om/text-field.module.css`, composed — never copied), with the fields inside drawn as chips that read their plain name. The box
 * grows with its words, so nothing is cut off (REG-542); `multiline` lets Enter start a new line, else Enter does nothing. What it hands back is
 * the stored words with `{key}` in them. Paste is plain words (a field typed in braces becomes its chip when the box is left).
 */
export const FieldBox = forwardRef<FieldBoxHandle, { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; helper?: string; testId?: string }>(
  function FieldBox({ label, value, onChange, multiline = false, helper, testId }, ref) {
    const id = useId()
    const body = useRef<HTMLDivElement>(null)
    const lastRange = useRef<Range | null>(null)
    const [focused, setFocused] = useState(false)
    const readOnly = useReadOnly()

    /* the stored words go into the box while it is not being typed in — typing keeps its caret */
    useEffect(() => {
      const el = body.current
      if (!el || document.activeElement === el) return
      const html = chipHtml(value)
      if (el.innerHTML !== html && readChips(el) !== value) { el.innerHTML = html; lastRange.current = null }   // new words from outside (Reset, Write with AI, Undo): a field then goes at the end
    }, [value])

    const emit = () => { const el = body.current; if (el) onChange(readChips(el)) }
    const remember = () => {
      const el = body.current, sel = window.getSelection()
      if (el && sel && sel.rangeCount && el.contains(sel.anchorNode)) lastRange.current = sel.getRangeAt(0).cloneRange()
    }
    useEffect(() => {
      document.addEventListener('selectionchange', remember)
      return () => document.removeEventListener('selectionchange', remember)
    }, [])

    useImperativeHandle(ref, () => ({
      insertField: (key) => { if (insertChip(body.current, key, lastRange.current)) { emit(); remember() } },
    }))

    return (
      <div className={`${field.field} ${styles.box}`} data-kind="text" data-multiline="" data-floated={focused || value !== '' || undefined} data-active={focused || undefined} data-disabled={readOnly || undefined}>
        <div className={field.box} onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); body.current?.focus() } }}>
          <div ref={body} id={id} className={`${field.control} ${styles.words}`} contentEditable={!readOnly} suppressContentEditableWarning
               role="textbox" aria-multiline={multiline} aria-labelledby={`${id}-label`} aria-describedby={helper ? `${id}-help` : undefined} data-testid={testId}
               onFocus={() => setFocused(true)}
               onBlur={() => {
                 setFocused(false)
                 const el = body.current
                 if (!el) return
                 const words = readChips(el)
                 /* a field typed in braces, or pasted, becomes its chip once the box is left (the words otherwise stay as typed, and the
                    caret's place with them — a field picked from the menu next lands there) */
                 if (hasLooseField(el)) { el.innerHTML = chipHtml(words); lastRange.current = null }
                 if (words !== value) onChange(words)
               }}
               onInput={emit}
               onKeyDown={(e) => {
                 if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                 e.preventDefault()
                 if (multiline) { document.execCommand('insertLineBreak'); emit() }
               }}
               onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData('text/plain'); document.execCommand('insertText', false, multiline ? t : t.replace(/\s*\n\s*/g, ' ')); emit() }} />
          <label id={`${id}-label`} className={field.label}>{label}</label>
        </div>
        {helper ? <span id={`${id}-help`} className={field.support}>{helper}</span> : null}
      </div>
    )
  },
)
