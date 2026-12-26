/* Ce qu'une séance change : mémoire, preuves, programme, niveau. Le même calcul sert à l'écran et aux essais. */
import type { Grade } from 'ts-fsrs'
import type { Obs } from './niveau'
import type { Seance } from './seance'
import { ajuste, day, get, marque, point, preuve, review, set, vue } from './store'

export type Memo = { res: Record<string, Grade>; rate: Set<string>; bon: Set<string>; neuf: Set<string>; aide: Record<string, number>; tri: Record<string, number>; ah: Record<string, number>; obs: Omit<Obs, 't'>[]; dits: string[]; encore: Record<string, number>; fois: number; souv: boolean }
export const memo = (): Memo => ({ res: {}, rate: new Set(), bon: new Set(), neuf: new Set(), aide: {}, tri: {}, ah: {}, obs: [], dits: [], encore: {}, fois: 0, souv: false })
/* Une réponse sur un mot. Pour un mot en révision, la plus mauvaise réponse l'emporte. */
export function note(m: Memo, w: string, g: Grade) {
  if (g === 1) m.rate.add(w); else m.bon.add(w)
  if (m.neuf.has(w)) return
  m.res[w] = (g === 1 || m.res[w] === 1 ? 1 : Math.min(m.res[w] ?? 4, g)) as Grade
}
export type Fait = { neufs: string[]; gardes: string[]; revus: number; dits: number; souv: boolean; etape: string | null; palier: number | null }
export function cloture(s: Seance, m: Memo): Fait | null {
  /* Un mot repris n'entre en mémoire que s'il a été retrouvé au moins une fois ensuite.
     Un mot qu'elle comprenait encore se réinstalle plus vite : son premier rappel est plus lointain. */
  for (const w of m.neuf) if (m.bon.has(w)) { const passif = m.ah[w] === 1 || (m.aide[w] ?? 3) < 3; m.res[w] = passif ? (m.rate.has(w) ? 3 : 4) : m.rate.has(w) ? 2 : 3 }
  const neufs = [...m.neuf].filter(w => m.bon.has(w)), gardes = Object.keys(m.tri).filter(w => m.tri[w] === 1), revus = Object.keys(m.res).filter(w => !m.neuf.has(w)).length, n = Object.keys(m.res).length + gardes.length + m.dits.length
  if (!n && !m.obs.length && !m.souv) return null
  const lv = vue().bil.lv, et = s.et ? get().prog.find(e => e.id === s.et) : undefined
  review(m.res); if (m.obs.length) preuve(m.obs); if (m.dits.length) { const d = { ...get().dits }; for (const x of m.dits) d[x] = Date.now(); set({ dits: d }) }
  if (et && !et.v) set({ prog: get().prog.map(e => (e.id === et.id ? { ...e, v: 1 as const } : e)) })
  ajuste(); marque(Math.max(1, n)); point(); const ap = vue().bil.lv, fini = s.et ? get().prog.find(e => e.id === s.et) : undefined
  return { neufs, gardes, revus, dits: m.dits.length, souv: m.souv, etape: s.et && (!fini || (fini.t && day(fini.t) === day())) ? et?.id ?? null : null, palier: ap > lv ? ap : null }
}
