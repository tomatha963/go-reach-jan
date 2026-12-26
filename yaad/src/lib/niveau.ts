/* Estimation du niveau. Deux grandeurs : ce qu'elle comprend (c) et ce qu'elle retrouve seule (r).
   On garde une distribution complète sur une grille, mise à jour à chaque réponse. */
import { DIRE, MOT, MOTS, PHRASE, THEMES, hash, leurres, mix, type Mot } from './data.ts'

export type Rep = { dari: number; lire: number; buts: string[]; min: number }
/* k : c = sens reconnu à l'oreille, r = mot retrouvé seule, a = « ah oui » en le revoyant, p = phrase ou expression, l = lecture. */
/* h : dit à la main, compte pour le mot mais pas pour la mesure. */
export type Obs = { k: 'c' | 'r' | 'a' | 'p' | 'l'; i: string; x: number; t: number; h?: 1 }

const A = 1.25, DB = [-2.2, -1.1, 0, 1.2, 2.4], G0 = -4.5, GP = 0.25, GN = 41
const g = (i: number) => G0 + i * GP
const sig = (z: number) => 1 / (1 + Math.exp(-z))
const dif = (o: { k: string; i: string }) => o.k === 'p' ? (PHRASE[o.i] ? DB[PHRASE[o.i].b - 1] + 0.1 : DB[(DIRE[o.i]?.b ?? 3) - 1] - 0.2) : DB[(MOT[o.i]?.b ?? 3) - 1]
/* Ce que sa propre réponse laisse attendre, avant toute question. */
const DEPART = [[2.1, 1.4], [1.5, -0.4], [-0.3, -1.4], [-1.9, -2.7]]
const SD = 1.25, RHO = 0.55

