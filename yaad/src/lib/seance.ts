/* Une séance : raviver ce qui pâlit, trier ce qui est peut-être encore là, puis retrouver ce qui manque. */
import type { Grade } from 'ts-fsrs'
import { AVEC, DIRE, DIRES, DU, MOT, MOTS, PHRASES, SOUVS, hash, leurres, mix, type Mot, type Phrase } from './data'
import { due, enCours, get, mot, recall, resteDe, vue, type Et } from './store'

export type Pas =
  | { t: 'dit'; i: string } | { t: 'rap'; i: string; rev?: 1 } | { t: 'ret'; i: string }
  | { t: 'ore'; i: string; o: string[]; img: boolean; rev?: 1 } | { t: 'lit'; i: string; o: string[] }
  | { t: 'trou'; p: string; i: string; o: string[]; at: number; n: number } | { t: 'tui'; p: string } | { t: 'phr'; i: string; o: string[] }
  | { t: 'pai'; ws: string[] } | { t: 'dire'; i: string; o: string[] } | { t: 'souv'; i: string } | { t: 'suite' }
export type Seance = { cle: number; pas: Pas[]; et: string | null; th: string | null; min: number; prevu: number; dose: Dose; direct: string[]; plus: string[]; rev?: 1 }
let num = 0
type Dose = { rev: number; tri: number; neuf: number }
const DOSES: Record<number, Dose> = { 3: { rev: 5, tri: 4, neuf: 3 }, 6: { rev: 8, tri: 7, neuf: 5 }, 10: { rev: 13, tri: 10, neuf: 8 }, 15: { rev: 20, tri: 13, neuf: 12 } }
const dose = (m: number) => DOSES[m] ?? DOSES[10]
/* Quand les révisions s'accumulent, on ravive davantage et on ouvre moins de mots, à durée égale. */
const equilibre = (d: Dose, n: number): Dose => { const x = Math.max(0, Math.min(1, n / d.rev - 1)); return { rev: Math.round(d.rev * (1 + x * 1.4)), tri: Math.max(2, Math.round(d.tri * (1 - x * 0.65))), neuf: Math.max(2, Math.round(d.neuf * (1 - x * 0.7))) } }

