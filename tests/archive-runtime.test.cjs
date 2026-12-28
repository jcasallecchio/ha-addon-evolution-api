const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('archive observations require explicit decoded provenance, including false', async () => {
  const { stripTypeScriptTypes } = require('node:module');
  const source = fs.readFileSync(path.join(__dirname, '../evolution_api/upstream/src/utils/chat-archive-state.ts'), 'utf8');
  const javascript = stripTypeScriptTypes(source);
  const { appStateArchiveObservation } = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));
  assert.deepEqual(appStateArchiveObservation({ archived: true }), {});
  assert.deepEqual(appStateArchiveObservation({ archiveSyncOrigin: 'local', archiveSyncValue: true }), {});
  assert.deepEqual(appStateArchiveObservation({ archiveSyncOrigin: 'app-state' }), {});
  for (const value of [true, false]) {
    const result = appStateArchiveObservation({ archiveSyncOrigin: 'app-state', archiveSyncValue: value });
    assert.equal(result.archived, value);
    assert.equal(result.archiveSource, 'app-state');
  }
});

test('build patch injects archive reader and action provenance into pinned anchors', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-patch-'));
  try {
    const socket = path.join(dir, 'node_modules/baileys/lib/Socket/chats.js');
    const utils = path.join(dir, 'node_modules/baileys/lib/Utils/chat-utils.js');
    fs.mkdirSync(path.dirname(socket), { recursive: true });
    fs.mkdirSync(path.dirname(utils), { recursive: true });
    fs.writeFileSync(socket, '        appPatch,');
    fs.writeFileSync(utils, '                archived: isArchived,');
    for (const file of ['install-archive.cjs', 'archive-read.inc'])
      fs.copyFileSync(path.join(__dirname, '../evolution_api', file), path.join(dir, file));
    execFileSync(process.execPath, [path.join(dir, 'install-archive.cjs')], { cwd: dir });
    assert.match(fs.readFileSync(socket, 'utf8'), /readRemoteArchives/);
    assert.match(fs.readFileSync(utils, 'utf8'), /archiveSyncValue: isArchived/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
