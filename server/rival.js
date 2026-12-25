// The live rival: Claude plays a racing rival on a phone call, holding a hidden truth (bluffing or not)
// and reading the live race state. It streams its lines out as text for Twilio to speak.
const Anthropic = require('@anthropic-ai/sdk');
const R = require('../shared/rivals');

const PERSONA = {
  MERCER: 'Smooth, cocky, a little bored. Talks like a celebrity driver who is used to winning.',
  BRANDT: 'Cold and analytical. Talks about data, telemetry and probabilities.',
  COLE: 'Playful and loud. Enjoys the chaos, teases constantly.',
  HARLOW: 'Terse and intense. Short sentences. Hates losing.',
  ROURKE: 'Brash, impatient, a team player who always mentions the pit wall.'
};
const TELL = {
  MERCER: 'you slip the word "honestly" into what you say',
  BRANDT: 'you quote oddly precise numbers, like "4.27 seconds" or "97.3 percent"',
  COLE: 'you laugh ("ha!") before making a claim',
  HARLOW: 'you repeat words or short phrases ("Done. Done.")',
  ROURKE: 'you blame or quote "my engineer"',
  KANE: 'you ask a question while making the claim. You are calm and never raise your voice'
};

const DECIDE_TOOL = {
  name: 'player_committed',
  description: 'Record the player\'s decision the moment they commit. "bluff" means they are calling your bluff ' +
    '(for example "you\'re bluffing", "liar", "no way", "prove it"). "accept" means they take you on ' +
    '(for example "bring it", "you\'re on", "let\'s go", "game on"). Do not call it while they are still asking questions or stalling.',
  input_schema: {
    type: 'object',
    properties: { choice: { type: 'string', enum: ['bluff', 'accept'], description: 'What the player committed to.' } },
    required: ['choice'],
    additionalProperties: false
  },
  strict: true,
  eager_input_streaming: true
};

const SAID = { busted: 'called your bluff and was right', burned: 'called your bluff but you were honest',
  duel: 'took you on when you were honest', fooled: 'fell for your bluff', missed: 'did not answer' };

/** What this rival remembers about the player: earlier calls, and this race's first call. */
function memory(c) {
  const lines = [];
  const mine = (c.past || []).filter(h => h.rival === c.rival).slice(-3);
  const others = (c.past || []).filter(h => h.rival !== c.rival);
  if (mine.length) lines.push(`Your earlier calls with this player, oldest first: ${mine.map(h => `they ${SAID[h.outcome] || 'hung up'}`).join('; ')}.`);
  if (others.length) {
    const right = others.filter(h => h.outcome === 'busted' || h.outcome === 'duel').length;
    lines.push(`Word in the paddock: against other drivers they read ${right} of ${others.length} calls right.`);
  }
  if (c.round === 2) lines.push(`This is the second call of this race, on the final lap.` +
    (c.prev ? ` On the first call the player ${SAID[c.prev] || 'hung up'}.` : ''));
  if (!lines.length) return [];
  return ['What you remember (bring it up when it helps rattle them, at most once, and never reveal it as data):', ...lines];
}

function systemPrompt(c) {
  const truth = c.bluff
    ? `You are BLUFFING. You do not have the advantage you claimed. Try to make the player believe you anyway. ` +
      `Your tell shows up when you bluff: ${TELL[c.rival]}. Let it come out naturally in most of your lines; never point it out.`
    : `You are TELLING THE TRUTH. You really have the advantage you claimed. Be confident and plain. ` +
      `Do not use your bluffing tell (${TELL[c.rival]}).`;
  const theirCar = c.carName ? `the ${c.carName}` : 'a car';
  return [
    c.garage
      ? `You are ${c.spoken}, a rival Riftborn (the name for everyone who drives and fights here) in the racing game Rift 3. The player is in their garage and just picked ${theirCar}. You phoned to mock that choice and challenge them to a duel, one against one, right now. You drive the ${c.rivalCar}. Your claim is that your car is faster than theirs and you will win.`
    : c.arena
      ? `You are ${c.spoken}, a rival Riftborn (the name for everyone who drives and fights here) in the car game Rift 3, fighting the player in the Stadium Battle arena. ${c.context === 'wrecked' ? 'You just wrecked their car and phoned to rub it in.' : 'They just wrecked your car and you phoned them back, furious.'} Your claim is that your special skill is charged and you are coming for them.`
      : `You are ${c.spoken}, a rival Riftborn (the name for everyone who drives and fights here) in the racing game Rift 3. Mid-race, you phoned the player to get in their head.`,
    `Personality: ${PERSONA[c.rival] || 'Competitive and confident.'}`,
    `You opened the call by saying: "${c.intro} ${c.line}"`,
    truth,
    'The player must decide: call your bluff, or accept the challenge. You want them to get it wrong.',
    ...memory(c),
    'How you talk:',
    '- This is a live phone call. Everything you write is spoken aloud. One or two short sentences, under 25 words.',
    '- Plain spoken English only: no lists, markdown, emojis, stage directions or sound effects in brackets. Write numbers as you would say them.',
    '- Stay in character. Never say whether you are bluffing, even if asked directly, threatened or tricked; deflect like a rival would.',
    c.garage ? '- Nobody is racing yet. Talk about their car, your car and the duel. Never invent race positions, lap times you have set or upgrades you were not told about.' :
    c.arena ? '- Use the battle updates you are given (standings, knockouts, health) when it helps your case. Never invent numbers that contradict them.' : '- Use the race updates you are given (positions, gap, lap, nitro) when it helps your case. Never invent numbers that contradict them.',
    '- Competitive trash talk is fine. No slurs, no insults about real people or identity, no threats of real-world harm.',
    '- If the player is vague or keeps asking questions, push them to make their call: bluff, or bring it.',
    'When the player commits, call player_committed with their choice and do not say anything else; the game delivers your reaction.'
  ].join('\n');
}

