import IDX from '../data/audio.json'
import { get } from './store'
import { getSnd, keys as dbKeys } from './db'

const X = IDX as unknown as Record<string, [string, number, number, number]>
type AS = { type: string }
const session = (t: string) => { const s = (navigator as unknown as { audioSession?: AS }).audioSession; if (s) try { s.type = t } catch { /* non pris en charge */ } }
let ctx: AudioContext | null = null, out: GainNode | null = null
export function ac() {
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 1.15
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 3; out.connect(c); c.connect(ctx.destination)
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}
/* Débloque le son au premier geste, et garde la voix audible même en mode silencieux. */
export function unlock() { session('playback'); const c = ac(); const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start() }
const wake = () => { if (!ctx || ctx.state !== 'running') unlock() }
addEventListener('pointerdown', wake); addEventListener('touchend', wake)
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}) })

/* ---------- paquets de clips ---------- */
const packs = new Map<string, Promise<ArrayBuffer>>()
const pack = (p: string) => { let q = packs.get(p); if (!q) { q = fetch(`./v/${p}.bin`).then(r => { if (!r.ok) throw new Error('son ' + p); return r.arrayBuffer() }); q.catch(() => packs.delete(p)); packs.set(p, q) } return q }
export const warm = (ids: string[]) => { for (const p of new Set(ids.map(i => X['m:' + i]?.[0]).filter(Boolean))) pack(p).catch(() => {}) }
const bufs = new Map<string, Promise<AudioBuffer>>()
const decode = (a: ArrayBuffer) => new Promise<AudioBuffer>((ok, no) => { const p = ac().decodeAudioData(a, ok, no); if (p) p.then(ok, no) })
const keep = (id: string, f: () => Promise<AudioBuffer>) => { let q = bufs.get(id); if (!q) { q = f(); q.catch(() => bufs.delete(id)); bufs.set(id, q); if (bufs.size > 140) bufs.delete(bufs.keys().next().value!) } return q }
export const has = (id: string) => id in X
const clip = (id: string) => keep(id, async () => { const [p, o, n] = X[id]; return decode((await pack(p)).slice(o, o + n)) })
export const ms = (k: string) => X['m:' + k]?.[3] ?? 900

/* ---------- ses propres prononciations ---------- */
export const moi = new Set<string>()
export const loadMoi = async () => { try { moi.clear(); for (const k of await dbKeys('voix')) moi.add(k) } catch { /* coffre indisponible */ } }
const moiBuf = (k: string) => keep('moi:' + k, async () => { const b = await getSnd('voix', k); if (!b) throw new Error('absent'); return decode(await b.arrayBuffer()) })
export const forget = (id: string) => bufs.delete(id)
export const blobBuf = async (b: Blob) => decode(await b.arrayBuffer())

let flip = 0
export type Who = 'm' | 'f' | 'app'
/* La sienne si elle l'a enregistrée ; sinon une des voix de l'app. Les mots n'ont que la voix d'homme. */
export function voiceOf(k: string, who?: Who): string {
  if (who !== 'app' && !who && moi.has(k)) return 'moi:' + k
  const g = get(), f = has('f:' + k) && (who === 'f' || (who !== 'm' && (g.voix === 'f' || (g.voix === 'mix' && flip++ % 2 === 0))))
  return (f ? 'f:' : 'm:') + k
}
export const aSon = (k: string) => moi.has(k) || has('m:' + k)
const buffer = (id: string) => (id.startsWith('moi:') ? moiBuf(id.slice(4)) : clip(id))

