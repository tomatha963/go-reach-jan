import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MOT, THEME, type Theme } from './lib/data'
import { NIVEAUX, SUITE, question, type Bilan, type Q, type Rep } from './lib/niveau'
import { BUTS, PARTIES, duree, enMots, nomEtape, seances } from './lib/prog'
import { T, ajuste, get, mot, point, set, useS, vue, type Et, type Test as Tst } from './lib/store'
import { seance } from './lib/seance'
import { pack } from './lib/code'
import * as A from './lib/audio'
import { B, Fil, I, Lettres, N, Patch, Seg, closeO, openO, picTheme, s, toast } from './ui'
import { Dit, Expression, Lire, Oreille, PhraseSens } from './exos'
import { COLS, ROWS, apparait, dessine, franges } from './rug'
import { aspects } from './tapis'
import { Restaurer, alone, isIOS } from './reglages'

/* ---------- installation ---------- */
export function Installer({ go }: { go?: () => void }) {
  /* La progression voyage dans l'adresse : l'app installée a son propre stockage, elle la relit au premier lancement. */
  useEffect(() => { if ((get().on || get().rep) && !alone()) pack().then(c => history.replaceState(history.state, '', '#r=' + c)).catch(() => {}) }, [])
  const Pas = ({ i, t, s, ic }: { i: number; t: string; s?: string; ic: string }) => <div className="row" style={{ gap: 15, alignItems: 'flex-start' }}><span className="rd s"><span className="hj" style={{ fontSize: 25 }}>{i}</span></span><div className="grow" style={{ paddingTop: 3 }}><b className="b6" style={{ fontSize: 17.5 }}>{t}</b>{s && <div className="sub sm" style={{ textWrap: 'pretty' }}>{N(s)}</div>}</div><span style={{ color: 'var(--pri)', paddingTop: 9 }}><I n={ic} s={27} /></span></div>
  return <div className="over wool"><div className="scroll col" style={{ gap: 20, paddingTop: 'calc(env(safe-area-inset-top) + 34px)' }}><div className="row" style={{ gap: 18 }}><img src="./i/icon-192.png" alt="" style={{ width: 92, borderRadius: 21, boxShadow: '0 8px 18px -5px rgba(16,40,30,.6)' }} /><h1 className="hj grow" style={{ fontSize: 33 }}>Mets-la d'abord sur ton iPhone</h1></div>
    <p style={{ textWrap: 'pretty' }}>{get().on ? 'Ta progression est dans ce lien. Une fois installée, l\'app la retrouve toute seule.' : 'Une vraie icône, plein écran, et ça marche sans réseau. Fais-le avant le test, pour que tes réponses restent au bon endroit.'}</p>
    <div className="col felt" style={{ padding: '22px 20px', gap: 20 }}><Pas i={1} t="Touche Partager" s="Le carré avec la flèche. Sur les iPhone récents, il se cache dans le menu ··· en bas." ic="part" /><Pas i={2} t="Sur l'écran d'accueil" s="Fais défiler la liste pour le trouver." ic="plus" /><Pas i={3} t="Ajouter" s="Laisse « Ouvrir comme app web » activé." ic="ok" /></div>
    <div className="note"><b>Tu ne vois pas cette option ?</b> Ouvre d'abord la page dans Safari, avec l'icône en forme de boussole.</div></div>
    <div className="foot"><button className="lk" style={{ alignSelf: 'center' }} onClick={go ?? closeO}>{go ? 'Continuer ici pour l\'instant' : 'Revenir'}</button></div></div>
}

