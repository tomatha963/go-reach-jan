import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { create } from 'zustand'
import { nb, useS } from './lib/store'
import { THEMES, type Mot } from './lib/data'
import type { Seance } from './lib/seance'
import * as A from './lib/audio'
import { I } from './icones'
export { I }

/* ---------- navigation ---------- */
export type Over = { k: 'run'; s: Seance } | { k: 'souv'; i?: string; de?: 'carnet' } | { k: 'test' | 'set' | 'inst' | 'abc' | 'carnet' | 'dires' }
type Ui = { tab: 'tapis' | 'prog' | 'mots' | 'niv'; over: Over | null; toast: string; upd: (() => void) | null }
export const useUi = create<Ui>(() => ({ tab: 'tapis', over: null, toast: '', upd: null }))
let tt = 0
export const toast = (s: string) => { useUi.setState({ toast: s }); clearTimeout(tt); tt = window.setTimeout(() => useUi.setState({ toast: '' }), 3200) }
export const openO = (over: Over) => { A.stop(); useUi.setState({ over }); history.pushState({ o: 1 }, '') }
/* Passe d'un écran à l'autre sans toucher à l'historique : le geste de retour ramène toujours au tapis. */
export const vers = (over: Over) => { A.stop(); useUi.setState({ over }) }
export const closeO = () => { if (history.state?.o) history.back(); else useUi.setState({ over: null }) }
addEventListener('popstate', () => { A.stop(); useUi.setState({ over: null }) })

/* ---------- points de feston, dessinés en 9 morceaux ---------- */
export function stitches() {
  const mk = (c: string, sh: string) => {
    const L = 132, one = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${sh}" stroke-width="4.6" transform="translate(.6 1.8)"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="3.7"/>`
    let s = ''
    for (const t of [11, 33]) { const p = 44 + t; s += one(p, 3, p, 14) + one(p, L - 3, p, L - 14) + one(3, p, 14, p) + one(L - 3, p, L - 14, p) }
    for (const [cx, cy, a0] of [[44, 44, 180], [L - 44, 44, 270], [L - 44, L - 44, 0], [44, L - 44, 90]]) for (const d of [14, 45, 76]) { const a = (a0 + d) * Math.PI / 180, r = 41, q = 30; s += one(+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1), +(cx + q * Math.cos(a)).toFixed(1), +(cy + q * Math.sin(a)).toFixed(1)) }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="132" height="132" viewBox="0 0 132 132" fill="none" stroke-linecap="round">${s}</svg>`)}")`
  }
  const r = document.documentElement.style, k = 'rgba(16,34,24,.32)'
  r.setProperty('--st-def', mk('#1d7a63', k)); r.setProperty('--st-saf', mk('#eebb5c', k)); r.setProperty('--st-ivo', mk('#f6ecd3', k)); r.setProperty('--st-noy', mk('#4a5a45', k))
}