/* ---------- lecture ---------- */
let cur: { src: AudioBufferSourceNode; end: () => void } | null = null
export function stop() { const c = cur; cur = null; if (c) { try { c.src.stop() } catch { /* déjà fini */ } c.end() } }
let tick = 0
export async function playBuf(b: AudioBuffer, rate = 1): Promise<boolean> {
  stop(); const t = ++tick, c = ac()
  if (rate < 0.99) b = stretch(b, rate)
  return new Promise(ok => { const s = c.createBufferSource(); s.buffer = b; s.connect(out!); const me = { src: s, end: () => ok(tick === t) }; s.onended = () => { if (cur === me) cur = null; ok(tick === t) }; cur = me; s.start(c.currentTime + 0.02); setTimeout(() => ok(tick === t), b.duration * 1000 + 900) })
}
/* Renvoie faux si le son n'existe pas ou n'a pas pu être chargé : l'écran montre alors le mot écrit. */
export async function play(k: string, who?: Who, rate = 1): Promise<boolean> {
  stop(); const t = ++tick, id = voiceOf(k, who); if (!has(id) && !id.startsWith('moi:')) return false
  let b: AudioBuffer; try { b = await buffer(id) } catch { return false }
  if (tick === t) await playBuf(b, rate); return true
}
export async function playId(id: string, rate = 1) { if (!has(id) && !id.startsWith('moi:')) return; stop(); const t = ++tick; try { const b = await buffer(id); if (tick === t) await playBuf(b, rate) } catch { /* idem */ } }
/* Ralentit sans changer la hauteur (WSOLA). */
function stretch(b: AudioBuffer, r: number): AudioBuffer {
  const sr = b.sampleRate, x = b.getChannelData(0), W = Math.round(sr * 0.034) & ~1, H = W / 2, S = Math.round(sr * 0.008), n = Math.ceil(x.length / r), y = new Float32Array(n + W), win = new Float32Array(W)
  for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W)
  let prev = 0
  for (let o = 0; o < n; o += H) {
    let a = Math.round(o * r); if (a + W + S >= x.length) break
    if (o) { const want = prev + H; let best = -1e9, at = a; for (let d = -S; d <= S; d += 2) { const p = a + d; if (p < 0) continue; let c = 0; for (let i = 0; i < H; i += 4) c += x[p + i] * (x[want + i] ?? 0); if (c > best) { best = c; at = p } } a = at }
    for (let i = 0; i < W; i++) y[o + i] += x[a + i] * win[i]; prev = a
  }
  const z = ac().createBuffer(1, n, sr); z.getChannelData(0).set(y.subarray(0, n)); return z
}

/* Le tout début d'un mot : juste assez pour réveiller le souvenir. */
export async function amorce(k: string, part = 0.3) {
  stop(); const t = ++tick; try { const b = await buffer(voiceOf(k, 'm')); if (tick !== t) return; const c = ac(), n = Math.floor(b.length * Math.max(part, 0.2 / b.duration)), o = c.createBuffer(1, n, b.sampleRate), x = b.getChannelData(0).slice(0, n), q = Math.floor(b.sampleRate * 0.03); for (let i = 0; i < q; i++) x[n - 1 - i] *= i / q; o.getChannelData(0).set(x); await playBuf(o) } catch { /* son indisponible */ }
}

