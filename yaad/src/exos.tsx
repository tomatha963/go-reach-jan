/* Les exercices, partagés entre le test de départ et les séances. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Grade } from 'ts-fsrs'
import { AVEC, DIRE, MOT, PHRASE, PHRASES, SOUV, mix, type Mot } from './lib/data'
import { get, mot, set, useS } from './lib/store'
import { putSnd } from './lib/db'
import * as A from './lib/audio'
import { B, Dari, I, J, Mic, N, Patch, PatchMot, Say, Slow, Wave, toast, useMic } from './ui'

const W = (i: string) => 'w:' + i, P = (i: string) => 'p:' + i
export const Bas = ({ good, children, go, l = 'Continuer' }: { good?: boolean; children: ReactNode; go: () => void; l?: string }) => <div className={`fb ${good ? 'good' : ''}`}><div>{children}</div><B v={good ? 'ok' : ''} onClick={go}>{l}</B></div>
/* Le rappel du bon mot, après une erreur ou un trou. */
const Vrai = ({ m }: { m: Mot }) => <div className="row" style={{ gap: 14 }}><PatchMot m={m} s={66} /><div className="grow"><b className="b6" style={{ fontSize: 21, lineHeight: 1.2, display: 'block' }}>{m.tr}</b><span className="sub">{N(m.fr)}</span></div><Say k={W(m.i)} s={52} auto /></div>
const attend = () => { const t = useRef(0); useEffect(() => () => clearTimeout(t.current), []); return (f: () => void, ms: number) => { t.current = window.setTimeout(f, ms) } }

/* Un double toucher sur « Vérifier » ne doit pas noter la réponse à la place de la personne. */
const useVerrou = () => { const t = useRef(0); return { arme: () => { t.current = performance.now() }, si: (f: () => void) => () => { if (performance.now() - t.current > 380) f() } } }

