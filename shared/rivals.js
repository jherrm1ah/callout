/* Callout rivals: who calls you, what they claim, and what happens when you answer.
   Shared by the server (Twilio calls) and the game (in-browser phone fallback).
   Works as a CommonJS module and as a plain browser script (window.CALLOUT_RIVALS). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CALLOUT_RIVALS = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // The rivals used to have other names. What a player's own device remembers about them moves over once.
  const WAS = { NEONDAY: 'MERCER', FRACTAL: 'BRANDT', KADA: 'COLE', ORBIT: 'HARLOW', VOLT: 'ROURKE', OMEN: 'KANE' };
  if (typeof localStorage !== 'undefined') try {
    for (const k of ['apex-duels', 'callout-hist']) { const t = localStorage.getItem(k); if (t) { const n = t.replace(/"([A-Z]+)"/g, (m, w) => Object.prototype.hasOwnProperty.call(WAS, w) ? `"${WAS[w]}"` : m); if (n !== t) localStorage.setItem(k, n); } }
  } catch (e) { /* no storage here */ }

  // Each rival has a "tell": a habit that shows up when they bluff.
  // Players are never told the tells; they learn them race by race.
  // Keys match the bot names in the game (names[] in game/src/index.html).
  const RIVALS = {
    MERCER: {
      spoken: 'Jade Mercer', color: '#c9a227', drives: 'b8k', voice: 'Polly.Joanna-Neural', tell: 'says "honestly"',
      honest: {
        ahead: ["I've got a full bar of nitro and a clear road. You're not catching me.",
                "I'm pulling away on the next straight. Watch my tail lights."],
        behind: ["I'm right on your bumper with a full tank of boost. Next straight, I'm through.",
                 "I saved my nitro all lap for you. Check your mirrors."]
      },
      bluff: {
        ahead: ["Honestly? I've got so much nitro left I could lap you twice.",
                "I'm not even trying up here. Honestly, it's embarrassing for you."],
        behind: ["Honestly, I've got boost to spare. I'm passing you on the next straight.",
                 "I've been holding back all race. Honestly, you're already done."]
      }
    },
    BRANDT: {
      spoken: 'Elias Brandt', color: '#5d6b7a', drives: 'auron', voice: 'Polly.Brian-Neural', tell: 'quotes over-precise numbers',
      honest: {
        ahead: ["My tyres are fresh and my tank is full. You won't close the gap.",
                "I have the pace to hold you off. Don't waste your nitro."],
        behind: ["I'm faster than you through the next corner. I'm coming through.",
                 "I've got boost and a better line. Move over."]
      },
      bluff: {
        ahead: ["My telemetry says I'm exactly 4.27 seconds a lap faster. Mathematically, you've lost.",
                "Ninety-seven point three percent nitro remaining. You cannot win this."],
        behind: ["I'm 0.83 seconds faster per sector. I'll pass you in precisely 11 seconds.",
                 "Boost at 99.1 percent. My model gives you a 2.4 percent chance. Pull over."]
      }
    },
    COLE: {
      spoken: 'Sienna Cole', color: '#c4541c', drives: 'b8v', voice: 'Polly.Olivia-Neural', tell: 'laughs before the claim',
      honest: {
        ahead: ["You want this place? You'll have to earn it. I've got plenty left.",
                "I'm saving my boost for the last straight. Good luck."],
        behind: ["I'm faster than you and you know it. Next straight.",
                 "Full nitro, clean air coming. I'm taking your spot."]
      },
      bluff: {
        ahead: ["Ha! Ha ha. I've got a full tank. You'll never touch me.",
                "Ha ha! I'm cruising up here. Cruising!"],
        behind: ["Ha! I'm about to blow right past you. Full boost. Ha ha.",
                 "Ha ha ha. You hear that? That's a full tank of nitro behind you."]
      }
    },
    HARLOW: {
      spoken: 'Owen Harlow', color: '#7a5c43', drives: 'veyronis', voice: 'Polly.Stephen-Neural', tell: 'repeats themselves',
      honest: {
        ahead: ["I'm out of reach. My boost is full.",
                "Keep trying. I've got the pace and the nitro."],
        behind: ["I'm coming for you on the straight. Full boost.",
                 "You left the door open. I'm taking it."]
      },
      bluff: {
        ahead: ["Full tank. Full tank. You're not catching me. Not catching me.",
                "I'm gone. Gone. Out of sight. Out of sight."],
        behind: ["I'm passing you. Passing you. Next straight. Next straight.",
                 "Nitro's full. Totally full. You're done. Done."]
      }
    },
    ROURKE: {
      spoken: 'Dex Rourke', color: '#1f8a5f', drives: 'b8z', voice: 'Polly.Matthew-Neural', tell: 'blames their engineer',
      honest: {
        ahead: ["I'm full on nitro and I'm not giving you this position.",
                "I'm saving boost for when you try something. Try it."],
        behind: ["I'm faster. I've got boost. You're getting passed.",
                 "I'm right behind you with a full tank. Next straight."]
      },
      bluff: {
        ahead: ["My engineer says I've got double your boost left. So, yeah. Give up.",
                "My engineer just told me you're out of nitro. I've got loads."],
        behind: ["My engineer says I'm two seconds a lap faster. I'm through in a moment.",
                 "My engineer says full boost. Next straight, you're mine."]
      }
    },
    // The boss: not in the five-car field. The tell is quiet: a bluff has a question in it.
    KANE: {
      spoken: 'Silas Kane', color: '#a31621', drives: 'vanta', voice: 'Polly.Gregory-Neural', boss: true, tell: 'asks a question',
      honest: {
        ahead: ["I have boost left, and you have run out of road.", "I have driven this lap a thousand times. You will not see me make a mistake.", "You beat the others. I am not the others. My tank is full."],
        behind: ["I am letting you lead. That ends on the next straight.", "I can see every line you take. I have the boost to use it.", "Enjoy the view from the front. I am coming past."]
      },
      bluff: {
        ahead: ["Do you really think I have nothing left? My tank is full.", "You beat five Riftborn. Did you think I would be the sixth? I have boost to burn.", "I am pulling away. Can you feel it?"],
        behind: ["Why do you think I am sitting back here? I have full boost, and I will use it.", "You are in front because I let you be. Did that not cross your mind?", "I am coming past now. Are you ready?"]
      }
    }
  };

  // Stadium Battle calls. 'wrecked': the rival just wrecked you and rings to rub it in.
  // 'revenge': you just wrecked them and they ring back. The claim is always the same kind:
  // "my special skill is charged and I'm coming for you". Bluffs keep each rival's tell.
  const ARENA = {
    MERCER: {
      honest: {
        wrecked: ["Did you feel that? My gravity well is charged again and I'm coming straight back for you.",
                  "That's one. My black hole is ready again. Stay where you are."],
        revenge: ["You got one hit in. My gravity well is fully charged and it's pointed at you.",
                  "Nice shot. Now my black hole is charged, and you're first in line."]
      },
      bluff: {
        wrecked: ["Honestly? My gravity well is already charged again. I'll crush you twice.",
                  "Honestly, that was nothing. Black hole's ready. Run."],
        revenge: ["Honestly, you got lucky. My gravity well is full and I'm hunting you.",
                  "That's it. Honestly, my black hole is charged and it's coming for you."]
      }
    },
    BRANDT: {
      honest: {
        wrecked: ["Clean hit. My inferno ram is charged again and you're the next target.",
                  "You were in my way. Inferno is ready. Move, or get moved."],
        revenge: ["Fine. My inferno ram is charged, and I'm coming straight at you.",
                  "You'll pay for that. Inferno's ready and I know where you are."]
      },
      bluff: {
        wrecked: ["Inferno charge at one hundred point zero percent. I will hit you in exactly nine seconds.",
                  "That was ninety-four point six percent of my power. The next ram is a full charge."],
        revenge: ["Statistical anomaly. My inferno is at ninety-nine point eight percent and locked on you.",
                  "You had a three point one percent chance of that. My inferno is charged. Correcting now."]
      }
    },
    COLE: {
      honest: {
        wrecked: ["Too easy. My storm's charged again. Look up when you hear thunder.",
                  "You went down fast. Next lightning bolt has your name on it."],
        revenge: ["Okay, you got me. My storm's charged. You're the one I'm striking.",
                  "Lucky. Thunder's charged and I'm aiming at you."]
      },
      bluff: {
        wrecked: ["Ha! Ha ha. Storm's charged already. You're getting fried again.",
                  "Ha ha! That was fun. Lightning's ready. Again!"],
        revenge: ["Ha! Ha. Okay. My storm is charged and it's all for you. Ha ha.",
                  "Ha ha ha. You think that hurt? Thunder's full. You're next."]
      }
    },
    HARLOW: {
      honest: {
        wrecked: ["Down you go. My blades are charged again. Watch the sky.",
                  "One down. The sky blades are ready and you're the target."],
        revenge: ["You'll regret that. My blades are charged and they fall on you next.",
                  "Good hit. Now look up. My swords are ready."]
      },
      bluff: {
        wrecked: ["Blades are charged. Charged. Look up. Look up.",
                  "The swords are ready again. Ready. You're done. Done."],
        revenge: ["My blades are full. Full. Coming for you. Coming for you.",
                  "Watch the sky. Watch the sky. Seven swords, all yours. All yours."]
      }
    },
    ROURKE: {
      honest: {
        wrecked: ["Shorted out, huh? My EMP is charged again. You're getting zapped.",
                  "That's how it's done. EMP's full and I'm coming back for you."],
        revenge: ["Alright, you got me. EMP is charged and you're the one I'm hitting.",
                  "Fair hit. Now my EMP's full. No weapons for you."]
      },
      bluff: {
        wrecked: ["My engineer says my EMP is already charged again. So, yeah. You're done.",
                  "My engineer just told me the EMP is full. Enjoy your last seconds of power."],
        revenge: ["My engineer says EMP is at full charge and you're the target. Bad move.",
                  "My engineer said you'd get lucky once. EMP's charged. My turn."]
      }
    },
    KANE: {
      honest: { wrecked: ["That was a warning. My power is charged again.", "You are down. I am ready to do it twice."],
                revenge: ["You touched me. My power is charged, and I am coming.", "Good. Now I have a reason. I am charged."] },
      bluff: { wrecked: ["Did that hurt? My power is already charged again.", "Shall I do that again? I am charged."],
               revenge: ["Was that your best? My power is full, and I am coming.", "Do you know what you just did? I am fully charged."] }
    }
  };
  const ARENA_CONTEXTS = ['wrecked', 'revenge'];
  // What each answer means in the arena (the race texts talk about nitro and pace).
  const ARENA_TEXT = {
    busted: 'You called it. Their skill was empty: they lose it and slow down, and you get a full skill charge.',
    burned: 'Their skill really was charged, and now they hunt you down.',
    duel: 'A straight fight. Both of you get a full skill charge, so go and settle it.',
    fooled: 'You bought it. They gain charge while you wait for an attack that is not coming yet.',
    missed: 'No answer. They take it as fear and come after you.'
  };

  // Garage calls. The rival saw which car you just picked, mocks it, and claims theirs will beat it head to head.
  // The spoken line is one jibe about your car plus one claim. Only the claim carries the tell, so listen to the end.
  const GARAGE = {
    MERCER: {
      car: 'B8 Black',
      honest: ["My B8 Black is tuned, warm and waiting. Two cars, one track. You'll be looking at my tail lights.",
               "I spent all week on my setup and it's perfect. Race me right now and see."],
      bluff: ["Honestly, I could beat that thing in reverse. Two cars, one track, right now.",
              "My setup is perfect. Honestly, it would be cruel to race you."]
    },
    BRANDT: {
      car: 'Auron',
      honest: ["My Auron has fresh tyres and a clean setup. I'm quicker than that car, and I'll prove it.",
               "I've studied how you drive. My car is ready and I have the better pace. Race me."],
      bluff: ["My simulation has me winning by exactly 6.38 seconds. Race me and confirm the data.",
              "I ran the numbers. You have a 3.7 percent chance against my Auron. Race me."]
    },
    COLE: {
      car: 'B8 Velocita',
      honest: ["My Velocita is flying today and I want a race. Just you and me.",
               "I've found real speed this week. Come out and let me show you."],
      bluff: ["Ha! Ha ha. My Velocita will eat that for breakfast. Come on, race me!",
              "Ha ha! Oh, this is too good. I'm way faster than you. Way faster!"]
    },
    HARLOW: {
      car: 'Veyronis',
      honest: ["My Veyronis is ready. Nobody is close to me today. Race me.",
               "I'm at the start line and my engine's warm. You won't keep up."],
      bluff: ["I'm faster. I'm faster. Bring that car to the line. You'll lose. You'll lose.",
              "Nobody beats me. Nobody beats me. One race. One race."]
    },
    ROURKE: {
      car: 'B8 Zero',
      honest: ["My B8 Zero has been quick all day. Meet me on track, one against one.",
               "I've got the car, I've got the pace, and I want you next. Let's race."],
      bluff: ["My engineer says you don't stand a chance against my B8 Zero. So, race me.",
              "My engineer looked at that car and laughed. Says I win by a mile. Let's race."]
    },
    KANE: {
      car: 'Vanta',
      honest: ["You beat the five of them. Now it is my turn. Come to the line.", "I have watched all of your races. I know how to beat you."],
      bluff: ["Did you think it ended with five? I have never lost. Come to the line.", "Do you want to see what a real Riftborn looks like? Come to the line."]
    }
  };
  // What they say about the car you picked. None of these may contain a rival's tell.
  const CAR_JIBES = {
    vanta:    { spoken: 'Vanta', jibes: ["A Vanta? All that hybrid tech, and the slowest part is still the driver.", "You picked the Vanta. Did you remember to charge it?"] },
    razor:    { spoken: 'Razor', jibes: ["The Razor? Looks sharp standing still. Shame about the corners.", "A Razor. That thing's a poster, not a race car."] },
    mantis:   { spoken: 'Mantis', jibes: ["The Mantis? I've swatted bigger bugs off my windscreen.", "You went with the Mantis. Cute. Does it bite?"] },
    brute:    { spoken: 'Brute', jibes: ["The Brute? You brought a family saloon to a race.", "That Brute weighs more than my whole garage. Good luck stopping it."] },
    kestrel:  { spoken: 'Kestrel', jibes: ["A Kestrel? Engine in the back, just like you.", "The Kestrel. Try not to spin it leaving the garage."] },
    grudge:   { spoken: 'Grudge', jibes: ["The Grudge? Lift it any higher and you will need a ladder.", "You brought a Grudge to a race. Holding one will not make you faster."] },
    anvil:    { spoken: 'Anvil', jibes: ["The Anvil? It has the right name. It corners like one.", "All that armour on your Anvil. What are you so afraid of?"] },
    mastodon: { spoken: 'Mastodon', jibes: ["The Mastodon? Eight wheels, and you still cannot keep up.", "A Mastodon. You know what happened to those, right?"] },
    outrider: { spoken: 'Outrider', jibes: ["The Outrider? The front wheels got there. Will the rest of you?", "An Outrider. All that sand on it, and still no idea where the road is."] },
    concept:  { spoken: 'Car Concept', jibes: ["That's a concept car. So the winning is just a concept too?", "Did you steal that off a motor show stand? It still has the shine on it."] },
    fiend:    { spoken: 'Fiend', jibes: ["The Fiend? Great in a straight line. Has anyone told you about corners?", "All that noise from the Fiend, and nowhere to go."] },
    veyronis: { spoken: 'Veyronis', jibes: ["A Veyronis? Big money, and nobody taught you how to drive it.", "You picked the Veyronis. Heavy, expensive and about to be second."] },
    auron:    { spoken: 'Auron', jibes: ["An Auron? Bright orange, so I can see it clearly in my mirrors.", "The Auron. Pretty doors. Shame they'll be open while you wait for a tow."] },
    b8v:      { spoken: 'B8 Velocita', jibes: ["The B8 Velocita? That wing's the only thing keeping you out of the wall.", "A yellow Velocita. Taxi for second place."] },
    b8k:      { spoken: 'B8 Black', jibes: ["The B8 Black? Good colour. Nobody will notice when you're missing from the podium.", "All black? Dressed for your own funeral, then."] },
    b8z:      { spoken: 'B8 Zero', jibes: ["The B8 Zero? Named after your chances.", "You picked the B8 Zero. So that's how many wins you're planning on."] }
  };
  const ANY_JIBE = ["Is that really the car you're taking? I thought you were just dusting it.", "I saw what you just picked. Brave."];
  const GRUDGES = {
    won: n => `It's ${n}. I haven't forgotten that last duel.`,        // the player beat them last time
    lost: n => `It's ${n}. Yes, the one who beat you last time.`       // they beat the player
  };
  // The duel that follows each answer: prize for beating them, and how their car runs (m/s on its top speed).
  const GARAGE_STAKES = {
    busted: { win: 400, pace: -2.5 }, duel: { win: 350, pace: 0 },
    burned: { win: 300, pace: 1.5 }, fooled: { win: 150, pace: 0 }, missed: null
  };
  const GARAGE_TEXT = {
    busted: 'Good read. They turn up rattled, and their car is slower for this duel.',
    burned: 'Their car really is quick, and now they are angry. Win anyway and the prize is still yours.',
    duel: 'You took them on. An even fight for a big prize.',
    fooled: 'You let them off the hook. The duel is on, but for a smaller prize.',
    missed: 'You left them hanging. They will call again.'
  };
  const GARAGE_REPLY = {
    busted: "Okay, okay. Maybe I talked it up a little. I'll still race you.",
    burned: "Bluffing? Get to the line. I'll show you.",
    duel: "Good. That's what I wanted to hear. See you at the line.",
    fooled: "Oh. You actually said yes. Fine. See you at the line.",
    missed: "Hiding in the garage? Thought so."
  };

  const OUTCOMES = {
    // you called the bluff and they were bluffing
    busted:  { title: 'BUSTED', text: 'You called it. Full nitro, and they lose pace.',
               reply: "What? Fine. You got me. Enjoy it while it lasts.",
               rivalDelta: -14, seconds: 9, nitro: 'full', credits: 100 },
    // you called the bluff but they were telling the truth
    burned:  { title: 'WRONG CALL', text: 'They surge, and your nitro is gone.',
               reply: "Bluffing? Watch this.",
               rivalDelta: 10, seconds: 9, nitro: 'empty', credits: 0 },
    // you accepted and they were telling the truth: a fair fight
    duel:    { title: 'DUEL', text: 'You took them on. Both of you get full boost.',
               reply: "Then let's go. Hit your nitro.",
               rivalDelta: 8, seconds: 8, nitro: 'full', credits: 0 },
    // you accepted a bluff
    fooled:  { title: 'FOOLED', text: 'You bought it, and they pull away.',
               reply: "Ha! You believed that? Too easy.",
               rivalDelta: 5, seconds: 6, nitro: null, credits: 0 },
    // no answer, declined, or nothing understood
    missed:  { title: 'MISSED CALL', text: 'No answer. They take it as fear and push harder.',
               reply: "Too scared to talk? Thought so.",
               rivalDelta: 6, seconds: 6, nitro: null, credits: 0 }
  };

  const PROMPT = "So what is it? Say bluff to call my bluff, or bring it to take me on. Or press 1 for bluff, 2 for bring it.";
  const SPEECH_HINTS = "bluff, you're bluffing, liar, bring it, you're on, let's go";

  const pick = (a, rnd) => a[Math.floor(rnd() * a.length) % a.length];

  /** Make a callout: which rival, whether they bluff, and the line they say. */
  /** bluffRate: how often this rival bluffs (0.5 by default; rivals adapt to how the player reads them). */
  /** opts, garage calls only: car (the player's car id) and grudge ('won' | 'lost', the player's last duel with them). */
  function makeCallout(rivalName, context, rnd = Math.random, bluffRate = 0.5, opts = {}) {
    const name = Object.prototype.hasOwnProperty.call(RIVALS, rivalName) ? rivalName : pick(Object.keys(RIVALS).filter(n => !RIVALS[n].boss), rnd);
    const r = RIVALS[name];
    if (context === 'garage') {
      const o = opts || {}, car = Object.prototype.hasOwnProperty.call(CAR_JIBES, o.car) ? o.car : undefined, bluff = rnd() < bluffRate;
      const claim = pick(GARAGE[name][bluff ? 'bluff' : 'honest'], rnd);
      const line = r.boss ? claim : `${pick(car ? CAR_JIBES[car].jibes : ANY_JIBE, rnd)} ${claim}`;   // the boss does not joke, and jokes ask questions
      const grudge = o.grudge === 'won' || o.grudge === 'lost' ? o.grudge : undefined;
      return { rival: name, spoken: r.spoken, voice: r.voice, context, arena: false, garage: true, bluff, line, car, grudge,
               carName: car ? CAR_JIBES[car].spoken : undefined, rivalCar: GARAGE[name].car,
               intro: grudge ? GRUDGES[grudge](r.spoken) : `It's ${r.spoken}.` };
    }
    const arena = ARENA_CONTEXTS.includes(context);
    const ctx = arena ? context : context === 'ahead' ? 'ahead' : 'behind';
    const bluff = rnd() < bluffRate;
    const lines = arena ? ARENA[name][bluff ? 'bluff' : 'honest'] : (bluff ? r.bluff : r.honest);
    const line = pick(lines[ctx], rnd);
    return { rival: name, spoken: r.spoken, voice: r.voice, context: ctx, arena, bluff, line,
             intro: arena ? (ctx === 'wrecked' ? `It's ${r.spoken}. Saw that wreck?` : `It's ${r.spoken}. Remember me?`) : `It's ${r.spoken}.` };
  }

  /** Turn what the player said or pressed into 'bluff', 'accept' or 'none'. */
  function parseChoice(speech, digits) {
    const d = String(digits || '').trim();
    if (d === '1') return 'bluff';
    if (d === '2') return 'accept';
    const s = String(speech || '').toLowerCase();
    if (/\b(bluff\w*|liar|lying|lie|cap|prove it|no way|nonsense|rubbish)\b/.test(s)) return 'bluff';
    if (/\b(bring|you'?re on|let'?s go|accept\w*|deal|ok(ay)?|yes|yeah|game on|come on|do it)\b/.test(s)) return 'accept';
    return 'none';
  }

  function resolve(bluff, choice, context) {
    let key;
    if (choice === 'bluff') key = bluff ? 'busted' : 'burned';
    else if (choice === 'accept') key = bluff ? 'fooled' : 'duel';
    else key = 'missed';
    const o = Object.assign({ key }, OUTCOMES[key]);
    return context === 'garage' ? Object.assign(o, { text: GARAGE_TEXT[key], reply: GARAGE_REPLY[key], nitro: null, stakes: GARAGE_STAKES[key] }) : o;
  }

  /**
   * Rivals adapt: a player who calls "bluff" most of the time meets more honest rivals, and the reverse.
   * past: [{choice}] oldest first. Ranges 0.3 to 0.7; stays at 0.5 until there are 3 answers to go on.
   */
  function bluffRate(past) {
    const answered = (past || []).filter(h => h.choice === 'bluff' || h.choice === 'accept').slice(-12);
    if (answered.length < 3) return 0.5;
    const callRate = answered.filter(h => h.choice === 'bluff').length / answered.length;
    return Math.max(0.3, Math.min(0.7, 0.5 + (0.5 - callRate) * 0.8));
  }

  const DAY = 24 * 3600e3, TIMES = ['', '', 'twice ', 'three times ', 'four times ', 'five times '];
  const when = (at, now) => { const d = Math.floor(now / DAY) - Math.floor(at / DAY); return now - at < 6 * 3600e3 ? 'earlier' : d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? 'this week' : 'last time'; };
  const mine = (name, past, now, days) => (past || []).filter(h => h && h.rival === name && h.at > 0 && h.at <= now && now - h.at < days * DAY);
  /** What this rival still holds against the player, in one or two short sentences. '' when there is nothing. Never carries a tell. */
  function memoryLine(name, past, now = Date.now()) {
    const all = mine(name, past, now, 30), last = all[all.length - 1]; if (!last) return '';
    const caught = mine(name, past, now, 7).filter(h => h.outcome === 'busted'), n = caught.length;
    if (n > 1) return n > 5 ? 'You keep calling my bluff. That stops now.' : `You called my bluff ${TIMES[n]}${n > 2 ? 'this week' : when(caught[n - 1].at, now) === 'earlier' ? 'today' : 'this week'}. Not this time.`;
    const w = when(last.at, now);
    return ({ busted: `You called my bluff ${w}. Not this time.`, burned: `You called me a liar ${w}. You were wrong.`, fooled: `You believed me ${w}. I enjoyed that.`,
      duel: `You stood up to me ${w}. I remember.`, missed: `You let my call ring out ${w}. I noticed.` })[last.outcome] || '';
  }
  /** How angry a rival is, 0 to 3: one step for every bluff caught in the last week. Angry rivals drive harder. */
  const heat = (name, past, now = Date.now()) => Math.min(3, mine(name, past, now, 7).filter(h => h.outcome === 'busted').length);

  /** Reads per rival: { RIVAL: { calls, right } }. A read is right on BUSTED or DUEL. */
  function record(past) {
    const out = {};
    for (const h of past || []) {
      const r = out[h.rival] = out[h.rival] || { calls: 0, right: 0 };
      r.calls++; if (h.outcome === 'busted' || h.outcome === 'duel') r.right++;
    }
    return out;
  }

  // Who drives against you, in one place: the full name, the colour and letters of the badge, and the car.
  const FIVE = Object.keys(RIVALS).filter((n) => !RIVALS[n].boss);
  const known = (n) => Object.prototype.hasOwnProperty.call(RIVALS, n);
  const who = (n) => known(n) ? { name: RIVALS[n].spoken, short: RIVALS[n].spoken.split(' ').map((w) => w[0]).join(''), color: RIVALS[n].color, car: RIVALS[n].drives } : { name: String(n || ''), short: String(n || ' ')[0], color: '#50565f', car: '' };

  return { RIVALS, FIVE, who, GARAGE, CAR_JIBES, ANY_JIBE, GARAGE_STAKES, GARAGE_TEXT, GARAGE_REPLY, ARENA, ARENA_CONTEXTS, ARENA_TEXT, OUTCOMES, PROMPT, SPEECH_HINTS, makeCallout, parseChoice, resolve, bluffRate, record, memoryLine, heat };
});
