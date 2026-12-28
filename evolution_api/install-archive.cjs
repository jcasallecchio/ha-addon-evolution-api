const fs = require('node:fs')
const path = 'node_modules/baileys/lib/Socket/chats.js'
const anchor = '        appPatch,'
const source = fs.readFileSync(path, 'utf8')
if (source.split(anchor).length !== 2) throw Error('Unexpected Baileys socket')
fs.writeFileSync(path, source.replace(anchor, () => anchor + '\n' + fs.readFileSync(require('node:path').join(__dirname, 'archive-read.inc'), 'utf8')))
// Only decoded app-state archive actions carry this provenance. Local UI requests
// must never be interpreted as an independently observed WhatsApp state.
const utilsPath = 'node_modules/baileys/lib/Utils/chat-utils.js'
const utils = fs.readFileSync(utilsPath, 'utf8')
const archiveAnchor = '                archived: isArchived,'
if (utils.split(archiveAnchor).length !== 2) throw Error('Unexpected Baileys archive action')
fs.writeFileSync(utilsPath, utils.replace(archiveAnchor, archiveAnchor +
  `\n                archiveSyncOrigin: isInitialSync ? 'initial' : 'app-state',\n                archiveSyncValue: isArchived,`))
