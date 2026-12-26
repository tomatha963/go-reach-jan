/* Le programme sur mesure : ce qui manque, rangé en étapes courtes, dans l'ordre le plus utile pour elle. */
import { DU, MOT, MOTS, THEME, THEMES, type Mot } from './data.ts'
import type { Rep } from './niveau.ts'

export type But = { k: string; t: string; s: string; p: string; th: string[] }
export const BUTS: But[] = [
  { k: 'famille', t: 'Parler avec la famille', s: 'Les gens, les sentiments, les petits mots', p: 'u4-1', th: ['famille', 'gens', 'coeur', 'verbes', 'petits', 'qualites'] },
  { k: 'maison', t: 'La maison et la cuisine', s: 'Les plats, le marché, les objets', p: 'y3-1', th: ['maison', 'cuisine', 'gouts', 'marche'] },
  { k: 'enfance', t: 'Les souvenirs d\'enfance', s: 'Les jeux, l\'école, les bêtes, le jardin', p: 'y18-7', th: ['enfance', 'ecole', 'nature', 'animaux'] },
  { k: 'fetes', t: 'Les fêtes et les traditions', s: 'Mariages, Aïd, Nawroz, habits', p: 'y17-7', th: ['fetes', 'habits', 'temps', 'monde'] },
  { k: 'dehors', t: 'Me débrouiller partout', s: 'La ville, la santé, les papiers', p: 'y16-4', th: ['ville', 'sante', 'corps', 'travail'] },
  { k: 'vite', t: 'Suivre quand ça parle vite', s: 'Plus d\'écoute et de phrases entières', p: 'y18-2', th: ['verbes', 'petits', 'temps'] },
  { k: 'lire', t: 'Lire et écrire', s: 'L\'alphabet, puis des mots entiers', p: 'y18-4', th: ['ecole'] },
]
export const PARTIES = [
  { t: 'Le quotidien', s: 'Les mots qui reviennent dans toutes les conversations' },
  { t: 'La maison en détail', s: 'Les mots qu\'on entendait petite, sans toujours les dire' },
  { t: 'Les mots rares', s: 'Ceux qui font sourire les anciens' },
]
const partie = (b: number) => (b < 3 ? 0 : b === 3 ? 1 : 2)
export type P = { c: number; r: number; fait: boolean; neuf: boolean }      // fait : plus rien à y faire ; neuf : jamais travaillé dans l'app
export type Etape = { id: string; part: number; th: string; ws: string[]; perdu: number; passif: number; pq: string }
const MAX = 14
/* À partir de quelles chances un mot n'a plus besoin d'être vérifié. Plus exigeant pour les mots courants. */
export const seuil = (b: number) => (b < 3 ? 0.9 : 0.82)

export function programme(p: (m: Mot) => P, rep: Rep, rang: Record<string, number> = {}): Etape[] {
  const poids: Record<string, number> = {}
  for (const k of rep.buts) for (const t of BUTS.find(b => b.k === k)?.th ?? []) poids[t] = Math.min(1.3, (poids[t] ?? 0) + 1)
  const out: Etape[] = []; let reste: Mot[] = []
  for (let q = 0; q < 3; q++) {
    const ici: (Etape & { s: number })[] = []
    const pose = (id: string, th: string, l: Mot[]) => {
      const pr = l.map(m => p(m)), perdu = pr.reduce((a, x) => a + 1 - x.r, 0), passif = pr.reduce((a, x) => a + Math.max(0, x.c - x.r), 0), prop = passif / Math.max(0.5, perdu), but = poids[th] ?? 0
      const pq = but >= 1 ? (prop > 0.6 ? 'Tu l\'as demandé, et ces mots sont tout près' : 'Tu l\'as demandé') : prop > 0.6 ? 'Tu les comprends, il faut les faire ressortir' : perdu / l.length > 0.65 ? 'Presque tout est à retrouver ici' : 'Il ne manque que quelques mots'
      ici.push({ id, part: q, th, ws: l.map(m => m.i), perdu, passif, pq, s: but * 1.1 + prop * 0.9 + Math.min(1, perdu / 10) * 0.35 - (l.reduce((a, m) => a + m.b, 0) / l.length) * 0.12 })
    }
    for (const t of THEMES) {
      const l = DU[t.k].filter(m => partie(m.b) === q).filter(m => { const x = p(m); return !x.fait && (x.r < seuil(m.b) || !x.neuf) })
      if (!l.length) continue
      if (l.length < 4 && !(rang[`${q}:${t.k}`] !== undefined)) { reste.push(...l); continue }
      l.sort((a, b) => a.b - b.b || p(b).c - p(a).c)
      const n = Math.ceil(l.length / MAX), k = Math.ceil(l.length / n)
      for (let i = 0; i < n; i++) pose(`${q}:${t.k}${i ? ':' + i : ''}`, t.k, l.slice(i * k, (i + 1) * k))
    }
    /* Les mots isolés forment une étape à eux ; trop peu nombreux, ils attendent la partie suivante. */
    if (reste.length > 3 || (q === 2 && reste.length)) { const n = Math.ceil(reste.length / 12), k = Math.ceil(reste.length / n); for (let i = 0; i < n; i++) { const l = reste.slice(i * k, (i + 1) * k); pose(`${q}:mix${i ? ':' + i : ''}`, 'mix', l) } reste = [] }
    /* On garde l'ordre déjà montré ; les nouvelles étapes se placent par intérêt, sans enchaîner deux thèmes voisins. */
    const vus = ici.filter(e => rang[e.id] !== undefined).sort((a, b) => rang[a.id] - rang[b.id]), neuves = ici.filter(e => rang[e.id] === undefined).sort((a, b) => b.s - a.s), ord = [...vus]
    const groupe = (t: string) => BUTS.findIndex(b => b.th.includes(t))
    while (neuves.length) { const d = ord[ord.length - 1]; let i = d ? neuves.findIndex(e => groupe(e.th) !== groupe(d.th) && e.s > neuves[0].s - 0.8) : 0; if (i < 0) i = neuves.findIndex(e => e.th !== d!.th && e.s > neuves[0].s - 0.9); if (i < 0) i = 0; ord.push(...neuves.splice(i, 1)) }
    out.push(...ord.map(({ s: _s, ...e }) => e))
  }
  return out
}
export const nomEtape = (e: { th: string; n?: number }) => (e.th === 'mix' ? 'Les petits trous' : THEME[e.th].t) + (e.n ? `, partie ${e.n + 1}` : '')
export const sousEtape = (e: { th: string }) => (e.th === 'mix' ? 'Des mots isolés, pris un peu partout' : THEME[e.th].sub)

/* Temps de travail attendu, en secondes : vérifier, réapprendre, revoir. Un mot encore compris revient plus vite. */
export function duree(e: Etape, p: (m: Mot) => P) { let s = 0; for (const i of e.ws) { const x = p(MOT[i]); s += 7 + (1 - x.r) * (x.c > 0.6 ? 105 : 160) } return s }
export const seances = (sec: number, min: number) => Math.max(1, Math.round(sec / (min * 60 * 0.92)))
/* « environ 7 semaines », en comptant cinq séances par semaine. */
export const enMots = (n: number) => { const w = n / 5; return n < 5 ? `${['', 'une', 'deux', 'trois', 'quatre'][n]} séance${n > 1 ? 's' : ''}` : w < 1.6 ? 'une semaine' : w < 9 ? `${Math.round(w)} semaines` : `${Math.round(w / 4.35)} mois` }
export const total = MOTS.length
