// Callout server entry point.  npm start
const config = require('./config');
const Store = require('./store');
const { createApp } = require('./app');

const cfg = config.load();
const store = Store.create(cfg.redisUrl);
const app = createApp({ cfg, store });

app.server.listen(cfg.port, () => {
  const mode = cfg.twilio.enabled ? `twilio, ${cfg.engine} rival` : 'browser (no Twilio keys)';
  console.log(`Callout on http://localhost:${cfg.port}  mode: ${mode}  store: ${cfg.redisUrl ? 'redis' : 'memory'}`);
  if (cfg.twilio.enabled) {
    if (!cfg.publicUrl) console.log('PUBLIC_URL is not set: webhook URLs will use the Host header of each request.');
    if (!cfg.requireVerify && !cfg.allowed.length)
      console.warn('WARNING: neither phone verification (TWILIO_VERIFY_SERVICE_SID) nor ALLOWED_NUMBERS is set: anyone who can open the game can make it call any number.');
    if (cfg.engine === 'live') console.log(`Live rival: ${cfg.rival.model}, effort ${cfg.rival.effort}, voice ${cfg.rival.ttsProvider}`);
  }
});

let stopping = false;
function shutdown(sig) {
  if (stopping) return; stopping = true;
  console.log(`${sig}: closing`);
  app.matches.drain();
  app.server.close(() => store.close().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref(); // calls in progress get 10 s
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