/* ---------- briques ---------- */
type BP = ButtonHTMLAttributes<HTMLButtonElement> & { v?: string }
export const B = ({ v = '', className = '', onClick, ...p }: BP) => <button className={`b ${v} ${className}`} onClick={e => { A.sfx('tap'); onClick?.(e) }} {...p} />
export const Patch = ({ pic, s, t, style, children }: { pic: string; s?: number; t?: boolean; style?: CSSProperties; children?: ReactNode }) => <span className="pt" style={{ width: s, height: s, ...style }}><img src={`./p/${t ? 't/' : ''}${pic}.webp`} alt="" loading={t ? 'lazy' : 'eager'} decoding="async" />{children}</span>
/* Écusson vierge de chaque thème : 1 grenade, 2 indigo, 3 safran, 4 turquoise, 5 écru, 6 vert, 7 lapis, 8 noyer, 9 terracotta, 10 prune, 11 gris, 12 bordeaux. */
const VIERGE: Record<string, number> = { famille: 3, maison: 6, cuisine: 4, gouts: 1, marche: 9, corps: 10, sante: 4, coeur: 2, gens: 8, habits: 12, temps: 7, nature: 6, animaux: 9, ville: 11, ecole: 2, travail: 6, fetes: 12, enfance: 10, verbes: 7, qualites: 9, petits: 4, monde: 10, moi: 3 }
/* L'image d'un mot : sa broderie, sa couleur, ou le mot lui-même brodé sur un écusson. */
/* Largeur réelle du mot le plus long, pour qu'il ne morde jamais sur la couture. */
const lus = new Map<string, number>(); let regle: CanvasRenderingContext2D | null = null
function large(w: string, fa: boolean) {
  const deja = lus.get(w); if (deja) return deja
  regle ??= document.createElement('canvas').getContext('2d'); if (!regle) return 3
  regle.font = `700 100px ${fa ? 'Vazir' : 'Rubik'}, sans-serif`
  const v = Math.max(1, ...w.split(/\s+/).map(x => regle!.measureText(x).width / 100)); if (document.fonts?.check(regle.font, w)) lus.set(w, v); return v
}
export function PatchMot({ m, s = 120, t, muet }: { m: Mot; s?: number; t?: boolean; muet?: boolean }) {
  if (m.p?.[0] === 'c') return <Patch pic="ub-5" s={s} t={t}><span className="teinte" style={{ backgroundColor: m.p.slice(1) }} /></Patch>
  if (m.p) return <Patch pic={m.p} s={s} t={t} />
  const n = VIERGE[m.th] ?? 5, w0 = m.fa || m.tr, fa = /[\u0600-\u06ff]/.test(w0), w = /\u200c/.test(w0) && large(w0, fa) > 2.7 ? w0.replace(/\u200c/g, ' ') : w0, lig = w.split(/\s+/).length
  return <Patch pic={`ub-${n}`} s={s} t={t}>{!muet && <span className={`brode ${n === 3 || n === 5 || n === 11 ? 'sombre' : ''}`} style={{ fontSize: s * Math.min(0.34, 0.68 / large(w, fa), 0.5 / lig), ...(fa ? {} : { fontFamily: 'Rubik', direction: 'ltr' as const, lineHeight: 1.15 }) }}>{w}</span>}</Patch>
}
/* Le dari, selon l'écriture choisie. */
/* Un trait d'union ne doit jamais couper un mot en fin de ligne. */
export const J = (t: string) => t.replace(/-/g, '-\u2060')
export function Dari({ x, small }: { x: { fa: string; tr: string }; small?: boolean }) {
  const sc = useS(s => s.script), long = x.tr.length > 17, L = <div className={`tr ${long ? 'long' : ''}`} style={small ? { fontSize: 22 } : undefined}>{J(x.tr)}</div>
  if (sc === 'latin' || !x.fa) return <div className="col ctr" style={{ alignItems: 'center' }}>{L}{x.fa && !small && <div className="fa fa2" lang="fa-AF">{x.fa}</div>}</div>
  return <div className="col ctr" style={{ alignItems: 'center' }}><div className="tr fa" lang="fa-AF" style={{ fontSize: small ? 26 : x.fa.length > 24 ? 28 : undefined }}>{x.fa}</div>{sc === 'both' && <div className={small ? 'sub' : 'fr'} style={{ marginTop: 2 }}>{J(x.tr)}</div>}</div>
}
export function Say({ k, who, s = 64, pale, auto, c, muet }: { k: string; who?: A.Who; s?: number; pale?: boolean; auto?: boolean; c?: string; muet?: () => void }) {
  const [on, go] = useState(false), f = async () => { go(true); if (!(await A.play(k, who))) muet?.(); go(false) }
  useEffect(() => { if (auto) { const t = setTimeout(f, 260); return () => clearTimeout(t) } }, [k])   // eslint-disable-line
  if (!A.aSon(k)) return null
  return <button className={`rd ${pale ? 'pale' : ''}`} style={{ width: s, height: s, ...(c ? { ['--c' as string]: c } : {}) }} aria-label="Écouter" onClick={e => { e.stopPropagation(); f() }}><I n="son" s={s * 0.46} w={on ? 2.8 : 2} /></button>
}
export const Slow = ({ k }: { k: string }) => !A.aSon(k) ? null : <button className="rd pale s" aria-label="Écouter lentement" onClick={() => A.play(k, undefined, 0.68)}><I n="lent" s={26} /></button>
export function Sheet({ close, children, label }: { close: () => void; children: ReactNode; label: string }) {
  const y = useRef(0), el = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', f); return () => { removeEventListener('keydown', f); A.stop() } }, [])  // eslint-disable-line
  return <><div className="dim0" onClick={close} /><div className="sheet" ref={el} role="dialog" aria-label={label}><div style={{ padding: '2px 0 6px', touchAction: 'none' }} onPointerDown={e => { y.current = e.clientY; (e.target as Element).setPointerCapture(e.pointerId) }} onPointerMove={e => { if (y.current && el.current) el.current.style.transform = `translateY(${Math.max(0, e.clientY - y.current)}px)` }} onPointerUp={e => { const d = e.clientY - y.current; y.current = 0; if (d > 90) close(); else if (el.current) el.current.style.transform = '' }}><div className="grip" /></div><div className="in">{children}</div></div></>
}
export const Tgl = ({ on, set, label, sub }: { on: boolean; set: (v: boolean) => void; label: string; sub?: string }) => <button className="li" style={{ minHeight: 60 }} role="switch" aria-checked={on} onClick={() => { set(!on); A.sfx('tap') }}><span className="grow"><span className="b6">{label}</span>{sub && <span className="sub sm" style={{ display: 'block' }}>{sub}</span>}</span><span className={`sw ${on ? 'on' : ''}`} /></button>
export const Seg = <V extends string>({ v, set, o }: { v: V; set: (v: V) => void; o: [V, string][] }) => <div className="seg" role="radiogroup">{o.map(([k, l]) => <button key={k} role="radio" aria-checked={k === v} className={k === v ? 'on' : ''} onClick={() => { set(k); A.sfx('tap') }}>{l}</button>)}</div>
export const Head = ({ t, right, back = closeO }: { t: string; right?: ReactNode; back?: () => void }) => <div className="bar" style={{ paddingBottom: 10 }}><button className="ib" aria-label="Retour" onClick={back}><I n="back" /></button><h2 className="hj grow">{t}</h2>{right}</div>
/* Un fil d'or qui avance. */
export const Fil = ({ k, gros, sous, label }: { k: number; gros?: boolean; sous?: number; label?: string }) => <div className={`fil ${gros ? 'gros' : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(k * 100)} aria-valuemin={0} aria-valuemax={100}>{sous !== undefined && <i className="dessous pale" style={{ width: `${sous * 100}%` }} />}<i style={{ width: `${k * 100}%` }} /></div>
export const s = (n: number) => (n > 1 ? 's' : '')
export const N = (t: string) => nb(t)
export const picTheme = (k: string) => THEMES.find(t => t.k === k)?.p ?? 'y18-10'

/* Comment se lisent les lettres latines de l'app. */
export const Lettres = () => <div className="note" style={{ textAlign: 'left' }}><b>Nos lettres latines.</b> <b>aa</b> se dit â long (maadar), <b>u</b> se dit ou (khub), <b>sh</b> se dit ch (shab), <b>ch</b> se dit tch (chaai), <b>j</b> se dit dj (jaan), <b>kh</b> comme la jota espagnole, <b>gh</b> et <b>q</b> au fond de la gorge.</div>

/* ---------- micro ---------- */
export function useMic() {
  const [st, setSt] = useState<'idle' | 'wait' | 'live' | 'work'>('idle'), ref = useRef<HTMLButtonElement>(null), ab = useRef<AbortController | null>(null), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; ab.current?.abort('annule') } }, [])
  const go = async (o: { max?: number; hush?: number; wait?: number } = {}): Promise<A.Rec | null | 'refus'> => {
    if (st === 'live') { ab.current?.abort('fini'); return null }
    if (st !== 'idle') return null
    if (!A.micOk()) return 'refus'
    const c = ab.current = new AbortController(); setSt('wait')
    try { const r = await A.record({ ...o, signal: c.signal, live: () => alive.current && setSt('live'), level: v => ref.current?.style.setProperty('--v', v.toFixed(2)) }); if (alive.current) setSt('idle'); return r } catch { if (alive.current) setSt('idle'); return 'refus' }
  }
  return { st, ref, go, cancel: () => ab.current?.abort('annule') }
}
export const Mic = ({ m, onClick, s }: { m: ReturnType<typeof useMic>; onClick: () => void; s?: number }) => <button ref={m.ref} className={`rd mic ${m.st === 'live' ? 'live' : ''}`} style={s ? { width: s, height: s } : undefined} aria-label={m.st === 'live' ? 'Arrêter' : 'Parler'} onClick={onClick}>{m.st === 'live' && <span className="halo" />}<I n={m.st === 'live' ? 'stop' : 'mic'} s={s ? s * 0.42 : 48} /></button>
export const Wave = ({ b, l, onPlay }: { b: AudioBuffer | null; l: string; onPlay: () => void }) => <button className="wv felt none" style={{ ['--w' as string]: 'var(--w1)' }} onClick={onPlay}><span className="rd s" style={{ width: 44, height: 44 }}><I n="play" s={21} /></span><span className="b6 sm" style={{ minWidth: 48 }}>{l}</span><span className="bars">{b && A.wave(b).map((v, i) => <i key={i} style={{ height: `${8 + v * 92}%` }} />)}</span></button>
/* Partage un texte court ; à défaut, le copie. */
export async function envoie(text: string, title = 'Yaad') { try { if (navigator.share) await navigator.share({ title, text }); else { await navigator.clipboard.writeText(text); toast('Texte copié') } } catch { /* partage annulé */ } }