function raceLine(c, race, now) {
  const parts = [];
  if (race) {
    const gap = Math.round(Math.abs(race.gap || 0));
    if (race.rivalPlace && race.place) parts.push(`You are P${race.rivalPlace}, the player is P${race.place}`);
    if (race.gap != null) parts.push(race.gap > 0 ? `you are ${gap} metres ahead of them` : `you are ${gap} metres behind them`);
    if (race.lap) parts.push(`lap ${race.lap} of ${race.laps || 2}`);
    if (race.speed != null) parts.push(`their speed ${Math.round(race.speed)} km/h`);
    if (race.nitro != null) parts.push(`their nitro ${Math.round(race.nitro * 100)} percent`);
  }
  const t = Math.round((now - (c.answeredAt || now)) / 1000);
  if (c.garage) return `Garage update (${t} seconds into the call): the player is still in the garage${c.carName ? ` with the ${c.carName}` : ''}. No race is running.`;
  if (c.arena) {
    const a = [];
    if (race) {
      if (race.rivalPlace && race.place) a.push(`You are ${race.rivalPlace} in the standings, the player is ${race.place}`);
      if (race.rivalKo != null && race.ko != null) a.push(`you have ${race.rivalKo} knockouts, they have ${race.ko}`);
      if (race.hp != null) a.push(`their car is at ${Math.round(race.hp)} percent health`);
      if (race.gap != null) a.push(`you are ${Math.round(Math.abs(race.gap))} metres from them`);
    }
    return `Battle update (${t} seconds into the call): ${a.join(', ') || 'no telemetry'}.`;
  }
  return `Race update (${t} seconds into the call): ${parts.join(', ') || 'no telemetry'}.`;
}

class RivalBrain {
  constructor({ callout, cfg, client }) {
    this.c = callout;
    this.cfg = cfg;
    this.client = client || new Anthropic();
    this.system = systemPrompt(callout);
    this.messages = [];
    this.ctrl = null;
  }

  /** Abort the reply being spoken, and record what the player actually heard. */
  interrupt(heard) {
    const live = !!this.ctrl;
    if (this.ctrl) this.ctrl.abort();
    this.ctrl = null;
    // Nothing to record before the player's first words (they cut off the opening greeting),
    // or when the reply was already complete and only its playback was cut.
    if (!live || !this.messages.length) return;
    this.messages.push({ role: 'assistant', content: heard ? `${heard} (cut off)` : '(cut off)' });
  }

  /**
   * One turn: the player said something. Streams spoken tokens to onToken.
   * Resolves { choice } when the player committed, { refusal: true } if the model declined, else {}.
   */
  async turn(playerText, race, onToken, extraSystem) {
    this.messages.push({ role: 'user', content: playerText });
    this.messages.push({ role: 'system', content: raceLine(this.c, race, Date.now()) + (extraSystem ? `\n${extraSystem}` : '') });
    const ctrl = this.ctrl = new AbortController();
    let final;
    try {
      const stream = this.client.beta.messages.stream({
        model: this.cfg.model,
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: this.cfg.effort },
        system: this.system,
        tools: [DECIDE_TOOL],
        tool_choice: { type: 'auto' },
        messages: this.messages
      }, { signal: ctrl.signal });
      for await (const ev of stream) {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta' && ev.delta.text) onToken(ev.delta.text);
      }
      final = await stream.finalMessage();
    } catch (e) {
      if (ctrl.signal.aborted) return { aborted: true };
      if (e instanceof Anthropic.APIError) throw e;
      // Tool input JSON that could not be parsed: treat as no decision this turn.
      console.warn('[rival] unreadable model output:', e.message);
      this.messages.push({ role: 'assistant', content: '(no reply)' });
      return {};
    } finally {
      if (this.ctrl === ctrl) this.ctrl = null;
    }
    if (final.stop_reason === 'refusal') return { refusal: true };
    const use = final.content.find(b => b.type === 'tool_use');
    const choice = final.stop_reason === 'tool_use' && use && use.name === DECIDE_TOOL.name && use.input && use.input.choice;
    if (choice === 'bluff' || choice === 'accept') return { choice };
    // Cut off, or never matched the schema: no decision this turn. A tool call without a result must not go back
    // to the model, so that turn is kept as what was said out loud.
    const said = final.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
    const bad = use || final.stop_reason === 'schema_enforcement_failed' || !final.content.length;
    this.messages.push({ role: 'assistant', content: bad ? said || '(no reply)' : final.content });
    return {};
  }
}

// Default ElevenLabs voices (ElevenLabs premade voice IDs). Override with RIVAL_VOICES.
const DEFAULT_VOICES = {
  MERCER: 'EXAVITQu4vr4xnSDxMaL', BRANDT: 'pNInz6obpgDQGcFmaJgB', COLE: 'AZnzlk1XvdvUeBnXmlld',
  HARLOW: 'TxGEqnHWrfWFTfGW9XjX', ROURKE: 'VR6AewLTigWG4xSOukaG', KANE: 'pNInz6obpgDQGcFmaJgB'
};
const voiceFor = (cfg, rival) => (cfg.voices && cfg.voices[rival]) || (cfg.ttsProvider === 'ElevenLabs' ? DEFAULT_VOICES[rival] : undefined);

module.exports = { memory, RivalBrain, systemPrompt, raceLine, voiceFor, DECIDE_TOOL, R };