/* ---------- premières questions ---------- */
const DARI = [['Je le parle', 'Il me manque des mots par-ci par-là', 'y18-3'], ['Je comprends, mais ça ne sort plus', 'J\'entends, je suis, et je réponds en français', 'y18-2'], ['Il me reste des bribes', 'Des mots de la maison, des bouts de phrases', 'y18-6'], ['Presque plus rien', 'Je repars de loin', 'y18-12']]
const LIRE = [['Oui, sans problème', 'y18-4'], ['Un peu, lettre par lettre', 'y18-5'], ['Non', 'ub-5']]
const MIN = [[3, 'Trois minutes', 'Une petite révision et trois mots'], [6, 'Six minutes', 'Le temps d\'un thé'], [10, 'Dix minutes', 'Le bon rythme pour avancer'], [15, 'Quinze minutes', 'Pour aller vite']] as const
export function Bienvenue() {
  const [n, setN] = useState(0), [r, setR] = useState<Rep>({ dari: -1, lire: -1, buts: [], min: 0 }), [rest, setRest] = useState(false), me = useS(s => s.me), box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollTo(0, 0) }, [n])
  const va = (x: Partial<Rep>, d = 260) => { A.sfx('tap'); setR({ ...r, ...x }); setTimeout(() => setN(k => k + 1), d) }
  const pars = () => { set({ rep: r, script: r.lire > 0 ? 'both' : 'latin', test: { suite: SUITE(r.lire), n: 0, obs: [], vus: [], q: null, t: Date.now(), but: 'debut' } }) }
  if (n === 0) return <div className="over nuit"><img src="./s/reprise.webp" alt="" className="sc0" style={{ objectPosition: '50% 42%' }} /><div className="sc1" /><div className="col" style={{ position: 'relative', marginTop: 'auto', padding: '0 24px', gap: 14 }}><h1 className="hj" style={{ fontSize: 58, lineHeight: 0.96 }}>Yaad</h1><p style={{ fontSize: 18, lineHeight: 1.45, textWrap: 'pretty' }}>{me ? `${me} jan, ` : ''}yaad veut dire mémoire. Ton dari est comme un vieux tapis de famille : usé par endroits, troué à d'autres, mais toujours là. On va le repriser, au fil d'or.</p></div><div className="foot" style={{ position: 'relative', paddingTop: 22 }}><B onClick={() => setN(1)}>Commencer</B><button className="lk" style={{ alignSelf: 'center' }} onClick={() => setRest(true)}>J'ai déjà une progression</button></div>{rest && <Restaurer close={() => setRest(false)} />}</div>
  const H = ({ t, sub }: { t: string; sub?: string }) => <div className="col" style={{ gap: 7, marginBottom: 4 }}><h1 className="hj" style={{ fontSize: 32 }}>{t}</h1>{sub && <p className="sub">{sub}</p>}</div>
  const C = ({ on, go, pic, t, sub }: { on: boolean; go: () => void; pic: string; t: string; sub?: string }) => <button className={`choix felt none ${on ? 'on' : ''}`} aria-pressed={on} onClick={go}><Patch pic={pic} s={54} t /><span className="grow"><b className="b6" style={{ fontSize: 17, display: 'block', lineHeight: 1.25 }}>{t}</b>{sub && <span className="sub sm">{sub}</span>}</span></button>
  return <div className="over wool"><div className="bar"><button className="ib" aria-label="Retour" onClick={() => setN(n - 1)}><I n="back" /></button><div style={{ flex: 1, padding: '0 14px 0 4px' }}><Fil k={n / 5} label="Questions" /></div></div>
    <div className="scroll col" ref={box} key={n} style={{ gap: 13, paddingTop: 12, animation: 'slide .3s cubic-bezier(.2,.8,.25,1)' }}>
      {n === 1 && <><H t="Aujourd'hui, ton dari, c'est plutôt…" />{DARI.map(([t, sub, p], i) => <C key={t} on={r.dari === i} go={() => va({ dari: i })} pic={p} t={t} sub={sub} />)}</>}
      {n === 2 && <><H t="Tu sais lire l'écriture dari ?" sub="Ce n'est pas obligatoire. Tout est aussi écrit en lettres latines." />{LIRE.map(([t, p], i) => <C key={t} on={r.lire === 2 - i} go={() => va({ lire: 2 - i })} pic={p} t={t} />)}<Lettres /></>}
      {n === 3 && <><H t="Qu'est-ce que tu veux retrouver ?" sub="Choisis tout ce qui te parle." />{BUTS.map(b => <C key={b.k} on={r.buts.includes(b.k)} go={() => { A.sfx('tap'); setR({ ...r, buts: r.buts.includes(b.k) ? r.buts.filter(x => x !== b.k) : [...r.buts, b.k] }) }} pic={b.p} t={b.t} sub={b.s} />)}</>}
      {n === 4 && <><H t="Combien de temps par jour ?" sub="Tu pourras changer quand tu veux." />{MIN.map(([m, t, sub]) => <C key={m} on={r.min === m} go={() => va({ min: m })} pic={m === 3 ? 'y18-6' : m === 6 ? 'ux-10' : m === 10 ? 'y18-10' : 'y18-9'} t={t} sub={sub} />)}</>}
      {n === 5 && <div className="col" style={{ alignItems: 'center', gap: 18, margin: 'auto 0', textAlign: 'center' }}><Patch pic="y18-12" s={150} /><h1 className="hj">On regarde ce qui est resté</h1><p style={{ textWrap: 'balance' }}>{SUITE(r.lire).length} questions, environ cinq minutes. Elles s'adaptent à tes réponses.</p>{!A.has('m:p:f1') && <div className="note" style={{ textAlign: 'left' }}><b>Les voix arrivent bientôt.</b> En attendant, les mots s'affichent au lieu d'être dits. Fais le test plus tard si tu peux : il sera plus juste à l'oreille.</div>}<div className="note" style={{ textAlign: 'left' }}><b>« Je ne sais plus » est une bonne réponse.</b> Elle me dit où repriser. Si tu devines au hasard, ton programme sera moins juste.</div></div>}
    </div>
    <div className="foot">{n === 3 && <B disabled={!r.buts.length} onClick={() => setN(4)}>Continuer</B>}{n === 5 && <B onClick={pars}>C'est parti</B>}</div></div>
}

