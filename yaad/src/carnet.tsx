import { useState } from 'react'
import { DIRE, DIRES, SOUV, SOUVS } from './lib/data'
import { get, set, useS, type Souvenir as Sv } from './lib/store'
import { sens } from './lib/seance'
import * as A from './lib/audio'
import * as D from './lib/db'
import { B, Dari, Head, I, J, N, Patch, Say, Sheet, Slow, closeO, toast, vers } from './ui'
import { Expression, Souvenir } from './exos'

const ecoute = async (x: Sv) => { const b = await D.getSnd('carnet', x.id).catch(() => null); if (b) A.playBuf(await A.blobBuf(b)); else toast('Ce son n\'est plus sur ce téléphone') }
const duree = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` }
export function Carnet() {
  const g = useS(), [o, setO] = useState<Sv | null>(null), faits = new Set(g.souv.map(x => x.so)), reste = SOUVS.filter(x => !faits.has(x.i))
  return <div className="over wool"><Head t="Ton carnet" /><div className="scroll col g16" style={{ paddingTop: 4 }}><p className="sub">Une question en dari, et tu racontes. Tout reste sur ton téléphone. Dans un an, tu entendras la différence.</p>
    {g.souv.length > 0 && <div>{[...g.souv].reverse().map(x => <button key={x.id} className="li" onClick={() => { setO(x); if (x.ms) ecoute(x) }}><span className="rd s" style={{ width: 46, height: 46 }}><I n={x.ms ? 'play' : 'plume'} s={21} /></span><span className="grow"><b className="b6" style={{ display: 'block', lineHeight: 1.3 }}>{N(SOUV[x.so].fr)}</b><span className="sub sm">{new Date(x.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}{x.ms ? `, ${duree(x.ms)}` : ''}</span></span></button>)}</div>}
    {reste.length > 0 && <><h2 className="hj" style={{ marginTop: 4 }}>{g.souv.length ? 'Encore à raconter' : 'Par où commencer ?'}</h2><div className="col" style={{ gap: 11 }}>{reste.map(x => <button key={x.i} className="et felt none" onClick={() => vers({ k: 'souv', i: x.i, de: 'carnet' })}><span className="grow" style={{ paddingLeft: 6 }}><b className="b6" style={{ fontSize: 17, display: 'block', lineHeight: 1.3 }}>{N(x.fr)}</b><span className="sub sm">{x.tr}</span></span><I n="go" /></button>)}</div></>}</div>
    {o && <Sheet close={() => setO(null)} label="Souvenir"><Patch pic="y18-7" s={96} style={{ margin: '0 auto' }} /><div className="ctr"><b className="b6" style={{ fontSize: 19 }}>{N(SOUV[o.so].fr)}</b><div className="sub">{SOUV[o.so].tr}</div></div>{o.txt && <div className="note" style={{ whiteSpace: 'pre-wrap', userSelect: 'text' }}>{o.txt}</div>}{o.ms > 0 && <B onClick={() => ecoute(o)}><I n="play" s={21} />Réécouter, {duree(o.ms)}</B>}<div className="row" style={{ justifyContent: 'center' }}><button className="lk" onClick={() => { setO(null); vers({ k: 'souv', i: o.so, de: 'carnet' }) }}>Raconter à nouveau</button><button className="lk" style={{ color: 'var(--no)' }} onClick={() => { D.del('carnet', o.id).catch(() => {}); set({ souv: get().souv.filter(x => x.id !== o.id) }); setO(null) }}>Effacer</button></div></Sheet>}</div>
}
export function SouvPage({ i, de }: { i: string; de?: 'carnet' }) {
  const sors = () => { if (de) vers({ k: 'carnet' }); else closeO() }
  return <div className="over wool"><Head t="Un souvenir" back={sors} /><Souvenir i={i} pied="Plus tard" fin={g => { sors(); if (g) toast('C\'est dans ton carnet.') }} /></div>
}
export function Dires() {
  const g = useS(), [o, setO] = useState<string | null>(null), [q, setQ] = useState<string | null>(null), L = (k: string) => DIRES.filter(d => d.i.startsWith(k)), x = q ? sens(q) : null
  if (x && x.t === 'dire') return <div className="over wool"><Head t="À deviner" back={() => setQ(null)} /><Expression key={x.i} i={x.i} o={x.o} fin={() => { set({ dits: { ...get().dits, [x.i]: Date.now() } }); const r = DIRES.filter(d => !get().dits[d.i] && d.i !== x.i); setQ(r.length ? r[Math.floor(Math.random() * r.length)].i : null) }} /></div>
  const neufs = DIRES.filter(d => !g.dits[d.i])
  return <div className="over wool"><Head t="Proverbes et expressions" /><div className="scroll col g16" style={{ paddingTop: 4 }}>{(['pr', 'ex'] as const).map(k => <section key={k}><h2 className="hj" style={{ marginBottom: 4 }}>{k === 'pr' ? 'Les proverbes' : 'Les expressions'}</h2>{L(k).map(d => <button key={d.i} className="li" onClick={() => { setO(d.i); set({ dits: { ...get().dits, [d.i]: g.dits[d.i] ?? Date.now() } }) }}><span className="grow"><b className="b6" style={{ display: 'block', lineHeight: 1.3 }}>{J(d.tr)}</b><span className="sub sm">{N(d.fr)}</span></span><i className={`kn ${g.dits[d.i] ? 'or' : 'flou'}`} /></button>)}</section>)}</div>
    {neufs.length > 0 && <div className="foot"><B onClick={() => setQ(neufs[Math.floor(Math.random() * neufs.length)].i)}>Devine le sens</B></div>}
    {o && <Sheet close={() => setO(null)} label="Expression"><Patch pic="y18-5" s={104} style={{ margin: '0 auto' }} /><Dari x={DIRE[o]} /><div className="row" style={{ justifyContent: 'center', gap: 15 }}><Slow k={'p:' + o} /><Say k={'p:' + o} s={66} auto /></div><div className="note"><b>Mot à mot :</b> {N(DIRE[o].mot)}.</div><p className="ctr b6" style={{ textWrap: 'balance' }}>{N(DIRE[o].fr)}</p></Sheet>}</div>
}
