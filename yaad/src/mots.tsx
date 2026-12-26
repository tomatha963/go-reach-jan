import { useEffect, useMemo, useRef, useState } from 'react'
import { AVEC, DU, MOT, MOTS, THEME, THEMES, type Mot } from './lib/data'
import { acquis, ajuste, enCours, get, mot, preuve, recall, sait, set, useS, type Sait } from './lib/store'
import * as A from './lib/audio'
import * as D from './lib/db'
import { B, Dari, I, J, Mic, N, PatchMot, Say, Sheet, Slow, Wave, envoie, s, toast, useMic } from './ui'

export const DIT: Record<Sait, string> = { su: 'Tu l\'as encore', or: 'Repris au fil d\'or', perdu: 'À retrouver', flou: 'Pas encore vérifié' }
export function LigneMot({ m, go }: { m: Mot; go: () => void }) {
  const sc = useS(s => s.script), e = MOT[m.i] ? sait(m) : 'or', fa = sc !== 'latin' && m.fa
  return <button className="li" onClick={go}><PatchMot m={m} t s={54} /><span className="grow"><b className={fa ? 'fa' : 'b6'} style={{ fontSize: fa ? 20 : 17.5, display: 'block', direction: 'ltr', textAlign: 'left' }}>{fa ? <><bdi dir="rtl">{m.fa}</bdi><span style={{ font: '500 15px Rubik', color: 'var(--ink2)', marginLeft: 9 }}>{m.tr}</span></> : m.tr}</b><span className="sub sm">{N(m.fr)}</span></span><i className={`kn ${e}`} role="img" aria-label={DIT[e]} title={DIT[e]} /></button>
}
const plat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe')
/* Recherche tolérante : les longues et les variantes d'écriture ne comptent pas. */
const son = (t: string) => plat(t).replace(/[^a-z]/g, '').replace(/ou|oo/g, 'u').replace(/ee/g, 'i').replace(/(.)\1+/g, '$1').replace(/o/g, 'u').replace(/i|y/g, 'e').replace(/v/g, 'w').replace(/x/g, 'kh')
type Fl = 'tous' | Sait | 'moi'
export function Mots() {
  const [q, setQ] = useState(''), [f, setF] = useState<Fl>('tous'), [th, setTh] = useState(''), [o, setO] = useState<string | null>(null), [neuf, setNeuf] = useState(false), cards = useS(s => s.cards), obs = useS(s => s.obs), own = useS(s => s.own)
  const n = useMemo(() => { const c = { su: 0, or: 0, perdu: 0, flou: 0 }; for (const m of MOTS) c[sait(m)]++; return c }, [cards, obs])
  const L = useMemo(() => { const p = plat(q).trim(), z = son(q), base: Mot[] = f === 'moi' ? own : [...(q ? own : []), ...(th ? DU[th] : MOTS)]; return base.filter(m => (f === 'tous' || f === 'moi' || (MOT[m.i] && sait(m) === f)) && (!p || plat(m.fr).includes(p) || (z.length > 1 && son(m.tr).includes(z)) || (/[\u0600-\u06ff]/.test(q) && m.fa.includes(q.trim())))) }, [q, f, th, cards, obs, own])
  const F: [Fl, string][] = [['tous', 'Tous'], ['perdu', `À retrouver ${n.perdu || ''}`], ['or', `Repris ${n.or || ''}`], ['su', `Tu les as ${n.su || ''}`], ['flou', 'Pas vérifiés'], ['moi', `Les tiens ${own.length || ''}`]]
  return <div className="view wool"><div className="scroll col" style={{ gap: 13 }}><div className="row"><h1 className="hj grow">Mots</h1><button className="chip" onClick={() => setNeuf(true)}><I n="plus" s={18} />Ajouter</button></div>
    <div style={{ position: 'relative' }}><input className="tx" style={{ height: 50, fontSize: 16.5, paddingLeft: 46 }} type="search" placeholder="Comment on dit… ?" value={q} onChange={e => setQ(e.target.value)} aria-label="Chercher un mot en français ou en dari" /><span style={{ position: 'absolute', left: 14, top: 13, color: 'var(--ink2)' }}><I n="loupe" /></span></div>
    <div className="hx">{F.map(([k, l]) => <button key={k} className={`chip ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>{l.trim()}</button>)}</div>
    {f !== 'moi' && !q && <div className="hx" style={{ marginTop: -5 }}>{[{ k: '', t: 'Tous les thèmes' }, ...THEMES].map(t => <button key={t.k} className={`chip ${th === t.k ? 'on' : ''}`} style={{ minHeight: 34, fontSize: 13.5 }} onClick={() => setTh(t.k)}>{t.t}</button>)}</div>}
    <div>{L.map(m => <LigneMot key={m.i} m={m} go={() => { A.sfx('tap'); setO(m.i) }} />)}{!L.length && <p className="sub ctr" style={{ padding: '26px 12px', textWrap: 'balance' }}>{q ? 'Ce mot n\'est pas dans l\'app. Tu le connais ? Ajoute-le.' : f === 'moi' ? 'Un mot de chez toi manque ici ? Ajoute-le, avec ta voix.' : 'Rien ici pour l\'instant.'}</p>}</div>
  </div>{o && <FicheMot i={o} close={() => setO(null)} />}{neuf && <Ajoute fr={L.length ? '' : q} close={() => setNeuf(false)} />}</div>
}
const dans = (t: number) => { const j = Math.round((t - Date.now()) / 864e5); return j < 1 ? 'aujourd\'hui' : j === 1 ? 'demain' : j < 45 ? `dans ${j} jours` : `dans ${Math.round(j / 30)} mois` }
export function FicheMot({ i, close }: { i: string; close: () => void }) {
  const m = mot(i), k = 'w:' + i, c = useS(s => s.cards[i]), alt = useS(s => s.alt[i]), obs = useS(s => s.obs), app = !!MOT[i], e = app ? sait(m) : 'or', [autre, setAutre] = useState(false), [, bis] = useState(0); void obs
  const sais = () => { if (c) acquis(i); else preuve([{ k: 'r', i, x: 1, h: 1 }]); ajuste(); A.sfx('ok'); toast('Noté : tu l\'as.') }
  const perdu = () => { if (!c) preuve([{ k: 'r', i, x: 0, h: 1 }, { k: 'a', i, x: 1, h: 1 }]); else set({ cards: { ...get().cards, [i]: { ...c, due: Date.now() } } }); ajuste(); const et = enCours(); if (!c && et) set({ prog: get().prog.map(p => (p.id === et.id ? { ...p, ws: [i, ...p.ws.filter(w => w !== i)] } : { ...p, ws: p.t ? p.ws : p.ws.filter(w => w !== i) })).filter(p => p.t || p.ws.length) }); toast('Il sera dans ta prochaine séance.') }
  return <Sheet close={close} label={m.tr}><div className="col" style={{ alignItems: 'center', gap: 9 }}><PatchMot m={m} s={138} /><Dari x={m} /><div className="fr">{N(m.fr)}</div></div>
    {A.aSon(k) && <div className="row" style={{ justifyContent: 'center', gap: 15 }}><Slow k={k} />{app && <Say k={k} who="app" s={66} />}{A.moi.has(k) && <Say k={k} s={66} c="#b9791a" />}</div>}
    {alt && <div className="note"><b>Chez toi :</b> {alt}</div>}{m.n && <div className="note">{N(m.n)}</div>}
    {(AVEC[i] ?? []).slice(0, 2).map(p => <button key={p.i} className="ph felt none" onClick={() => A.play('p:' + p.i)}>{A.aSon('p:' + p.i) && <span className="rd s" style={{ width: 42, height: 42 }}><I n="son" s={20} /></span>}<span className="grow"><b className="b6" style={{ display: 'block', lineHeight: 1.3 }}>{J(p.tr)}</b><span className="sub sm">{N(p.fr)}</span></span></button>)}
    <div className="row sm"><i className={`kn ${e}`} /><span className="grow sub">{DIT[e]}{c && `. Prochain rappel ${dans(c.due)}`}</span>{app && <span className="sub">{THEME[m.th].t}</span>}</div>
    {app && <div className="duo"><B v="two sml" onClick={perdu}>{c ? 'Le revoir' : 'À retrouver'}</B><B v="two sml" disabled={c ? recall(c) > 0.99 && c.s > 50 : e === 'su'} onClick={sais}>Je l'ai</B></div>}
    {autre ? <ChezNous m={m} fini={() => { setAutre(false); bis(x => x + 1) }} /> : <div><button className="li" style={{ minHeight: 56 }} onClick={() => setAutre(true)}><span className="grow b6">{alt || A.moi.has(k) ? 'Changer ma version' : 'Chez nous, on dit autrement'}</span><I n="plume" /></button><button className="li" style={{ minHeight: 56 }} onClick={() => envoie(`Comment on dit « ${m.fr.toLowerCase()} » chez nous ? J'ai trouvé « ${m.tr} ». C'est comme ça que tu le dis ?`)}><span className="grow b6">Demander à la famille</span><I n="part" /></button>
      {!app && <button className="lk" style={{ color: 'var(--no)', display: 'block', margin: '8px auto 0' }} onClick={() => { const { [i]: _x, ...cards } = get().cards; set({ own: get().own.filter(o => o.i !== i), cards }); D.del('voix', k).catch(() => {}); A.moi.delete(k); close() }}>Retirer ce mot</button>}</div>}</Sheet>
}
/* Sa version à elle : écrite, dite, ou les deux. */
function ChezNous({ m, fini }: { m: Mot; fini: () => void }) {
  const k = 'w:' + m.i, el = useRef<HTMLDivElement>(null), [t, setT] = useState(get().alt[m.i] ?? ''), [r, setR] = useState<A.Rec | null>(null), mic = useMic(), avait = !!get().alt[m.i] || A.moi.has(k)
  useEffect(() => { el.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [])
  const go = async () => { const q = await mic.go(); if (q === 'refus') toast('Autorise le micro pour enregistrer'); else if (q) { setR(q); A.playBuf(q.buf) } }
  const garde = async () => { const a = { ...get().alt }; if (t.trim()) a[m.i] = t.trim(); else delete a[m.i]; set({ alt: a }); if (r) { await D.putSnd('voix', k, r.blob).catch(() => {}); A.forget('moi:' + k); A.moi.add(k) } toast('C\'est ta version qui compte.'); fini() }
  const efface = async () => { const a = { ...get().alt }; delete a[m.i]; set({ alt: a }); await D.del('voix', k).catch(() => {}); A.moi.delete(k); A.forget('moi:' + k); fini() }
  return <div ref={el} className="col felt none" style={{ padding: 16, gap: 13, borderRadius: 20, scrollMarginBottom: 20 }}><b className="b6">Chez nous, on dit…</b><div className="row"><input className="tx" style={{ height: 50, fontSize: 17 }} value={t} onChange={e => setT(e.target.value)} placeholder="Écris-le à ta façon" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Ta version du mot" /><Mic m={mic} onClick={go} s={52} /></div>{r && <Wave b={r.buf} l="Toi" onPlay={() => A.playBuf(r.buf)} />}<span className="sub sm">Ta voix remplacera celle de l'app pour ce mot.</span><div className="duo"><B v="two sml" onClick={avait ? efface : fini}>{avait ? 'Effacer' : 'Annuler'}</B><B v="sml" disabled={!t.trim() && !r} onClick={garde}>Garder</B></div></div>
}
function Ajoute({ fr: f0, close }: { fr: string; close: () => void }) {
  const [fr, setFr] = useState(f0), [tr, setTr] = useState(''), [r, setR] = useState<A.Rec | null>(null), mic = useMic(), busy = useRef(false)
  const go = async () => { const q = await mic.go({ max: 9000 }); if (q === 'refus') toast('Autorise le micro pour enregistrer'); else if (q) { setR(q); A.playBuf(q.buf) } }
  const garde = async () => {
    if (busy.current) return; busy.current = true; const i = 'x' + Date.now().toString(36), t = Date.now(), fa = /[\u0600-\u06ff]/.test(tr)
    if (r) { await D.putSnd('voix', 'w:' + i, r.blob).catch(() => {}); A.moi.add('w:' + i) }
    set({ own: [...get().own, { i, tr: tr.trim(), fa: fa ? tr.trim() : '', fr: fr.trim(), b: 3, th: 'moi', t }], cards: { ...get().cards, [i]: { due: t, s: 1, d: 5, r: 1, l: 0, st: 2, t } } }); toast('Ajouté. Il reviendra dans tes séances.'); close()
  }
  return <Sheet close={close} label="Ajouter un mot"><h2 className="hj ctr">Un mot de chez toi</h2><p className="sub ctr" style={{ textWrap: 'balance' }}>Un surnom, une recette, l'expression de ta mère.</p><input className="tx" style={{ height: 52, fontSize: 17 }} value={fr} onChange={e => setFr(e.target.value)} placeholder="Ce que ça veut dire" aria-label="En français" /><input className="tx" style={{ height: 52, fontSize: 17 }} value={tr} onChange={e => setTr(e.target.value)} placeholder="En dari, écrit à ta façon" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="En dari" />
    <div className="row" style={{ gap: 15 }}><Mic m={mic} onClick={go} s={58} /><span className="sub sm grow">{mic.st === 'live' ? 'Je t\'écoute…' : r ? 'Enregistré. Touche pour recommencer.' : 'Dis-le, si tu veux l\'entendre dans tes séances.'}</span></div>{r && <Wave b={r.buf} l="Toi" onPlay={() => A.playBuf(r.buf)} />}<B disabled={!fr.trim() || !tr.trim()} onClick={garde}>Ajouter</B></Sheet>
}
export { s }