/* ---------- le test ---------- */
const EPR: Record<Q['t'], [string, string, string]> = {
  ore: ['À l\'oreille', 'Tu entends un mot. Choisis ce qu\'il veut dire.', 'y18-2'], dit: ['De mémoire', 'Tu vois le français. Cherche le mot, dis-le, puis dis-moi franchement si tu l\'avais.', 'y18-3'],
  phr: ['Des phrases entières', 'Comme à table, sans ralentir.', 'ux-10'], exp: ['Les expressions', 'Celles qu\'on entend chez les anciens.', 'y18-5'], lit: ['La lecture', 'Quelques mots à déchiffrer.', 'y18-4'],
}
export function Test({ fin }: { fin: () => void }) {
  const t = useS(s => s.test), [intro, setIntro] = useState<Q['t'] | null>(() => { const x = get().test; return x && !x.suite.slice(0, x.n).includes(x.suite[x.n]) ? x.suite[x.n] : null }), prep = useRef(false)
  /* La question suivante se calcule d'après toutes les réponses déjà données. */
  useEffect(() => { const x = get().test; if (!x || x.q || x.n >= x.suite.length || prep.current) return; prep.current = true; const g = get(), v = new Set([...x.vus, ...(x.but === 'point' ? Object.keys(g.cards) : [])]); set({ test: { ...x, q: question(x.suite[x.n], [...g.obs, ...x.obs], g.rep!, v, Math.random, x.t) } }); prep.current = false }, [t])
  if (!t) return null
  const suite = (o: Tst['obs']) => {
    const x = get().test!, n = x.n + 1, y: Tst = { ...x, n, obs: [...x.obs, ...o], vus: [...x.vus, x.q!.i], q: null }; A.stop()
    if (n >= y.suite.length) { conclut(y); fin(); return }
    if (!y.suite.slice(0, n).includes(y.suite[n])) setIntro(y.suite[n]); set({ test: y })
  }
  const o = (k: 'c' | 'r' | 'a' | 'p' | 'l', x: number) => ({ k, i: t.q!.i, x, t: Date.now() }), q = t.q
  if (intro) { const [a, b, p] = EPR[intro]; return <div className="over wool"><div className="stage" style={{ justifyContent: 'center', gap: 18 }}><Patch pic={p} s={150} /><h1 className="hj ctr">{a}</h1><p className="ctr" style={{ maxWidth: 300, textWrap: 'balance' }}>{b}</p></div><div className="foot"><B onClick={() => setIntro(null)}>Continuer</B></div></div> }
  return <div className="over wool"><div className="bar"><button className="ib" aria-label="Arrêter pour l'instant" onClick={() => { if (t.but === 'point') { set({ test: null }); closeO() } else toast('Tes réponses sont gardées. Tu peux fermer l\'app et reprendre ici.') }}><I n="x" /></button><div style={{ flex: 1, padding: '0 4px' }}><Fil k={t.n / t.suite.length} label="Avancée du test" /></div><span className="sub sm num" style={{ width: 46, textAlign: 'right', paddingRight: 8 }}>{t.n + 1}/{t.suite.length}</span></div>
    {q && <div key={t.n} className="view">{q.t === 'ore' ? <Oreille {...q} fin={x => suite([o('c', x)])} /> : q.t === 'dit' ? <Dit i={q.i} fin={(x, ah) => suite(x === 1 ? [o('r', 1)] : [o('r', x), o('a', ah)])} /> : q.t === 'phr' ? <PhraseSens {...q} fin={x => suite([o('p', x)])} /> : q.t === 'exp' ? <Expression {...q} test fin={x => suite([o('p', x)])} /> : <Lire {...q} fin={x => suite([o('l', x)])} />}</div>}</div>
}
function conclut(x: Tst) {
  const g = get(), l = x.obs.filter(o => o.k === 'l'), lec = l.length ? Math.max(0, (l.reduce((a, o) => a + o.x, 0) / l.length - 0.2) / 0.8) : g.lec, vieux = new Set(x.obs.filter(o => o.k === 'r').map(o => o.i))
  set({ obs: [...g.obs.filter(o => !(vieux.has(o.i) && (o.k === 'r' || o.k === 'a'))), ...x.obs], depuis: x.t, lec, test: null, ...(x.but === 'debut' && l.length && lec !== null && lec < 0.35 ? { script: 'latin' as const } : {}) })
  ajuste(x.but === 'point'); point()
}
export const nouveauTest = () => { const g = get(); set({ test: { suite: SUITE(g.rep?.lire ?? 0, true), n: 0, obs: [], vus: g.obs.filter(o => Date.now() - o.t < 40 * 864e5).map(o => o.i), q: null, t: Date.now(), but: 'point' } }); openO({ k: 'test' }) }

