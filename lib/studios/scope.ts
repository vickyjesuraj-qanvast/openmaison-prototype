/*
 * (the studio switch 2026-11-24 — lane PU, Vicky: "a studio persona so that we can easily switch to a studio and the whole thing changes as per
 * the studio needs"; two people — Vicky in the demo, Urban Home in theirs — must be able to look at once) A VALUE PUT IN PLACE PER STUDIO.
 *
 * A few rules keep the studio's own settings in place for every function that reads them, without passing them down: the roles table
 * (lib/settings/role-resolve.ts), the lead journey (lib/leads/journey.ts) and the menu (lib/menu/model.ts). The server puts each in place once
 * a request; the browser at the shell's render. While one studio was open on the whole server that was one value. Each browser now holds its
 * own studio (lib/db/index.ts), so on the server two requests of two studios can run at once — one value would let one request read the
 * other studio's menu. A slot keeps one value per studio: the server's key is the studio this request has open (lib/db/index.ts registers it,
 * on globalThis so every bundle asks the same), the browser has no key and keeps one value as before.
 *
 * Pure and client-safe — no import.
 */

type Keyer = () => string
const G = globalThis as unknown as { __openmaisonStudioScope?: Keyer }

/** The server's one call (lib/db/index.ts): which studio a value put in place now belongs to. */
export function scopeSlotsBy(keyer: Keyer): void { G.__openmaisonStudioScope = keyer }

const keyNow = (): string => { try { return G.__openmaisonStudioScope?.() ?? '' } catch { return '' } }

export type StudioSlot<T> = { get(): T; set(v: T): void }

/** A value kept per studio on the server and once in the browser, `initial` until something is put in place. */
export function studioSlot<T>(initial: T): StudioSlot<T> {
  const values = new Map<string, T>()
  return {
    get: () => { const k = keyNow(); return values.has(k) ? (values.get(k) as T) : initial },
    set: (v) => { values.set(keyNow(), v) },
  }
}
