// The chess board in 3D. Draws only when something changed, so a waiting game costs nothing.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, MOUSE, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, Shape, SphereGeometry, SplineCurve, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const SETS = { porcelain: 'Porcelain', wood: 'Wood', glass: 'Frosted glass' };
export const BOARDS = { wood: 'Wood', marble: 'Marble', porcelain: 'Porcelain' };

/* ---------- The men, turned on a lathe ---------- */
const turned = (points, smooth = true) => {
  const p = points.map(([r, y]) => new Vector2(Math.max(0.0001, r), y));
  return new LatheGeometry(smooth ? new SplineCurve(p).getPoints(points.length * 5).map((v) => new Vector2(Math.max(0.0001, v.x), v.y)) : p, 40);
};
const FOOT = [[0, 0], [0.33, 0], [0.345, 0.035], [0.33, 0.075], [0.275, 0.1], [0.265, 0.13]];
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; ['uv', 'uv1'].forEach((a) => n.deleteAttribute(a)); return n; };
const join = (...list) => mergeGeometries(list.map(plain));
const ball = (r, y, x = 0, z = 0) => new SphereGeometry(r, 26, 18).translate(x, y, z);
const block = (w, h, d, x, y, z, turn = 0) => new BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z);
const round = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
const horse = () => {
  const s = new Shape();
  s.moveTo(-0.2, 0.1);
  s.bezierCurveTo(-0.27, 0.32, -0.25, 0.56, -0.1, 0.71); s.lineTo(-0.075, 0.83); s.lineTo(-0.01, 0.74);
  s.bezierCurveTo(0.08, 0.72, 0.13, 0.65, 0.17, 0.57); s.bezierCurveTo(0.22, 0.5, 0.28, 0.45, 0.3, 0.4);
  s.bezierCurveTo(0.31, 0.34, 0.27, 0.31, 0.22, 0.32); s.bezierCurveTo(0.17, 0.37, 0.12, 0.38, 0.06, 0.39);
  s.bezierCurveTo(0.09, 0.3, 0.2, 0.24, 0.2, 0.1); s.lineTo(-0.2, 0.1);
  return new ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.03, bevelSegments: 5, curveSegments: 14 }).translate(0, 0.02, -0.065).rotateY(Math.PI / 2);
};
const MEN = {
  p: () => join(turned([...FOOT, [0.17, 0.2], [0.115, 0.32], [0.105, 0.42]]), turned([[0, 0.41], [0.18, 0.425], [0.185, 0.455], [0, 0.48]], false), ball(0.155, 0.59)),
  r: () => join(turned([...FOOT, [0.21, 0.2], [0.185, 0.36], [0.195, 0.52]]), turned([[0, 0.5], [0.245, 0.52], [0.255, 0.56], [0.25, 0.66], [0.17, 0.66], [0.17, 0.62], [0, 0.62]], false), ...round(6, (a) => block(0.085, 0.09, 0.13, Math.cos(a) * 0.208, 0.695, Math.sin(a) * 0.208, -a))),
  n: () => join(turned([...FOOT, [0.24, 0.15], [0, 0.17]]), horse()),
  b: () => join(turned([...FOOT, [0.16, 0.24], [0.11, 0.42], [0.1, 0.56]]), turned([[0, 0.55], [0.185, 0.565], [0.19, 0.595], [0, 0.62]], false), turned([[0.07, 0.6], [0.145, 0.68], [0.15, 0.76], [0.1, 0.87], [0.03, 0.93]]), ball(0.045, 0.955)),
  q: () => join(turned([...FOOT, [0.18, 0.26], [0.12, 0.48], [0.11, 0.7]]), turned([[0, 0.68], [0.2, 0.7], [0.205, 0.73], [0, 0.76]], false), turned([[0.1, 0.74], [0.13, 0.84], [0.215, 0.98], [0.18, 0.985], [0, 0.96]], false), ...round(9, (a) => ball(0.036, 0.995, Math.cos(a) * 0.195, Math.sin(a) * 0.195)), ball(0.075, 1.0)),
  k: () => join(turned([...FOOT, [0.185, 0.27], [0.13, 0.5], [0.12, 0.76]]), turned([[0, 0.74], [0.21, 0.76], [0.215, 0.795], [0, 0.82]], false), turned([[0.11, 0.8], [0.14, 0.9], [0.2, 1.03], [0.17, 1.06], [0, 1.09]], false), block(0.05, 0.19, 0.05, 0, 1.16, 0), block(0.14, 0.05, 0.05, 0, 1.18, 0)),
};
const geometry = {};
const shapeOf = (p) => (geometry[p] ||= MEN[p]());

