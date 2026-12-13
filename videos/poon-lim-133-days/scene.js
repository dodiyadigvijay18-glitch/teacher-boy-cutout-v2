import * as THREE from 'three';
import { World, film, captions, makeSky, makeClouds, addDaylight, fitSun } from 'cutout';
import { lockedCard } from '/kit/locked-card.js';
import { walkSegment, actTrack } from '/kit/performance-v2.js';
import { particles, cameraWithImpact } from '/kit/cinematic-v2.js';
import words from './words.js';
import {
  box,
  cyl,
  waveHeight,
  makeOcean,
  makeWoodenRaft,
  makeCargoShip,
  makeTorpedo,
  makeShark,
  makePatrolPlane,
  makeFishingBoat,
  makeBrazilShore,
} from './props.js';

function oceanWorld({
  zenith = '#1264a3',
  horizon = '#9ed8f5',
  oceanColor = '#125e8a',
  sun = 3.2,
  hemi = 0.75,
  sunColor = '#fff4dc',
  sunDir = [-0.45, 0.75, 0.5],
  amp = 0.14,
  grade = 'exterior',
  clouds = true,
} = {}) {
  const w = new World({ grade });
  w.scene.add(makeSky({ zenith, horizon }));
  if (clouds) w.scene.add(makeClouds([[-18, 22, -45, 1.4], [22, 26, -55, 1.8], [-6, 19, -35, 1.1]]));
  const { sun: s } = addDaylight(w.scene, { sun, hemi, dir: sunDir, color: sunColor });
  w.sun = s;
  fitSun(s, [0, 0], 18);
  makeOcean(w, { color: oceanColor, amp });
  return w;
}

function bob(obj, x, z, t, amp = 0.14, baseY = 0) {
  obj.position.y = baseY + waveHeight(x, z, t, amp);
  obj.rotation.z = 0.055 * Math.sin(t * 1.7 + x);
  obj.rotation.x = 0.045 * Math.cos(t * 1.4 + z);
}

// Shot 1 (0.0 - 4.9s): Vast Atlantic Ocean, tiny 8x8 wooden raft, Poon Lim alone
function shot1() {
  const w = oceanWorld({ zenith: '#146cb0', horizon: '#b8e4fa', amp: 0.15 });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, hasTin: true });
  const poon = lockedCard(w, 'BLUE', [0, 0.17, 0], { pose: 'stand', expr: 'worried' });
  actTrack(poon, [
    { t: 0, pose: 'stand', expr: 'worried' },
    { t: 1.8, pose: 'shrug', expr: 'worried' },
    { t: 3.4, pose: 'lean', expr: 'neutral' },
  ]);
  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.15, 0);
    poon.at(0, raft.position.y + 0.17, 0);
  });
  particles(w, { origin: [0, 0.2, 0], count: 28, color: '#e6f7ff', size: 0.03, spread: 2.2, height: 0.5, life: 1.1, mode: 'dust' });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [1.6, 1.5, 3.6], look: [0, 0.9, 0], fov: 50 },
    { t: 4.9, pos: [6.5, 6.8, 12.5], look: [0, 0.6, 0], fov: 66 },
  ]);
  return w;
}

