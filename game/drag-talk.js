// Who talks to you before and after a race, what the crowd wants to hear, and your respect on the street.
(G => {
'use strict';
const KEY = 'car-app-drag-respect', LEVELS = [[0, 'New face'], [30, 'Noticed'], [80, 'Known'], [160, 'Respected'], [300, 'Street legend']]; let n = 0; try { n = Math.max(0, Math.min(9999, Math.round(+JSON.parse(localStorage.getItem(KEY))) || 0)); } catch {}
const WORDS = {
  jax: { pre: ['Eyes on the lights, not on the other car.', 'Breathe. Then go. You know how to do this.', 'You are better than last week. Show them.'], win: ['That is how it is done. I am proud of you.', 'Clean run. Remember how that felt.'], lose: ['Every good driver has lost a race like that. Go again.', 'You are close. One better gear change and it is yours.'] },
  doc: { pre: ['The engine is healthy. Now listen to it.', 'Watch the rev limiter. I fix what you break.'], win: ['Good and strong, all the way up.', 'You did not break it. I like you.'], lose: ['The engine did its part. Warmer tyres next time.', 'Change gear in the bright green. It will pull harder.'] },
  wrench: { pre: ['Bolts are tight. I checked twice. Go and get them.', 'Tyres hot? Then you are ready.'], win: ['Ha! Did you hear that? Beautiful.', 'I am going to need a bigger trophy shelf.'], lose: ['Nothing is broken, so nothing is lost. Again!', 'A better start and you had it.'] },
  shift: { pre: ['Smooth hands. Always.', 'They are loud. You be quick.'], win: ['Smooth. The street saw that.', 'Nobody will forget your name now.'], lose: ['Shake it off. The night is long.', 'Slow is smooth. Smooth is fast. Go again.'] },
  chai: { pre: ['Build the boost, then let go. Simple!', 'Wait for the needle. Then hold on!'], win: ['Now that is boost! You felt it, right?'], lose: ['Build more boost before the green. You will fly.'] },
  ace: { pre: ['The map is perfect. Now you be perfect.', 'Wait for third gear, then press the nitrous.'], win: ['The numbers went off my screen!'], lose: ['I saw it in the data. You are one good change away.'] },
  glitch: { pre: ['Aim for the green zone. The maths agrees.', 'All signals good. You have got this.'], win: ['Yes! I am saving that run forever.'], lose: ['The graph says you can win this. Trust the graph.'] },
  tunde: { pre: ['The car will hold. Trust it.', 'Strong start. Strong finish.'], win: ['Strong! That is how we build them.'], lose: ['Good steel bends, it does not break. Again!'] },
  raze: { pre: ['Try to keep up.'], win: ['You got lucky.'], lose: ['Go home, newbie.'] } };
const ASK = ['The crowd wants to hear your engine. Give them some noise!', 'Nice car. But how does it sound? Show us.', 'Before we race: let the street hear you.'], HEARD = { good: ['Listen to them cheer! That is respect.', 'Now they know who you are.'], low: ['Hm. I hardly heard you.', 'Too shy. Give it more next time.'], over: ['Too much! You are just hurting the engine.', 'All limiter, no style. The street did not like that.'] };
const last = {}, pick = (list, k) => { let i = Math.floor(Math.random() * list.length); if (list.length > 1 && last[k] === i) i = (i + 1) % list.length; last[k] = i; return list[i]; };
const level = () => LEVELS.reduce((a, l, i) => n >= l[0] ? i : a, 0);
G.Talk = {
  // your mentor for a race without a mission: the right person for the engine
  who(cfg, league) { if (league) return 'shift'; if (cfg.diesel) return 'doc'; if (cfg.nos !== 'off') return 'ace'; if ((EngineAir[cfg.air] || {}).n) return 'chai'; if (cfg.air === 'sc') return 'tunde'; return cfg.hp < 200 ? 'jax' : 'wrench'; },
  line: (who, when) => pick(WORDS[who][when], who + when), ask: () => pick(ASK, 'ask'), heard: r => pick(HEARD[r], r),
  respect: { get n() { return n; }, get level() { return level(); }, get name() { return LEVELS[level()][1]; }, get next() { return LEVELS[level() + 1] || null; }, get from() { return LEVELS[level()][0]; },
    // returns how much really changed: it never goes below 0
    add(d) { const was = n; n = Math.max(0, n + d); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n - was; }, get bonus() { return 1 + level() * .05; } } };
})(globalThis);
