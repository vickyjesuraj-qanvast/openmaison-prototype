// Which source files no entry point reaches. Usage: node reach.mjs <repo>
import { build } from 'esbuild'
import fs from 'node:fs'; import path from 'node:path'
const root = path.resolve(process.argv[2])
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p, out) : out.push(p) } return out }
const SPECIAL = /^(page|layout|loading|error|not-found|global-error|global-not-found|route|template|default|forbidden|unauthorized|opengraph-image|twitter-image|icon|apple-icon|sitemap|robots|manifest)\.(tsx?|jsx?)$/
const entries = walk(path.join(root, 'app')).filter((f) => SPECIAL.test(path.basename(f)))
for (const f of ['proxy.ts', 'middleware.ts', 'next.config.ts', 'instrumentation.ts', 'instrumentation-client.ts', 'drizzle.config.ts']) if (fs.existsSync(path.join(root, f))) entries.push(path.join(root, f))
for (const d of ['scripts']) if (fs.existsSync(path.join(root, d))) entries.push(...walk(path.join(root, d)).filter((f) => /\.(m?[tj]sx?)$/.test(f)))
const r = await build({ absWorkingDir: root, entryPoints: entries, bundle: true, write: false, metafile: true, platform: 'node', format: 'esm', packages: 'external', outdir: '/tmp/never', logLevel: 'silent', jsx: 'automatic', tsconfig: path.join(root, 'tsconfig.json'),
  loader: { '.css': 'empty', '.module.css': 'empty', '.svg': 'empty', '.png': 'empty', '.jpg': 'empty', '.woff2': 'empty', '.json': 'json', '.md': 'empty', '.sql': 'empty' } , splitting: true }).catch((e) => { console.error(e.errors?.slice(0, 5)); process.exit(2) })
const reached = new Set(Object.keys(r.metafile.inputs).map((p) => path.resolve(root, p)))
const src = ['app', 'components', 'lib', 'hooks'].filter((d) => fs.existsSync(path.join(root, d))).flatMap((d) => walk(path.join(root, d))).filter((f) => /\.(tsx?|css)$/.test(f) && !/\.d\.ts$/.test(f))
const unreached = src.filter((f) => !reached.has(f)).map((f) => path.relative(root, f))
fs.writeFileSync(path.join(process.argv[3] ?? '.', 'unreached.txt'), unreached.join('\n') + '\n')
console.log(`entries ${entries.length} · reached ${reached.size} · source files ${src.length} · unreached ${unreached.length}`)
