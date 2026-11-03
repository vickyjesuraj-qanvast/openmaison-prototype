/*
 * (the pending calls build 2026-11-03 — card v1-blank-task, REG-4894; 1.0's c49cd85df, 16 Oct — its tracker row 401, Urban Home's UAT row 425)
 * **A task added with no name is a "Follow up".** 1.0's rule, its words: a task's name is optional when it is made — an explicit Add with nothing
 * typed saves "Follow up", and the empty field shows "Follow up" in grey so the person sees what they'll get. Only an explicit Add makes one —
 * Enter or ✓ in the Tasks table's new row, Add in a phone's New task sheet or a tablet's quick-add row — never a blur, an Esc or a click away.
 * Renaming a task to blank is still refused (the inline rename and the panel keep the old name). The server applies the same rule to every way
 * a task is made (`createTask`, app/leads/tasks-actions.ts). Pure and client-safe.
 */

/** The name a task gets when it is added with none — 1.0's word. */
export const BLANK_TASK_TITLE = 'Follow up'

/** The name to save: what was typed, trimmed — "Follow up" when nothing was. */
export const taskTitleOf = (typed: string | null | undefined): string => (typed ?? '').trim() || BLANK_TASK_TITLE
