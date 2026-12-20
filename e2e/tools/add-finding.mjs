// node tools/add-finding.mjs <file.json> : merges findings (by id) into findings/<product>.json
import fs from 'node:fs'
const [target, src] = process.argv.slice(2); const list = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : []
for (const f of JSON.parse(fs.readFileSync(src, 'utf8'))) { const i = list.findIndex((x) => x.id === f.id); if (i < 0) list.push(f); else list[i] = f }
fs.writeFileSync(target, JSON.stringify(list, null, 2) + '\n'); console.log(list.length, 'findings')
