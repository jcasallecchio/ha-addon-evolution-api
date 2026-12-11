#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const appRoot = process.env.EVOLUTION_APP_ROOT || '/evolution';
const packageFile = path.join(appRoot, 'package.json');
const lockFile = path.join(appRoot, 'package-lock.json');
const overrides = {
  'fast-xml-parser@5.2.5': '5.3.5',
  minio: { 'fast-xml-parser': '4.5.4' },
  'protobufjs@^7.2.4': '7.5.5',
  libsignal: { protobufjs: '6.11.6' },
  express: { 'proxy-addr': '2.0.8' },
};
const expected = {
  'node_modules/baileys': {
    version: '7.0.0-rc12',
    integrity: 'sha512-kttfToIBUKJb5hn57GspFbtlGaOp8wwhij7F8JRtduIL6vIODL5ze7XnsQKT73QwgFOGdJYXAT01x6rz9NNijg==',
  },
  'node_modules/fast-xml-parser': {
    version: '5.3.5',
    integrity: 'sha512-JeaA2Vm9ffQKp9VjvfzObuMCjUYAp5WDYhRYL5LrBPY/jUDlUtOvDfot0vKSkB9tuX885BDHjtw4fZadD95wnA==',
  },
  'node_modules/minio/node_modules/fast-xml-parser': {
    version: '4.5.4',
    integrity: 'sha512-jE8ugADnYOBsu1uaoayVl1tVKAMNOXyjwvv2U6udEA2ORBhDooJDWoGxTkhd4Qn4yh59JVVt/pKXtjPwx9OguQ==',
  },
  'node_modules/protobufjs': {
    version: '7.5.5',
    integrity: 'sha512-3wY1AxV+VBNW8Yypfd1yQY9pXnqTAN+KwQxL8iYm3/BjKYMNg4i0owhEe26PWDOMaIrzeeF98Lqd5NGz4omiIg==',
  },
  'node_modules/libsignal/node_modules/protobufjs': {
    version: '6.11.6',
    integrity: 'sha512-k8BHqgPBOtrlougZZqF2uUk5Z7bN8f0wj+3e8M3hvtSv0NBAz4VBy5f6R5Nxq/l+i7mRFTgNZb2trxqTpHNY/A==',
  },
  'node_modules/proxy-addr': {
    version: '2.0.8',
    integrity: 'sha512-5nnx0yGyVUcY6t9RnWcARWtwT9F1D8O9rt08htPvnd49W1IgZtmLkhu9WfMzQj1cFxjHIO6connUNVW5k7AVyQ==',
  },
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function fail(message) {
  process.stderr.write(`[security-deps] ${message}\n`);
  process.exit(1);
}

const action = process.argv[2];
if (action === 'apply') {
  const manifest = readJson(packageFile);
  if (manifest.version !== '2.3.8' || manifest.dependencies?.baileys !== '7.0.0-rc.9') {
    fail('The pinned upstream package metadata does not match Evolution API v2.3.8.');
  }
  manifest.dependencies.baileys = '7.0.0-rc12';
  manifest.overrides = { ...manifest.overrides, ...overrides };
  fs.writeFileSync(packageFile, `${JSON.stringify(manifest, null, 2)}\n`);
} else if (action === 'verify') {
  const lock = readJson(lockFile);
  if (lock.packages?.['']?.version !== '2.3.8') {
    fail('The generated lockfile no longer targets Evolution API v2.3.8.');
  }
  for (const [name, target] of Object.entries(expected)) {
    const resolved = lock.packages?.[name];
    if (resolved?.version !== target.version || resolved?.integrity !== target.integrity) {
      fail(`${name} must resolve to the pinned ${target.version} package integrity.`);
    }
  }
} else {
  fail('Usage: evolution-security-dependencies.js apply|verify');
}
