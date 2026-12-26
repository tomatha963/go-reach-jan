/* Copie ici les fichiers partagés avec l'autre app : polices, texture, alphabet, broderies déjà faites. */
import fs from 'fs'; import path from 'path'
const D = path.dirname(new URL(import.meta.url).pathname), S = D + '/../public', L = JSON.parse(fs.readFileSync(D + '/src/data/lex.json', 'utf8'))
const cp = (a, b = a) => { fs.mkdirSync(path.dirname(`${D}/public/${b}`), { recursive: true }); fs.copyFileSync(`${S}/${a}`, `${D}/public/${b}`) }
for (const f of ['hj', 'hja', 'rb', 'vz']) cp(`f/${f}.woff2`)
cp('i/felt.webp'); cp('v/ab.bin'); cp('v/s.bin')
const u = new Set([...L.W.map(w => w.p), ...L.T.map(t => t.p), 'u4-1', 'ux-4', 'ux-5', 'ux-10', 'ux-2', ...Array.from({ length: 12 }, (_, i) => `ub-${i + 1}`)].filter(p => p && p[0] === 'u'))
for (const p of u) { cp(`p/${p}.webp`); cp(`p/t/${p}.webp`) }
console.log(u.size, 'broderies partagées')
