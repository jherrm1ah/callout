# callout
In racing it's a challenge, in the game your rival literally calls you, and you can call their bluff.

## How a callout works

1. About 18 seconds into a race (or when you press **P**), the rival closest to you rings your real phone through Twilio Voice.
2. They make a claim, for example "I've saved my nitro, I'm passing you on the next straight". Half the time they are bluffing.
3. **Live rival (default when an Anthropic key is set):** the call runs on Twilio **ConversationRelay**, and the rival is played by Claude. You can talk back, ask questions, trash-talk. The rival knows the live race (positions, the gap in metres, lap, your speed and nitro, sent from the game every second) and stays in character, with a tell it lets slip when it is lying. The call ends when you commit: say **"bluff"** or **"bring it"**, or press 1 / 2.
4. **Scripted rival (no Anthropic key):** one line in a Polly voice through `<Say>`, then `<Gather input="speech dtmf">` for your answer.
5. The result lands in the race straight away:

| You say | They were | Result |
|---|---|---|
| Bluff | bluffing | **BUSTED**: full nitro for you, they lose pace for 9 s, +100 credits |
| Bluff | honest | **WRONG CALL**: they surge for 9 s, your nitro is emptied |
| Bring it | honest | **DUEL**: both get full boost |
| Bring it | bluffing | **FOOLED**: they pull away |
| No answer | either | **MISSED CALL**: they push harder |

The rivals are Jade Mercer, Elias Brandt, Sienna Cole, Owen Harlow, Dex Rourke and the boss, Silas Kane. They are invented people; names, colours and cars live in one place, `shared/rivals.js`.

Each rival has a tell when bluffing (a word they use, a habit of speech). The game never says what it is; you learn it race by race.

**Rivals remember you.** The server keeps a short record of your calls (keyed by a keyed hash of your number, for 60 days). The live rival brings it up ("you got lucky last time"), and every rival hears how well you read the others.

**Rivals adapt.** If you call "bluff" most of the time, rivals start telling the truth more; if you always accept, they bluff more (between 30% and 70%). Reading the tell beats any fixed habit.

**Final-lap call.** If you're still racing on the last lap, a second rival calls. A rival you BUSTED earlier comes back for revenge.

Your reads against each rival (right / total) show in the **Rival calls** panel and after every call.

**You can call them too.** **Call a rival** on the Home and Events screens opens the phone book: ring any of the five, call their bluff or bring it, then race them for the prize. **Race** skips the call and starts the duel. In a race, **Call rival** rings the driver nearest to you, once per race.

### The garage challenge

Pick a car in the garage and, a few seconds later, a rival may ring to mock **that car** and call you out: "You went with the Mantis. Cute. Does it bite?" Every car has its own jibes, and every rival has their own claims. Listen to the claim, not the jibe: that is where the tell is. Answer **bluff** or **bring it** and the duel starts straight from the garage, one against one, against that rival in their own car.

| You say | They were | The duel |
|---|---|---|
| Bluff | bluffing | +100 credits now, their car is slower, prize 400 |
| Bring it | honest | an even race, prize under 500 |
| Bluff | honest | their car is faster, prize under 500 |
| Bring it | bluffing | an even race, prize only 150 |

"Bring it" starts the race after six seconds, or press **Not now**. The prize is on top of the normal race winnings, and losing costs nothing. Rivals remember the last duel and open the next call with it. They ring by themselves at most once every three minutes; to be called straight away (handy for a demo), press **P** in the garage or use **Settings > Rival calls > Call me now**. With Twilio set up it is your real phone that rings, and with the live rival you can argue about the car before you answer.

Without Twilio keys, or when the page is opened without the server, the call happens on an on-screen phone with speech synthesis, and you answer with 1 / 2 or the buttons. Choose the mode from **Rival calls** in the menu.

## Look and feel

