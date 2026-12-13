// Poon Lim, 133 days. 15 shots timed to vo.wav (42.48 s). Cast lock: Poon Lim = WORKER,
// crew = ENGINEER/OFFICER/TECHNICIAN, fishermen = DRIVER/FRIEND. All motion is a pure function of shot-local time.
import * as THREE from 'three';
import { World, film, makeSky, makeClouds, addDaylight, fitSun, frameShot, CAPTION } from 'cutout';
import { lockedCard } from '/kit/locked-card.js';
import { walkSegment, actTrack } from '/kit/performance-v2.js';
import { particles, cameraWithImpact } from '/kit/cinematic-v2.js';
import WORDS from './words.js';

CAPTION.tracking = 0; // Devanagari: no negative letter-spacing

// ---------- shot boundaries (seconds), from shot-plan.json
const B = [0, 3.5, 7, 10.5, 13.4, 15.3, 17.5, 20.6, 22.3, 25.4, 29.4, 31.9, 34.3, 37, 39.6, 42.5];
const dur = (i) => +(B[i + 1] - B[i]).toFixed(3);

// ---------- small helpers
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, ...o });
const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
const box = (sx, sy, sz, c, p, r) => mesh(new THREE.BoxGeometry(sx, sy, sz), M(c), p, r);
const cyl = (rt, rb, h, c, p, r, seg = 16) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c), p, r);
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const seaY = (x, z, t) => 0.07 * Math.sin(x * 0.35 + t * 1.1) + 0.05 * Math.sin(z * 0.42 + t * 0.8);

const SKY = {
  noon: { z: '#0a6fe0', h: '#aee3ff', sun: 3.6, hemi: 0.65, col: '#fff0cc', dir: [-0.5, 0.8, 0.5], sea: '#1590b8', clouds: true },
  dusk: { z: '#3b3f7a', h: '#f0a070', sun: 1.8, hemi: 0.5, col: '#ffb27a', dir: [-0.8, 0.35, 0.4], sea: '#2a4766' },
  night: { z: '#0e1a33', h: '#4a5a80', sun: 1.4, hemi: 0.8, col: '#a8c9ff', dir: [-0.4, 0.7, 0.5], sea: '#14283f', stars: true },
  dawn: { z: '#4f74d0', h: '#ffb870', sun: 2.6, hemi: 0.6, col: '#ffd09a', dir: [-0.7, 0.3, -0.5], sea: '#2a7aa0', clouds: true },
  grey: { z: '#6b7684', h: '#aab4be', sun: 1.2, hemi: 0.9, col: '#dfe6ee', dir: [-0.4, 0.8, 0.4], sea: '#3d5a6c' },
  gold: { z: '#1f7fe0', h: '#ffd08a', sun: 3.4, hemi: 0.55, col: '#ffcf8a', dir: [-0.6, 0.45, 0.5], sea: '#1c93b0', clouds: true },
};

function base(look, { grade } = {}) {
  const L = SKY[look], w = new World({ grade: grade || (look === 'night' ? 'night' : 'exterior') });
  w.scene.add(makeSky({ zenith: L.z, horizon: L.h, stars: !!L.stars }));
  if (L.clouds) w.scene.add(makeClouds([{ size: 26, pos: [-40, 38, -90], seed: 3 }, { size: 20, pos: [30, 44, -110], seed: 8 }, { size: 16, pos: [75, 34, -80], seed: 5 }, { size: 22, pos: [-85, 40, -40], seed: 11 }, { size: 14, pos: [5, 52, -140], seed: 14 }]));
  const { sun } = addDaylight(w.scene, { sun: L.sun, hemi: L.hemi, dir: L.dir, color: L.col });
  w.sun = sun; fitSun(sun, [0, 0], 14);
  const g = new THREE.PlaneGeometry(160, 160, 48, 48); g.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(g, M(L.sea, { roughness: 0.35, metalness: 0.1, flatShading: true })); sea.receiveShadow = true; w.scene.add(sea);
  const p = g.attributes.position, x0 = Float32Array.from(p.array);
  w.onUpdate((t) => { for (let i = 0; i < p.count; i++) p.setY(i, seaY(x0[i * 3], x0[i * 3 + 2], t)); p.needsUpdate = true; g.computeVertexNormals(); });
  return w;
}