/* Écouter, puis choisir le sens. */
export function Oreille({ i, o, img, fin }: { i: string; o: string[]; img: boolean; fin: (x: 0 | 1) => void }) {
  const m = mot(i), [p, setP] = useState<string | null>(null), [muet, setMuet] = useState(!A.aSon(W(i))), dans = attend(), ok = p === i
  const tap = (k: string) => { if (p) return; setP(k); A.stop(); if (k === i) { A.sfx('ok'); dans(() => fin(1), 1050) } else A.sfx('no') }
  const cl = (k: string) => (p ? (k === i ? 'good' : k === p ? 'bad' : 'dim') : '')
  return <><div className="stage" style={{ gap: 12 }}><div className="ask">{muet ? 'Que veut dire ce mot ?' : 'Qu\'est-ce que tu entends ?'}</div><div className="row" style={{ gap: 16, minHeight: 84 }}>{p || muet ? <Dari x={m} small={!muet} /> : <><Say k={W(i)} auto s={78} muet={() => setMuet(true)} /><Slow k={W(i)} /></>}</div>
    {img ? <div className="opts">{o.map(k => <button key={k} className={`op ${cl(k)}`} onClick={() => tap(k)}><Patch pic={MOT[k].p!} style={{ width: 'min(37vw,17.500vh,150px)' }} /><span>{N(MOT[k].fr)}</span></button>)}</div>
      : <div className="col" style={{ width: '100%', margin: 'auto', gap: 12 }}>{o.map(k => <button key={k} className={`opt felt none ${cl(k)}`} onClick={() => tap(k)}>{N(MOT[k].fr)}</button>)}</div>}</div>
    {p && !ok ? <Bas go={() => fin(0)}><Vrai m={m} /></Bas> : <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center', visibility: p ? 'hidden' : undefined }} onClick={() => tap('?')}>Je ne sais plus</button></div>}</>
}

const Devant = ({ m, q }: { m: Mot; q: string }) => <><div className="ask">{q}</div>{m.p ? <PatchMot m={m} s={Math.min(178, innerHeight * 0.215)} /> : <div style={{ height: innerHeight * 0.06 }} />}<div className="tr" style={{ fontSize: m.fr.length > 26 ? 25 : 31 }}>{N(m.fr)}</div></>
const Dos = ({ m, plus }: { m: Mot; plus?: boolean }) => { const ph = AVEC[m.i]?.[0]; return <><PatchMot m={m} s={Math.min(150, innerHeight * 0.18)} /><Dari x={m} /><div className="fr sub" style={{ fontSize: 18 }}>{N(m.fr)}</div><div className="row" style={{ gap: 14, padding: '4px 0' }}><Slow k={W(m.i)} /><Say k={W(m.i)} auto s={70} /></div>{m.n && <div className="note">{N(m.n)}</div>}{plus && ph && <button className="ph felt none" onClick={() => A.play(P(ph.i))}>{A.aSon(P(ph.i)) && <span className="rd s" style={{ width: 42, height: 42 }}><I n="son" s={20} /></span>}<span className="grow"><b className="b6" style={{ display: 'block', lineHeight: 1.3 }}>{J(ph.tr)}</b><span className="sub sm">{N(ph.fr)}</span></span></button>}</> }

/* Retrouver un mot de mémoire, puis vérifier soi-même. x : 1 su, 0.5 presque, 0 oublié ; ah : reconnu en le revoyant. */
export function Dit({ i, fin }: { i: string; fin: (x: number, ah: 0 | 1) => void }) {
  const m = mot(i), v = useVerrou(), [r, setR0] = useState<null | 'oui' | 'bout' | 'non'>(null), setR = (x: 'oui' | 'bout' | 'non') => { v.arme(); setR0(x) }
  if (!r) return <><div className="stage" style={{ gap: 16 }}><Devant m={m} q="Comment on dit, en dari ?" /><p className="sub ctr" style={{ margin: 'auto 0', textWrap: 'balance' }}>Dis-le à voix haute. On vérifie juste après.</p></div>
    <div className="foot"><B onClick={() => setR('oui')}>Je l'ai</B><B v="two sml" onClick={() => setR('bout')}>Sur le bout de la langue</B><button className="lk" style={{ alignSelf: 'center' }} onClick={() => setR('non')}>Oublié</button></div></>
  return <><div className="stage" style={{ gap: 13 }}><div className="ask">{r === 'oui' ? 'C\'était ça ?' : 'Le voilà'}</div><Dos m={m} /></div>
    <div className="foot">{r === 'oui' ? <div className="duo"><B v="two" onClick={v.si(() => fin(0.5, 1))}>Pas tout à fait</B><B onClick={v.si(() => { A.sfx('ok'); fin(1, 1) })}>C'était ça</B></div>
      : <div className="duo"><B v="two" onClick={v.si(() => fin(0, 0))}>Ça ne me dit rien</B><B onClick={v.si(() => { A.sfx('pair'); fin(r === 'bout' ? 0.5 : 0, 1) })}>Ah oui !</B></div>}</div></>
}

/* Le même, dans une séance : trois réponses qui règlent le prochain rappel. */
export function Rap({ i, rev, fin }: { i: string; rev?: boolean; fin: (g: Grade) => void }) {
  const m = mot(i), k = useVerrou(), [v, setV] = useState(false), [aide, setAide] = useState(false)
  if (!v) return <><div className="stage" style={{ gap: 16 }}><Devant m={m} q={rev ? 'Tu l\'as encore ?' : 'Dis-le en dari'} /><p className="sub ctr" style={{ margin: 'auto 0' }}>À voix haute, puis vérifie.</p></div>
    <div className="foot"><B onClick={() => { k.arme(); setV(true) }}>Vérifier</B>{A.aSon(W(i)) ? <button className="lk" style={{ alignSelf: 'center' }} onClick={() => { setAide(true); A.amorce(W(i)) }}>{aide ? 'Réécouter le début' : 'Un indice'}</button> : <button className="lk" style={{ alignSelf: 'center' }} onClick={() => setAide(true)}>{aide ? `Ça commence par « ${debut(m.tr)} »` : 'Un indice'}</button>}</div></>
  return <><div className="stage" style={{ gap: 13 }}><div className="ask">Tu l'avais ?</div><Dos m={m} /></div>
    <div className="foot"><div className="rate"><B v="two" onClick={k.si(() => fin(1))}>Oublié</B><B v="two" onClick={k.si(() => { A.sfx('pair'); fin(2) })}>De justesse</B><B v="ok" onClick={k.si(() => { A.sfx('ok'); fin(aide ? 2 : 3) })}>Je l'avais</B></div></div></>
}

/* Retrouver avec des indices qui montent : le début du son, la première syllabe, puis le mot. */
const debut = (tr: string) => { const m = tr.match(/^[^aeiou]*(?:aa|ai|au|a|e|i|o|u)/i); return m && m[0].length < tr.length ? m[0] : tr.slice(0, 1) }
export function Retrouve({ i, neuf, fin }: { i: string; neuf: boolean; fin: (aides: number) => void }) {
  const m = mot(i), k = useVerrou(), son = A.aSon(W(i)), [h, setH] = useState(neuf ? 3 : 0), [dit, setDit] = useState(false), vu = h === 3 || dit
  const indice = () => { const n = h === 0 && !son ? 2 : h + 1; setH(n); if (n === 3) k.arme(); if (n === 1) A.amorce(W(i)); else A.stop() }
  if (!vu) return <><div className="stage" style={{ gap: 16 }}><Devant m={m} q="Il est là, quelque part. Cherche-le." />
    <div className="col" style={{ margin: 'auto 0', alignItems: 'center', gap: 14, minHeight: 96 }}>{h > 0 && son && <button className="chip" style={{ minHeight: 46, fontSize: 16 }} onClick={() => A.amorce(W(i))}><I n="son" s={20} />Ça commence comme ça</button>}{h > 1 && <div className="tr" style={{ letterSpacing: '.04em' }}>{debut(m.tr)}<span style={{ color: 'var(--line)' }}>{[...m.tr.slice(debut(m.tr).length)].map(c => (c === ' ' ? ' ' : c === '-' ? '-' : '·')).join('')}</span></div>}</div></div>
    <div className="foot"><div className="duo"><B v="two" onClick={indice}>{h > 1 ? 'Montre-moi' : 'Un indice'}</B><B onClick={() => { k.arme(); setDit(true); A.stop() }}>Je l'ai</B></div></div></>
  return <><div className="stage" style={{ gap: 13 }}><div className="ask">{neuf ? 'On le reprend depuis le début' : dit ? 'C\'était ça ?' : 'Le voilà. Répète-le deux fois.'}</div><Dos m={m} plus /></div>
    <div className="foot">{dit ? <div className="duo"><B v="two" onClick={k.si(() => fin(3))}>Pas tout à fait</B><B onClick={k.si(() => { A.sfx('ok'); fin(h) })}>C'était ça</B></div> : <B onClick={k.si(() => fin(3))}>Je l'ai répété</B>}</div></>
}

/* Une phrase entendue, son sens. */
export function PhraseSens({ i, o, fin }: { i: string; o: string[]; fin: (x: 0 | 1) => void }) {
  const x = PHRASE[i], [p, setP] = useState<string | null>(null), [muet, setMuet] = useState(!A.aSon(P(i))), dans = attend(), ok = p === i
  const tap = (k: string) => { if (p) return; setP(k); A.stop(); if (k === i) { A.sfx('ok'); dans(() => fin(1), 1500) } else A.sfx('no') }
  return <><div className="stage" style={{ gap: 14 }}><div className="ask">Que dit cette phrase ?</div><div className="row" style={{ gap: 16, minHeight: 92 }}>{p || muet ? <Dari x={x} small /> : <><Say k={P(i)} auto s={78} muet={() => setMuet(true)} /><Slow k={P(i)} /></>}</div>
    <div className="col" style={{ width: '100%', margin: 'auto', gap: 12 }}>{o.map(k => <button key={k} className={`opt felt none ${p ? (k === i ? 'good' : k === p ? 'bad' : 'dim') : ''}`} onClick={() => tap(k)}>{N(PHRASE[k].fr)}</button>)}</div></div>
    {p && !ok ? <Bas go={() => fin(0)}><div className="row"><div className="grow"><b className="b6" style={{ fontSize: 18 }}>{J(x.tr)}</b><div className="sub">{N(x.fr)}</div></div><Say k={P(i)} s={52} auto /></div></Bas> : <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center', visibility: p ? 'hidden' : undefined }} onClick={() => tap('?')}>Je ne comprends pas</button></div>}</>
}

/* Un proverbe ou une expression. */
export function Expression({ i, o, test, fin }: { i: string; o: string[]; test?: boolean; fin: (x: 0 | 1) => void }) {
  const x = DIRE[i], [p, setP] = useState<string | null>(null), prov = i[0] === 'p'
  const tap = (k: string) => { if (p) return; setP(k); A.sfx(k === i ? 'ok' : 'no') }
  if (p) return <><div className="stage" style={{ gap: 16, justifyContent: 'center' }}><Patch pic="y18-5" s={118} /><Dari x={x} /><div className="bul felt col" style={{ gap: 9 }}><div><span className="sub sm">Mot à mot</span><div>{N(x.mot)}</div></div><div><span className="sub sm">Ça veut dire</span><div className="b6">{N(x.fr)}</div></div></div><Say k={P(i)} s={62} /></div><div className="foot"><B v={p === i ? 'ok' : ''} onClick={() => fin(p === i ? 1 : 0)}>Continuer</B></div></>
  return <><div className="stage" style={{ gap: 14 }}><div className="ask">{prov ? 'Un proverbe. Qu\'est-ce qu\'il veut dire ?' : 'Une expression. Ça veut dire quoi ?'}</div>{A.aSon(P(i)) && <div className="row" style={{ gap: 16, minHeight: 84 }}><Say k={P(i)} auto s={78} /><Slow k={P(i)} /></div>}<Dari x={x} small />
    <div className="col" style={{ width: '100%', margin: 'auto', gap: 12 }}>{o.map(k => <button key={k} className="opt felt none" onClick={() => tap(k)}>{N(DIRE[k].fr)}</button>)}</div></div>
    <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center' }} onClick={() => tap('?')}>{test ? 'Je ne sais plus' : 'Montre-moi'}</button></div></>
}

/* Lire un mot écrit en dari. */
export function Lire({ i, o, fin }: { i: string; o: string[]; fin: (x: 0 | 1) => void }) {
  const m = mot(i), [p, setP] = useState<string | null>(null), dans = attend()
  const tap = (k: string) => { if (p) return; setP(k); A.play(W(i)); if (k === i) { A.sfx('ok'); dans(() => fin(1), 1500) } else A.sfx('no') }
  return <><div className="stage" style={{ gap: 14 }}><div className="ask">Lis ce mot</div><div className="felt saf" style={{ ['--c' as string]: 'var(--ind)', color: '#fff5df', padding: '16px 34px 26px', margin: '6px 0', minWidth: 210 }}><div className="fa ctr" style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.5 }}>{m.fa}</div></div>
    <div className="opts" style={{ gap: 12 }}>{o.map(k => <button key={k} className={`opt felt none ${p ? (k === i ? 'good' : k === p ? 'bad' : 'dim') : ''}`} style={{ justifyContent: 'center', fontSize: 18 }} onClick={() => tap(k)}>{MOT[k].tr}</button>)}</div></div>
    {p && p !== i ? <Bas go={() => fin(0)}><Vrai m={m} /></Bas> : <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center', visibility: p ? 'hidden' : undefined }} onClick={() => tap('?')}>Je n'arrive pas à lire</button></div>}</>
}

