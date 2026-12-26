import LEX from '../data/lex.json' with { type: 'json' }

export type Theme = { k: string; t: string; fa: string; sub: string; felt: string; m: string; c: string[]; n: number; p: string }
export type Mot = { i: string; tr: string; fa: string; fr: string; b: number; p?: string; n?: string; th: string }
export type Phrase = { i: string; tr: string; fa: string; fr: string; b: number; th: string; w: [string, number, number][] }
export type Dire = { i: string; tr: string; fa: string; mot: string; fr: string; b: number }
export type Souv = { i: string; tr: string; fa: string; fr: string; a: string[] }
const L = LEX as unknown as { T: Theme[]; W: Mot[]; P: Phrase[]; D: Dire[]; S: Souv[] }
export const THEMES = L.T, MOTS = L.W, PHRASES = L.P, DIRES = L.D, SOUVS = L.S
export const THEME = Object.fromEntries(THEMES.map(t => [t.k, t])) as Record<string, Theme>
export const MOT = Object.fromEntries(MOTS.map(m => [m.i, m])) as Record<string, Mot>
export const PHRASE = Object.fromEntries(PHRASES.map(m => [m.i, m])) as Record<string, Phrase>
export const DIRE = Object.fromEntries(DIRES.map(m => [m.i, m])) as Record<string, Dire>
export const SOUV = Object.fromEntries(SOUVS.map(m => [m.i, m])) as Record<string, Souv>
export const DU: Record<string, Mot[]> = {}
for (const t of THEMES) DU[t.k] = MOTS.filter(m => m.th === t.k)
/* Phrases où l'on entend un mot. */
export const AVEC: Record<string, Phrase[]> = {}
for (const p of PHRASES) for (const [w] of p.w) (AVEC[w] ??= []).push(p)

/* Tirage stable d'un appareil à l'autre : un nombre entre 0 et 1 pour chaque texte. */
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 }
export const mix = <T,>(a: readonly T[], r = Math.random): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }

