/* Le tapis de famille : 24 panneaux, un par thème, et une petite tache de nœuds pour chaque mot. */
import { DIRES, DU, SOUVS, THEMES, hash } from './lib/data'
import { MOTIFS as BASE } from '../../src/rug'

export type Pal = Record<string, [number, number, number]>
/* Teintures naturelles, sans safran : l'or est réservé à la reprise. */
export const PAL: Pal = {
  m: [118, 30, 44], r: [176, 56, 50], d: [84, 20, 34], i: [30, 42, 80], l: [58, 98, 160], t: [44, 140, 134], e: [22, 84, 74], n: [14, 54, 48],
  y: [208, 146, 98], w: [238, 228, 206], k: [38, 28, 24], c: [172, 124, 80], g: [92, 132, 74], o: [196, 98, 52], p: [186, 98, 112],
}
const OR = [[214, 150, 38], [235, 176, 56], [250, 203, 92]]
const mir = (rows: string[]) => rows.map(r => r + r.slice(0, -1).split('').reverse().join(''))
const M: Record<string, string[]> = {
  ...BASE,
  main: ['.............', '....w.w.w....', '..w.w.w.w....', '..w.w.w.w....', '..w.w.w.w....', '..w.w.w.w.ww.', '..wwwwwwwwww.', '..wwwwwwwww..', '..wwwtttwww..', '..wwwtrtww...', '...wwtttw....', '...wwwwww....', '...rrrrrr....'],
  fiole: mir(['....www', '....www', '....yyy', '.....ww', '.....ww', '....www', '...wwww', '..wwwwt', '..wwttt', '..wtttt', '..wtttt', '..wwttt', '...wwww']),
  visage: mir(['....rrr', '...rrrr', '..rrwyy', '..rwyyy', '..rwyky', '..rwyyy', '..rwyyy', '..rwyyr', '..rrwyy', '..rrrww', '.trrrrr', 'tttrrrr', 'ttttrrr']),
  robe: mir(['....w..', '....ww.', '...rrww', '..rrrrw', '.rrrrrr', 'rr.rryr', 'ww.rryr', '...yyyy', '...rrrr', '..rrrrr', '..ryrry', '.rrrrrr', '.wwwwww']),
  paon: mir(['....t.t', '..t.l.l', '..l.ttt', 't..tttl', 'l.ttltt', '.tttttt', 't.tltti', '.ttttii', '...ttiw', '.....ii', '.....ii', '....iii', '.....y.']),
  minaret: mir(['.w....y', '.w....w', 'www..tt', '.w..ttt', '.w.tttt', '.w.tttt', '.w.wwww', '.wwwwww', '.wwwwii', '.wwwiii', '.wwwiii', '.wwwiii', 'wwwwiii']),
  livre: mir(['.......', '.wwww..', 'wwwwwww', 'wkkkkww', 'wwwwwww', 'wkkkwww', 'wwwwwww', 'wkkkkww', 'wwwwwww', 'rwwwwww', 'rrrrwww', '...rrrr', '.......']),
  roue: mir(['....www', '..wwryy', '.wwr..y', '.wrr..y', 'wwr.r.y', 'wyyy.ry', 'wyyyyyr', 'wyyy.ry', 'wwr.r.y', '.wrr..y', '.wwr..y', '..wwryy', '....www']),
  arbre: mir(['.....gg', '...gggg', '..gggrg', '.gggggg', '.grgggg', 'ggggggg', 'gggggrg', '.grgggg', '..ggggc', '....g.c', '......c', '.....cc', '...cccc']),
  boteh: ['.......www...', '.....wwrrrw..', '....wrrw.rw..', '...wrrw..ww..', '...wrw.......', '..wrryww.....', '.wrryttyw....', '.wryttttyw...', '.wryttttyw...', '.wrryttyrw...', '..wrryyrrw...', '...wrrrrw....', '....wwww.....'],
  flocon: BASE.losange,
}
export type Pan = { k: string; t: string; m: string; g: string; b: string; ids: string[] }   // g : fond ; b : liseré
/* Fonds choisis à la main pour que chaque motif ressorte et que deux voisins diffèrent. */
const FOND: Record<string, [string, string]> = {
  famille: ['i', 'w'], maison: ['e', 'w'], cuisine: ['m', 'w'], gouts: ['w', 'm'],
  marche: ['e', 'y'], corps: ['i', 'y'], sante: ['m', 'w'], coeur: ['w', 'i'],
  gens: ['i', 'w'], habits: ['e', 'w'], temps: ['i', 'w'], nature: ['m', 'w'],
  animaux: ['w', 'm'], ville: ['m', 'w'], ecole: ['e', 'w'], travail: ['i', 'w'],
  fetes: ['m', 'w'], enfance: ['e', 'w'], verbes: ['i', 'w'], qualites: ['e', 'w'],
  petits: ['t', 'w'], monde: ['w', 'e'], dires: ['i', 'w'], souvenirs: ['m', 'w'],
}
export const PANS: Pan[] = [
  ...THEMES.map(t => ({ k: t.k, t: t.t, m: t.m, ids: DU[t.k].map(m => m.i) })),
  { k: 'dires', t: 'Les proverbes', m: 'oiseaux', ids: DIRES.map(d => d.i) },
  { k: 'souvenirs', t: 'Les souvenirs', m: 'boteh', ids: SOUVS.map(s => s.i) },
].map(p => ({ ...p, g: FOND[p.k][0], b: FOND[p.k][1] }))
export const PAN = Object.fromEntries(PANS.map(p => [p.k, p])) as Record<string, Pan>

