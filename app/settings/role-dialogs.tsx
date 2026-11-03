'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { useSnackbar } from '@/components/om/snackbar'
import { couldnt } from '@/components/leads/tasks/use-run'
import { MSG } from '@/lib/forms'
import { BUILTIN_ROLES, type CustomRole } from '@/lib/settings/role-resolve'
import { ROLE_NAME_MAX, roleNameProblem } from '@/lib/settings/role-editor'
import { createStudioRole, deleteStudioRole, renameStudioRole, restoreStudioRole } from './actions'
import own from './studio-settings.module.css'

/**
 * (the pending calls build 2026-11-03, card p1-b1 — his "As recommended") Settings › Roles & access › New role: a role of the studio's own,
 * made from a copy of another (never the Owner's — the Owner keeps everything), with its own name; and a studio role's Rename. The house
 * naming dialog (Price book › New trade's shape). *(invented copy: "New role" · "Copy from" · the helper line)*
 */
export function NewRoleDialog({ open, roles, copyFrom, onClose, onMade }: {
  open: boolean; roles: readonly CustomRole[]
  /** the role the dialog opens on — a column's own "Copy as a new role" */
  copyFrom: string | null
  onClose: () => void
  onMade: (role: CustomRole) => void
}) {
  const snackbar = useSnackbar()
  const sources = [...BUILTIN_ROLES.filter((r) => r !== 'Owner').map((r) => ({ key: r as string, name: r as string })), ...roles.map((r) => ({ key: r.id, name: r.name }))]
  const [name, setName] = useState('')
  const [from, setFrom] = useState<string>('Designer')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setName(''); setTried(false); setRefused(null); setFrom(copyFrom && sources.some((s) => s.key === copyFrom) ? copyFrom : 'Designer') } }   // every opening starts empty
  const empty = !name.trim()
  const taken = roleNameProblem(name, roles)
  const error = tried && empty ? MSG.required : taken ?? refused ?? undefined
  const fromName = sources.find((s) => s.key === from)?.name ?? 'Designer'
  const save = async () => {
    setTried(true)
    if (empty || taken || busy) return
    setBusy(true)
    try {
      const r = await createStudioRole({ name, copyFrom: from })
      if ('error' in r) { setRefused(r.error); return }
      onMade(r.role)
      snackbar({ message: `${r.role.name} added` })   // the house's words for an add
    } catch { snackbar({ message: couldnt('add the role') }) }
    finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onClose={onClose} title="New role" size="form" width={400} portal closeOnScrim={false}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button isDisabled={busy || !!taken} onPress={() => { void save() }} data-testid="new-role-add">{busy ? 'Adding…' : 'Add'}</Button></>}>
      <div data-testid="new-role-form" className={own.dialogBody}>
        <TextField label="Name" required value={name} autoFocus maxLength={ROLE_NAME_MAX} error={error}
                   onChange={(v) => { setName(v); setRefused(null) }}
                   onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void save() } }} />
        <TextField label="Copy from" mode="select" options={sources.map((s) => s.name)} value={fromName}
                   onChange={(v) => { const s = sources.find((x) => x.name === v); if (s) setFrom(s.key) }}
                   helper={`It starts with what a ${fromName} can do — change its boxes in its own column`} />
      </div>
    </Dialog>
  )
}

export function RenameRoleDialog({ role, roles, onClose, onRenamed }: { role: CustomRole | null; roles: readonly CustomRole[]; onClose: () => void; onRenamed: (id: string, name: string) => void }) {
  const snackbar = useSnackbar()
  const [name, setName] = useState(role?.name ?? '')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const [was, setWas] = useState(role)
  if (role !== was) { setWas(role); setName(role?.name ?? ''); setTried(false); setRefused(null) }
  const empty = !name.trim()
  const taken = role ? roleNameProblem(name, roles, role.id) : null
  const error = tried && empty ? MSG.required : taken ?? refused ?? undefined
  const save = async () => {
    setTried(true)
    if (!role || empty || taken || busy) return
    if (name.trim() === role.name) { onClose(); return }
    setBusy(true)
    try {
      const r = await renameStudioRole(role.id, name)
      if ('error' in r) { setRefused(r.error); return }
      onRenamed(role.id, name.trim().replace(/\s+/g, ' '))
      const before = r.previous
      snackbar({ message: `Renamed to ${name.trim()}`, actionLabel: 'Undo', onAction: () => { void renameStudioRole(role.id, before).then((u) => { if ('error' in u) snackbar({ message: u.error }); else onRenamed(role.id, before) }, () => snackbar({ message: couldnt('put the name back') })) } })
    } catch { snackbar({ message: couldnt('rename the role') }) }
    finally { setBusy(false) }
  }
  return (
    <Dialog open={!!role} onClose={onClose} title="Rename role" size="form" width={400} portal closeOnScrim={false}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button isDisabled={busy || !!taken} onPress={() => { void save() }}>{busy ? 'Saving…' : 'Save'}</Button></>}>
      <TextField label="Name" required value={name} autoFocus maxLength={ROLE_NAME_MAX} error={error}
                 onChange={(v) => { setName(v); setRefused(null) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void save() } }} />
    </Dialog>
  )
}

/** Delete a studio role, with Undo — refused (in the menu's row, before the press) while a member holds it. */
export function useDeleteRole(onGone: (id: string) => void, onBack: (role: CustomRole, ticks: Record<string, boolean>) => void) {
  const snackbar = useSnackbar()
  return async (role: CustomRole) => {
    try {
      const r = await deleteStudioRole(role.id)
      if ('error' in r) { snackbar({ message: r.error }); return }
      onGone(role.id)
      snackbar({ message: `${role.name} deleted`, actionLabel: 'Undo', onAction: () => { void restoreStudioRole(r).then((u) => { if ('error' in u) snackbar({ message: u.error }); else onBack(r.role, r.ticks) }, () => snackbar({ message: couldnt('bring the role back') })) } })
    } catch { snackbar({ message: couldnt('delete the role') }) }
  }
}
