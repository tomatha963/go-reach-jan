import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import { get, rescue, useS } from './lib/store'
import { unpack } from './lib/code'
import { dejaOuvert, prenoms } from './lib/porte'
import * as A from './lib/audio'
import { stitches, toast, useUi } from './ui'
import { applyTheme } from './reglages'
import { App } from './app'
import { Code } from './code'
import * as store from './lib/store'
import * as code from './lib/code'
import * as niveau from './lib/niveau'
import * as data from './lib/data'
import * as seance from './lib/seance'
import * as prog from './lib/prog'
import * as cloture from './lib/cloture'
import * as sac from './lib/sac'
import { photo } from './tapis'

if (import.meta.env.MODE !== 'production') Object.assign(window, { Y: { store, ui: useUi, A, code, niveau, data, seance, prog, cloture, sac, photo } })

/* Une fois la porte ouverte : les prénoms, puis la progression qu'un lien #r=… apporte, une seule fois. */
const entre = async () => {
  prenoms()
  const h = location.hash.match(/#r=([\w-]+)/)?.[1]
  if (h) { const id = h.length + h.slice(-24), g = get(); if (g.imp !== id) try { const s = await unpack(h); if (!g.rep || Object.keys(s.cards).length >= Object.keys(g.cards).length) { useS.setState({ ...s, me: g.me, p: g.p, mfa: g.mfa, pfa: g.pfa, imp: id }, true); if (s.on) toast('Progression retrouvée') } } catch { toast('Ce lien de sauvegarde est abîmé') } }
  prenoms(); applyTheme(); await A.loadMoi()
}
function Porte({ dedans }: { dedans: boolean }) {
  const [o, setO] = useState(dedans)
  return o ? <App /> : <Code done={async () => { await entre(); setTimeout(() => setO(true), 440) }} />
}
const go = async () => {
  stitches(); applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme)
  await rescue()
  const dedans = await dejaOuvert(); if (dedans) await entre()
  createRoot(document.getElementById('root')!).render(<Porte dedans={dedans} />)
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const r = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => null); if (!r) return
    const ask = () => { if (r.waiting && navigator.serviceWorker.controller) useUi.setState({ upd: () => r.waiting?.postMessage('ouvre') }) }
    ask(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', ask)); let re = false
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (re || !useUi.getState().upd) return; re = true; location.reload() })
    navigator.serviceWorker.ready.then(x => setTimeout(() => x.active?.postMessage('tout'), 2500)); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}) })
    navigator.storage?.persist?.()
  }
}
go()
