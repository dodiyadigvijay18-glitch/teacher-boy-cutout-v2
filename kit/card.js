// Character cards (STYLE_SPEC §4): one flat card per character, drawn with Canvas2D into a 512×1024 texture
// per (character, pose, expression, marks), lit like a rounded object through a puffy normal map made from
// the card's own alpha, alpha-tested shadows, turning about Y only to face the camera.
import * as THREE from 'three';
import { contactShadow } from './geom.js';
import { PALETTE } from './palette.js';
import { LIT, litCardMaterial, look, shadeCard } from './light.js';

import { CARD_W, CARD_H, CARD_M, R, CY, HANDS, GRIPS, drawCard } from './card-art.js';
export * from './card-art.js';
const INK = PALETTE.ink;

// ---------------------------------------------------------------- puffy normal map from alpha
function normalFromAlpha(alpha, w, h, radius = LIT.card.dome, strength = LIT.card.domeK) {
  // two-pass chamfer distance to the nearest transparent pixel
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = alpha[i] > 127 ? INF : 0;
  const A = 1, B = 1.4142;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!d[i]) continue; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + A);
    if (y > 0) { v = Math.min(v, d[i - w] + A); if (x > 0) v = Math.min(v, d[i - w - 1] + B); if (x < w - 1) v = Math.min(v, d[i - w + 1] + B); }
    if (x === 0 || y === 0 || x === w - 1) v = Math.min(v, 1);
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!d[i]) continue; let v = d[i];
    if (x < w - 1) v = Math.min(v, d[i + 1] + A);
    if (y < h - 1) { v = Math.min(v, d[i + w] + A); if (x < w - 1) v = Math.min(v, d[i + w + 1] + B); if (x > 0) v = Math.min(v, d[i + w - 1] + B); }
    d[i] = v;
  }
  // rounded profile: a quarter circle of `radius` px (part 3: radius ≥ a body's half-width, so the whole card is a dome)
  const hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const t = Math.min(d[i], radius) / radius; hgt[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * radius; }
  // part 3: smooth the height field (three box passes ≈ a gaussian) so the chamfer distance's star creases vanish
  const tmp = new Float32Array(w * h), br = 7;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let acc = 0; const r0 = y * w;
      for (let x = -br; x <= br; x++) acc += hgt[r0 + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { tmp[r0 + x] = acc / (2 * br + 1); acc += hgt[r0 + Math.min(w - 1, x + br + 1)] - hgt[r0 + Math.max(0, x - br)]; } }
    for (let x = 0; x < w; x++) { let acc = 0;
      for (let y = -br; y <= br; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { hgt[y * w + x] = acc / (2 * br + 1); acc += tmp[Math.min(h - 1, y + br + 1) * w + x] - tmp[Math.max(0, y - br) * w + x]; } }
  }
  for (let i = 0; i < w * h; i++) if (alpha[i] <= 127) hgt[i] = 0;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const hx = hgt[y * w + Math.min(w - 1, x + 1)] - hgt[y * w + Math.max(0, x - 1)];
    const hy = hgt[Math.min(h - 1, y + 1) * w + x] - hgt[Math.max(0, y - 1) * w + x];
    // tangent space: +x right, +y up (canvas y is down)
    let nx = -hx * 0.5 * strength, ny = hy * 0.5 * strength, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    out[i * 4] = (nx * 0.5 + 0.5) * 255; out[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; out[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; out[i * 4 + 3] = 255;
  }
  return out;
}

