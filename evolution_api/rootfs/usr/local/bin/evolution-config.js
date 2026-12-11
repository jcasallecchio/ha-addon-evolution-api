#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const options = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const required = ['api_key','server_url','database_host','database_name','database_user','database_password'];
for (const key of required) if (typeof options[key] !== 'string' || !options[key].trim()) throw new Error(`Required option is missing: ${key}`);
if (!Number.isInteger(Number(options.database_port)) || Number(options.database_port) < 1 || Number(options.database_port) > 65535) throw new Error('database_port must be between 1 and 65535');
if (!/^https?:\/\//.test(options.server_url)) throw new Error('server_url must begin with http:// or https://');
const serviceOrigin = new URL(options.server_url).origin;
if (/[\s/?#@]/.test(options.database_host)) throw new Error('database_host must be a hostname or IP address without a port or URL characters');
const databaseHost = options.database_host.includes(':') && !options.database_host.startsWith('[') ? `[${options.database_host}]` : options.database_host;
if (!['mysql','postgresql'].includes(options.database_provider)) throw new Error('database_provider must be mysql or postgresql');
if (!['local','external'].includes(options.cache_mode)) throw new Error('cache_mode must be local or external');
if (options.cache_mode === 'external' && !/^rediss?:\/\//.test(options.redis_uri || '')) throw new Error('External cache mode requires redis:// or rediss:// redis_uri');
const env = {
  AUTHENTICATION_API_KEY: options.api_key, SERVER_URL: options.server_url,
  DATABASE_PROVIDER: options.database_provider,
  DATABASE_CONNECTION_URI: `${options.database_provider === 'mysql' ? 'mysql' : 'postgresql'}://${encodeURIComponent(options.database_user)}:${encodeURIComponent(options.database_password)}@${databaseHost}:${Number(options.database_port)}/${encodeURIComponent(options.database_name)}${options.database_provider === 'postgresql' ? '?schema=evolution_api' : ''}`,
  DATABASE_CONNECTION_CLIENT_NAME: 'home_assistant_evolution_api',
  DATABASE_SAVE_DATA_INSTANCE: String(options.save_instances),
  DATABASE_SAVE_DATA_NEW_MESSAGE: String(options.save_messages),
  DATABASE_SAVE_MESSAGE_UPDATE: String(options.save_message_updates),
  DATABASE_SAVE_DATA_CONTACTS: String(options.save_contacts),
  DATABASE_SAVE_DATA_CHATS: String(options.save_chats),
  DATABASE_SAVE_DATA_HISTORIC: String(options.save_historic),
  CACHE_REDIS_ENABLED: String(options.cache_mode === 'external'),
  CACHE_REDIS_URI: options.cache_mode === 'external' ? options.redis_uri : '',
  CACHE_LOCAL_ENABLED: String(options.cache_mode === 'local'),
  LOG_LEVEL: options.log_level || 'ERROR,WARN,INFO,LOG', TZ: options.timezone || 'UTC',
  DOCKER_ENV: 'true', SERVER_TYPE: 'http', SERVER_PORT: '8081',
  CORS_ORIGIN: [...new Set([serviceOrigin, ...(options.cors_origins || 'http://homeassistant.local:8123').split(',').map(origin => origin.trim()).filter(Boolean)])].join(','),
  CORS_CREDENTIALS: 'false',
};
for (const [key, value] of Object.entries(env)) process.env[key] = value;
// Supervisor launches the service script in a separate process; persist only generated variables in a mode-0600 env file.
const output = Object.entries(env).map(([k,v]) => `${k}:${Buffer.from(String(v), 'utf8').toString('base64')}`).join('\n') + '\n';
fs.writeFileSync(process.env.EVOLUTION_ENV_PATH || '/data/evolution.env', output, {mode: 0o600});
