// What the weasels say. Each one has its own voice:
//   Bandit  - cocky daredevil, lives for "weaselin'"
//   Duchess - posh, theatrical ermine
//   Noodle  - nervous ferret scientist who overthinks everything
//   Rocket  - mink who has never once slowed down

import { rand } from './util.js';

const LINES = {
  bandit:{
    hello:['Bandit. Fastest paws around.', "Ready when you are, chief."],
    start:["It's weaselin' time!", "Let's get weaselin'!", 'Stand back. Professional.', 'Watch and learn.'],
    idle:['Too easy.', 'Smooth like butter.', 'I was born for this.', 'Look at these legs go.', 'Somebody get a camera.', 'Weaselin\' intensifies.', 'Nobody out-weasels the Bandit.', "I'd sign autographs, but I'm busy.", 'Gaps fear me.', 'Pfft. Gravity.', 'Not even breaking a sweat.', 'Is it faster, or am I just that good?', 'Wind in my whiskers.', 'Call me the gap jumper.', "Weaselin' is a lifestyle.", 'Try and keep up, world.', 'Ten out of ten form.', 'I make this look easy.'],
    stomp:['Bop!', 'Outta my way!', 'Sorry, little buddy!', 'Weasel coming through!', 'Nothing personal.'],
    combo:['Coins love me.', 'Ka-ching!', "Keep 'em coming!", "Now THAT'S a combo."],
    bonk:['I meant to do that.', 'Who put that there?!', 'Ow. Totally fine.', 'That wall started it.'],
    phew:['Nailed it. Mostly.', 'Toes of steel!', "Closer than I'd like."],
    saved:['Bubble buddy!', 'Not today, gap!', "Phew. Don't tell anyone."],
    bubble:['Safety bubble, sweet!', 'Another one for the stack!', 'Bubble wrap: acquired.'],
    magnet:['Come to papa!', 'Magnetic personality.'],
    frenzy:['Double coins, double swagger!'],
    fast:["Now we're weaselin'!", 'Hold onto your tail!', 'Turbo weasel!'],
    record:['New record? Obviously.', 'History! Made!'],
    spring:['Boing!', 'Wheee-hoo!'],
    biome:{ meadow:'Fresh grass. Classic.', maple:'Leaves! Crunchy!', desert:'Hot sand, hot moves.', coast:'Beach weasel mode.', frost:'Brr! Chilly paws!', cinder:'Spicy floor! Spicy floor!', glowcap:'Glowing shrooms? Groovy.', skyward:'Weasel in the sky!' },
  },
  duchess:{
    hello:['The Duchess. Charmed, naturally.', 'Do try not to dawdle.'],
    start:['Tally ho, darlings!', 'One shall now proceed.', 'Do try to keep up.', 'Onward, with dignity.'],
    idle:['One does not run. One glides.', 'Mind the riff-raff.', 'I simply must have a fainting couch.', 'Positively scandalous pace.', 'My fur is couture, you know.', 'Ghastly little hills.', 'Has anyone seen my butler?', 'Rather invigorating!', 'A lady never sweats. She glistens.', 'I shall write to the council about these gaps.', 'Simply divine.', 'Is there no carriage?', 'Do the critters not curtsy?', 'One finds running rather common.', 'My tiara must not slip.', 'Tea is at four. Do hurry.', 'Someone fetch me a parasol.', 'I am simply radiant today.'],
    stomp:['Begone, vermin!', 'How dreadful! Sorry!', 'Shoo, peasant!', 'Pardon me, small creature.'],
    combo:['Gold suits me.', 'More for the vault!', 'Splendid, splendid!'],
    bonk:['How undignified!', 'That wall was RUDE.', 'Unhand me, masonry!', 'Nobody saw that.'],
    phew:['My heart! My pearls!', 'A near catastrophe!', 'Positively perilous!'],
    saved:['Rescued, as is my due.', 'Saved by a bubble? Charming.', 'I nearly perished!'],
    bubble:['A protective orb. How chic.', 'One more for the collection.'],
    magnet:['Come, my riches!', 'The coins simply adore me.'],
    frenzy:['Double the gold. As it should be.'],
    fast:['Goodness, the speed!', 'Hold my tiara!', 'This is most unladylike!'],
    record:['A record! Fetch the portrait painter!', 'Historic. Naturally.'],
    spring:['Oh my stars!', 'Wheee! Ahem. I mean: oh.'],
    biome:{ meadow:'A lovely country estate.', maple:'Autumn is so in season.', desert:'Sand?! In my fur?!', coast:'A seaside holiday! Delightful.', frost:'Ermine weather, at last.', cinder:'Who left the oven on?!', glowcap:'How dreadfully gloomy.', skyward:'Finally, ruins worthy of me.' },
  },
  noodle:{
    hello:['Noodle. Ferret of science.', 'I have prepared some notes.'],
    start:['Commencing experiment!', 'Okay. Okay okay okay.', 'Running is just controlled falling.', 'Hypothesis: I will not fall.'],
    idle:['Gravity: still working.', 'Note to self: do not fall.', 'Hypothesis: coins are good.', 'Calculating trajectory...', 'Is this cardio? This feels like cardio.', "Fun fact: weasels can't fly.", 'I ran the numbers. They ran away.', 'My glasses are fogging up.', 'Statistically, I should be lost.', 'Science waits for no ferret!', 'I should have stretched.', 'Peer review THIS, gravity!', 'Day one of the running study.', 'Is the ground supposed to end?', 'Recording all of this.', 'My notes are blowing away!', 'I run faster when worried. So, always.', 'Hypothesis: more coins.'],
    stomp:['Sorry! Sorry! Science!', 'Specimen... flattened.', 'Oops! For research!', 'Bop! Er, for data.'],
    combo:['Coin correlation: strong!', 'The data is shiny!', 'Exponential growth!'],
    bonk:['Ow. Noted.', 'Obstacle detected. Late.', "That wall wasn't in my model."],
    phew:['That was 87% intentional.', 'Margin of error: tiny!', 'Within tolerances. Barely.'],
    saved:['The bubble hypothesis holds!', 'Saved by surface tension!', 'Thank you, physics!'],
    bubble:['A bubble! Fascinating!', 'Redundant safety systems!'],
    magnet:['Magnetism! As predicted!', 'The coins have a field!'],
    frenzy:['Doubled yield! Remarkable!'],
    fast:['Velocity... concerning.', 'This exceeds my safety margins!', 'Too fast to calculate!'],
    record:['New record! Publishing immediately!', 'A breakthrough!'],
    spring:['Elastic potential energy!', "Boing! That's the technical term."],
    biome:{ meadow:'Ideal test conditions.', maple:'Ah. Deciduous trees.', desert:'Must... hydrate...', coast:'Salt water. Bad for glasses.', frost:'My lenses! Frosted!', cinder:'Igneous rocks! Hot ones!', glowcap:'Bioluminescence! Wow!', skyward:'Ancient engineering!' },
  },
  rocket:{
    hello:['ROCKET! Can we go yet?', 'Go? Go? Go now?'],
    start:['GO GO GO!', "FASTER! Wait, we haven't started.", 'Born to zoom!', "Let's GOOOO!"],
    idle:['Brakes are for quitters!', 'Zoom zoom zoom!', 'Is this the fast part?', 'I can taste the wind!', 'Speed is my love language.', 'Faster! FASTER!', "I've had nine espressos!", "Can't stop, won't stop!", 'Wheeeeee!', "What's a nap?", 'Last one there is a slowpoke!', 'My legs are a blur!', 'Faster than my shadow!', 'Is there a turbo button?', 'Who invented walking? Boo.', 'I skipped warmups!', 'Zoom is a verb!', 'Running IS my nap.'],
    stomp:['Speed bump!', 'Beep beep!', 'Coming through!', 'Bonk-a-donk!'],
    combo:['COINS COINS COINS!', 'Combo! Combo! COMBO!', 'More! More!'],
    bonk:['WHO STOPPED ME?!', 'Rude wall!', 'Ow! Again! Faster!'],
    phew:['Woo! Close one!', 'Tiptoe zoom!', 'That was AWESOME.'],
    saved:['Bubble boost!', 'Again! Do it again!', 'Not slowing down!'],
    bubble:['Zoom bubble!', "Stack 'em up!"],
    magnet:['Coin vacuum!', 'Shlooop!'],
    frenzy:['Double coins! Double speed!'],
    fast:["NOW we're talking!", 'Maximum zoom!', 'I am SPEED!'],
    record:['NEW RECORD! Again!', 'Fastest weasel alive!'],
    spring:['BOING!', 'To the moon!'],
    biome:{ meadow:'Grass goes swish!', maple:'Leaf tornado!', desert:'Hot! Run faster!', coast:'Beach sprint!', frost:'Slippy! Faster!', cinder:'Floor is lava! Literally!', glowcap:'Glow zoom!', skyward:'Sky zoom!' },
  },
};

