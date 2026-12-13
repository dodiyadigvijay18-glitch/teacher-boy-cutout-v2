import * as THREE from 'three';

const mat = (color, roughness = 0.68, metalness = 0.08, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function box(parent, x, y, z, sx, sy, sz, color, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    mat(color, opts.roughness ?? 0.68, opts.metalness ?? 0.08, opts.extra)
  );
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.recv ?? true;
  parent.add(m);
  return m;
}

export function cyl(parent, x, y, z, rt, rb, h, color, seg = 14, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, seg),
    mat(color, opts.roughness ?? 0.62, opts.metalness ?? 0.12, opts.extra)
  );
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.recv ?? true;
  parent.add(m);
  return m;
}

// Deterministic ocean wave height at (x, z, t)
export function waveHeight(x, z, t, amp = 0.14) {
  return (
    amp * Math.sin(x * 0.42 + t * 1.9) * 0.6 +
    amp * Math.cos(z * 0.35 - t * 1.45) * 0.4 +
    amp * 0.25 * Math.sin((x + z) * 0.75 + t * 2.6)
  );
}

export function makeOcean(world, { color = '#125e8a', amp = 0.14, size = 220, seg = 76 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const baseY = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) baseY[i] = pos.getY(i);
  const ocean = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.28,
      metalness: 0.22,
      flatShading: true,
    })
  );
  ocean.receiveShadow = true;
  world.scene.add(ocean);

  world.onUpdate((t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, baseY[i] + waveHeight(x, z, t, amp));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return ocean;
}

export function makeWoodenRaft(world, { hasCanopy = false, hasJug = true, jugTilted = false, hasTin = true, hasFlashlight = true } = {}) {
  const g = new THREE.Group();
  // Cross-beams underneath
  for (const z of [-0.95, 0, 0.95]) box(g, 0, 0.04, z, 2.55, 0.1, 0.16, '#5c3d24');
  // 7 weathered deck planks
  const plankColors = ['#8c6239', '#7d5631', '#966b41', '#825a34'];
  for (let i = 0; i < 7; i++) {
    const z = -1.08 + i * 0.36;
    box(g, 0, 0.13, z, 2.5, 0.08, 0.31, plankColors[i % plankColors.length]);
  }
  // Perimeter rail / rope lashing
  for (const s of [-1.22, 1.22]) box(g, s, 0.2, 0, 0.09, 0.09, 2.5, '#6b492b');
  for (const s of [-1.22, 1.22]) box(g, 0, 0.2, s, 2.5, 0.09, 0.09, '#6b492b');

  // Coiled hemp rope
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18), mat('#c2a16b', 0.85, 0));
  rope.rotation.x = Math.PI / 2;
  rope.position.set(-0.82, 0.21, 0.72);
  g.add(rope);

  let jug = null;
  if (hasJug) {
    jug = new THREE.Group();
    cyl(jug, 0, 0.22, 0, 0.16, 0.18, 0.42, '#c88c48', 14, { roughness: 0.45 });
    cyl(jug, 0, 0.46, 0, 0.06, 0.12, 0.1, '#b57b3b', 12);
    cyl(jug, 0, 0.53, 0, 0.07, 0.07, 0.05, '#422c19', 10);
    jug.position.set(0.75, jugTilted ? 0.32 : 0.17, 0.65);
    if (jugTilted) jug.rotation.z = 1.28;
    g.add(jug);
  }

  if (hasTin) {
    box(g, -0.58, 0.25, -0.62, 0.34, 0.18, 0.26, '#b8b2a6', { metalness: 0.55, roughness: 0.38 });
    box(g, -0.58, 0.35, -0.62, 0.35, 0.03, 0.27, '#c44633', { metalness: 0.4 });
  }

  if (hasFlashlight) {
    cyl(g, -0.18, 0.21, 0.75, 0.045, 0.04, 0.24, '#3a424d', 12, { rz: Math.PI / 2, ry: 0.4, metalness: 0.6 });
    cyl(g, -0.06, 0.21, 0.7, 0.06, 0.048, 0.06, '#d9b543', 12, { rz: Math.PI / 2, ry: 0.4, metalness: 0.7 });
  }

  if (hasCanopy) {
    for (const [px, pz] of [[-1.08, -1.08], [1.08, -1.08], [-1.08, 1.08], [1.08, 1.08]]) {
      cyl(g, px, 0.92, pz, 0.035, 0.04, 1.55, '#694a2d', 8);
    }
    const tarp = box(g, 0, 1.68, 0, 2.35, 0.05, 2.35, '#d6c8a8', { roughness: 0.9 });
    tarp.rotation.z = 0.06;
  }

  world.scene.add(g);
  return { group: g, jug };
}

