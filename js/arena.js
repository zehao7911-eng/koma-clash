import * as THREE from '../vendor/three.module.min.js';

export const BOWL_INNER_R = 2.42;
export const BOWL_LIP_R = 2.58;
export const BOWL_OUTER_R = 2.86;
export const DESK_Y = 0.0;

// Exact analytic surface height of the concave walnut bowl (shared by 3D mesh & rigid-body physics!)
export function bowlSurfaceY(r) {
  if (r <= BOWL_INNER_R) {
    return 0.14 + 0.088 * r * r;
  }
  if (r <= BOWL_LIP_R) {
    const t = (r - BOWL_INNER_R) / (BOWL_LIP_R - BOWL_INNER_R);
    return 0.655 + Math.sin(t * Math.PI) * 0.045;
  }
  return DESK_Y;
}

// Check if an angle lies inside one of the 4 Cardinal Brass Knock-Out Gates (N, E, S, W)!
export function isAngleInGate(ang) {
  // Normalize angle to [0, 2*PI)
  let a = ang % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  const gateHalfWidth = 0.34; // ~39° wide tactical brass chute on each of N/E/S/W!
  const cardinals = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5, Math.PI * 2];
  for (const c of cardinals) {
    if (Math.abs(a - c) < gateHalfWidth) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Sculptural Multi-Part 3D Spinning Top ("Koma") Factory
// ---------------------------------------------------------------------------
export const KOMA_SPECS = {
  crimson: {
    name: "Crimson '27",
    radius: 0.44,
    mass: 1.08,
    swirlKey: 'swirlCrimson',
    bodyColor: 0xffffff,
    metalColor: 0xf4c454,
    finialColor: 0xf9d678,
    accentHex: 0xff5a5a,
    ringHex: 0xf8cf66,
    teeth: 12,
    scale: 1.0,
  },
  azure: {
    name: 'Azure Porcelain',
    radius: 0.43,
    mass: 1.02,
    swirlKey: 'swirlAzure',
    bodyColor: 0xffffff,
    metalColor: 0xdce8fa,
    finialColor: 0xf5f9ff,
    accentHex: 0x62b4ff,
    ringHex: 0x8cc8ff,
    teeth: 10,
    scale: 0.98,
  },
  jade: {
    name: 'Jade Twin',
    radius: 0.38,
    mass: 0.84,
    swirlKey: 'swirlJade',
    bodyColor: 0xffffff,
    metalColor: 0xf2ad8e,
    finialColor: 0xffe4d0,
    accentHex: 0x4de8a4,
    ringHex: 0x6ef0b4,
    teeth: 8,
    scale: 0.88,
  },
  obsidian: {
    name: 'Obsidian Shogun',
    radius: 0.53,
    mass: 1.55,
    swirlKey: 'swirlObsidian',
    bodyColor: 0xffffff,
    metalColor: 0xeeb942,
    finialColor: 0xff3b4e,
    accentHex: 0xff465a,
    ringHex: 0xff6b52,
    teeth: 16,
    scale: 1.18,
  },
};

export function buildKomaMesh(kind, textures) {
  const spec = KOMA_SPECS[kind] || KOMA_SPECS.crimson;
  const s = spec.scale;

  const rootGroup = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  rootGroup.add(tiltGroup);
  tiltGroup.add(spinGroup);

  // 1. Forged Chrome-Steel Pivot Pin resting cleanly at local y = 0.0
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    metalness: 0.92,
    roughness: 0.16,
  });
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.22 * s, 18), steelMat);
  pin.rotation.x = Math.PI;
  pin.position.y = 0.11 * s;
  pin.castShadow = true;
  spinGroup.add(pin);

  // 2. Hand-Turned Clearcoat Urushi Lacquer / Porcelain Body (LatheGeometry!)
  const profile = [
    new THREE.Vector2(0.02 * s, 0.14 * s),
    new THREE.Vector2(0.16 * s, 0.21 * s),
    new THREE.Vector2(0.32 * s, 0.30 * s),
    new THREE.Vector2(0.41 * s, 0.40 * s),
    new THREE.Vector2(0.39 * s, 0.49 * s),
    new THREE.Vector2(0.28 * s, 0.56 * s),
    new THREE.Vector2(0.11 * s, 0.58 * s),
    new THREE.Vector2(0.0, 0.58 * s),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 36);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: textures[spec.swirlKey],
    color: spec.bodyColor,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  spinGroup.add(bodyMesh);

  // 3. Heavy Machined Metal Flywheel Inertia Ring + Sculpted Impact Teeth!
  const metalMat = new THREE.MeshStandardMaterial({
    color: spec.metalColor,
    metalness: 0.88,
    roughness: 0.22,
  });
  const flywheel = new THREE.Mesh(new THREE.TorusGeometry(0.41 * s, 0.048 * s, 14, 36), metalMat);
  flywheel.rotation.x = Math.PI / 2;
  flywheel.position.y = 0.42 * s;
  flywheel.castShadow = true;
  spinGroup.add(flywheel);

  const toothGeo = new THREE.BoxGeometry(0.065 * s, 0.075 * s, 0.085 * s);
  for (let i = 0; i < spec.teeth; i++) {
    const a = (i / spec.teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, metalMat);
    tooth.position.set(Math.cos(a) * 0.43 * s, 0.42 * s, Math.sin(a) * 0.43 * s);
    tooth.rotation.y = -a;
    tooth.castShadow = true;
    spinGroup.add(tooth);
  }

  // Boss extra crown horns for dramatic unmistakable Shogun silhouette!
  if (kind === 'obsidian') {
    const hornGeo = new THREE.ConeGeometry(0.065 * s, 0.22 * s, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const horn = new THREE.Mesh(hornGeo, metalMat);
      horn.position.set(Math.cos(a) * 0.34 * s, 0.56 * s, Math.sin(a) * 0.34 * s);
      horn.rotation.z = -Math.cos(a) * 0.55;
      horn.rotation.x = Math.sin(a) * 0.55;
      horn.castShadow = true;
      spinGroup.add(horn);
    }
  }

  // 4. Sculpted Top Crown Finial Knob
  const finialMat = new THREE.MeshPhysicalMaterial({
    color: spec.finialColor,
    metalness: kind === 'obsidian' ? 0.25 : 0.72,
    roughness: 0.18,
    clearcoat: 0.9,
    emissive: kind === 'obsidian' ? 0x550814 : 0x221604,
    emissiveIntensity: kind === 'obsidian' ? 0.5 : 0.15,
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.11 * s, 0.12 * s, 18), metalMat);
  neck.position.y = 0.62 * s;
  neck.castShadow = true;
  spinGroup.add(neck);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 20, 16), finialMat);
  finial.scale.set(1, 0.82, 1);
  finial.position.y = 0.72 * s;
  finial.castShadow = true;
  spinGroup.add(finial);

  // 5. Diegetic 3D Luminous RPM / Super-Charge Base Halo (Orbits smoothly around top!)
  const ringMat = new THREE.MeshBasicMaterial({
    color: spec.ringHex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rpmRing = new THREE.Mesh(new THREE.RingGeometry(0.46 * s, 0.54 * s, 40), ringMat);
  rpmRing.rotation.x = -Math.PI / 2;
  rpmRing.position.y = 0.04;
  rootGroup.add(rpmRing);

  // Super-aura golden glow sprite (visible when charged with Shrine Bell!)
  const auraMat = new THREE.MeshBasicMaterial({
    map: textures.glow,
    color: 0xffdc70,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.65 * s, 1.65 * s), auraMat);
  auraMesh.rotation.x = -Math.PI / 2;
  auraMesh.position.y = 0.05;
  rootGroup.add(auraMesh);

  // Boss Telegraph Ring (expands crisply right before Boss lunges!)
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff4455,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(0.56 * s, 0.70 * s, 36), telegraphMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.06;
  rootGroup.add(telegraphRing);

  return {
    rootGroup,
    tiltGroup,
    spinGroup,
    rpmRing,
    ringMat,
    auraMat,
    telegraphRing,
    telegraphMat,
    spec,
  };
}

// ---------------------------------------------------------------------------
// Main 3D Kintsugi Walnut Tabletop Arena Builder
// ---------------------------------------------------------------------------
export function createKomaArena(scene, textures) {
  scene.background = new THREE.Color('#120c09');
  scene.fog = new THREE.FogExp2('#120c09', 0.032);
  scene.environment = textures.envMap;

  // --- Museum-Grade Warm Atelier Lighting + Real PCFSoftShadowMap Shadows ---
  const hemi = new THREE.HemisphereLight(0xfff2da, 0x24140c, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff3de, 2.35);
  keyLight.position.set(-4.5, 9.5, 4.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2.0;
  keyLight.shadow.camera.far = 22.0;
  keyLight.shadow.camera.left = -4.6;
  keyLight.shadow.camera.right = 4.6;
  keyLight.shadow.camera.top = 4.8;
  keyLight.shadow.camera.bottom = -4.8;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.022;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffbb66, 1.25);
  rimLight.position.set(5.8, 4.6, -3.5);
  scene.add(rimLight);

  // Subtle warm glow right above the inlaid '2027' brass vortex center!
  const centerLight = new THREE.PointLight(0xffcf6e, 0.9, 4.5, 1.8);
  centerLight.position.set(0, 1.2, 0);
  scene.add(centerLight);

  // --- 1. Dark Woven Kyoto Linen Studio Desk ---
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshStandardMaterial({
      map: textures.desk,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = DESK_Y;
  desk.receiveShadow = true;
  scene.add(desk);

  // --- 2. Movable Hand-Turned Kintsugi Walnut Arena Bowl Group ---
  const arenaGroup = new THREE.Group();
  scene.add(arenaGroup);

  // Build smooth turned lathe cross-section of the concave bowl + stepped wooden pedestal foot!
  const bowlPts = [];
  const innerSteps = 22;
  for (let i = 0; i <= innerSteps; i++) {
    const r = (i / innerSteps) * BOWL_INNER_R;
    bowlPts.push(new THREE.Vector2(r, bowlSurfaceY(r)));
  }
  // Rolled wooden lip + curved outer belly + stepped base resting cleanly at y = 0.0
  bowlPts.push(new THREE.Vector2(2.50, 0.69));
  bowlPts.push(new THREE.Vector2(2.64, 0.69));
  bowlPts.push(new THREE.Vector2(2.78, 0.62));
  bowlPts.push(new THREE.Vector2(2.85, 0.44));
  bowlPts.push(new THREE.Vector2(2.64, 0.16));
  bowlPts.push(new THREE.Vector2(2.22, 0.01));
  bowlPts.push(new THREE.Vector2(0.0, 0.01));

  const bowlGeo = new THREE.LatheGeometry(bowlPts, 72);
  // Apply crisp upright world-XZ planar UVs so Kintsugi gold veins, concentric rings & "2027" crest align flawlessly!
  const bPos = bowlGeo.attributes.position;
  const bUv = bowlGeo.attributes.uv;
  const uvSpan = 5.36;
  const uvHalf = uvSpan * 0.5;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vz = bPos.getZ(i);
    bUv.setXY(i, (vx + uvHalf) / uvSpan, 1.0 - (vz + uvHalf) / uvSpan);
  }
  bUv.needsUpdate = true;
  bowlGeo.computeVertexNormals();

  // Weld vertex normals across the LatheGeometry phi=0 / phi=2PI seam so outer walnut rim is 100% seamless!
  const bNorm = bowlGeo.attributes.normal;
  const ringPts = bowlPts.length;
  const lastColOffset = 72 * ringPts;
  for (let k = 0; k < ringPts; k++) {
    const i0 = k;
    const i1 = lastColOffset + k;
    const nx = bNorm.getX(i0) + bNorm.getX(i1);
    const ny = bNorm.getY(i0) + bNorm.getY(i1);
    const nz = bNorm.getZ(i0) + bNorm.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    bNorm.setXYZ(i0, nx / len, ny / len, nz / len);
    bNorm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  bNorm.needsUpdate = true;

  const bowlMat = new THREE.MeshPhysicalMaterial({
    map: textures.bowlMap,
    bumpMap: textures.bowlBump,
    bumpScale: 0.016,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
  });
  const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  arenaGroup.add(bowlMesh);

  // --- 3. 4 Curved Carved Walnut Bumper Walls + 4 Gleaming Brass Knock-Out Gate Thresholds! ---
  const bumperWoodMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a1c0d,
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.65,
    clearcoatRoughness: 0.20,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeec158,
    metalness: 0.88,
    roughness: 0.22,
  });

  // 4 diagonal curved bumper walls (leaving 4 crisp open Cardinal Brass Knock-Out Chutes at N/E/S/W!)
  const wallArc = Math.PI * 0.5 - 0.68; // Leaves ~39° open gate at each cardinal!
  for (let i = 0; i < 4; i++) {
    const startAngle = i * Math.PI * 0.5 + 0.34;
    const wallGeo = new THREE.TorusGeometry(2.58, 0.135, 14, 24, wallArc);
    wallGeo.rotateX(Math.PI / 2);
    wallGeo.rotateY(-startAngle); // Aligns cleanly in XZ plane
    const wall = new THREE.Mesh(wallGeo, bumperWoodMat);
    wall.position.y = 0.74;
    wall.castShadow = true;
    wall.receiveShadow = true;
    arenaGroup.add(wall);

    // Gleaming brass end-caps flanking each Knock-Out Gate so players IMMEDIATELY read the 4 Ring-Out chutes!
    for (const endA of [startAngle, startAngle + wallArc]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.24, 16), brassMat);
      post.position.set(Math.cos(endA) * 2.58, 0.74, Math.sin(endA) * 2.58);
      post.castShadow = true;
      arenaGroup.add(post);

      const capBall = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), brassMat);
      capBall.position.set(Math.cos(endA) * 2.58, 0.88, Math.sin(endA) * 2.58);
      capBall.castShadow = true;
      arenaGroup.add(capBall);
    }

    // Sculpted curved flush brass knock-out chute sill at each cardinal gate (N, E, S, W)!
    const gateA = i * Math.PI * 0.5;
    const sillGeo = new THREE.TorusGeometry(2.58, 0.072, 12, 16, 0.54);
    sillGeo.rotateX(Math.PI / 2);
    sillGeo.rotateY(-(gateA - 0.27));
    const sill = new THREE.Mesh(sillGeo, brassMat);
    sill.scale.set(1, 0.42, 1);
    sill.position.y = 0.675;
    sill.receiveShadow = true;
    arenaGroup.add(sill);

    // Subtle brass knock-out threshold bevel bar recessed inside the gate opening
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.88), brassMat);
    bar.position.set(Math.cos(gateA) * 2.50, 0.655, Math.sin(gateA) * 2.50);
    bar.rotation.y = -gateA;
    arenaGroup.add(bar);
  }

  // --- 4. Editorial Tabletop Props Framing the Bowl on Dark Linen ---
  const crimsonSilkMat = new THREE.MeshStandardMaterial({ color: 0x9b1828, roughness: 0.72, metalness: 0.05 });
  // Coiled launch cord & brass ring resting gracefully at lower-left outside the bowl
  const coilGroup = new THREE.Group();
  for (let c = 0; c < 3; c++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.36 - c * 0.06, 0.028, 10, 28), crimsonSilkMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = 0.03 + c * 0.015;
    loop.castShadow = true;
    coilGroup.add(loop);
  }
  const brassRingProp = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 10, 20), brassMat);
  brassRingProp.rotation.x = Math.PI / 2;
  brassRingProp.position.set(0.42, 0.03, 0.16);
  brassRingProp.castShadow = true;
  coilGroup.add(brassRingProp);
  coilGroup.position.set(-2.45, 0.0, 2.75);
  scene.add(coilGroup);

  // Lacquered wooden display coaster + tiny gold bell charm at upper-right margin
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.08, 28), bumperWoodMat);
  coaster.position.set(2.45, 0.04, -2.75);
  coaster.castShadow = true;
  coaster.receiveShadow = true;
  scene.add(coaster);

  // --- 5. Dynamic 3D Aiming Arrow & Taut Crimson Silk Pull-Cord (Shown while Aiming!) ---
  function createAimIndicator(colorHex) {
    const group = new THREE.Group();
    group.visible = false;

    const arrowMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.0), arrowMat);
    shaft.rotation.x = -Math.PI / 2;
    shaft.position.z = 0.5;
    group.add(shaft);

    const headShape = new THREE.Shape();
    headShape.moveTo(0, 0.34);
    headShape.lineTo(-0.22, 0);
    headShape.lineTo(0.22, 0);
    headShape.closePath();
    const headGeo = new THREE.ShapeGeometry(headShape);
    headGeo.rotateX(Math.PI / 2);
    const head = new THREE.Mesh(headGeo, arrowMat);
    head.position.z = 1.0;
    group.add(head);

    // Taut crimson silk pull-cord stretching backward behind the top!
    const cordMat = new THREE.MeshStandardMaterial({ color: 0xd83244, roughness: 0.55 });
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 8), cordMat);
    cord.rotation.x = Math.PI / 2;
    cord.position.z = -0.5;
    group.add(cord);

    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), brassMat);
    pullRing.rotation.x = Math.PI / 2;
    pullRing.position.z = -1.0;
    group.add(pullRing);

    arenaGroup.add(group);
    return { group, shaft, head, cord, pullRing };
  }

  const aimP1 = createAimIndicator(0xffdc78);
  const aimP2 = createAimIndicator(0x88ccff);

  // --- 6. Collectible 3D Golden Shrine Bell ("Suzu") Power-Up ---
  const bellGroup = new THREE.Group();
  bellGroup.visible = false;
  const bellOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), brassMat);
  bellOrb.castShadow = true;
  bellGroup.add(bellOrb);

  const bellSeam = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.028, 10, 24), brassMat);
  bellSeam.rotation.x = Math.PI / 2;
  bellGroup.add(bellSeam);

  const bellKnot = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 16), crimsonSilkMat);
  bellKnot.position.y = 0.25;
  bellGroup.add(bellKnot);

  const bellHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: textures.glow,
      color: 0xffdf7a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bellHalo.rotation.x = -Math.PI / 2;
  bellHalo.position.y = -0.18;
  bellGroup.add(bellHalo);
  arenaGroup.add(bellGroup);

  // --- 7. Solid 3D Brass Sparks & Confetti InstancedMesh Pool (ZERO Black Fade Dots!) ---
  const MAX_SPARKS = 220;
  const sparkGeo = new THREE.OctahedronGeometry(0.052, 0);
  const sparkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x442a04,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.78,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  arenaGroup.add(sparkMesh);

  const sparks = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparks.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      sx: 1, sy: 1, sz: 1,
      life: 0, maxLife: 0.5,
    });
    dummy.position.set(0, -10, 0);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    sparkMesh.setMatrixAt(i, dummy.matrix);
    sparkMesh.setColorAt(i, tmpColor.setHex(0xffdf7a));
  }
  sparkMesh.instanceMatrix.needsUpdate = true;
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  let sparkCursor = 0;

  function spawnSparks(x, y, z, count, colorHex = 0xffe27a, speedMul = 1.0) {
    for (let i = 0; i < count; i++) {
      const idx = sparkCursor;
      const p = sparks[idx];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 4.2) * speedMul;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.14;
      p.y = y + Math.random() * 0.18;
      p.z = z + (Math.random() - 0.5) * 0.14;
      p.vx = Math.cos(ang) * spd;
      p.vy = (2.0 + Math.random() * 3.8) * speedMul;
      p.vz = Math.sin(ang) * spd;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      const s = 0.65 + Math.random() * 1.15;
      p.sx = s * 1.5;
      p.sy = s * 0.55;
      p.sz = s * 0.55;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.45;
      tmpColor.setHex(colorHex);
      sparkMesh.setColorAt(idx, tmpColor);
    }
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  }

  function updateSparks(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = sparks[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      p.vy -= 13.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += dt * 11;
      p.ry += dt * 9;

      const r = Math.hypot(p.x, p.z);
      const floorY = bowlSurfaceY(r) + 0.03;
      if (p.y < floorY) {
        p.y = floorY;
        p.vy = -p.vy * 0.35;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }

      const fade = Math.max(0.001, 1 - p.life / p.maxLife);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(p.sx * fade, p.sy * fade, p.sz * fade);
      dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) sparkMesh.instanceMatrix.needsUpdate = true;
  }

  // Shockwave Expanding Brass Impact Ring Pool (3 reusable additive rings!)
  const shockRings = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe48c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.30, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    arenaGroup.add(mesh);
    shockRings.push({ mesh, mat, t: 1, maxT: 0.32 });
  }
  let ringCursor = 0;

  function spawnShockRing(x, y, z, colorHex = 0xffe48c) {
    const sr = shockRings[ringCursor];
    ringCursor = (ringCursor + 1) % shockRings.length;
    sr.mesh.position.set(x, y + 0.12, z);
    sr.mesh.scale.setScalar(1);
    sr.mat.color.setHex(colorHex);
    sr.mat.opacity = 0.9;
    sr.mesh.visible = true;
    sr.t = 0;
  }

  function updateShockRings(dt) {
    for (const sr of shockRings) {
      if (!sr.mesh.visible) continue;
      sr.t += dt;
      const p = sr.t / sr.maxT;
      if (p >= 1) {
        sr.mesh.visible = false;
        continue;
      }
      sr.mesh.scale.setScalar(1 + p * 4.8);
      sr.mat.opacity = (1 - p) * 0.85;
    }
  }

  // Container for live spawning Koma tops
  const topsGroup = new THREE.Group();
  arenaGroup.add(topsGroup);

  return {
    arenaGroup,
    topsGroup,
    aimP1,
    aimP2,
    bellGroup,
    centerLight,
    spawnSparks,
    updateSparks,
    spawnShockRing,
    updateShockRings,
  };
}
