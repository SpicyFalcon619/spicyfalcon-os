import { useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { useStage } from '../../lib/stage';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { find } from '../../store/useEggStore';
import useConfigStore from '../../store/useConfigStore';
import { audio, output, play } from '../../lib/sounds';
import { TUNES, makeDeck } from '../../lib/tunes';
import { best, count, keepBest } from '../../lib/scores';
import { N, PITCH, ROAD, SHORE, SIZE, buildCity, bump, chase, crash, drive, driveAlong, isWater, nearRoad, newCar, newDriver } from '../../games/city';

const DT = 1 / 60;
const STATIONS = [['Neon FM', 4], ['Sunset 88', 5], ['Radio 8-bit', 3], ['Radio off', null]];
const JOBS = [
  ['Pizza for the disco', 'It has to arrive hot'], ['A guitarist without a guitar', 'His show started ten minutes ago'], ['Three VHS tapes, due today', 'Be kind, rewind'], ['A cousin at the wrong hotel', 'He says he is "nearby"'],
  ['A box marked "maths homework"', 'Do not ask'], ['One wedding cake', 'Please, no handbrake'], ['The last floppy disk', 'Disk 11 of 11'], ['A bride with cold feet', 'The other direction, fast'], ['Forty ice creams', 'It is thirty-four degrees'], ['A man who knows the cheat codes', 'He whispers one: ASPIRINE'],
];
const PAINT = ['#d6483f', '#e8e4d8', '#4a87c9', '#e3b23c', '#5fae8b', '#8a6fc0', '#3d434f', '#e58fb2'];
const CHEATS = { hesoyam: 'health', aspirine: 'health', leavemealone: 'calm', aezakmi: 'calm', youwonttakemealive: 'wanted', osrblhh: 'wanted', comeflywithme: 'fly', jumpjet: 'fly' };

const glowOf = (color, r) => { const cv = document.createElement('canvas'); cv.width = r * 2; cv.height = r * 2; const c = cv.getContext('2d'); const g = c.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); return cv; };

