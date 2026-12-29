// Uses the built desktop the way a visitor does, every part in its own page: npm test, or npm test -- start,games
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { program } from './program.mjs';
const only = process.argv[2];
const server = await preview({ preview: { port: 4899 } });
const { port } = new URL(server.resolvedUrls.local[0]);
const b = await chromium.launch({ channel: 'chrome' });
const parts = {};
const T = (n, f) => {
  parts[n] = f;
};
// A hidden Chrome that locks the mouse holds the real one too, so here the lock is only pretended
const noLock = () => {
  let held = null;
  const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
  Object.defineProperty(document, 'pointerLockElement', { get: () => held, configurable: true });
  Element.prototype.requestPointerLock = function () { held = this; setTimeout(tell); return Promise.resolve(); };
  document.exitPointerLock = () => { held = null; setTimeout(tell); };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Shaking a window and clicking it impatiently only count when they happen within about a second.
// A slow machine cannot move the mouse that fast, so the page's clock stands still meanwhile.
const holdClock = (p) => p.evaluate(() => {
  const now = Date.now();
  window.realNow = Date.now;
  Date.now = () => now;
});
const freeClock = (p) => p.evaluate(() => (Date.now = window.realNow) && null);
let good = 0;
const bad = [];
const ok = (name, v, more = '') => {
  if (v) good++;
  else {
    bad.push(`${name} ${more}`);
    console.log('FAIL', name, more);
  }
};
const found = (p, id) =>
  p
    .waitForFunction(
      (x) =>
        (localStorage.getItem('spicyfalcon-eggs') || JSON.stringify(Object.values(localStorage))).includes(`"${x}\\":`) ||
        Object.entries(localStorage).some(([, v]) => {
          try {
            return !!JSON.parse(v).state?.found?.[x];
          } catch {
            return false;
          }
        }),
      id,
      { timeout: 9000 },
    )
    .then(
      () => true,
      () => false,
    );
// Waits for something to show up instead of guessing how long a machine needs
const seen = (l, timeout = 9000) => l.first().waitFor({ state: 'attached', timeout }).then(() => true, () => false);
const gone = (l, timeout = 9000) => l.first().waitFor({ state: 'detached', timeout }).then(() => true, () => false);
const soon = async (f, timeout = 9000) => { for (const end = Date.now() + timeout; ;) { if (await f()) return true; if (Date.now() > end) return false; await sleep(60); } };
const until = (p, f, arg, timeout = 9000) => p.waitForFunction(f, arg, { timeout }).then(() => true, () => false);
// Where something is once it has stopped moving
const still = async (l) => {
  let was = '';
  let same = 0;
  for (let i = 0; i < 60; i++) {
    const box = await l.boundingBox();
    same = JSON.stringify(box) === was ? same + 1 : 0;
    if (same >= 3) return box; // a slow machine may not have started moving yet
    was = JSON.stringify(box);
    await sleep(70);
  }
  return l.boundingBox();
};
const run = async (p, cmd) => {
  await p.click('.orb');
  await p.fill('.start-search input', 'run');
  await sleep(120);
  await p.keyboard.press('Enter');
  const f = p.locator('.win input.field').last();
  await f.waitFor();
  await f.fill(cmd);
  await p.keyboard.press('Enter');
  await sleep(450);
};
const cmd = async (p, t) => {
  const i = p.locator('.cmd input').last();
  await i.fill(t);
  await i.press('Enter');
  await sleep(200);
};
const pic = (p, n) => (process.env.PICTURES ? p.screenshot({ path: `${process.env.PICTURES}/${n}.png` }) : Promise.resolve());
const dbl = (p, name) => p.locator('.icon', { hasText: name }).first().dblclick();

T('boot', async (p) => {
  // the only one that watches it start
  await p.evaluate(() => sessionStorage.clear());
  await p.addInitScript(() => sessionStorage.removeItem('sf-booted'));
  await p.reload();
  ok('boot shows', await seen(p.locator('.boot-lights')));
  await sleep(1900);
  await pic(p, 'boot');
  await p.locator('.logon-pic').waitFor();
  await sleep(400);
  await pic(p, 'logon');
  await p.waitForSelector('.power', { state: 'detached', timeout: 9000 });
  ok('boot ends', true);
});
T('start', async (p) => {
  await p.click('.orb');
  await sleep(200);
  await pic(p, 'start');
  ok('start opens', await seen(p.locator('.start')));
  await p.click('.start-all button');
  await p.locator('.start-list button', { hasText: /^Games$/ }).click();
  ok('games folder', await seen(p.locator('.start-list button', { hasText: 'Solitaire' })));
  await pic(p, 'allprog');
  await p.fill('.start-search input', 'shetu');
  await sleep(200);
  ok('search finds a project', await seen(p.locator('.start-list .sitem')));
  await pic(p, 'search');
  await p.keyboard.press('Enter');
  await sleep(700);
  ok('search opens it', await soon(async () => (await p.locator('.win').count()) === 1));
  await pic(p, 'project');
  await p.click('.orb');
  await p.locator('.slink', { hasText: 'Computer' }).first().click();
  await sleep(400);
  ok('Computer', await soon(async () => (await p.locator('.win').count()) === 2));
  await p.click('.orb');
  await p.locator('.shut button').nth(1).click();
  await p.locator('.shut .mi', { hasText: 'Lock' }).click();
  await sleep(500);
  await pic(p, 'locked');
  await p.click('.logon-go');
  await p.waitForSelector('.power', { state: 'detached' });
  ok('unlock keeps windows', await soon(async () => (await p.locator('.win').count()) === 2));
  await p.click('.orb');
  await p.locator('.shut button').first().click();
  await sleep(900);
  ok('shutting down', await seen(p.getByText('Shutting down')));
  await p.getByLabel('Power on').waitFor({ timeout: 6000 });
  await sleep(700);
  await p.mouse.click(300, 300);
  ok(
    'power on again',
    await p
      .locator('.boot-lights')
      .waitFor({ timeout: 3000 })
      .then(
        () => 1,
        () => 0,
      ),
  );
});
T('windows', async (p) => {
  await run(p, 'notepad');
  await run(p, 'cmd');
  const w = p.locator('.win').last();
  const cap = await still(w.locator('.caption'));
  const drag = async (x, y) => {
    const c = await still(w.locator('.caption'));
    await p.mouse.move(c.x + 120, c.y + 12);
    await p.mouse.down();
    await p.mouse.move(c.x + 160, c.y + 40, { steps: 4 });
    await p.mouse.move(x, y, { steps: 8 });
    return c;
  };
  await drag(0, 300);
  await sleep(300);
  await pic(p, 'snap');
  ok('snap ghost', await seen(p.locator('.snap-ghost')));
  await p.mouse.up();
  await sleep(400);
  let r = await still(w);
  ok('snap left', r.x < 3 && Math.abs(r.width - 683) < 4, JSON.stringify(r));
  await drag(600, 300);
  await p.mouse.up();
  await sleep(300);
  r = await still(w);
  ok('unsnap', Math.abs(r.width - cap.width - 18) < 30 && r.x > 50, JSON.stringify(r));
  await drag(600, 0);
  await p.mouse.up();
  await sleep(400);
  r = await still(w);
  ok('snap max', r.width > 1360, JSON.stringify(r));
  await w.locator('.caption').dblclick({ position: { x: 300, y: 10 } });
  await sleep(300);
  r = await still(w);
  ok('double-click restores', r.width < 1000);
  const c = await still(w.locator('.caption'));
  await holdClock(p);
  await p.mouse.move(c.x + 150, c.y + 12);
  await p.mouse.down();
  for (let i = 0; i < 8; i++) await p.mouse.move(c.x + (i % 2 ? 60 : 240), c.y + 14, { steps: 3 });
  await p.mouse.up();
  await sleep(400);
  await freeClock(p);
  ok('shake hides others', await soon(async () => (await p.locator('.win.min').count()) === 1));
  const before = await still(w);
  await p.mouse.move(before.x + before.width, before.y + before.height);
  await p.mouse.down();
  await p.mouse.move(before.x + before.width + 90, before.y + before.height + 50, { steps: 5 });
  await p.mouse.up();
  r = await still(w);
  ok('resize', r.width - before.width > 70, JSON.stringify([before, r]));
  await w.getByLabel('Minimize').click();
  await sleep(350);
  ok('minimize', await soon(async () => (await p.locator('.win.min').count()) === 2));
  await p.locator('.task.open').last().click();
  await sleep(300);
  ok('restore', await soon(async () => (await p.locator('.win.min').count()) === 1));
  await p.locator('.task.open').first().hover();
  await sleep(900);
  await pic(p, 'thumb');
  ok('thumbnail', await seen(p.locator('.thumbs')));
  await p.mouse.move(600, 100);
  await sleep(500);
  await p.locator('.task').first().click({ button: 'right' });
  await sleep(250);
  await pic(p, 'jump');
  ok('jump list', await seen(p.locator('.jump')));
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+`');
  await sleep(600);
  await pic(p, 'flip');
  ok('flip 3d', await seen(p.locator('.flip')));
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  await sleep(300);
  ok('flip closes', await gone(p.locator('.flip')));
  await p.hover('.peek-strip');
  await sleep(900);
  await pic(p, 'peek');
  await p.click('.peek-strip');
  await sleep(300);
  ok('show desktop', await soon(async () => (await p.locator('.win:not(.min)').count()) === 0));
  await p.click('.peek-strip');
  await sleep(300);
  ok('and back', await soon(async () => (await p.locator('.win:not(.min)').count()) > 0));
  const t = p.locator('.win:not(.idle) .caption').first();
  await holdClock(p);
  for (let i = 0; i < 10; i++) await t.click({ position: { x: 90, y: 12 }, delay: 10 });
  await freeClock(p);
  ok('not responding', await found(p, 'notresponding'));
});
T('desk', async (p) => {
  await p.mouse.click(700, 600, { button: 'right' });
  await sleep(200);
  await pic(p, 'menu');
  ok('desktop menu', await soon(async () => (await p.locator('.menu .mi').count()) > 4));
  await p.locator('.menu .mi', { hasText: 'New' }).first().hover();
  await sleep(150);
  await p.locator('.menu .menu .mi', { hasText: 'Folder' }).click();
  await sleep(200);
  await p.keyboard.press('Enter');
  ok('new folder', await seen(p.locator('.icon', { hasText: 'New folder' })));
  await p.locator('.icon', { hasText: 'Wastopia' }).click();
  await p.keyboard.press('Delete');
  await sleep(300);
  await p.getByRole('button', { name: 'Yes' }).click();
  await sleep(400);
  ok('delete icon', await gone(p.locator('.icon', { hasText: 'Wastopia' })));
  await dbl(p, 'Recycle Bin');
  await sleep(600);
  ok('it is in the bin', await seen(p.locator('.drow', { hasText: 'Wastopia' })));
  await pic(p, 'bin');
  await p.getByRole('button', { name: 'Empty the Recycle Bin' }).click();
  await sleep(300);
  await p.getByRole('button', { name: 'Yes' }).click();
  ok('recycler', await found(p, 'recycler'));
  await pic(p, 'recycler');
  const i = p.locator('.icon', { hasText: 'Resume' });
  const r = await i.boundingBox();
  await p.mouse.move(r.x + 30, r.y + 30);
  await p.mouse.down();
  await p.mouse.move(700, 640, { steps: 6 });
  await p.mouse.up();
  const r2 = await i.boundingBox();
  ok('drag icon', r2.x > 500, JSON.stringify(r2));
  await p.reload();
  await p.waitForSelector('.taskbar');
  ok('spot kept after reload', await soon(async () => (await i.boundingBox()).x > 500));
  await p.locator('.note textarea').fill('hello note');
  await p.reload();
  await p.waitForSelector('.taskbar');
  ok('note kept', await soon(async () => (await p.locator('.note textarea').inputValue()) === 'hello note'));
  await run(p, 'gadgets');
  for (const g of ['Clock', 'CPU Meter', 'Slide Show', 'Plant']) await p.locator('.win .cell', { hasText: g }).dblclick();
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(400);
  await pic(p, 'gadgets');
  ok('gadgets', await soon(async () => (await p.locator('.gadget').count()) === 4));
  await run(p, 'personalize');
  await p.locator('.win .cell', { hasText: 'Northern Lights' }).click();
  await sleep(500);
  ok('theme', await soon(async () => (await p.locator('.desk').getAttribute('style')).includes('scenes')));
  await pic(p, 'theme');
});
T('tray', async (p) => {
  for (const [n, f] of [
    ['Speakers', 'vol'],
    ['Portfolio_5G', 'net'],
    ['available', 'bat'],
    ['Action Center', 'act'],
    ['Show hidden', 'hid'],
  ]) {
    await p.locator(`.tray-btn[title*="${n}"]`).click();
    await sleep(250);
    ok(`flyout ${n}`, await soon(async () => await p.locator('.flyout').count()));
    await pic(p, `fly-${f}`);
    await p.keyboard.press('Escape');
  }
  await p.click('.clock');
  await sleep(250);
  await pic(p, 'cal');
  await p.locator('.cal-head button').nth(1).click();
  await p.locator('.cal-head button').nth(1).click();
  await p.getByLabel('Earlier').click();
  await p.locator('.cal-grid button', { hasText: '2012' }).click();
  await p.locator('.cal-grid button', { hasText: 'Dec' }).click();
  await p.locator('.cal-grid button:not(.out)', { hasText: '21' }).click();
  await sleep(1400);
  await pic(p, 'doom');
  ok('apocalypse', await found(p, 'apocalypse'));
  await sleep(9800);
  await p.locator('.tray-btn[title*="available"]').click();
  await p.getByText('National grid').click();
  await sleep(1200);
  await pic(p, 'grid');
  ok('load shedding', await seen(p.locator('.fx.dark')));
  await sleep(11500);
  ok('power back', await found(p, 'loadshedding'));
});
T('cheats', async (p) => {
  await p.mouse.click(700, 600);
  await p.keyboard.type('hesoyam');
  await sleep(1500);
  await pic(p, 'cheat');
  ok('hesoyam', await found(p, 'cheat'));
  await sleep(5600);
  await p.keyboard.type('doge');
  await sleep(4500);
  await pic(p, 'doge');
  ok('doge', await found(p, 'doge'));
  await p.keyboard.press('Escape');
  for (const k of 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ')) await p.keyboard.press(k);
  await sleep(500);
  await pic(p, 'konami');
  ok('konami', await found(p, 'konami'));
  await sleep(5000);
  await p.keyboard.type('creeper');
  await sleep(900);
  await pic(p, 'creeper');
  await sleep(2600);
  ok('creeper ends', await gone(p.locator('.fx')));
});
T('cmd', async (p) => {
  await run(p, 'cmd');
  const text = () => p.locator('.cmd').last().innerText();
  await cmd(p, 'help');
  ok('help', await soon(async () => (await text()).includes('PROJECTS')));
  await cmd(p, 'cls');
  await cmd(p, 'dir');
  ok('dir', await soon(async () => (await text()).includes('Downloads')));
  await cmd(p, 'cd downloads');
  await cmd(p, 'type chain_message.txt');
  ok('type', await soon(async () => (await text()).includes('Vista')));
  await cmd(p, 'tree');
  await cmd(p, 'cd \\');
  await cmd(p, 'tree');
  ok('tree', await soon(async () => (await text()).includes('System32')));
  await cmd(p, 'color 0a');
  await cmd(p, 'cls');
  await cmd(p, 'neofetch');
  await pic(p, 'neofetch');
  ok('arch', await found(p, 'arch'));
  await cmd(p, 'nonsense');
  ok('unknown', await soon(async () => (await text()).includes('not recognized')));
  await cmd(p, 'snake');
  await sleep(700);
  await pic(p, 'snake');
  ok('snake', await seen(p.locator('canvas')));
  await sleep(3500);
  ok('snake over', await seen(p.locator('.cmd')));
  await cmd(p, 'hyprland');
  await sleep(900);
  await pic(p, 'hypr');
  ok('hypr', await found(p, 'hypr'));
  await p.locator('.cmd').click();
  await cmd(p, 'harlem shake');
  await sleep(2500);
  await pic(p, 'shake1');
  await sleep(6500);
  await pic(p, 'shake2');
  ok('shake', await found(p, 'shake'));
});
T('eggs', async (p) => {
  await run(p, 'cmd');
  await cmd(p, 'matrix');
  await sleep(2500);
  await pic(p, 'matrix');
  ok('matrix', await found(p, 'matrix'));
  await p.mouse.click(400, 400);
  await sleep(900);
  ok('unplugged', await seen(p.locator('.win textarea')));
  await p.locator('.task.open').first().click();
  await sleep(300);
  if (!(await p.locator('.win:not(.min) .cmd').count())) await p.locator('.task.open').first().click();
  await cmd(p, 'format c:');
  await sleep(2600);
  await pic(p, 'bsod');
  ok('bsod', await found(p, 'bsod'));
  await p.keyboard.press('x');
  await sleep(500);
  ok('restarts', await seen(p.locator('.boot-lights')));
  await p.mouse.click(300, 300);
  await sleep(400);
  const go = async (path) => {
    await run(p, 'explorer');
    const a = p.locator('.win').last().locator('.address');
    await a.click({ position: { x: 400, y: 10 } });
    await p.keyboard.type(path);
    await p.keyboard.press('Enter');
    await sleep(400);
  };
  const open = async (n) => {
    await p.locator('.win').last().locator('.drow,.cell', { hasText: n }).first().dblclick();
    await sleep(500);
  };
  await go('Sample Videos');
  await open('tape_04');
  await sleep(2500);
  await pic(p, 'tape');
  ok('tape', await found(p, 'tape'));
  await p.keyboard.press('Escape');
  await sleep(200);
  await go('New Folder (2)');
  await open('homework');
  await open('maths');
  await open('DO NOT');
  await open('it is');
  ok('homework', await found(p, 'homework'));
  await go('F:\\');
  await open('New Folder.exe');
  await sleep(2200);
  await pic(p, 'virus');
  ok('virus dialogs', await soon(async () => (await p.locator('.win', { hasText: 'OK' }).count()) >= 7));
  for (let i = 0; i < 7; i++) {
    await p.locator('.win .btn', { hasText: 'OK' }).last().click();
    await sleep(80);
  }
  await go('System32');
  await open('hal.dll');
  await p.getByRole('button', { name: 'Delete System32' }).click();
  await sleep(1500);
  await pic(p, 'wasted');
  ok('wasted', await found(p, 'wasted'));
});
T('web', async (p) => {
  await dbl(p, 'Internet Explorer');
  await sleep(900);
  await p.getByRole('button', { name: 'CLICK HERE TO CLAIM' }).click();
  await sleep(400);
  await pic(p, 'prize');
  ok('visitor', await found(p, 'visitor'));
  await p.getByRole('button', { name: 'Also install' }).click();
  ok('toolbars', await found(p, 'toolbars'));
  await sleep(400);
  await p.getByRole('button', { name: 'OK', exact: true }).click();
  for (let i = 0; i < 4; i++) await p.locator('.ie-bar .btn').first().click();
  await pic(p, 'toolbars');
  ok('five toolbars', await soon(async () => (await p.locator('.ie-bar').count()) === 5));
  const addr = p.getByLabel('Address');
  await addr.fill('github.com');
  await addr.press('Enter');
  await sleep(300);
  ok('blocked page', await seen(p.getByText('cannot display')));
  await p.getByLabel('Back').click();
  await sleep(200);
  ok('back', await seen(p.getByText('Headlines')));
  await p.locator('.nav .search input').fill('plant');
  await p.keyboard.press('Enter');
  await sleep(300);
  ok('search', await soon(async () => (await p.locator('.hit').count()) > 2));
  await addr.fill('spicyfalcon619.github.io');
  await addr.press('Enter');
  await sleep(5000);
  await pic(p, 'iframe');
  ok('real site loads', p.frames().length > 1);
});
T('msn', async (p) => {
  await dbl(p, 'Messenger');
  await sleep(700);
  const say = async (t) => {
    await p.locator('.msn textarea').fill(t);
    await p.keyboard.press('Enter');
    await sleep(3300);
  };
  await say('hello');
  await say('tell me about shetu');
  await say('do you have a resume?');
  await pic(p, 'msn2');
  const n = await p.locator('.msn-log > div').count();
  ok('answers', n === 7, String(n));
  await p.locator('.msn-log .linky').first().click();
  await sleep(500);
  ok('link opens project', await soon(async () => (await p.locator('.win').count()) === 2));
  await p.locator('.win:not(.closing) .key.x').last().click();
  await sleep(300);
  for (let i = 0; i < 5; i++) {
    await p.locator('.msn-tools button').first().click();
    await sleep(150);
  }
  ok('nudge', await found(p, 'nudge'));
});
T('games', async (p) => {
  await run(p, 'flappy');
  await sleep(500);
  await p.locator('canvas').first().click();
  for (let i = 0; i < 5; i++) {
    await sleep(300);
    await p.keyboard.press('Space');
  }
  await pic(p, 'flap2');
  await sleep(2500);
  await pic(p, 'flap3');
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(300);
  await run(p, 'cube');
  await sleep(500);
  const c = await p.locator('.cube-stage').boundingBox();
  const cx = c.x + c.width / 2;
  const cy = c.y + c.height / 2;
  await p.mouse.move(cx - 30, cy + 30);
  await p.mouse.down();
  await p.mouse.move(cx - 90, cy + 25, { steps: 6 });
  await p.mouse.up();
  await sleep(500);
  await pic(p, 'cube2');
  await p.getByRole('button', { name: 'Show me how' }).click();
  await sleep(700);
  ok('undo solves', await seen(p.getByText('in reverse')));
  await p.getByRole('button', { name: 'Scramble' }).click();
  ok('scrambled', await seen(p.getByText('Scrambled.'), 15000));
  await pic(p, 'cube3');
});
T('cards', async (p) => {
  await run(p, 'solitaire');
  await sleep(400);
  for (let i = 0; i < 30; i++) {
    await p.getByLabel('Draw a card').click();
    if (i % 3 === 0)
      await p
        .locator('.felt .slot')
        .nth(1)
        .locator('.card')
        .last()
        .dblclick()
        .catch(() => {});
  }
  ok('draws', await soon(async () => (await p.locator('.felt .card').count()) > 28));
  await pic(p, 'sol2');
  await run(p, 'minesweeper');
  await sleep(500);
  await p.locator('.mc').nth(40).click();
  await sleep(200);
  ok('safe first click opens', await soon(async () => (await p.locator('.mc.open').count()) > 1));
  await p.locator('.mc:not(.open)').first().click({ button: 'right' });
  ok('flag', await soon(async () => (await p.getByLabel('Flagged').count()) === 1));
  await pic(p, 'mine2');
  await p.getByLabel('Flagged').click({ button: 'right' });
  // Win by reading the numbers that React holds is not possible from outside, so play until one side wins
  for (let k = 0; k < 71 && !(await p.getByText(/Game (Lost|Won)/).count()); k++) {
    const q = p.locator('.mc:not(.open)').first();
    if (!(await q.count())) break;
    await q.click({ timeout: 800 }).catch(() => {});
  }
  await sleep(1700);
  ok('game ends', await seen(p.getByText(/you (lost|won)/i)));
});
T('apps', async (p) => {
  await run(p, 'calc');
  for (const k of '5318008') await p.keyboard.press(k);
  ok('calc joke', await found(p, 'calc'));
  await sleep(300);
  await p.getByRole('button', { name: 'OK' }).click();
  await p.locator('.calc-face').click();
  await p.keyboard.press('Delete');
  for (const k of ['7', '*', '6', 'Enter']) await p.keyboard.press(k);
  ok('7*6', await soon(async () => (await p.locator('.calc-face b').innerText()) === '42'));
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(250);
  await run(p, 'paint');
  await sleep(500);
  const c = await p.locator('.win canvas').boundingBox();
  const at = (x, y) => [c.x + x, c.y + y];
  await p.mouse.move(...at(80, 80));
  await p.mouse.down();
  await p.mouse.move(...at(240, 180), { steps: 8 });
  await p.mouse.up();
  await p.getByLabel('oval').click();
  await p.mouse.move(...at(320, 80));
  await p.mouse.down();
  await p.mouse.move(...at(480, 220), { steps: 5 });
  await p.mouse.up();
  await p.getByLabel('#ff7f27').click();
  await p.getByLabel('Fill with color').click();
  await p.mouse.click(...at(400, 150));
  const px = await p.evaluate(() => [...document.querySelector('.win canvas').getContext('2d').getImageData(400, 150, 1, 1).data].join());
  ok('fill', px === '255,127,39,255', px);
  await pic(p, 'paint2');
  await p.keyboard.press('Control+z');
  ok('undo', await soon(async () => (await p.evaluate(() => document.querySelector('.win canvas').getContext('2d').getImageData(400, 150, 1, 1).data[1])) === 255));
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(250);
  await run(p, 'notepad');
  await p.locator('.win textarea').fill('first line\nsecond');
  await p.keyboard.press('Control+s');
  await sleep(400);
  ok('notepad saves', await seen(p.locator('.icon', { hasText: 'first line' })));
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(250);
  await run(p, 'plant-doctor');
  await p.locator('.win .cell').nth(2).click();
  ok('plant', await found(p, 'plant'));
  await sleep(300);
  await pic(p, 'plant2');
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(250);
  await run(p, 'taskmgr');
  await p.locator('.tabs button', { hasText: 'Performance' }).click();
  await sleep(2500);
  await pic(p, 'perf');
  await p.locator('.tabs button', { hasText: 'GitHub' }).click();
  await sleep(3500);
  await pic(p, 'hub');
  ok('github', await soon(async () => (await p.locator('.tm-row').count()) > 5 || (await p.getByText('did not answer').count())));
});
T('gta', async (p) => {
  await dbl(p, 'GTA Vice City');
  await sleep(400);
  await pic(p, 'gta1');
  await p.getByRole('button', { name: 'Next >' }).click();
  await p.getByText('I accept').click();
  await p.getByRole('button', { name: 'Install' }).click();
  await p.getByRole('button', { name: 'Insert Disc 2' }).click({ timeout: 9000 });
  await p.getByText('Setup is complete').waitFor({ timeout: 9000 });
  await pic(p, 'gta2');
  await p.getByRole('button', { name: 'Finish' }).click();
  await sleep(500);
  ok('gta', await found(p, 'gta'));
  await pic(p, 'gta3');
  await p.getByRole('button', { name: 'Retry' }).click();
  await p.getByRole('button', { name: 'Play Palm City' }).last().click();
  ok('the other disc starts', await seen(p.getByLabel(/^Palm City, a driving game/)));
  await win(p, 'Palm City').locator('.key.x').click();
  await sleep(400);
  ok('gta closes', await gone(p.locator('.win')));
  await p.mouse.click(900, 600);
  await p.keyboard.type('LEAVEMEALONE');
  await sleep(500);
  await pic(p, 'cheat');
});
/* ---------- The games folder. window.stage looks into the ones that draw on a canvas ---------- */
const look = (p) => p.evaluate(() => window.stage.look());
const stage = (p, f, arg) => p.waitForFunction(f, arg, { timeout: 25000 }).then(() => true, () => false);

T('freecell', async (p) => {
  await run(p, 'freecell');
  const w = win(p, 'FreeCell');
  ok('52 cards', await soon(async () => (await w.locator('.card').count()) === 52));
  const number = w.getByLabel('Game #');
  await number.fill('1');
  await w.getByRole('button', { name: 'Deal' }).click();
  ok('game 1 starts with the jack of diamonds', await soon(async () => (await w.locator('.slot.tall .card').first().getAttribute('aria-label')) === 'Jack of diamonds'));
  await w.locator('.slot.tall').first().locator('.card').last().dblclick();
  ok('double-click finds a place', await soon(async () => (await w.locator('.slot.tall').first().locator('.card').count()) === 6));
  await p.keyboard.press('Control+z');
  ok('undo', await soon(async () => (await w.locator('.slot.tall').first().locator('.card').count()) === 7));
  const card = await still(w.locator('.slot.tall').nth(1).locator('.card').last());
  const cell = await still(w.locator('[data-to="cell:2"]'));
  await p.mouse.move(card.x + 20, card.y + 40);
  await p.mouse.down();
  await p.mouse.move(cell.x + 20, cell.y + 40, { steps: 8 });
  await p.mouse.up();
  ok('dragging', await seen(w.locator('[data-to="cell:2"] .card')));
  await pic(p, 'freecell');
  await number.fill('11982');
  await number.press('Enter');
  ok('the impossible deal', await found(p, 'deal11982'));
});
T('spider', async (p) => {
  await run(p, 'spider');
  const w = win(p, 'Spider Solitaire');
  ok('spider deals', await soon(async () => (await w.locator('.slot.tall .card').count()) === 54));
  await p.keyboard.press('h');
  ok('spider hint', await seen(w.locator('.glow')));
  await p.keyboard.press('d');
  ok('ten more', await soon(async () => (await w.locator('.slot.tall .card').count()) === 64));
  await p.keyboard.press('Control+z');
  ok('spider undo', await soon(async () => (await w.locator('.slot.tall .card').count()) === 54));
});
T('hearts', async (p) => {
  await run(p, 'hearts');
  const w = win(p, 'Hearts');
  for (const i of [0, 4, 9]) await w.locator('.h-card').nth(i).click();
  await w.getByRole('button', { name: 'Pass left' }).click();
  ok('three new cards', await seen(w.getByText(/^You got /)));
  for (let n = 0; n < 3; n++) {
    ok(`my turn ${n + 1}`, await seen(w.locator('.h-name.bottom.on'), 15000));
    await w.locator('.h-card:not(.no)').first().click();
    ok(`played ${n + 1}`, await soon(async () => (await w.locator('.h-card').count()) === 12 - n));
  }
  await pic(p, 'hearts');
});
T('chess', async (p) => {
  await run(p, 'chess');
  const w = win(p, 'Chess Titans');
  ok('32 pieces in 3D', await until(p, () => window.stage?.count?.() === 32, null, 20000));
  await sleep(400);
  await still(w);
  const at = (i) => p.evaluate((x) => window.stage.at(x), i);
  await p.mouse.click(...(await at(52)));
  ok('two squares to go to', await soon(async () => (await w.locator('.sq.goal').count()) === 2));
  await pic(p, 'chess-pick');
  await p.mouse.click(...(await at(36)));
  ok('the computer answers', await soon(async () => (await w.locator('.chess-side li span').nth(1).textContent()) !== '' && (await w.getByText('Your move').count()) === 1, 15000));
  await pic(p, 'chess');
  await p.keyboard.press('Control+z');
  ok('chess undo', await seen(w.getByLabel('e2, white pawn')));
  await w.locator('.menubar button', { hasText: 'Game' }).first().click();
  await p.getByText('New game as Black').click();
  ok('ten levels', await seen(w.getByText('Level 2', { exact: true })));
  ok('as Black it starts', await soon(async () => (await w.locator('.chess-side li span').first().textContent().catch(() => '')) !== '', 15000));
  const menu = async (name, item) => { await w.locator('.menubar button', { hasText: name }).first().click(); await p.getByText(item, { exact: true }).click(); };
  await menu('View', 'Frosted glass pieces');
  await menu('View', 'Marble board');
  await sleep(500);
  await pic(p, 'chess-glass');
  // The flat board does the same without 3D
  await menu('View', 'Seen from above');
  await w.getByLabel('e7, black pawn').click();
  ok('flat board', await soon(async () => (await w.locator('.sq.goal').count()) > 0));
  await pic(p, 'chess-flat');
});
T('tiles', async (p) => {
  await run(p, 'mahjong');
  const w = win(p, 'Mahjong Titans');
  await w.getByRole('button', { name: 'Spider' }).waitFor();
  await pic(p, 'mahjong-pick');
  await w.getByRole('button', { name: 'Turtle' }).click();
  ok('144 tiles', await soon(async () => (await w.locator('.mj-tile').count()) === 144));
  await p.keyboard.press('h');
  await w.locator('.mj-tile.glow').first().waitFor();
  const two = await w.locator('.mj-tile.glow').evaluateAll((l) => l.map((n) => [...n.parentElement.children].indexOf(n)));
  for (const i of two) await w.locator('.mj-tile').nth(i).evaluate((n) => n.click());
  ok('a pair leaves', await soon(async () => (await w.locator('.mj-tile').count()) === 142));
  await pic(p, 'mahjong');
  await w.locator('.key.x').click();
  await run(p, 'pairs');
  const g = win(p, 'Purble Place');
  await g.getByText('Purble Pairs').waitFor();
  await pic(p, 'purble');
  await g.getByText('Purble Pairs').click();
  await g.locator('.pair').first().waitFor();
  // Turn all of them over once, then remember
  const names = [];
  for (let i = 0; i < 20; i++) { const c = g.locator('.pair').nth(i); await c.click(); names.push(await c.getAttribute('aria-label')); }
  for (let i = 0; i < 20; i++) {
    const j = names.indexOf(names[i], i + 1);
    if (j < 0 || (await g.locator('.pair.done').evaluateAll((l, k) => l.includes(document.querySelectorAll('.pair')[k]), i))) continue;
    await gone(g.locator('.pair.up:not(.done)'));
    await g.locator('.pair').nth(i).click();
    await g.locator('.pair').nth(j).click();
  }
  ok('all pairs', await soon(async () => (await g.locator('.pair.done').count()) === 20));
  ok('mission passed', await found(p, 'mission'));
  await p.getByRole('button', { name: 'Close', exact: true }).last().click();
  await run(p, 'scores');
  ok('statistics know it', await seen(win(p, 'Game Statistics').getByText(/^Pairs, Beginner: \d+ tries$/)));
});
T('pinball', async (p) => {
  await run(p, 'pinball');
  ok('the ball waits', await stage(p, () => window.stage?.look().inLane));
  // On a slow machine the spring has had few frames to load, and the ball rolls back: pull again, for longer
  let away = false;
  for (let pull = 900; !away && pull < 6000; pull += 900) {
    await p.keyboard.down('Space');
    await sleep(pull);
    await p.keyboard.up('Space');
    away = await until(p, () => !window.stage.look().inLane, undefined, 5000);
  }
  ok('launched', away);
  // A ball can also drain without touching anything: then the next one goes up
  for (const end = Date.now() + 45000; Date.now() < end && !(await look(p)).score;) {
    if ((await look(p)).inLane) { await p.keyboard.down('Space'); await sleep(2000); await p.keyboard.up('Space'); }
    for (const k of ['z', '/']) { await p.keyboard.press(k, { delay: 60 }); await sleep(40); }
  }
  ok('it scores', (await look(p)).score > 0);
  await pic(p, 'pinball');
});
T('bricks', async (p) => {
  await run(p, 'bricks');
  await p.keyboard.press('Space');
  ok('bricks break', await stage(p, () => window.stage.look().score > 0));
  await pic(p, 'bricks');
  await p.evaluate(() => window.stage.clear());
  ok('next level', await stage(p, () => window.stage.look().level === 1));
  await p.keyboard.press('Alt+Escape');
});
T('ski', async (p) => {
  await run(p, 'ski');
  await p.keyboard.press('ArrowDown');
  ok('downhill', await stage(p, () => window.stage.look().m > 5));
  await pic(p, 'ski');
  await p.evaluate(() => window.stage.put({ y: 1010 * 14, down: 0, z: 0 }));
  for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
  ok('the yeti', await stage(p, () => window.stage.look().mode === 'eaten'));
  await sleep(700);
  await pic(p, 'yeti');
  ok('lunch', await found(p, 'yeti'));
});
T('palm', async (p) => {
  await run(p, 'palm');
  ok('title', await stage(p, () => window.stage?.look().mode === 'title'));
  await p.keyboard.press('Enter');
  await p.keyboard.down('ArrowUp');
  ok('it drives', await stage(p, () => window.stage.look().speed > 200));
  await p.keyboard.up('ArrowUp');
  await pic(p, 'palm');
  // Five jobs: put the car in the ring, then at the address
  for (let i = 0; i < 10; i++) {
    const before = (await look(p)).job;
    await p.evaluate(() => { const { x, y } = window.stage.goal(); window.stage.put({ x, y, vx: 0, vy: 0 }); });
    if (!(await stage(p, (b) => window.stage.look().job !== b, before))) break;
  }
  ok('five jobs', await found(p, 'palm'));
  ok('they pay', (await look(p)).cash > 500);
  for (let i = 0; i < 10; i++) {
    await p.evaluate((n) => { const { x, y } = window.stage.tapesAt[n]; window.stage.put({ x, y, vx: 0, vy: 0 }); }, i);
    if (!(await stage(p, (n) => window.stage.look().tapes > n, i))) break;
  }
  ok('ten tapes', await found(p, 'tapes'));
  await p.evaluate(() => window.stage.set({ stars: 3 }));
  await sleep(1500);
  await pic(p, 'police');
  await p.keyboard.type('leavemealone');
  ok('the old code works', await stage(p, () => window.stage.look().stars === 0));
  await p.evaluate(() => window.stage.put({ x: -900, y: 300, vx: 0, vy: 0 }));
  ok('cars do not swim, but you get another one', await stage(p, () => window.stage.look().x > -200 && window.stage.look().health === 100));
});
T('savers', async (p) => {
  await run(p, 'saver');
  const w = win(p, 'Screen Saver Settings');
  for (const id of ['mystify', 'pipes']) {
    await w.locator('select').selectOption(id);
    await w.getByRole('button', { name: 'Preview' }).click();
    ok(`${id} runs`, await seen(p.locator(`[data-saver=${id}]`)));
    await sleep(1800);
    await pic(p, `saver-${id}`);
    await p.mouse.move(300, 300);
    await p.mouse.move(500, 400, { steps: 6 });
    ok(`${id} stops`, await gone(p.locator('[data-saver]')));
  }
  await w.getByRole('button', { name: 'OK' }).click();
  // Eleven minutes later
  await p.evaluate(() => { const now = Date.now; Date.now = () => now() + 660000; });
  ok('it starts by itself', await seen(p.locator('[data-saver=pipes]'), 15000));
  await sleep(700);
  await p.keyboard.press('a');
  ok('a key wakes it', await gone(p.locator('[data-saver]')));
  await run(p, 'charmap');
  const c = win(p, 'Character Map');
  await c.locator('select').selectOption('Bengali');
  await c.locator('.chars button').first().dblclick();
  ok('a Bengali letter', await soon(async () => (await c.getByLabel('Characters to copy').inputValue()) === 'অ'));
});

/* ---------- Sound, keyboard and everything that moves ---------- */
const level = (p, name) => p.getByRole('slider', { name }).getAttribute('data-level').then(Number);
// The ding is short. A slow machine can miss it between two frames, so nudge the slider there and back
const loud = async (p, name) => {
  for (let i = 0; i < 4; i++) {
    if (await until(p, (n) => Number(document.querySelector(`.fader[aria-label="${n}"]`)?.dataset.level) > 0.15, name, 2500)) return true;
    await p.getByRole('slider', { name }).press('ArrowDown');
    await p.getByRole('slider', { name }).press('ArrowUp');
  }
  return false;
};
const quiet = (p, name) => until(p, (n) => Number(document.querySelector(`.fader[aria-label="${n}"]`)?.dataset.level) === 0, name);
const win = (p, title) => p.locator('.win:not(.closing)', { has: p.locator('.caption-text', { hasText: title }) });
const picked = (p) => p.locator('.icon.on').evaluateAll((l) => l.map((n) => n.getAttribute('aria-label')).join());

T('sound', async (p) => {
  await p.click('.tray-btn[aria-label^=Speakers]');
  ok('green bar rests', await soon(async () => (await level(p, 'Volume')) === 0));
  await p.keyboard.press('ArrowUp');
  ok('arrow raises the volume', await seen(p.locator('.fader[aria-valuenow="62"]')));
  ok('green bar jumps', await loud(p, 'Volume'));
  ok('green bar falls back', await quiet(p, 'Volume'));
  const box = await p.locator('.fader').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height - 20);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2, box.y + 30, { steps: 4 });
  ok('dragging shows the number', await seen(p.locator('.fader .tip')));
  await p.mouse.up();
  ok('dragging dings', await loud(p, 'Volume'));
  await p.locator('.mute').click();
  ok('mute', await seen(p.locator('.tray-btn[aria-label="Speakers: Muted"]')));
  await p.locator('.mute').click();
  await p.locator('.flyout .linky', { hasText: 'Mixer' }).click();
  await p.getByRole('slider', { name: 'System Sounds' }).waitFor();
  await p.getByRole('slider', { name: 'Speakers' }).press('Home');
  await quiet(p, 'Speakers');
  await p.getByRole('slider', { name: 'System Sounds' }).press('PageDown');
  ok('a program under the speakers', await soon(async () => (await p.getByRole('slider', { name: 'System Sounds' }).getAttribute('aria-valuenow')) === '80'));
  ok('its own bar moves', await loud(p, 'System Sounds'));
  ok('the others stay down', await soon(async () => (await level(p, 'Windows Media Player')) === 0));
  await p.getByRole('slider', { name: 'Speakers' }).press('PageDown');
  ok('it follows the speakers', await soon(async () => (await p.getByRole('slider', { name: 'System Sounds' }).getAttribute('aria-valuenow')) === '64'));
  await run(p, 'wmplayer');
  await p.evaluate(() => document.querySelector('.task[data-app=mixer]').click());
  ok('music moves the player bar', await loud(p, 'Windows Media Player'));
  await pic(p, 'mixer2');
});
T('links', async (p) => {
  // Another site's page is not needed to see that a tab was asked for
  await p.context().route(/github\.com|vercel\.app|wikipedia\.org|linkedin\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>ok</title>' }));
  const tab = async (name, act, want) => {
    const [t] = await Promise.all([p.context().waitForEvent('page', { timeout: 9000 }).catch(() => null), act()]);
    ok(`${name} opens a tab`, t && want.test(t.url()), t?.url());
    ok(`${name} cannot reach back`, t && (await t.evaluate(() => window.opener === null)));
    await t?.close();
  };
  await p.evaluate(() => document.querySelector('.orb').click());
  await tab('GitHub in the Start menu', () => p.locator('.slink', { hasText: 'GitHub' }).click(), /github\.com/);
  await dbl(p, 'My Projects');
  await p.locator('.explorer, .win').getByText('Nestly', { exact: true }).first().dblclick();
  await tab('a project', () => p.getByRole('button', { name: 'Open the site' }).click(), /nestly/);
  await tab('its code', () => p.getByRole('button', { name: 'Source code' }).click(), /github\.com/).catch(() => {});
  await p.evaluate(() => { window.realOpen = window.open; window.open = () => null; });
  await p.getByRole('button', { name: 'Open the site' }).click();
  ok('a blocked tab offers its link', await seen(p.locator('[role=alertdialog] a[href*=nestly][target=_blank]')));
  await pic(p, 'blocked');
  await p.getByRole('button', { name: 'Close', exact: true }).last().click();
  await p.evaluate(() => { window.open = window.realOpen; });
  await dbl(p, 'Internet Explorer');
  await p.getByRole('button', { name: 'Windows 7 is out' }).click();
  ok('a headline opens its page', await seen(p.getByText('22 October 2009')));
  await tab('the story', () => p.getByRole('button', { name: /on Wikipedia/ }).click(), /Windows_7/);
  for (let i = 0; i < 5; i++) await p.locator('.story footer .linky').last().click();
  ok('through to 2014', await seen(p.getByText('10 February 2014')));
  await pic(p, 'story');
  await p.getByRole('button', { name: 'All headlines' }).click();
  await p.getByRole('button', { name: 'Sign my guestbook' }).click();
  await p.getByLabel('Name', { exact: true }).fill('Tester');
  await p.getByLabel('Message').fill('hello from 2010');
  await p.getByRole('button', { name: 'Sign it' }).click();
  ok('the guestbook keeps it', await seen(p.locator('.story article', { hasText: 'hello from 2010' })));
  await pic(p, 'guestbook');
  const addr = p.getByLabel('Address');
  await addr.fill('spicy://webring');
  await addr.press('Enter');
  await p.getByRole('button', { name: 'Next' }).click();
  await tab('the webring', () => p.getByRole('button', { name: 'Visit' }).click(), /vercel\.app/);
  await pic(p, 'webring');
  await addr.fill('spicy://book');
  await addr.press('Enter');
  for (const [t, look] of [['Info', 'Basic information'], ['Photos', 'Wallpapers'], ['Boxes', 'Things made on this PC']]) {
    await p.getByRole('tab', { name: t }).click();
    ok(`SpicyBook ${t}`, await seen(p.getByRole('heading', { name: look })));
    await pic(p, `book-${t}`);
  }
  await addr.fill('otium-library.vercel.app');
  await addr.press('Enter');
  ok('a site that refuses says so', await seen(p.getByText('cannot display')));
  await addr.fill('example.vercel.app');
  await addr.press('Enter');
  ok('an unknown site explains an empty page', await seen(p.locator('.ie-info')));
});
T('bar', async (p) => {
  const order = () => p.evaluate(() => [...document.querySelectorAll('.task')].map((n) => n.dataset.app).join());
  const task = (a) => p.locator(`.task[data-app="${a}"]`).first();
  ok('three to start with', (await order()) === 'ie,explorer,media-player');
  const pull = async (from, dx, dy = 0) => {
    const r = await task(from).boundingBox();
    const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 });
    await p.mouse.move(x + dx, y + dy, { steps: 5 });
    await p.mouse.up();
  };
  await pull('ie', 90);
  ok('drag moves a button', await soon(async () => (await order()) === 'explorer,ie,media-player'), await order());
  ok('and does not start it', (await p.locator('.win').count()) === 0);
  await pull('ie', 0, -60);
  ok('pulled up: jump list', await seen(p.locator('.jump')));
  await p.locator('.jump .mi', { hasText: 'Unpin' }).click();
  ok('unpinned', await soon(async () => (await order()) === 'explorer,media-player'));
  await run(p, 'calc');
  await task('calculator').click({ button: 'right' });
  await pic(p, 'jump');
  await p.locator('.jump .mi', { hasText: 'Pin this' }).click();
  await task('calculator').click();
  await p.locator('.win').last().waitFor();
  await p.evaluate(() => document.querySelector('.win [aria-label=Close]')?.click());
  await sleep(400);
  await p.reload();
  await p.waitForSelector('.taskbar');
  ok('pins and order stay', await soon(async () => (await order()) === 'explorer,media-player,calculator'), await order());
  await p.click('.orb');
  await p.locator('.sitem', { hasText: 'Internet Explorer' }).click({ button: 'right' });
  await p.locator('.menu .mi', { hasText: 'Pin to Taskbar' }).click();
  ok('pinned from the Start menu', await soon(async () => (await order()).endsWith('ie')));
  await p.keyboard.press('Escape');
  await p.locator('.taskbar .tasks').click({ button: 'right', position: { x: 700, y: 20 } });
  await p.locator('.menu .mi', { hasText: 'Properties' }).click();
  const w = win(p, 'Taskbar and Start Menu Properties');
  await w.getByLabel('Use small icons').check();
  await w.getByLabel('Taskbar buttons:').selectOption('always');
  await pic(p, 'bar-properties');
  await w.getByRole('button', { name: 'Apply' }).click();
  ok('small bar', await until(p, () => document.querySelector('.taskbar').offsetHeight === 30));
  await task('ie').click();
  await task('ie').click({ modifiers: ['Shift'] });
  ok('one named button for each window', await soon(async () => (await p.locator('.task.named[data-app=ie]').count()) === 2));
  await pic(p, 'bar-small');
  await p.evaluate(() => [...document.querySelectorAll('.win [aria-label=Maximize]:not([disabled])')].at(-1).click());
  await p.evaluate(() => document.querySelector('.task[data-app=taskbar]').click());
  ok('a full window stops above the small bar', await until(p, () => { const m = document.querySelector('.win.max'); return m && Math.round(m.getBoundingClientRect().bottom) === innerHeight - 30; }));
  await w.getByLabel('Use small icons').uncheck();
  await w.getByLabel('Taskbar buttons:').selectOption('room');
  await w.getByLabel('Auto-hide the taskbar').check();
  await w.getByRole('button', { name: 'Start Menu' }).click();
  await w.getByLabel('Power button action:').selectOption('sleep');
  await w.getByRole('button', { name: 'OK' }).click();
  await p.mouse.move(600, 300);
  await p.mouse.click(600, 300);
  const top = () => p.evaluate(() => Math.round(document.querySelector('.taskbar').getBoundingClientRect().top - innerHeight));
  ok('the bar hides', await soon(async () => (await top()) === -2), String(await top()));
  await p.mouse.move(600, 767);
  ok('and comes back', await soon(async () => (await top()) === -40));
  await p.locator('.task[data-app=ie]').first().hover();
  ok('previews are not cut off', await until(p, () => { const t = document.querySelector('.thumbs'); if (!t) return false; const r = t.getBoundingClientRect(); return document.elementFromPoint(r.left + 20, r.top + 20)?.closest('.thumbs') === t; }));
  await p.click('.orb');
  ok('the power button changed', await seen(p.locator('.shut > button', { hasText: 'Sleep' })));
});
T('ownsounds', async (p) => {
  // A tone, written here, under the names Windows uses
  const wav = (seconds) => {
    const n = Math.floor(8000 * seconds);
    const b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.sin(i / 3) * 12000, 44 + i * 2);
    return b;
  };
  const file = (name, s = 0.6) => ({ name, mimeType: 'audio/wav', buffer: wav(s) });
  await run(p, 'sounds').catch(() => {});
  if (!(await p.locator('.sheet').count())) { await p.click('.orb'); await p.fill('.start-search input', 'sound'); await p.keyboard.press('Enter'); }
  const w = win(p, 'Sound');
  await w.getByLabel('Sound Scheme:').selectOption('own');
  await w.getByLabel('Sound files').setInputFiles([file('Windows Logon.wav'), file('Windows Ding.wav'), file('Windows Startup.wav', 0.2), file('notes.wav')]);
  ok('files find their events', await seen(w.getByText('2 sounds are in place.')));
  await pic(p, 'own-sounds');
  await w.locator('.tnode', { hasText: 'Default Beep' }).click();
  ok('the file is named', await seen(w.locator('.field', { hasText: 'Windows Ding.wav' })));
  await run(p, 'mixer').catch(() => {});
  if (!(await p.getByRole('slider', { name: 'System Sounds' }).count())) { await p.click('.tray-btn[aria-label^=Speakers]'); await p.locator('.flyout .linky', { hasText: 'Mixer' }).click(); }
  await p.getByRole('slider', { name: 'System Sounds' }).waitFor();
  await quiet(p, 'System Sounds');
  await p.evaluate(() => [...document.querySelectorAll('.win .btn')].find((b) => b.textContent === 'Test').click());
  ok('it is heard', await loud(p, 'System Sounds'));
  await p.reload();
  await p.waitForSelector('.taskbar');
  await p.click('.orb');
  await p.fill('.start-search input', 'sound');
  await p.keyboard.press('Enter');
  await w.locator('.tnode', { hasText: 'Default Beep' }).click();
  ok('kept for the next visit', await seen(w.locator('.field', { hasText: 'Windows Ding.wav' })));
  await w.locator('.tnode', { hasText: 'Windows Startup' }).click();
  await w.getByLabel('Sound for this event').setInputFiles(file('my startup.wav', 2));
  ok('any file for one event', await seen(w.locator('.field', { hasText: 'my startup.wav' })));
  await w.getByRole('button', { name: 'Remove my files' }).click();
  ok('removed again', await seen(w.locator('.field', { hasText: '(None)' })));
});
T('originals', async (p) => {
  // The robot has no Windows 7 and often no graphics card: a made-up program shows the way there and the way back
  const folder = mkdtempSync(join(tmpdir(), 'win7-games-'));
  mkdirSync(join(folder, 'Solitaire/en-US'), { recursive: true });
  mkdirSync(join(folder, 'Hearts'));
  writeFileSync(join(folder, 'Solitaire/Solitaire.exe'), program({ 1: 'Solitaire' }));
  writeFileSync(join(folder, 'Solitaire/en-US/Solitaire.exe.mui'), program({ 2: 'New Game' }));
  writeFileSync(join(folder, 'Hearts/Hearts.exe'), program({}, 0x14c));
  const none = mkdtempSync(join(tmpdir(), 'no-games-'));
  writeFileSync(join(none, 'notes.txt'), 'nothing');
  const open = async (what) => { await p.click('.orb'); await p.fill('.start-search input', what); await sleep(150); await p.keyboard.press('Enter'); };
  await open('original games');
  const w = win(p, 'Original Games');
  await w.getByLabel('Games folder').setInputFiles(none);
  ok('a folder without games', await seen(w.getByText('None of the games is in that folder.')));
  await w.getByLabel('Games folder').setInputFiles(folder);
  ok('a game is found', await seen(w.getByText('1 game is ready.')));
  ok('a 32-bit one is not', await seen(w.getByText('Could not use: Hearts.')));
  ok('the list says so', (await w.locator('.yes').count()) === 1);
  await pic(p, 'originals');
  await w.getByRole('button', { name: 'OK' }).click();
  await open('solitaire');
  ok('the original opens', await seen(p.locator('.stage.original iframe')));
  ok('its frame may share memory', await soon(() => p.frames().find((f) => f.url().includes('/win7/'))?.evaluate(() => window.crossOriginIsolated).catch(() => false)));
  ok('the desktop itself stays as it was', !(await p.evaluate(() => window.crossOriginIsolated)));
  await p.evaluate(() => { const f = document.querySelector('.stage.original iframe'); window.dispatchEvent(new MessageEvent('message', { source: f.contentWindow, origin: location.origin, data: { win7: 'failed', why: 'Testing' } })); });
  await pic(p, 'originals-failed');
  await p.getByRole('button', { name: 'Play the other version' }).click();
  ok('the other version opens instead', (await gone(p.locator('.stage.original'))) && (await seen(win(p, 'Solitaire').locator('.card'))));
  await open('original games');
  await w.getByRole('button', { name: 'Remove my games' }).click();
  ok('forgotten when asked', await soon(async () => (await w.locator('.yes').count()) === 0));
  rmSync(folder, { recursive: true, force: true });
  rmSync(none, { recursive: true, force: true });
});

T('winkeys', async (p) => {
  const k = (c) => p.keyboard.press(`Control+Alt+${c}`);
  await k('e');
  ok('E opens Computer', await seen(win(p, 'Computer').or(p.locator('.win .explorer'))));
  await k('ArrowLeft');
  ok('left half', await seen(p.locator('.win.snap')));
  ok('at the left edge', await until(p, () => document.querySelector('.win').offsetLeft === 0));
  await k('ArrowLeft');
  ok('then the right half', await until(p, () => document.querySelector('.win').offsetLeft > 400));
  await k('ArrowLeft');
  ok('then loose again', await gone(p.locator('.win.snap')));
  await k('ArrowUp');
  ok('up fills', await seen(p.locator('.win.max')));
  await k('ArrowDown');
  ok('down shrinks', await gone(p.locator('.win.max')));
  await k('ArrowDown');
  ok('down again puts away', await until(p, () => !!document.querySelector('.win.min')));
  ok('it lands on its taskbar button', await until(p, () => {
    const middle = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [a, t] = [middle('.win'), middle('.task[data-app=explorer]')];
    return Math.hypot(a[0] - t[0], a[1] - t[1]) < 4;
  }));
  await k('2');
  ok('2 brings it back', await until(p, () => !document.querySelector('.win.min')));
  await k('r');
  ok('R opens Run', await seen(p.locator('.win input.field')));
  await p.keyboard.press('Escape');
  ok('Escape closes Run', await gone(p.locator('.win input.field')));
  await k('d');
  ok('D shows the desktop', await until(p, () => [...document.querySelectorAll('.win')].every((n) => n.matches('.min'))));
  await k('d');
  ok('D brings it back', await until(p, () => !document.querySelector('.win.min')));
  await p.keyboard.down('Control'); await p.keyboard.down('Alt'); await p.keyboard.down('Space');
  ok('Space peeks', await seen(p.locator('.win.peeked')));
  await p.keyboard.up('Space');
  ok('and lets go', await gone(p.locator('.win.peeked')));
  await p.keyboard.up('Alt'); await p.keyboard.up('Control');
  await k('x');
  ok('X opens the Mobility Center', await seen(p.locator('.mobility')));
  await p.getByLabel('Brightness').press('Home');
  ok('brightness dims', await seen(p.locator('.dim')));
  await p.getByLabel('Brightness').press('End');
  ok('and comes back', await gone(p.locator('.dim')));
  await k('F4');
  ok('F4 closes', await gone(p.locator('.mobility')));
  await k('t');
  ok('T walks the taskbar', await until(p, () => document.activeElement.matches('.task')));
  await p.keyboard.press('ArrowRight');
  ok('arrows go on', await soon(async () => (await p.evaluate(() => document.activeElement.dataset.app)) === 'explorer'));
  await k('b');
  ok('B goes to the corner', await until(p, () => document.activeElement.matches('.tray-btn')));
  await k('p');
  await p.keyboard.press('ArrowRight');
  ok('P asks about the projector', await soon(async () => (await p.locator('.projector button.on').textContent()) === 'Duplicate'));
  await p.keyboard.press('Enter');
  ok('and answers', await seen(p.getByText('The class can see your screen now')));
  await p.keyboard.press('Escape');
  ok('Escape closes a message', await gone(p.getByText('The class can see your screen now')));
  await p.keyboard.press('F1');
  ok('F1 lists them', await seen(p.locator('.shortcut.used')));
  await pic(p, 'keys');
  ok('no mouse', await found(p, 'nomouse'));
  await k('l');
  ok('L locks', await seen(p.locator('.logon-go')));
});
T('switch', async (p) => {
  for (const [c, name] of [['calc', 'Calculator'], ['winmine', 'Minesweeper']]) { await run(p, c); await win(p, name).locator('.menubar').waitFor(); }
  await p.keyboard.down('Alt');
  await p.keyboard.press('q');
  ok('the last window is chosen', await soon(async () => (await p.locator('.switcher-title').textContent()) === 'Calculator'), await p.locator('.switcher').evaluate((n) => [...n.querySelectorAll('button')].map((x) => x.ariaLabel).join()));
  ok('live pictures', await soon(async () => (await p.locator('.switch-card .thumb-view > div').count()) === 2));
  await pic(p, 'switcher');
  await p.keyboard.up('Alt');
  ok('letting go switches', await seen(p.locator('.win:not(.idle)', { hasText: 'Calculator' })));
  ok('and closes the panel', await gone(p.locator('.switcher')));
  await p.keyboard.down('Alt');
  await p.keyboard.press('q'); await p.keyboard.press('q');
  await p.keyboard.up('Alt');
  ok('the desktop is at the end', await until(p, () => [...document.querySelectorAll('.win')].every((n) => n.matches('.min'))));
  await p.keyboard.press('Control+`');
  await p.locator('.flip').waitFor();
  await p.keyboard.press('Escape');
  ok('Escape leaves Flip 3D', await gone(p.locator('.flip')));
  await p.keyboard.press('Control+Alt+F4');
  ok('F4 on the desktop asks', await seen(p.getByText('What do you want the computer to do?')));
  await p.keyboard.press('Escape');
  // The real Windows key, once the browser hands it over
  await p.keyboard.press('F1');
  await p.getByRole('button', { name: 'Use the whole keyboard' }).click();
  if (await seen(p.getByText('The whole keyboard is yours'), 4000)) {
    await p.keyboard.press('Meta');
    ok('the Windows key opens Start', await seen(p.locator('.start')));
    await p.keyboard.press('Meta');
    ok('and closes it', await gone(p.locator('.start')));
    await p.keyboard.down('Alt'); await p.keyboard.press('Tab');
    ok('Alt + Tab', await seen(p.locator('.switcher')));
    await p.keyboard.up('Alt');
    await p.keyboard.down('Meta'); await p.keyboard.press('Tab');
    ok('Windows + Tab', await seen(p.locator('.flip')));
    await p.keyboard.up('Meta');
    ok('until it is let go', await gone(p.locator('.flip')));
  } else ok('says so when it cannot', await seen(p.getByText('This browser keeps some keys')));
});
T('files', async (p) => {
  await p.keyboard.press('ArrowDown');
  ok('arrows start at the first icon', await soon(async () => (await picked(p)) === 'Computer'));
  await p.keyboard.press('ArrowRight');
  ok('and go sideways', await soon(async () => (await picked(p)) === 'Messenger'));
  await p.keyboard.press('r'); await p.keyboard.press('e'); await p.keyboard.press('s');
  ok('letters find a name', await soon(async () => (await picked(p)) === 'Resume.pdf'), await picked(p));
  await p.keyboard.press('Control+c'); await p.keyboard.press('Control+v');
  ok('copying takes its time', await seen(p.getByText('Time remaining')));
  await pic(p, 'copying');
  ok('green on the taskbar', await seen(p.locator('.task[data-app=copying] .task-bar')));
  ok('a copy arrives', await seen(p.locator('.icon', { hasText: 'Resume - Copy.pdf' }), 15000));
  await p.locator('.icon', { hasText: 'Resume - Copy.pdf' }).focus();
  await p.keyboard.press('Enter');
  ok('and opens', await seen(win(p, 'Resume')));
  await p.keyboard.press('Control+Alt+F4');
  await gone(p.locator('.win'));
  await p.keyboard.press('Control+Alt+e');
  await p.locator('.explorer').waitFor();
  await p.keyboard.press('p');
  ok('letters in a folder', await soon(async () => (await p.locator('.files .on').getAttribute('data-name')).startsWith('P')), await p.locator('.files .on').getAttribute('data-name'));
  await p.keyboard.press('Enter');
  const crumb = () => p.locator('.crumb').last().textContent();
  const inside = await crumb();
  ok('Enter goes in', !inside.includes('Computer'), inside);
  await p.keyboard.press('ArrowDown');
  ok('arrows in a folder', await soon(async () => (await p.locator('.files .on').count()) === 1));
  await p.keyboard.press('Backspace');
  ok('Backspace goes back', await soon(async () => (await crumb()).includes('Computer')));
  await p.keyboard.press('Alt+ArrowRight');
  ok('Alt + Right goes on', await soon(async () => (await crumb()) === inside));
  await p.keyboard.press('Control+e');
  ok('Ctrl + E searches', await soon(async () => await p.evaluate(() => document.activeElement.matches('.search input'))));
  await p.keyboard.press('Alt+ArrowUp');
  await p.keyboard.press('Control+v');
  await p.keyboard.press('Escape');
  ok('still one page', await seen(p.locator('.taskbar')));
});
T('menus', async (p) => {
  await run(p, 'notepad');
  await p.keyboard.type('hello');
  ok('Notepad has the caret', await soon(async () => (await p.locator('.win textarea').inputValue()) === 'hello'));
  await p.keyboard.press('F10');
  ok('F10 opens a menu', await seen(p.locator('.menubar .menu .mi.hot')));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
  ok('arrows and Enter choose', await until(p, () => document.querySelector('.win textarea').style.fontSize === '18px'));
  await p.keyboard.press('Alt+v');
  await p.keyboard.press('s');
  ok('a letter chooses', await seen(p.locator('.win .statusbar')));
  await p.mouse.click(1000, 640, { button: 'right' });
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown');
  ok('submenus', await soon(async () => (await p.locator('.menu .menu .hot').textContent()) === 'Medium icons'));
  await p.keyboard.press('ArrowLeft');
  ok('left goes back', await soon(async () => !(await p.locator('.menu .menu').count()) && (await p.locator('.menu .hot').textContent()) === 'View'));
  await p.keyboard.press('Escape');
  ok('Escape closes it', await gone(p.locator('.menu')));
  await p.keyboard.press('Control+Escape');
  await p.locator('.start').waitFor();
  await p.keyboard.press('ArrowDown');
  ok('Start: down', await soon(async () => (await p.evaluate(() => document.activeElement.textContent)) === 'About Me'));
  await p.keyboard.press('ArrowRight');
  ok('Start: across', await soon(async () => await p.evaluate(() => document.activeElement.matches('.slink'))));
  await p.keyboard.type('calc');
  ok('Start: a letter searches', await soon(async () => (await p.inputValue('.start-search input')) === 'calc'));
  await p.keyboard.press('Enter');
  ok('and opens', await seen(win(p, 'Calculator')));
  await win(p, 'Calculator').locator('.menubar').waitFor();
  await p.keyboard.type('6*7'); await p.keyboard.press('Enter');
  ok('keys reach the calculator', await seen(p.locator('.win', { hasText: 'Calculator' }).getByText('42', { exact: true })));
});
T('osk', async (p) => {
  await run(p, 'osk');
  await run(p, 'notepad');
  const press = (c) => p.click(`.osk [data-code=${c}]`);
  for (const c of ['ShiftLeft', 'KeyH', 'KeyI', 'Space', 'Digit4', 'Enter', 'KeyU', 'KeyX', 'Backspace']) await press(c);
  ok('it types', await soon(async () => (await p.locator('.win textarea').inputValue()) === 'Hi 4\nu'), JSON.stringify(await p.locator('.win textarea').inputValue()));
  await p.keyboard.down('k');
  ok('real keys light up', await seen(p.locator('.osk [data-code=KeyK].lit')));
  await p.keyboard.up('k');
  await press('MetaLeft'); await press('KeyR');
  ok('it has a Windows key', await seen(p.locator('.win input.field')));
  await press('Escape');
  await p.locator('.win input.field').waitFor({ state: 'detached' });
  await p.getByLabel('Close the keyboard').click();
  ok('it goes away', await gone(p.locator('.osk')));
  await holdClock(p);
  for (let i = 0; i < 4; i++) await p.keyboard.press('Shift');
  await freeClock(p);
  ok('Sticky Keys asks', await seen(p.getByText('Do you want to turn on Sticky Keys?')));
  ok('sticky', await found(p, 'sticky'));
  await p.keyboard.press('y');
  ok('Y means Yes', await gone(p.getByText('Do you want to turn on Sticky Keys?')));
  await p.keyboard.press('Shift'); await p.keyboard.type('ab');
  ok('one capital', await soon(async () => (await p.locator('.win textarea').inputValue()).endsWith('Ab')), JSON.stringify(await p.locator('.win textarea').inputValue()));
});
T('looks', async (p) => {
  await run(p, 'solitaire');
  const w = win(p, 'Solitaire');
  await w.locator('.card').first().waitFor();
  await p.keyboard.press('F7');
  const a = win(p, 'Change Appearance');
  await a.getByText('Crimson').click();
  await a.getByText('Blue').click();
  ok('another deck and table', await until(p, () => document.documentElement.dataset.deck === 'crimson' && document.documentElement.dataset.felt === 'blue'));
  await pic(p, 'appearance');
  await a.getByRole('button', { name: 'Cancel' }).click();
  ok('cancel puts them back', await until(p, () => document.documentElement.dataset.deck === 'classic' && document.documentElement.dataset.felt === 'green'));
  await run(p, 'checkers');
  const z = win(p, 'Internet Checkers');
  await z.getByRole('button', { name: 'Play' }).click();
  ok('the servers are gone', await seen(z.getByText('January 22, 2020')));
  await pic(p, 'zone');
});
T('purble', async (p) => {
  await run(p, 'purbleplace');
  const w = win(p, 'Purble Place');
  // The kitchen: read the order, make the cake, twice right and three times wrong
  await w.getByText('Comfy Cakes').click();
  const bake = async (right) => {
    const order = (await w.locator('.p-tv .cake').getAttribute('aria-label')).split(', ');
    for (const part of order) {
      const [name] = part.split(' ');
      const box = w.locator('.p-machine.on');
      const names = await box.locator('button').evaluateAll((l) => l.map((x) => x.title));
      await box.locator(`button[title="${right ? name : names.find((x) => x !== name)}"]`).click();
      await p.keyboard.press('ArrowRight');
    }
    await w.getByRole('button', { name: 'Close the box' }).click();
  };
  await bake(true);
  ok('a cake is sold', await seen(w.getByText('1 of 5')));
  await bake(true);
  await w.locator('.p-machine.on button').first().click();
  await p.keyboard.press('ArrowRight');
  await w.locator('.p-machine.on button').nth(1).click();
  await sleep(500);
  await pic(p, 'cakes');
  await w.locator('.menubar button', { hasText: 'Game' }).first().click();
  await p.getByText('Advanced', { exact: true }).click();
  for (let i = 0; i < 3; i++) await bake(false);
  ok('three wrong cakes', await seen(w.getByText('The kitchen is closed')));
  await p.keyboard.press('Escape');
  // The shop: nine guesses are enough for three parts in three colours, six are allowed, so just play until the curtain opens
  await w.getByText('Purble Shop').click();
  const left = [];
  for (let a = 0; a < 27; a++) left.push([(a / 9) | 0, ((a / 3) | 0) % 3, a % 3]);
  const judge = (s, g) => { const e = s.filter((c, i) => c === g[i]).length; const n = [0, 1, 2].reduce((k, c) => k + Math.min(s.filter((x) => x === c).length, g.filter((x) => x === c).length), 0); return `${e} right, ${n - e} elsewhere`; };
  let can = left;
  for (let n = 0; n < 6 && !(await w.locator('.p-behind .open').count()); n++) {
    const g = can[0];
    for (let i = 0; i < 3; i++) await w.locator('.p-shelf').nth(i).locator('button').nth(g[i]).click();
    if (n === 1) await pic(p, 'shop');
    await w.getByRole('button', { name: 'Ask' }).click();
    const line = w.locator('.p-behind li').nth(n);
    await line.waitFor();
    const said = (await line.innerText()).trim();
    can = can.filter((s) => s !== g && judge(s, g) === said);
  }
  ok('the right visitor', await seen(w.getByText('That is the one!')));
  await sleep(900);
  await pic(p, 'shop-won');
});
T('doom', async (p) => {
  const asked = [];
  p.on('request', (r) => { if (!r.url().startsWith('http://localhost') && !/^(data|blob):/.test(r.url())) asked.push(r.url()); });
  await dbl(p, 'DOOM');
  ok('DOOM draws', await until(p, () => window.stage?.look?.().frames > 30, null, 60000));
  await sleep(process.env.PICTURES ? 6000 : 500);
  await pic(p, 'doom');
  const w = win(p, 'DOOM');
  ok('DOOM explains its keys', await seen(w.getByText('Look around')));
  await w.getByRole('button', { name: 'Play', exact: true }).click();
  ok('the card goes away', await gone(w.locator('.doom-keys')));
  // Wait for a key to reach the game, then watch what the game does with it: its picture moves
  await p.evaluate(() => { const ci = window.stage.pc.current; window.sent = []; const was = ci.sendKeyEvent.bind(ci); ci.sendKeyEvent = (k, on) => { window.sent.push([k, on]); was(k, on); }; const turn = ci.sendMouseRelativeMotion.bind(ci); ci.sendMouseRelativeMotion = (x, y) => { window.turned = (window.turned || 0) + x; turn(x, y); }; });
  await sleep(700);
  const box = await w.locator('canvas').boundingBox();
  const mid = [box.x + box.width / 2, box.y + box.height / 2];
  await p.mouse.move(...mid);
  for (let i = 0; i < 4; i++) { await p.mouse.down(); await sleep(120); await p.mouse.up(); await sleep(700); }
  await sleep(1500);
  await p.mouse.move(mid[0] + 90, mid[1], { steps: 9 });
  ok('the mouse turns', await until(p, () => window.turned > 200));
  await p.keyboard.press('d', { delay: 200 });
  ok('D steps aside', await until(p, () => JSON.stringify(window.sent).includes('[68,true],[266,true],[68,false],[266,false]')));
  await p.mouse.wheel(0, 100);
  ok('the wheel changes weapons', await until(p, () => window.sent.some(([k, on]) => k === 51 && on)));
  await p.evaluate(() => document.exitPointerLock());
  ok('Esc opens the menu', await until(p, () => window.sent.some(([k, on]) => k === 256 && on)));
  await sleep(500);
  await p.keyboard.press('Escape', { delay: 120 });
  // The oldest cheat
  await sleep(500);
  await p.keyboard.type('iddqd', { delay: 110 });
  ok('god mode', await found(p, 'doom'));
  await pic(p, 'doom-play');
  ok('it makes noise', await until(p, () => window.stage.look().loud > 0.01, null, 20000));
  await p.locator('.desktop').first().click({ position: { x: 700, y: 20 } }).catch(() => {});
  const n = await p.evaluate(() => window.stage.look().frames);
  await win(p, 'DOOM').locator('.key.x').click();
  ok('DOOM closes', await gone(win(p, 'DOOM')), String(n));
  ok('nothing asked elsewhere', !asked.some((u) => !/^https:\/\/(fonts|spicyfalcon)/.test(u)), asked.join());
});
T('phone', async () => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  const e = [];
  p.on('pageerror', (x) => e.push(x.message));
  await p.goto(`http://localhost:${port}/`);
  await sleep(1200);
  await pic(p, 'phone');
  ok('phone page', (await p.locator('a').count()) > 3 && !e.length, e.join());
});