// Shot 2 (4.9 - 10.8s): 1942 SS Benlomond torpedoed in the Atlantic
function shot2() {
  const w = oceanWorld({ zenith: '#3c5c78', horizon: '#a4b7c7', oceanColor: '#134a6b', sun: 2.6, amp: 0.16, clouds: true });
  const ship = makeCargoShip(w);
  const torpedo = makeTorpedo(w);
  const poon = lockedCard(w, 'BLUE', [3.2, 2.82, 1.2], { pose: 'stand', expr: 'neutral' });
  const cap = lockedCard(w, 'CAPTAIN', [-0.6, 5.42, 0.9], { pose: 'point', expr: 'neutral' });
  const off = lockedCard(w, 'OFFICER', [1.1, 2.82, -1.0], { pose: 'stand', expr: 'neutral' });

  actTrack(poon, [
    { t: 0, pose: 'stand', expr: 'neutral' },
    { t: 4.4, pose: 'stunned', expr: 'surprised' },
    { t: 5.0, pose: 'run', expr: 'shout' },
  ]);
  actTrack(cap, [
    { t: 0, pose: 'point', expr: 'neutral' },
    { t: 4.5, pose: 'raise', expr: 'shout' },
  ]);
  actTrack(off, [
    { t: 0, pose: 'stand', expr: 'neutral' },
    { t: 4.5, pose: 'stunned', expr: 'surprised' },
  ]);

  const hitT = 4.6; // 9.5s global ("torpedo")
  w.onUpdate((t) => {
    const list = t > hitT ? Math.min(0.28, (t - hitT) * 0.22) : 0;
    const sink = t > hitT ? (t - hitT) * 0.65 : 0;
    ship.position.y = -sink + 0.08 * Math.sin(t * 1.3);
    ship.rotation.z = -list;
    ship.rotation.x = list * 0.45;
    poon.at(3.2, ship.position.y + 2.82, 1.2);
    cap.at(-0.6, ship.position.y + 5.42, 0.9);
    off.at(1.1, ship.position.y + 2.82, -1.0);

    if (t < hitT) {
      const u = t / hitT;
      torpedo.visible = true;
      torpedo.position.set(1.5, 0.12, 18 * (1 - u) + 2.2 * u);
      torpedo.rotation.y = Math.PI;
    } else {
      torpedo.visible = false;
    }
  });

  particles(w, { origin: [1.5, 1.6, 2.2], count: 90, color: '#ff9433', size: 0.16, spread: 2.8, height: 4.5, life: 1.1, start: hitT, end: 5.9, mode: 'spark' });
  particles(w, { origin: [1.5, 2.2, 2.2], count: 60, color: '#454a52', size: 0.28, spread: 2.4, height: 5.5, life: 1.4, start: hitT, end: 5.9, mode: 'dust' });

  w.cameraFn = cameraWithImpact(
    [
      { t: 0, pos: [8.5, 4.2, 16.5], look: [0.5, 2.5, 0], fov: 56 },
      { t: 4.5, pos: [6.8, 3.8, 13.8], look: [1.0, 2.2, 1.0], fov: 54 },
      { t: 5.9, pos: [9.5, 5.2, 15.5], look: [0.5, 1.4, 0], fov: 60 },
    ],
    { impacts: [{ t: hitT, strength: 0.045, duration: 0.45 }] }
  );
  return w;
}

// Shot 3 (10.8 - 15.75s): Sole survivor climbs onto the 8x8 wooden raft
function shot3() {
  const w = oceanWorld({ zenith: '#29577d', horizon: '#d4b48c', oceanColor: '#124e73', sun: 2.8, sunColor: '#ffe0b2', amp: 0.14 });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, hasTin: true });
  // Distant sinking ship silhouette
  const stern = box(w.scene, -16, 1.2, -26, 5.5, 3.5, 3.8, '#282d33', { rz: 0.48 });
  const poon = lockedCard(w, 'BLUE', [-1.8, -0.35, 0.3], { pose: 'push', expr: 'worried' });
  walkSegment(poon, { from: [-1.4, 0.05, 0.3], to: [0.0, 0.17, 0], start: 0.4, end: 2.6, expr: 'worried', cycles: 1.5 });
  actTrack(poon, [
    { t: 0, pose: 'push', expr: 'worried' },
    { t: 2.7, pose: 'stunned', expr: 'surprised' },
    { t: 3.8, pose: 'stand', expr: 'worried' },
  ]);
  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.14, 0);
    stern.position.y = 1.2 - t * 0.28;
    if (t >= 2.6) poon.at(0, raft.position.y + 0.17, 0);
  });
  particles(w, { origin: [-16, 2.8, -26], count: 40, color: '#474c52', size: 0.32, spread: 2.2, height: 4.2, life: 1.6, mode: 'dust' });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [2.6, 1.15, 4.4], look: [-0.2, 0.7, -0.5], fov: 52 },
    { t: 4.95, pos: [1.5, 1.25, 3.2], look: [0, 0.85, 0], fov: 48 },
  ]);
  return w;
}