const make = (tell) => ({ held, size }) => {
  const city = buildCity();
  const lamp = glowOf('rgba(255,196,120,.42)', 110); const red = glowOf('rgba(255,40,60,.75)', 90); const blue = glowOf('rgba(50,110,255,.8)', 90); const pink = glowOf('rgba(255,90,190,.6)', 60);
  const cones = (() => { const cv = document.createElement('canvas'); cv.width = 260; cv.height = 170; const c = cv.getContext('2d'); const g = c.createRadialGradient(0, 85, 6, 0, 85, 255); g.addColorStop(0, 'rgba(255,240,190,.5)'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 72); c.lineTo(250, 8); c.lineTo(250, 162); c.lineTo(0, 98); c.fill(); return cv; })();
  let me; let s; let cars; let cops; let walkers; let bits; let marks; let t = 0; let typed = '';
  const cam = { x: 0, y: 0, k: 1 };
  const again = () => {
    me = newCar(3 * PITCH + 42, 3.5 * PITCH, Math.PI / 2, 'sport', '#ff5fae');
    s = { mode: 'title', cash: 0, health: 100, stars: 0, heat: 0, calm: 0, caught: 0, done: 0, job: null, offer: null, tapes: city.tapes.map(() => false), say: null, big: null, fly: 0, wet: 0, slow: 0, spray: 0 };
    cars = []; cops = []; bits = []; marks = []; walkers = Array.from({ length: 46 }, (_, i) => ({ i: (i * 5) % N, j: (i * 3) % N, p: (i * 0.37) % 4, v: (i % 2 ? 1 : -1) * (0.05 + (i % 5) * 0.012), dx: 0, dy: 0, c: PAINT[i % 8] }));
    newOffer();
  };
  const post = (min, max) => { for (let k = 0; k < 300; k++) { const across = Math.random() < 0.5; const a = Math.round(Math.random() * N) * PITCH + (Math.random() < 0.5 ? -56 : 56); const b = (Math.floor(Math.random() * N) + 0.25 + Math.random() * 0.5) * PITCH; const p = across ? { x: b, y: a } : { x: a, y: b }; const d = Math.abs(p.x - me.x) + Math.abs(p.y - me.y); if (d > min && d < max) return p; } return { x: 3 * PITCH + 56, y: 2.5 * PITCH }; };
  const newOffer = () => { s.offer = { ...post(250, 1500), n: (s.done + ((Math.random() * 3) | 0)) % JOBS.length }; };
  const say = (a, b = '', n = 210) => { s.say = [a, b, n]; };
  const wanted = (n) => { if (s.heat > 0) return; s.stars = Math.min(5, s.stars + n); s.heat = 150; s.calm = 0; };
  const pay = (n) => { s.cash = Math.max(0, s.cash + n); keepBest('drive', s.cash); };
  const down = (why) => {
    s.big = [why, 200]; s.job = null; pay(-Math.min(s.cash, 150)); play(why === 'busted' ? 'disconnect' : 'wasted'); count('palm', false);
    s.stars = 0; s.caught = 0; s.after = 190; me.vx = 0; me.vy = 0;
  };
  const back = () => { const x = nearRoad(me.x); const y = nearRoad(me.y); Object.assign(me, { x: x + 42, y: y + 150, a: Math.PI / 2, vx: 0, vy: 0 }); cops = []; s.health = 100; s.wet = 0; if (!s.offer) newOffer(); };
  const dust = (x, y, c, n, v = 3) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * v, vy: (Math.random() - 0.5) * v, n: 30 + Math.random() * 20, c, r: 3 + Math.random() * 4 }); };
  const cheat = (id) => { if (id === 'health') { s.health = 100; pay(250000); } else if (id === 'calm') { s.stars = 0; cops = []; } else if (id === 'wanted') { s.heat = 0; wanted(2); } else { s.fly = 900; say('Your car can fly', 'For fifteen seconds. Land on something flat'); } };

  /* The engine, and the radio through the games slider of the Volume Mixer */
  let hum = null; let station = 0;
  const engine = () => { const c = audio(); if (!c || hum) return; const o = c.createOscillator(); const o2 = c.createOscillator(); const f = c.createBiquadFilter(); const g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(output('games')); o.start(); o2.start(); hum = { o, o2, g, f, c }; };
  const deck = makeDeck(() => {}, () => tune(station), 'games');
  const tune = (n) => { station = n; deck.pause(); const [, k] = STATIONS[n]; if (k !== null) { deck.load(k); deck.play(); } };
  const start = () => { if (s.mode !== 'title') return; s.mode = 'drive'; engine(); tune(station); say('Follow the pink arrow', 'Stop in the ring to take the job', 300); play('restore'); };
  again();
  tell.current = { again: () => { again(); if (hum) { s.mode = 'drive'; say('Follow the pink arrow', 'Stop in the ring to take the job', 300); } }, start, look: () => ({ x: me.x, y: me.y, speed: Math.hypot(me.vx, me.vy), stars: s.stars, cash: s.cash, mode: s.mode, job: !!s.job, tapes: s.tapes.filter(Boolean).length, cars: cars.length, health: s.health }), put: (o) => Object.assign(me, o), goal: () => s.job || s.offer, tapesAt: city.tapes, set: (o) => Object.assign(s, o) };

  const people = () => {
    const far = Math.max(size.w, size.h) / cam.k;
    cars = cars.filter((c) => Math.hypot(c.x - me.x, c.y - me.y) < 1900);
    if (cars.length < 26 && t % 6 === 0) {
      const node = [Math.round(me.x / PITCH) + ((Math.random() * 7) | 0) - 3, Math.round(me.y / PITCH) + ((Math.random() * 7) | 0) - 3]; const dir = (Math.random() * 4) | 0; const from = [node[0] - [1, 0, -1, 0][dir], node[1] - [0, 1, 0, -1][dir]];
      if ([...node, ...from].every((v) => v >= 0 && v <= N)) { const kind = ['sedan', 'sedan', 'taxi', 'pickup', 'sport'][(Math.random() * 5) | 0]; const c = newDriver(node, dir, 120 + Math.random() * 300, kind, kind === 'taxi' ? '#f2b21d' : PAINT[(Math.random() * 8) | 0]); if (Math.hypot(c.x - me.x, c.y - me.y) > far * 0.62 && !cars.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 130)) cars.push(c); }
    }
    cops = cops.filter((c) => (s.stars || Math.hypot(c.x - me.x, c.y - me.y) < 900) && Math.hypot(c.x - me.x, c.y - me.y) < 2600);
    if (cops.length < s.stars && t % 50 === 0) for (let k = 0; k < 20; k++) { const x = nearRoad(me.x + (Math.random() - 0.5) * 2600); const y = nearRoad(me.y + (Math.random() - 0.5) * 2600); const d = Math.hypot(x - me.x, y - me.y); if (d > far * 0.62 && d < 1700) { cops.push({ ...newCar(x, y, Math.atan2(me.y - y, me.x - x), 'police', '#f4f6fa') }); break; } }
  };
  const rules = () => {
    const v = Math.hypot(me.vx, me.vy);
    if (s.heat > 0) s.heat--;
    if (s.stars) { const close = cops.some((c) => Math.hypot(c.x - me.x, c.y - me.y) < 620); s.calm = close ? 0 : s.calm + DT; if (s.calm > 9) { s.stars--; s.calm = 0; if (!s.stars) say('They lost you'); } s.caught = v < 45 && !s.fly && cops.some((c) => Math.hypot(c.x - me.x, c.y - me.y) < 88) ? s.caught + DT : 0; if (s.caught > 1.8) { down('busted'); return; } }
    if (s.health <= 0) { dust(me.x, me.y, '#ff8a2c', 60, 9); play('boom'); down('wasted'); return; }
    if (isWater(me.x, me.y) && !s.fly) { dust(me.x, me.y, '#bfe9ff', 40, 7); play('recycle'); down('soaked'); return; }
    const o = s.offer;
    if (o && !s.job && Math.hypot(o.x - me.x, o.y - me.y) < 74 && v < 130 && !s.fly) { const to = post(1300, 3600); const d = Math.abs(to.x - me.x) + Math.abs(to.y - me.y); s.job = { ...to, n: o.n, left: d / 255 + 9, pay: Math.round(d / 9 / 10) * 10 }; s.offer = null; say(...JOBS[o.n], 260); play('connect'); }
    if (s.job) {
      s.job.left -= DT;
      if (s.job.left <= 0) { say('Too late', 'Somebody else got the tip'); play('error'); s.job = null; newOffer(); }
      else if (Math.hypot(s.job.x - me.x, s.job.y - me.y) < 74 && v < 130 && !s.fly) { const tip = Math.round(s.job.left) * 5; pay(s.job.pay + tip); s.done++; dust(me.x, me.y, '#7dffb0', 22, 5); say(`$${s.job.pay} and a tip of $${tip}`, s.done < 5 ? `${s.done} of 5 jobs` : ''); play('coin'); s.job = null; newOffer(); if (s.done === 5) { count('palm', true); find('palm'); missionPassed(`$${s.cash.toLocaleString('en-US')}`); } }
    }
    city.tapes.forEach((p, i) => { if (!s.tapes[i] && Math.hypot(p.x - me.x, p.y - me.y) < 46) { s.tapes[i] = true; const n = s.tapes.filter(Boolean).length; pay(100); play('achievement'); say(`Hidden cassette ${n} of 10`, n === 10 ? 'That was the last one' : '$100'); if (n === 10) find('tapes'); } });
    if (s.spray) s.spray--; else if (Math.hypot(city.spray.x - me.x, city.spray.y - me.y) < 70 && v < 160 && (s.stars || s.health < 100)) { me.color = PAINT[(Math.random() * 8) | 0]; s.stars = 0; cops = []; s.health = 100; pay(-Math.min(s.cash, 100)); s.spray = 600; play('recycle'); dust(me.x, me.y, me.color, 30, 5); say('New paint, new you', 'The police are looking for another colour'); }
  };
  const palms = (c, p, sx, sy, up) => {
    const [x, y] = up(p.x, p.y, 0); const [a, b] = up(p.x, p.y, p.h); if (a < -90 || a > sx + 90 || b < -90 || b > sy + 90) return;
    c.strokeStyle = '#5a3f3a'; c.lineWidth = 7 * cam.k; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke();
    const sway = Math.sin(t / 50 + p.x) * 0.07; for (let i = 0; i < 9; i++) { const g = (i / 9) * 6.283 + sway; const r = (42 + (i % 3) * 7) * cam.k; c.strokeStyle = i % 2 ? '#1f7a5a' : '#2f9c6c'; c.lineWidth = 9 * cam.k; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + Math.cos(g) * r * 0.6, b + Math.sin(g) * r * 0.6 - 7 * cam.k, a + Math.cos(g + 0.16) * r, b + Math.sin(g + 0.16) * r); c.stroke(); }
  };
  const car = (c, o, lift = 0) => {
    c.save(); c.translate(o.x, o.y); c.rotate(o.a);
    const l = o.kind === 'pickup' ? 41 : 38; const w = 18;
    c.fillStyle = 'rgba(8,4,24,.42)'; c.beginPath(); c.roundRect(-l + 4 + lift, -w + 6 + lift, l * 2, w * 2, 9); c.fill();
    c.scale(1 + lift / 160, 1 + lift / 160);
    c.fillStyle = '#15121f'; [[-26, -w - 1], [16, -w - 1], [-26, w - 5], [16, w - 5]].forEach(([x, y]) => c.fillRect(x, y, 14, 6));
    c.fillStyle = o.color; c.beginPath(); c.roundRect(-l, -w, l * 2, w * 2, o.kind === 'sport' ? [7, 16, 16, 7] : 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-l + 5, -w + 2, l * 2 - 14, 4); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-l + 5, w - 6, l * 2 - 14, 4);
    c.fillStyle = '#1b2436'; if (o.kind === 'pickup') { c.beginPath(); c.roundRect(-2, -14, 21, 28, 5); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-36, -14, 29, 28); } else { c.beginPath(); c.roundRect(-23, -14, 40, 28, 7); c.fill(); }
    c.fillStyle = o.color; if (o.kind !== 'pickup') { c.beginPath(); c.roundRect(-15, -12, 21, 24, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-13, -10, 17, 6); }
    if (o.kind === 'taxi') { c.fillStyle = '#fff6cf'; c.fillRect(-8, -7, 8, 14); } if (o.kind === 'sport') { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-l + 2, -3, 24, 2); c.fillRect(17, -3, 18, 2); c.fillRect(-l + 2, 2, 24, 2); c.fillRect(17, 2, 18, 2); }
    if (o.kind === 'police') { c.fillStyle = '#1c2740'; c.fillRect(17, -w, 13, w * 2); c.fillRect(-l + 6, -w, 9, w * 2); c.fillStyle = t % 20 < 10 ? '#ff2f4a' : '#651422'; c.fillRect(-8, -12, 7, 11); c.fillStyle = t % 20 < 10 ? '#16306b' : '#3f8bff'; c.fillRect(-8, 1, 7, 11); }
    c.fillStyle = '#fff3c4'; c.fillRect(l - 4, -w + 3, 4, 8); c.fillRect(l - 4, w - 11, 4, 8); c.fillStyle = o.brake ? '#ff2a3a' : '#8d1626'; c.fillRect(-l, -w + 3, 4, 9); c.fillRect(-l, w - 12, 4, 9);
    c.restore();
  };

  return {
    peek: tell.current,
    end: () => { deck.pause(); if (hum) { hum.o.stop(); hum.o2.stop(); hum = null; } },
    key: (k) => {
      if (s.mode === 'title') { if (k === 'enter' || k === 'space') start(); return; }
      if (k === 'q') { tune((station + 1) % STATIONS.length); say(STATIONS[station][0], STATIONS[station][1] === null ? '' : TUNES[STATIONS[station][1]].name, 130); }
      if (k === 'x') { play('nudge'); cars.forEach((c) => { if (Math.hypot(c.x - me.x, c.y - me.y) < 200) c.wait = 9; }); }
      if (k.length === 1) { typed = (typed + k).slice(-20); const hit = Object.keys(CHEATS).find((w) => typed.endsWith(w)); if (hit) { typed = ''; cheat(CHEATS[hit]); } }
    },
    update: () => {
      t++;
      bits = bits.filter((b) => { b.x += b.vx; b.y += b.vy; b.vx *= 0.95; b.vy *= 0.95; return b.n-- > 0; });
      if (s.say && --s.say[2] < 0) s.say = null; if (s.big && --s.big[1] < 0) s.big = null;
      if (s.mode === 'title') { me.x = PITCH * 3.5 + Math.cos(t / 900) * 900; me.y = PITCH * 3.5 + Math.sin(t / 900) * 900; }
      else if (s.after) { if (--s.after === 0) back(); }
      else {
        const gas = held.has('arrowup') || held.has('w') ? 1 : held.has('arrowdown') || held.has('s') ? -1 : 0; const steer = (held.has('arrowright') || held.has('d') ? 1 : 0) - (held.has('arrowleft') || held.has('a') ? 1 : 0);
        s.steer = (s.steer || 0) + (steer - (s.steer || 0)) * 0.22; // a wheel, not a switch
        const off = !(Math.abs(me.x - nearRoad(me.x)) < ROAD + 34 || Math.abs(me.y - nearRoad(me.y)) < ROAD + 34); const sand = me.x > SIZE + ROAD + 60 || me.x < -ROAD - 20;
        drive(me, { gas, steer: s.steer, hand: held.has('space') }, DT, s.fly ? 760 : sand ? 360 : off ? 520 : 690);
        if (s.fly) { s.fly--; if (s.fly === 0 && city.boxes.some((b) => me.x > b.x && me.x < b.x + b.w && me.y > b.y && me.y < b.y + b.h)) s.fly = 1; }
        else {
          const hard = crash(me, city.boxes); if (hard > 150) { s.health -= hard / 26; play('hit'); dust(me.x, me.y, '#ffd27a', 9, 6); }
          for (const o of [...cars, ...cops]) { const h = bump(me, o); if (h > 110) { play('hit'); dust((me.x + o.x) / 2, (me.y + o.y) / 2, '#ffd27a', 8, 6); s.health -= h / 34; if (o.kind === 'police') { s.health -= 2; wanted(s.stars ? (h > 330 ? 1 : 0) : 1); } else if (h > 210) wanted(1); } }
          if (me.skid && t % 2 === 0) { [-14, 14].forEach((d) => marks.push({ x: me.x - Math.cos(me.a) * 24 - Math.sin(me.a) * d, y: me.y - Math.sin(me.a) * 24 + Math.cos(me.a) * d, a: me.a })); if (marks.length > 500) marks.splice(0, 2); if (t % 6 === 0) dust(me.x - Math.cos(me.a) * 26, me.y - Math.sin(me.a) * 26, 'rgba(230,220,245,.5)', 1, 1); }
        }
        if (s.health < 35 && t % 7 === 0) dust(me.x + Math.cos(me.a) * 28, me.y + Math.sin(me.a) * 28, 'rgba(60,50,70,.7)', 1, 1.5);
        rules();
      }
      people();
      const all = [...cars, ...cops, ...(s.fly || s.mode === 'title' ? [] : [me])];
      cars.forEach((c) => { driveAlong(c, all, DT); crash(c, city.boxes); }); cops.forEach((c) => { if (s.stars && !s.after) chase(c, me, DT); else drive(c, { gas: 0, steer: 0, hand: true }, DT); crash(c, city.boxes); });
      const list = [...cars, ...cops]; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) bump(list[i], list[j]);
      walkers.forEach((w) => { w.p = (w.p + w.v * DT + 4) % 4; const [x, y] = foot(w); const d = Math.hypot(x - me.x, y - me.y); if (d < 95 && !s.fly && s.mode === 'drive') { w.dx += ((x - me.x) / d) * 6; w.dy += ((y - me.y) / d) * 6; if (!w.o) { w.o = 60; } } w.dx *= 0.94; w.dy *= 0.94; if (w.o) w.o--; });
      const v = Math.hypot(me.vx, me.vy); const base = Math.max(0.5, Math.min(1.15, Math.min(size.w, size.h) / 660)); const k = base * (1.05 - Math.min(0.32, v / 1900)) * (s.fly ? 0.85 : 1);
      cam.k += (k - cam.k) * 0.03; cam.x += (me.x + me.vx * 0.32 - cam.x) * (s.mode === 'title' ? 1 : 0.09); cam.y += (me.y + me.vy * 0.32 - cam.y) * (s.mode === 'title' ? 1 : 0.09);
      if (hum) { const on = s.mode === 'drive' && !s.after; hum.o.frequency.setTargetAtTime(38 + v * 0.16, hum.c.currentTime, 0.05); hum.o2.frequency.setTargetAtTime(19 + v * 0.08, hum.c.currentTime, 0.05); hum.f.frequency.setTargetAtTime(170 + v * 0.7, hum.c.currentTime, 0.05); hum.g.gain.setTargetAtTime(on ? 0.05 + Math.min(0.05, v / 9000) : 0, hum.c.currentTime, 0.08); if (s.stars && cops.length && on && t % 48 === 0 && cops.some((c) => Math.hypot(c.x - me.x, c.y - me.y) < 900)) play('siren'); }
    },
    draw: (c, w, h) => {
      const cx = w / 2; const cy = h / 2; const { k } = cam;
      const X = (x) => (x - cam.x) * k + cx; const Y = (y) => (y - cam.y) * k + cy;
      const up = (x, y, z) => { const a = X(x); const b = Y(y); return [cx + (a - cx) * (1 + z), cy + (b - cy) * (1 + z)]; };
      const view = { l: cam.x - cx / k, r: cam.x + cx / k, t: cam.y - cy / k, b: cam.y + cy / k };
      // Water with the last light on it, sand, then the island
      const sea = c.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#2a2f7d'); sea.addColorStop(1, '#5a3a90'); c.fillStyle = sea; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,150,190,.16)'; for (let y = Math.floor(view.t / 46) * 46; y < view.b; y += 46) for (let x = Math.floor(view.l / 190) * 190; x < view.r; x += 190) if (isWater(x, y) || isWater(x + 60, y)) c.fillRect(X(x + ((y * 7) % 130) + Math.sin(t / 45 + y) * 12), Y(y), 58 * k, 3 * k);
      c.save(); c.translate(cx - cam.x * k, cy - cam.y * k); c.scale(k, k);
      c.fillStyle = 'rgba(255,220,240,.35)'; c.fillRect(SHORE.west - 9, SHORE.north - 9, SHORE.east - SHORE.west + 18 + Math.sin(t / 40) * 7, SHORE.south - SHORE.north + 18);
      c.fillStyle = '#4b6b62'; c.fillRect(SHORE.west, SHORE.north, SHORE.east - SHORE.west, SHORE.south - SHORE.north); c.fillStyle = '#c99a86'; c.fillRect(SIZE + ROAD + 50, SHORE.north, SHORE.east - SIZE - ROAD - 50, SHORE.south - SHORE.north); c.fillStyle = '#a87a73'; c.fillRect(SIZE + ROAD, -ROAD, 50, SIZE + ROAD * 2);
      for (let y = Math.max(-60, Math.floor(view.t / 170) * 170); y < Math.min(SIZE, view.b) && view.r > SIZE; y += 170) { const x = SIZE + 330 + ((y * 13) % 120); c.fillStyle = PAINT[Math.abs((y / 170) | 0) % 8]; c.beginPath(); c.arc(x, y + 80, 22, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.beginPath(); for (let q = 0; q < 3; q++) { c.moveTo(x - Math.cos(q * 1.047) * 21, y + 80 - Math.sin(q * 1.047) * 21); c.lineTo(x + Math.cos(q * 1.047) * 21, y + 80 + Math.sin(q * 1.047) * 21); } c.stroke(); c.fillStyle = '#e9dccf'; c.fillRect(x + 34, y + 62, 18, 40); }
      c.fillStyle = '#3a3550'; c.fillRect(-ROAD, -ROAD, SIZE + ROAD * 2, SIZE + ROAD * 2);
      const i0 = Math.max(0, Math.floor(view.l / PITCH)); const i1 = Math.min(N - 1, Math.floor(view.r / PITCH)); const j0 = Math.max(0, Math.floor(view.t / PITCH)); const j1 = Math.min(N - 1, Math.floor(view.b / PITCH));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * PITCH + ROAD; const y = j * PITCH + ROAD; const z = PITCH - ROAD * 2; c.fillStyle = '#2a263c'; c.beginPath(); c.roundRect(x - 4, y - 4, z + 8, z + 8, 20); c.fill(); c.fillStyle = '#8d7f9c'; c.beginPath(); c.roundRect(x, y, z, z, 17); c.fill(); c.fillStyle = '#5d6b72'; c.fillRect(x + 30, y + 30, z - 60, z - 60); }
      c.fillStyle = '#d8b84e'; for (let g = 0; g <= N; g++) for (let q = 0; q < N; q++) for (let d = 120; d < PITCH - 110; d += 62) { const a = q * PITCH + d; const b = g * PITCH; if (b > view.l - 9 && b < view.r + 9 && a > view.t - 40 && a < view.b) c.fillRect(b - 2, a, 4, 32); if (b > view.t - 9 && b < view.b + 9 && a > view.l - 40 && a < view.r) c.fillRect(a, b - 2, 32, 4); }
      c.fillStyle = 'rgba(235,230,245,.62)'; for (let j = Math.max(0, j0); j <= Math.min(N, j1 + 1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1 + 1); i++) for (let q = -4; q <= 4; q++) { const x = i * PITCH; const y = j * PITCH; if (j > 0) c.fillRect(x + q * 18 - 5, y - ROAD - 20, 10, 16); if (j < N) c.fillRect(x + q * 18 - 5, y + ROAD + 4, 10, 16); if (i > 0) c.fillRect(x - ROAD - 20, y + q * 18 - 5, 16, 10); if (i < N) c.fillRect(x + ROAD + 4, y + q * 18 - 5, 16, 10); }
      city.parks.forEach((p) => { c.fillStyle = '#2f7d5c'; c.beginPath(); c.roundRect(p.x, p.y, p.s, p.s, 22); c.fill(); c.strokeStyle = '#b79a86'; c.lineWidth = 16; c.beginPath(); c.arc(p.x + p.s / 2, p.y + p.s / 2, 128, 0, 7); c.stroke(); if (p.pond) { c.fillStyle = '#4257b5'; c.beginPath(); c.ellipse(p.x + p.s / 2, p.y + p.s / 2, 84, 62, 0.4, 0, 7); c.fill(); c.fillStyle = 'rgba(255,170,210,.35)'; c.fillRect(p.x + p.s / 2 - 36, p.y + p.s / 2 - 8 + Math.sin(t / 30) * 3, 52, 4); } });
      city.lots.forEach((p) => { c.fillStyle = '#474360'; c.fillRect(p.x, p.y, p.s, p.s); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; for (let q = 0; q < 6; q++) c.strokeRect(p.x + 14 + q * 54, p.y + p.s - 104, 54, 90); });
      c.fillStyle = '#25a9c9'; c.fillRect(city.spray.x + ROAD - 4, city.spray.y - 52, 44, 104); c.save(); c.translate(city.spray.x + ROAD + 18, city.spray.y); c.rotate(Math.PI / 2); c.fillStyle = '#fff'; c.font = '900 17px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillText('SPRAY & GO', 0, 6); c.restore();
      c.fillStyle = 'rgba(14,10,26,.42)'; marks.forEach((m) => { c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.fillRect(-7, -3, 14, 6); c.restore(); });
      city.tapes.forEach((p, i) => { if (s.tapes[i]) return; const z = 1 + Math.sin(t / 14 + i) * 0.12; c.globalAlpha = 0.7; c.drawImage(pink, p.x - 60, p.y - 60); c.globalAlpha = 1; c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(t / 40) * 0.3); c.scale(z, z); c.fillStyle = '#1d1a2b'; c.beginPath(); c.roundRect(-19, -12, 38, 24, 3); c.fill(); c.fillStyle = '#ffd34f'; c.fillRect(-15, -9, 30, 9); c.fillStyle = '#fff'; [-7, 7].forEach((x) => { c.beginPath(); c.arc(x, 4, 4, 0, 7); c.fill(); }); c.restore(); });
      const goal = s.job || s.offer; if (goal && s.mode === 'drive') { const q = (t % 60) / 60; c.strokeStyle = s.job ? '#7dffb0' : '#ff5fbe'; c.lineWidth = 7; c.globalAlpha = 1 - q; c.beginPath(); c.arc(goal.x, goal.y, 46 + q * 32, 0, 7); c.stroke(); c.globalAlpha = 0.28; c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(goal.x, goal.y, 48, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(goal.x, goal.y, 48, 0, 7); c.stroke(); }
      walkers.forEach((p) => { const [x, y] = foot(p); if (x < view.l - 20 || x > view.r + 20 || y < view.t - 20 || y > view.b + 20) return; const st = Math.sin(t / 5 + p.p * 9) * 3; c.fillStyle = 'rgba(10,5,20,.35)'; c.beginPath(); c.arc(x + 3, y + 4, 9, 0, 7); c.fill(); c.fillStyle = p.c; c.beginPath(); c.ellipse(x, y, 10, 6, Math.floor(p.p) % 2 ? 0 : 1.57, 0, 7); c.fill(); c.fillStyle = '#e6b48f'; c.beginPath(); c.arc(x + st * 0.3, y, 4.6, 0, 7); c.fill(); if (p.o > 0) { c.fillStyle = '#fff'; c.font = '700 15px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillText('Hey!', x, y - 16); } });
      cars.forEach((o) => car(c, o)); cops.forEach((o) => car(c, o)); if (s.mode === 'drive' && !s.fly && !(s.after && s.big?.[0] !== 'busted')) car(c, me);
      bits.forEach((b) => { c.globalAlpha = Math.min(1, b.n / 25); c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }); c.globalAlpha = 1;
      // Lights
      c.globalCompositeOperation = 'lighter';
      for (let g = 0; g <= N; g++) for (let q = 0; q < N; q++) for (const d of [170, 430]) { const a = q * PITCH + d; const b = g * PITCH; if (b > view.l - 120 && b < view.r + 120 && a > view.t - 120 && a < view.b + 120) c.drawImage(lamp, b - 110 + (d > 300 ? 74 : -74), a - 110); if (b > view.t - 120 && b < view.b + 120 && a > view.l - 120 && a < view.r + 120) c.drawImage(lamp, a - 110, b - 110 + (d > 300 ? 74 : -74)); }
      [...cars, ...cops, ...(s.mode === 'drive' && !s.after ? [me] : [])].forEach((o) => { if (o.x < view.l - 260 || o.x > view.r + 260 || o.y < view.t - 260 || o.y > view.b + 260) return; c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.drawImage(cones, 36, -85); c.restore(); });
      cops.forEach((o) => c.drawImage(t % 20 < 10 ? red : blue, o.x - 90, o.y - 90)); c.globalCompositeOperation = 'source-over';
      c.restore();
      // Buildings and palms stand up from the ground: the far ones first
      const tall = [...city.boxes.map((b) => ({ b, d: Math.hypot(b.x + b.w / 2 - cam.x, b.y + b.h / 2 - cam.y) })), ...city.palms.map((p) => ({ p, d: Math.hypot(p.x - cam.x, p.y - cam.y) }))].filter((o) => o.d < Math.hypot(cx, cy) / k + 260).sort((a, b) => b.d - a.d);
      tall.forEach(({ b, p }) => {
        if (p) { palms(c, p, w, h, up); return; }
        const at = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]; const lo = at.map(([x, y]) => up(x, y, 0)); const hi = at.map(([x, y]) => up(x, y, b.up));
        if (hi.every(([x]) => x < 0) || hi.every(([x]) => x > w) || hi.every(([, y]) => y < 0) || hi.every(([, y]) => y > h)) return;
        [[0, 1, 0.42, lo[0][1] > cy], [1, 2, 0.62, lo[1][0] < cx], [2, 3, 0.8, lo[2][1] < cy], [3, 0, 0.55, lo[3][0] > cx]].forEach(([m, n, shade, seen]) => {
          if (!seen) return;
          c.fillStyle = b.wall; c.beginPath(); c.moveTo(...lo[m]); c.lineTo(...lo[n]); c.lineTo(...hi[n]); c.lineTo(...hi[m]); c.closePath(); c.fill(); c.fillStyle = `rgba(28,14,60,${0.95 - shade * 0.62})`; c.fill();
          const on = (u, v) => { const ax = lo[m][0] + (lo[n][0] - lo[m][0]) * u; const ay = lo[m][1] + (lo[n][1] - lo[m][1]) * u; const bx = hi[m][0] + (hi[n][0] - hi[m][0]) * u; const by = hi[m][1] + (hi[n][1] - hi[m][1]) * u; return [ax + (bx - ax) * v, ay + (by - ay) * v]; };
          const floors = Math.max(1, Math.round(b.up * 13)); const cols = Math.round((m % 2 ? b.h : b.w) / 30);
          for (let f = 0; f < floors; f++) for (let q = 0; q < cols; q++) { const lit = (q * 7 + f * 5 + b.x) % 5; if (lit > 2) continue; c.fillStyle = lit === 0 ? 'rgba(255,214,130,.85)' : lit === 1 ? 'rgba(255,170,200,.45)' : 'rgba(120,200,255,.3)'; const u0 = (q + 0.25) / cols; const u1 = (q + 0.75) / cols; const v0 = (f + 0.28) / floors; const v1 = (f + 0.76) / floors; c.beginPath(); c.moveTo(...on(u0, v0)); c.lineTo(...on(u1, v0)); c.lineTo(...on(u1, v1)); c.lineTo(...on(u0, v1)); c.fill(); }
        });
        c.beginPath(); hi.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = b.wall; c.fill(); c.fillStyle = 'rgba(58,26,88,.3)'; c.fill();
        roof(c, hi, b, t);
        c.beginPath(); hi.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.strokeStyle = b.neon; c.lineWidth = 2.5 * k; c.shadowColor = b.neon; c.shadowBlur = 11; c.stroke(); c.shadowBlur = 0;
        const [x, y] = hi[0]; const rw = hi[1][0] - x; const rh = hi[3][1] - y;
        if (b.sign) { c.save(); c.translate(x + rw / 2, y + rh / 2); c.font = `900 ${Math.min(rw / (b.sign.length * 0.78), 30 * k)}px "Segoe UI", sans-serif`; c.textAlign = 'center'; c.fillStyle = (t + b.x) % 190 < 6 ? 'rgba(255,255,255,.35)' : '#fff'; c.shadowColor = b.neon; c.shadowBlur = 16; c.fillText(b.sign, 0, 6 * k); c.restore(); }
      });
      if (s.fly && s.mode === 'drive') { c.save(); c.translate(cx - cam.x * k, cy - cam.y * k); c.scale(k, k); car(c, me, 26); c.restore(); }
      const dusk = c.createLinearGradient(0, 0, 0, h); dusk.addColorStop(0, 'rgba(255,90,140,.13)'); dusk.addColorStop(0.5, 'transparent'); dusk.addColorStop(1, 'rgba(40,10,90,.22)'); c.fillStyle = dusk; c.fillRect(0, 0, w, h);
      if (s.mode === 'title') { title(c, w, h, t); return; }
      hud(c, w, h, { s, me, city, cops, t, station, goal, X, Y });
    },
  };
};
/** Where somebody on the sidewalk is: `p` runs once around the block, 0 to 4 */
const foot = (w) => { const x = w.i * PITCH + ROAD + 16; const y = w.j * PITCH + ROAD + 16; const z = PITCH - ROAD * 2 - 32; const e = Math.floor(w.p); const f = (w.p - e) * z; const [a, b] = [[f, 0], [z, f], [z - f, z], [0, z - f]][e % 4]; return [x + a + w.dx, y + b + w.dy]; };

