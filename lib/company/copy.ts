import type { Linked } from '@/lib/settings/copy'

/**
 * (pending modules S17 — consistency leftovers) Company pages' own words, kept once: the page and its ghost (components/company/company-ghosts.tsx,
 * REG-708) read them here, so the ghost's sentence is the page's and wraps where the page's does — the Members and Profile ghosts had said
 * sentences their pages no longer said. A line with a link is kept as its parts (`Linked`). Client-safe, pure.
 */

/* Company › Profile */
/** (the restore 2026-10-31, R-261) the field codes the templates print through, said again (the calm build, 5-35 · W-433, had moved them to the
    template editor's Insert field menu alone) — and the Brand kit is its door card at the page's foot again (R-260), not a link here */
export const PROFILE_DETAILS_HELP = 'What your quotes and contracts print — the studio’s name, UEN, address and the rest.'
/** (Dane UAT 2.02) what "as you want them printed" means — a handle prints exactly as typed (REG-618) */
/** (pending modules S31) the example is the studio's own handle — "@demostudio.sg" for the demo */
export const profileSocialHelp = (studio: string) => `Handles or links, as you want them printed — e.g. @${studio.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'yourstudio'}.sg. {studio_social} prints the filled ones in a line; the Social links element on a template prints each with its mark.`
export const PROFILE_TAGLINE_HELPER = 'Prints where a template places {studio_tagline} — a cover, a footer.'   // (the restore 2026-10-31, R-261)
export const PROFILE_REGISTRATIONS_HELP: Linked = { lead: 'The studio’s own, recorded once here. The ', link: 'Compliance Navigator', end: ' shows each one’s steps beside it; CaseTrust, once done, puts its deposit-protection disclosure on every signing page.' }
/** the CaseTrust row's own line (what done puts on the signing pages) — in place of the Navigator's subtitle */
export const CASETRUST_ROW_HELP = 'Every signing page shows the CaseTrust deposit-protection disclosure; the client ticks that they read it before they sign, and the tick is kept with the signature.'
export const PROFILE_ENTITIES_HELP = 'The companies you quote under. A quote’s Issuing Entity picks one; a template’s Bank details block prints its bank, account and PayNow QR.'
export const ENTITY_GST_WORDS = { label: 'GST-registered', help: '· off: quotes under this company have no GST' } as const   // (W-206)
export const ENTITY_QR_HELP = { set: 'Prints beside the bank details where the block shows the QR.', none: 'Upload the PayNow QR your bank gives you; it prints beside the bank details.' } as const

/* Company › Members */
/** (the restore 2026-10-31, R-255) the roles paragraph over the list again — (the calm build) Settings › Roles & access by its name.
    (Members calm 2026-11-22, Vicky: "soo overwhelming … fix this as well") its two halves: the rules, word for word, are the ⓘ beside the page's
    title (`MEMBERS_RULES`); who sees which leads, with its link, is the list's foot line (`MEMBERS_VISIBILITY`) beside What can each role do? */
export const MEMBERS_RULES = 'Owners and Admins run the studio and assign any lead; only an Owner makes another Owner, and nobody changes their own role. A Manager assigns within their team — the Designers who report to them. A Designer keeps the leads assigned to them. Accounting keeps the books — Finance and each project’s money, never a lead.'
export const MEMBERS_VISIBILITY: Linked = { lead: 'Who sees which leads is set under ', link: 'Settings › Roles & access', end: '.' }
export const MEMBERS_HELP: Linked = { lead: `${MEMBERS_RULES} ${MEMBERS_VISIBILITY.lead}`, link: MEMBERS_VISIBILITY.link, end: MEMBERS_VISIBILITY.end }
/** (the calm UI build 2026-10-27 — 5-02) the door under the list to what each role can do — Settings › Roles & access's table (kept: a second door
    beside the paragraph, which links Who sees leads) */
export const MEMBERS_LINKS = { roles: 'What can each role do?', rolesHref: '/settings?section=studio#studio-roles' } as const
export const MEMBERS_READ_ONLY = 'Only Owners and Admins add members and change another member’s details, roles or reporting lines.'
/** (the calm UI build 2026-10-27 — 5-03 · W-057 · W-142 · W-389) The row's words, as the calm build named them. (the restore 2026-10-31) its
    member drawer went — every one of these is on the member's row again. */
export const MEMBER_WORDS = {
  addSignature: 'Add your signature',
  capacity: 'Max projects', usual: (n: number) => `${n} (studio usual)`,
  noManager: 'No manager',
  closed: 'Not taking new leads',
  team: (names: string[]) => (names.length ? `Team: ${names.join(', ')}` : 'No designers report to them yet'),
} as const

/** (Members calm 2026-11-22) The list and the member's panel — the house listing table and side panel. Invented copy, except the words the row
    already said (kept as they were: "Not taking new leads", "No preferences set", "Signature: not set", "On the About page", "Public profile",
    "Add PayNow", "Change", "Preferences", "Deactivate", "Reactivate", "Invite again", the role lines). */
export const MEMBER_LIST = {
  /** (the restore 2026-10-31, R-254) the list's title, the house list toolbar's */
  title: 'People and roles',
  /** the ⓘ beside the title: what it is called for a screen reader */
  rulesLabel: 'How roles work',
  /** the columns (Column settings names them the same) */
  columns: { member: 'Member', role: 'Role', reportsTo: 'Reports to', leads: 'Leads', projects: 'Projects', newLeads: 'New leads', signature: 'Signature', portal: 'About page' },
  open: 'Open', notTaking: 'Not taking', set: 'Set', notSet: 'Not set', shown: 'Shown',
  projects: (count: number, capacity: number) => `${count} of ${capacity}`,
  /** the scope pill's three lists and what each says when it is empty */
  scopes: { active: 'Active', invited: 'Invited', deactivated: 'Deactivated' },
  scopeTitle: 'Show',
  emptyInvited: 'No one is waiting to come in.',
  emptyDeactivated: 'No one is deactivated.',
  /** the chip beside a name that hasn't come in, for each state the invitation is in */
  invited: 'Invited', expired: 'Invitation expired', notInvited: 'Not invited yet',
  /** the row's ⋮ */
  menu: { open: 'Open', copyEmail: 'Copy email', publicProfile: 'Public profile', deactivate: 'Deactivate…', sendAgain: 'Send again', send: 'Send invitation', copyLink: 'Copy link', cancel: 'Cancel invitation', reactivate: 'Reactivate', inviteAgain: 'Invite again' },
  emailCopied: 'Email copied',
} as const
export const MEMBER_PANEL = {
  label: (name: string) => `${name} — member`,
  sections: { role: 'Role & team', leads: 'New leads', pay: 'Payments', portal: 'Client portal' },
  preferences: 'Lead preferences',
  payNow: 'PayNow', noPayNow: 'Not added',
  notShown: 'Not on the About page',
  leads: (n: number) => `${n} ${n === 1 ? 'lead' : 'leads'}`,
  projects: (count: number, capacity: number) => `${count} of ${capacity} ${capacity === 1 ? 'project' : 'projects'}`,
  deactivatedOn: (day: string) => `Deactivated ${day}`, cancelledOn: (day: string) => `Invitation cancelled ${day}`,
} as const

/** (the sales demo 2026-11-30, F4) Integrations' one quiet line — what a connection does in a demo, said once for the page. *(invented copy)* */
export const INTEGRATIONS_DEMO_LINE = (partner: boolean) => `Demo data — in this demo, connections are samples: nothing is read from or sent to ${partner ? 'Qanvast, ' : ''}Meta, Gmail or Xero, and Try it plays one enquiry.`
