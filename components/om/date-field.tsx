'use client'

import { useId, useRef, useState } from 'react'
import { TextField, type TextFieldProps } from './text-field'
import { DatePicker, focusDatePicker } from './date-picker'
import { fieldDateTimeWords, fieldDateWords, formatInputDateTime, inputDate, parseInputDate, parseInputDateTime } from '@/lib/format'

type Common = Omit<TextFieldProps, 'mode' | 'options' | 'onChange' | 'open' | 'onOpen' | 'trailingIcon' | 'value'> & {
  /** Canonical string the form stores: `d/m/yyyy` (DateField) or `d/m/yyyy, h:mm AM` (DateTimeField). */
  value: string
  onChange: (v: string) => void
  /** Day-granular "today" from the host (never Date.now() in render). */
  today: Date
  /** The trailing glyph — `event` (REG-119) unless a mock draws another (`calendar_month`, General Info 1273:29309). */
  icon?: string
}

/**
 * Date field: a read-only DS Text Field that opens the Material date picker —
 * typing is not possible, so the value is always a real date (user 2026-08-29).
 */
export function DateField({ value, onChange, today, onKeyDown, icon = 'event', min, max, ...rest }: Common & { /** (fix-D, D-32) the days that can be picked */ min?: Date | null; max?: Date | null }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement | null>(null)
  const key = useId()
  return (
    <>
      {/* (the calm UI build 2026-10-27 — the audit's 3-20 · 4-16) the field shows the house date ("7 Oct 2026"); it still holds d/m/yyyy */}
      <TextField {...rest} mode="trigger" value={fieldDateWords(value)} trailingIcon={icon} boxRef={box} open={open}
                 onOpen={() => setOpen((o) => !o)}
                 onKeyDown={(e) => { if (e.key === 'ArrowDown' && open) { e.preventDefault(); focusDatePicker() } onKeyDown?.(e) }} />
      <DatePicker open={open} anchorRef={box} anchorKey={key} value={parseInputDate(value)} today={today} label={rest.label} min={min} max={max}
                  onSelect={(d) => { onChange(inputDate(d)); setOpen(false) }} onClose={() => setOpen(false)} />
    </>
  )
}

/** (UAT round 2026-11-02 — rows 390 · 433 · 442: "a log can't be dated in the future") A moment held to `min` / `max`: a time picked past the cap is
    the cap itself, to the minute. `'now'` = the moment of the press (read in the handler, never in render). */
export function heldMoment(d: Date, min: Date | null | undefined, max: Date | 'now' | null | undefined): Date {
  const cap = max === 'now' ? new Date() : max ?? null
  if (cap && d.getTime() > cap.getTime()) { const x = new Date(cap); x.setSeconds(0, 0); return x }
  if (min && d.getTime() < min.getTime()) return new Date(min)
  return d
}

/** Date & Time field: the same trigger with the picker's time row. Picking a day keeps the picker open for the time.
    `defaultNow` (UX audit 2026-09-30, L9): a day picked with no time yet takes the time it is now — for logs of what happened.
    `max` / `min` (UAT round 2026-11-02, rows 390 · 433 · 442 — additive): the days past them are greyed in the picker and a time past them is
    held to them; `max="now"` for anything that already happened (a contact, a meeting held). */
export function DateTimeField({ value, onChange, today, onKeyDown, icon = 'event', defaultNow = false, weekday = false, min = null, max = null, ...rest }: Common & { defaultNow?: boolean; /** the day in front ("Fri, 30 Oct 2026 · 10:00 AM") — where people plan by it */ weekday?: boolean
  min?: Date | null; max?: Date | 'now' | null }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement | null>(null)
  const key = useId()
  return (
    <>
      <TextField {...rest} mode="trigger" value={fieldDateTimeWords(value, weekday)} trailingIcon={icon} boxRef={box} open={open}
                 onOpen={() => setOpen((o) => !o)}
                 onKeyDown={(e) => { if (e.key === 'ArrowDown' && open) { e.preventDefault(); focusDatePicker() } onKeyDown?.(e) }} />
      <DatePicker open={open} anchorRef={box} anchorKey={key} value={parseInputDateTime(value)} today={today} label={rest.label} withTime defaultNow={defaultNow}
                  min={min} max={max === 'now' ? today : max}
                  onSelect={(d) => onChange(formatInputDateTime(min || max ? heldMoment(d, min, max) : d))} onClose={() => setOpen(false)} />
    </>
  )
}
