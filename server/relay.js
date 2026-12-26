// Twilio ConversationRelay WebSocket: Twilio does speech-to-text and text-to-speech,
// we hold the conversation. Message shapes follow Twilio's ConversationRelay protocol:
//   in:  setup, prompt {voicePrompt,last}, interrupt {utteranceUntilInterrupt}, dtmf {digit}, error
//   out: text {token,last,interruptible}, end {handoffData}
const { WebSocketServer } = require('ws');
const { validRelay } = require('./auth');
const { RivalBrain } = require('./rival');
const { Callouts } = require('./callouts');
const R = require('../shared/rivals');
const STRONG = /\b(bluff\w*|liar|lying|bring it|you'?re on|game on)\b/i;

function attachRelay(server, { cfg, callouts, makeClient, log = console, metrics }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  server.on('upgrade', async (req, socket, head) => {
    let url; try { url = new URL(req.url, 'http://x'); } catch (e) { return socket.destroy(); }      // an address like "//" cannot be read
    if (url.pathname === '/race') return; // private matches, see match.js
    if (url.pathname !== '/relay') return socket.destroy();
    const id = url.searchParams.get('id');
    if (!validRelay(cfg.secret, id, url.searchParams.get('k'))) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); return socket.destroy();
    }
    const c = await callouts.get(id).catch(() => null);
    if (!c || Callouts.isDone(c)) { socket.write('HTTP/1.1 410 Gone\r\n\r\n'); return socket.destroy(); }
    wss.handleUpgrade(req, socket, head, ws => runSession(ws, c));
  });

  function runSession(ws, c) {
    const brain = new RivalBrain({ callout: c, cfg: cfg.rival, client: makeClient && makeClient() });
    let done = false, busy = null, pushed = false;
    const send = m => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m)); };
    const say = (text, last = true, interruptible = true) => send({ type: 'text', token: text, last, interruptible });
    const startedAt = Date.now();

    // Give the player a deadline, then hang up.
    const nudge = setTimeout(() => { pushed = true; }, Math.max(5, cfg.rival.maxSeconds - 20) * 1000);
    const deadline = setTimeout(() => conclude('none', '', "Out of time. I'll take that as fear.").catch((e) => log.error('[relay]', e.message)), cfg.rival.maxSeconds * 1000);

    async function conclude(choice, heard, lineOverride) {
      if (done) return; done = true;
      clearTimeout(nudge); clearTimeout(deadline);
      if (busy) brain.interrupt('');
      await callouts.finish(c.id, choice, heard);
      const fresh = await callouts.get(c.id);
      if (metrics && fresh && fresh.outcome) metrics.inc('outcomes', { engine: 'live', outcome: fresh.outcome.key });
      const reply = lineOverride || (fresh && fresh.outcome ? fresh.outcome.reply : R.OUTCOMES.missed.reply);
      say(reply, true, false);
      await callouts.addLine(c.id, 'rival', reply).catch(() => {});
      // let the reaction play before closing the session (about 70 ms per character)
      setTimeout(() => { send({ type: 'end', handoffData: JSON.stringify({ id: c.id, choice }) }); }, 1200 + reply.length * 70).unref();
    }

    async function onPrompt(text) {
      if (done) return;
      await callouts.addLine(c.id, 'player', text).catch(() => {});
      if (busy) brain.interrupt('');
      const fresh = await callouts.get(c.id);
      const extra = pushed ? 'Time is nearly up. Demand that they make their call right now: bluff, or bring it.' : '';
      let spoken = '';
      const t0 = Date.now();
      const run = busy = brain.turn(text, fresh && fresh.race, tok => {
        if (!spoken && metrics) metrics.observe('rival_first_token', Date.now() - t0);   // how long the player waits
        spoken += tok; say(tok, false);
      }, extra)
        .catch(e => { log.error('[relay] model error:', e.message); if (metrics) metrics.inc('model_errors', { status: e.status || 'none' }); return { error: true }; });
      const res = await run;
      if (busy === run) busy = null;
      if (res.aborted || done) return;
      if (spoken) { say('', true); await callouts.addLine(c.id, 'rival', spoken).catch(() => {}); }
      if (res.choice) return conclude(res.choice, text);
      if (res.refusal || res.error) return conclude('none', text, "Line's breaking up. See you at the finish.");
      if (!spoken) say('Well? Bluff, or bring it?');
    }

    let setupDone, ready = new Promise(r => { setupDone = r; });
    setTimeout(() => setupDone(), 3000).unref(); // never wait forever for setup
    ws.on('message', async raw => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      try {
        if (m.type !== 'setup') await ready;
        if (m.type === 'setup') {
          await callouts.setStatus(c.id, 'talking', { callSid: m.callSid, answeredAt: Date.now() });
          brain.c.answeredAt = Date.now();
          await callouts.addLine(c.id, 'rival', `${c.intro} ${c.line}`);
          setupDone();
        } else if (m.type === 'prompt' && m.last !== false && m.voicePrompt) {
          // Words the player said count first: they may commit outright.
          // Only unambiguous short answers skip the model ("yeah right" is sarcasm, not a yes).
          const quick = STRONG.test(m.voicePrompt) && /^\W*([\w']+\W*){1,5}$/.test(m.voicePrompt) ? R.parseChoice(m.voicePrompt) : 'none';
          if (quick !== 'none') {
            await callouts.addLine(c.id, 'player', m.voicePrompt).catch(() => {});
            return conclude(quick, m.voicePrompt);
          }
          await onPrompt(m.voicePrompt);
        } else if (m.type === 'dtmf') {
          const choice = R.parseChoice('', m.digit);
          if (choice !== 'none') await conclude(choice, `pressed ${m.digit}`);
        } else if (m.type === 'interrupt') {
          if (busy) brain.interrupt(m.utteranceUntilInterrupt || '');
        } else if (m.type === 'error') {
          log.warn('[relay] Twilio reported:', m.description);
        }
      } catch (e) { log.error('[relay]', e); }
    });
    ws.on('close', () => {
      clearTimeout(nudge); clearTimeout(deadline);
      if (!done) callouts.finish(c.id, 'none', '').catch(() => {});
      log.info && log.info(`[relay] ${c.id} closed after ${Math.round((Date.now() - startedAt) / 1000)} s`);
    });
  }
  return wss;
}

module.exports = { attachRelay };
