import { useEffect, useRef, useState } from 'react'
import { MOT } from './lib/data'
import { NIVEAUX } from './lib/niveau'
import { enCours, get, mot, vue, type Et } from './lib/store'
import { seance, suite, type Pas, type Seance } from './lib/seance'
import { cloture, memo, note as noteM, type Fait } from './lib/cloture'
import { nomEtape } from './lib/prog'
import * as A from './lib/audio'
import type { Grade } from 'ts-fsrs'
import { B, Fil, I, N, Patch, closeO, s as pl, toast, useUi, vers } from './ui'
import { Dit, Expression, Lire, Oreille, Paires, PhraseSens, Rap, Retrouve, Souvenir, Trou, Tuiles } from './exos'
import { PAN, PX, dessinePan, zone, type Aspect } from './rug'
import { aspects, dpr } from './tapis'
import { asE } from './accueil'

type FinP = Fait & { pan: string | null; avant: { e: string; f: number }[]; nom: string | null }

export function Run({ s }: { s: Seance }) {
  const M = useRef(memo())
  const resout = (L: Pas[], i: number) => { const m = M.current; while (L[i]?.t === 'suite') L = [...L.slice(0, i), ...suite(s, m.tri, m.ah, ++m.fois), ...L.slice(i + 1)]; return L }
  const [q, setQ] = useState(() => resout(s.pas, 0)), [i, setI] = useState(0), [fin, setFin] = useState<FinP | null>(null), garde = useRef(false), haut = useRef(0), st = q[i]
  useEffect(() => { A.warm(q.flatMap(p => ('i' in p && MOT[p.i] ? ['w:' + p.i] : []))) }, [])  // eslint-disable-line
  const sauve = (): FinP | null => {
    if (garde.current) return null; garde.current = true
    const m = M.current, neufs = [...m.neuf].filter(w => m.bon.has(w)), gardes = Object.keys(m.tri).filter(w => m.tri[w] === 1), c: Record<string, number> = {}
    for (const w of neufs.length ? neufs : gardes.length ? gardes : Object.keys(m.res)) { const t = mot(w).th; if (PAN[t]) c[t] = (c[t] ?? 0) + 1 }
    const pan = Object.keys(c).sort((a, b) => c[b] - c[a])[0] ?? null, a = aspects(), avant = pan ? PAN[pan].ids.map((_, k) => a(pan, k)) : [], et: Et | undefined = s.et ? get().prog.find(e => e.id === s.et) : undefined, f = cloture(s, m)
    return f && { ...f, pan, avant, nom: f.etape && et ? nomEtape(asE(et)) : null }
  }
  const suivant = (r?: { requeue?: boolean }) => {
    A.stop(); let L = q; const m = M.current
    if (r?.requeue) { const id = st.t + ('i' in st ? st.i : ''); m.encore[id] = (m.encore[id] ?? 0) + 1; if (m.encore[id] < 3) { L = [...q]; L.splice(Math.min(L.length, i + 4), 0, st) } }
    L = resout(L, i + 1); if (L !== q) setQ(L)
    if (i + 1 >= L.length) { const f = sauve(); if (f) setFin(f); else closeO() } else setI(i + 1)
  }
  const note = (w: string, g: Grade) => noteM(M.current, w, g)
  const bye = useRef(sauve); bye.current = sauve; useEffect(() => () => { bye.current() }, [])   // un retour par balayage garde aussi la séance
  const quitte = () => { const f = sauve(); closeO(); if (f) { const n = f.neufs.length + f.gardes.length + f.revus; toast(n ? `C'est gardé : ${n} mot${pl(n)}` : 'C\'est gardé') } }
  if (fin) return <Fin f={fin} s={s} />
  if (!st) return <div className="over wool"><div className="stage" style={{ justifyContent: 'center', gap: 16 }}><Patch pic="ux-10" s={150} /><p className="fr">Rien à raviver pour l'instant.</p></div><div className="foot"><B onClick={closeO}>Revenir au tapis</B></div></div>
  if (import.meta.env.MODE !== 'production') (window as unknown as { __pas: Pas }).__pas = st
  const k = haut.current = Math.max(haut.current, Math.min(0.97, i / Math.max(q.length, q.some(p => p.t === 'suite') ? s.prevu : 0))), m = M.current
  return <div className="over wool"><div className="bar"><button className="ib" aria-label="Arrêter la séance" onClick={quitte}><I n="x" /></button><div style={{ flex: 1, padding: '0 16px 0 4px' }}><Fil k={k} label="Avancée de la séance" /></div></div>
    <div className="view" key={i}>{(() => {
      switch (st.t) {
        case 'dit': return <Dit i={st.i} fin={(x, ah) => { m.tri[st.i] = x; m.ah[st.i] = ah; m.obs.push({ k: 'r', i: st.i, x }); if (x < 1) m.obs.push({ k: 'a', i: st.i, x: ah }); suivant() }} />
        case 'ret': return <Retrouve i={st.i} neuf={m.tri[st.i] === undefined ? vue().p(mot(st.i)).c < 0.45 : m.ah[st.i] === 0} fin={h => { m.neuf.add(st.i); m.aide[st.i] = h; suivant() }} />
        case 'rap': return <Rap i={st.i} rev={!!st.rev} fin={g => { note(st.i, g); suivant({ requeue: g === 1 }) }} />
        case 'ore': return <Oreille i={st.i} o={st.o} img={st.img} fin={x => { note(st.i, x ? 3 : 1); suivant({ requeue: !x }) }} />
        case 'trou': return <Trou {...st} fin={x => { if (m.res[st.i] || get().cards[st.i] || m.neuf.has(st.i)) note(st.i, x ? 3 : 1); suivant({ requeue: !x }) }} />
        case 'tui': return <Tuiles p={st.p} fin={() => suivant()} />
        case 'phr': return <PhraseSens i={st.i} o={st.o} fin={x => suivant({ requeue: !x })} />
        case 'pai': return <Paires ws={st.ws} fin={() => suivant()} />
        case 'lit': return <Lire i={st.i} o={st.o} fin={() => suivant()} />
        case 'dire': return <Expression i={st.i} o={st.o} fin={() => { m.dits.push(st.i); suivant() }} />
        case 'souv': return <Souvenir i={st.i} fin={g => { m.souv = g; suivant() }} />
        default: return null
      }
    })()}</div></div>
}

