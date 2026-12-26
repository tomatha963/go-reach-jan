import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
/* Typographie française : espace insécable avant ? ! : ; » et après «. Pour le code, c'est un espace comme un autre. */
const insecables: Plugin = { name: 'insecables', enforce: 'pre', transform(c, id) { return /\/yaad\/src\/[^?]*\.tsx$/.test(id) ? c.replace(/ ([?!:;»])(?=[\s<'"`).]|$)/gm, '\u00a0$1').replace(/« /g, '«\u00a0') : null } }
export default defineConfig({ root: import.meta.dirname, plugins: [insecables, react()], base: './', server: { port: 5198, host: '127.0.0.1', fs: { allow: ['..'] } }, build: { target: 'es2022', assetsInlineLimit: 0, outDir: process.env.YAAD_OUT ?? '../dist/yaad', emptyOutDir: true } })