/* ---------- le résultat ---------- */
export const Marches = ({ lv }: { lv: number }) => <div className="marches" role="img" aria-label={`Palier ${lv + 1} sur 6`}>{NIVEAUX.map((_, i) => <i key={i} className={`${i <= lv ? 'on' : ''} ${i === lv ? 'ici' : ''}`} style={{ height: 12 + i * 6.6 }} />)}</div>
const arr = (n: number) => (n < 60 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10)
export const Jauges = ({ b }: { b: Bilan }) => <div className="col" style={{ gap: 15 }}>{([['Tu comprends', b.c, b.cb], ['Tu retrouves seule', b.r, b.rb]] as const).map(([t, n, f]) => <div key={t} className="col" style={{ gap: 6 }}><div className="row" style={{ alignItems: 'baseline' }}><span className="b6 grow">{t}</span><span className="hj num" style={{ fontSize: 27 }}>{arr(n)}</span><span className="sub sm">mots</span></div><Fil gros k={n / 728} label={t} /><span className="xs sub">Sans doute entre {f[0]} et {f[1]}, sur 728</span></div>)}</div>
export function constat(b: Bilan): [string, string] {
  const c = b.c / 728, r = b.r / 728, d = c - r
  if (d > 0.16) return ['Ton oreille a mieux gardé que ta bouche.', 'C\'est très courant quand on a grandi avec une langue : les mots sont là, ils ne sortent plus tout seuls. On va surtout travailler ça.']
  if (c > 0.75) return ['Ce que tu comprends, tu sais aussi le dire.', 'Il reste des mots précis à récupérer. Le programme commence directement par eux.']
  if (c < 0.3) return ['Il y a beaucoup à reprendre.', 'Mais une langue entendue enfant revient souvent plus vite qu\'une langue nouvelle. On commence par les mots de tous les jours.']
  return ['Ta base tient.', 'Ce que tu comprends et ce que tu dis avancent ensemble. On comble les trous, du plus courant au plus rare.']
}
export const forces = (b: Bilan) => { const l = Object.entries(b.th).map(([k, x]) => ({ k, r: (x.r * 0.6 + x.c * 0.4) / x.n })).sort((a, z) => z.r - a.r); return { haut: l.slice(0, 2).map(x => THEME[x.k]), bas: l.slice(-2).reverse().map(x => THEME[x.k]) } }