/* La fin : les nouveaux nœuds se posent, un par un. */
function Fin({ f, s }: { f: FinP; s: Seance }) {
  const cv = useRef<HTMLCanvasElement>(null), L = Math.min(238, innerHeight * 0.28), p = f.pan ? PAN[f.pan] : null, n = f.neufs.length, et = enCours()
  useEffect(() => {
    if (!p || !cv.current) return; const c = cv.current, d = dpr(), ap = aspects(), av: Aspect = (_, i) => f.avant[i] as ReturnType<Aspect>, z = zone(p), change = p.ids.map((_, i) => i).filter(i => f.avant[i].e !== ap(p.k, i).e || Math.abs(f.avant[i].f - ap(p.k, i).f) > 0.12)
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { dessinePan(c, p, L, d, ap); return }
    dessinePan(c, p, L, d, av); const cel: number[] = []; for (const w of change) for (let k = 0; k < PX * PX; k++) if (z[k] === w) cel.push(k); if (!cel.length) return
    const S = Math.max(2, Math.round(L / PX * d)), plein = document.createElement('canvas'), g = c.getContext('2d')!; dessinePan(plein, p, L, d, ap); let k = 0, id = 0, t0 = 0, vieux = -1, mort = false; const ms = Math.min(3200, 700 + cel.length * 26)
    const pas = (t: number) => { if (mort) return; t0 ||= t; const v = Math.min(1, (t - t0) / ms), jq = Math.floor(v * cel.length); for (; k < jq; k++) { const x = cel[k] % PX, y = Math.floor(cel[k] / PX); g.drawImage(plein, x * S, y * S, S, S, x * S, y * S, S, S); if (z[cel[k]] !== vieux) { vieux = z[cel[k]]; A.sfx('beat') } } if (v < 1) id = requestAnimationFrame(pas); else A.sfx('fin') }
    const to = setTimeout(() => { id = requestAnimationFrame(pas) }, 450); return () => { mort = true; clearTimeout(to); cancelAnimationFrame(id) }
  }, [])  // eslint-disable-line
  return <div className="over wool"><div className="stage" style={{ gap: 17, paddingTop: 'calc(env(safe-area-inset-top) + 30px)' }}>{p ? <canvas ref={cv} style={{ borderRadius: 7, boxShadow: '0 0 0 6px #10231c,0 12px 26px -6px rgba(0,0,0,.6)', margin: '8px 0 4px', flex: 'none' }} aria-label={`Le panneau ${p.t}`} role="img" /> : <Patch pic="y18-10" s={150} />}
    <h1 className="hj ctr">{n ? `${n} mot${pl(n)} repris` : f.gardes.length ? 'Tu en avais gardé beaucoup' : 'Couleurs ravivées'}</h1>
    <div className="col ctr" style={{ gap: 7, textWrap: 'balance' }}>{f.gardes.length > 0 && <p>{f.gardes.length} {f.gardes.length > 1 ? 'étaient encore là. Je les retire du programme.' : 'était encore là. Je le retire du programme.'}</p>}{f.revus > 0 && <p className="sub">{f.revus} mot{pl(f.revus)} ravivé{pl(f.revus)}.</p>}{f.nom && <p><b className="b6">Étape terminée :</b> {f.nom}.{et ? ` Ensuite, ${nomEtape(asE(et)).replace(/^./, x => x.toLowerCase())}.` : ''}</p>}{f.palier !== null && <p><b className="b6" style={{ color: 'var(--saf2)' }}>Nouveau palier : {NIVEAUX[f.palier].t}.</b></p>}</div>
    {n > 0 && <div className="row wrap" style={{ justifyContent: 'center', gap: 8 }}>{f.neufs.map(w => <button key={w} className="chip" onClick={() => A.play('w:' + w)}><i className="kn or" style={{ width: 12, height: 12 }} />{mot(w).tr}<span className="sub" style={{ fontWeight: 400 }}>{N(mot(w).fr.split(/[,;]/)[0].toLowerCase())}</span></button>)}</div>}</div>
    <div className="foot"><B onClick={() => { useUi.setState({ tab: 'tapis' }); closeO() }}>Revenir au tapis</B>{!s.rev && <button className="lk" style={{ alignSelf: 'center' }} onClick={() => vers({ k: 'run', s: seance({ min: 3, ...(s.th && !s.et ? { th: s.th } : {}) }) })}>Encore trois minutes</button>}</div></div>
}