/* La phrase à trou. */
export function Trou({ p: pid, i, o, at, n, fin }: { p: string; i: string; o: string[]; at: number; n: number; fin: (x: 0 | 1) => void }) {
  const x = PHRASE[pid], [p, setP] = useState<string | null>(null), dans = attend(), sc = useS(s => s.script), tok = x.tr.split(' ')
  const tap = (k: string) => { if (p) return; setP(k); A.sfx(k === i ? 'ok' : 'no'); setTimeout(() => A.play(P(pid)), 350); if (k === i) dans(() => fin(1), 900 + (A.aSon(P(pid)) ? A.ms(P(pid)) : 700)) }
  return <><div className="stage" style={{ gap: 16 }}><div className="ask">Complète la phrase</div><div className="fr" style={{ fontSize: 21 }}>{N(x.fr)}</div>
    <div className="tr long" style={{ margin: 'auto 0', lineHeight: 1.6 }}>{J(tok.slice(0, at).join(' '))} {p ? <span style={{ color: p === i ? 'var(--ok)' : 'var(--no)' }}>{J(tok.slice(at, at + n).join(' '))}</span> : <span style={{ display: 'inline-block', width: 92, borderBottom: '3px dashed var(--saf)', height: 26, margin: '0 4px', verticalAlign: 'baseline' }} />} {J(tok.slice(at + n).join(' '))}</div>
    <div className="col" style={{ width: '100%', gap: 11, marginBottom: 'auto' }}>{o.map(k => <button key={k} className={`opt felt none ${p ? (k === i ? 'good' : k === p ? 'bad' : 'dim') : ''}`} style={{ justifyContent: 'center', fontSize: 19 }} onClick={() => tap(k)}>{sc === 'fa' ? <span className="fa" style={{ fontSize: 23 }}>{MOT[k].fa}</span> : MOT[k].tr}</button>)}</div></div>
    {p && p !== i ? <Bas go={() => fin(0)}><b className="b6">{MOT[i].tr}</b>, {N(MOT[i].fr.toLowerCase())}.<div style={{ marginTop: 4 }}>{J(x.tr)}</div></Bas> : <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center', visibility: p ? 'hidden' : undefined }} onClick={() => tap('?')}>Je ne sais plus</button></div>}</>
}

/* Remettre la phrase dans l'ordre. */
const net = (t: string) => t.replace(/[?!,؟،.]/g, '').trim()
export function Tuiles({ p, fin }: { p: string; fin: (x: 0 | 1) => void }) {
  const x = PHRASE[p], fa = useS(s => s.script) === 'fa', src = (y: { tr: string; fa: string }) => (fa ? y.fa : y.tr.toLowerCase()).split(/\s+/).map(net).filter(Boolean), good = useMemo(() => src(x), [])  // eslint-disable-line
  const bag = useMemo(() => { const e = mix([...new Set(PHRASES.filter(y => y.th === x.th && y.i !== p).flatMap(src))].filter(w => !good.includes(w))).slice(0, good.length > 4 ? 1 : 2); return mix([...good, ...e].map((w, id) => ({ w, id }))) }, [])  // eslint-disable-line
  const [on, setOn] = useState<number[]>([]), [r, setR] = useState<null | boolean>(null), dans = attend(), w = (id: number) => bag.find(b => b.id === id)!.w
  const juge = (ok: boolean) => { setR(ok); A.sfx(ok ? 'ok' : 'no'); setTimeout(() => A.play(P(p)), 420); if (ok) dans(() => fin(1), 1100 + (A.aSon(P(p)) ? A.ms(P(p)) : 500)) }
  const add = (id: number) => { if (r !== null || on.includes(id)) return; A.sfx('tap'); const n = [...on, id]; setOn(n); if (n.length === good.length) juge(n.map(w).join(' ') === good.join(' ')) }
  return <><div className="stage" style={{ gap: 18 }}><div className="ask">Remets la phrase dans l'ordre</div><div className="fr" style={{ fontSize: 23 }}>{N(x.fr)}</div>
    <div className="slots" dir={fa ? 'rtl' : undefined} style={{ marginTop: 'auto' }}>{on.map(id => <button key={id} className="tile" style={r === true ? { background: 'color-mix(in srgb,var(--ok),var(--felt) 60%)' } : r === false ? { background: 'color-mix(in srgb,var(--no),var(--felt) 65%)' } : undefined} onClick={() => r === null && setOn(on.filter(o => o !== id))}>{w(id)}</button>)}</div>
    <div className="row wrap" dir={fa ? 'rtl' : undefined} style={{ justifyContent: 'center', gap: 10, marginBottom: 'auto' }}>{bag.map(b => <button key={b.id} className={`tile ${on.includes(b.id) ? 'off' : ''}`} onClick={() => add(b.id)}>{b.w}</button>)}</div></div>
    {r === false ? <Bas go={() => fin(0)}>L'ordre était : <b className="b6">{J(x.tr)}</b></Bas> : <div className="foot" style={{ paddingTop: 2 }}><button className="lk" style={{ alignSelf: 'center', visibility: r === null ? undefined : 'hidden' }} onClick={() => juge(false)}>Montre-moi</button></div>}</>
}

/* Relier les mots et leur sens. */
export function Paires({ ws, fin }: { ws: string[]; fin: () => void }) {
  const L = useMemo(() => mix(ws), []), R = useMemo(() => mix(ws), []), [a, setA] = useState<string | null>(null), [b, setB] = useState<string | null>(null), [hit, setHit] = useState<string[]>([]), [bad, setBad] = useState(false), sc = useS(s => s.script), dans = attend()  // eslint-disable-line
  const go = (x: string | null, y: string | null) => { if (!x || !y) return; if (x === y) { const n = [...hit, x]; setHit(n); setA(null); setB(null); A.sfx('pair'); if (n.length === ws.length) { A.sfx('ok'); dans(fin, 700) } } else { setBad(true); A.sfx('no'); setTimeout(() => { setBad(false); setA(null); setB(null) }, 480) } }
  const cl = (w: string, s: string | null) => `${hit.includes(w) ? 'hit' : ''} ${s === w ? (bad ? 'bad' : 'sel') : ''}`
  return <div className="stage" style={{ gap: 18 }}><div className="ask">Relie les paires</div><div className="pair" style={{ margin: 'auto 0' }}>{L.flatMap((l, i) => { const r = R[i]; return [<button key={'l' + l} className={cl(l, a)} onClick={() => { if (bad) return; setA(l); A.play(W(l)); go(l, b) }}>{sc === 'fa' && mot(l).fa ? <span className="fa" style={{ fontSize: 22 }}>{mot(l).fa}</span> : mot(l).tr}</button>, <button key={'r' + r} className={cl(r, b)} style={{ fontWeight: 500 }} onClick={() => { if (bad) return; setB(r); go(a, r) }}>{N(mot(r).fr)}</button>] })}</div></div>
}

/* Une question de mémoire : elle raconte, l'app garde. */
export function Souvenir({ i, fin, pied }: { i: string; fin: (garde: boolean) => void; pied?: string }) {
  const x = SOUV[i], m = useMic(), [r, setR] = useState<A.Rec | null>(null), [txt, setTxt] = useState(''), [ecrire, setE] = useState(false)
  const parle = async () => { const q = await m.go({ max: 120000, hush: 7000, wait: 15000 }); if (q === 'refus') { toast('Autorise le micro, ou écris'); setE(true) } else if (q) setR(q); else if (m.st === 'idle') toast('Je n\'ai rien entendu') }
  const garde = async () => {
    const id = Date.now().toString(36)
    if (r) try { await putSnd('carnet', id, r.blob) } catch { toast('Le téléphone n\'a pas pu garder le son'); return }
    set({ souv: [...get().souv, { id, so: i, t: Date.now(), ms: r ? Math.round(r.buf.duration * 1000) : 0, txt: txt.trim() }] }); A.sfx('fin'); fin(true)
  }
  return <><div className="stage" style={{ gap: 14 }}>{!(r && innerHeight < 740) && <Patch pic="y18-7" s={Math.min(104, innerHeight * 0.13)} />}<div className="row" style={{ gap: 12, alignItems: 'flex-start', width: '100%' }}><div className="grow"><div className="tr" style={{ fontSize: 23, textAlign: 'left' }}>{J(x.tr)}</div><div className="sub" style={{ marginTop: 5 }}>{N(x.fr)}</div></div><Say k={P(i)} s={54} auto /></div>
    <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>{x.a.map(a => <button key={a} className="chip" onClick={() => { A.play(W(a)); toast(N(`${MOT[a].tr} : ${MOT[a].fr}`)) }}>{MOT[a].tr}</button>)}</div>
    {!ecrire ? <div className="col" style={{ margin: 'auto 0', alignItems: 'center', gap: 13 }}><Mic m={m} onClick={parle} s={92} /><span className="sub sm ctr" style={{ textWrap: 'balance' }}>{m.st === 'live' ? 'Je t\'écoute. Touche pour arrêter.' : r ? 'Tu peux recommencer.' : 'Raconte en dari, et mélange avec le français si ça bloque.'}</span></div> : <textarea className="tx" autoFocus value={txt} onChange={e => setTxt(e.target.value)} placeholder="Écris comme ça te vient" style={{ margin: 'auto 0' }} />}
    {r && <Wave b={r.buf} l="Toi" onPlay={() => A.playBuf(r.buf)} />}</div>
    <div className="foot">{(r || txt.trim()) && <B onClick={garde}>Garder dans mon carnet</B>}<div className="row" style={{ justifyContent: 'center' }}><button className="lk" onClick={() => setE(!ecrire)}>{ecrire ? 'Plutôt parler' : 'Plutôt écrire'}</button>{!(r || txt.trim()) && <button className="lk" onClick={() => fin(false)}>{pied ?? 'Pas aujourd\'hui'}</button>}</div></div></>
}
