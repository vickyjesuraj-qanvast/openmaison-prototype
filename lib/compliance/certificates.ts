/*
 * (the pending pass 2026-11-03 — PL item 3, B-P2; PJ's held question 2: "an optional certificate on the Profile registration row (studio files, a
 * PDF or photo), shown on the Navigator's record"; his overnight word "fix it as you recommended") **A registration's certificate.** One live
 * file per registration, added on Company › Profile › Registrations & accreditations — Add certificate · View · Replace · Remove, each with the
 * snackbar's Undo — and shown on the Compliance Navigator's record (View). Who may change it is who may change the registration: Owners and
 * Admins (`setStudioAction`'s rule); everyone who opens either page may view it. Kept with the record (`studio_registration_files`, migration
 * 0122), served behind sign-in. Pure and client-safe; the server reads in lib/compliance/queries.ts, the writes in
 * app/company/registration-files-actions.ts. *(invented copy: every line below)*
 */

/** What a certificate may be — a PDF, or a photo the browser keeps showing (a HEIC is turned into a JPG first). */
export const CERTIFICATE_TYPES = /^(application\/pdf|image\/(png|jpeg|webp))$/
/** A registration's live certificate, as the pages show it. */
export type RegistrationCertificate = {
  id: string
  name: string
  mime: string
  sizeBytes: number
  /** epoch ms */
  addedAt: number
  addedBy: string | null
  byName: string | null
  href: string
}
/** Where the studio reads a certificate (behind sign-in — never a public address). */
export const certificateHref = (id: string) => `/company/registration-file/${encodeURIComponent(id)}`
/** The rule a refused change says — the registration's own (`setStudioAction`). */
export const CERTIFICATE_RULE = 'Only Owners and Admins change the studio’s registrations'

export const CERTIFICATE_WORDS = {
  column: 'Certificate',
  add: 'Add certificate',
  view: 'View',
  replace: 'Replace',
  remove: 'Remove',
  pdfOrPhoto: (name: string) => `${name} isn’t a PDF or a photo — pick a PDF, JPG or PNG`,
  unread: 'That file didn’t read — pick a PDF, JPG or PNG',
  /* the registrations card's own snackbars quote the registration's name (“bizSAFE certificate” marked done) */
  added: (title: string) => `Certificate added to “${title}”`,
  replaced: (title: string) => `Certificate replaced on “${title}”`,
  removed: (title: string) => `Certificate removed from “${title}”`,
  undone: 'Put back as it was',
  /** the tooltip on a certificate's name: who added it, when */
  addedBy: (by: string | null, on: string) => `Added ${by ? `by ${by} ` : ''}on ${on}`,
  /** the menu's sheet title on a phone */
  menuTitle: (title: string) => `Certificate · ${title}`,
} as const

/** "PDF" · "Photo" — what kind of file it is, in a word. */
export const certificateKind = (mime: string): 'PDF' | 'Photo' => (mime === 'application/pdf' ? 'PDF' : 'Photo')