export function Resultat({ fin, point: pt }: { fin: (seance: boolean) => void; point?: boolean }) {
  const [n, setN] = useState(0), [k, setK] = useState(0), ref = useRef<HTMLCanvasElement>(null), b = useMemo(() => vue().bil, []), hist = get().niv, avant = pt ? hist[hist.length - 2] : undefined, H = Math.max(280, Math.min(innerHeight - 316, 590)), L = Math.min(Math.min(480, innerWidth) - 44, H * COLS / ROWS)
  useLayoutEffect(() => { if (n || !ref.current) return; const d = Math.min(3, devicePixelRatio || 2), a = aspects(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) { dessine(ref.current, L, d, a); setK(1); return } let bat = 0; return apparait(ref.current, L, d, a, 4600, () => A.sfx('fin'), x => { setK(x); if (x * 24 > bat) { bat++; if (bat % 2) A.sfx('beat') } }) }, [n])  // eslint-disable-line
  const F = ({ haut }: { haut?: boolean }) => <canvas aria-hidden ref={e => { if (e && !e.dataset.f) { e.dataset.f = '1'; franges(e, L, 14, Math.min(3, devicePixelRatio || 2), haut) } }} style={{ display: 'block' }} />
  const e = Math.min(1, k * 1.04)
  if (n === 0) return <div className="over nuit"><div className="col" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingTop: 'env(safe-area-inset-top)' }}><div><F haut /><canvas ref={ref} style={{ display: 'block' }} /><F /></div><div className="ctr"><div className="hj cpt num">{arr(b.c * e)}</div><p style={{ color: '#d8caa8', marginTop: 5 }}>mots que tu comprends encore, sur 728</p></div></div><div className="foot" style={{ opacity: k >= 1 ? 1 : 0, transition: 'opacity .4s' }}><B disabled={k < 1} onClick={() => setN(1)}>Voir mon niveau</B></div></div>
  const nv = NIVEAUX[b.lv], [c1, c2] = constat(b), f = forces(b), liste = (l: Theme[]) => l.map(t => t.t[0].toLowerCase() + t.t.slice(1)).join(', ')
  if (n === 1) return <div className="over wool"><div className="scroll col" style={{ gap: 18, paddingTop: 'calc(env(safe-area-inset-top) + 26px)' }}><div className="row" style={{ alignItems: 'flex-end' }}><div className="grow"><div className="sub">Ton niveau aujourd'hui</div><h1 className="hj" style={{ fontSize: 40, marginTop: 4 }}>{nv.t}</h1></div><Marches lv={b.lv} /></div><p>{nv.d}</p>
    {avant && <div className="note"><b>{b.r > avant.r + 12 ? `Environ ${arr(b.r - avant.r)} mots de plus que la dernière fois.` : 'C\'est stable depuis la dernière fois.'}</b> Tu en étais à {arr(avant.r)} mots retrouvés seule.</div>}
    <div className="felt" style={{ padding: '20px 20px 18px' }}><Jauges b={b} /></div><div><b className="b6">{c1}</b><p className="sub" style={{ marginTop: 3, textWrap: 'pretty' }}>{c2}</p></div>
    <div className="col gr" style={{ gap: 5 }}><div><b className="b6">Le plus solide :</b> {liste(f.haut)}</div><div><b className="b6">Le plus usé :</b> {liste(f.bas)}</div>{get().lec !== null && <div><b className="b6">Lecture :</b> {get().lec! > 0.7 ? 'tu déchiffres bien' : get().lec! > 0.3 ? 'tu déchiffres une partie des lettres' : 'à reprendre avec l\'alphabet'}</div>}</div><p className="xs sub" style={{ textWrap: 'pretty' }}>C'est une estimation, d'après {get().obs.filter(o => o.k !== 'a').length} réponses et 728 mots choisis pour l'app. Elle s'affine à chaque séance.</p></div>
    <div className="foot"><B onClick={() => setN(2)}>Voir mon programme</B></div></div>
  return <Depart fin={fin} refait={pt} />
}
export function Depart({ fin, refait }: { fin: (seance: boolean) => void; refait?: boolean }) {
  const g = useS(), v = vue(), L = g.prog.filter(e => !e.t), min = g.rep?.min ?? 10, par = [0, 1, 2].map(q => L.filter(e => e.part === q)), q0 = L[0]?.part ?? 0, court = par[q0].length < 3 && q0 < 2 && par.slice(q0 + 1).some(l => l.length), q1 = court ? [1, 2].find(q => q > q0 && par[q].length)! : q0, ici = par[q1], n = seances(ici.reduce((a, e) => a + duree(asE(e), v.p), 0), min), nom = (q: number) => PARTIES[q].t.toLowerCase(), suite = [1, 2].filter(q => q > q1 && par[q].length)
  return <div className="over wool"><div className="scroll col" style={{ gap: 15, paddingTop: 'calc(env(safe-area-inset-top) + 26px)' }}><h1 className="hj">{refait ? 'Ton programme, mis à jour' : 'Ton programme'}</h1>
    <p style={{ textWrap: 'pretty' }}>{ici.length ? <>{court ? <>Il ne reste presque rien dans <b className="b6">{nom(q0)}</b>. On enchaîne avec </> : 'On commence par '}<b className="b6">{nom(q1)}</b> : {ici.length} étape{s(ici.length)}, environ {enMots(n)} à {min} minutes par jour.{!court && q0 > 0 ? ' Tu as déjà ce qui vient avant.' : ''}</> : 'Ton tapis est presque entier. On garde les couleurs vives.'}</p>
    <Seg v={String(min)} set={x => set({ rep: { ...g.rep!, min: +x } })} o={[['3', '3 min'], ['6', '6 min'], ['10', '10 min'], ['15', '15 min']]} />
    <div className="col" style={{ gap: 11 }}>{L.slice(0, 4).map((e, i) => <div key={e.id} className={`et felt ${i ? 'none' : ''}`} style={i ? { opacity: 1 - i * 0.13 } : { padding: '15px 16px 15px 14px' }}><Patch pic={picTheme(e.th)} s={56} t /><span className="grow"><b className="b6" style={{ fontSize: 17.5, display: 'block' }}>{nomEtape(asE(e))}</b><span className="sub sm">{i ? resume(e) : `${e.ws.length} mots. ${pourquoi(e)}`}</span></span></div>)}</div>
    {L.length > 4 && <p className="sub sm">Et ainsi de suite{suite.length ? `, jusqu'à ${suite.map(nom).join(' et ')}` : ''}. Tout le détail est dans l'onglet Programme.</p>}
    <div className="note">Il s'ajuste tout seul. Un mot que tu as encore disparaît de la liste, un mot qui glisse y revient.</div></div>
    <div className="foot"><B onClick={() => { set({ on: true }); fin(true) }}>{refait ? 'Commencer une séance' : 'Commencer la première séance'}</B><button className="lk" style={{ alignSelf: 'center' }} onClick={() => { set({ on: true }); fin(false) }}>Plus tard</button></div></div>
}
export const asE = (e: Et) => ({ ...e, perdu: 0, passif: 0, pq: '' })
/* Pourquoi cette étape est là, en une phrase. */
export function pourquoi(e: Et): string {
  const g = get(), v = vue(), l = e.ws.map(w => v.p(mot(w))), n = l.length || 1, r = l.reduce((a, x) => a + x.r, 0) / n, c = l.reduce((a, x) => a + x.c, 0) / n, but = BUTS.find(b => g.rep?.buts.includes(b.k) && b.th.includes(e.th))
  const etat = c - r > 0.3 ? 'Tu les comprends, il faut les faire ressortir.' : r > 0.6 ? 'Il n\'en manque que quelques-uns.' : c < 0.35 ? 'Presque tout est à reprendre.' : 'Une partie est encore là.'
  return N(but ? `Tu l'as demandé. ${etat}` : etat)
}
/* Ce que l'étape contient, en quelques mots. */
export function resume(e: Et): string {
  const v = vue(), l = e.ws.map(w => v.p(mot(w))), n = l.length, su = Math.round(l.reduce((a, x) => a + x.r, 0)), c = l.reduce((a, x) => a + x.c, 0) / (n || 1)
  return n < 3 ? `${n} mot${s(n)} à vérifier` : su >= Math.max(1, n * 0.22) ? `${n} mots, dont ${su} que tu as sans doute encore` : c > 0.55 ? `${n} mots, compris pour la plupart` : `${n} mots à reprendre`
}
export const lance = () => openO({ k: 'run', s: seance() })
export { MOT, T, isIOS }
