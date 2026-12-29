import * as THREE from '../vendor/three.module.min.js';
import { createKomaTextures } from './textures.js';
import {
  createKomaArena,
  buildKomaMesh,
  bowlSurfaceY,
  isAngleInGate,
  BOWL_INNER_R,
  BOWL_OUTER_R,
  DESK_Y,
} from './arena.js';
import { KomaAudio } from './audio.js';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('stage');
const btnMode1P = document.getElementById('btnMode1P');
const btnMode2P = document.getElementById('btnMode2P');
const btnSound = document.getElementById('btnSound');
const btnRestart = document.getElementById('btnRestart');
const matchStrip = document.getElementById('matchStrip');
const p2Banner = document.getElementById('p2Banner');
const calloutEl = document.getElementById('callout');
const hintPill = document.getElementById('hintPill');
const endOverlay = document.getElementById('endOverlay');
const endEyebrow = document.getElementById('endEyebrow');
const endTitle = document.getElementById('endTitle');
const endSub = document.getElementById('endSub');
const statKO = document.getElementById('statKO');
const statClashes = document.getElementById('statClashes');
const btnPlayAgain = document.getElementById('btnPlayAgain');
const btnSwapMode = document.getElementById('btnSwapMode');

// ---------------------------------------------------------------------------
// Renderer & Camera Setup (Real PCFSoftShadowMap + Warm Filmic Studio Framing)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 45);
const baseCamPos = new THREE.Vector3();
const camTarget = new THREE.Vector3(0, 0.12, 0.08);

function updateCameraFraming() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;

  // Dynamically compute exact framing distance so ALL 4 Cardinal Brass Knock-Out Gates (N/S/E/W)
  // and full circular walnut rim fit cleanly inside EVERY portrait & landscape aspect ratio!
  camera.fov = aspect < 0.72 ? 44 : 38;
  const halfTanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const halfTanH = halfTanV * aspect;

  const distForWidth = 3.02 / Math.max(0.14, halfTanH);
  const distForHeight = 3.85 / halfTanV;
  const dist = Math.max(distForWidth, distForHeight);
  const pitch = aspect < 0.72 ? 1.07 : 1.01; // ~61° steep macro studio elevation

  baseCamPos.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
  camTarget.set(0, 0.14, aspect < 0.72 ? 0.08 : 0.04);

  camera.position.copy(baseCamPos);
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateCameraFraming();
window.addEventListener('resize', updateCameraFraming);

// ---------------------------------------------------------------------------
// World, Textures & Audio
// ---------------------------------------------------------------------------
const textures = createKomaTextures(renderer);
const arena = createKomaArena(scene, textures);
const audio = new KomaAudio();

// ---------------------------------------------------------------------------
// Round Definitions (1P 3-Round Tournament Gauntlet & 2P Split-Half Party Duel)
// ---------------------------------------------------------------------------
const GAUNTLET_ROUNDS = [
  {
    title: 'Azure Porcelain',
    subtitle: 'Round 1 · 1v1 Classic',
    enemies: [{ kind: 'azure', x: 0, z: -1.32, ai: 'balanced' }],
  },
  {
    title: 'Jade Twins',
    subtitle: 'Round 2 · 1v2 Flankers',
    enemies: [
      { kind: 'jade', x: -0.95, z: -1.18, ai: 'agile' },
      { kind: 'jade', x: 0.95, z: -1.18, ai: 'agile' },
    ],
  },
  {
    title: 'Obsidian Shogun',
    subtitle: 'Final · Heavy Titan',
    enemies: [{ kind: 'obsidian', x: 0, z: -1.26, ai: 'boss' }],
  },
];

// ---------------------------------------------------------------------------
// Match State
// ---------------------------------------------------------------------------
let gameMode = '1p'; // '1p' | '2p'
let roundIndex = 0; // 0..2 in 1P
let scoreP1 = 0;
let scoreP2 = 0;
let totalKOs = 0;
let totalClashes = 0;
let roundPhase = 'ready'; // 'ready' | 'fighting' | 'roundEnd' | 'matchOver'
let roundEndTimer = 0;
let hitStopTimer = 0;
let camShake = 0;
let calloutTimer = 0;
let tops = [];

// Golden Shrine Bell ("Suzu") Power-up State
const bellState = {
  active: false,
  x: 0,
  z: 0,
  y: 0,
  vy: 0,
  spawnTimer: 4.5,
};

// Multi-Touch Active Drags (pointerId -> { team: 'p1'|'p2', startX, startZ, currX, currZ, startClientX, startClientY })
const activeDrags = new Map();

// ---------------------------------------------------------------------------
// Callout & HUD Updaters
// ---------------------------------------------------------------------------
function showCallout(text, gold = true, duration = 1.15) {
  calloutEl.textContent = text;
  calloutEl.classList.toggle('accent', gold);
  calloutEl.classList.add('visible');
  calloutTimer = duration;
}

