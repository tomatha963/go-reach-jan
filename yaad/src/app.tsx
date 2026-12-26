import { useEffect, useState } from 'react'
import { get, set, useS } from './lib/store'
import { seance } from './lib/seance'
import { B, I, closeO, openO, useUi } from './ui'
import { Bienvenue, Depart, Installer, Resultat, Test } from './accueil'
import { Reglages, alone, isIOS } from './reglages'
import { Carnet, Dires, SouvPage } from './carnet'
import { Abc } from './abc'
import { Tapis } from './tapis'
import { Programme } from './programme'
import { Mots } from './mots'
import { Niveau } from './niveau'
import { Run } from './run'

const TABS = [['tapis', 'tapis', 'Tapis'], ['prog', 'route', 'Programme'], ['mots', 'mots', 'Mots'], ['niv', 'jauge', 'Niveau']] as const
export function App() {
  const { tab, over, toast, upd } = useUi(), on = useS(s => s.on), rep = useS(s => s.rep), test = useS(s => s.test), inst = useS(s => s.inst), [vu, setVu] = useState(false), [res, setRes] = useState(false)
  useEffect(() => { if (over?.k !== 'test') setRes(false) }, [over])
  const bulle = toast && <div className="toast" role="status">{toast}</div>
  if (!on) {
    /* Sur iPhone, l'app installée a son propre rangement : on installe d'abord, on répond ensuite. */
    if (isIOS && !alone() && !inst && !vu && !rep) return <><Installer go={() => { set({ inst: 1 }); setVu(true) }} />{bulle}</>
    if (!rep) return <><Bienvenue />{bulle}</>
    if (test) return <><Test fin={() => {}} />{bulle}</>
    const fin = (go: boolean) => { useUi.setState({ tab: 'tapis' }); if (go) setTimeout(() => openO({ k: 'run', s: seance() }), 80) }
    return <>{get().niv.length ? <Resultat fin={fin} /> : <Depart fin={fin} />}{bulle}</>
  }
  const o = over
  return <><div className="view">{tab === 'tapis' ? <Tapis /> : tab === 'prog' ? <Programme /> : tab === 'mots' ? <Mots /> : <Niveau />}</div>
    <nav className="tabs wool">{TABS.map(([k, ic, l]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => useUi.setState({ tab: k })}><I n={ic} s={27} /><span>{l}</span></button>)}</nav>
    {o?.k === 'run' && <Run key={o.s.pas.length + (o.s.pas[0]?.t ?? '') + o.s.min} s={o.s} />}{o?.k === 'set' && <Reglages />}{o?.k === 'inst' && <Installer />}{o?.k === 'abc' && <Abc />}{o?.k === 'carnet' && <Carnet />}{o?.k === 'dires' && <Dires />}{o?.k === 'souv' && o.i && <SouvPage key={o.i} i={o.i} />}
    {o?.k === 'test' && (res ? <Resultat point fin={go => { closeO(); if (go) setTimeout(() => openO({ k: 'run', s: seance() }), 80) }} /> : <Test fin={() => setRes(true)} />)}
    {upd && !o && <div className="toast" style={{ top: 'auto', bottom: 110, display: 'flex', gap: 14, alignItems: 'center', paddingRight: 10 }}><span>Nouvelle version prête</span><B v="sml" style={{ width: 'auto', minHeight: 40, padding: '6px 14px' }} onClick={upd}>Ouvrir</B></div>}{bulle}</>
}