// Shot 4 (15.75 - 20.25s): Supplies run out, Poon Lim refuses to give up
function shot4() {
  const w = oceanWorld({ zenith: '#1a75bd', horizon: '#d9effc', sun: 3.8, sunColor: '#fff8e3', amp: 0.1 });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, jugTilted: true, hasTin: true, hasFlashlight: true });
  const poon = lockedCard(w, 'BLUE', [0, 0.17, -0.15], { pose: 'shrug', expr: 'worried' });
  actTrack(poon, [
    { t: 0, pose: 'shrug', expr: 'worried' },
    { t: 1.6, pose: 'lean', expr: 'worried' },
    { t: 2.8, pose: 'raise', expr: 'angry' },
    { t: 3.8, pose: 'point', expr: 'angry' },
  ]);
  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.1, 0);
    poon.at(0, raft.position.y + 0.17, -0.15);
  });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [1.4, 1.3, 2.5], look: [0, 0.75, 0], fov: 46 },
    { t: 4.5, pos: [-1.1, 1.25, 2.2], look: [0, 0.95, -0.1], fov: 42 },
  ]);
  return w;
}

// Shot 5 (20.25 - 24.5s): Flashlight wire fishhook + catching rainwater in storm
function shot5() {
  const w = oceanWorld({ zenith: '#1c2b3d', horizon: '#5a6d82', oceanColor: '#103c59', sun: 1.9, hemi: 0.85, sunColor: '#c2d6eb', amp: 0.18, clouds: true });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: true, hasJug: true, hasTin: false, hasFlashlight: true });
  const poon = lockedCard(w, 'BLUE', [-0.25, 0.17, 0.1], { pose: 'hold', expr: 'neutral' });
  // Fishing rod/line + silver fish
  const lineGroup = new THREE.Group();
  cyl(lineGroup, 0.55, 0.9, 0.7, 0.012, 0.012, 1.3, '#e0d6c3', 6, { rz: -0.35 });
  const fish = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), new THREE.MeshStandardMaterial({ color: '#c4d8e8', metalness: 0.75, roughness: 0.25 }));
  fish.position.set(0.85, 0.35, 0.7);
  fish.rotation.z = Math.PI / 2;
  lineGroup.add(fish);
  raft.add(lineGroup);

  actTrack(poon, [
    { t: 0, pose: 'hold', expr: 'neutral' },
    { t: 1.2, pose: 'lift', expr: 'happy' },
    { t: 2.5, pose: 'cheer', expr: 'delighted' },
  ]);

  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.18, 0);
    poon.at(-0.25, raft.position.y + 0.17, 0.1);
    fish.position.y = 0.25 + 0.55 * Math.min(1, Math.max(0, (t - 0.5) * 0.8));
  });

  particles(w, { origin: [0, 3.6, 0], count: 140, color: '#b5dcff', size: 0.04, spread: 4.2, height: 3.8, life: 0.55, mode: 'rain' });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [1.7, 1.15, 2.7], look: [0.25, 0.7, 0.3], fov: 48 },
    { t: 4.25, pos: [-1.4, 1.5, 2.9], look: [-0.1, 1.0, 0.1], fov: 50 },
  ]);
  return w;
}

