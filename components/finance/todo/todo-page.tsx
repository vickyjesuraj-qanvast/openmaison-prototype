'use client'

import type { TodoData } from '@/lib/finance/todo'
import { TodoWorkspace } from './todo-workspace'

/** (simplify S-10) Finance › To do in Finance's frame — the strip's To do carries what waits on you. */
export function TodoPage({ data, todoCount, open }: { data: TodoData; todoCount: number; open: string | null }) {
  return (
    /* (the consistency round 2026-11-25, REG-6372) the workspace draws Finance's frame itself — its "+ New ▾" rides in the header */
    <TodoWorkspace data={data} open={open} todoCount={todoCount} />
  )
}
