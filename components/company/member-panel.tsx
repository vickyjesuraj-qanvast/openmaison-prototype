'use client'

import { Fragment, type ReactNode } from 'react'
import { Drawer, DrawerRule } from '@/components/om/drawer'
import styles from './members-view.module.css'

/**
 * (Members calm 2026-11-22 — Vicky: "this members page looks soo overwhelming and out of our design standard compared to other listing and edit
 * detailed/edit pages. Fix this as well.") One member in the house side panel — the edit surface of Company › Members, as a to-do's and a
 * vendor's are theirs: the list's row opens it in place (the page keeps its list; a phone gets the house sheet). Its head is the member — their
 * name (the panel's title, the pencil beside the close for Edit details), their face, email and phone, what they hold — then the sections the
 * row used to carry at rest, each control with its own rule, refusal, save and Undo (the page owns them all, members-view.tsx): **Role & team**
 * (Role with its Exceptions…, Reports to or the team), **New leads** (Open to new leads, Max projects, their lead preferences), **Payments**
 * (PayNow, the signature) and **Client portal** (the About page, Public profile); Deactivate (or the invitation's remove, or Reactivate) is the
 * foot. Presentational: the page hands each part in.
 */
export type PanelSection = { key: string; title: string; body: ReactNode; testId?: string }

export function MemberPanel({ open, title, label, memberId, onClose, actions, identity, notice, sections, foot }: {
  open: boolean
  title: string
  label: string
  memberId: string | null
  onClose: () => void
  /** the head's own presses before the close — the pencil (Edit details · Your profile) */
  actions?: ReactNode
  /** the member: face, email, phone, what they hold */
  identity: ReactNode
  /** a line that waits on someone — the invitation with its presses; a deactivated member's day and what it means */
  notice?: ReactNode
  sections: PanelSection[]
  foot?: ReactNode
}) {
  return (
    <Drawer open={open} title={title} label={label} width="wide" onClose={onClose} actions={actions} footer={foot ?? undefined}>
      <div className={styles.panel} data-testid="member-panel" data-panel-member={memberId ?? undefined}>
        {identity}
        {notice ?? null}
        {sections.map((s) => (
          <Fragment key={s.key}>
            <DrawerRule />
            <section className={styles.pSection} aria-label={s.title} data-testid={s.testId}>
              <h3 className={styles.pTitle}>{s.title}</h3>
              {s.body}
            </section>
          </Fragment>
        ))}
      </div>
    </Drawer>
  )
}