export const PX = 17, NC = 4, NR = 6, BO = 5, COLS = BO * 2 + NC * PX + NC - 1, ROWS = BO * 2 + NR * PX + NR - 1
const h2 = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/* Partage un panneau en taches : à chaque nœud, le mot dont le germe est le plus proche. */
const zones = new Map<string, Int16Array>()
export function zone(p: Pan): Int16Array {
  let z = zones.get(p.k); if (z) return z
  const n = p.ids.length, k = Math.ceil(Math.sqrt(n)), germes: [number, number][] = [], ord = p.ids.map((id, i) => [hash(p.k + id), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  for (let j = 0; j < n; j++) { const rang = Math.floor(j / k), dans = rang === Math.floor((n - 1) / k) ? n - rang * k : k, rangs = Math.ceil(n / k); germes.push([((j % k) + 0.5 + (hash('x' + p.k + j) - 0.5) * 0.7) / dans * PX, (rang + 0.5 + (hash('y' + p.k + j) - 0.5) * 0.7) / rangs * PX]) }
  z = new Int16Array(PX * PX)
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { let b = 1e9, w = 0; for (let j = 0; j < n; j++) { const dx = x + 0.5 - germes[j][0], dy = y + 0.5 - germes[j][1], d = dx * dx + dy * dy + h2(x + j * 7, y + j * 3) * 1.6; if (d < b) { b = d; w = j } } z[y * PX + x] = ord[w] }
  zones.set(p.k, z); return z
}
/* Couleur d'origine d'un nœud. Un motif qui se confondrait avec le fond change de teinte. */
const SWAP: Record<string, string> = { w: 'i', m: 'w', i: 'l', e: 'w', t: 'w' }
const pareil: Record<string, string> = { w: 'w', m: 'rmd', i: 'i', e: 'gen', t: 'tl' }
export function teinte(p: Pan, x: number, y: number): string {
  if (x === 0 || y === 0 || x === PX - 1 || y === PX - 1) return (x + y) % 4 === 0 && p.b !== p.g ? p.b : p.g
  const c = M[p.m][y - 2]?.[x - 2]; if (!c || c === '.') return p.g
  return pareil[p.g].includes(c) ? (p.g === 'm' ? (c === 'r' ? 'p' : 'w') : SWAP[p.g]) : c
}
export const estFond = (p: Pan, x: number, y: number) => { const c = M[p.m][y - 2]?.[x - 2]; return !c || c === '.' }
const bord = (x: number, y: number): string => {
  const a = Math.min(x, COLS - 1 - x), b = Math.min(y, ROWS - 1 - y), d = Math.min(a, b), long = a < b ? y : x
  if (d === 0) return 'k'; if (d === 4) return 'w'
  const q = ((long % 8) + 8) % 8, v = Math.abs(q - 4) + Math.abs(d - 2); return v < 1 ? 'w' : v < 2 ? 'y' : v < 3 ? 't' : 'n'
}

/* ---------- laine ---------- */
const lutins = new Map<string, HTMLCanvasElement>()
const toile = (s: number) => { const c = document.createElement('canvas'); c.width = c.height = s; return c }
function noeud(col: number[], v: number, s: number) {
  const key = ((col[0] << 16) | (col[1] << 8) | col[2]) + '|' + v + '|' + s; let c = lutins.get(key); if (c) return c
  c = toile(s); const g = c.getContext('2d')!, im = g.createImageData(s, s), d = im.data, j = [0.94, 1, 1.05, 0.98][v]
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const h = x < s / 2 ? 0 : 1, lx = ((x + 0.5) % (s / 2)) / (s / 2), ly = (y + 0.5) / s, cu = Math.abs(lx * 2 - 1), cv = Math.abs(ly * 2 - 1)
    let k = 1.13 - 0.2 * ly - 0.26 * cu ** 2.6 - 0.17 * cv ** 5
    k += (h2(x + h * 17 + v * 31, (y / Math.max(2, s / 6)) | 0) - 0.5) * 0.13 + (h2(x * 3 + v, y * 7 + h) - 0.5) * 0.05; k *= j
    const q = (y * s + x) * 4; d[q] = Math.min(255, col[0] * k); d[q + 1] = Math.min(255, col[1] * k); d[q + 2] = Math.min(255, col[2] * k); d[q + 3] = 255
  }
  g.putImageData(im, 0, 0); lutins.set(key, c); return c
}
/* Point de reprise : un fil d'or, tantôt dessus, tantôt dessous. */
function reprise(f: number, sens: number, v: number, s: number) {
  const n = Math.max(0, Math.min(4, Math.round(f * 4))), key = `or${n}|${sens}|${v}|${s}`; let c = lutins.get(key); if (c) return c
  c = toile(s); const g = c.getContext('2d')!, im = g.createImageData(s, s), d = im.data, a = OR[0], b = OR[1], z = OR[2], u = n / 4
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const p = sens ? (y + 0.5) / s : (x + 0.5) / s, l = sens ? (x + 0.5) / s : (y + 0.5) / s, cp = Math.abs(p * 2 - 1), cl = Math.abs(l * 2 - 1)
    let k = 1.08 - 0.42 * cp ** 2.4 - 0.2 * cl ** 6 + (h2(sens ? x >> 1 : y >> 1, (sens ? y : x) + v * 13) - 0.5) * 0.1
    const bri = Math.max(0, 1 - Math.abs(p - 0.34) * 5) * (1 - cl * 0.5) * (0.35 + 0.65 * u), base = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * (0.35 + 0.65 * u)); k = Math.max(0.3, k)
    const q = (y * s + x) * 4; for (let i = 0; i < 3; i++) d[q + i] = Math.min(255, base[i] * k + (z[i] - base[i]) * bri); d[q + 3] = 255
  }
  g.putImageData(im, 0, 0); lutins.set(key, c); return c
}
export type Etat = 'su' | 'use' | 'trou' | 'or'
export type Aspect = (pan: string, i: number) => { e: Etat; f: number }
const GRIS = [198, 188, 166], FOND0 = [22, 36, 30], CHAINE = [214, 200, 172]
const arr = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
/* Chaîne nue d'un nœud absent, avec parfois un reste de trame. */
function chaine(g: CanvasRenderingContext2D, X: number, Y: number, s: number, gx: number, gy: number, fond = true) {
  if (fond) { g.fillStyle = `rgb(${FOND0})`; g.fillRect(X, Y, s, s) }
  const t = Math.max(1, s * 0.17); for (const q of [0.25, 0.75]) { const v = 0.55 + 0.3 * h2(gx * 2 + (q > 0.5 ? 1 : 0), 5); g.fillStyle = `rgba(${CHAINE},${v})`; g.fillRect(X + q * s - t / 2, Y, t, s) }
  if (h2(gx, gy * 5 + 1) < 0.16) { g.fillStyle = 'rgba(196,178,146,.5)'; g.fillRect(X, Y + s * (0.3 + 0.4 * h2(gy, gx)), s, Math.max(1, s * 0.12)) }
}
function pose(g: CanvasRenderingContext2D, c: string, a: { e: Etat; f: number }, X: number, Y: number, s: number, gx: number, gy: number, fond = false) {
  const v = (h2(gx, gy) * 4) | 0
  if (a.e === 'trou') return chaine(g, X, Y, s, gx, gy)
  if (a.e === 'or' && fond) { g.drawImage(reprise(a.f, (gx + gy) % 2, v, s), X, Y); return }
  const abr = 1 + (Math.round(h2(0, gy >> 1) * 4) / 4 - 0.5) * 0.09; let col = PAL[c].map(q => Math.min(255, Math.round(q * abr)))
  if (a.e === 'use') { chaine(g, X, Y, s, gx, gy); col = arr(col, GRIS, 0.4); const u = h2(gx * 3 + 1, gy * 7), h = u < 0.2 ? 0 : u < 0.55 ? 0.5 : 0.78; if (h) { g.globalAlpha = 0.86; g.drawImage(noeud(col, v, s), 0, 0, s, Math.ceil(s * h), X, Y + s * (1 - h) / 2, s, Math.ceil(s * h)); g.globalAlpha = 1 } return }
  if (a.f < 1 && a.e !== 'or') col = arr(col, GRIS, Math.round((1 - a.f) * 4) / 4 * 0.3)
  g.drawImage(noeud(col, v, s), X, Y)
}
type Cel = { X: number; Y: number; x: number; y: number; c: string; pan: Pan | null; w: number; fond: boolean }
let plan: Cel[] | null = null
export const coin = (k: number) => ({ x: BO + (k % NC) * (PX + 1), y: BO + Math.floor(k / NC) * (PX + 1) })
/* Le dessin complet, nœud par nœud, une fois pour toutes. */
function cellules(): Cel[] {
  if (plan) return plan; plan = []
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const fx = x - BO, fy = y - BO; let pan: Pan | null = null, w = -1, c = '', fond = false
    if (fx < 0 || fy < 0 || x >= COLS - BO || y >= ROWS - BO) c = bord(x, y)
    else { const cx = Math.floor(fx / (PX + 1)), cy = Math.floor(fy / (PX + 1)), lx = fx % (PX + 1), ly = fy % (PX + 1); if (lx === PX || ly === PX) c = 'k'; else { pan = PANS[cy * NC + cx]; w = zone(pan)[ly * PX + lx]; c = teinte(pan, lx, ly); fond = estFond(pan, lx, ly) } }
    plan.push({ X: x, Y: y, x, y, c, pan, w, fond })
  }
  return plan
}
const PLEIN = { e: 'su' as Etat, f: 1 }
/* montre(cel) dit quels nœuds sont déjà posés : sert à l'apparition du tapis. */
export function dessine(cv: HTMLCanvasElement, cssW: number, dpr: number, a: Aspect, pose1?: (c: Cel, i: number) => boolean) {
  const S = Math.max(2, Math.round(cssW / COLS * dpr)); cv.width = S * COLS; cv.height = S * ROWS; cv.style.width = cssW + 'px'; cv.style.height = cssW * ROWS / COLS + 'px'
  const g = cv.getContext('2d')!; cellules().forEach((c, i) => { if (pose1 && !pose1(c, i)) return chaine(g, c.X * S, c.Y * S, S, c.x, c.y); pose(g, c.c, c.pan ? a(c.pan.k, c.w) : PLEIN, c.X * S, c.Y * S, S, c.x, c.y, c.fond) })
}
/* Apparition : les nœuds se posent panneau après panneau. Renvoie de quoi l'arrêter. */
export function apparait(cv: HTMLCanvasElement, cssW: number, dpr: number, a: Aspect, ms: number, fin?: () => void, pas?: (k: number) => void) {
  const S = Math.max(2, Math.round(cssW / COLS * dpr)), g = cv.getContext('2d')!, L = cellules(); dessine(cv, cssW, dpr, a, () => false)
  const ord = L.map((c, i) => ({ i, k: (c.pan ? PANS.indexOf(c.pan) / 24 * 0.72 + 0.14 : h2(c.x, c.y) * 0.3) + h2(c.x * 3, c.y) * 0.14 })).sort((p, q) => p.k - q.k); let n = 0, id = 0, t0 = 0, mort = false
  const f = (t: number) => { if (mort) return; t0 ||= t; const k = Math.min(1, (t - t0) / ms); while (n < ord.length && ord[n].k <= k) { const c = L[ord[n++].i]; pose(g, c.c, c.pan ? a(c.pan.k, c.w) : PLEIN, c.X * S, c.Y * S, S, c.x, c.y, c.fond) } pas?.(k); if (k < 1) id = requestAnimationFrame(f); else fin?.() }
  id = requestAnimationFrame(f); return () => { mort = true; cancelAnimationFrame(id) }
}
/* Un seul panneau, en grand. */
export function dessinePan(cv: HTMLCanvasElement, p: Pan, cssW: number, dpr: number, a: Aspect) {
  const S = Math.max(2, Math.round(cssW / PX * dpr)), k = PANS.indexOf(p), o = coin(k); if (cv.width !== S * PX) cv.width = cv.height = S * PX; cv.style.width = cv.style.height = cssW + 'px'
  const g = cv.getContext('2d')!, z = zone(p); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) pose(g, teinte(p, x, y), a(p.k, z[y * PX + x]), x * S, y * S, S, o.x + x, o.y + y, estFond(p, x, y))
}
/* Franges, en haut et en bas. */
export function franges(cv: HTMLCanvasElement, cssW: number, h: number, dpr: number, haut = false) {
  cv.width = cssW * dpr; cv.height = h * dpr; cv.style.width = cssW + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d')!; g.scale(dpr, dpr); if (haut) { g.translate(0, h); g.scale(1, -1) }
  g.lineCap = 'round'; const n = Math.round(cssW / 7)
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * cssW / n, l = h * (0.72 + 0.26 * h2(i, 3)), d = (h2(i, 9) - 0.5) * 5; for (const [c, w, o] of [['rgba(0,0,0,.35)', 3.4, 1.2], ['#d8caa8', 2.7, 0], ['rgba(255,250,232,.5)', 0.9, -0.6]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + o, 0); g.quadraticCurveTo(x + o + d * 0.2, l * 0.6, x + o + d, l); g.stroke() } g.fillStyle = '#cbbb96'; g.beginPath(); g.arc(x, 4.6, 2.5, 0, 7); g.fill() }
}
