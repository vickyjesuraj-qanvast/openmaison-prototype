import type { MenuConfig } from '@/lib/menu/model'

/*
 * (the studio switch 2026-11-24 — lane PU, Vicky: "since this is the ask from Urban Home … create a studio persona so that we can easily switch to
 * a studio and the whole thing changes as per the studio needs" · "so now we will have the default view and the Urban Home view correct?" — yes:
 * Demo Studio = OpenMaison's default; Urban Home Design = their settings) THE PROTOTYPE'S SECOND STUDIO.
 *
 * Urban Home Design is a copy of the demo's records with Urban Home's own settings — the choices they made on 2.0's Settings with Oliva and
 * Swati (23 Nov): the Leads-first menu, Designers kept to Leads · Quotes · Projects · To-dos (no Dashboard, Company, Apps or Chat), a project's
 * To-dos · Client · Design tabs closed to Designers, and only the reminders reaching email and WhatsApp. Its name is "Urban Home Design"
 * wherever the studio is named; it has no logo of theirs yet, so it wears its initial as any studio with no logo does. Everything else — every
 * lead, quote, project and member (Dane is its Owner too) — is the demo's, as it is on the day it is made.
 *
 * It lives where the prototype keeps its other studios (`<the demo's file>.studios/urban-home.db`, lib/studios/registry.ts) and is made from the
 * demo whenever the demo goes back to its base, and by `npm run db:repair` when it is missing (lib/studios/personas-make.ts). It is never in
 * fixtures/baseline.json: it is the base plus its settings. Switched from the studio block's menu (Studio · Demo only); its own sign-in
 * address is `/sign-in?studio=urban-home`.
 *
 * This file is the list — pure and client-safe (sign-in's ghost names the studio from it). PRODUCTION: there are no personas — every studio is
 * the developers' tenant; this module and its studio go.
 */

export type Persona = {
  key: string
  /** the studio's name, wherever the studio is named */
  name: string
  /** the studio menu's line under its name *(invented copy)* */
  line: string
  /** its client portal's address */
  portalSlug: string
  /** (the consistency round 2026-11-25 — REG-6392, A2-19) the member its own sign-in page names, by mobile — who Urban Home's people try first */
  signInAs?: string
  /** …and that line as the base state has it, for its sign-in's ghost before the page has said it (the member's mobile, a space that never breaks) */
  signInHint?: string
}

/** (the consistency round 2026-11-25 — REG-6391) The demo's client-portal address, which opens the demo whatever studio the browser holds (a
    persona keeps it only as a retired address of its copied records). */
export const DEMO_PORTAL_SLUG = 'demo-studio'
/** The demo studio's line in the studio menu *(invented copy)*. */
export const DEMO_LINE = 'OpenMaison’s standard'
/** The names the demo's records call the studio by — the longer first, so "Demo Studio Pte Ltd" goes whole. */
export const DEMO_NAMES = ['Demo Studio Pte Ltd', 'Demo Studio'] as const

/**
 * The menu round's B2 (REG-5460) — Leads · Quotes · Projects · To-dos | Dashboard · Contractors · Issues | Company › · Marketplace · Qanvast Ops,
 * the Dashboard in with the first project, Contractors off — as OpenMaison's menu was until 23 Nov. It was the demo's own saved menu (repair
 * R202, 23 Nov); since 24 Nov it is Urban Home Design's, and the demo shows OpenMaison's menu (R203).
 */
export const LEADS_FIRST_MENU: MenuConfig = {
  top: ['leads', 'quotes', 'projects', 'todo', 'line:1', 'dashboard', 'contractors', 'issues', 'line:2', 'company', 'marketplace', 'qanvast-ops'],
  foot: ['credits', 'tools', 'messages', 'notifications', 'settings'],
  roles: {}, on: {}, dashboardAuto: true, homes: {}, noDot: [], names: {}, tabs: { lead: {}, project: {} }, opensOn: { lead: {}, project: {} },
  projectPage: 'standard', listsOpenOn: 'open',   // (the standard page 2026-11-25) R202's row carried neither — it read as OpenMaison's standard
}

/** Urban Home's menu, as they set it on Settings › Menu (23 Nov, with Oliva and Swati): the Leads-first menu; Designers unticked for the
    Dashboard, Company, Apps and Chat; a project's To-dos, Client and Design tabs closed to Designers. (the standard page 2026-11-25 — REG-6460,
    Vicky's pick "Demo back to earlier") …and their own project page and lists — **Schedule first** (round 9, their ask) and the listings on
    **All** — the two settings OpenMaison's standard keeps at the Overview and the open ones. */
export const URBAN_HOME_MENU: MenuConfig = {
  ...LEADS_FIRST_MENU,
  roles: { dashboard: { Designer: false }, company: { Designer: false }, tools: { Designer: false }, messages: { Designer: false } },
  tabs: { lead: {}, project: { tasks: { Designer: false }, client: { Designer: false }, design: { Designer: false } } },
  projectPage: 'schedule', listsOpenOn: 'all',
}

export const URBAN_HOME_KEY = 'urban-home'
export const URBAN_HOME: Persona = { key: URBAN_HOME_KEY, name: 'Urban Home Design', line: 'Their settings', portalSlug: 'urban-home-design', signInAs: 'germaine', signInHint: 'Germaine signs in with 9661\u00a04208.' }

/** The prototype's studios beside the demo that are part of its base. */
export const PERSONAS: readonly Persona[] = [URBAN_HOME]
export const isPersonaKey = (k: unknown): k is string => typeof k === 'string' && PERSONAS.some((p) => p.key === k)
export const personaOf = (k: unknown): Persona | null => PERSONAS.find((p) => p.key === k) ?? null

/** A persona's own sign-in address: its people land straight in it. */
export const personaSignIn = (key: string): string => `/sign-in?studio=${encodeURIComponent(key)}`
