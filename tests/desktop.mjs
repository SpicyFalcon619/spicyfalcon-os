// Uses the built desktop the way a visitor does, every part in its own page: npm test, or npm test -- start,games
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const only = process.argv[2];
const server = await preview({ preview: { port: 4899 } });
const { port } = new URL(server.resolvedUrls.local[0]);
const b = await chromium.launch({ channel: 'chrome' });
const parts = {};
const T = (n, f) => {
  parts[n] = f;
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
  ok('boot shows', await p.locator('.boot-lights').count());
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
  ok('start opens', await p.locator('.start').count());
  await p.click('.start-all button');
  await p.locator('.start-list button', { hasText: 'Games' }).click();
  ok('games folder', await p.locator('.start-list button', { hasText: 'Solitaire' }).count());
  await pic(p, 'allprog');
  await p.fill('.start-search input', 'shetu');
  await sleep(200);
  ok('search finds a project', await p.locator('.start-list .sitem').count());
  await pic(p, 'search');
  await p.keyboard.press('Enter');
  await sleep(700);
  ok('search opens it', (await p.locator('.win').count()) === 1);
  await pic(p, 'project');
  await p.click('.orb');
  await p.locator('.slink', { hasText: 'Computer' }).first().click();
  await sleep(400);
  ok('Computer', (await p.locator('.win').count()) === 2);
  await p.click('.orb');
  await p.locator('.shut button').nth(1).click();
  await p.locator('.shut .mi', { hasText: 'Lock' }).click();
  await sleep(500);
  await pic(p, 'locked');
  await p.click('.logon-go');
  await p.waitForSelector('.power', { state: 'detached' });
  ok('unlock keeps windows', (await p.locator('.win').count()) === 2);
  await p.click('.orb');
  await p.locator('.shut button').first().click();
  await sleep(900);
  ok('shutting down', await p.getByText('Shutting down').count());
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
  const cap = await w.locator('.caption').boundingBox();
  const drag = async (x, y) => {
    const c = await w.locator('.caption').boundingBox();
    await p.mouse.move(c.x + 120, c.y + 12);
    await p.mouse.down();
    await p.mouse.move(c.x + 160, c.y + 40, { steps: 4 });
    await p.mouse.move(x, y, { steps: 8 });
    return c;
  };
  await drag(0, 300);
  await sleep(300);
  await pic(p, 'snap');
  ok('snap ghost', await p.locator('.snap-ghost').count());
  await p.mouse.up();
  await sleep(400);
  let r = await w.boundingBox();
  ok('snap left', r.x < 3 && Math.abs(r.width - 683) < 4, JSON.stringify(r));
  await drag(600, 300);
  await p.mouse.up();
  await sleep(300);
  r = await w.boundingBox();
  ok('unsnap', Math.abs(r.width - cap.width - 18) < 30 && r.x > 50, JSON.stringify(r));
  await drag(600, 0);
  await p.mouse.up();
  await sleep(400);
  r = await w.boundingBox();
  ok('snap max', r.width > 1360, JSON.stringify(r));
  await w.locator('.caption').dblclick({ position: { x: 300, y: 10 } });
  await sleep(300);
  r = await w.boundingBox();
  ok('double-click restores', r.width < 1000);
  const c = await w.locator('.caption').boundingBox();
  await holdClock(p);
  await p.mouse.move(c.x + 150, c.y + 12);
  await p.mouse.down();
  for (let i = 0; i < 8; i++) await p.mouse.move(c.x + (i % 2 ? 60 : 240), c.y + 14, { steps: 3 });
  await p.mouse.up();
  await sleep(400);
  await freeClock(p);
  ok('shake hides others', (await p.locator('.win.min').count()) === 1);
  const before = await w.boundingBox();
  await p.mouse.move(before.x + before.width, before.y + before.height);
  await p.mouse.down();
  await p.mouse.move(before.x + before.width + 90, before.y + before.height + 50, { steps: 5 });
  await p.mouse.up();
  r = await w.boundingBox();
  ok('resize', r.width - before.width > 70, JSON.stringify([before, r]));
  await w.getByLabel('Minimize').click();
  await sleep(350);
  ok('minimize', (await p.locator('.win.min').count()) === 2);
  await p.locator('.task.open').last().click();
  await sleep(300);
  ok('restore', (await p.locator('.win.min').count()) === 1);
  await p.locator('.task.open').first().hover();
  await sleep(900);
  await pic(p, 'thumb');
  ok('thumbnail', await p.locator('.thumbs').count());
  await p.mouse.move(600, 100);
  await sleep(500);
  await p.locator('.task').first().click({ button: 'right' });
  await sleep(250);
  await pic(p, 'jump');
  ok('jump list', await p.locator('.jump').count());
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+`');
  await sleep(600);
  await pic(p, 'flip');
  ok('flip 3d', await p.locator('.flip').count());
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  await sleep(300);
  ok('flip closes', !(await p.locator('.flip').count()));
  await p.hover('.peek-strip');
  await sleep(900);
  await pic(p, 'peek');
  await p.click('.peek-strip');
  await sleep(300);
  ok('show desktop', (await p.locator('.win:not(.min)').count()) === 0);
  await p.click('.peek-strip');
  await sleep(300);
  ok('and back', (await p.locator('.win:not(.min)').count()) > 0);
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
  ok('desktop menu', (await p.locator('.menu .mi').count()) > 4);
  await p.locator('.menu .mi', { hasText: 'New' }).first().hover();
  await sleep(150);
  await p.locator('.menu .menu .mi', { hasText: 'Folder' }).click();
  await sleep(200);
  await p.keyboard.press('Enter');
  ok('new folder', await p.locator('.icon', { hasText: 'New folder' }).count());
  await p.locator('.icon', { hasText: 'Wastopia' }).click();
  await p.keyboard.press('Delete');
  await sleep(300);
  await p.getByRole('button', { name: 'Yes' }).click();
  await sleep(400);
  ok('delete icon', !(await p.locator('.icon', { hasText: 'Wastopia' }).count()));
  await dbl(p, 'Recycle Bin');
  await sleep(600);
  ok('it is in the bin', await p.locator('.drow', { hasText: 'Wastopia' }).count());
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
  ok('spot kept after reload', (await i.boundingBox()).x > 500);
  await p.locator('.note textarea').fill('hello note');
  await p.reload();
  await p.waitForSelector('.taskbar');
  ok('note kept', (await p.locator('.note textarea').inputValue()) === 'hello note');
  await run(p, 'gadgets');
  for (const g of ['Clock', 'CPU Meter', 'Slide Show', 'Plant']) await p.locator('.win .cell', { hasText: g }).dblclick();
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(400);
  await pic(p, 'gadgets');
  ok('gadgets', (await p.locator('.gadget').count()) === 4);
  await run(p, 'personalize');
  await p.locator('.win .cell', { hasText: 'Northern Lights' }).click();
  await sleep(500);
  ok('theme', (await p.locator('.desk').getAttribute('style')).includes('scenes'));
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
    ok(`flyout ${n}`, await p.locator('.flyout').count());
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
  ok('load shedding', await p.locator('.fx.dark').count());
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
  ok('creeper ends', !(await p.locator('.fx').count()));
});
T('cmd', async (p) => {
  await run(p, 'cmd');
  const text = () => p.locator('.cmd').last().innerText();
  await cmd(p, 'help');
  ok('help', (await text()).includes('PROJECTS'));
  await cmd(p, 'cls');
  await cmd(p, 'dir');
  ok('dir', (await text()).includes('Downloads'));
  await cmd(p, 'cd downloads');
  await cmd(p, 'type chain_message.txt');
  ok('type', (await text()).includes('Vista'));
  await cmd(p, 'tree');
  await cmd(p, 'cd \\');
  await cmd(p, 'tree');
  ok('tree', (await text()).includes('System32'));
  await cmd(p, 'color 0a');
  await cmd(p, 'cls');
  await cmd(p, 'neofetch');
  await pic(p, 'neofetch');
  ok('arch', await found(p, 'arch'));
  await cmd(p, 'nonsense');
  ok('unknown', (await text()).includes('not recognized'));
  await cmd(p, 'snake');
  await sleep(700);
  await pic(p, 'snake');
  ok('snake', await p.locator('canvas').count());
  await sleep(3500);
  ok('snake over', await p.locator('.cmd').count());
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
  ok('unplugged', await p.locator('.win textarea').count());
  await p.locator('.task.open').first().click();
  await sleep(300);
  if (!(await p.locator('.win:not(.min) .cmd').count())) await p.locator('.task.open').first().click();
  await cmd(p, 'format c:');
  await sleep(2600);
  await pic(p, 'bsod');
  ok('bsod', await found(p, 'bsod'));
  await p.keyboard.press('x');
  await sleep(500);
  ok('restarts', await p.locator('.boot-lights').count());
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
  ok('virus dialogs', (await p.locator('.win', { hasText: 'OK' }).count()) >= 7);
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
  ok('five toolbars', (await p.locator('.ie-bar').count()) === 5);
  const addr = p.getByLabel('Address');
  await addr.fill('github.com');
  await addr.press('Enter');
  await sleep(300);
  ok('blocked page', await p.getByText('cannot display').count());
  await p.getByLabel('Back').click();
  await sleep(200);
  ok('back', await p.getByText('Headlines').count());
  await p.locator('.nav .search input').fill('plant');
  await p.keyboard.press('Enter');
  await sleep(300);
  ok('search', (await p.locator('.hit').count()) > 2);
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
  ok('link opens project', (await p.locator('.win').count()) === 2);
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
  ok('undo solves', await p.getByText('in reverse').count());
  await p.getByRole('button', { name: 'Scramble' }).click();
  await sleep(3200);
  await pic(p, 'cube3');
  ok('scrambled', await p.getByText('Scrambled.').count());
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
  ok('draws', (await p.locator('.felt .card').count()) > 28);
  await pic(p, 'sol2');
  await run(p, 'minesweeper');
  await sleep(500);
  await p.locator('.mc').nth(40).click();
  await sleep(200);
  ok('safe first click opens', (await p.locator('.mc.open').count()) > 1);
  await p.locator('.mc:not(.open)').first().click({ button: 'right' });
  ok('flag', (await p.getByLabel('Flagged').count()) === 1);
  await pic(p, 'mine2');
  await p.getByLabel('Flagged').click({ button: 'right' });
  // Win by reading the numbers that React holds is not possible from outside, so play until one side wins
  for (let k = 0; k < 71 && !(await p.getByText(/Game (Lost|Won)/).count()); k++) {
    const q = p.locator('.mc:not(.open)').first();
    if (!(await q.count())) break;
    await q.click({ timeout: 800 }).catch(() => {});
  }
  await sleep(1700);
  ok('game ends', await p.getByText(/you (lost|won)/i).count());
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
  ok('7*6', (await p.locator('.calc-face b').innerText()) === '42');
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
  ok('undo', (await p.evaluate(() => document.querySelector('.win canvas').getContext('2d').getImageData(400, 150, 1, 1).data[1])) === 255);
  await p.locator('.win:not(.closing) .key.x').click();
  await sleep(250);
  await run(p, 'notepad');
  await p.locator('.win textarea').fill('first line\nsecond');
  await p.keyboard.press('Control+s');
  await sleep(400);
  ok('notepad saves', await p.locator('.icon', { hasText: 'first line' }).count());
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
  ok('github', (await p.locator('.tm-row').count()) > 5 || (await p.getByText('did not answer').count()));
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
  await sleep(500);
  await p.getByRole('button', { name: 'Cancel' }).last().click();
  await sleep(400);
  ok('gta closes', !(await p.locator('.win').count()));
  await p.mouse.click(900, 600);
  await p.keyboard.type('LEAVEMEALONE');
  await sleep(500);
  await pic(p, 'cheat');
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

await Promise.all(
  Object.entries(parts)
    .filter(([n]) => !only || only.split(',').includes(n))
    .map(async ([n, f], i) => {
      await sleep(i * 120);
      const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
      if (n !== 'boot') await ctx.addInitScript(() => sessionStorage.setItem('sf-booted', '1'));
      const p = await ctx.newPage();
      const errs = [];
      p.setDefaultTimeout(7000);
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
    }),
);
console.log(`${good} good, ${bad.length} bad`);
await b.close();
await server.close();
process.exit(bad.length ? 1 : 0);