// Shot 6 (24.5 - 29.5s): Small shark attacks; Poon Lim defeats it with water jug
function shot6() {
  const w = oceanWorld({ zenith: '#1367a8', horizon: '#9fd7f5', oceanColor: '#11557d', amp: 0.16 });
  const { group: raft, jug } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, hasTin: false });
  const poon = lockedCard(w, 'BLUE', [0.2, 0.17, 0.15], { pose: 'stunned', expr: 'surprised' });
  const { shark, tail } = makeShark(w);

  const hitT = 3.5; // ~28.0s global ("jug")
  actTrack(poon, [
    { t: 0, pose: 'stunned', expr: 'surprised' },
    { t: 1.4, pose: 'lift', expr: 'angry' },
    { t: 3.2, pose: 'push', expr: 'shout' },
    { t: 3.9, pose: 'thumb', expr: 'smug' },
  ]);

  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.16, 0);
    poon.at(0.2, raft.position.y + 0.17, 0.15);
    tail.rotation.y = 0.4 * Math.sin(t * 14);
    if (t < hitT) {
      const u = t / hitT;
      shark.position.set(-2.6 * (1 - u) - 1.25 * u, waveHeight(-1.4, 0.3, t, 0.16) + 0.08, 0.35);
      shark.rotation.y = Math.PI / 2;
    } else {
      const d = t - hitT;
      shark.position.set(-1.25 - d * 2.4, waveHeight(-1.4, 0.3, t, 0.16) - d * 0.45, 0.35 + d * 0.8);
      shark.rotation.y = -Math.PI / 2 - 0.3;
      shark.rotation.z = 0.35;
    }
    if (jug) {
      if (t >= 1.5 && t < hitT + 0.3) {
        const swing = Math.sin(Math.min(1, Math.max(0, (t - 2.9) / 0.6)) * Math.PI);
        jug.position.set(-0.2 - swing * 0.6, 0.95 - swing * 0.45, 0.25);
        jug.rotation.z = swing * 1.1;
      } else {
        jug.position.set(0.75, 0.17, 0.65);
        jug.rotation.z = 0;
      }
    }
  });

  particles(w, { origin: [-1.25, 0.3, 0.35], count: 70, color: '#e0f5ff', size: 0.08, spread: 1.4, height: 1.8, life: 0.75, start: hitT, end: 4.8, mode: 'spark' });
  w.cameraFn = cameraWithImpact(
    [
      { t: 0, pos: [-1.8, 1.35, 3.6], look: [-0.4, 0.75, 0.2], fov: 52 },
      { t: 3.4, pos: [-1.3, 1.2, 2.9], look: [-0.5, 0.7, 0.25], fov: 48 },
      { t: 5.0, pos: [0.8, 1.4, 3.3], look: [0.1, 0.9, 0.1], fov: 50 },
    ],
    { impacts: [{ t: hitT, strength: 0.04, duration: 0.35 }] }
  );
  return w;
}

// Shot 7 (29.5 - 33.2s): Ships and planes pass by without stopping
function shot7() {
  const w = oceanWorld({ zenith: '#2c4c78', horizon: '#f2a46d', oceanColor: '#164566', sun: 2.5, sunColor: '#ffc68a', amp: 0.14 });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, hasTin: false });
  const poon = lockedCard(w, 'BLUE', [0, 0.17, 0], { pose: 'wave', expr: 'shout' });
  // Distant passing freighter on horizon
  const freighter = box(w.scene, -24, 1.1, -38, 11, 2.2, 2.6, '#2e343b');
  box(w.scene, -24, 2.8, -38, 2.5, 1.5, 2.0, '#d9d5cc');
  const { plane, props } = makePatrolPlane(w);

  actTrack(poon, [
    { t: 0, pose: 'wave', expr: 'shout' },
    { t: 1.8, pose: 'cheer', expr: 'shout' },
    { t: 2.9, pose: 'shrug', expr: 'worried' },
  ]);

  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.14, 0);
    poon.at(0, raft.position.y + 0.17, 0);
    freighter.position.x = -24 + t * 11;
    plane.position.set(-18 + t * 14, 6.5, -10 + t * 2.5);
    plane.rotation.y = Math.PI / 2 - 0.18;
    plane.rotation.z = -0.12;
    for (const p of props) p.rotation.z = t * 45;
  });

  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [1.6, 1.1, 3.3], look: [0, 1.4, -2], fov: 56 },
    { t: 1.9, pos: [1.8, 1.2, 3.6], look: [0, 3.4, -6], fov: 62 },
    { t: 3.7, pos: [2.2, 1.5, 4.2], look: [0, 0.85, 0], fov: 52 },
  ]);
  return w;
}