export type Est = { c: number; r: number; sc: number; sr: number; off: Record<string, number>; so: Record<string, number>; mot: Map<string, { k: string; x: number }[]> }
const vrais = (o: Obs, th: number, off: number) => {
  const p = sig(A * (th + off - dif(o)))
  if (o.k === 'r') return o.x === 1 ? p : o.x === 0 ? 1 - p : p ** 0.22 * (1 - p) ** 0.78 * 1.6
  if (o.k === 'a') return o.x ? 0.12 + 0.88 * p : 0.88 * (1 - p)           // « ah oui » est un peu généreux
  const q = o.k === 'p' ? 0.16 : 0.09; return o.x ? q + (1 - q) * p : (1 - q) * (1 - p)
}
/* depuis : début du dernier test ; les réponses plus vieilles comptent moins. */
export function estime(obs: Obs[], rep: Rep, depuis = 0): Est {
  const [mc, mr] = DEPART[rep.dari] ?? DEPART[2], P = new Float64Array(GN * GN), use = obs.filter(o => o.k !== 'l' && !o.h), poids = (o: Obs) => (o.t && o.t < depuis - 3 * 864e5 ? 0.4 : 1)
  for (let i = 0; i < GN; i++) for (let j = 0; j < GN; j++) {
    const a = (g(i) - mc) / SD, b = (g(j) - mr) / SD, z = (a * a - 2 * RHO * a * b + b * b) / (1 - RHO * RHO), over = Math.max(0, g(j) - g(i) - 0.2)
    P[i * GN + j] = Math.exp(-z / 2 - over * over * 2.5)
  }
  let off: Record<string, number> = {}, so: Record<string, number> = {}, e = { c: mc, r: mr, sc: SD, sr: SD }
  const base = P.slice()
  for (let tour = 0; tour < 2; tour++) {
    P.set(base)
    for (const o of use) { const f = off[MOT[o.i]?.th ?? ''] ?? 0, w = poids(o); if (o.k === 'r') { for (let j = 0; j < GN; j++) { const v = vrais(o, g(j), f) ** w; for (let i = 0; i < GN; i++) P[i * GN + j] *= v } } else for (let i = 0; i < GN; i++) { const v = vrais(o, g(i), f) ** w; for (let j = 0; j < GN; j++) P[i * GN + j] *= v } let s = 0; for (const v of P) s += v; for (let q = 0; q < P.length; q++) P[q] /= s }
    let s = 0, c = 0, r = 0, cc = 0, rr = 0; for (let i = 0; i < GN; i++) for (let j = 0; j < GN; j++) { const v = P[i * GN + j]; s += v; c += v * g(i); r += v * g(j); cc += v * g(i) ** 2; rr += v * g(j) ** 2 }
    c /= s; r /= s; e = { c, r, sc: Math.sqrt(Math.max(0.01, cc / s - c * c)), sr: Math.sqrt(Math.max(0.01, rr / s - r * r)) }
    off = {}; so = {}
    for (const t of THEMES) { const l = use.filter(o => MOT[o.i]?.th === t.k); if (!l.length) continue; let S = 0, M = 0, Q = 0; for (let f = -1.8; f <= 1.81; f += 0.2) { let v = Math.exp(-f * f / (2 * 0.6 ** 2)); for (const o of l) v *= vrais(o, o.k === 'r' ? e.r : e.c, f) ** poids(o); S += v; M += v * f; Q += v * f * f } off[t.k] = M / S; so[t.k] = Math.sqrt(Math.max(0.01, Q / S - (M / S) ** 2)) }
  }
  const mot = new Map<string, { k: string; x: number }[]>(); for (const o of obs) if (MOT[o.i]) mot.set(o.i, [...(mot.get(o.i) ?? []), o])
  return { ...e, off, so, mot }
}
const moyen = (m: number, sd: number, d: number) => sig(A * (m - d) / Math.sqrt(1 + 0.3927 * A * A * sd * sd))
/* Chances qu'elle comprenne le mot (c) et qu'elle le retrouve seule (r), preuves directes comprises. */
export function chances(e: Est, m: Mot): { c: number; r: number; sur: boolean } {
  const f = e.off[m.th] ?? 0, s = e.so[m.th] ?? 0.6, d = DB[m.b - 1]
  let c = moyen(e.c + f, Math.hypot(e.sc, s), d), r = Math.min(c, moyen(e.r + f, Math.hypot(e.sr, s), d)), sur = false
  for (const o of e.mot.get(m.i) ?? []) {
    if (o.k === 'r') { sur = true; if (o.x === 1) { r = 0.97; c = 0.99 } else if (o.x === 0) r = 0.03; else { r = 0.3; c = 0.96 } }
    else if (o.k === 'a') { if (o.x) c = Math.max(c, 0.92); else { c = 0.06; r = 0.02 } }
    else if (o.k === 'c') { if (o.x) { c = 0.95; r = Math.min(0.95, r + (1 - r) * 0.15) } else { c = 0.08; r = 0.03 } }
  }
  return { c, r: Math.min(r, c), sur }
}
export const chanceDire = (e: Est, d: { b: number }) => moyen(e.c, e.sc, DB[d.b - 1] - 0.2)
export type Bilan = { c: number; r: number; cb: [number, number]; rb: [number, number]; lv: number; th: Record<string, { c: number; r: number; n: number }> }
export function bilan(e: Est, regle?: (m: Mot, p: { c: number; r: number }) => { c: number; r: number }): Bilan {
  const th: Bilan['th'] = {}; let c = 0, r = 0
  for (const m of MOTS) { let p: { c: number; r: number } = chances(e, m); if (regle) p = regle(m, p); c += p.c; r += p.r; const t = th[m.th] ??= { c: 0, r: 0, n: 0 }; t.c += p.c; t.r += p.r; t.n++ }
  const bord = (q: 'c' | 'r', k: number) => MOTS.reduce((a, m) => a + sig(A * (e[q] + k * (q === 'c' ? e.sc : e.sr) + (e.off[m.th] ?? 0) - DB[m.b - 1])), 0)
  const d = (x: number) => Math.round(x / 10) * 10
  return { c, r, cb: [d(bord('c', -1.4)), d(bord('c', 1.4))], rb: [d(bord('r', -1.4)), d(bord('r', 1.4))], lv: niveauDe(c, r), th }
}
const SEUILS = [0.14, 0.31, 0.5, 0.7, 0.88]
/* avant : palier déjà atteint ; on ne le retire pas pour une petite oscillation de l'estimation. */
export const niveauDe = (c: number, r: number, avant = 0) => { const s = (c + r) / (2 * MOTS.length), lv = SEUILS.filter(x => s >= x).length; return lv < avant && s >= SEUILS[avant - 1] - 0.045 ? avant : lv }
export const NIVEAUX = [
  { t: 'Premiers fils', d: 'Quelques mots ont tenu, souvent ceux de la maison. On repart de là.' },
  { t: 'La trame', d: 'Le quotidien te parle encore, par morceaux. La structure est là, il faut la remplir.' },
  { t: 'Le motif apparaît', d: 'Tu suis l\'idée d\'une conversation, et des mots reviennent tout seuls.' },
  { t: 'Le grand motif', d: 'Tu comprends l\'essentiel quand la famille parle. Il reste à faire ressortir les mots.' },
  { t: 'La bordure', d: 'Le dessin est complet. Il manque des mots précis, plus rares.' },
  { t: 'Tapis entier', d: 'Presque tout est là. Il suffit de garder les couleurs vives.' },
]

/* ---------- le test ---------- */
export type Q =
  | { t: 'ore'; i: string; o: string[]; img: boolean }
  | { t: 'dit'; i: string }
  | { t: 'phr'; i: string; o: string[] }
  | { t: 'exp'; i: string; o: string[] }
  | { t: 'lit'; i: string; o: string[] }