export function ecoute(m: Mot, rev?: 1): Pas {
  const pic = !!m.p && m.p[0] !== 'c' && hash(m.i + 'p') < 0.75; let o = leurres(m, 3, pic); const img = pic && o.length === 3; if (!img) o = leurres(m, 3, false)
  return { t: 'ore', i: m.i, o: mix([m.i, ...o.map(x => x.i)]), img, ...(rev ? { rev } : {}) }
}
/* Lecture : des mots qui se ressemblent à l'écrit, pour obliger à lire vraiment. */
export function lecture(m: Mot): Pas {
  const L = m.fa.replace(/\u200c/g, ''), score = (x: Mot) => { const f = x.fa.replace(/\u200c/g, ''); return (f[0] === L[0] ? 1.2 : 0) + (f.at(-1) === L.at(-1) ? 1 : 0) - Math.abs(f.length - L.length) * 0.8 + Math.random() * 0.7 }
  const o = MOTS.filter(x => x.i !== m.i && x.tr !== m.tr && x.fa !== m.fa && !x.fa.includes(' ')).sort((a, b) => score(b) - score(a)).slice(0, 3); return { t: 'lit', i: m.i, o: mix([m.i, ...o.map(x => x.i)]) }
}
const nu = (s: string) => s.toLowerCase().replace(/[?!.,']/g, '')
/* Phrase à trou, seulement quand le mot y garde sa forme. */
function trou(p: Phrase, i: string): Pas | null {
  const w = p.w.find(x => x[0] === i), m = MOT[i]; if (!w || !m) return null; const [, at, n] = w, tok = p.tr.split(' ').slice(at, at + n).map(nu).join(' '), base = nu(m.tr)
  if (tok !== base && tok !== base + '-e' && tok !== base + '-ye') return null
  const o = leurres(m, 2, false); return o.length < 2 ? null : { t: 'trou', p: p.i, i, o: mix([i, ...o.map(x => x.i)]), at, n }
}
export const sensPhrase = (p: Phrase): Pas => ({ t: 'phr', i: p.i, o: mix([p.i, ...mix(PHRASES.filter(x => x.i !== p.i && x.th !== p.th && Math.abs(x.fr.length - p.fr.length) < 18)).slice(0, 2).map(x => x.i)]) })
function phrases(ids: string[], n: number, th?: string): Pas[] {
  const out: Pas[] = [], vus = new Set<string>(), v = vue()
  const dur = (p: Phrase) => p.w.reduce((a, [x]) => a + (ids.includes(x) ? 0 : 1 - v.p(MOT[x]).c), 0)
  for (const i of ids) { if (out.length >= n) break; const p = (AVEC[i] ?? []).filter(x => !vus.has(x.i)).sort((a, b) => dur(a) - dur(b))[0]; if (!p) continue; vus.add(p.i); const c = p.tr.split(' ').length, t = trou(p, i); out.push(t && (out.length % 2 === 0 || c > 6) ? t : c <= 6 && c > 2 ? { t: 'tui', p: p.i } : t ?? sensPhrase(p)) }
  if (!out.length && th) { const p = mix(PHRASES.filter(x => x.th === th))[0]; if (p) out.push(sensPhrase(p)) }
  return out
}
const revoir = (i: string, k: number): Pas => { const m = mot(i); if (!MOT[i]) return { t: 'rap', i, rev: 1 }; if (k % 4 === 1) return ecoute(m, 1); if (k % 4 === 3) { const p = AVEC[i]?.[0], t = p && trou(p, i); if (t) return t } return { t: 'rap', i, rev: 1 } }

export function seance(o: { min?: number; th?: string; rev?: boolean } = {}): Seance {
  const g = get(), min = o.min ?? g.rep?.min ?? 10, d = equilibre(dose(min), due().length), v = vue(), et = o.th || o.rev ? undefined : enCours(), pas: Pas[] = []
  let rv = due().filter(i => !o.th || mot(i).th === o.th).slice(0, o.rev ? 24 : d.rev)
  if (o.rev && rv.length < 6) rv = [...rv, ...Object.keys(g.cards).filter(i => !rv.includes(i)).sort((a, b) => recall(g.cards[a]) - recall(g.cards[b])).slice(0, 8 - rv.length)]
  rv.forEach((i, k) => pas.push(revoir(i, k)))
  const s: Seance = { cle: ++num, pas, et: et?.id ?? null, th: o.th ?? (et && et.th !== 'mix' ? et.th : null), min, prevu: 0, dose: d, direct: [], plus: [], ...(o.rev ? { rev: 1 as const } : {}) }
  if (o.rev) { s.prevu = pas.length; return s }
  /* Ce qu'on sait déjà perdu se réapprend tout de suite ; le reste se trie d'abord. */
  const apres = et ? g.prog.filter(e => !e.t && e.id !== et.id).slice(0, 5) : [], pool = o.th ? DU[o.th].map(m => m.i).filter(i => !v.p(MOT[i]).fait) : [...(et ? resteDe(et) : []), ...apres.flatMap(e => resteDe(e as Et))]
  const loin = (i: string) => { const p = v.p(mot(i)); return p.sur || (p.r < 0.16 && p.c < 0.42) }
  const ici = pool.slice(0, et ? Math.max(resteDe(et).length, d.neuf) : pool.length)
  s.direct = ici.filter(loin); const flou = pool.filter(i => !loin(i)), manque = Math.max(0, d.neuf - s.direct.length), n = manque ? Math.min(flou.length, d.tri, Math.max(3, Math.ceil(manque * 1.5))) : 0
  for (const i of flou.slice(0, n)) pas.push({ t: 'dit', i }); s.plus = flou.slice(n)
  if (pool.length) pas.push({ t: 'suite' })
  s.prevu = rv.length + n + Math.round(Math.min(d.neuf, s.direct.length + n * 0.6) * 4.2) + (min > 3 ? 2 : 0)
  return s
}
/* Après le tri : de quoi retrouver les mots manquants, par petits groupes entrelacés. tri : 1 su, 0.5 presque, 0 oublié ; ah : reconnu en le revoyant. */
export function suite(s: Seance, tri: Record<string, number>, ah: Record<string, number>, fois: number): Pas[] {
  const v = vue(), d = s.dose, rates = Object.keys(tri).filter(i => tri[i] < 1), pre = (i: string) => (ah[i] ?? (v.p(mot(i)).c > 0.6 ? 1 : 0)) + (tri[i] === 0.5 ? 0.5 : 0)
  const L = [...rates.sort((a, b) => pre(b) - pre(a)), ...s.direct].filter((x, i, a) => a.indexOf(x) === i).slice(0, d.neuf)
  /* Elle savait presque tout : on continue à trier plus loin, là où il y a des trous. */
  if (L.length < Math.ceil(d.neuf * 0.6) && s.plus.length && fois < 3) { if (rates.length < Object.keys(tri).length * 0.3) s.plus.sort((a, b) => v.p(mot(a)).r - v.p(mot(b)).r); const n = s.plus.splice(0, Math.min(6, d.tri)); return [...n.map(i => ({ t: 'dit', i }) as Pas), { t: 'suite' }] }
  const out: Pas[] = [], k = L.length > 4 ? (L.length % 4 === 1 ? 3 : 4) : 4
  for (let q = 0; q < L.length; q += k) {
    const [a, b, c, e] = L.slice(q, q + k), R = (i: string): Pas => ({ t: 'ret', i }), O = (i: string) => ecoute(mot(i)), P = (i: string): Pas => ({ t: 'rap', i })
    if (a) out.push(R(a)); if (b) out.push(R(b)); if (a) out.push(O(a)); if (b) out.push(O(b)); if (c) out.push(R(c)); if (a) out.push(P(a)); if (e) out.push(R(e)); if (c) out.push(O(c)); if (b) out.push(P(b)); if (e) out.push(O(e))
    const g4 = [a, b, c, e].filter(Boolean); if (g4.length > 2) out.push({ t: 'pai', ws: g4 }); if (c) out.push(P(c)); if (e) out.push(P(e))
  }
  const g = get(), buts = g.rep?.buts ?? [], nP = s.min < 6 ? 1 : s.min < 10 ? 2 : 3, th = s.th ?? (L[0] ? mot(L[0]).th : undefined)
  out.push(...phrases([...L, ...Object.keys(tri).filter(i => tri[i] === 1)], nP, th))
  if (buts.includes('vite')) for (const p of mix(PHRASES.filter(x => !out.some(y => ('p' in y && y.p === x.i) || ('i' in y && y.i === x.i)))).slice(0, s.min < 10 ? 1 : 2)) out.push(sensPhrase(p))
  if ((buts.includes('lire') || g.rep?.lire === 1) && s.min > 3) { const l = [...L, ...Object.keys(tri).filter(i => tri[i] === 1), ...Object.keys(g.cards)].map(mot).filter(m => MOT[m.i] && m.fa.length > 2 && !m.fa.includes(' ')); for (const m of mix(l).slice(0, 2)) out.push(lecture(m)) }
  if (s.min > 3) { const x = dicton(); if (x) out.push(x) }
  if (s.min > 6) { const u = g.souv.reduce((a, x) => Math.max(a, x.t), 0), x = Date.now() - u > 2.5 * 864e5 ? prochainSouv() : null; if (x) out.push({ t: 'souv', i: x }) }
  return out
}
/* Le proverbe suivant : d'abord les plus courants, en alternant proverbes et expressions. */
export function dicton(): Pas | null {
  const { dits } = get(), n = Object.keys(dits).length, r = DIRES.filter(d => !dits[d.i]); if (!r.length) return null
  const kind = n % 2 ? 'ex' : 'pr', l = r.filter(d => d.i.startsWith(kind)), d = (l.length ? l : r).sort((a, b) => a.b - b.b || hash(a.i) - hash(b.i))[0]; return sens(d.i)
}
export const sens = (i: string): Pas => ({ t: 'dire', i, o: mix([i, ...mix(DIRES.filter(x => x.i !== i && x.i.slice(0, 2) === i.slice(0, 2) && Math.abs(x.fr.length - DIRE[i].fr.length) < 24)).slice(0, 2).map(x => x.i)]) })
export const prochainSouv = () => { const f = new Set(get().souv.map(x => x.so)); return SOUVS.find(x => !f.has(x.i))?.i ?? null }
export type Notes = Record<string, Grade>
