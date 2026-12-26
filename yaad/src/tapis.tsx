import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DIRE, DU, MOT, THEME, hash } from './lib/data'
import { chanceDire } from './lib/niveau'
import { day, due, enCours, etatDe, get, mot, recall, resteDe, sait, useS, vue, week } from './lib/store'
import { prochainSouv, seance } from './lib/seance'
import { nomEtape } from './lib/prog'
import * as A from './lib/audio'
import { asE } from './accueil'
import { BO, COLS, NC, PAN, PANS, PX, ROWS, coin, dessine, dessinePan, franges, zone, type Aspect } from './rug'
import { B, I, Patch, Sheet, openO, picTheme, s } from './ui'
import { FicheMot, LigneMot } from './mots'

export const dpr = () => Math.min(3, devicePixelRatio || 2)
/* Ce que chaque tache du tapis raconte. */
export function aspects(): Aspect {
  const g = get(), v = vue(), solide = (i: string) => { const c = g.cards[i]; return c ? Math.min(1, Math.log2(1 + c.s) / 5) * (0.55 + 0.45 * recall(c)) : 0 }, so = new Set(g.souv.map(x => x.so))
  return (pan, i) => {
    const id = PAN[pan].ids[i]
    if (pan === 'souvenirs') return { e: so.has(id) ? 'or' : 'trou', f: 1 }
    if (pan === 'dires') { if (g.dits[id]) return { e: 'or', f: 1 }; const p = chanceDire(v.est, DIRE[id]), h = hash('tapis' + id); return { e: h < p * 0.85 ? 'su' : h < p + 0.12 ? 'use' : 'trou', f: 1 } }
    const m = MOT[id], e = etatDe(m); return { e, f: e === 'or' ? solide(id) : 0.4 + 0.6 * v.p(m).r }
  }
}
/* Une image du tapis, à envoyer. */
export async function photo(): Promise<File | null> {
  const W = 1080, L = 900, r = document.createElement('canvas'), f1 = document.createElement('canvas'), f2 = document.createElement('canvas'), H = Math.round(L * ROWS / COLS), c = document.createElement('canvas'), g = c.getContext('2d')!, n = Object.keys(get().cards).length
  dessine(r, L, 1, aspects()); franges(f1, L, 38, 1, true); franges(f2, L, 38, 1); c.width = W; c.height = H + 330; g.fillStyle = '#10231c'; g.fillRect(0, 0, W, c.height); const x = (W - L) / 2
  g.drawImage(f1, x, 62); g.drawImage(r, x, 100, L, H); g.drawImage(f2, x, 100 + H); await document.fonts.load('700 64px HJ').catch(() => {}); g.fillStyle = '#f8ead2'; g.font = '700 64px HJ,Rubik'; g.textAlign = 'center'; g.fillText('Yaad', W / 2, H + 228); g.fillStyle = '#d8caa8'; g.font = '400 32px Rubik'; g.fillText(n ? `${n} mot${s(n)} repris au fil d'or` : 'Mon dari, comme un tapis de famille', W / 2, H + 282)
  const b = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png')); return b && new File([b], 'mon-tapis.png', { type: 'image/png' })
}
export function Tapis() {
  const g = useS(), ref = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [W, setW] = useState(0), [sel, setSel] = useState<string | null>(null), et = enCours(), k = W / COLS, a = useMemo(aspects, [g.cards, g.obs, g.dits, g.souv])
  useLayoutEffect(() => { const f = () => setW(Math.min(480, ref.current!.clientWidth) - 22); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  useEffect(() => { if (W && cv.current) dessine(cv.current, W, dpr(), a) }, [W, a])
  const tap = (e: React.MouseEvent) => { const r = cv.current!.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / k) - BO, y = Math.floor((e.clientY - r.top) / k) - BO; if (x < 0 || y < 0) return; const cx = Math.min(NC - 1, Math.floor(x / (PX + 1))), i = Math.floor(y / (PX + 1)) * NC + cx, p = PANS[i]; if (!p) return; A.sfx('tap'); if (p.k === 'dires') openO({ k: 'dires' }); else if (p.k === 'souvenirs') openO({ k: 'carnet' }); else setSel(p.k) }
  const pan = et && PAN[et.th] ? coin(PANS.indexOf(PAN[et.th])) : null
  return <><div className="metier" ref={ref}><div style={{ height: 'calc(env(safe-area-inset-top) + 92px)' }} />
    {W > 0 && <div className="cadre" style={{ width: W }}><canvas aria-hidden ref={e => { if (e && e.dataset.w !== String(W)) { e.dataset.w = String(W); franges(e, W, 15, dpr(), true) } }} /><div style={{ position: 'relative' }}><canvas ref={cv} onClick={tap} role="img" aria-label="Ton tapis : chaque panneau est un thème" />{pan && <div className="vise" style={{ left: pan.x * k - 2, top: pan.y * k - 2, width: PX * k + 4, height: PX * k + 4 }}><i><I n="play" s={16} /></i></div>}
      <ul style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{PANS.map(p => <li key={p.k}><button onClick={() => (p.k === 'dires' ? openO({ k: 'dires' }) : p.k === 'souvenirs' ? openO({ k: 'carnet' }) : setSel(p.k))}>{p.t}</button></li>)}</ul></div>
      <canvas aria-hidden ref={e => { if (e && e.dataset.w !== String(W)) { e.dataset.w = String(W); franges(e, W, 15, dpr()) } }} /></div>}<div style={{ height: 208 }} /></div>
    <Haut /><Carte />{sel && <FicheTheme k={sel} close={() => setSel(null)} />}</>
}
function Haut() {
  const g = useS(), wk = week(), h = new Date().getHours(), n = Object.keys(g.cards).length
  return <div className="hud"><div><div className="hj" style={{ fontSize: 25 }}>{h >= 5 && h < 11 ? 'Sob bakhair' : 'Salaam'}{g.me && `, ${g.me}`}</div><div className="row" style={{ gap: 12 }}><div className="wk" aria-label={`${wk.filter(w => w.on).length} jours cette semaine`}>{wk.map(w => <i key={w.d} className={`${w.on ? 'on' : ''} ${w.now ? 'now' : ''}`} />)}</div>{n > 0 && <span className="xs num" style={{ marginTop: 8, color: '#d8caa8' }}>{n} mot{s(n)} repris</span>}</div></div><button className="ib" style={{ color: '#f8ead2' }} aria-label="Réglages" onClick={() => openO({ k: 'set' })}><I n="set" s={27} /></button></div>
}
/* La carte du bas : une seule chose à faire à la fois. */
function Carte() {
  const g = useS(), fait = !!g.days[day()], [plus, setPlus] = useState(false), et = enCours(), d = due().length, min = g.rep?.min ?? 10, so = prochainSouv(), dit = g.souv.some(x => day(x.t) === day())
  if (fait && !plus) { const r = so && !dit; return <div className="cta felt col" style={{ gap: 13 }}><div className="row" style={{ gap: 14 }}><Patch pic={r ? 'y18-7' : 'y18-10'} s={62} t /><span className="grow"><b className="hj" style={{ fontSize: 23, display: 'block' }}>C'est fait pour aujourd'hui</b><span className="sub sm">{r ? 'Un souvenir à raconter, pour finir ?' : 'Reviens demain, ou continue si tu as envie.'}</span></span></div><div className="duo"><B v="two sml" onClick={() => setPlus(true)}>Encore un peu</B>{r ? <B v="sml" onClick={() => openO({ k: 'souv', i: so })}>Raconter</B> : <B v="sml" onClick={() => openO({ k: 'dires' })}>Un proverbe</B>}</div></div> }
  if (!et) return <div className="cta felt col" style={{ gap: 12 }}><b className="hj" style={{ fontSize: 24 }}>{d ? 'Des couleurs à raviver' : 'Ton tapis est repris'}</b><span className="sub sm">{d ? `${d} mot${s(d)} commence${d > 1 ? 'nt' : ''} à pâlir.` : 'Rien ne presse. Reviens quand tu veux.'}</span><B onClick={() => openO({ k: 'run', s: seance({ rev: true }) })}>Raviver mes mots</B></div>
  const n = resteDe(et).length, sous = [d ? `${d} à raviver` : '', n ? `${n} mot${s(n)} à voir dans cette étape` : ''].filter(Boolean).join(', ')
  return <div className="cta felt col" style={{ gap: 14 }}><div className="row" style={{ gap: 14 }}><Patch pic={picTheme(et.th)} s={60} t /><span className="grow"><b className="hj" style={{ fontSize: 23, display: 'block', textWrap: 'balance' }}>{nomEtape(asE(et))}</b><span className="sub sm">{sous}</span></span></div><div className="row" style={{ gap: 10 }}><B onClick={() => openO({ k: 'run', s: seance() })}>{fait ? 'Continuer' : 'Séance du jour'}, {min} min</B>{min > 3 && <B v="two" style={{ width: 'auto', padding: '13px 19px', fontSize: 16, whiteSpace: 'nowrap' }} onClick={() => openO({ k: 'run', s: seance({ min: 3 }) })}>3 min</B>}</div></div>
}
/* Un panneau en grand : chaque tache est un mot, on peut le toucher. */
export function FicheTheme({ k, close }: { k: string; close: () => void }) {
  const g = useS(), t = THEME[k], p = PAN[k], cv = useRef<HTMLCanvasElement>(null), L = Math.min(270, innerWidth - 90, innerHeight * 0.34), [m, setM] = useState<string | null>(null), a = useMemo(aspects, [g.cards, g.obs, g.dits, g.souv])
  useEffect(() => { if (cv.current) dessinePan(cv.current, p, L, dpr(), a) }, [a, m])   // eslint-disable-line
  const n = { or: 0, su: 0, perdu: 0, flou: 0 }; for (const x of DU[k]) n[sait(x)]++
  const reste = DU[k].filter(x => !vue().p(x).fait).length, dit = [n.su && `${n.su} que tu as encore`, n.or && `${n.or} repris au fil d'or`, n.perdu && `${n.perdu} à retrouver`, n.flou && `${n.flou} pas encore vérifié${s(n.flou)}`].filter(Boolean).join(', ')
  if (m) return <FicheMot i={m} close={() => setM(null)} />
  return <Sheet close={close} label={t.t}><div className="ctr"><h2 className="hj">{t.t}</h2><div className="fa sub" style={{ fontSize: 19 }}>{t.fa}</div></div>
    <canvas ref={cv} style={{ margin: '0 auto', borderRadius: 7, boxShadow: '0 0 0 5px #10231c,0 10px 22px -6px rgba(0,0,0,.6)', flex: 'none' }} onClick={e => { const r = cv.current!.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / L * PX), y = Math.floor((e.clientY - r.top) / L * PX), i = p.ids[zone(p)[y * PX + x]]; if (i) { A.play('w:' + i); setM(i) } }} />
    <p className="sub ctr sm" style={{ textWrap: 'balance' }}>{dit}.</p>
    {reste > 0 && <B onClick={() => { close(); openO({ k: 'run', s: seance({ th: k }) }) }}>Travailler ce panneau</B>}
    <div>{[...DU[k]].map(x => <LigneMot key={x.i} m={x} go={() => setM(x.i)} />)}</div></Sheet>
}
export { ROWS, mot }