- **Events**: three tabs, Races, Rivals and Action (`groups` in `game/src/modes.js`), and a button for Play with a Friend.
- **Race Entry**: Quick Play, Circuit Race and the Map button open event cards for the seven tracks, each with the real track outline, laps, field size, length and your best finishing time.
- **Circuit**: a live timing tower at the start/finish line (positions, gaps, lap), floodlight towers around every track that light it at dusk and night, tail-light trails at night, a chequered flag on the gantry from the final lap, and fireworks when you finish.
- **Effects** (Graphics: High, WebGL2): 4x anti-aliasing, bloom, a colour grade per time of day (crisp day, golden dusk, cool night with glowing lights), motion blur from 110 km/h, vignette and film grain. Toggle with **Effects** in the menu. If the frame rate drops below about 22 fps while racing, it switches itself off. `?fx=1` or `?fx=0` in the URL forces it.
- **Realism**: circuit asphalt with aggregate, rubbered racing line, sealed cracks and white edge lines and dashed lane marks; a sky with a sun disc, haze and drifting clouds; a crowd in real clothing colours sitting in roof shade; reflections that dim at dusk and night; a dark leather dashboard. The chase camera swings with the car in corners and pulls back with speed.
- **Engine sound**: every car has its own engine: Car Concept a twin-turbo V6 hybrid, Veyronis a quad-turbo W16, Auron a naturally aspirated V10, B8 Velocita a cross-plane V8 with burble, B8 Black a supercharged V8 with whine, B8 Zero dual electric motors, Fiend a supercharged big-block V8, Vanta a twin-turbo V8 hybrid, Razor a naturally aspirated V12, Mantis a flat-plane twin-turbo V8, Brute a supercharged V8, Kestrel a high-revving flat six. Upgrades change the sound: engine stages open the exhaust (deeper, louder, more overrun crackle), nitro stages make the turbo whistle and blow-off louder, transmission stages add pops on upshifts and, from stage 2, straight-cut gear whine, and weight stages strip sound deadening so the cockpit gets louder. Buying an upgrade in the garage blips the engine so you hear the change.
- **Rivals you can hear**: each rival has its own engine (MERCER supercharged V8, BRANDT V10, COLE cross-plane V8, HARLOW W16, ROURKE electric), placed in 3D around the camera. They get louder as they close in, rise in pitch as they come at you and drop as they pass (Doppler), bring a rush of tyre and wind noise up close, and pop on the overrun when they brake. In cockpit view they are muffled by the cabin.
- **Live commentary**: the announcer watches the whole running order and calls overtakes as they happen, yours and the rivals': who passed whom, for which position, and how (up the inside, around the outside, late on the brakes, down the straight). It also calls lead changes, battles that build up, side-by-side moments and pressure from behind. Rival-on-rival calls stay to the podium places and cars near you, at most one every few seconds, so it never talks over itself. Subtitles and the voice settings apply as before.
- **Private match**: **Private match** in the menu. Create a match and you get a six-character code (no look-alike characters); send it, or the share link (`?join=CODE`), to a friend. Up to four drivers. The host picks the circuit and the mode and starts; every game counts down to the same GO (clocks are synced to the server). The host can turn on **Same WiFi**: phones on the same WiFi or hotspot (same public address) then see the match and join with one tap, no code. It is off until the host asks, because some mobile networks share one address between strangers. **Versus**: you against each other. **Battle**: Stadium Battle together (below). **Team**: you and your friends against the rivals; if any of you wins, the team wins, if a rival wins, the team loses. The host's game drives the rivals in team mode and streams them, so everyone races the same field. Each driver brings their own car, upgrades and engine sound; the announcer calls your friend by name.
- **Android app** (`android/`): the whole game in an APK, playable with no internet. **Play with a Friend** has **WiFi or hotspot** (phones find each other and join with one tap, no internet, no server) and **Online** (the codes, together with players on the website). The host's phone runs the same `server/match.js` as the server, inside the page (`android/web/app.js`); `Lan.java` only finds phones and carries text. Phone calls and the weekly board need the website. Build: `ANDROID_HOME=... APEX_KEYSTORE=... APEX_KEYSTORE_PASS=... gradle -p android assembleRelease`. The signing key is not in the repository, and updates must be signed with the same one. `android/test/Bridge.java` runs the network code on a computer. **Updates**: a build of the site also writes `dist/app/` (`android/pages.js`), the game files for the app with a list of their hashes, all signed off by `android/version.json`. The app looks there when it starts, shows **Update available** with what is new, fetches only the files that changed, checks every hash and uses them after a restart; a version that fails to start three times is dropped again (`Update.java`, `game/src/update.js`). Raise `n` in `version.json` for every release, and `native` too when the Java side changed: then the button leads to a new APK instead, `android/release/rift3.apk`, which the site offers as `/rift3.apk`.
- **Garage**: a detailing studio at night with hexagon ceiling lights, a glazed front over the city, tool and tyre walls and a car on the lift. The floor mirrors the car (Graphics: High). The camera glides to the part you are changing (wheels, body, paint); drag to turn, scroll or pinch to zoom. Picking a car plays an entrance: lights out, headlights, the engine fires and the car rolls in as the ceiling lights strike one row at a time. A car already seen this session gets a short light sweep. Tap the room to skip; Settings has **Car entrance: On/Off**.
- **Cars**: fifteen cars, each with its own body, listed fastest first. Vanta (353 km/h, long-tail hybrid hypercar), Razor (348, folded-panel V12 wedge), Mantis (338, satin mid-engine supercar), Brute (327, four-door muscle saloon), Kestrel (316, rear-engined flat six) and Fiend (314, an original wide-body drag muscle car with riveted flares, a bonnet scoop, quad lamps and drag tyres), Veyronis (rounded grand tourer), Auron (low wedge), B8 Velocita (long-nose coupe), B8 Black (muscle car with a supercharger through the bonnet), B8 Zero (smooth electric), and the scanned Car Concept. Rivals drive them too, with their name on the plate.
- **Combat cars** (`game/src/warcars.js`): three tall ones on block-tread tyres. **Grudge**, a lifted armoured muscle car; **Anvil**, a sharp-edged assault truck; **Mastodon**, an eight-wheeler under camouflage netting. They are slower than the hypercars and much heavier, so they win a collision. Skins, Mythics, arena armour and roof weapons fit them, and three drivers in the Grand Prix and Riftfall bring them.
- **Gun race and Cash run (private match)**: two to four players, no rivals, two laps. **Gun race** puts a gun on every car; empty armour costs three seconds and the first home wins. In **Cash run** the money decides: pick up cash on the road and bank it in the green lanes (two a lap; slower means more banked). Hitting a friend from behind takes half of what they carry. Money still in the car at the finish is lost, and once somebody is home the others have 30 seconds.
- **Vault** (`game/src/vault.js`): everything you own, and what is on the car, with the real car in the room behind it. Seven categories down the left: Cars, Skins, Wheels, Body (wing, tint, underglow, number plate), Weapons, Skills and Drivers. Each car keeps its own set-up, and friends see it in a private match.
- **Market** (same file, laid out the same way): the one place where things are sold. Skins, Weapons, Skills, Upgrades (for racing and for the arena), Drivers and Helmets. What you tap goes on the car at once, to look at; it comes off again unless you buy it. One skin is 30% off every day.
- **Weapons** (`shared/arms.js`: numbers and prices; `game/src/arms.js`: models; `game/src/gun.js`: how they fire): seven roof weapons for the arena and Gun Race. The Rattler machine gun is free; the Hammer (twin autocannon), Breaker (scatter gun), Furnace (flamethrower), Cutter (laser), Hornets (rockets) and Needle (railgun) are bought once and fit every car. In the Vault and the Market the weapon comes up out of the roof and has a **Test fire** button. They differ in reach, rhythm and feel, not in strength: `test/arms.test.js` keeps their harm for the same ammunition within a third of the free gun's. Rivals each carry their own.
- **Special skills** are sold too: every car has one of its own for free, the other fourteen are bought once and can be fitted to any car.
- **Crashes** (`shared/contact.js`: the sums, tested; `game/src/crash.js`): cars are boxes with a weight. A hard hit shoves, spins and lifts both, and leaves a dent where it landed, with sparks, dust and bits of trim. It counts in races, traffic, police chases and the arena; a light touch stays a light touch. The car is straight again for the next race.
- **Car skins** (`shared/skins.js`: names, prices, offers; `game/src/skins.js`: artwork): twenty-seven of them in four tiers, wrapped over the real shape of every car by the paint shader. A skin you own fits all your cars. Some glow or change colour with the angle. Colours a player mixed before there were skins stay theirs, on the card **My paint**.
- **Mythic skins** (`shared/mythic.js`: names, prices, which car; `game/src/mythic.js`: how they work; `game/src/signature.js` and `game/src/forge.js`: the one-car skins, and the cracked stone, blades and flames they share): eight skins with five levels each: paint, moving light in the paint, rims and a glowing exhaust, a body kit that moves, and a full transformation with its own entrance and victory show. Ember Wyrm, Tempest and Last Ronin fit every car. Sunder was made for the Razor, Hellmaw for the Fiend and Dawnwing for the Kestrel; no other car can wear them. Levels cost gems (1,000 for all five). A friend in a private match sees yours. In the Market they have a page of their own (`game/src/mythpage.js`): the car on a dark stage, borrowed if it is not the one you drive.
- **Combat style**: six of the skins are military (camouflage, winter, stencils), and two Mythics are modern armour instead of legend: **Warhound**, bolted-on plate with rotary guns, for every car, and **Blackout**, a stealth skin for Vanta only (`game/src/warkit.js`).
- **Mythic weapon and finisher** (`game/src/finish.js`): from level 2 a Mythic also dresses the roof weapon, and from level 3 a knockout ends in that Mythic's own finisher.
- **Drivers on the car** (`game/src/hop.js`): hire or pick a driver and they jump onto the roof, the bonnet or the boot, the car sinks and bounces, and they wave.
- **Events with rewards** (`shared/event.js`, `game/src/event.js`): an event page with goals, and a GO button on each that takes you straight to where it is done.
- **Gems and coins** (`game/src/wallet.js`, `shared/market.js`): coins come from racing, events and daily rewards, and pay for upgrades, helmets, most skins, the lighter weapons and skills, and all racers but two. Gems are rarer, come from new levels, the season, events and the daily spin, and pay for complete cars, Ultra skins, Mythics, the strongest weapons and skills, Bear and Zuri, and the season pass.
- **Player level** (`shared/level.js`, `game/src/level.js`): races and fights earn XP, XP makes levels, and the rivals get faster and hit harder as your level goes up. Matches with friends are never changed by it.
- **Find a Match** (`shared/fair.js`: the sums, tested; `game/src/quick.js`; `server/match.js`): one number says how strong a player is: their level, moved by the car's setup and by how the last matches went. Strangers are put together by it. Somebody whose setup is far above their level is sometimes placed with higher levels, never every time. With nobody waiting, you play the AI rivals and the game says so. Several server instances only see each other's players with Redis connected. The level and setup come from the player's phone and are limited to possible values, not proven.
- **Riftfall** (`shared/riftsim.js`, `shared/riftworld.js`: the rules and the map, tested; `game/src/riftfall.js`, `riftmap.js`, `rifthud.js`, `riftcarrier.js`): a battle royale prototype. A hundred cars ride in on a giant armoured hauler, drop out where they like on one big open map, pick up weapons and parts, and fight inside a shrinking zone until one car or squad is left. The match never pauses: a menu covers your view while your car rolls on.
  - **Lobby** (`game/src/riftline.js`, `shared/riftnet.js`): real players first, for 30 to 60 seconds (30 with ten or more of them, 45 with five to nine), then AI rivals take the empty places, and the lobby says how many are real. One phone runs the match for the others; if it leaves, another takes over.
  - **Squads**: towing a mate back up, Recall Stations that bring back every eliminated mate after eight seconds, pings, boxes with names on them, watching your squad while you are out, and voice (`game/src/riftvoice.js`, off until you tap MIC).
  - **Ranked**: points for placement, survival, eliminations, assists, revives, objectives, challenges and squad wins; five divisions a rank, from Rift Initiate to Rift Ascendant, each with an emblem (`game/src/riftrank.js`). Reaching a rank gives its avatar card.
