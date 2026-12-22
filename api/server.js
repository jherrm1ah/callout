// Vercel entry point: every API call, Twilio webhook and websocket runs through this one function.
// The game page itself is a static file (dist/index.html). See vercel.json for the routes.
const config = require('../server/config');
const Store = require('../server/store');
const { createApp } = require('../server/app');

const cfg = config.load();
if (!cfg.redisUrl) console.warn('REDIS_URL is not set: private matches and phone calls need it on Vercel, where requests are spread over several instances.');
const app = createApp({ cfg, store: Store.create(cfg.redisUrl) });
process.on('SIGTERM', () => app.matches.drain());

module.exports = app.server;
