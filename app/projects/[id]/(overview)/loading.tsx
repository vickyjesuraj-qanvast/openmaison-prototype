import { ProjectGhost } from '@/components/projects/project-ghost'

/** (REG-708) Streams instantly while the project loads. (the project page 2026-11-24, P1) A project's own address opens the role's tab — the
    ghost draws the Schedule's (Accounting's Payments), the page the redirect lands on, whose PageReveal holds the same ghost. */
export default function Loading() {
  return <ProjectGhost tab="" />
}
