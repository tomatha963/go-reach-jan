import { useEffect, useState } from 'react'
import { blank, get, nb, set, useS, type Script } from './lib/store'
import { pack } from './lib/code'
import { donne, inAll, outAll } from './lib/sac'
import * as D from './lib/db'
import { B, Head, I, Lettres, Seg, Sheet, Tgl, toast, useUi } from './ui'

export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const alone = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
export const applyTheme = () => { const t = get().theme, d = t === 'sombre' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = d ? 'sombre' : 'clair' }

export function Reglages() {
  const s = useS(), [code, setCode] = useState(false), [wipe, setWipe] = useState(false), [lettres, setLet] = useState(false), off = useOff(), [sac, setSac] = useState<File | 'prep' | null>(null)
  const share = async () => { const url = location.href.split('#')[0] + '#r=' + await pack(); try { if (navigator.share) await navigator.share({ title: 'Yaad, ma progression', url }); else { await navigator.clipboard.writeText(url); toast('Lien de sauvegarde copié') } } catch { /* annulé */ } }
  const emporte = async () => { try { let f = sac; if (!(f instanceof File)) { setSac('prep'); f = await outAll() } if (await donne(f, 'Yaad')) setSac(null); else { setSac(f); toast('Le fichier est prêt. Touche encore une fois.') } } catch { setSac(null); toast('Le fichier n\'a pas pu être préparé') } }
  return <div className="over wool"><Head t="Réglages" /><div className="scroll col g16" style={{ paddingTop: 4 }}>
    <label><span className="sub sm">Ton prénom</span><input className="tx" style={{ height: 50, fontSize: 17 }} value={s.me} maxLength={20} onChange={e => set({ me: e.target.value })} /></label>
    <div><div className="b6" style={{ marginBottom: 7 }}>Écriture</div><Seg<Script> v={s.script} set={script => set({ script })} o={[['latin', 'Latine'], ['both', 'Les deux'], ['fa', 'Dari']]} /><button className="lk" style={{ padding: '8px 2px', fontSize: 14.5 }} onClick={() => setLet(!lettres)}>Comment lire les lettres latines ?</button>{lettres && <Lettres />}</div>
    <div><div className="b6" style={{ marginBottom: 7 }}>Voix des phrases</div><Seg v={s.voix} set={voix => set({ voix })} o={[['mix', 'Les deux'], ['m', 'Homme'], ['f', 'Femme']]} /></div>
    <div><div className="b6" style={{ marginBottom: 7 }}>Ambiance</div><Seg v={s.theme} set={theme => { set({ theme }); applyTheme() }} o={[['auto', 'Auto'], ['clair', 'Jour'], ['sombre', 'Nuit']]} /></div>
    <Tgl on={s.sfx} set={sfx => set({ sfx })} label="Petits sons" />
    <div><div className="b6">Rappel quotidien</div><p className="sub sm" style={{ margin: '3px 0 9px' }}>Un rendez-vous dans ton calendrier, tous les jours.</p><div className="row wrap" style={{ gap: 9 }}>{[8, 12, 18, 20, 22].map(h => <a key={h} className="chip" style={{ textDecoration: 'none' }} target="_blank" rel="noopener" href={`./r/yaad-${h}h.ics`}>{h} h</a>)}</div></div>
    {s.p && <a className="li" style={{ textDecoration: 'none', color: 'inherit' }} href="../#studio" target="_blank" rel="noopener"><span className="grow"><b className="b6">Prêter ta voix à {s.p}</b><span className="sub sm" style={{ display: 'block' }}>Son app à lui apprend avec ta voix. Même code.</span></span><I n="go" /></a>}
    <div><div className="b6">Sauvegarde</div><p className="sub sm" style={{ margin: '3px 0 9px', textWrap: 'pretty' }}>Tout reste sur ce téléphone, rien n'est envoyé. Garde le lien dans tes Notes : l'ouvrir rend ta progression. Le fichier emporte aussi ton carnet et ta voix.</p><div className="col" style={{ gap: 10 }}><div className="row"><B v="two sml" onClick={share}>Garder le lien</B><B v="two sml" disabled={sac === 'prep'} onClick={emporte}>{sac === 'prep' ? 'Je prépare…' : sac ? 'Enregistrer' : 'Tout en fichier'}</B></div><B v="two sml" onClick={() => setCode(true)}>Restaurer</B></div></div>
    {!alone() && <button className="li" onClick={() => useUi.setState({ over: { k: 'inst' } })}><span className="grow b6">Installer sur l'iPhone</span><I n="go" /></button>}
    <p className="sub sm">{off}</p><button className="lk" style={{ color: 'var(--no)', alignSelf: 'center' }} onClick={() => setWipe(true)}>Tout effacer</button><p className="xs sub ctr" style={{ textWrap: 'balance' }}>{nb('Voix : ElevenLabs. Illustrations : Gemini. Les voix sont artificielles et le dari est celui de Kaboul. En cas de doute, c\'est ta famille qui a raison.')}</p></div>
    {code && <Restaurer close={() => setCode(false)} />}
    {wipe && <Sheet close={() => setWipe(false)} label="Tout effacer"><h2 className="hj ctr">Défaire tout le tapis ?</h2><p className="ctr sub">Ton niveau, ton programme, ton carnet et ta voix seront effacés de ce téléphone. C'est définitif.</p><B v="no" onClick={async () => { await D.wipe().catch(() => {}); useS.setState({ ...blank, theme: s.theme, inst: s.inst, imp: s.imp }, true); setTimeout(() => location.reload(), 400) }}>Tout effacer</B><B v="two" onClick={() => setWipe(false)}>Garder mon tapis</B></Sheet>}</div>
}
export function Restaurer({ close }: { close: () => void }) {
  const [v, setV] = useState(''), go = async (t: string) => { try { await inAll(t); applyTheme(); toast('Progression retrouvée'); close(); useUi.setState({ over: null }) } catch { toast('Cette sauvegarde est incomplète ou abîmée') } }
  return <Sheet close={close} label="Restaurer"><h2 className="hj ctr">Restaurer</h2><p className="sub ctr">Colle ton lien de sauvegarde, ou choisis ton fichier.</p><input className="tx" style={{ fontSize: 16 }} value={v} onChange={e => setV(e.target.value)} placeholder="https://…" aria-label="Lien de sauvegarde" /><B disabled={!v.trim()} onClick={() => go(v)}>Retrouver ma progression</B><label className="lk" style={{ alignSelf: 'center', cursor: 'pointer' }}>Choisir un fichier<input type="file" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) await go(await f.text()); e.target.value = '' }} /></label></Sheet>
}
function useOff() {
  const [t, setT] = useState('Préparation du mode hors ligne…')
  useEffect(() => { let on = true; const f = async () => { try { const F = (await (await fetch('./files.json')).json()) as [string, string][], c = await caches.open('yaad'), n = (await Promise.all(F.map(async ([u]) => !!(await c.match(u))))).filter(Boolean).length; if (on) setT(n >= F.length ? 'Tout est sur ton téléphone. L\'app marche sans réseau.' : `Mode hors ligne : ${Math.round(n / F.length * 100)} % téléchargé.`); if (n < F.length && on) setTimeout(f, 2500) } catch { if (on) setT('Le mode hors ligne se prépare au prochain lancement avec du réseau.') } }; f(); return () => { on = false } }, [])
  return t
}
