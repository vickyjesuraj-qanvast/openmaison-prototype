'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { listedAs, listedMatch } from '@/lib/settings/trades'
import {
  DEFAULT_PROPERTY_TYPES, PROPERTY_KINDS, PROPERTY_TYPE_NAME_MAX, PROPERTY_TYPE_RENAME_NOTE, PROPERTY_TYPES_HELP, PROPERTY_TYPES_TITLE, kindSuffix,
  type PropertyKind, type PropertyTypeEntry,
} from '@/lib/leads/property-types'
import { renamePropertyType, savePropertyTypes } from './property-types-actions'
import { ListEntryDialog, type EntryEdit } from './list-entry-dialog'
import styles from './settings.module.css'

/**
 * (UAT round 2026-11-02, row 655 — Urban Home: "The studio would like to add their own options from the backend settings … A self-serve option
 * would be best long term") Settings › Lead management › **Property types** — the Lead sources card's own pattern (REG-599 · REG-647), on its
 * classes: the list as tokens in its order (a commercial type says so after its name, its live leads counted), a name opens its dialog (rename —
 * every record follows —, its place, its kind), Stop offering a type that anything carries, Restore, remove one nothing carries with Undo, and
 * an Add row with the kind beside the name. Others stays last. Owners, Admins and Marketing change it; anyone else reads it.
 */
