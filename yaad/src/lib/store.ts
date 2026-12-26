import { create } from 'zustand'
import { createEmptyCard, fsrs, type Card, type Grade } from 'ts-fsrs'
import { MOT, MOTS, THEMES, type Mot } from './data.ts'
import { aspect, bilan, chances, estime, niveauDe, type Bilan, type Est, type Obs, type Q, type Rep } from './niveau.ts'
import { programme, seuil, type P } from './prog.ts'

/* Carte mémoire compacte : échéance, stabilité, difficulté, passages, oublis, état, dernière fois. */
export type Cd = { due: number; s: number; d: number; r: number; l: number; st: number; t: number }
export type Script = 'latin' | 'both' | 'fa'
/* n : rang de l'étape quand un thème en occupe plusieurs dans la même partie. */
export type Et = { id: string; part: number; th: string; ws: string[]; n?: number; v?: 1; t?: number }
export type Souvenir = { id: string; so: string; t: number; ms: number; txt: string }
export type Test = { suite: Q['t'][]; n: number; obs: Obs[]; vus: string[]; q: Q | null; t: number; but: 'debut' | 'point' }
export type St = {
  v: 1; on: boolean; me: string; p: string; mfa: string; pfa: string; script: Script; voix: 'mix' | 'm' | 'f'; sfx: boolean; theme: 'auto' | 'clair' | 'sombre'
  rep: Rep | null; test: Test | null; obs: Obs[]; depuis: number; lec: number | null
  cards: Record<string, Cd>; prog: Et[]; niv: { t: number; c: number; r: number; lv: number; n: number }[]
  days: Record<string, number>; dits: Record<string, number>; souv: Souvenir[]; own: (Mot & { t: number })[]; alt: Record<string, string>; let: Record<string, number>
  imp: string; inst?: 1
}
/* Les prénoms arrivent du paquet chiffré, une fois le code donné (voir porte.ts). */
export const blank: St = {
  v: 1, on: false, me: '', p: '', mfa: '', pfa: '', script: 'latin', voix: 'mix', sfx: true, theme: 'auto', rep: null, test: null, obs: [], depuis: 0, lec: null,
  cards: {}, prog: [], niv: [], days: {}, dits: {}, souv: [], own: [], alt: {}, let: {}, imp: '',
}
const KEY = 'yaad1'
const read = (): St => { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return { ...blank, ...(j?.v === 1 ? j : {}) } } catch { return { ...blank } } }
export const useS = create<St>(() => read())
export const get = useS.getState
export const set = (p: Partial<St>) => useS.setState(p)
let to = 0
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(get())) } catch { /* plein ou privé */ } import('./db').then(d => d.put('etat', 'v1', JSON.stringify(get()))).catch(() => {}) }
useS.subscribe(() => { clearTimeout(to); to = window.setTimeout(save, 150) })
if (typeof addEventListener === 'function') addEventListener('pagehide', save)
/* Si le navigateur a vidé localStorage, on repart de la copie IndexedDB. */
export async function rescue() {
  if (get().on || get().rep) return
  try { const d = await import('./db'); const j = JSON.parse(await d.get<string>('etat', 'v1') || 'null'); if (j?.v === 1 && (j.on || j.rep) && !get().rep) set({ ...blank, ...j }) } catch { /* rien à récupérer */ }
}

/* ---------- textes ---------- */
export const nb = (s: string) => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\p{L})-(?=\p{L})/gu, '$1-\u2060')
export const T = (s: string) => { const g = get(); return nb(s.replace(/\{P\}/g, g.p).replace(/\{ME\}/g, g.me)) }
export const mot = (i: string): Mot => MOT[i] ?? get().own.find(o => o.i === i) ?? { i, tr: i, fa: '', fr: '', b: 3, th: 'moi' }