/** What stands on a roof. Everything is a share of the roof, so it grows with the building */
const roof = (c, hi, b, t) => {
  const [x, y] = hi[0]; const w = hi[1][0] - x; const h = hi[3][1] - y; const k = w / b.w;
  const box = (u, v, bw, bh, top, side = 'rgba(24,10,44,.5)') => { const a = x + u * w; const d = y + v * h; c.fillStyle = side; c.fillRect(a + 4 * k, d + 5 * k, bw * k, bh * k); c.fillStyle = top; c.fillRect(a, d, bw * k, bh * k); };
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  // The wall around the edge, lit from the north-west, and the seams of the roofing
  c.fillStyle = 'rgba(255,214,235,.2)'; c.fillRect(x, y, w, 7 * k); c.fillRect(x, y, 7 * k, h); c.fillStyle = 'rgba(20,6,44,.34)'; c.fillRect(x, y + h - 7 * k, w, 7 * k); c.fillRect(x + w - 7 * k, y, 7 * k, h);
  c.fillStyle = 'rgba(20,6,44,.13)'; for (let q = 1; q < b.w / 34; q++) c.fillRect(x + q * 34 * k, y + 7 * k, 1.5 * k, h - 14 * k);
  if (b.roof === 0) { box(0.12, 0.13, 40, 30, '#a89bb8'); c.strokeStyle = 'rgba(24,10,44,.6)'; c.lineWidth = 2 * k; c.beginPath(); c.arc(x + 0.12 * w + 20 * k, y + 0.13 * h + 15 * k, 10 * k, 0, 7); const g = t / 9 + b.x; c.moveTo(x + 0.12 * w + (20 - Math.cos(g) * 9) * k, y + 0.13 * h + (15 - Math.sin(g) * 9) * k); c.lineTo(x + 0.12 * w + (20 + Math.cos(g) * 9) * k, y + 0.13 * h + (15 + Math.sin(g) * 9) * k); c.stroke(); box(0.72, 0.74, 26, 20, '#8f83a3'); box(0.72, 0.16, 18, 18, '#7b6f92'); }
  else if (b.roof === 1 && b.up < 0.45) { c.fillStyle = '#e8d6cf'; c.beginPath(); c.roundRect(x + w * 0.52, y + h * 0.6, w * 0.38, h * 0.3, 8 * k); c.fill(); c.fillStyle = '#3cc4e6'; c.beginPath(); c.roundRect(x + w * 0.56, y + h * 0.64, w * 0.3, h * 0.22, 6 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + w * 0.6, y + h * (0.72 + Math.sin(t / 30) * 0.02), w * 0.16, 2); [0, 1, 2].forEach((i) => box(0.14 + i * 0.11, 0.68, 9, 24, PAINT[(i + b.x) % 8 | 0] || '#fff')); }
  else if (b.up > 0.5) { const r = Math.min(w, h) * 0.3; c.strokeStyle = 'rgba(255,226,140,.75)'; c.lineWidth = 4 * k; if (!b.sign) { c.beginPath(); c.arc(x + w / 2, y + h / 2, r, 0, 7); c.moveTo(x + w / 2 - r * 0.35, y + h / 2 - r * 0.5); c.lineTo(x + w / 2 - r * 0.35, y + h / 2 + r * 0.5); c.moveTo(x + w / 2 + r * 0.35, y + h / 2 - r * 0.5); c.lineTo(x + w / 2 + r * 0.35, y + h / 2 + r * 0.5); c.moveTo(x + w / 2 - r * 0.35, y + h / 2); c.lineTo(x + w / 2 + r * 0.35, y + h / 2); c.stroke(); } [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]].forEach(([u, v]) => { c.fillStyle = (t + b.x) % 80 < 40 ? '#ff4860' : '#6d1c30'; c.beginPath(); c.arc(x + u * w, y + v * h, 4 * k, 0, 7); c.fill(); }); }
  else { box(0.1, 0.72, 34, 24, '#8f83a3'); box(0.74, 0.12, 22, 30, '#a89bb8'); c.fillStyle = 'rgba(255,214,130,.6)'; c.fillRect(x + 0.74 * w + 5 * k, y + 0.12 * h + 6 * k, 12 * k, 18 * k); }
  c.restore();
};