export function PropertyTypesCard({ types: initial, managed, counts, used, canManage, locked }: {
  types: PropertyTypeEntry[]; managed: boolean
  /** live leads per type, as the viewer sees them (the listing's count) */
  counts: Record<string, number>
  /** every record per type — a lead (deleted ones too), a quote, a Price book section, a portfolio work: a type with any is retired, not removed */
  used: Record<string, number>
  canManage: boolean
  /** what a reader's press says */
  locked: string
}) {
  const snackbar = useSnackbar()
  const router = useRouter()
  const [types, setTypes] = useState<PropertyTypeEntry[]>(initial)
  const [newName, setNewName] = useState('')
  const [newKind, setNewKind] = useState<PropertyKind>('home')
  const [edit, setEdit] = useState<EntryEdit | null>(null)
  const [taken, setTaken] = useState<string | null>(null)
  const names = types.map((t) => t.name)
  const write = async (next: PropertyTypeEntry[], done: string, undoable = false) => {
    if (!canManage) { snackbar({ message: locked }); return }
    const prev = types
    setTypes(next)
    try {
      const r = await savePropertyTypes(next)
      if ('error' in r) { setTypes(prev); snackbar({ message: couldnt('save the property types', r.error) }); return }
      setTypes(r)
      snackbar({ message: done, ...(undoable ? { actionLabel: 'Undo', onAction: () => { void write(prev, 'Property types put back') } } : {}) })   // every remove answers with Undo (REG-647)
    } catch (e) { setTypes(prev); snackbar({ message: couldnt('save the property types', refusalOf(e)) }) }
  }
  const add = () => {
    const name = newName.trim().replace(/\s+/g, ' ').slice(0, PROPERTY_TYPE_NAME_MAX)
    if (!name) return
    { const said = listedAs(names, name); if (said) { snackbar({ message: said }); return } }
    setNewName(''); setNewKind('home')
    const others = types.filter((t) => t.name === 'Others' || t.seed === 'Others')
    void write([...types.filter((t) => !others.includes(t)), { name, retired: false, kind: newKind }, ...others], `${name} added to the property types`)   // Others stays last
  }
  const moveTo = <T,>(xs: T[], from: number, to: number): T[] => { const n = [...xs]; const [x] = n.splice(from, 1); n.splice(Math.max(0, Math.min(n.length, to)), 0, x as T); return n }
  /* the dialog's Save: a new name first (every record follows), then its kind and its place, written whole */
  const save = async (e: EntryEdit) => {
    const cur = edit; if (!cur) return
    const from = cur.name
    { const hit = e.name !== from ? listedMatch(names, e.name, from) : null; if (hit) { setTaken(hit); return } }
    try {
      let list = types
      if (e.name !== from) {
        const r = await renamePropertyType(from, e.name)
        if ('error' in r) { snackbar({ message: couldnt(`rename ${from}`, r.error) }); return }
        list = r
      }
      const at = list.findIndex((t) => t.name === e.name)
      let next = at >= 0 ? list.map((t, i) => (i === at ? { ...t, kind: e.kind ?? t.kind } : t)) : list
      if (at >= 0 && at !== e.position - 1) next = moveTo(next, at, e.position - 1)
      if (JSON.stringify(next) !== JSON.stringify(list)) {
        const r = await savePropertyTypes(next)
        if ('error' in r) { setTypes(list); snackbar({ message: couldnt('save the property types', r.error) }); return }
        next = r
      }
      setTypes(next)
      setEdit(null); setTaken(null)   // closed on success only — a refusal keeps what was typed (sweep S4 #28)
      snackbar({ message: e.name !== from ? `${from} is now ${e.name} — its leads follow` : 'Property types saved' })
      router.refresh()
    } catch (err) { snackbar({ message: couldnt(`save ${from}`, refusalOf(err)) }) }
  }
  const defaults = !managed ? 'Not set yet — these are the defaults.' : JSON.stringify(types) === JSON.stringify(DEFAULT_PROPERTY_TYPES) ? 'These are the defaults.' : ''
  return (
    <div className={styles.setting} id="property-types" data-testid="property-types">
      <div className={styles.settingHead}>
        <span className={styles.settingTitle}>{PROPERTY_TYPES_TITLE}</span>
        <span className={styles.settingHelp}>{PROPERTY_TYPES_HELP} {defaults}</span>
      </div>
      <ul className={styles.trades} aria-label={PROPERTY_TYPES_TITLE}>
        {types.map((t, i) => {
          const n = counts[t.name] ?? 0
          const busy = (used[t.name] ?? 0) > 0
          const suffix = kindSuffix(t)
          const label = <>{t.name}{suffix ? <span className={styles.reasonGate}> · {suffix}</span> : null}</>
          return (
            <li key={t.name} className={styles.trade} data-retired={t.retired || undefined} data-kind={t.kind} data-match={listedMatch(names, newName) === t.name || undefined} data-testid="property-type">
              {canManage ? <button type="button" className={styles.chipName} onClick={() => { setTaken(null); setEdit({ name: t.name, position: i + 1, kind: t.kind }) }}>{label}</button> : <span>{label}</span>}
              <span className={styles.sourceCount} aria-label={`${n} ${n === 1 ? 'lead' : 'leads'}`}>{n}</span>
              {!canManage ? null : t.retired ? (
                <Tooltip label={`Restore ${t.name}`}><IconButton icon="undo" label={`Restore ${t.name}`} size={24} variant="bare" iconSize={16} onClick={() => { void write(types.map((x) => (x.name === t.name ? { ...x, retired: false } : x)), `${t.name} restored`) }} /></Tooltip>
              ) : busy ? (
                <Tooltip label={`Stop offering ${t.name} — ${n ? `its ${n} ${n === 1 ? 'lead keeps' : 'leads keep'} it` : 'what has it keeps it'}`}><IconButton icon="visibility_off" label={`Stop offering ${t.name}`} size={24} variant="bare" iconSize={16} onClick={() => { void write(types.map((x) => (x.name === t.name ? { ...x, retired: true } : x)), `${t.name} is no longer offered — its leads keep it`) }} /></Tooltip>
              ) : (
                <Tooltip label={`Remove ${t.name}`}><IconButton icon="close" label={`Remove ${t.name}`} size={24} variant="bare" iconSize={16} onClick={() => { void write(types.filter((x) => x.name !== t.name), `${t.name} removed`, true) }} /></Tooltip>
              )}
            </li>
          )
        })}
      </ul>
      {canManage ? (
        <div className={styles.addTrade} data-testid="add-property-type">
          <TextField label="Add a property type" value={newName} onChange={setNewName} maxLength={PROPERTY_TYPE_NAME_MAX} error={listedAs(names, newName)}
                     onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
          <TextField label="Kind" mode="select" options={PROPERTY_KINDS.map((k) => k.label)} value={PROPERTY_KINDS.find((k) => k.key === newKind)?.label ?? 'A home'}
                     onChange={(v) => setNewKind(PROPERTY_KINDS.find((k) => k.label === v)?.key ?? 'home')} className={styles.gateField} />
          <Button variant="secondary" appearance="outlined" iconStart={<Icon name="add" size={20} />} onPress={add} isDisabled={!newName.trim() || !!listedAs(names, newName)}>Add</Button>
        </div>
      ) : null}
      <ListEntryDialog open={!!edit} entry={edit} title="Property type" total={types.length} withKind taken={taken} note={PROPERTY_TYPE_RENAME_NOTE}
                       onClose={() => { setEdit(null); setTaken(null) }} onSave={(e) => { void save(e) }} />
    </div>
  )
}