- **Avatars** (`shared/avatars.js`, tested; `game/src/avatar.js`): a picture for every player and rival instead of initials. Some are free, some come with a driver, some are rewards (levels, day five, the season, events, Riftfall ranks), the rest are in the Market for coins or for 10 to 15 gems. `tools/avatars.js` photographs the six drivers; `tools/avatars-cut.py` cuts the others out of the project's own sheets.
- **Suits and outfits** (`shared/suits.js`, tested; `game/src/suits.js`): twenty-five race suits, free, five to a player: which five is drawn by chance on the first day, and the season's free row hands them out at tiers 2, 7, 12, 17 and 22. Twenty-five outfits in the Market, from 3,000 coins to 250 gems. They are sewn onto the driver's body in the cockpit, in the open concept car and when they jump onto the car; on the Drivers screen an outfit stands in relief around the driver's own head. `tools/suits-cut.py` makes the pictures.
- **Cars are bought** (`game/src/carshop.js`): Car Concept, Brute and Kestrel are there from the start, the other twelve cost 60 to 260 gems. A locked car can be walked round in the garage before paying. Whoever played before cars were sold keeps every one.
- **Season** (`game/src/season.js`): six weeks, thirty tiers, a free row for everybody and a second row with the pass, which costs 400 gems.
- **Offers** (`game/src/offers.js`): the racer of the week, bundles, and one free spin a day with its odds on the screen. A spin can never be bought. Gem packs for money and adverts are written but switched off (`PACKS.on`, `ADS.on` in `shared/market.js`) until there is a payment provider whose receipts the server can check.
- **Daily rewards and news** (`game/src/welcome.js`): seven days of logging in, credits on five of them and a skin on days 3 and 7. A missed day costs nothing. Home has a banner with a GO button for what is on: the reward, the offer of the day, the race of the week, the challenges.
- **Loading screens**: six pictures of the game's own cars, another one each time, with a tip above the bar. Only one is downloaded on a visit; the next is fetched while you play. **Fix game** (there when loading takes long or fails, and in Settings) downloads every game file again; cars, skins and credits stay.
- **Controls**: the **Controls** button in the settings menu. Two keys per action, all rebindable; gamepad support; steering strength, speed and dead zone; **Arrange buttons** on a phone (drag any touch button, resize it, fade them all; saved on that phone); on touch, buttons, a slide pad or tilt, button size and auto-accelerate. Esc pauses.
- **Gun Race** (in Events), three ways. **1 vs 1**: pick one of the five rivals and race two laps; a car whose armour runs out loses its engine for three seconds. **Hunted**: all five rivals chase you and shoot; reach the end of two laps alive and you win. **Free for all**: six cars, everyone shoots everyone, a wrecked car is out, and the first home or the last one running wins. In the last two your gun turns all the way round. 80 bullets each. Four stops on the lap have two boxes: one with 40 bullets, and a green one that gives 50 armour back.
- **Wide roads and racecraft**: every circuit is 21 m wide (it was 14 m), the railway shortcut 17 m. Rivals take a line through the bends, pull out to pass, leave room beside them and sometimes cover the inside. The slowest rival starts on pole, so the field has to fight its way through. Following a car closely gives a **slipstream** (less drag, with a small meter). Painted grid boxes, arrow boards on tight bends and 100/50 m boards before them. Set the width with `HW` in `game/src/index.html`; the rest is in `game/src/racecraft.js`.
- **Arrange buttons** (Settings, Controls): the buttons are moved over the real race screen, either the paused race or, from the garage, the car on the grid. Pause, View, Call rival and the gear buttons can be moved too. The track map, race info, positions and speed dial move and resize the same way.
- **Suits of armour** (`game/src/armour.js`, files tested): on foot in Riftfall, an outfit with a model of its own (`game/assets/armour/<outfit id>.glb`: modelled, rigged, with walk, run and idle clips) is worn as real armour around the driver's own head. All twenty-five outfits have one. Dragonborn was modelled; the others are made from their pictures by `tools/armour.py` and `tools/armour.mjs`, on Dragonborn's bones, with capes that swing and a hood for Reaper. Race suits and the team's own suit stay on the driver's body, which has their name and number. A new `.glb` in that folder is picked up by `build.js`; a phone only fetches the one being worn, when it joins a match. Their metal, cloth and leather shine differently: `armour.py` works that out from the picture.
- **On foot, armed** (`shared/hands.js`, tested; `game/src/hands.js`): out of the car in Riftfall the driver fights with what they carry: eighteen guns (Sentry is free; among the rest the dragon rifles Blackscale and Frostfang, the lion rifle Goldmane, the belt-fed Anvil, the snipers Red Kite and Pinewood, the hand cannon Thunderclap), five long katanas (Nightfall, Red Vow, Dragon Tongue, Four Leaf, Nightbloom), six great blades (Night Wing, Deadlock, Blood Moon, Sunbreaker, Stormglass, Thornheart) and a metal bat in four colours (Slugger), sold under **ON FOOT** in the Market, where they turn on a table. Hold fire. Guns aim by themselves and use the car's drum; a blade needs no bullets but has to get within reach. All models are built in code; the great blades are drawn as flat plates in `game/src/blades.js`, whose forge grinds the edges and works out relief, wear and glow; `game/src/armory.js` draws most of the guns the same way, from the side, and adds round barrels, scopes and belts; `tools/hands.js` makes the pictures on the cards.
- **Track Rep** (`game/src/rep.js`): 40 to 100, starts at 80, matches with real people and Riftfall count. Finishing +3, leaving early -5 (first one of the day free), lost signal costs nothing. It is kept on the player's device and only shown in the lobby; it locks nothing.
- **First race** (`game/src/modes.js`): a new player's first button starts one short lap against one rival, with the phone call halfway round. It stays in Events as Quick Race.
- **Grand Prix** (`game/src/grandprix.js`): sixteen cars, two laps, from the back of the grid, on a longer and wider Mesa Speedway that only this race uses.
- **Time Trial** (`game/src/trial.js`, `shared/ghost.js`): alone on any circuit against a see-through car driving your own best lap. **Send lap** turns a lap into a link; whoever opens it races your ghost. The whole lap is in the link, so it needs no server, and a damaged or impossible lap is refused.
- **Weekly Challenge** (`server/weekly.js`, `/api/weekly`): one circuit a week, the fastest single lap wins, and you can race the leader's ghost. The board is shared and kept only when Redis is connected; without it, it lives in one server's memory and the page says so. The server checks that a lap is plausible, not that a person drove it.
- **Highway Battle** (`game/src/highway.js`): 75 seconds through everyday traffic on the Mesa Speedway. Close passes score, quick ones in a row score more, and each rival has left a score to beat.
- **Boss: KANE** (`game/src/boss.js`): unlocks once you have beaten all five rivals in a duel. Rings first, up to three times a race, and answers your lead by driving harder.
- **Rivals remember** (`memoryLine` and `heat` in `shared/rivals.js`, `game/src/grudge.js`): call a rival's bluff and they bring it up on the next call and drive harder against you for a while. What they say about the past never hints at whether this call is a bluff.
- **Race picture** (`game/src/share.js`): after a race, **Picture** makes a portrait image of your car with the result and what happened on the phone. It is made on the device and goes nowhere until you share or save it.
- **Career** (`game/src/career.js`): the five rivals in turn, each on their home track. First an event to earn the duel (a quick race, a lap time, a drag race, a highway score, a police escape), then a two-lap duel, and KANE at the end.
- **Challenges** (`game/src/challenges.js`): the second tab of the Career page. The race of the week, today's three missions (`shared/daily.js`, `game/src/missions.js`) and six challenges with a twist: Freight Run, Loop the Mesa, High Road, One Tank, Clean Lines and Last Car Out.
- **Stunts** (`game/src/stunts.js`): glowing twisted ramps at the edge of the road that throw the car into a barrel roll, tunnels, and in Tokyo a split: a skyway over the street that ends in a drop, or the street below. **The loop** on Mesa (`game/src/ring.js`) is a steel ring 26 m high in a lattice frame, with a launch strip, flames at the gate and a camera that rides round with the car; every third rival takes it too, the rest go past on the right. Too slow, and the car lets go of the ring.
- **Jumps** (`shared/flight.js`: the sums, tested): speed decides how high, how far and how long a jump goes (90 km/h: 1.0 s and 24 m, 270 km/h: 2.0 s and 149 m), and whether it is one barrel roll or two. Off a ramp the tyres have no grip; steering only turns the nose. On landing the suspension goes down and springs back, a high jump costs speed and a crooked landing costs more and makes the car skid.
- **Train**: in ROURKE's career duel and in Freight Run a freight train stands across the road. One ramp, on the left, goes over it and needs about 90 km/h; whoever misses it, rivals too, hits the train and starts again before the ramp. A rival can be shoved off the ramp.
- **Tokyo's back alley** (`game/src/railyard.js`): a second shortcut, short and narrow, between the towers.
- **Two landscapes** (`game/src/valley.js`): **Alpine Switchbacks** runs through deep forest, under snowy rock walls and out of the tunnel onto a high concrete bridge; **Mesa Speedway** (and the Grand Prix on it) cuts through a canyon with layered cliffs, with another road far below. The land's colours are worked out once when the map loads and kept as one picture, so a race only looks them up.
- **Pyramid Run** (`game/src/desert.js`, seventh circuit): a desert at sunset. The road goes right through a giant pyramid, past ruins and palms, with sand ramps to jump.
- **Tokyo Streets** has the wet road, the lit shops and the houses of the Police Chase city (`game/src/nightcity.js`).
- **Traffic in races**: some career races and the Rush Hour challenges have everyday traffic on the track (`highway.road` in `game/src/highway.js`); rivals steer round it too.
- **Demo link** (`game/src/demo.js`): open the site with `?demo` and it skips the garage. One tap, one lap, and the rival rings within the first seconds of it.
- **Rewards**: no race pays 1,000 credits or more (`index.html` caps it at 990).
- **Police Chase** (`game/src/police.js`, the streets in `game/src/nightcity.js`, truck, helicopter, bridge and barriers in `game/src/chasekit.js`): a night run through a 5 km city that only this event uses, with six lanes, taxis and buses. The wanted level starts at one star and climbs while you stay free, and traffic grows with it. Two stars bring the dispatcher's spike strip calls (some are lies, and lies have a tell), three a helicopter that marks the road and fires at the mark, four checkpoints to smash through. The only way out is up the ramp of a moving truck: its driver rings at four stars and waits 75 seconds. Miss it and you are on five stars until the next one. Being slow near a patrol car fills the busted meter, and the car can only take so much.
- **Police Chase with friends** (`game/src/duo.js`, a private match mode): one runs, one to three friends drive the police cars, and everybody swaps after each chase. The police ram, box in, and use the call button to ring the runner about a spike strip: they choose the side, and whether to tell the truth. A police car that falls back is helped along. The runner's phone decides everything (traffic, stars, other patrol cars, damage) and the police phones show it; the server only keeps whose turn it is.
- **Drag Race** (`game/src/drag.js`): 402 m on the Mesa straight. Hold the revs on the line, then change gear yourself in the green. The rival's time is worked out from what your own car can do, so every car gets a fair race.
- **Replay** (`game/src/replay.js`): after a race, **Replay** shows the last 15 seconds from trackside cameras, with the finish in slow motion.
- **Swiping**: `game/src/swipe.js` scrolls every list itself, because the page is turned on its side on an upright phone and the browser's own scrolling does not work there.
- **Railyard** (sixth circuit, `game/src/railyard.js`): a container port. The road runs between stacks of containers, under ship cranes and past warehouses, with a **railway shortcut** that cuts across between two long arms: a rough, narrow service road with tight corners that only pays if you drive it cleanly.
- **Stadium Battle** (**Stadium Battle** in the menu, or `?arena`): six cars in a floodlit arena with a full crowd and a jumbotron, three minutes, most knockouts wins. Every car carries a six-barrel gun on a roof turret. It aims by itself at whoever is in front and lets go when they leave the view; hold fire to keep shooting. The bullets are real: they fly, can miss, stop at walls and run out (40 a life, 100 with the weapon rack, more from crates). Mystery crates also give one weapon at a time: missiles (homing), mines, shield, shockwave, or a repair. Two green crates in every arena always give 50 armour back (they stay put if you have no damage), show green on the map, and badly hit rivals drive for them. Pillars give cover and boost pads launch you into a ram. Every car has its own special skill that charges over time and faster when you deal or take damage (**F** fires, **E** uses the skill, touch buttons on phones):
  - Car Concept, **Titan Form**: the car stands up on four mech legs with arm cannons, takes 60% less damage and stomps the ground as it lands and as it folds back.
  - Veyronis, **Sky Blades**: seven glowing swords fall from the sky onto your target and where it is heading.
  - Auron, **Inferno Ram**: a blazing charge; rams hit twice as hard and mines cannot touch you.
  - B8 Velocita, **Thunderstorm**: lightning strikes the three closest rivals and stuns them.
  - B8 Black, **Gravity Well**: a black hole that drags rivals in and crushes them.
  - B8 Zero, **EMP Overload**: every rival nearby loses weapons, skill and speed for a few seconds.
  - Fiend, **Ground Zero**: a wheelie, a slam, and a crack that splits the floor ahead and stuns whoever stands on it.
  - Vanta, **Phase Strike**: vanishes and reappears behind its target with a blast.
  - Razor, **Lance**: a beam from the nose that burns every rival in its path.
  - Mantis, **Swarm**: a volley of small homing missiles.
  - Brute, **Iron Heart**: repairs itself and throws back everyone close.
  - Kestrel, **Slow Motion**: rivals nearby crawl and their missiles fall.
  - Grudge, **Harpoon**: a hook on a chain that catches a rival and drags them back to you.
  - Anvil, **Sentry**: a gun on three legs, set down beside the car, that shoots the closest rival by itself.
  - Mastodon, **Barrage**: mortar shells round a rival; rings on the floor show where they land.
  The AI races for crates, goes after whoever hit it and saves its skill for the right moment. The announcer calls knockouts and skills; the result pays credits like a race. In **Private match**, mode **Battle** puts you and your friends in the arena together, with rivals filling it to six cars: each game drives its own car, the host drives the rivals, and a hit counts on the attacker's game, which tells the victim's. **Team battle** (from the Stadium Battle screen, or Private match mode **Team battle**): your side, you and your friends topped up to three with AI allies, against the rivals. Teams start on opposite halves, there is no friendly fire (missiles fly past teammates, mines ignore them), teammates show in blue on the tags and radar, and the jumbotron shows the team score. Most team knockouts wins; level on knockouts, fewer wrecks wins.