export function makeCargoShip(world) {
  const ship = new THREE.Group();
  // Main hull
  box(ship, 0, 1.3, 0, 18, 2.8, 4.4, '#2d333b', { roughness: 0.55, metalness: 0.25 });
  // Lower red waterline hull
  box(ship, 0, 0.1, 0, 17.6, 1.2, 4.2, '#8c2d23', { roughness: 0.55 });
  // Bow wedge
  box(ship, 9.6, 1.4, 0, 2.8, 2.7, 2.6, '#2d333b', { ry: Math.PI / 4 });
  // Deck planking
  box(ship, 0, 2.75, 0, 17.5, 0.14, 4.2, '#8f6c47');
  // Bridge superstructure
  box(ship, -1.2, 4.1, 0, 4.2, 2.6, 3.6, '#ece8de');
  box(ship, -1.0, 5.7, 0, 3.2, 1.2, 3.1, '#f4f0e6');
  // Bridge windows
  box(ship, 0.62, 5.8, 0, 0.08, 0.45, 2.6, '#1f3242', { metalness: 0.5 });
  // Smokestack
  cyl(ship, -2.5, 6.2, 0, 0.55, 0.65, 2.6, '#252930', 14);
  cyl(ship, -2.5, 7.1, 0, 0.57, 0.57, 0.55, '#b83428', 14);
  // Masts
  cyl(ship, 4.5, 5.4, 0, 0.09, 0.14, 5.4, '#4b4137', 10);
  cyl(ship, -6.2, 4.9, 0, 0.09, 0.14, 4.4, '#4b4137', 10);
  // Cargo crates
  box(ship, 3.2, 3.2, -0.7, 1.4, 0.9, 1.1, '#a67a44');
  box(ship, 5.1, 3.15, 0.6, 1.2, 0.8, 1.2, '#7d5a34');
  world.scene.add(ship);
  return ship;
}

export function makeTorpedo(world) {
  const g = new THREE.Group();
  cyl(g, 0, 0, 0, 0.16, 0.16, 1.6, '#39424a', 12, { rx: Math.PI / 2, metalness: 0.7, roughness: 0.3 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat('#b83c2e', 0.35, 0.6));
  nose.position.z = 0.8;
  g.add(nose);
  // Foam wake trail
  box(g, 0, 0.02, -2.8, 0.32, 0.04, 4.8, '#e8f6ff', { roughness: 0.9, extra: { transparent: true, opacity: 0.72 } });
  world.scene.add(g);
  return g;
}

export function makeShark(world) {
  const shark = new THREE.Group();
  // Torpedo-shaped body
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 12), mat('#4b5d6e', 0.42, 0.15));
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  shark.add(body);
  // Dorsal fin
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 4), mat('#3d4c5c', 0.45));
  dorsal.position.set(0, 0.36, -0.05);
  dorsal.rotation.x = -0.35;
  shark.add(dorsal);
  // Tail fin
  const tail = new THREE.Group();
  tail.position.set(0, 0, -0.95);
  const tFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.42), mat('#3d4c5c', 0.45));
  tFin.position.z = -0.18;
  tail.add(tFin);
  shark.add(tail);
  // Pectoral fins
  for (const s of [-1, 1]) {
    const pFin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.25), mat('#4b5d6e', 0.45));
    pFin.position.set(s * 0.32, -0.08, 0.15);
    pFin.rotation.z = s * -0.25;
    shark.add(pFin);
  }
  world.scene.add(shark);
  return { shark, tail };
}

