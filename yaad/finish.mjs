/* Après la construction : écrans de lancement, liste des fichiers, gardien hors ligne. */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'
const ici = path.dirname(new URL(import.meta.url).pathname), D = process.env.YAAD_OUT ?? ici + '/../dist/yaad', all = [], walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : all.push(path.relative(D, p).split(path.sep).join('/')) } }
const S = [[430,932,3,'1290x2796'],[440,956,3,'1320x2868'],[402,874,3,'1206x2622'],[393,852,3,'1179x2556'],[390,844,3,'1170x2532'],[375,812,3,'1125x2436'],[428,926,3,'1284x2778'],[414,896,2,'828x1792']]
let h = fs.readFileSync(D + '/index.html', 'utf8'); h = h.replace('<!--LANCEMENT-->', S.map(([w, H, r, n]) => `<link rel="apple-touch-startup-image" media="(device-width:${w}px) and (device-height:${H}px) and (-webkit-device-pixel-ratio:${r}) and (orientation:portrait)" href="./i/l-${n}.jpg">`).join('\n')); fs.writeFileSync(D + '/index.html', h)
/* On n'emporte que les images vraiment utilisées. */
const src = ['app', 'accueil', 'tapis', 'programme', 'mots', 'niveau', 'run', 'exos', 'carnet', 'abc', 'code', 'ui', 'reglages', 'lib/prog'].map(f => fs.readFileSync(`${ici}/src/${f}.ts${fs.existsSync(`${ici}/src/${f}.tsx`) ? 'x' : ''}`, 'utf8')).join('\n'), L = JSON.parse(fs.readFileSync(ici + '/src/data/lex.json', 'utf8'))
const use = new Set([...L.W.map(w => w.p), ...L.T.map(t => t.p), ...(src.match(/\b(?:y\d+|u\d+|ux|ub)-\d+\b/g) ?? []), ...Array.from({ length: 12 }, (_, i) => `ub-${i + 1}`)])
for (const d of ['p', 'p/t']) for (const f of fs.readdirSync(`${D}/${d}`)) if (f.endsWith('.webp') && !use.has(f.slice(0, -5))) fs.rmSync(`${D}/${d}/${f}`)
for (const u of use) if (u && u[0] !== 'c' && !fs.existsSync(`${D}/p/${u}.webp`)) { console.error('image absente', u); process.exitCode = 1 }
walk(D); const skip = /^(sw\.js|files\.json|\.nojekyll|r\/|i\/l-|i\/icon-mask)/, F = all.filter(f => !skip.test(f)).sort().map(f => ['./' + f, crypto.createHash('sha1').update(fs.readFileSync(path.join(D, f))).digest('hex').slice(0, 9)])
const core = F.map(f => f[0]).filter(f => /^\.\/(index\.html|manifest|assets\/|f\/|i\/felt|i\/icon-1|v\/moi\.bin|p\/(t\/)?(y18|ub)-|s\/)/.test(f))
const sw = fs.readFileSync(ici + '/../sw.src.js', 'utf8').replace("NAME = 'groj'", "NAME = 'yaad'").replace(/.*l'app voisine.*\n/, ''); if (!sw.includes("'yaad'")) throw new Error('gardien')
fs.writeFileSync(D + '/files.json', JSON.stringify(F)); fs.writeFileSync(D + '/sw.js', sw.replace('__FILES__', JSON.stringify(F)).replace('__CORE__', JSON.stringify(core)))
const sz = l => (l.reduce((a, f) => a + fs.statSync(path.join(D, f)).size, 0) / 1e6).toFixed(1); console.log('Yaad :', F.length, 'fichiers', sz(F.map(f => f[0])), 'Mo, essentiel', core.length, sz(core), 'Mo')