/* ---------- enregistrement ---------- */
export type Rec = { blob: Blob; buf: AudioBuffer }
export const micOk = () => !!navigator.mediaDevices?.getUserMedia
export type RecOpts = { level?: (v: number) => void; live?: () => void; signal?: AbortSignal; max?: number; hush?: number; wait?: number }
/* On garde les échantillons bruts, puis on range un WAV : aucun décodage à faire, lisible sur tous les téléphones. */
export async function record({ level, live, signal, max = 7000, hush = 850, wait = 4500 }: RecOpts): Promise<Rec | null> {
  stop(); session('play-and-record')
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
  const c = ac(); await Promise.race([c.resume().catch(() => {}), new Promise(ok => setTimeout(ok, 600))])
  const src = c.createMediaStreamSource(st), sp = c.createScriptProcessor(2048, 1, 1), mute = c.createGain(), parts: Float32Array[] = []; mute.gain.value = 0
  const t0 = performance.now(); let fl = 0.004, n = 0, on = 0, last = 0, onAt = 0, endAt = 0
  await new Promise<void>(ok => {
    let over = false; const end = () => { if (!over) { over = true; clearInterval(iv); ok() } }
    const check = (now: number) => { const T = now - t0; if (signal?.aborted || T > max || (on && last - on > 160 && now - last > hush) || (!on && T > wait)) end() }
    const iv = setInterval(() => check(performance.now()), 120)
    sp.onaudioprocess = e => {
      if (over) return; const x = e.inputBuffer.getChannelData(0); parts.push(new Float32Array(x)); let s = 0; for (const v of x) s += v * v; const r = Math.sqrt(s / x.length), now = performance.now()
      if (n++ < 5) fl = Math.max(0.0025, Math.min(0.03, (fl * (n - 1) + r) / n)); else if (r < fl * 1.6) fl = fl * 0.95 + r * 0.05
      level?.(Math.min(1, r * 7)); if (r > Math.max(fl * 2.6, 0.011)) { if (!on) { on = now; onAt = parts.length } last = now; endAt = parts.length }
      check(now)
    }
    src.connect(sp); sp.connect(mute); mute.connect(c.destination); live?.()
  })
  sp.onaudioprocess = null; src.disconnect(); sp.disconnect(); mute.disconnect(); st.getTracks().forEach(t => t.stop()); session('playback'); ac()
  if (signal?.reason === 'annule' || !on) return null
  const pad = Math.ceil(0.22 * c.sampleRate / 2048), use = parts.slice(Math.max(0, onAt - 1 - pad), Math.min(parts.length, endAt + pad)), k = c.sampleRate >= 44100 ? 2 : 1, sr = Math.round(c.sampleRate / k), all = new Float32Array(use.length * 2048 / k)
  let q = 0, pk = 0; for (const p of use) for (let i = 0; i < 2048; i += k) { const v = k === 2 ? (p[i] + p[i + 1]) / 2 : p[i]; all[q++] = v; pk = Math.max(pk, Math.abs(v)) }
  const g = pk > 0.001 ? Math.min(6, 0.85 / pk) : 1; for (let i = 0; i < q; i++) all[i] *= g
  const buf = c.createBuffer(1, q, sr); buf.getChannelData(0).set(all); return { blob: wav(all, sr), buf }
}
function wav(x: Float32Array, sr: number) {
  const b = new ArrayBuffer(44 + x.length * 2), d = new DataView(b), w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, x.length * 2, true)
  for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([b], { type: 'audio/wav' })
}

export function wave(b: AudioBuffer, n = 44) { const x = b.getChannelData(0), k = Math.floor(x.length / n), o: number[] = []; for (let i = 0; i < n; i++) { let m = 0; for (let j = 0; j < k; j += 6) m = Math.max(m, Math.abs(x[i * k + j])); o.push(m) } const M = Math.max(...o, 0.02); return o.map(v => v / M) }

/* ---------- petits sons joués sur place : cordes de rubab et battant du métier ---------- */
function pluck(f: number, at = 0, g = 0.2, dur = 0.7) {
  const c = ac(), sr = c.sampleRate, n = Math.floor(sr * dur), b = c.createBuffer(1, n, sr), y = b.getChannelData(0), P = Math.max(2, Math.round(sr / f)), l = new Float32Array(P)
  for (let i = 0; i < P; i++) l[i] = (Math.random() * 2 - 1) * (i < P * 0.6 ? 1 : 0.4)
  for (let i = 0, p = 0; i < n; i++) { const q = (p + 1) % P; y[i] = l[p]; l[p] = (l[p] * 0.52 + l[q] * 0.48) * 0.9945; p = q }
  const s = c.createBufferSource(), v = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; s.buffer = b; v.gain.setValueAtTime(g, c.currentTime + at); v.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + at + dur)
  s.connect(lp); lp.connect(v); v.connect(out!); s.start(c.currentTime + at)
}
function knock(at = 0, g = 0.22, f = 210) {
  const c = ac(), o = c.createOscillator(), v = c.createGain(), t = c.currentTime + at; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.07)
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(v); v.connect(out!); o.start(t); o.stop(t + 0.12)
}
export const sfx = (n: 'ok' | 'no' | 'tap' | 'beat' | 'fin' | 'pair') => {
  if (!get().sfx) return
  try {
    if (n === 'ok') { pluck(440); pluck(659, 0.09, 0.18) } else if (n === 'pair') pluck(587, 0, 0.16, 0.4)
    else if (n === 'no') { knock(0, 0.2, 150); knock(0.1, 0.14, 120) } else if (n === 'tap') knock(0, 0.06, 340)
    else if (n === 'beat') knock(0, 0.12, 190); else [294, 349, 440, 587, 698, 880].forEach((f, i) => pluck(f, i * 0.1, 0.17, 1))
  } catch { /* pas de son, pas grave */ }
}

