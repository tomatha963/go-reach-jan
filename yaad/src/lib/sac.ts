/* Tout emporter dans un fichier : la progression en première ligne, puis un son par ligne. */
import * as D from './db'
import * as A from './audio'
import { unpack } from './code'
import { prenoms } from './porte'
import { blank, day, get, useS, type St } from './store'

type Box = 'voix' | 'carnet'
type Son = { b: Box; k: string; t: string; d: string; at?: number }
const vers64 = (b: ArrayBuffer) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) }
async function* sons(bs: Box[]): AsyncGenerator<Son> { for (const b of bs) for (const k of await D.keys(b)) { const s = await D.get<D.Snd | undefined>(b, k); if (s) yield { b, k, t: s.t, at: s.at, d: vers64(s.b) } } }
const range = async (x: Son) => { await D.put(x.b, x.k, { t: x.t, b: Uint8Array.from(atob(x.d), c => c.charCodeAt(0)).buffer, at: x.at ?? Date.now() } satisfies D.Snd); A.forget('moi:' + x.k) }
export async function outAll() { const l = [JSON.stringify({ yaad: 1, etat: get() })]; for await (const x of sons(['voix', 'carnet'])) l.push('\n' + JSON.stringify(x)); return new File(l, `yaad-${day()}.txt`, { type: 'text/plain' }) }
/* Reprend un fichier complet ou un lien. */
export async function inAll(t: string) {
  const l = t.trim(), g = get(), keep = { imp: g.imp, inst: g.inst }
  if (l.startsWith('{"yaad":1')) {
    const [a, ...r] = l.split('\n'), { etat } = JSON.parse(a) as { etat: St }; if (etat?.v !== 1) throw new Error('format')
    for (const x of r) if (x) await range(JSON.parse(x) as Son)
    useS.setState({ ...blank, ...etat, ...keep }, true); await A.loadMoi()
  } else useS.setState({ ...await unpack(l), me: g.me, p: g.p, mfa: g.mfa, pfa: g.pfa, ...keep }, true)
  prenoms()
}
/* Ouvre la feuille de partage. Si le téléphone a trouvé la préparation trop longue, il faut un second geste : on renvoie faux. */
export async function donne(f: File, title: string): Promise<boolean> {
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title }) } catch (e) { if ((e as DOMException).name === 'NotAllowedError') return false } return true }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true
}
