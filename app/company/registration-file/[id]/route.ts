import { sendStored } from '@/lib/leads/file-store'
import { registrationFileData } from '@/lib/compliance/queries'
import { signedOutResponse } from '@/lib/auth/session'
import { fetchViewer, refusesPath } from '@/lib/leads/visibility'

/** (the pending pass 2026-11-03, PL item 3 — B-P2) A registration's certificate, on the studio's own pages (Company › Profile's registration row,
    the Compliance Navigator's record) — behind sign-in, never a public address (it is not in PUBLIC_PATHS), and only for a member who opens one
    of those two pages (a role the house gate keeps out of both reads nothing here). A PDF or a photo opens in place; `?download=1` hands it over. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const out = await signedOutResponse(); if (out) return out
  const { id } = await params
  const viewer = await fetchViewer()
  if ((await refusesPath('/company/profile', viewer)) && (await refusesPath('/compliance', viewer))) return new Response('Not found', { status: 404 })   // before the file is read
  const f = await registrationFileData(id)
  const download = new URL(req.url).searchParams.get('download') === '1'
  return (f ? sendStored(f.data, req, { name: f.name, cache: 'private, max-age=300', download }) : null) ?? new Response('Not found', { status: 404 })
}