/* Deux mots dont les traductions se ressemblent ne doivent jamais être proposés ensemble. */
const VIDE = new Set('le la les un une des de du d l et ou à a au aux en se s qui que ce c dans sur pour par avec sans quand il elle on ne pas plus très très petit petite grand grande'.split(' '))
const bouts = new Map<string, Set<string>>()
const cle = (m: Mot) => { let q = bouts.get(m.i); if (!q) { q = new Set(m.fr.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').split(/[^a-z]+/).filter(x => x.length > 1 && !VIDE.has(x)).map(x => x.slice(0, 5))); bouts.set(m.i, q) } return q }
/* Sens trop proches pour servir de leurre l'un à l'autre. */
const PROCHES = `hawili khana manzel|utaq khana|kampal lehaf rojayi sandali toshak|balesht toshak|piala kasa gilas|chaynak chayjosh|tawa deg|pokhtan beryan josh_dadan|dud atash|satl aftaba|gosht kabab landi|shorwa ash qorma|mast chaka dogh qorut qaimaq|palaw chalaw qabuli berenj|mantu ashak bolani|halwa ferni jalebi shiryakh noql|morch tez|sokhta pokhta|bura shirin asal|toshna ser|kolcha halwa|mewa seb|tarkari kachalu|dokan bazar|khalta baks|paysa paysamaida qarz|angur keshmesh|zardalu keshta shaftalu|badam pista charmaghz jalghoza|kharbuza tarbuz|sir piaz gandana|sawda bazar|dest banddest angosht aranj|pay pashna zanu|roy peshani|moy abro mozha|dahan lab zaban|shekam jegar gorda|sina qaberqa|alasha dandan|mariz najor zaif|dard zakhm shekamdard sarem_dard|zokam sorfa tab|jor shefa qawi|dawa goli pechkari noskha|dawakhana shafakhana|sarcharkhi delbadi behosh|tab larza|ghamgin deq delemtang parishan pashiman jegarkhun hasrat arman gerya|yad khatera|khosh khanda|eshq del azizam dost|bezar qahr|sargardan hairan delnadel|shauq omed arman|aram ashti|hasud qahr|hawsela sabr|delsoz mehraban|ghorur maghrur|zerang layeq aqel|sada nadan|maghrur khodkhah|sakhi mehraban|khub mazadar maqbul|droghgoy chaplus drogh|dewana sargardan|boot chapli|balaposh chapan jakat|kolah longi chadar|dokhtan sozan tar|khayat dokhtan|angoshtar goshwara gardanband|peran gand kala|kohna pir|atr khina|shab sham digar|sob sahar|hali emroz|barf yakh zhala shiryakh khonok|pasan nawaqt farda|baad khakbad hawa|farda pasfarda|diroz pariroz parsal|zemestan chella|abr baran|waqt zud sob|saat waqt|sal parsal|aftab roz raushan|gol lala|bagh jangal derakht|khak dasht|darya bahr jehil chashma|mahtab setara mah|koh kotal|chenar derakht arghawan|barg sabza shakh|resha dana|kaftar gonjeshk bolbol parenda morgh khoros|gosfand boz|asp khar gaw|zanbur magas morcha|sher palang khers|gorg sag robah|sarak rah kocha|safar mosafer|motar motarwan|sarwes rel gadi|karachi gadi|dur nazdik|chaarraahi sarak|mohajer mosafer mohajerat ghorbat|maidanhawayi tayara|ketab ketabcha kaghaz qessa|qalam pensel tabashir|maktab senf pohantun|dars yaadgereftan karkhanagi|shagerd mohassel|naweshtan khat|loghat jomla|rokhsati tafrih|emtehan nomra|nakam ghalat|kamyab mobarak|sawal porsan|kar wazifa bekar|maash paysa keraya|nanwayi qannadi aashpaz|sanad tazkera qarardad khat|malia bima keraya qarz|kargar dehqan najar|daftar kar|mehmani arosi mela namzadi shirinikhori shabkhina mehman|eid nawroz|doa namaz barakat|raqs atan saz|saz daira|khairat nazr|janaza fateha marg|tohfa eidi|nazar espand|qessa afsana khatera budnabud|pari dew jadu|tefl bacha farzand|lalo khaw|bazi top toshla chashmpotakan bojolbazi|padshah shahzada|khaw khawkardan|chistan sawal|shokhi khanda shokh|raftan amadan safar|gereftan awordan bordan kharidan|yaftan paalidan|gomkardan faramosh gom_shodan|goftan gapzadan|khestan bedarshodan|oftadan laghzidan|andakhtan mandan|dawidan khezzadan paridan|khandidan khanda|frokhtan kharidan|golkardan dardadan|kashkardan telakardan|daadan mandan|khordan qortkardan|shonidan gosh|didan chashm|entezar mandan|jangkardan jang qahr|sakht moshkel|golabi banafsh sorkh|naswari khakestari|bad ghalat|tarik siah|raushan cheragh|kalan beland daraz|kotah past khord|drost khub haqiqat|garm atash|khonok yakh|zud tez|kam khord|ziad hama por|diga baaz|hanoz hamesha|baalaa beland|payin past|dakhel bain|pesh pahlu|taqriban shayad|faqat kam|aslan hech|belakhara pasan|mardom hama|zendagi omr|haqiqat haq rastgoy|adalat haq qanun|azadi esteqlal|tarikh gozashta qessa|fekr yad|khabar qessa|watan donya|solh aram ashti|sher_poeme shaer|ehteram baadab|tasmim fekr|masuliat wazifa|ayenda farda|qesmat omr`
const voisin = new Set<string>()
for (const l of PROCHES.split('|')) { const g = l.split(' '); for (const a of g) for (const b of g) if (a !== b) voisin.add(a + '|' + b) }
export const semblable = (a: Mot, b: Mot) => { if (voisin.has(a.i + '|' + b.i)) return true; const A = cle(a), B = cle(b); for (const x of A) if (B.has(x)) return true; return a.fa === b.fa }
/* Leurres : même thème d'abord, puis n'importe où ; avec image si le mot en a une. */
export function leurres(m: Mot, n: number, img: boolean, r = Math.random): Mot[] {
  const ok = (x: Mot) => x.i !== m.i && (!img || (!!x.p && x.p[0] !== 'c')), out: Mot[] = [], pics = new Set([m.p])
  const pool = [...mix(DU[m.th].filter(x => ok(x) && Math.abs(x.b - m.b) < 3), r), ...mix(MOTS.filter(x => x.th !== m.th && ok(x) && Math.abs(x.b - m.b) < 2), r)]
  for (const x of pool) { if (out.length >= n) break; if (semblable(m, x) || out.some(o => semblable(o, x)) || (img && pics.has(x.p))) continue; if (img) pics.add(x.p); out.push(x) }
  return out
}
