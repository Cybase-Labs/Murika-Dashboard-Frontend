import { build } from 'esbuild'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = await mkdtemp(join(tmpdir(), 'murika-contact-read-'))
try {
 const outfile = join(dir, 'check.mjs')
 await build({ entryPoints:['src/api/contact-list.test.ts'], outfile, bundle:true, platform:'node', format:'esm', banner:{ js:"import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }, define:{ 'import.meta.env':JSON.stringify({ VITE_PUBLIC_API_BASE_URL:'https://contact.test/api' }) } })
 await import(pathToFileURL(outfile).href)
} finally { await rm(dir, { recursive:true, force:true }) }