const text = (c, s, x, y, size, fill, edge = '#140a26', font = '900') => { c.font = `${font} ${size}px "Segoe UI", sans-serif`; c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 6); c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y); };
const title = (c, w, h, t) => {
  c.fillStyle = 'rgba(20,6,48,.5)'; c.fillRect(0, 0, w, h); c.textAlign = 'center';
  const y = h * 0.4; const sun = c.createLinearGradient(0, y - 130, 0, y + 90); sun.addColorStop(0, '#ffd35c'); sun.addColorStop(1, '#ff4f9a'); c.save(); c.beginPath(); for (let i = 0; i < 9; i++) c.rect(0, y - 140 + i * 26, w, 26 - i * 2); c.clip(); c.fillStyle = sun; c.beginPath(); c.arc(w / 2, y - 20, 112, 0, 7); c.fill(); c.restore();
  const big = Math.min(92, w / 7.6); c.save(); c.translate(w / 2, y + 22); c.transform(1, -0.07, -0.16, 1, 0, 0); c.font = `italic 700 ${big}px "Segoe Script", "Brush Script MT", cursive`; c.lineJoin = 'round'; c.shadowColor = '#ff3fa0'; c.shadowBlur = 26; c.lineWidth = 9; c.strokeStyle = '#7a1470'; c.strokeText('Palm City', 0, 0); c.shadowBlur = 0; c.fillStyle = '#ffe9f6'; c.fillText('Palm City', 0, 0); c.restore();
  text(c, 'A small island, a pink car, and 1986', w / 2, y + 106, 15, '#bfefff', '#1b0a3c', '600');
  if (t % 70 < 48) text(c, 'Press Enter or click', w / 2, h * 0.72, 20, '#ffe27a');
  text(c, 'Arrows or WASD to drive    Space handbrake    Q radio    X horn', w / 2, h * 0.72 + 34, 13, '#e6dcff', '#1b0a3c', '600'); c.textAlign = 'left';
};
const hud = (c, w, h, { s, me, city, cops, t, station, goal, X, Y }) => {
  c.textAlign = 'right';
  const now = new Date(); text(c, `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, w - 16, 32, 21, '#9fe8ff'); text(c, `$${String(s.cash).padStart(8, '0')}`, w - 16, 60, 23, '#8dffb4'); text(c, `${Math.max(0, Math.ceil(s.health))}`, w - 16, 87, 19, s.health < 35 && t % 30 < 15 ? '#fff' : '#ff8ab8');
  c.fillStyle = '#ff5f9c'; c.beginPath(); c.moveTo(w - 62, 87); c.bezierCurveTo(w - 80, 74, w - 70, 66, w - 62, 74); c.bezierCurveTo(w - 54, 66, w - 44, 74, w - 62, 87); c.fill();
  for (let i = 0; i < 5; i++) { const x = w - 24 - i * 25; const y = 108; c.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * 0.6283; const r = q % 2 ? 4.4 : 10.5; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = i < s.stars ? (s.heat > 0 && t % 16 < 8 ? '#fff' : '#ffc93c') : 'rgba(10,4,30,.4)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#140a26'; c.stroke(); }
  c.textAlign = 'left';
  // Radar
  const R = 64; const rx = 16 + R; const ry = h - 16 - R; const q = 0.052; c.save(); c.beginPath(); c.arc(rx, ry, R, 0, 7); c.fillStyle = '#39408f'; c.fill(); c.clip(); c.translate(rx, ry); c.scale(q, q); c.translate(-me.x, -me.y);
  c.fillStyle = '#55705f'; c.fillRect(SHORE.west, SHORE.north, SHORE.east - SHORE.west, SHORE.south - SHORE.north); c.fillStyle = '#d9b39a'; c.fillRect(SIZE + ROAD, SHORE.north, SHORE.east - SIZE - ROAD, SHORE.south - SHORE.north); c.fillStyle = '#d9d3ea'; for (let i = 0; i <= N; i++) { c.fillRect(i * PITCH - 74, -74, 148, SIZE + 148); c.fillRect(-74, i * PITCH - 74, SIZE + 148, 148); } c.restore();
  const dot = (o, col, r, edge) => { let dx = (o.x - me.x) * q; let dy = (o.y - me.y) * q; const d = Math.hypot(dx, dy); if (d > R - 5) { if (!edge) return; dx *= (R - 5) / d; dy *= (R - 5) / d; } c.fillStyle = col; c.strokeStyle = '#140a26'; c.lineWidth = 1.5; c.beginPath(); c.arc(rx + dx, ry + dy, r, 0, 7); c.fill(); c.stroke(); };
  dot(city.spray, '#25c9e9', 4, true); cops.forEach((o) => dot(o, t % 20 < 10 ? '#ff3a52' : '#3f8bff', 3.5)); if (goal) dot(goal, s.job ? '#7dffb0' : '#ff5fbe', 5, true);
  c.save(); c.translate(rx, ry); c.rotate(me.a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -6); c.lineTo(-6, 6); c.closePath(); c.lineWidth = 3; c.strokeStyle = '#140a26'; c.stroke(); c.fill(); c.restore(); c.strokeStyle = '#140a26'; c.lineWidth = 4; c.beginPath(); c.arc(rx, ry, R, 0, 7); c.stroke(); c.strokeStyle = '#ff7cc4'; c.lineWidth = 1.5; c.stroke();
  // Where to
  if (goal && !s.after) { const gx = X(goal.x); const gy = Y(goal.y); if (gx < 40 || gx > w - 40 || gy < 40 || gy > h - 40) { const a = Math.atan2(goal.y - me.y, goal.x - me.x); const mx = X(me.x); const my = Y(me.y); c.save(); c.translate(mx + Math.cos(a) * 92, my + Math.sin(a) * 92); c.rotate(a); c.fillStyle = s.job ? '#7dffb0' : '#ff5fbe'; c.strokeStyle = '#140a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -13); c.lineTo(-4, 0); c.lineTo(-10, 13); c.closePath(); c.stroke(); c.fill(); c.restore(); } }
  c.textAlign = 'center'; if (s.job) text(c, `${Math.floor(s.job.left / 60)}:${String(Math.floor(s.job.left % 60)).padStart(2, '0')}`, w / 2, 40, 28, s.job.left < 10 && t % 30 < 15 ? '#ff6b6b' : '#fff');
  if (s.say) { c.globalAlpha = Math.min(1, s.say[2] / 25); text(c, s.say[0], w / 2, h - 58, 22, '#ffe27a'); text(c, s.say[1], w / 2, h - 32, 15, '#fff', '#140a26', '600'); c.globalAlpha = 1; }
  if (s.big) { c.fillStyle = 'rgba(20,6,40,.45)'; c.fillRect(0, 0, w, h); text(c, s.big[0], w / 2, h / 2 + 10, Math.min(84, w / 8), { busted: '#7fb4ff', wasted: '#ff7a5c', soaked: '#7de8ff' }[s.big[0]]); }
  if (s.fly) text(c, `Flying: ${Math.ceil(s.fly / 60)}`, w / 2, 72, 17, '#bfefff'); c.textAlign = 'right'; text(c, `${STATIONS[station][0]}   ${s.tapes.filter(Boolean).length} of 10 tapes`, w - 16, h - 16, 13, '#d9c8ff', '#140a26', '600'); c.textAlign = 'left';
};

const PalmCity = ({ windowData }) => {
  const [tell] = useState(() => ({ current: {} }));
  const ref = useStage(windowData, make(tell));
  const muted = useConfigStore((x) => x.muted);
  useGameKeys(windowData, { f2: () => tell.current.again() });
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => tell.current.again() }, { label: 'Most money so far', action: () => message({ title: 'Palm City', icon: 'info', main: `$${best('drive').toLocaleString('en-US')}`, text: 'Cheats count. They always did.' }) }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Palm City', width: 460, text: 'Arrow keys or WASD drive, Space is the handbrake, Q changes the radio, X is the horn.\n\nDrive to the pink ring and stop to take a job, then follow the green arrow before the time runs out. Five jobs and you have made it.\n\nBump into people and the police come. Stay away from them for a while, or get new paint at Spray & Go (light blue on the radar).\n\nTen cassettes are hidden on the island. The old cheat codes work, too.' }) }]]]} />
      <div className="stage grow"><canvas ref={ref} aria-label={`Palm City, a driving game. Press Enter to start.${muted ? ' The sound is off.' : ''}`} onPointerDown={() => tell.current.start()} /></div>
    </div>
  );
};
export default PalmCity;