function updateMatchStrip() {
  if (gameMode === '1p') {
    const r = GAUNTLET_ROUNDS[roundIndex] || GAUNTLET_ROUNDS[0];
    const dots = [0, 1, 2]
      .map((i) => `<span class="dot ${i < roundIndex ? 'won' : i === roundIndex ? 'now' : ''}"></span>`)
      .join('');
    matchStrip.innerHTML = `<span class="strip-label">ROUND ${roundIndex + 1}/3 · ${r.title.toUpperCase()}</span><span class="dots">${dots}</span>`;
    p2Banner.classList.remove('visible');
  } else {
    matchStrip.innerHTML = `<span class="score-p1">CRIMSON ${scoreP1}</span><span class="score-sep">·</span><span class="score-p2">${scoreP2} AZURE</span><span class="strip-sub">FIRST TO 2</span>`;
    p2Banner.classList.add('visible');
  }
}

function clearTops() {
  while (arena.topsGroup.children.length > 0) {
    arena.topsGroup.remove(arena.topsGroup.children[0]);
  }
  tops = [];
  activeDrags.clear();
  arena.aimP1.group.visible = false;
  arena.aimP2.group.visible = false;
}

function createTopEntity(kind, team, x, z, aiType = null) {
  const visual = buildKomaMesh(kind, textures);
  const y = bowlSurfaceY(Math.hypot(x, z));
  visual.rootGroup.position.set(x, y, z);
  arena.topsGroup.add(visual.rootGroup);

  return {
    id: `${team}_${kind}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    team, // 'p1' | 'p2' | 'enemy'
    aiType,
    visual,
    radius: visual.spec.radius,
    mass: visual.spec.mass,
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    rpm: 100,
    state: 'alive', // 'alive' | 'ringout' | 'spinout'
    dashCooldown: 0,
    dashBoostTimer: 0,
    superAura: false,
    wobblePhase: Math.random() * Math.PI * 2,
    tumbleVx: 0,
    tumbleVz: 0,
    aiTimer: 0.9 + Math.random() * 0.9,
    bossChargeTimer: 0,
    bossChargeDirX: 0,
    bossChargeDirZ: 0,
  };
}

function setupRound(announce = false) {
  clearTops();
  endOverlay.classList.remove('visible');
  calloutTimer = 0;
  calloutEl.classList.remove('visible');
  roundPhase = 'ready';
  roundEndTimer = 0;
  bellState.active = false;
  bellState.spawnTimer = 2.6;
  arena.bellGroup.visible = false;

  // Spawn Player 1 Crimson '27 Koma at near side (+Z)
  const p1 = createTopEntity('crimson', 'p1', 0, 1.32, null);
  tops.push(p1);

  if (gameMode === '1p') {
    const def = GAUNTLET_ROUNDS[roundIndex] || GAUNTLET_ROUNDS[0];
    for (const e of def.enemies) {
      tops.push(createTopEntity(e.kind, 'enemy', e.x, e.z, e.ai));
    }
    hintPill.textContent = 'Pull & release to rip-launch · Aim rivals into the 4 Brass Gates';
  } else {
    tops.push(createTopEntity('azure', 'p2', 0, -1.32, null));
    hintPill.textContent = '2P Split Screen: Bottom = Crimson · Top = Azure';
  }
  hintPill.classList.remove('hidden');
  updateMatchStrip();

  if (announce) {
    if (gameMode === '1p') {
      const def = GAUNTLET_ROUNDS[roundIndex];
      showCallout(`✦ ROUND ${roundIndex + 1} · ${def.title.toUpperCase()}`, true, 1.5);
    } else {
      showCallout(`✦ DUEL · ${scoreP1} — ${scoreP2}`, true, 1.3);
    }
  }
}

function startNewMatch(mode = gameMode) {
  gameMode = mode;
  roundIndex = 0;
  scoreP1 = 0;
  scoreP2 = 0;
  totalKOs = 0;
  totalClashes = 0;
  btnMode1P.classList.toggle('active', mode === '1p');
  btnMode2P.classList.toggle('active', mode === '2p');
  setupRound(false);
}

// ---------------------------------------------------------------------------
// Raycasting Screen -> Arena Bowl Horizontal Plane
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const arenaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.35);
const tmpPt = new THREE.Vector3();

function screenToArena(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  if (!raycaster.ray.intersectPlane(arenaPlane, tmpPt)) return null;
  return { x: tmpPt.x, z: tmpPt.z };
}

function getTeamTop(team) {
  return tops.find((t) => t.team === team && t.state === 'alive') || null;
}

// ---------------------------------------------------------------------------
// Execute Rip Launch / Turbo Dash Strike
// ---------------------------------------------------------------------------
function fireTopStrike(top, dirX, dirZ, power01, isInitialLaunch = false) {
  if (!top || top.state !== 'alive') return;
  const len = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / len;
  const nz = dirZ / len;

  if (isInitialLaunch) {
    const speed = 4.6 + power01 * 2.6;
    top.vx = nx * speed;
    top.vz = nz * speed;
    top.dashBoostTimer = 0.42;
    top.dashCooldown = 0.48;
    audio.playRipLaunch(0.75 + power01 * 0.25);
    arena.spawnSparks(top.x, top.y + 0.25, top.z, 20, top.visual.spec.ringHex, 1.0);
    arena.spawnShockRing(top.x, top.y, top.z, top.visual.spec.ringHex);
  } else {
    if (top.dashCooldown > 0) return;
    const speed = 4.2 + power01 * 2.8;
    top.vx = top.vx * 0.30 + nx * speed;
    top.vz = top.vz * 0.30 + nz * speed;
    top.dashBoostTimer = 0.36;
    top.dashCooldown = 0.62;
    top.rpm = Math.max(12, top.rpm - 3.5);
    audio.playDashWhoosh();
    arena.spawnSparks(top.x, top.y + 0.22, top.z, 10, top.visual.spec.ringHex, 0.78);
    arena.spawnShockRing(top.x, top.y, top.z, top.visual.spec.ringHex);
  }
}

function beginFightIfReady(launchingTeam, dirX, dirZ, power01) {
  if (roundPhase !== 'ready') return false;
  roundPhase = 'fighting';
  hintPill.classList.add('hidden');
  showCallout('✦ RIP LAUNCH!', true, 0.9);

  // Launch the player's top along their chosen direction
  const launcher = getTeamTop(launchingTeam);
  if (launcher) fireTopStrike(launcher, dirX, dirZ, power01, true);

  // Give rival / other top an energetic opening orbital launch too!
  for (const t of tops) {
    if (t === launcher || t.state !== 'alive') continue;
    const toCenterAngle = Math.atan2(-t.z, -t.x) + (Math.random() > 0.5 ? 0.45 : -0.45);
    t.vx = Math.cos(toCenterAngle) * 3.8;
    t.vz = Math.sin(toCenterAngle) * 3.8;
    t.dashCooldown = 0.9;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Unified Multi-Touch Slingshot & Tap Controls (1P + Simultaneous 2P!)
// ---------------------------------------------------------------------------
canvas.addEventListener('pointerdown', (e) => {
  if (roundPhase === 'roundEnd' || roundPhase === 'matchOver') return;
  audio.ensureContext();

  const team = gameMode === '2p' && e.clientY < window.innerHeight * 0.5 ? 'p2' : 'p1';
  const top = getTeamTop(team);
  if (!top) return;

  const pt = screenToArena(e.clientX, e.clientY);
  if (!pt) return;

  activeDrags.set(e.pointerId, {
    team,
    startX: pt.x,
    startZ: pt.z,
    currX: pt.x,
    currZ: pt.z,
    startClientX: e.clientX,
    startClientY: e.clientY,
  });
});

canvas.addEventListener('pointermove', (e) => {
  const drag = activeDrags.get(e.pointerId);
  if (!drag) return;
  const pt = screenToArena(e.clientX, e.clientY);
  if (!pt) return;
  drag.currX = pt.x;
  drag.currZ = pt.z;

  const pullDist = Math.hypot(drag.startX - drag.currX, drag.startZ - drag.currZ);
  if (pullDist > 0.25) {
    audio.playPullTick(Math.min(1, pullDist / 1.8));
  }
});

function handlePointerUp(e) {
  const drag = activeDrags.get(e.pointerId);
  if (!drag) return;
  activeDrags.delete(e.pointerId);

  const top = getTeamTop(drag.team);
  if (!top) return;

  const screenDist = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);
  let dx = drag.startX - drag.currX;
  let dz = drag.startZ - drag.currZ;
  const pullLen = Math.hypot(dx, dz);

  // Support BOTH Slingshot Pull-Back AND Quick Tap-Toward-Target!
  if (screenDist < 16 || pullLen < 0.18) {
    // Quick tap: launch/dash straight toward tapped point (or rival in ready state!)
    if (roundPhase === 'ready') {
      const target = tops.find((t) => t.team !== top.team && t.state === 'alive');
      dx = target ? target.x - top.x + (Math.random() - 0.5) * 0.4 : 0;
      dz = target ? target.z - top.z : top.team === 'p1' ? -1 : 1;
      beginFightIfReady(drag.team, dx, dz, 0.85);
    } else {
      dx = drag.currX - top.x;
      dz = drag.currZ - top.z;
      if (Math.hypot(dx, dz) > 0.12) {
        fireTopStrike(top, dx, dz, 0.72, false);
      }
    }
    return;
  }

  const power01 = Math.min(1, Math.max(0.25, pullLen / 1.65));
  if (roundPhase === 'ready') {
    beginFightIfReady(drag.team, dx, dz, power01);
  } else if (roundPhase === 'fighting') {
    fireTopStrike(top, dx, dz, power01, false);
  }
}

canvas.addEventListener('pointerup', handlePointerUp);
canvas.addEventListener('pointercancel', handlePointerUp);

// ---------------------------------------------------------------------------
// UI Button Bindings
// ---------------------------------------------------------------------------
btnMode1P.addEventListener('click', () => {
  audio.ensureContext();
  if (gameMode !== '1p') startNewMatch('1p');
});

btnMode2P.addEventListener('click', () => {
  audio.ensureContext();
  if (gameMode !== '2p') startNewMatch('2p');
});

btnSound.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnSound.classList.toggle('muted', muted);
  btnSound.setAttribute('aria-label', muted ? 'Unmute Sound' : 'Mute Sound');
});

btnRestart.addEventListener('click', () => {
  audio.ensureContext();
  startNewMatch(gameMode);
});

btnPlayAgain.addEventListener('click', () => {
  audio.ensureContext();
  startNewMatch(gameMode);
});

btnSwapMode.addEventListener('click', () => {
  audio.ensureContext();
  startNewMatch(gameMode === '1p' ? '2p' : '1p');
});

// ---------------------------------------------------------------------------
// Update 3D Slingshot Silk Pull-Cord & Golden Aim Spear
// ---------------------------------------------------------------------------
function updateAimVisuals() {
  arena.aimP1.group.visible = false;
  arena.aimP2.group.visible = false;

  for (const drag of activeDrags.values()) {
    const top = getTeamTop(drag.team);
    if (!top) continue;
    const dx = drag.startX - drag.currX;
    const dz = drag.startZ - drag.currZ;
    const len = Math.hypot(dx, dz);
    if (len < 0.16) continue;

    const power = Math.min(1, len / 1.65);
    const aim = drag.team === 'p2' ? arena.aimP2 : arena.aimP1;
    const arrowLen = 0.65 + power * 1.15;
    const cordLen = 0.45 + power * 0.95;

    aim.group.visible = true;
    aim.group.position.set(top.x, top.y + 0.14, top.z);
    aim.group.rotation.y = Math.atan2(dx, dz);

    aim.shaft.scale.set(1, arrowLen, 1);
    aim.shaft.position.z = arrowLen * 0.5;
    aim.head.position.z = arrowLen;

    aim.cord.scale.set(1, cordLen, 1);
    aim.cord.position.z = -cordLen * 0.5;
    aim.pullRing.position.z = -cordLen;
  }
}

// ---------------------------------------------------------------------------
// Rival AI Controller (Balanced Porcelain, Flanking Jade Twins, Boss Shogun)
// ---------------------------------------------------------------------------
function updateEnemyAI(t, dt) {
  if (!t.aiType || t.state !== 'alive' || roundPhase !== 'fighting') return;
  const player = getTeamTop('p1');
  if (!player) return;

  // Boss Telegraph Lunge!
  if (t.bossChargeTimer > 0) {
    t.bossChargeTimer -= dt;
    const p = 1 - Math.max(0, t.bossChargeTimer / 0.65);
    t.visual.telegraphMat.opacity = 0.85 * (1 - p * 0.35);
    t.visual.telegraphRing.scale.setScalar(1 + p * 0.95);
    // Slight braking while winding up
    t.vx *= Math.pow(0.25, dt);
    t.vz *= Math.pow(0.25, dt);
    if (t.bossChargeTimer <= 0) {
      t.visual.telegraphMat.opacity = 0;
      t.visual.telegraphRing.scale.setScalar(1);
      fireTopStrike(t, t.bossChargeDirX, t.bossChargeDirZ, 0.98, false);
      t.dashCooldown = 1.65;
    }
    return;
  }

  t.aiTimer -= dt;
  if (t.aiTimer > 0 || t.dashCooldown > 0) return;

  // Prioritize Golden Shrine Bell if active & reasonably close!
  let targetX = player.x;
  let targetZ = player.z;
  if (bellState.active && Math.hypot(bellState.x - t.x, bellState.z - t.z) < 1.85) {
    targetX = bellState.x;
    targetZ = bellState.z;
  }

  const dx = targetX - t.x;
  const dz = targetZ - t.z;

  if (t.aiType === 'boss') {
    // Telegraph heavy charge clearly so player can sidestep & counter-slam!
    t.bossChargeTimer = 0.65;
    t.bossChargeDirX = dx;
    t.bossChargeDirZ = dz;
    t.aiTimer = 2.0;
    audio.playPullTick(0.95);
    return;
  }

  if (t.aiType === 'agile') {
    // Jade Twins flank cleanly at slight offset angle
    const ang = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.28;
    fireTopStrike(t, Math.cos(ang), Math.sin(ang), 0.72, false);
    t.aiTimer = 1.55 + Math.random() * 0.65;
  } else {
    // Round 1 Azure Porcelain: clean approachable cadence
    const ang = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.22;
    fireTopStrike(t, Math.cos(ang), Math.sin(ang), 0.66, false);
    t.aiTimer = 1.95 + Math.random() * 0.75;
  }
}

// ---------------------------------------------------------------------------
// Collectible Golden Shrine Bell ("Suzu")
// ---------------------------------------------------------------------------
function updateBell(dt, nowSec) {
  if (roundPhase !== 'fighting') return;

  if (!bellState.active) {
    bellState.spawnTimer -= dt;
    if (bellState.spawnTimer <= 0) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.65 + Math.random() * 0.95;
      bellState.x = Math.cos(ang) * rad;
      bellState.z = Math.sin(ang) * rad;
      bellState.y = 3.2;
      bellState.vy = 0;
      bellState.active = true;
      arena.bellGroup.visible = true;
      arena.bellGroup.position.set(bellState.x, bellState.y, bellState.z);
    }
    return;
  }

  const floorY = bowlSurfaceY(Math.hypot(bellState.x, bellState.z)) + 0.28;
  if (bellState.y > floorY) {
    bellState.vy -= 12.0 * dt;
    bellState.y = Math.max(floorY, bellState.y + bellState.vy * dt);
  }
  arena.bellGroup.position.set(bellState.x, bellState.y + Math.sin(nowSec * 5.2) * 0.04, bellState.z);
  arena.bellGroup.rotation.y = nowSec * 2.4;

  // Check top pickup!
  for (const t of tops) {
    if (t.state !== 'alive') continue;
    if (Math.hypot(t.x - bellState.x, t.z - bellState.z) < t.radius + 0.30) {
      bellState.active = false;
      bellState.spawnTimer = 6.0;
      arena.bellGroup.visible = false;
      t.rpm = Math.min(100, t.rpm + 30);
      t.superAura = true;
      audio.playBellPickup();
      arena.spawnSparks(t.x, t.y + 0.3, t.z, 24, 0xffe680, 1.15);
      arena.spawnShockRing(t.x, t.y, t.z, 0xffe680);
      showCallout('✦ GOLDEN AURA!', true, 0.95);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Resolve Top-vs-Top Brass Flywheel Collisions!
// ---------------------------------------------------------------------------
function resolveCollisions() {
  for (let i = 0; i < tops.length; i++) {
    const a = tops[i];
    if (a.state !== 'alive') continue;
    for (let j = i + 1; j < tops.length; j++) {
      const b = tops[j];
      if (b.state !== 'alive') continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = a.radius + b.radius;
      if (dist >= minDist || dist < 1e-4) continue;

      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      const totalMass = a.mass + b.mass;
      a.x -= nx * overlap * (b.mass / totalMass);
      a.z -= nz * overlap * (b.mass / totalMass);
      b.x += nx * overlap * (a.mass / totalMass);
      b.z += nz * overlap * (a.mass / totalMass);

      const rvx = b.vx - a.vx;
      const rvz = b.vz - a.vz;
      const relNormal = rvx * nx + rvz * nz;
      if (relNormal > 0) continue; // Separating

      const aAtk = (a.dashBoostTimer > 0 ? 1.38 : 1.0) * (a.superAura ? 1.55 : 1.0);
      const bAtk = (b.dashBoostTimer > 0 ? 1.38 : 1.0) * (b.superAura ? 1.55 : 1.0);
      const isSuper = a.superAura || b.superAura;

      const restitution = 1.06;
      const baseJ = (-(1 + restitution) * relNormal) / (1 / a.mass + 1 / b.mass);
      const minPop = 1.8; // Ensures crisp juicy deflection even on grazing hits!
      const jImp = Math.max(baseJ, minPop);

      // Extra directional knockback from dashing or super-aura striker!
      a.vx -= (nx * jImp * bAtk) / a.mass;
      a.vz -= (nz * jImp * bAtk) / a.mass;
      b.vx += (nx * jImp * aAtk) / b.mass;
      b.vz += (nz * jImp * aAtk) / b.mass;

      const impactSpeed = Math.abs(relNormal);
      const dmgToB = Math.min(24, (4.5 + impactSpeed * 2.1) * aAtk * (a.mass / b.mass));
      const dmgToA = Math.min(24, (4.5 + impactSpeed * 2.1) * bAtk * (b.mass / a.mass));
      a.rpm = Math.max(0, a.rpm - dmgToA);
      b.rpm = Math.max(0, b.rpm - dmgToB);

      if (a.superAura) a.superAura = false;
      if (b.superAura) b.superAura = false;

      totalClashes++;
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const my = bowlSurfaceY(Math.hypot(mx, mz)) + 0.34;
      const intensity = Math.min(1, 0.45 + impactSpeed / 7.5);

      audio.playBrassClash(intensity, isSuper);
      arena.spawnSparks(mx, my, mz, isSuper ? 32 : 18, isSuper ? 0xfff09c : 0xffcf64, isSuper ? 1.3 : 1.0);
      arena.spawnShockRing(mx, my - 0.1, mz, isSuper ? 0xfff2a6 : 0xffd26e);

      camShake = Math.max(camShake, isSuper ? 0.45 : intensity * 0.28);
      if (impactSpeed > 4.2 || isSuper) {
        hitStopTimer = isSuper ? 0.062 : 0.036;
        showCallout(isSuper ? '✦ SUPER SMASH!' : '✦ CLASH!', true, 0.72);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Check Round & Match Completion
// ---------------------------------------------------------------------------
function checkRoundOutcome() {
  if (roundPhase !== 'fighting') return;

  if (gameMode === '1p') {
    const p1Alive = tops.some((t) => t.team === 'p1' && t.state === 'alive');
    const enemiesAlive = tops.some((t) => t.team === 'enemy' && t.state === 'alive');
    if (!enemiesAlive) {
      roundPhase = 'roundEnd';
      roundEndTimer = 1.65;
      audio.playRingOut(true);
      if (roundIndex >= GAUNTLET_ROUNDS.length - 1) {
        showCallout('✦ CHAMPION OF 2027!', true, 2.2);
      } else {
        showCallout('✦ ROUND CLEAR!', true, 1.5);
      }
    } else if (!p1Alive) {
      roundPhase = 'roundEnd';
      roundEndTimer = 1.65;
      audio.playRingOut(false);
      showCallout('KNOCKED OUT', false, 1.5);
    }
  } else {
    const p1Alive = tops.some((t) => t.team === 'p1' && t.state === 'alive');
    const p2Alive = tops.some((t) => t.team === 'p2' && t.state === 'alive');
    if (!p1Alive || !p2Alive) {
      roundPhase = 'roundEnd';
      roundEndTimer = 1.65;
      audio.playRingOut(true);
      if (p1Alive && !p2Alive) {
        scoreP1++;
        showCallout('✦ CRIMSON POINT!', true, 1.4);
      } else if (p2Alive && !p1Alive) {
        scoreP2++;
        showCallout('✦ AZURE POINT!', true, 1.4);
      } else {
        showCallout('DRAW ROUND!', true, 1.4);
      }
      updateMatchStrip();
    }
  }
}

function showEndCard(won, eyebrow, title, subtitle) {
  roundPhase = 'matchOver';
  endEyebrow.textContent = eyebrow;
  endTitle.textContent = title;
  endSub.textContent = subtitle;
  statKO.textContent = String(totalKOs);
  statClashes.textContent = String(totalClashes);
  btnSwapMode.textContent = gameMode === '1p' ? 'Try 2P Duel' : 'Play 1P Gauntlet';
  endOverlay.classList.toggle('victory', won);
  endOverlay.classList.add('visible');
}

// ---------------------------------------------------------------------------
// Main Physics & Animation Loop
// ---------------------------------------------------------------------------
let lastTime = performance.now();

function updateTops(dt, nowSec) {
  for (const t of tops) {
    if (t.dashCooldown > 0) t.dashCooldown = Math.max(0, t.dashCooldown - dt);
    if (t.dashBoostTimer > 0) t.dashBoostTimer = Math.max(0, t.dashBoostTimer - dt);

    // Visual aura & RPM ring feedback
    t.visual.auraMat.opacity = t.superAura ? 0.65 + Math.sin(nowSec * 9) * 0.2 : 0;
    const readyPulse = t.dashCooldown <= 0 ? 0.85 : 0.34;
    t.visual.ringMat.opacity = t.state === 'alive' ? readyPulse : 0;
    const rpmFrac = Math.max(0.15, t.rpm / 100);
    t.visual.rpmRing.scale.setScalar(0.85 + rpmFrac * 0.22);

    if (t.state === 'ringout') {
      // Vaulted out over the walnut bowl rim -> tumble onto dark Kyoto linen tabletop!
      t.vy -= 14.5 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.z += t.vz * dt;
      if (t.y < DESK_Y + 0.22) {
        t.y = DESK_Y + 0.22;
        t.vy = Math.abs(t.vy) > 0.6 ? -t.vy * 0.32 : 0;
        t.vx *= Math.pow(0.12, dt);
        t.vz *= Math.pow(0.12, dt);
      }
      t.visual.rootGroup.position.set(t.x, t.y, t.z);
      t.visual.tiltGroup.rotation.x += (1.38 - t.visual.tiltGroup.rotation.x) * Math.min(1, dt * 6);
      t.visual.tiltGroup.rotation.z += dt * 4.5;
      t.visual.spinGroup.rotation.y += dt * 5;
      continue;
    }

    if (t.state === 'spinout') {
      // Clattered onto side inside the bowl
      t.vx *= Math.pow(0.08, dt);
      t.vz *= Math.pow(0.08, dt);
      t.x += t.vx * dt;
      t.z += t.vz * dt;
      const r = Math.min(BOWL_INNER_R - t.radius, Math.hypot(t.x, t.z));
      const a = Math.atan2(t.z, t.x);
      t.x = Math.cos(a) * r;
      t.z = Math.sin(a) * r;
      t.y = bowlSurfaceY(r) + 0.12;
      t.visual.rootGroup.position.set(t.x, t.y, t.z);
      t.visual.tiltGroup.rotation.x += (1.28 - t.visual.tiltGroup.rotation.x) * Math.min(1, dt * 7);
      t.visual.spinGroup.rotation.y += dt * 1.5;
      continue;
    }

    // Alive spinning top inside the concave walnut arena!
    if (roundPhase === 'ready') {
      // Gentle poised idle spin before rip-launch
      t.visual.spinGroup.rotation.y += dt * 16;
      t.visual.tiltGroup.rotation.x = Math.sin(nowSec * 3.2 + t.wobblePhase) * 0.04;
      t.visual.tiltGroup.rotation.z = Math.cos(nowSec * 3.2 + t.wobblePhase) * 0.04;
      t.visual.rootGroup.position.set(t.x, bowlSurfaceY(Math.hypot(t.x, t.z)), t.z);
      continue;
    }

    updateEnemyAI(t, dt);

    // Parabolic bowl inward gravity curve (creates authentic sweeping curved orbits!)
    const r = Math.hypot(t.x, t.z);
    const bowlPull = 2.05;
    t.vx -= t.x * bowlPull * dt;
    t.vz -= t.z * bowlPull * dt;

    // Gentle wood-floor velocity damping
    const damp = Math.pow(0.68, dt);
    t.vx *= damp;
    t.vz *= damp;

    t.x += t.vx * dt;
    t.z += t.vz * dt;

    // Center 2027 brass vortex slightly restores RPM!
    const nr = Math.hypot(t.x, t.z);
    if (nr < 0.58) {
      t.rpm = Math.min(100, t.rpm + 7.5 * dt);
    } else {
      t.rpm = Math.max(0, t.rpm - 2.3 * dt);
    }

    // Check Arena Rim Bumper Walls vs. 4 Cardinal Brass Knock-Out Gates!
    const rimLimit = BOWL_INNER_R - t.radius * 0.58;
    if (nr > rimLimit) {
      const nx = t.x / nr;
      const nz = t.z / nr;
      const vOut = t.vx * nx + t.vz * nz;
      const ang = Math.atan2(t.z, t.x);
      const inGate = isAngleInGate(ang);

      const gateKO = inGate && (vOut > 2.25 || (t.rpm < 34 && vOut > 1.25));
      const overWallKO = !inGate && vOut > 6.1;

      if (gateKO || overWallKO) {
        // DRAMATIC RING-OUT VAULT OVER THE RIM!
        t.state = 'ringout';
        if (t.team !== 'p1') totalKOs++;
        t.vy = 2.9 + Math.min(2.2, vOut * 0.35);
        t.vx = nx * Math.max(3.6, vOut * 1.15);
        t.vz = nz * Math.max(3.6, vOut * 1.15);
        hitStopTimer = 0.085;
        camShake = 0.65;
        arena.spawnSparks(t.x, bowlSurfaceY(nr) + 0.35, t.z, 40, 0xffe478, 1.35);
        arena.spawnShockRing(t.x, bowlSurfaceY(nr), t.z, 0xffe478);
        showCallout(overWallKO ? '✦ OVER THE WALL!' : '✦ RING OUT!', true, 1.25);
        continue;
      }

      // Crisp bounce back off walnut bumper wall (or low-speed gate lip)
      t.x = nx * rimLimit;
      t.z = nz * rimLimit;
      if (vOut > 0) {
        const bounce = inGate ? 0.55 : 0.84;
        t.vx -= (1 + bounce) * vOut * nx;
        t.vz -= (1 + bounce) * vOut * nz;
        if (vOut > 1.2) {
          audio.playRimThock(Math.min(1, vOut / 4.5));
          arena.spawnSparks(t.x + nx * t.radius * 0.6, bowlSurfaceY(rimLimit) + 0.25, t.z + nz * t.radius * 0.6, 8, 0xe8b05a, 0.7);
        }
      }
    }

    // Check Spin-Out (RPM Exhausted!)
    if (t.rpm <= 0) {
      t.state = 'spinout';
      if (t.team !== 'p1') totalKOs++;
      audio.playSpinOut();
      showCallout('✦ SPIN OUT!', true, 1.1);
      continue;
    }

    // Update 3D position, visual high-RPM spin & realistic precession lean/wobble!
    const finalR = Math.hypot(t.x, t.z);
    t.y = bowlSurfaceY(finalR);
    t.visual.rootGroup.position.set(t.x, t.y, t.z);

    const spinSpeed = 10 + t.rpm * 0.34;
    t.visual.spinGroup.rotation.y += spinSpeed * dt;

    // Velocity lean + low-RPM precession wobble!
    t.wobblePhase += dt * (7 + (100 - t.rpm) * 0.12);
    const lowRpmWobble = Math.pow(Math.max(0, 1 - t.rpm / 55), 1.6) * 0.42;
    const tiltX = t.vz * 0.055 + Math.sin(t.wobblePhase) * lowRpmWobble;
    const tiltZ = -t.vx * 0.055 + Math.cos(t.wobblePhase) * lowRpmWobble;
    t.visual.tiltGroup.rotation.x += (tiltX - t.visual.tiltGroup.rotation.x) * Math.min(1, dt * 12);
    t.visual.tiltGroup.rotation.z += (tiltZ - t.visual.tiltGroup.rotation.z) * Math.min(1, dt * 12);
  }
}

function animate(nowMs) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  const nowSec = nowMs * 0.001;

  // Hit-stop impact freeze for crunchy arcade-tactile clashes!
  let dt = rawDt;
  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    dt = rawDt * 0.08;
  } else if (gameMode === '1p' && roundPhase === 'fighting' && activeDrags.size > 0) {
    // Subtle 0.52x tactical aim slow-motion while lining up a bank shot or Brass Gate KO!
    dt = rawDt * 0.52;
  }

  updateTops(dt, nowSec);
  if (roundPhase === 'fighting') {
    resolveCollisions();
    updateBell(dt, nowSec);
    checkRoundOutcome();
  } else if (roundPhase === 'roundEnd') {
    roundEndTimer -= rawDt;
    if (roundEndTimer <= 0) {
      if (gameMode === '1p') {
        const p1Alive = tops.some((t) => t.team === 'p1' && t.state === 'alive');
        if (p1Alive && roundIndex < GAUNTLET_ROUNDS.length - 1) {
          roundIndex++;
          setupRound(true);
        } else if (p1Alive) {
          showEndCard(
            true,
            '✦ GRAND ARENA VICTORY',
            'Champion of 2027',
            'You mastered all 3 hand-turned lacquer rivals in the Kintsugi Bowl.'
          );
        } else {
          showEndCard(
            false,
            '✦ ARENA FALLEN',
            `Stopped at Round ${roundIndex + 1}`,
            'Aim rivals toward the 4 gleaming Brass Gates for instant Ring-Outs!'
          );
        }
      } else {
        if (scoreP1 >= 2) {
          showEndCard(true, '✦ 2P PARTY DUEL', 'Crimson Wins!', `Final Score: Crimson ${scoreP1} — ${scoreP2} Azure`);
        } else if (scoreP2 >= 2) {
          showEndCard(true, '✦ 2P PARTY DUEL', 'Azure Wins!', `Final Score: Azure ${scoreP2} — ${scoreP1} Crimson`);
        } else {
          setupRound(true);
        }
      }
    }
  }

  updateAimVisuals();
  arena.updateSparks(rawDt);
  arena.updateShockRings(rawDt);

  // Subtle camera impact shake
  if (camShake > 0.005) {
    camera.position.set(
      baseCamPos.x + (Math.random() - 0.5) * camShake * 0.42,
      baseCamPos.y + (Math.random() - 0.5) * camShake * 0.24,
      baseCamPos.z + (Math.random() - 0.5) * camShake * 0.42
    );
    camera.lookAt(camTarget);
    camShake *= Math.pow(0.004, rawDt);
  } else {
    camera.position.copy(baseCamPos);
    camera.lookAt(camTarget);
  }

  // Callout fade timer
  if (calloutTimer > 0) {
    calloutTimer -= rawDt;
    if (calloutTimer <= 0) calloutEl.classList.remove('visible');
  }

  // Center brass glow breathing
  arena.centerLight.intensity = 0.85 + Math.sin(nowSec * 2.5) * 0.22;

  renderer.render(scene, camera);
}

startNewMatch('1p');
requestAnimationFrame(animate);