// Shot 8 (33.2 - 38.9s): After 133 days, Brazilian fishermen rescue Poon Lim
function shot8() {
  const w = oceanWorld({ zenith: '#1982c4', horizon: '#bfe8f7', oceanColor: '#1b7a78', sun: 3.4, sunColor: '#fff4d6', amp: 0.1 });
  const { group: raft } = makeWoodenRaft(w, { hasCanopy: false, hasJug: true, hasTin: false });
  const boat = makeFishingBoat(w);
  const poon = lockedCard(w, 'BLUE', [0, 0.17, 0], { pose: 'wave', expr: 'delighted' });
  const f1 = lockedCard(w, 'WORKER', [0, 0, 0], { pose: 'wave', expr: 'happy' });
  const f2 = lockedCard(w, 'FRIEND', [0, 0, 0], { pose: 'cheer', expr: 'delighted' });

  actTrack(poon, [
    { t: 0, pose: 'wave', expr: 'surprised' },
    { t: 1.8, pose: 'cheer', expr: 'delighted' },
  ]);

  w.onUpdate((t) => {
    bob(raft, 0, 0, t, 0.1, 0);
    poon.at(0, raft.position.y + 0.17, 0);
    const u = Math.min(1, t / 3.8);
    const bx = 9.5 * (1 - u) + 3.2 * u;
    const bz = -4.0 * (1 - u) - 0.5 * u;
    boat.position.set(bx, waveHeight(bx, bz, t, 0.1), bz);
    boat.rotation.y = -0.35;
    f1.at(bx - 0.35, boat.position.y + 1.05, bz + 1.4);
    f2.at(bx + 0.45, boat.position.y + 1.05, bz + 0.8);
  });

  particles(w, { origin: [3.2, 0.3, -0.5], count: 35, color: '#ffffff', size: 0.05, spread: 1.6, height: 0.6, life: 0.9, mode: 'dust' });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [-2.4, 1.8, 5.2], look: [1.5, 1.0, -0.5], fov: 56 },
    { t: 5.7, pos: [-1.2, 1.5, 4.4], look: [1.2, 1.05, -0.2], fov: 50 },
  ]);
  return w;
}

// Shot 9 (38.9 - 42.5s): Poon Lim walks ashore unassisted onto Brazilian beach
function shot9() {
  const w = oceanWorld({ zenith: '#1b85c9', horizon: '#c9ecfa', oceanColor: '#1d8482', sun: 3.6, sunColor: '#fff5da', amp: 0.06 });
  makeBrazilShore(w);
  const boat = makeFishingBoat(w);
  boat.position.set(-5.6, 0.02, 5.2);
  boat.rotation.y = 0.25;

  const poon = lockedCard(w, 'BLUE', [-1.8, 0.42, 4.2], { pose: 'stand', expr: 'delighted' });
  walkSegment(poon, { from: [-1.8, 0.42, 4.2], to: [0.4, 0.48, -0.2], start: 0.15, end: 3.2, expr: 'delighted', cycles: 2.2 });

  const f1 = lockedCard(w, 'WORKER', [-2.6, 0.45, 0.5], { pose: 'cheer', expr: 'happy' });
  const f2 = lockedCard(w, 'FRIEND', [2.1, 0.48, -0.4], { pose: 'thumb', expr: 'delighted' });
  const off = lockedCard(w, 'OFFICER', [2.8, 0.48, -1.2], { pose: 'wave', expr: 'happy' });
  actTrack(f1, [{ t: 0, pose: 'cheer', expr: 'happy' }]);
  actTrack(f2, [{ t: 0, pose: 'thumb', expr: 'delighted' }]);
  actTrack(off, [{ t: 0, pose: 'wave', expr: 'happy' }]);

  particles(w, { origin: [0, 1.2, 0], count: 35, color: '#ffe8a8', size: 0.03, spread: 2.5, height: 1.8, life: 1.5, mode: 'dust' });
  w.cameraFn = cameraWithImpact([
    { t: 0, pos: [1.1, 1.35, 6.2], look: [-1.2, 1.0, 2.8], fov: 50 },
    { t: 3.6, pos: [1.8, 1.65, 4.2], look: [0.2, 1.1, -0.4], fov: 54 },
  ]);
  return w;
}

export default film({
  shots: [
    { from: 0.0, to: 4.9, build: shot1 },
    { from: 4.9, to: 10.8, build: shot2 },
    { from: 10.8, to: 15.75, build: shot3 },
    { from: 15.75, to: 20.25, build: shot4 },
    { from: 20.25, to: 24.5, build: shot5 },
    { from: 24.5, to: 29.5, build: shot6 },
    { from: 29.5, to: 33.2, build: shot7 },
    { from: 33.2, to: 38.9, build: shot8 },
    { from: 38.9, to: 42.5, build: shot9 },
  ],
  words,
  caption: captions(words),
});
