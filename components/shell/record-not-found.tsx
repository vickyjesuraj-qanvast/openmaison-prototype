'use client'

import { useRouter } from 'next/navigation'
import { EmptyState } from '@/components/om/empty-state'
import { PageHeader } from '@/components/shell/page-header'
import { useViewerShape } from '@/lib/ghost-shape'
import styles from './record-not-found.module.css'

/**
 * (fix-G, G-38) A record's address the viewer can't open — Who sees leads leaves it out, or it is gone for good: the shell stays (the rail,
 * the header), a plain notice says so and the way back is one press. Never Next's bare 404. Rendered by the segment's `not-found.tsx`.
 */
export function RecordNotFound({ section, noun, back, title, help, backWords, testId }: { section: string; noun: 'project' | 'lead'; back: string
  /** (Cut 9 2026-11-07 — G1) a notice that knows why: its own title, line and way back (components/quotes/editor/quote-out-of-reach.tsx) */
  title?: string; help?: string; backWords?: string; testId?: string }) {
  const router = useRouter()
  /* (the sales demo 2026-11-30, F9) an Owner or an Admin sees every lead and project, so a record that isn't there was deleted — say that, never "isn't one you
     can open … add you to its team" (they add others). Another role keeps the reach words. *(invented copy)* */
  const runs = useViewerShape('role.runs')
  const own = runs ? { title: `This ${noun} isn’t here`, help: 'It may have been deleted.' } : null
  return (
    <div className={styles.page} data-testid={testId ?? 'record-not-found'}>
      <PageHeader title={section} />
      <div className={styles.body}>
        <EmptyState icon={!title && own ? 'link_off' : 'lock'} tone="plain" testId="record-not-found-notice" title={title ?? own?.title ?? `This ${noun} isn’t one you can open`}
                    help={help ?? own?.help ?? `It may be on a team you aren’t on (Settings › Roles & access › Who sees leads), or it was deleted for good. An Owner or an Admin can add you to its team.`}
                    primary={{ label: backWords ?? `Back to ${section}`, onPress: () => router.push(back), testId: 'record-not-found-back' }} />
      </div>
    </div>
  )
}
