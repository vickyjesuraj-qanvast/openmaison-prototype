'use client'

// (REG-287) The counts are derived per request from the `questions` rows, not stored: this card takes
// `QuestionnaireSummary` (lib/leads/detail.ts), not `LeadQuestionnaire` — the @deprecated row type of the dead
// `lead_questionnaires` table it used to borrow. Type-only import, as every other client reader of that module.
import type { QuestionnaireSummary } from '@/lib/leads/detail'
import { displayDate, displayDateNear } from '@/lib/format'
import { clientFirst } from '@/lib/leads/question-model'
import { HelpLink } from '@/components/company/help-link'
import { Card, CardEmpty } from './card'
import styles from './questionnaire-card.module.css'

/**
 * QUESTIONNAIRE card (858:25077 · empty 858:24219): answered / total progress with client · studio counts.
 * Spec: design-source/context/lead-overview/05-*.txt. The empty state's Add Question went with REG-246 —
 * questions are studio-level setup, not added from a lead.
 * (the calm UI build 2026-10-27 — W-008 · W-330) the head's link asks the client by name ("Ask Olivia"); the title in the house head's sentence
 * case. (the restore 2026-10-31 — R-60) the mock's three lines are back — "Total questions answered n / N", the track, "Client answered · Studio
 * answered" — and the calm build's one line in their place went. `client` = the lead's name (its first word is used); `setUpHref` = Company › Questionnaire for whoever may set
 * the questions up — the empty card then links there.
 */
export function QuestionnaireCard({ q, onAsk, onOpenTab, client = '', setUpHref = null, now }: {
  /** (the calm lead Overview 2026-11-21) the page's clock — "was asked on 16 Nov", the year only when it isn't this one */
  now?: number
  q: QuestionnaireSummary | null
  onAsk: () => void
  onOpenTab: () => void
  /** the client's name — "Ask Olivia", "none by Olivia yet" */
  client?: string
  /** Company › Questionnaire, for an Owner or an Admin */
  setUpHref?: string | null
}) {
  const answered = q ? q.clientAnswered + q.studioAnswered : 0
  const pct = q && q.total > 0 ? Math.min(100, (answered / q.total) * 100) : 0
  const first = clientFirst(client)

  return (
    <Card
      title="Questionnaire"
      headGap={12}
      link={q ? { label: first ? `Ask ${first}` : 'Ask the client', onClick: onAsk } : undefined}
      onOpen={onOpenTab}
      openLabel="Open questionnaire"
      testId="questionnaire"
    >
      {q ? (
        <div className={styles.body}>
          <div className={styles.group}>
            <div className={styles.row}>
              <span className={styles.label}>Total questions answered</span>
              <span className={styles.count}>{`${answered} / ${q.total}`}</span>
            </div>
            <div className={styles.track}>
              <div className={styles.bar} style={{ width: `${pct}%` }} />
            </div>
            <div className={styles.legend}>
              <span>{`Client answered: ${q.clientAnswered}`}</span>
              <span>{`Studio answered: ${q.studioAnswered}`}</span>
            </div>
            {/* (REG-609, parity Q-22) The ask is a record now — the portal link's stamp. */}
            {q.askedAt ? <span className={styles.asked} data-testid="asked-on">{`${first || 'The client'} was asked on ${now !== undefined ? displayDateNear(q.askedAt, now) : displayDate(q.askedAt)}`}</span> : null}
          </div>
        </div>
      ) : (
        /* (the calm lead Overview 2026-11-21) one line — "No questions yet" and, for an Owner or an Admin, Set up questions beside it (the art and
           "Your studio sets them up in Company › Questionnaire." went; the Questionnaire tab's empty card keeps them) */
        <CardEmpty
          title="No questions yet"
          actions={setUpHref ? <HelpLink href={setUpHref} standalone testId="questionnaire-card-set-up">Set up questions</HelpLink> : undefined}
        />
      )}
    </Card>
  )
}