/* ---------- jours : la journée bascule à 4 h du matin ---------- */
export const day = (t = Date.now()) => { const d = new Date(t - 4 * 36e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const week = () => { const o: { d: string; on: boolean; now: boolean }[] = [], n = new Date(Date.now() - 4 * 36e5), k = (n.getDay() + 6) % 7, td = day(); for (let i = 0; i < 7; i++) { const d = day(Date.now() + (i - k) * 864e5); o.push({ d, on: !!get().days[d], now: d === td }) } return o }
export const marque = (n: number) => { const d = day(), days = { ...get().days }; days[d] = (days[d] || 0) + n; set({ days }) }

/* ---------- mémoire (FSRS) ---------- */
const F = fsrs({ request_retention: 0.9, enable_short_term: false, enable_fuzz: true, maximum_interval: 365 })
const up = (c?: Cd): Card => {
  const e = createEmptyCard(); if (!c) return e
  return { ...e, due: new Date(c.due), stability: c.s, difficulty: c.d, reps: c.r, lapses: c.l, state: c.st, last_review: c.t ? new Date(c.t) : undefined }
}
export const recall = (c?: Cd, now = Date.now()) => (c && c.t ? Math.min(1, F.get_retrievability(up(c), new Date(now), false) as number) : 0)
export const due = (now = Date.now()) => { const { cards } = get(), lim = now + 6 * 36e5; return Object.keys(cards).filter(w => cards[w].due <= lim && (MOT[w] || get().own.some(o => o.i === w))).sort((a, b) => recall(cards[a]) - recall(cards[b])) }
export function review(res: Record<string, Grade>) {
  const cards = { ...get().cards }, now = new Date()
  for (const w in res) { const n = F.next(up(cards[w]), now, res[w]).card; cards[w] = { due: +n.due, s: +n.stability.toFixed(4), d: +n.difficulty.toFixed(4), r: n.reps, l: n.lapses, st: n.state, t: +now } }
  set({ cards })
}
/* Un mot déclaré su alors qu'il était en réapprentissage : on l'espace largement. */
export const acquis = (i: string) => { const c = get().cards[i]; if (c) set({ cards: { ...get().cards, [i]: { ...c, s: Math.max(60, c.s), st: 2, t: Date.now(), due: Date.now() + 60 * 864e5 } } }) }

/* ---------- vue d'ensemble, recalculée seulement quand une réponse arrive ---------- */
export type Etat = 'su' | 'use' | 'trou' | 'or'
type Vue = { obs: Obs[]; cards: Record<string, Cd>; rep: Rep | null; est: Est; p: (m: Mot) => P & { sur: boolean }; bil: Bilan }
let memo: Vue | null = null
const REP0: Rep = { dari: 2, lire: 0, buts: [], min: 10 }
export function vue(g = get()): Vue {
  if (memo && memo.obs === g.obs && memo.cards === g.cards && memo.rep === g.rep) return memo
  const est = estime(g.obs, g.rep ?? REP0, g.depuis), m = new Map<string, P & { sur: boolean }>(), { cards } = g
  const p = (x: Mot) => { let q = m.get(x.i); if (!q) { const c = cards[x.i], y = chances(est, x); q = c ? { c: Math.max(y.c, 0.97), r: Math.max(0.05, recall(c)), fait: true, neuf: false, sur: true } : { c: y.c, r: y.r, fait: y.sur && y.r > 0.9, neuf: true, sur: y.sur }; m.set(x.i, q) } return q }
  const bil = bilan(est, (x, y) => (cards[x.i] ? p(x) : y)); bil.lv = niveauDe(bil.c, bil.r, g.niv[g.niv.length - 1]?.lv ?? 0)
  return memo = { obs: g.obs, cards, rep: g.rep, est, p, bil }
}
/* Ce que le tapis montre pour un mot. */
export const etatDe = (m: Mot): Etat => (get().cards[m.i] ? 'or' : aspect(m, vue().p(m)))
/* Ce qu'on peut affirmer d'un mot, sans deviner. */
export type Sait = 'su' | 'or' | 'perdu' | 'flou'
export const sait = (m: Mot): Sait => { if (get().cards[m.i]) return 'or'; const p = vue().p(m); return p.sur ? (p.r > 0.9 ? 'su' : 'perdu') : 'flou' }
export const retrouves = () => Object.keys(get().cards).length

/* ---------- programme ---------- */
export const enCours = () => get().prog.find(e => !e.t)
const pour = (e: { ws: string[] }) => e.ws.filter(w => !vue().p(mot(w)).fait)
export const resteDe = pour
export const avance = (e: Et) => (e.ws.length ? 1 - pour(e).length / e.ws.length : 1)
/* Écrit ou remet à jour le programme. Les étapes commencées ne bougent pas, les autres perdent ce qu'elle sait et gagnent ce qui manque. */
export function ajuste(refait = false) {
  const g = get(); if (!g.rep) return
  const v = vue(), now = Date.now(), out: Et[] = []
  for (const e of g.prog) {
    if (e.t) { out.push(e); continue }
    if (e.v && !refait) { out.push(pour(e).length ? e : { ...e, t: now }); continue }
    if (e.v) { const ws = pour(e); if (ws.length) out.push({ ...e, ws }); else out.push({ ...e, t: now }); continue }
    if (refait) continue
    const ws = e.ws.filter(w => { const p = v.p(mot(w)); return g.cards[w] || (!p.fait && p.r < seuil(mot(w).b) + 0.04) }); if (ws.length) out.push(ws.every(w => g.cards[w]) ? { ...e, ws, t: now } : { ...e, ws })
  }
  const pris = new Set(out.filter(e => !e.t).flatMap(e => e.ws)), P0 = (m: Mot) => (pris.has(m.i) ? { c: 1, r: 1, fait: true, neuf: false } : v.p(m)), plus = programme(P0, g.rep), n0 = g.prog.length
  /* Peu de mots en plus : on complète une étape du même thème ; sinon une étape nouvelle, placée dans sa partie. */
  plus.forEach((e, i) => {
    const hote = n0 && e.ws.length < 5 ? out.find(o => !o.t && !o.v && o.part === e.part && o.th === e.th && o.ws.length + e.ws.length < 17) : undefined
    if (hote) { hote.ws = [...hote.ws, ...e.ws]; return }
    const deja = out.filter(o => o.part === e.part && o.th === e.th).reduce((a, o) => Math.max(a, (o.n ?? 0) + 1), 0), ne: Et = { id: `${e.part}:${e.th}:${now.toString(36)}${i.toString(36)}`, part: e.part, th: e.th, ws: e.ws, ...(deja ? { n: deja } : {}) }; let at = out.length
    if (n0) { let k = -1; out.forEach((o, j) => { if (o.t || o.v || o.part <= e.part) k = j }); at = k + 1 }
    out.splice(at, 0, ne)
  })
  set({ prog: out })
}
export const enTete = (id: string) => { const p = [...get().prog], i = p.findIndex(e => e.id === id); if (i < 0) return; const [e] = p.splice(i, 1), k = p.findIndex(x => !x.t); p.splice(k < 0 ? p.length : k, 0, e); set({ prog: p }) }

/* ---------- preuves et niveau ---------- */
export const preuve = (o: Omit<Obs, 't'>[]) => { const t = Date.now(), ids = new Set(o.filter(x => x.k === 'r').map(x => x.i)); set({ obs: [...get().obs.filter(x => !(ids.has(x.i) && (x.k === 'r' || x.k === 'a'))), ...o.map(x => ({ ...x, t }))] }) }
export const point = () => { const b = vue().bil, g = get(), d = day(), l = g.niv.filter(x => day(x.t) !== d), x = { t: Date.now(), c: Math.round(b.c), r: Math.round(b.r), lv: b.lv, n: retrouves() }; set({ niv: [...l, x] }) }
export { THEMES, MOTS }