function raft(w, at = [0, 0, 0]) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) g.add(box(2.6, 0.1, 0.3, i % 2 ? '#a9794a' : '#946537', [0, 0.07, -0.96 + i * 0.32]));
  g.add(box(0.14, 0.1, 2.3, '#6e4a2a', [-0.9, 0.0, 0]), box(0.14, 0.1, 2.3, '#6e4a2a', [0.9, 0.0, 0]));
  g.position.set(...at); w.scene.add(g);
  w.onUpdate((t) => { g.position.y = at[1] + seaY(at[0], at[2], t) * 0.8; });
  return g;
}
const RAFT_TOP = 0.13;
const onRaft = (w, card, x = 0, z = 0, at = [0, 0, 0]) => { w.onUpdate((t) => card.at(at[0] + x, RAFT_TOP + at[1] + seaY(at[0], at[2], t) * 0.8, at[2] + z)); return card; };

function tally(parent, { t0 = 0, t1 = 1, n = 24, pos = [0, 0.14, 0.95] } = {}) {
  const marks = [];
  for (let i = 0; i < n; i++) { const m = box(0.025, 0.012, 0.16, '#1d1a18', [pos[0] - 1.1 + i * 0.09, pos[1], pos[2]]); parent.add(m); marks.push(m); }
  return (t) => { const k = Math.floor(ramp(t, t0, t1) * n); marks.forEach((m, i) => { m.visible = i < k; }); };
}

function shipModel() {
  const g = new THREE.Group(), front = new THREE.Group(), rear = new THREE.Group();
  rear.add(box(4.6, 1.6, 2.4, '#5b6370', [-2.3, 0.3, 0]), box(2.0, 1.2, 1.8, '#d9d4c7', [-3.2, 1.7, 0]), cyl(0.28, 0.32, 1.1, '#b53a2a', [-3.2, 2.9, 0]), cyl(0.04, 0.04, 2.2, '#3a3f48', [-4.2, 2.1, 0]));
  front.add(box(3.4, 1.6, 2.4, '#5b6370', [1.7, 0.3, 0]), mesh(new THREE.ConeGeometry(1.2, 2.0, 4), M('#5b6370'), [4.4, 0.3, 0], [0, Math.PI / 4, -Math.PI / 2]), cyl(0.04, 0.04, 2.4, '#3a3f48', [3.0, 2.3, 0]));
  g.add(rear, front); return { g, front, rear };
}
// hull-sink progress: 0 intact, 1 gone below the surface
const sinkFn = (t, t0) => { const u = ramp(t, t0, t0 + 1.6); return u * u; };

const IMPACT = (t, s = 0.03) => ({ t, strength: s });
const cam = (A, Bk, d, impacts = [], seed = 0) => cameraWithImpact([{ t: 0, ...A }, { t: 0.45, ...A }, { t: d, ...Bk }], { impacts, seed });