- **Gear up**: before every battle (and from the lobby of a private battle) you can spend credits on the car: **Shield defence** (an emergency shield that switches on below 35 health, once per life), **Armour plating** (8% less damage per level), **Ram bars** (15% more ram damage per level), a **Weapon rack** (start each life armed) and the **special skill** (stronger, and 15% faster to charge per level). Three levels each, kept per car, and also in the Market under Upgrades. The same screen is where you choose which of your weapons and skills to take in. What you buy is bolted onto the car in front of you, with the sound of the servo, the clang and the impact wrench, and stays on it in the battle: plates and a roof cage, ram bars and spikes, a weapon rack, shield emitters, bigger with each level. Rivals turn up with gear too.
- **Revives and combos (team battle)**: a wrecked car stays where it fell for 8 seconds; a teammate who stops next to it for 2 seconds brings it back on 50 health. Two teammates using their skills within 4 seconds of each other set off a combined strike named for the pair (Thunder Blades, Supernova, Dead Star...), with effects from both skills. AI teammates revive you, and hold their skill to follow yours; the rivals can revive and combine too. In a private match the host decides combos and the wrecked car's own game decides its revive.
- **Five arenas**, picked on the entry screen (or by the host in a private battle): **Apex Arena**, the open original; **Thunder Ring**, a speed lane round an infield, with eight boost pads; **The Foundry**, with four pools of molten metal that burn and drag (Auron's Inferno Ram drives over them); **The Dockyard**, a container maze in the rain; and **Frost Bowl**, where everything slides. The rivals find their way round the walls and pools.
- **Trash talk in the arena**: wreck a rival, or get wrecked by one, and they may phone you a few seconds later: "Saw that wreck? My skill's charged, you're next." Same tells as the race calls, same choice: **Bluff!** or **Bring it**. Bust a bluff and your skill fills while theirs empties and they slow down; call a true threat a bluff and their skill fills and they hunt you; take an honest threat on and you both get full skills and a 20-second grudge where a knockout counts double. With Twilio set up it rings your real phone (the live rival hears the battle state: knockouts, health, distance); otherwise it rings on screen. At most three calls a battle, 30 s apart.
- **Instruments**: a tachometer with redline, gear, speed, boost and tyre temperature in chase view. In cockpit view you look out of a helmet: a visor display with gear, speed, revs and shift lights, live screens on the dash and the wheel, and gloved hands in the driver's own suit. **H** (or the Visor button) switches the display between full, speed only and off.
- **Drivers**: six characters on the Drivers screen. Ace is free; the others are hired with credits earned in races. Each has one perk: Ace earns 10% more credits, Nova 100 more for a right answer on a rival call, Blaze takes 10% less arena damage, Yuki fills nitro 25% faster by drifting, Bear rams 15% harder, Zuri shifts 20% faster.
- **Helmets**: four levels (Street, Pro, Elite, Oracle). Each adds to the visor: nitro, tyre heat and the next corner; then a live map and gaps; then rival lock-on, side warnings and a braking marker. Display and shell colours are free.

## Consent and privacy

- With `TWILIO_VERIFY_SERVICE_SID` set, a number is only ever called after its owner confirms a text code (Twilio Verify). The game then holds a signed token; the server never takes a phone number from the page.
- **Forget my number** in the Rival calls panel revokes every token for that number and deletes its consent record and call history. Call records expire after 15 minutes; the per-number history (rival, outcome, time) after 60 days without play.
- Calls have a hard time limit, and when voicemail answers the server hangs up straight away (answering machine detection), so nobody gets a message left by a rival.
- Limits per number (cooldown, calls per day), per IP and for the whole server stop the game from being used to spam phones.
- **Save online** is the player's choice. An account is a random save code: no name, no email, no phone number. The database holds only a hash of the code, the coins and gems, a list of what they came from, and the progress of the game. Closing the account deletes all of it, except that the record of a payment would stay, with no link to the player (there are none while payments are switched off).

## Run it locally

```
npm install
npm start                 # builds dist/index.html and serves it on http://localhost:3000
```

For real phone calls:

1. `cp .env.example .env` and fill in your Twilio Account SID, Auth Token and a Twilio voice number. On a trial account, the number you call must be verified in the Twilio console.
2. Create a Verify service in the Twilio console and set `TWILIO_VERIFY_SERVICE_SID`.
3. For the live rival, set `ANTHROPIC_API_KEY` (or sign in locally with `ant auth login`). ConversationRelay may ask you to accept Twilio's AI features addendum in the console before it works on your account.
4. Expose the server over https so Twilio can reach its webhooks and websocket, for example `ngrok http 3000` or `cloudflared tunnel --url http://localhost:3000`, and set `PUBLIC_URL` to that address.
5. `npm start`, open the game through the public URL, choose **Rival calls**, enter your number, confirm the code, and race.

`npm test` runs the server against a mock Twilio API and a mock Claude stream: verification, call placement, signed webhooks, a full live call over the relay websocket, every outcome and the abuse limits. If `redis-server` is installed it also runs two server instances against one Redis.

## Deploy

The repo ships a `Dockerfile` (Node 22, non-root, health check on `/healthz`). Any host that runs a container with websockets works: Render, Fly.io, Railway, Google Cloud Run, AWS App Runner / ECS.

1. Build and run the image with the variables from `.env.example`. Set `SESSION_SECRET` to the same long random value on every instance.
2. Point `PUBLIC_URL` at the service's https address.
3. Set `REDIS_URL` (Upstash, Redis Cloud, ElastiCache, Memorystore...). With Redis, call state, rate limits and revocations are shared, so you can run as many instances as you like behind a load balancer: a Twilio webhook or the relay websocket can land on any instance. Without Redis, run a single instance.
   For accounts that last, set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` as well, after running the files in `supabase/migrations` on the project. The two have different jobs: Redis holds what is happening right now (match codes, live races, calls), Supabase what has to stay (balances, saves, purchases). Without Supabase the game keeps everything on the device and says so.
4. The server shuts down gracefully on SIGTERM, letting calls in progress finish for up to 10 seconds.
5. Set `METRICS_TOKEN` and scrape `/metrics` (Prometheus format, per instance): calls started and failed, outcomes by engine, voicemail hang-ups, model errors, verification codes sent and approved, and how long players wait for the rival's first word (`callout_rival_first_token_ms_*`).

The page itself is about 12 KB and shows the loading screen at once. Everything else is in `dist/a/` under names that carry a content hash, so browsers keep those files for good and a release only downloads what changed. A first visit is about 3 MB: `game/pack.js` packs the car and the sky (decoded in `game/src/loader.js`), and sounds load after the game is on screen.

### Vercel

`vercel.json` is ready: the game is served as a static page and everything else (API, Twilio webhooks, websockets) runs through one function, `api/server.js`.

1. Import the repo in Vercel and deploy. No build settings to change. Solo play and on-screen calls work straight away.
2. Add a Redis database to the project (Storage tab, for example Upstash) and check that it sets `REDIS_URL` (or `KV_URL`), the `redis://` / `rediss://` address. Private matches and phone calls need it, because Vercel spreads visitors over several instances.
3. Add the Twilio variables and a `SESSION_SECRET`, then redeploy. `PUBLIC_URL` defaults to the production domain; set it if you use another one. Twilio cannot reach preview deployments that are behind Vercel's login, so test calls on production.
4. To save progress online, add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (Supabase, Project Settings, API Keys: the secret key) and redeploy. The key can do everything in the database, so it belongs only here: never in the game, the repo or a message.

Vercel closes every websocket after the function's time limit (300 s here). Before that (`WS_MAX_SECONDS`, 240 on Vercel) the server asks each game to move to a new connection, which happens without interrupting the race.

## Architecture

```
game (browser) ──https──▶ server ──REST──▶ Twilio Voice ──call──▶ player's phone
     │  race telemetry       ▲  ▲                                    │
     └──────────────────────┘  └──── webhooks + ConversationRelay ws ◀┘
                                     │
                                     └──stream──▶ Claude (the rival's words and the final decision)
                       shared state: Redis (or memory for one instance)
                       lasting record: Supabase (optional; accounts, saves)
```

- `server/app.js`: HTTP routes. Serves the game; `/api/verify/*`, `/api/forget`, `/api/callout` (start a call), `/api/callout/:id` (poll), `/api/callout/:id/race` (telemetry); `/twilio/*` webhooks, every one checked against `X-Twilio-Signature`.
- `server/relay.js`: the ConversationRelay websocket. Streams the rival's reply token by token as the player speaks, handles barge-in, keypad and time limits, and closes the call with the outcome.
- `server/rival.js`: the rival's brain. Persona and tell, the live race as a system message on each turn, and one strict tool, `player_committed`, that Claude calls once the player has made their call.
- `server/match.js`: private matches. Rooms are records in the store, and instances pass messages over one channel per room, so players in a match can be on different instances. Dropped players keep their seat for 15 s in a race and 90 s in the lobby.
- `server/accounts.js`: accounts and saves. The game sends what happened, never a balance; the server decides what of that can be true (each gift of gems counts once, coins have a ceiling that refills with time) and the database adds it up in one step. The tables are closed to everybody but the server.
- `api/server.js`, `vercel.json`: the same server as a Vercel function.
- `server/store.js`: in-memory or Redis store with atomic updates. `server/callouts.js`: call records. `server/auth.js`: signed player tokens and relay links. `server/twilio.js`: TwiML, signatures, REST and Verify.

## Driver models

The bodies, heads and hands start from [MakeHuman](http://www.makehumancommunity.org/)'s CC0 mesh data, shaped into our own characters by `tools/drivers/build.py`. The skin, hair and eyebrows are pictures and meshes from MakeHuman's core assets, which its makers release as CC0 (headers in the 1.1.1 files still name an older licence); `tools/drivers/real.py` turns them into `people.bin` and the `skin-*` and `hair-*` pictures (`game/src/people.js`). Team suits, boots and helmets are made in code (`game/src/drivers.js`). `tools/faces.js` renders the menu portraits.

## Layout

- `game/src/index.html`: RIFT3 game source. Asset slots are `@ASSET_n@` placeholders.
- `game/assets/`: the binary assets (HDR sky, textures, car GLB, engine/SFX WAVs, car thumbnails). `build.js` names and packs them. `game/vendor/`: three.js r128 (MIT).
- `game/src/callout.js`: the in-game side of rival calls (phone card, trigger, effects, on-screen phone).
- `game/src/shock.js`: what a shockwave looks like: the front, the swirl behind it, the sparks and pieces off the cars it reaches.
- `game/src/gun.js`: the car gun for the arena and the Gun Race: turret model, auto aim, bullets, brass, and the gun and metal sounds.
- `game/src/gunrace.js`: the Gun Race event, also between friends. `game/src/cashrun.js`: Cash Run.
- `game/src/garagecall.js`: the garage challenge: when a rival rings, the offer after the call, the duel and its prize.
- `game/src/arenas.js`: the five arenas: layouts, scenery and the rivals' route finding. `game/src/stadium.js`: the fight. `game/src/bowl.js`: the stands, crowd, roof, lights and flames.
- `game/src/marshal.js`: the marshal and the cloth flag that start a duel.
- `game/src/polish.js`: the results screen, pause menu and Settings groups.
- `game/src/lamps.js`: the headlights and how bright they are (Settings, Picture: 0 to 200%).
- `game/src/smooth.js`: keeps the frame rate steady: lighter cars in the distance and automatic quality.
- `game/src/cars.js`: car bodies, wheels and wings. `game/src/looks.js`: the parts and paint of a car. `game/src/gear.js`: arena gear and its mounting sound. `game/src/controls.js`: keys, gamepad and touch. `game/src/fx.js`: post-processing. `game/src/entry.js`: the Race Entry screen and best times. `game/src/circuit.js`: timing tower, floodlights, trails, flag and fireworks. `game/src/real.js`: realism pass and instruments. `game/src/engine.js`: engine sound for each car and upgrade. `game/src/commentary.js`: live overtake commentary. `game/src/match.js` and `server/match.js`: private matches over the `/race` WebSocket (rooms live in one server process: with several instances, route `/race` by code to one instance or move the relay to Redis pub/sub). `game/src/railyard.js`: the Railyard circuit, its shortcut and the train. `game/src/stadium.js`: Stadium Battle.
- `shared/rivals.js`: the five rivals, their voices, claims and tells, answer parsing and outcomes. Used by both the server and the game.
- `shared/market.js`: the one price list: gems, season, bundles, racer of the week, daily spin. Used by the game, the server and the tests. `game/src/cloud.js`: the game's side of saving online.
- `supabase/migrations/`: the database: tables, rules and functions.
- `server/`: the Node server (see Architecture). Dependencies: `ws`, `redis`, `@anthropic-ai/sdk`.
- `tools/shots.js`: photographs the cars for the loading screens and the skin cards (`node build.js && node tools/shots.js heroes`, or `cards`, or `mythic`; needs Playwright).
- `tools/`: `track-generator.js` draws a circuit from straights and bends, `track-layouts.js` holds the layouts and checks that the tracks in the game are the ones drawn there (`node tools/track-layouts.js`).

## Build

```
npm run build   # -> dist/index.html (small page, loading screen) and dist/a/ (scripts, car, sky, sounds)
```
