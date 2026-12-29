import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createRng(seed = 2027) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Dark Indigo-Charcoal Woven Kyoto Tatami / Linen Tabletop Texture
function createStudioDeskTexture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = createRng(401);

  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 360);
  g.addColorStop(0.0, '#1f1916');
  g.addColorStop(0.65, '#14100e');
  g.addColorStop(1.0, '#0b0807');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Fine tactile woven linen / tatami cross-grain
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 232, 198, 0.025)' : 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255, 224, 180, 0.018)' : 'rgba(0, 0, 0, 0.12)';
    ctx.fillRect(x, 0, 1.5, size);
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(210, 175, 130, 0.03)' : 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(rng() * size, rng() * size, 2 + rng() * 6, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2. Hand-Turned Keyaki Walnut Arena Bowl Texture (Concentric Wood Rings + Kintsugi Gold Veins + Brass Rings!)
function createWalnutBowlMaps() {
  const size = 1024;
  const alb = makeCanvas(size, size);
  const actx = alb.getContext('2d');
  const bmp = makeCanvas(size, size);
  const bctx = bmp.getContext('2d');
  const rng = createRng(8827);
  const cx = 512;
  const cy = 512;

  // Warm hand-rubbed walnut & honeyed keyaki radial wood tone
  const bg = actx.createRadialGradient(cx, cy, 30, cx, cy, 512);
  bg.addColorStop(0.0, '#784625');
  bg.addColorStop(0.32, '#64381c');
  bg.addColorStop(0.68, '#4e2913');
  bg.addColorStop(0.88, '#381b0c');
  bg.addColorStop(1.0, '#261107');
  actx.fillStyle = bg;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Authentic lathe-turned concentric wood-grain rings!
  for (let r = 18; r < 510; r += 3.2) {
    const wave = Math.sin(r * 0.075) * 0.5 + 0.5;
    actx.strokeStyle = wave > 0.52 ? 'rgba(225, 162, 102, 0.13)' : 'rgba(24, 10, 4, 0.22)';
    actx.lineWidth = 1.2 + rng() * 2.4;
    actx.beginPath();
    actx.arc(cx, cy, r, 0, Math.PI * 2);
    actx.stroke();

    const bv = wave > 0.5 ? 156 : 100;
    bctx.strokeStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  // Organic wood plank grain sweep across the turned bowl
  for (let i = 0; i < 180; i++) {
    const y = rng() * size;
    actx.strokeStyle = rng() > 0.4 ? 'rgba(34, 14, 5, 0.16)' : 'rgba(240, 178, 114, 0.07)';
    actx.lineWidth = 2 + rng() * 7;
    actx.beginPath();
    actx.moveTo(0, y);
    actx.bezierCurveTo(320, y + (rng() - 0.5) * 55, 700, y + (rng() - 0.5) * 55, size, y + (rng() - 0.5) * 28);
    actx.stroke();
  }

  // Hand-inlaid Kintsugi 24K Gold Lacquer Veins radiating gracefully across the walnut!
  function drawKintsugiVein(startAng, lenSteps) {
    let x = cx + Math.cos(startAng) * 98;
    let y = cy + Math.sin(startAng) * 98;
    let ang = startAng;
    actx.beginPath();
    actx.moveTo(x, y);
    bctx.beginPath();
    bctx.moveTo(x, y);
    for (let s = 0; s < lenSteps; s++) {
      ang += (rng() - 0.5) * 0.42;
      const step = 36 + rng() * 28;
      x += Math.cos(ang) * step;
      y += Math.sin(ang) * step;
      actx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    actx.strokeStyle = 'rgba(24, 10, 4, 0.65)';
    actx.lineWidth = 9;
    actx.stroke();

    actx.strokeStyle = '#f2c55c';
    actx.lineWidth = 4.5;
    actx.stroke();

    actx.strokeStyle = '#fff5cc';
    actx.lineWidth = 1.6;
    actx.stroke();

    bctx.strokeStyle = '#f0f0f0';
    bctx.lineWidth = 5;
    bctx.stroke();
  }
  drawKintsugiVein(0.48, 7);
  drawKintsugiVein(2.45, 7);
  drawKintsugiVein(4.32, 6);

  // Subtle inlaid brass arena rings (center vortex zone, battle orbit ring, outer danger track)
  const rings = [
    { r: 108, w: 6, col: '#f2c764' },
    { r: 122, w: 2.2, col: 'rgba(255, 224, 152, 0.6)' },
    { r: 280, w: 3.5, col: 'rgba(242, 198, 102, 0.52)' },
    { r: 414, w: 7, col: 'rgba(232, 178, 84, 0.68)' },
  ];
  for (const ring of rings) {
    actx.strokeStyle = ring.col;
    actx.lineWidth = ring.w;
    actx.beginPath();
    actx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    actx.stroke();

    bctx.strokeStyle = '#d8d8d8';
    bctx.lineWidth = ring.w + 1;
    bctx.beginPath();
    bctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    bctx.stroke();
  }

  // Cardinal Brass Compass Markers aligned with the 4 Rim Knock-Out Gates (N, E, S, W)!
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const tx = cx + Math.cos(a) * 392;
    const ty = cy + Math.sin(a) * 392;
    actx.save();
    actx.translate(tx, ty);
    actx.rotate(a);
    actx.fillStyle = '#fae098';
    actx.beginPath();
    actx.moveTo(22, 0);
    actx.lineTo(-10, -14);
    actx.lineTo(-4, 0);
    actx.lineTo(-10, 14);
    actx.closePath();
    actx.fill();
    actx.restore();
  }

  // Inlaid Center Brass Vortex Crest ("2027" sunburst!)
  const cg = actx.createRadialGradient(cx, cy, 8, cx, cy, 104);
  cg.addColorStop(0, '#fff2bc');
  cg.addColorStop(0.55, '#dca43a');
  cg.addColorStop(1, '#8c5a12');
  actx.fillStyle = cg;
  actx.beginPath();
  actx.arc(cx, cy, 104, 0, Math.PI * 2);
  actx.fill();

  actx.save();
  actx.translate(cx, cy);
  actx.strokeStyle = 'rgba(255, 248, 212, 0.42)';
  actx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    actx.rotate((Math.PI * 2) / 24);
    actx.beginPath();
    actx.moveTo(48, 0);
    actx.lineTo(96, 0);
    actx.stroke();
  }
  actx.restore();

  actx.fillStyle = '#472504';
  actx.font = '800 50px Georgia, "Times New Roman", serif';
  actx.textAlign = 'center';
  actx.textBaseline = 'middle';
  actx.fillText('2027', cx + 1.5, cy + 3);
  actx.fillStyle = '#fff9d8';
  actx.fillText('2027', cx, cy);

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

// 3. Hand-Painted Maki-e Swirl Lacquer Texture for Each Spinning Top (Makes High-RPM Spin Visibly Mesmerizing!)
function createKomaSwirlTexture(baseHex, stripeHex, accentHex, petals = 6) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Concentric hand-painted Maki-e bands (looks awesome wrapped on LatheGeometry UV!)
  // On LatheGeometry: U goes around circumference [0..1], V goes bottom [0] -> top [1]!
  const bands = [
    { y: 18, h: 16, col: accentHex },
    { y: 64, h: 24, col: stripeHex },
    { y: 112, h: 10, col: accentHex },
    { y: 152, h: 28, col: stripeHex },
    { y: 204, h: 14, col: accentHex },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, b.y, size, b.h);
  }

  // Diagonal swirling gold/ivory chevrons around U so spinning RPM is unmistakably visible!
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 7;
  for (let i = 0; i < petals; i++) {
    const x = (i / petals) * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 48, size);
    ctx.stroke();

    // Decorative crescent dots between stripes
    ctx.fillStyle = '#fff8df';
    ctx.beginPath();
    ctx.arc((x + 22) % size, 128, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top face circular swirl inset
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 4. Soft Additive Golden Halo Sprite
function createGlowTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.38, 'rgba(255,228,154,0.45)');
  g.addColorStop(1.0, 'rgba(255,190,90,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Seamless Warm Atelier Dome PMREM (Museum-Grade Specular Reflections on Brass & Clearcoat Lacquer!)
function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();

  const domeCanvas = makeCanvas(512, 256);
  const dctx = domeCanvas.getContext('2d');
  const vg = dctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0.0, '#fff5de');
  vg.addColorStop(0.28, '#ffdca6');
  vg.addColorStop(0.55, '#8c5c32');
  vg.addColorStop(0.78, '#2c180c');
  vg.addColorStop(1.0, '#120905');
  dctx.fillStyle = vg;
  dctx.fillRect(0, 0, 512, 256);

  const blooms = [
    [120, 56, 125, 'rgba(255, 252, 240, 0.90)'],
    [380, 74, 110, 'rgba(255, 210, 140, 0.72)'],
    [256, 28, 160, 'rgba(255, 245, 222, 0.78)'],
  ];
  for (const [bx, by, br, col] of blooms) {
    const bg = dctx.createRadialGradient(bx, by, 4, bx, by, br);
    bg.addColorStop(0, col);
    bg.addColorStop(1, 'rgba(255,240,210,0)');
    dctx.fillStyle = bg;
    dctx.beginPath();
    dctx.arc(bx, by, br, 0, Math.PI * 2);
    dctx.fill();
  }

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 20),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide })
  );
  s.add(dome);

  const rt = pmrem.fromScene(s, 0.04);
  domeTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function createKomaTextures(renderer) {
  const bowl = createWalnutBowlMaps();
  return {
    desk: createStudioDeskTexture(),
    bowlMap: bowl.map,
    bowlBump: bowl.bumpMap,
    swirlCrimson: createKomaSwirlTexture('#9c1222', '#c82034', '#f8d06b', 6),
    swirlAzure: createKomaSwirlTexture('#f0f4fa', '#1d4d9b', '#8cc0f8', 6),
    swirlJade: createKomaSwirlTexture('#0d5e3f', '#1c885d', '#f7be9c', 5),
    swirlObsidian: createKomaSwirlTexture('#1d1b22', '#3a2434', '#f6c858', 8),
    glow: createGlowTexture(),
    envMap: createStudioEnvMap(renderer),
  };
}
