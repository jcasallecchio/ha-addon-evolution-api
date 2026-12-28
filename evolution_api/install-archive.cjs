const fs = require('node:fs')
const path = 'node_modules/baileys/lib/Socket/chats.js'
const anchor = '        appPatch,'
const source = fs.readFileSync(path, 'utf8')
if (source.split(anchor).length !== 2) throw Error('Unexpected Baileys socket')
fs.writeFileSync(path, source.replace(anchor, () => anchor + '\n' + fs.readFileSync('/opt/archive-read.inc', 'utf8')))