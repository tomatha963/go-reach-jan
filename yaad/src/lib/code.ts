import { blank, get, type St } from './store'
/* Code de sauvegarde : JSON compressé, tenant dans un lien. Les noms longs sont raccourcis avant. */
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const un = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const pipe = async (u: Uint8Array, t: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([u as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair)).arrayBuffer())
const T0 = 1760000000000
export const serre = (s: St) => ({ ...s, obs: s.obs.map(o => [o.k, o.i, o.x, Math.round((o.t - T0) / 6e4), o.h ?? 0]), cards: Object.entries(s.cards).map(([i, c]) => [i, Math.round((c.due - T0) / 6e4), +c.s.toFixed(2), +c.d.toFixed(2), c.r, c.l, c.st, Math.round((c.t - T0) / 6e4)]) })
type Serre = ReturnType<typeof serre>
export const deplie = (j: Serre): St => ({ ...blank, ...j, obs: j.obs.map(o => { const [k, i, x, t, h] = o as [St['obs'][0]['k'], string, number, number, number]; return { k, i, x, t: t * 6e4 + T0, ...(h ? { h: 1 as const } : {}) } }), cards: Object.fromEntries(j.cards.map(c => { const [i, due, s, d, r, l, st, t] = c as [string, ...number[]]; return [i, { due: due * 6e4 + T0, s, d, r, l, st, t: t * 6e4 + T0 }] })) })
/* Les prénoms ne partent jamais dans le lien : ils reviennent avec le code d'accès. */
export const pack = async (s = get()) => 'Y1' + b64(await pipe(new TextEncoder().encode(JSON.stringify({ ...serre(s), me: '', p: '', mfa: '', pfa: '' })), new CompressionStream('gzip')))
export async function unpack(raw: string): Promise<St> {
  const c = raw.trim().replace(/^.*#r=/, ''); if (!c.startsWith('Y1')) throw new Error('format')
  const j = JSON.parse(new TextDecoder().decode(await pipe(un(c.slice(2)), new DecompressionStream('gzip')))) as Serre; if (j.v !== 1) throw new Error('version'); return deplie(j)
}
