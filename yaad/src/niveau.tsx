import { useState } from 'react'
import { THEMES } from './lib/data'
import { NIVEAUX } from './lib/niveau'
import { useS, vue } from './lib/store'
import { B, Fil, I, Patch, Sheet, s, toast } from './ui'
import { Jauges, Marches, constat, nouveauTest } from './accueil'
import { FicheTheme, photo } from './tapis'
import { donne } from './lib/sac'

/* Deux courbes : compris et retrouvé, au fil des séances. */
function Courbe({ l }: { l: { t: number; c: number; r: number }[] }) {
  const W = 320, H = 128, x0 = l[0].t, x1 = Math.max(l[l.length - 1].t, x0 + 1), haut = Math.min(728, Math.ceil((Math.max(...l.map(p => p.c)) + 40) / 100) * 100), X = (t: number) => 34 + (t - x0) / (x1 - x0) * (W - 44), Y = (n: number) => H - 20 - n / haut * (H - 32), d = (k: 'c' | 'r') => l.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join(''), j = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), f = l[l.length - 1]
  return <figure style={{ margin: 0 }}><svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block', overflow: 'visible' }} role="img" aria-label={`Compris : de ${l[0].c} à ${f.c} mots. Retrouvés seule : de ${l[0].r} à ${f.r} mots.`}>{[0, haut / 2, haut].map(n => <g key={n}><line x1={34} x2={W - 10} y1={Y(n)} y2={Y(n)} stroke="var(--line)" strokeDasharray="3 4" /><text x={28} y={Y(n) + 4} textAnchor="end" fontSize="10.500" fill="var(--ink2)">{n}</text></g>)}<path d={d('c')} fill="none" stroke="var(--w1)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /><path d={d('r')} fill="none" stroke="var(--saf)" strokeWidth="3.500" strokeLinejoin="round" strokeLinecap="round" />{(['c', 'r'] as const).map(k => <circle key={k} cx={X(f.t)} cy={Y(f[k])} r="4.500" fill={k === 'c' ? 'var(--w1)' : 'var(--saf)'} stroke="var(--felt)" strokeWidth="2" />)}<text x={34} y={H - 3} fontSize="10.500" fill="var(--ink2)">{j(x0)}</text><text x={W - 10} y={H - 3} fontSize="10.500" textAnchor="end" fill="var(--ink2)">{j(f.t)}</text></svg>
    <figcaption className="row sm" style={{ gap: 16, marginTop: 8 }}><span className="row" style={{ gap: 6 }}><i style={{ width: 16, height: 4, borderRadius: 2, background: 'var(--w1)' }} />Compris</span><span className="row" style={{ gap: 6 }}><i style={{ width: 16, height: 4, borderRadius: 2, background: 'var(--saf)' }} />Retrouvés seule</span></figcaption></figure>
}
export function Niveau() {
  const g = useS(), b = vue().bil, nv = NIVEAUX[b.lv], [c1, c2] = constat(b), [th, setTh] = useState<string | null>(null), [aide, setAide] = useState(false), [img, setImg] = useState<File | null>(null), n = Object.keys(g.cards).length, vieux = g.depuis && Date.now() - g.depuis > 21 * 864e5
  const L = THEMES.map(t => ({ t, c: b.th[t.k].c / t.n, r: b.th[t.k].r / t.n })).sort((x, y) => x.r - y.r)
  return <div className="view wool"><div className="scroll col g16"><div className="row" style={{ alignItems: 'flex-end' }}><div className="grow"><div className="sub">Ton niveau</div><h1 className="hj" style={{ fontSize: 38, marginTop: 3 }}>{nv.t}</h1></div><Marches lv={b.lv} /></div><p>{nv.d}</p>
    <div className="felt" style={{ padding: '20px 20px 18px' }}><Jauges b={b} /></div>
    <div><b className="b6">{c1}</b><p className="sub" style={{ marginTop: 3, textWrap: 'pretty' }}>{c2}</p></div>
    {g.niv.length > 1 && <div className="felt none" style={{ padding: '18px 16px 15px' }}><b className="b6" style={{ display: 'block', marginBottom: 12 }}>{n ? `${n} mot${s(n)} repris depuis le début` : 'Depuis le début'}</b><Courbe l={g.niv} /></div>}
    {vieux && <div className="note"><b>Ça fait plus de trois semaines.</b> Un petit test de vingt questions dira où tu en es vraiment.</div>}
    <B v={vieux ? '' : 'two'} onClick={nouveauTest}>Refaire le point</B>
    <h2 className="hj" style={{ marginTop: 6 }}>Panneau par panneau</h2><p className="sub sm" style={{ marginTop: -9 }}>Du plus usé au plus solide. En vert ce que tu comprends, en or ce que tu retrouves seule.</p>
    <div>{L.map(({ t, c, r }) => <button key={t.k} className="li" onClick={() => setTh(t.k)}><Patch pic={t.p} t s={54} /><span className="grow"><b className="b6" style={{ display: 'block', marginBottom: 7 }}>{t.t}</b><Fil k={r} sous={c} label={t.t} /></span><I n="go" /></button>)}</div>
    <B v="two" onClick={async () => { const f = img ?? await photo(); if (!f) return; if (await donne(f, 'Mon tapis')) setImg(null); else { setImg(f); toast('L\'image est prête. Touche encore une fois.') } }}>Envoyer une image de mon tapis</B><button className="lk" style={{ alignSelf: 'center' }} onClick={() => setAide(true)}>Comment c'est calculé ?</button></div>
    {th && <FicheTheme k={th} close={() => setTh(null)} />}
    {aide && <Sheet close={() => setAide(false)} label="Comment c'est calculé"><h2 className="hj">Comment c'est calculé ?</h2><p>L'app contient 728 mots, rangés du plus courant au plus rare. Tes réponses disent jusqu'où tu vas, à l'oreille d'un côté, de mémoire de l'autre. Le reste est déduit.</p><p>C'est donc une estimation, pas un examen, et elle ne vaut que pour ces 728 mots. Elle devient plus juste à chaque mot vérifié.</p><p>« Repris » veut dire réappris ici. L'app te le redemande juste avant qu'il pâlisse.</p><B v="two" onClick={() => setAide(false)}>D'accord</B></Sheet>}</div>
}
