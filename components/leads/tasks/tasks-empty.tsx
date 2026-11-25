'use client'

import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { Tooltip } from '@/components/om/tooltip'
import { usualHelp } from '@/lib/leads/usual-todos'
import { useUsualTodos } from './usual-todos'   // (To-dos round 2, 2026-11-20 — D12)
import styles from './tasks-empty.module.css'

/**
 * Lead Details › Tasks — empty state (audit 2026-08-30, T9; the Tasks section 902-36216 mocks no empty frame, so this is
 * the Quotes / Contracts tabs' 784px card (components/leads/quotes/quotes-empty.tsx, 910:36266) carrying the copy of the
 * Overview MY TASKS card's mocked empty state (858:24171) plus the New task menu's second row as the secondary button.
 * (the calm UI build 2026-10-27, 2-23 · W-384 · W-507 · W-021) "No tasks yet" and the New task menu's own words: "Add a task" · "From a
 * template". (the restore 2026-10-31, R-100) The mock's line under the title is back (858:24171: "Stay organised — …"). `quiet` — on a record's page (a lead, a project) the header already carries the page's one
 * filled button (2-04, T-03): the card's add is outlined there; the rail's Tasks page, whose header steps back while it is empty, keeps it filled.
 * (To-dos round 2, 2026-11-20 — D12) On a lead's or a project's To-dos, a member with usual to-dos gets them first: "Add your usual to-dos" —
 * outlined, the titles on its hover — adds them as New to-do ▾'s first row does (the list's `UsualTodosProvider`, ./usual-todos.tsx).
 */
export function TasksEmpty({ onCreate, onTemplate, quiet = false }: { onCreate: () => void; onTemplate: () => void; quiet?: boolean }) {
  const T = wordsFor('todo')
  const offer = useUsualTodos()
  const usual = offer?.offered ? offer.usual : null
  return (
    <div className={styles.card} data-testid="tasks-empty">
      <div className={styles.inner}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma-assets/empty-tasks.svg" width={180} height={138} alt="" className={styles.art} />
        <div className={styles.texts}>
          <p className={styles.title}>{`No ${T.many} yet`}</p>
          <p className={styles.body}>Stay organised — track, prioritise, and complete everything from one place.</p>
        </div>
        <div className={styles.buttons} data-usual={usual ? '' : undefined}>
          {usual && offer ? (
            <Tooltip label={usualHelp(usual.titles)}>
              <Button variant="secondary" appearance="outlined" onPress={offer.apply} data-testid="tasks-empty-usual">{`Add your usual ${T.many}`}</Button>
            </Tooltip>
          ) : null}
          <Button variant="secondary" appearance="outlined" onPress={onTemplate}>From a template</Button>
          {/* (REG-735) C, while New task steps back — (the consistency round 2026-11-25 — R10, REG-6356) one name for the create: "New to-do" */}
          <Button variant="primary" appearance={quiet ? 'outlined' : 'filled'} iconStart={<Icon name="add" size={20} />} onPress={onCreate} data-kb="create" data-kb-label={`New ${T.one}`}>{`New ${T.one}`}</Button>
        </div>
      </div>
    </div>
  )
}