// ===================== shots =====================
function s1() { // 0–3.5 hook: lone raft
  const w = base('noon'); const r = raft(w);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'lean', expr: 'worried' }));
  w.cameraFn = cam({ pos: [6, 9, 16], look: [0, 0.5, 0], fov: 55 }, frameShot(lim, { size: 'medium', yaw: 0.35, fov: 55 }), dur(0));
  return w;
}
function s2() { // 3.5–7 tally and sky cycle
  const w = base('dusk'); const r = raft(w); const tl = tally(r, { t0: 0.3, t1: 3.2 });
  const lim = onRaft(w, lockedCard(w, 'WORKER', [-0.2, RAFT_TOP, -0.2], { pose: 'lean', expr: 'worried' }), -0.2, -0.2);
  actTrack(lim, [{ t: 0, pose: 'lean', expr: 'neutral' }, { t: 2.0, pose: 'lean', expr: 'worried' }]);
  w.onUpdate((t) => tl(t));
  w.cameraFn = cam(frameShot(lim, { size: 'medium', yaw: -0.5, fov: 52 }), frameShot(lim, { size: 'medium', yaw: 0.45, fov: 52 }), dur(1));
  return w;
}
function s3() { // 7–10.5 ship at dusk with crew
  const w = base('dusk'); const s = shipModel(); w.scene.add(s.g);
  const cast = [['ENGINEER', -1.8, 'stand'], ['OFFICER', -0.6, 'point'], ['TECHNICIAN', 0.9, 'stand'], ['WORKER', 2.6, 'lean']];
  const cards = cast.map(([id, x, pose], i) => lockedCard(w, id, [x, 1.1, 1.0 + (i % 2) * 0.1], { pose, expr: 'neutral' }));
  particles(w, { origin: [-3.2, 3.4, 0], count: 30, mode: 'dust', color: '#8a8f99', height: 2.2, spread: 0.7, size: 0.08, life: 2.2, seed: 12 });
  w.cameraFn = cam(frameShot(cards, { size: 'full', yaw: 0.25, fov: 58 }), frameShot(cards, { size: 'full', yaw: -0.2, fov: 58 }), dur(2));
  return w;
}
function s4() { // 10.5–13.4 torpedo wake approaches
  const w = base('dusk'); const s = shipModel(); w.scene.add(s.g);
  const tor = cyl(0.1, 0.1, 1.2, '#7a808c', [1, 0, 34], [Math.PI / 2, 0, 0]); w.scene.add(tor);
  const wake = mesh(new THREE.BoxGeometry(0.4, 0.02, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }), [1, 0.05, 34]); w.scene.add(wake);
  const crew = lockedCard(w, 'OFFICER', [0.2, 1.1, 1.1], { pose: 'stand', expr: 'neutral' });
  w.onUpdate((t) => { const z = 34 - 11.3 * t, len = 34 - z; tor.position.z = Math.max(z, 1.3); wake.scale.z = len; wake.position.z = 34 - len / 2; });
  w.cameraFn = cam({ pos: [1, 0.7, 42], look: [0, 1.6, 0], fov: 50 }, { pos: [1, 0.7, 30], look: [0, 1.6, 0], fov: 48 }, dur(3));
  return w;
}
function s5() { // 13.4–15.3 hit, break, sink
  const w = base('dusk'); const s = shipModel(); w.scene.add(s.g);
  const cards = [['ENGINEER', -1.4], ['OFFICER', 0.1], ['TECHNICIAN', 1.4]].map(([id, x]) => lockedCard(w, id, [x, 1.1, 1.0], { pose: 'stand', expr: 'neutral' }));
  actTrack(cards[0], [{ t: 0, pose: 'stand', expr: 'neutral' }, { t: 0.3, pose: 'stunned', expr: 'surprised' }]);
  actTrack(cards[1], [{ t: 0, pose: 'stand', expr: 'neutral' }, { t: 0.3, pose: 'raise', expr: 'shout' }]);
  actTrack(cards[2], [{ t: 0, pose: 'stand', expr: 'neutral' }, { t: 0.3, pose: 'stunned', expr: 'stunned' }]);
  const fire = mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb238', transparent: true, opacity: 0.9 }), [1, 1, 1.4]); w.scene.add(fire);
  const lamp = new THREE.PointLight('#ff9a3c', 0, 14, 2); lamp.position.set(1, 1.5, 2.5); w.scene.add(lamp);
  particles(w, { origin: [1, 1.2, 1.4], count: 60, start: 0.3, end: 1.9, spread: 2.2, height: 2.4, life: 0.9, seed: 5 });
  particles(w, { origin: [1, 1.5, 1.2], count: 40, mode: 'dust', color: '#2a2b2f', start: 0.3, end: 1.9, spread: 1.8, height: 3.2, size: 0.18, life: 1.6, seed: 9 });
  w.onUpdate((t) => {
    const k = sinkFn(t, 0.35);
    s.rear.rotation.z = -0.35 * k; s.rear.position.y = -1.6 * k;
    s.front.rotation.z = 0.5 * k; s.front.position.y = -0.9 * k;
    const f = ramp(t, 0.3, 0.55) * (1 - ramp(t, 0.55, 1.3)); fire.scale.setScalar(0.2 + 1.6 * f); fire.visible = f > 0.01; lamp.intensity = 40 * f;
    cards.forEach((c, i) => c.at([-1.4, 0.1, 1.4][i], 1.1 - 1.2 * k - 0.2 * k * i, 1.0));
  });
  w.cameraFn = cam({ pos: [8, 3.2, 14], look: [0, 1.2, 0], fov: 58 }, { pos: [6, 2.6, 12], look: [0, 0.8, 0], fov: 56 }, dur(4), [IMPACT(0.3, 0.05)]);
  return w;
}
function s6() { // 15.3–17.5 sole survivor among debris
  const w = base('grey'); const planks = [];
  for (let i = 0; i < 9; i++) { const p = box(1.4, 0.08, 0.28, '#7a5736', [-4 + i * 1.1, 0.04, -3 + ((i * 37) % 7) * 0.9], [0, i * 0.7, 0]); w.scene.add(p); planks.push(p); }
  const hatch = box(1.6, 0.12, 1.6, '#8a6a46', [0, 0, 0]); w.scene.add(hatch);
  const lim = lockedCard(w, 'WORKER', [0, 0.1, 0], { pose: 'peek', expr: 'stunned' });
  w.onUpdate((t) => { const y = seaY(0, 0, t) * 0.8; hatch.position.y = y; lim.at(0, 0.1 + y, 0); planks.forEach((p, i) => { p.position.y = 0.04 + seaY(p.position.x, p.position.z, t); }); });
  particles(w, { origin: [-5, 0.4, -6], count: 30, mode: 'dust', color: '#33353a', height: 3, spread: 2, size: 0.2, life: 3, seed: 3 });
  w.cameraFn = cam(frameShot(lim, { size: 'close', fov: 50 }), frameShot(lim, { size: 'wide', angle: 'high', fov: 62 }), dur(5));
  return w;
}
function s7() { // 17.5–20.6 raft arrives, he climbs on
  const w = base('dawn'); const at = [0, 0, 0]; raft(w, at);
  const lim = lockedCard(w, 'WORKER', [-2.4, -0.05, 0.4], { pose: 'peek', expr: 'worried' });
  walkSegment(lim, { from: [-2.4, -0.05, 0.4], to: [0, RAFT_TOP, 0], start: 0.9, end: 2.0, expr: 'worried', cycles: 1.2 });
  const o = lim.update.bind(lim); lim.update = (t) => { o(t); if (t < 0.9) lim.set('peek', 'worried'); if (t >= 2.0) lim.set('lean', 'neutral'); };
  w.cameraFn = cam(frameShot([[-1, 0, 0]], { size: 'full', fov: 56 }), frameShot(lim, { size: 'wide', yaw: 0.3, fov: 62 }), dur(6));
  return w;
}
function s8() { // 20.6–22.3 empty tin and jug, hunger
  const w = base('noon'); const r = raft(w);
  const tin = cyl(0.14, 0.14, 0.2, '#b8bcc4', [0.55, 0.23, 0.55]); const jug = cyl(0.2, 0.22, 0.5, '#c8d6dc', [0.95, 0.38, 0.45]); w.scene.add(tin, jug);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [-0.3, RAFT_TOP, -0.3], { pose: 'lean', expr: 'worried' }), -0.3, -0.3);
  w.cameraFn = cam({ pos: [0.6, 0.55, 1.5], look: [0.6, 0.3, 0.55], fov: 40 }, frameShot(lim, { size: 'medium', yaw: 0.4, fov: 52 }), dur(7));
  return w;
}
function s9() { // 22.3–25.4 bends the flashlight wire into a hook
  const w = base('gold'); const r = raft(w);
  const hook = new THREE.Group(); hook.add(cyl(0.012, 0.012, 0.36, '#b9bfc8', [0, 0, 0]), mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 16, Math.PI), M('#b9bfc8'), [0.07, -0.18, 0], [0, 0, Math.PI]));
  const torch = cyl(0.05, 0.06, 0.4, '#3a4048', [0.8, 0.2, 0.7], [0, 0, Math.PI / 2]); w.scene.add(torch);
  const lim = lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'hold', expr: 'neutral' }); lim.hold(hook, {});
  actTrack(lim, [{ t: 0, pose: 'hold', expr: 'neutral' }, { t: 1.8, pose: 'hold', expr: 'happy' }]);
  onRaft(w, lim);
  particles(w, { origin: [0, 1.0, 0.3], count: 20, start: 1.7, end: 2.4, spread: 0.3, height: 0.4, life: 0.5, size: 0.03, seed: 21 });
  w.cameraFn = cam(frameShot(lim, { size: 'close', yaw: 0.25, fov: 45 }), frameShot(lim, { size: 'close', yaw: -0.2, fov: 42 }), dur(8));
  return w;
}
function s10() { // 25.4–29.4 fish, then rain collection
  const w = base('grey'); const r = raft(w);
  const fish = new THREE.Group(); fish.add(mesh(new THREE.SphereGeometry(0.2, 12, 8), M('#8aa6b8'), [0, 0, 0]), mesh(new THREE.ConeGeometry(0.1, 0.2, 4), M('#6f8a9b'), [0.25, 0, 0], [0, 0, -Math.PI / 2]));
  fish.scale.set(1.4, 0.7, 0.7); w.scene.add(fish);
  const bucket = cyl(0.28, 0.22, 0.4, '#9aa0a8', [0.8, 0.33, 0.5]); const water = cyl(0.25, 0.2, 0.3, '#4f8fb8', [0.8, 0.2, 0.5]); w.scene.add(bucket, water);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [-0.2, RAFT_TOP, 0], { pose: 'cheer', expr: 'delighted' }), -0.2, 0);
  actTrack(lim, [{ t: 0, pose: 'cheer', expr: 'delighted' }, { t: 1.9, pose: 'raise', expr: 'happy' }, { t: 2.6, pose: 'cheer', expr: 'delighted' }]);
  particles(w, { origin: [0, 0, 0], count: 260, mode: 'rain', color: '#cfe3ff', size: 0.03, spread: 3, height: 6, life: 0.55, start: 1.7, end: 4.1, seed: 31 });
  w.onUpdate((t) => {
    const u = ramp(t, 0, 0.9); fish.position.set(0.5 + 0.2 * Math.sin(t * 9) * (1 - u), 0.3 + 0.6 * Math.sin(Math.PI * u) * (1 - u) + 0.12, 0.6); fish.rotation.z = 0.6 * Math.sin(t * 11) * (1 - u);
    water.scale.y = 0.4 + 0.6 * ramp(t, 1.7, 4); water.position.y = 0.06 + 0.15 * water.scale.y;
  });
  w.cameraFn = cam(frameShot(lim, { size: 'medium', yaw: 0.35, fov: 52 }), frameShot(lim, { size: 'medium', yaw: -0.3, fov: 50 }), dur(9));
  return w;
}
function s11() { // 29.4–31.9 shark fin circles the raft
  const w = base('gold'); const r = raft(w);
  const fin = mesh(new THREE.ConeGeometry(0.22, 0.7, 3), M('#4b5560'), [0, 0.2, 0]); fin.scale.set(0.4, 1, 1.3); w.scene.add(fin);
  const body = mesh(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshStandardMaterial({ color: '#2d3640', transparent: true, opacity: 0.55 }), [0, -0.3, 0]); body.scale.set(3.2, 0.7, 1); w.scene.add(body);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'stand', expr: 'worried' }));
  w.onUpdate((t) => { const a = 1.3 * t + 0.6, x = 2.4 * Math.cos(a), z = 2.4 * Math.sin(a); fin.position.set(x, 0.3 + seaY(x, z, t), z); body.position.set(x, -0.25, z); fin.rotation.y = body.rotation.y = -a; });
  w.cameraFn = cam(frameShot(lim, { size: 'full', angle: 'low', yaw: 0.1, fov: 56 }), frameShot(lim, { size: 'full', angle: 'low', yaw: -0.35, fov: 54 }), dur(10));
  return w;
}
function s12() { // 31.9–34.3 jug swing, shark flees
  const w = base('gold'); const r = raft(w);
  const jug = new THREE.Group(); jug.add(cyl(0.12, 0.14, 0.32, '#c8d6dc', [0, 0, 0]), cyl(0.05, 0.08, 0.1, '#c8d6dc', [0, 0.2, 0]));
  const lim = lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'lift', expr: 'shout' }); lim.hold(jug, {});
  lim.swaps([{ t: 0, pose: 'lift', expr: 'shout' }, { t: 1.2, pose: 'lift', expr: 'smug' }]); onRaft(w, lim);
  const shark = new THREE.Group(); shark.add(mesh(new THREE.ConeGeometry(0.22, 0.7, 3), M('#4b5560'), [0, 0.3, 0]), mesh(new THREE.SphereGeometry(0.5, 16, 10), M('#2d3640'), [0, -0.1, 0])); shark.children[1].scale.set(3, 0.6, 0.9); w.scene.add(shark);
  w.onUpdate((t) => { const x = t < 0.8 ? 3.5 - 2.4 * ramp(t, 0, 0.8) : 1.1 + 9 * ramp(t, 0.8, 2.0); shark.position.set(x, 0.1 + seaY(x, 1.4, t), 1.4); shark.rotation.y = t < 0.8 ? Math.PI : 0; });
  particles(w, { origin: [1.1, 0.2, 1.4], count: 50, start: 0.8, end: 1.6, spread: 0.9, height: 1.2, life: 0.6, color: '#e6f3ff', size: 0.07, seed: 44 });
  w.cameraFn = cam(frameShot(lim, { size: 'medium', yaw: 0.3, fov: 50 }), frameShot(lim, { size: 'medium', yaw: -0.2, fov: 48 }), dur(11), [IMPACT(0.8, 0.03)]);
  return w;
}
function s13() { // 34.3–37 ships and planes pass, nobody stops
  const w = base('noon'); const r = raft(w); const sp = shipModel(); sp.g.scale.setScalar(0.6); w.scene.add(sp.g);
  const plane = new THREE.Group(); plane.add(box(1.4, 0.2, 0.2, '#e8e8ea'), box(0.3, 0.05, 1.2, '#e8e8ea', [0.1, 0, 0]), box(0.2, 0.3, 0.05, '#e8e8ea', [-0.6, 0.15, 0])); plane.scale.setScalar(1.6); w.scene.add(plane);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'wave', expr: 'shout' }));
  actTrack(lim, [{ t: 0, pose: 'wave', expr: 'shout' }, { t: 1.4, pose: 'stand', expr: 'worried' }, { t: 2.0, pose: 'lean', expr: 'worried' }]);
  w.onUpdate((t) => { sp.g.position.set(40 - 4 * t, 0, -45); plane.position.set(-30 + 14 * t, 22, -35); });
  w.cameraFn = cam(frameShot(lim, { size: 'full', angle: 'eye', fov: 60 }), frameShot(lim, { size: 'medium', fov: 52 }), dur(12));
  return w;
}
function s14() { // 37–39.6 counter completes, sunrise, a boat on the horizon
  const w = base('dawn'); const r = raft(w); const tl = tally(r, { t0: 0, t1: 1.2 });
  const sunDisc = mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe2a8' }), [-30, 6, -90]); w.scene.add(sunDisc);
  const boat = new THREE.Group(); boat.add(box(3, 0.7, 1.2, '#2c5f8a', [0, 0.3, 0]), box(0.9, 0.8, 0.8, '#e0d6c0', [-0.5, 1.0, 0])); w.scene.add(boat);
  const lim = onRaft(w, lockedCard(w, 'WORKER', [0, RAFT_TOP, 0], { pose: 'stand', expr: 'worried' }));
  actTrack(lim, [{ t: 0, pose: 'stand', expr: 'worried' }, { t: 1.5, pose: 'point', expr: 'surprised' }]);
  w.onUpdate((t) => { tl(t); boat.position.set(22 - 2 * t, seaY(22, -30, t), -30); });
  w.cameraFn = cam(frameShot(lim, { size: 'medium', yaw: -0.4, fov: 52 }), frameShot(lim, { size: 'medium', yaw: 0.35, fov: 52 }), dur(13));
  return w;
}
function s15() { // 39.6–42.5 fishermen, he walks ashore and cheers
  const w = base('gold');
  const sand = box(40, 0.3, 14, '#d9c08a', [0, -0.13, -8]); w.scene.add(sand);
  const hull = box(3, 0.6, 1.3, '#9a5a2e', [-2.4, 0.25, -0.3]); w.scene.add(hull);
  const dr = lockedCard(w, 'DRIVER', [-2.7, 0.55, -0.3], { pose: 'wave', expr: 'happy' });
  const fr = lockedCard(w, 'FRIEND', [-1.9, 0.55, -0.2], { pose: 'cheer', expr: 'delighted' });
  const lim = lockedCard(w, 'WORKER', [-1.0, 0, 0.6], { pose: 'walk', expr: 'neutral' });
  walkSegment(lim, { from: [-1.0, 0, 0.6], to: [1.4, 0, 0.6], start: 0.3, end: 1.8, expr: 'neutral', cycles: 1.4 });
  const o = lim.update.bind(lim); lim.update = (t) => { o(t); if (t >= 1.8) lim.set('cheer', 'delighted'); };
  particles(w, { origin: [1.4, 0.05, 0.6], count: 30, mode: 'dust', color: '#e6d3a3', start: 1.8, end: 2.8, spread: 0.8, height: 0.6, life: 0.8, size: 0.05, seed: 61 });
  const cards = [dr, fr, lim];
  w.cameraFn = cam(frameShot(cards, { size: 'full', yaw: 0.15, fov: 58 }), frameShot(cards, { size: 'wide', yaw: -0.1, fov: 64, angle: 'eye' }), dur(14));
  return w;
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15];
export default film({ words: WORDS, shots: BUILD.map((build, i) => ({ from: B[i], to: B[i + 1], build })) });