// how pushy each kind of line is, and how often it fires
const PRIO = { saved:3, record:3, biome:2, start:2, hello:2, fast:2, bubble:2, magnet:2, frenzy:2, spring:1, phew:1, bonk:1, stomp:1, combo:1, idle:0 };
const CHANCE = { stomp:.75, bonk:.85, phew:.85, spring:.75 };
// pacing: during a run the weasel says at most one thing every LINE_GAP metres, whatever happens.
// Once the gap has passed, the next event gets the line, or an idle one if nothing happens for a few seconds.
export const LINE_GAP = 500;
const QUIET = [1.1, 1.8], IDLE = [4, 6.5];

export function createTalker(skinId){
  return { skin:skinId, cur:null, quiet:.4, idleT:rand(3, 4), bags:{}, m:null, nextM:0 };
}

function draw(T, cat, key){
  const set = LINES[T.skin][cat];
  if (cat === 'biome') return set[key];
  const bagKey = cat;
  let bag = T.bags[bagKey];
  if (!bag || !bag.length){
    bag = set.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (T.bags.last && bag.length > 1 && set[bag[bag.length - 1]] === T.bags.last) bag.unshift(bag.pop());
    T.bags[bagKey] = bag;
  }
  return set[bag.pop()];
}

export function say(T, cat, key){
  const p = PRIO[cat] ?? 0;
  if (T.m !== null && T.m < T.nextM) return false;
  if (CHANCE[cat] && Math.random() > CHANCE[cat]) return false;
  // a line on screen is only cut short by something much more important, or once it has been read
  if (T.cur && (T.cur.prio >= p || (p - T.cur.prio < 2 && T.cur.age < 1.4))) return false;
  if (!T.cur && T.quiet > 0 && p < 2) return false;
  const text = draw(T, cat, key);
  if (!text) return false;
  T.bags.last = text;
  T.cur = { text, age:0, dur:1.7 + text.length * .035, prio:p };
  T.idleT = rand(...IDLE);
  if (T.m !== null) T.nextM = T.m + LINE_GAP;
  return true;
}

// T.m is how far the run has got in metres (main.js sets it); it stays null on the title screen, where the gap does not apply
export function updateTalker(T, dt, playing){
  if (T.cur){
    T.cur.age += dt;
    if (T.cur.age >= T.cur.dur){ T.cur = null; T.quiet = rand(...QUIET); }
  } else {
    T.quiet -= dt;
    if (playing && T.m >= T.nextM){ T.idleT -= dt; if (T.idleT <= 0) say(T, 'idle'); }
  }
}