// Eight pages at a time: more than that and they mostly wait for each other
const queue = Object.entries(parts).filter(([n]) => !only || only.split(',').includes(n));
await Promise.all(
  Array.from({ length: 8 }, async (_, i) => {
    await sleep(i * 120);
    while (queue.length) {
      const [n, f] = queue.shift();
      const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
      if (n !== 'boot') await ctx.addInitScript(() => sessionStorage.setItem('sf-booted', '1'));
      await ctx.addInitScript(noLock);
      const p = await ctx.newPage();
      const errs = [];
      p.setDefaultTimeout(process.env.SLOW ? 25000 : 7000);
      p.setDefaultNavigationTimeout(40000);
      // SLOW=4 pretends the machine is four times slower, like the ones GitHub lends out
      if (process.env.SLOW) await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
      p.on('pageerror', (e) => errs.push(e.message));
      p.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load|frame/.test(m.text()) && errs.push(m.text().slice(0, 240)));
      await p.goto(`http://localhost:${port}/`);
      await p.waitForSelector('.taskbar');
      try {
        await f(p);
      } catch (e) {
        bad.push(`${n}: ${e.message.split('\n').slice(0, 3).join(' | ').slice(0, 300)}`);
        console.log('BROKE', n, e.message.split('\n').slice(0, 4).join(' | ').slice(0, 400));
        await pic(p, `broke-${n}`).catch(() => {});
      }
      if (errs.length) {
        bad.push(`${n} errors`);
        console.log('ERRORS', n, [...new Set(errs)].slice(0, 4));
      }
      await ctx.close();
    }
  }),
);
console.log(`${good} good, ${bad.length} bad`);
await b.close();
await server.close();
process.exit(bad.length ? 1 : 0);