/* Les épreuves alternent, par petites séries. */
export const SUITE = (lire: number, court = false) => (court ? ['ore', 'ore', 'ore', 'dit', 'dit', 'dit', 'dit', 'phr', 'phr', 'exp', ...(lire ? ['lit', 'lit', 'lit'] : []), 'ore', 'ore', 'dit', 'dit', 'dit', 'phr', 'exp', 'dit'] : ['ore', 'ore', 'ore', 'ore', 'dit', 'dit', 'dit', 'dit', 'phr', 'phr', 'phr', 'ore', 'ore', 'ore', 'dit', 'dit', 'dit', 'exp', 'exp', ...(lire ? ['lit', 'lit', 'lit', 'lit'] : []), 'ore', 'ore', 'dit', 'dit', 'dit', 'phr', 'phr', 'exp', 'dit', 'dit']) as Q['t'][]
const alea = (m: number, s: number, r: () => number) => m + s * Math.sqrt(-2 * Math.log(1 - r() * 0.9999)) * Math.cos(2 * Math.PI * r())
/* Choisit la question qui apprend le plus, là où l'on hésite encore, en faisant le tour des thèmes. */
export function question(t: Q['t'], obs: Obs[], rep: Rep, vus: Set<string>, r = Math.random, depuis = 0): Q {
  const e = estime(obs, rep, depuis), th: Record<string, number> = {}; for (const i of vus) if (MOT[i]) th[MOT[i].th] = (th[MOT[i].th] ?? 0) + 1
  /* On ouvre chaque série par du facile, pour prendre confiance. */
  const tot = obs.filter(o => (t === 'dit' ? o.k === 'r' : o.k === (t === 'ore' ? 'c' : 'p'))).length, doux = tot < 2 ? 1.5 - tot * 0.7 : 0
  const voulu = (t === 'dit' ? alea(e.r, e.sr * (doux ? 0.4 : 0.8), r) : alea(e.c, e.sc * (doux ? 0.4 : 0.8), r)) - doux
  const prend = <T extends { i: string; b: number }>(l: T[], bonus: (x: T) => number) => { let best = l[0], bs = -1e9; for (const x of l) { if (vus.has(x.i)) continue; const s = -Math.abs(DB[x.b - 1] - voulu) + bonus(x) + r() * 0.5; if (s > bs) { bs = s; best = x } } return best }
  if (t === 'ore' || t === 'dit') {
    const img = r() < 0.7, m = prend(MOTS, x => -(th[x.th] ?? 0) * 0.9 + (img && x.p ? 0.5 : 0) - (x.tr.length > 16 ? 0.4 : 0))
    if (t === 'dit') return { t, i: m.i }
    const pic = !!m.p && m.p[0] !== 'c' && r() < 0.75; let o = leurres(m, 3, pic, r); const im = pic && o.length === 3; if (!im) o = leurres(m, 3, false, r)
    return { t, i: m.i, o: mix([m.i, ...o.map(x => x.i)], r), img: im }
  }
  if (t === 'lit') { const m = prend(MOTS.filter(x => x.fa.length > 2 && !x.fa.includes(' ')), x => -(th[x.th] ?? 0) * 0.6 - (x.b > 2 ? 3 : 0)), L = m.fa, sc = (x: Mot) => (x.fa[0] === L[0] ? 1.2 : 0) + (x.fa.slice(-1) === L.slice(-1) ? 1 : 0) - Math.abs(x.fa.length - L.length) * 0.8, o = MOTS.filter(x => x.i !== m.i && x.tr !== m.tr && x.fa !== L && !x.fa.includes(' ')).map(x => [sc(x) + r() * 0.7, x.i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); return { t, i: m.i, o: mix([m.i, ...o], r) } }
  if (t === 'phr') { const L = Object.values(PHRASE), m = prend(L, () => 0), o = mix(L.filter(x => x.i !== m.i && Math.abs(x.fr.length - m.fr.length) < 18 && x.i[0] !== m.i[0]), r).slice(0, 2); return { t, i: m.i, o: mix([m.i, ...o.map(x => x.i)], r) } }
  const L = Object.values(DIRE), m = prend(L, () => 0), o = mix(L.filter(x => x.i !== m.i && x.i.slice(0, 2) === m.i.slice(0, 2)), r).slice(0, 2); return { t: 'exp', i: m.i, o: mix([m.i, ...o.map(x => x.i)], r) }
}
/* Ce qu'on montre sur le tapis pour un mot : entier, usé ou troué. Le tirage est stable d'une ouverture à l'autre. */
export const aspect = (m: Mot, p: { c: number; r: number; sur?: boolean }): 'su' | 'use' | 'trou' => { const h = hash('tapis' + m.i); return h < p.r ? 'su' : h < p.c ? 'use' : 'trou' }