/* ---------- Wood and marble, painted ---------- */
const painted = (kind, dark) => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
  const base = { wood: ['#dcb57e', '#7b4322'], marble: ['#eeebe4', '#4d5a52'], porcelain: ['#fbfaf6', '#33475f'] }[kind][dark ? 1 : 0];
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  let seed = dark ? 7 : 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; rnd();
  if (kind === 'wood') for (let i = 0; i < 90; i++) { const x = rnd() * 256; c.strokeStyle = dark ? `rgba(38,15,4,${0.06 + rnd() * 0.2})` : `rgba(122,72,28,${0.04 + rnd() * 0.16})`; c.lineWidth = 0.6 + rnd() * 2.4; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rnd() * 22 - 11, 85, x + rnd() * 22 - 11, 170, x + rnd() * 14 - 7, 256); c.stroke(); }
  if (kind === 'marble') for (let i = 0; i < 16; i++) { let x = rnd() * 256; let y = rnd() * 256; c.strokeStyle = dark ? `rgba(210,225,214,${0.05 + rnd() * 0.2})` : `rgba(96,100,108,${0.05 + rnd() * 0.18})`; c.lineWidth = 0.5 + rnd() * 2.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rnd() * 74 - 24; y += rnd() * 64 - 22; c.lineTo(x, y); } c.stroke(); }
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
};
const men = (set, white) => ({
  porcelain: () => new MeshPhysicalMaterial({ color: white ? '#e6dcc6' : '#1d2026', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
  wood: () => new MeshStandardMaterial({ color: white ? '#e2b676' : '#4a2412', roughness: 0.42 }),
  glass: () => new MeshPhysicalMaterial({ color: white ? '#eaf6ff' : '#28527c', roughness: 0.32, metalness: 0, transparent: true, opacity: white ? 0.74 : 0.82, clearcoat: 0.5 }),
}[set]());

export const chessScene = (canvas, onSquare) => {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 0.92; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new Scene(); const pm = new PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42;
  const sun = new DirectionalLight('#fff1dc', 2.1); sun.position.set(-5, 9, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 22 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun, new AmbientLight('#cfe2ff', 0.35));
  const camera = new PerspectiveCamera(34, 1, 0.1, 60); const home = new Vector3(0, 9.6, 10); camera.position.copy(home);
  const look = new OrbitControls(camera, canvas); look.enablePan = false; look.minDistance = 7; look.maxDistance = 19; look.maxPolarAngle = 1.42; look.target.set(0, 0, 0.25); look.mouseButtons = { LEFT: null, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE };

  const board = new Group(); scene.add(board);
  const squares = Array.from({ length: 64 }, (_, i) => { const m = new Mesh(new BoxGeometry(1, 0.12, 1), new MeshStandardMaterial()); m.position.set((i % 8) - 3.5, -0.06, (i >> 3) - 3.5); m.receiveShadow = true; m.userData.i = i; board.add(m); return m; });
  const frame = new Mesh(new BoxGeometry(9.1, 0.34, 9.1), new MeshStandardMaterial()); frame.position.y = -0.185; frame.receiveShadow = true; frame.castShadow = true; board.add(frame);
  const marks = squares.map((q) => { const m = new Mesh(new PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); m.position.set(q.position.x, 0.006, q.position.z); m.visible = false; board.add(m); return m; });

  let theme = {}; let paint = {}; const figures = new Map(); let moving = false; let dirty = true; let raf = 0; let dead = false; let hot = -1; let state = null;
  const wake = () => { dirty = true; if (!raf && !dead) raf = requestAnimationFrame(frameStep); };
  const frameStep = () => {
    raf = 0; moving = false;
    figures.forEach((f) => {
      const { from, to } = f.userData; if (f.userData.t >= 1) return;
      f.userData.t = Math.min(1, f.userData.t + 0.055); const t = f.userData.t; const e = t * t * (3 - 2 * t); moving = true;
      f.position.lerpVectors(from, to, e); f.position.y = to.y + Math.sin(Math.PI * e) * f.userData.hop + (from.y - to.y) * (1 - e);
    });
    if (dirty || moving) { dirty = false; gl.render(scene, camera); }
    if (moving) wake();
  };
  const place = (i, up = 0) => new Vector3((i % 8) - 3.5, up, (i >> 3) - 3.5);
  const go = (f, i, up, hop) => { f.userData.from.copy(f.position); f.userData.to.copy(place(i, up)); f.userData.hop = hop; f.userData.t = 0; };

  const show = (next) => {
    state = next;
    if (next.set !== theme.set || next.board !== theme.board) {
      theme = { set: next.set, board: next.board };
      paint = { w: men(next.set, true), b: men(next.set, false) };
      const [light, dark] = [painted(next.board, false), painted(next.board, true)]; const shine = { wood: 0.45, marble: 0.16, porcelain: 0.1 }[next.board];
      squares.forEach((q, i) => { q.material.map = ((i % 8) + (i >> 3)) % 2 ? dark : light; q.material.roughness = shine; q.material.needsUpdate = true; });
      frame.material.color = new Color({ wood: '#4b2813', marble: '#23302a', porcelain: '#1c2a3c' }[next.board]); frame.material.roughness = shine + 0.1;
      figures.forEach((f) => { f.material = paint[f.userData.white ? 'w' : 'b']; });
    }
    const alive = new Set();
    next.men.forEach(({ id, p, i }) => {
      alive.add(id); let f = figures.get(id); const white = p === p.toUpperCase(); const kind = p.toLowerCase(); const up = next.from === i ? 0.22 : 0;
      if (!f) { f = new Mesh(shapeOf(kind), paint[white ? 'w' : 'b']); f.castShadow = true; f.receiveShadow = true; f.position.copy(place(i)); f.rotation.y = (white ? Math.PI : 0) + (kind === 'n' ? ((i % 8 < 4) === white ? -1 : 1) * (white ? 1.25 : 0.95) : 0); f.userData = { white, kind, i, up, from: new Vector3(), to: place(i), t: 1, hop: 0 }; figures.set(id, f); board.add(f); }
      if (f.userData.kind !== kind) { f.geometry = shapeOf(kind); f.userData.kind = kind; }
      if (f.userData.i !== i || f.userData.up !== up) { go(f, i, up, f.userData.i === i ? 0 : kind === 'n' ? 1.25 : 0.28); f.userData.i = i; f.userData.up = up; }
    });
    figures.forEach((f, id) => { if (!alive.has(id)) { board.remove(f); figures.delete(id); } });
    marks.forEach((m, i) => {
      const c = next.check === i ? ['#ff2a1c', 0.6] : next.from === i ? ['#37b6ff', 0.6] : next.goals.has(i) ? (next.takes.has(i) ? ['#ff4a36', 0.55] : ['#37b6ff', hot === i || next.aim === i ? 0.62 : 0.34]) : next.last?.includes(i) ? ['#ffd83a', 0.36] : hot === i || next.aim === i ? ['#ffffff', 0.24] : null;
      m.visible = !!c; if (c) { m.material.color.set(c[0]); m.material.opacity = c[1]; }
    });
    wake();
  };

  const ray = new Raycaster();
  const under = (e) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera); const hit = ray.intersectObjects([...figures.values(), ...squares], false)[0]; return hit ? hit.object.userData.i : -1; };
  const click = (e) => { if (e.button === 0) { const i = under(e); if (i >= 0) onSquare(i); } };
  const move = (e) => { if (e.buttons) return; const i = under(e); if (i !== hot) { hot = i; canvas.style.cursor = i >= 0 ? 'pointer' : ''; if (state) show(state); } };
  canvas.addEventListener('pointerdown', click); canvas.addEventListener('pointermove', move); look.addEventListener('change', wake);
  const fit = () => { const w = canvas.clientWidth; const h = canvas.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); camera.aspect = w / h; camera.fov = 34 * Math.max(1, 1.28 / camera.aspect); camera.updateProjectionMatrix(); wake(); };
  const watch = new ResizeObserver(fit); watch.observe(canvas); fit();
  return {
    show,
    sit: (white) => { camera.position.set(0, home.y, white ? home.z : -home.z); look.target.set(0, 0, white ? 0.25 : -0.25); look.update(); wake(); },
    /** Where a square is on the screen, for the tests */
    at: (i) => { const v = place(i, 0.02).project(camera); const r = canvas.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
    count: () => figures.size,
    end: () => { dead = true; cancelAnimationFrame(raf); watch.disconnect(); look.dispose(); canvas.removeEventListener('pointerdown', click); canvas.removeEventListener('pointermove', move); pm.dispose(); gl.dispose(); },
  };
};