// ---------------------------------------------------------------- textures (cached)
const texCache = new Map();
export function cardTextures(cfg, pose, expr, marks = {}) {
  const key = `${cfg.id}|${pose}|${expr}|${marks.soot ? 1 : 0}${marks.singed ? 1 : 0}|${marks.turn ?? cfg.turn ?? 0.4}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = CARD_W; c.height = CARD_H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  drawCard(ctx, cfg, pose, expr, marks);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const img = ctx.getImageData(0, 0, CARD_W, CARD_H).data, alpha = new Uint8Array(CARD_W * CARD_H);
  for (let i = 0; i < alpha.length; i++) alpha[i] = img[i * 4 + 3];
  const nc = document.createElement('canvas'); nc.width = CARD_W; nc.height = CARD_H;
  nc.getContext('2d').putImageData(new ImageData(normalFromAlpha(alpha, CARD_W, CARD_H), CARD_W, CARD_H), 0, 0);
  const normalMap = new THREE.CanvasTexture(nc); normalMap.colorSpace = THREE.NoColorSpace;
  const v = { map, normalMap };
  texCache.set(key, v);
  return v;
}

// ---------------------------------------------------------------- fists (drawn hands closing over a held prop)
let fistGeo = null, fistMat = null;
function fistMesh() {
  if (!fistGeo) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); x.beginPath(); x.ellipse(32, 32, 28, 24, 0, 0, Math.PI * 2); x.fillStyle = INK; x.fill();      // an ink fist, like the limbs
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    fistGeo = new THREE.PlaneGeometry(0.055, 0.055);
    fistMat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, emissive: new THREE.Color().setRGB(0.35, 0.35, 0.35), emissiveMap: map });
  }
  const m = new THREE.Mesh(fistGeo, fistMat); m.name = 'fist'; m.castShadow = true; return m;
}

// ---------------------------------------------------------------- the card object
const _v = new THREE.Vector3();
const phaseOf = (name) => { let h = 2166136261; for (const ch of String(name)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return (h / 4294967296) * 6; };
export class Card {
  /** cfg: { id, body, pattern[], tie, hat, hatColor, hair, turn }. */
  constructor(cfg, { pose = 'stand', expr = 'neutral', marks = {}, name, contact = true } = {}) {
    this.cfg = cfg; this.name = name || cfg.id;
    this.group = new THREE.Group();
    this.pivot = new THREE.Group(); this.group.add(this.pivot);
    const geo = new THREE.PlaneGeometry(CARD_M / 2, CARD_M).translate(0, CARD_M / 2, 0);
    this.lit = look() === 'lit';
    this.mat = this.lit ? litCardMaterial()
      : new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.FrontSide, shadowSide: THREE.DoubleSide, emissive: new THREE.Color().setRGB(0.35, 0.35, 0.35), normalScale: new THREE.Vector2(1, 1) });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.depthMat = new THREE.MeshDepthMaterial({ alphaTest: 0.5 });
    if (this.lit) {
      // lit look: the card takes cast shadows (a sign's shadow across a face); a hidden proxy turned to face the sun casts
      // the card's own shadow, the whole figure laid on the ground away from the sun (shadeCard turns it every frame)
      this.mesh.castShadow = false; this.mesh.receiveShadow = true;
      // three.js copies map, alphaTest and side from this material onto the depth material in the shadow pass, so it
      // carries the card's picture, the alpha cut and both sides (never drawn on screen: no colour, no depth)
      this.proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, alphaTest: 0.5, side: THREE.DoubleSide });
      this.proxy = new THREE.Mesh(geo, this.proxyMat);
      this.proxy.castShadow = true; this.proxy.customDepthMaterial = this.depthMat; this.proxy.name = 'card-shadow';
      this.pivot.add(this.proxy);
      // part 3: a soft dark patch where the feet meet the ground (the cheap stand-in for ambient occlusion)
      if (contact) { this.contact = contactShadow(LIT.card.contactW, LIT.card.contactD, { strength: LIT.card.contactK }); this.group.add(this.contact); }
    } else {
      // flat look: paper people cast shadows but never take them
      this.mesh.castShadow = true; this.mesh.receiveShadow = false;
      this.mesh.customDepthMaterial = this.depthMat;
    }
    this.pivot.add(this.mesh);
    this.motion = { rock: 0.025, rockHz: 0.9, bob: 0.015, bobHz: 1.8, lean: 0, hop: null, phase: phaseOf(this.name) };   // seeded from the name: every worker page draws the same motion
    this.timeline = [];              // [{ t, pose, expr, marks }] swaps, no in-betweens
    this.set(pose, expr, marks);
  }
  set(pose, expr, marks = this.marks || {}) {
    if (pose === this.pose && expr === this.expr && marks === this.marks) return this;
    this.pose = pose; this.expr = expr; this.marks = marks;
    const { map, normalMap } = cardTextures(this.cfg, pose, expr, marks);
    if (this.lit) { this.mat.uniforms.map.value = map; this.mat.uniforms.normalMap.value = normalMap; } else { this.mat.map = map; this.mat.emissiveMap = map; this.mat.normalMap = normalMap; }
    this.depthMat.map = map; if (this.proxyMat) { this.proxyMat.map = map; this.proxyMat.needsUpdate = true; }
    this.mat.needsUpdate = true; this.depthMat.needsUpdate = true;
    return this;
  }
  at(x, y, z) { this.group.position.set(x, y, z); return this; }
  /**
   * Put a prop in the card's hands (fix round): the prop turns with the card, sits just in front of it, and drawn
   * fists close over its grip so it never floats. Props are built with their origin at the grip and their long axis
   * along +y. How the hands take it follows the pose:
   *  - two-hand poses (push, pushL): the grip sits in the rear hand and the prop aims through the front hand (a pole);
   *  - hold: the grip sits between both hands at the chest (a bucket handle, a note, a box);
   *  - every other pose: the grip sits in the prop hand (`side`, default R), tilted away from the head for lift.
   * Options: `hand` (pose name, default the card's pose, or [x, y] card metres), `z` (m in front of the card),
   * `scale`, `rot` (added after the aim), `side` ('L' | 'R'), `fists` (false to draw none).
   */
  hold(obj, { hand = this.pose, z = 0.06, scale = 1, rot = [0, 0, 0], side = 'R', fists = true } = {}) {
    let at, aim = 0, hands = [];
    if (Array.isArray(hand)) { at = hand; hands = [hand]; }
    else {
      const g = GRIPS[hand] || GRIPS.hold;
      if (hand === 'push' || hand === 'pushL') {
        const [rear, front] = hand === 'push' ? [g.L, g.R] : [g.R, g.L];
        at = rear; aim = Math.atan2(-(front[0] - rear[0]), front[1] - rear[1]); hands = [rear, front];
      } else if (hand === 'hold') { at = HANDS.hold; hands = [g.L, g.R]; }
      else { at = g[side]; hands = [at]; if (hand === 'lift') aim = side === 'R' ? -0.45 : 0.45; }
    }
    obj.position.set(at[0], at[1], z); obj.scale.setScalar(scale); obj.rotation.set(rot[0], rot[1], rot[2] + aim);
    // a prop may name where hands close on it (userData.grips, prop-local metres): a note by its two edges
    if (obj.userData.grips) { obj.updateMatrix(); hands = obj.userData.grips.map(([gx, gy]) => { const v = new THREE.Vector3(gx, gy, 0).applyMatrix4(obj.matrix); return [v.x, v.y]; }); }
    if (this.held) this.pivot.remove(this.held);
    if (this.fists) for (const f of this.fists) this.pivot.remove(f);
    this.held = obj; this.pivot.add(obj);
    this.fists = fists ? hands.map(([x, y]) => { const f = fistMesh(); f.position.set(x, y, z + (obj.userData.grips ? 0.01 : 0.075 * scale)); this.pivot.add(f); return f; }) : [];
    return this;
  }
  /** Drop what the card holds (the prop stays where it is in the world: a falling glass, a dropped note). */
  release() {
    if (!this.held) return null;
    const o = this.held; o.updateMatrixWorld(); const m = o.matrixWorld.clone();
    this.pivot.remove(o); for (const f of this.fists || []) this.pivot.remove(f);
    this.held = null; this.fists = [];
    m.decompose(o.position, o.quaternion, o.scale);
    return o;
  }
  /** Face swaps on a timeline: list of { t, pose?, expr?, marks? }. */
  swaps(list) { this.timeline = list.slice().sort((a, b) => a.t - b.t); return this; }
  update(t) {
    let cur = null; for (const k of this.timeline) if (k.t <= t) cur = k;
    if (cur) this.set(cur.pose ?? this.pose, cur.expr ?? this.expr, cur.marks ?? this.marks);
    const m = this.motion, ph = m.phase;
    this.pivot.rotation.z = m.lean + m.rock * Math.sin((t * m.rockHz + ph) * Math.PI * 2);
    let y = m.bob * (0.5 + 0.5 * Math.sin((t * m.bobHz + ph) * Math.PI * 2));
    if (m.hop) { const u = ((t - m.hop.t0) % m.hop.every) / m.hop.dur; if (t >= m.hop.t0 && u >= 0 && u <= 1) y += m.hop.h * 4 * u * (1 - u); }
    this.pivot.position.y = y;
  }
  /** Turn about Y only, toward the camera. */
  face(camera) {
    camera.getWorldPosition(_v);
    const p = this.group.position;
    // fix round 3: a lens more than 14° above the head leans the card back (from the feet) so its face turns up to it, so high and top
    // angles show a whole person, not a squashed sliver
    const hy = p.y + CARD_M * 0.77, el = Math.atan2(_v.y - hy, Math.hypot(_v.x - p.x, _v.z - p.z));
    const tilt = Math.max(0, el - 0.25);
    this.group.rotation.set(-tilt, Math.atan2(_v.x - p.x, _v.z - p.z), 0, 'YXZ');     // lean back: the face turns up to the lens
  }
  /**
   * Fix round 4: paper people read white from any side. A card turned away from the sun (seen through a windshield,
   * from a POV, against the light) or lit by the moon glows up to match a sunlit one, so no face goes grey; indoor cards
   * keep a higher floor under the lamp.
   */
  /** Per-frame light: the lit look shades the card from the sun; the flat look lifts it with emissive paper white. */
  light(sun, grade = 'exterior') {
    if (this.lit) { shadeCard(this, sun?.userData?.dir, sun?.color, grade, sun?.shadow?.camera); return; }
    if (!sun) { this.mat.emissive.setScalar(0.6); return; }
    this.paperLight(sun.userData.dir, grade);
  }
  paperLight(sunDir, grade = 'exterior') {
    const yaw = this.group.rotation.y, lit = Math.max(0, Math.sin(yaw) * sunDir.x + Math.cos(yaw) * sunDir.z);
    // indoors the warm lamp pool must not turn a red cap orange or a white face peach: a higher floor keeps paper colours
    const base = grade === 'interior' ? 0.6 : 0.35;
    this.mat.emissive.setScalar(Math.min(0.85, base + 0.9 * Math.max(0, 0.42 - lit) + (grade === 'night' ? 0.2 : 0)));
  }
  headCenter(v = new THREE.Vector3()) { return v.copy(this.group.position).add(new THREE.Vector3(0, CARD_M * (1 - CY / CARD_H) + this.pivot.position.y, 0)); }
  headRadius() { return CARD_M * (R / CARD_H); }
}