export function makePatrolPlane(world) {
  const plane = new THREE.Group();
  // Fuselage
  cyl(plane, 0, 0, 0, 0.36, 0.22, 4.4, '#aeb7bf', 14, { rx: Math.PI / 2, metalness: 0.45, roughness: 0.38 });
  // Wings
  box(plane, 0, 0.18, 0.3, 6.8, 0.12, 1.15, '#c2cbd4', { metalness: 0.4 });
  // Twin engines + spinning props
  const props = [];
  for (const s of [-1.45, 1.45]) {
    cyl(plane, s, 0.12, 0.72, 0.18, 0.18, 0.75, '#4c545c', 10, { rx: Math.PI / 2, metalness: 0.6 });
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.03), mat('#24272b', 0.4, 0.5));
    p.position.set(s, 0.12, 1.12);
    plane.add(p);
    props.push(p);
  }
  // Tail
  box(plane, 0, 0.45, -1.9, 0.1, 0.85, 0.7, '#99a3ad');
  box(plane, 0, 0.1, -1.95, 2.1, 0.08, 0.6, '#b5bec7');
  world.scene.add(plane);
  return { plane, props };
}

export function makeFishingBoat(world) {
  const boat = new THREE.Group();
  // Colorful Brazilian wooden hull
  box(boat, 0, 0.48, 0, 2.4, 1.1, 6.2, '#2b6cb0', { roughness: 0.6 });
  box(boat, 0, 1.06, 0, 2.5, 0.14, 6.3, '#e8b931');
  box(boat, 0, 0.12, 0, 2.2, 0.45, 5.9, '#b83b2c');
  // Cabin
  box(boat, 0, 1.78, -1.1, 1.75, 1.3, 1.9, '#f2eee4');
  box(boat, 0, 2.48, -1.1, 1.9, 0.12, 2.1, '#2d7a5e');
  box(boat, 0, 1.85, -0.13, 1.35, 0.55, 0.06, '#23394a');
  // Mast
  cyl(boat, 0, 2.6, 0.8, 0.06, 0.08, 3.2, '#69482c', 8);
  world.scene.add(boat);
  return boat;
}

export function makeBrazilShore(world) {
  const shore = new THREE.Group();
  // Sloping sandy beach
  const beach = box(shore, 0, 0.12, -2.5, 34, 0.7, 14, '#e6cc93', { roughness: 0.92, metalness: 0 });
  beach.rotation.x = 0.05;
  // Wooden pier extending into water
  box(shore, -3.2, 0.42, 4.5, 2.1, 0.14, 7.5, '#7c5633');
  for (const z of [1.5, 4.2, 7.0]) {
    for (const x of [-4.05, -2.35]) cyl(shore, x, 0.0, z, 0.1, 0.1, 1.1, '#543820', 8);
  }
  // Palm trees
  const palmSpots = [[-6.5, -4.5, 0.15], [4.2, -3.8, -0.18], [7.5, -6.2, 0.1], [-2.5, -7.2, -0.08]];
  for (const [px, pz, tilt] of palmSpots) {
    const tree = new THREE.Group();
    tree.position.set(px, 0.35, pz);
    cyl(tree, 0, 2.1, 0, 0.16, 0.25, 4.2, '#735135', 10, { rz: tilt });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const frond = box(tree, Math.cos(a) * 0.95 - tilt * 1.6, 4.1, Math.sin(a) * 0.95, 1.9, 0.07, 0.48, '#387d3c', {
        ry: -a,
        rz: -0.25,
      });
      frond.castShadow = true;
    }
    shore.add(tree);
  }
  world.scene.add(shore);
  return shore;
}
