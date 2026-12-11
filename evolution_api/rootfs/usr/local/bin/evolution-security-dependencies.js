#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const appRoot = process.env.EVOLUTION_APP_ROOT || '/evolution';
const packageFile = path.join(appRoot, 'package.json');
const lockFile = path.join(appRoot, 'package-lock.json');
const overrides = {
  'cross-spawn': '7.1.0',
  'fast-xml-parser@5.2.5': '5.3.5',
  minio: { 'fast-xml-parser': '4.5.4' },
  'protobufjs@^7.2.4': '7.5.5',
  libsignal: { protobufjs: '6.11.6' },
  express: { 'proxy-addr': '2.0.8' },
};
const allowScripts = {
  '@ffmpeg-installer/linux-x64@4.1.0': true,
  '@prisma/client@6.19.0': true,
  '@prisma/engines@6.19.0': true,
  '@scarf/scarf@1.4.0': false,
  'baileys@7.0.0-rc12': true,
  'esbuild@0.25.12': false,
  'esbuild@0.27.0': false,
  'prisma@6.19.0': true,
  'protobufjs@6.11.6': true,
  'protobufjs@7.5.5': true,
  'sharp@0.34.5': true,
};
const expected = {
  baileys: {
    version: '7.0.0-rc12',
    integrity: 'sha512-kttfToIBUKJb5hn57GspFbtlGaOp8wwhij7F8JRtduIL6vIODL5ze7XnsQKT73QwgFOGdJYXAT01x6rz9NNijg==',
  },
  'fast-xml-parser@5': {
    version: '5.3.5',
    integrity: 'sha512-JeaA2Vm9ffQKp9VjvfzObuMCjUYAp5WDYhRYL5LrBPY/jUDlUtOvDfot0vKSkB9tuX885BDHjtw4fZadD95wnA==',
  },
  'fast-xml-parser@4': {
    version: '4.5.4',
    integrity: 'sha512-jE8ugADnYOBsu1uaoayVl1tVKAMNOXyjwvv2U6udEA2ORBhDooJDWoGxTkhd4Qn4yh59JVVt/pKXtjPwx9OguQ==',
  },
  'protobufjs@7': {
    version: '7.5.5',
    integrity: 'sha512-3wY1AxV+VBNW8Yypfd1yQY9pXnqTAN+KwQxL8iYm3/BjKYMNg4i0owhEe26PWDOMaIrzeeF98Lqd5NGz4omiIg==',
  },
  'protobufjs@6': {
    version: '6.11.6',
    integrity: 'sha512-k8BHqgPBOtrlougZZqF2uUk5Z7bN8f0wj+3e8M3hvtSv0NBAz4VBy5f6R5Nxq/l+i7mRFTgNZb2trxqTpHNY/A==',
  },
  'proxy-addr': {
    version: '2.0.8',
    integrity: 'sha512-5nnx0yGyVUcY6t9RnWcARWtwT9F1D8O9rt08htPvnd49W1IgZtmLkhu9WfMzQj1cFxjHIO6connUNVW5k7AVyQ==',
  },
  'cross-spawn': {
    version: '7.1.0',
    integrity: 'sha512-/PHUIV1x/hZLpJN8KmyV2aYkT8pll4RjQ59TmhwkL/9B4HdOtlBQ2pos6iB2cfVRzpGHk3HXlRa8sdVYrPjIYw==',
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
  manifest.allowScripts = { ...manifest.allowScripts, ...allowScripts };
  fs.writeFileSync(packageFile, `${JSON.stringify(manifest, null, 2)}\n`);
} else if (action === 'verify') {
  const lock = readJson(lockFile);
  if (lock.packages?.['']?.version !== '2.3.8') {
    fail('The generated lockfile no longer targets Evolution API v2.3.8.');
  }
  for (const [selector, target] of Object.entries(expected)) {
    const [name, major] = selector.split('@');
    const packages = Object.entries(lock.packages || {}).filter(([location]) =>
      location === `node_modules/${name}` || location.endsWith(`/node_modules/${name}`),
    );
    if (!packages.some(([, resolved]) => resolved.version === target.version && resolved.integrity === target.integrity)) {
      const found = packages.map(([location, resolved]) => `${location}=${resolved.version || 'unknown'}`).join(', ') || 'missing';
      fail(`${selector} must resolve to pinned ${target.version} with the expected integrity; found ${found}.`);
    }
    const vulnerableVersions = {
      baileys: ['7.0.0-rc.9'],
      'cross-spawn': ['7.0.6'],
      'fast-xml-parser': major === '4' ? ['4.5.3'] : ['5.2.5'],
      protobufjs: major === '6' ? ['6.8.8'] : ['7.5.4'],
      'proxy-addr': ['2.0.7'],
    }[name] || [];
    if (packages.some(([, resolved]) => vulnerableVersions.includes(resolved.version))) {
      fail(`${selector} still contains a known vulnerable package version.`);
    }
  }
} else if (action === 'verify-runtime') {
  const statusHandler = path.join(appRoot, 'node_modules/baileys/lib/Socket/messages-recv.js');
  if (!fs.existsSync(statusHandler)) fail('The patched Baileys receive handler is missing after npm prune.');
  const source = fs.readFileSync(statusHandler, 'utf8');
  if (!source.includes("['status', handleStatus]") || !source.includes("ws.on('CB:status'")) {
    fail('The v2.3.8 status-stanza handler was lost when applying the patched Baileys version.');
  }
  const pending = [path.join(appRoot, 'node_modules')];
  const developmentTools = new Set(['tsx', 'esbuild', '@esbuild']);
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (developmentTools.has(entry.name)) {
        fail(`Development-only package remains in the runtime image: ${path.relative(appRoot, path.join(directory, entry.name))}.`);
      }
      pending.push(path.join(directory, entry.name));
    }
  }
} else {
  fail('Usage: evolution-security-dependencies.js apply|verify|verify-runtime');
}
