import * as THREE from 'three';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  girderMap: THREE.CanvasTexture;
  girderBump: THREE.CanvasTexture;
  girderRoughness: THREE.CanvasTexture;
  pierMap: THREE.CanvasTexture;
  pierBump: THREE.CanvasTexture;
  pierRoughness: THREE.CanvasTexture;
  railRoughness: THREE.CanvasTexture;
  locoSideMap: THREE.CanvasTexture;
  locoSideBump: THREE.CanvasTexture;
  locoSideRoughness: THREE.CanvasTexture;
  locoRoofMap: THREE.CanvasTexture;
  coachBlueMap: THREE.CanvasTexture;
  coachSideBump: THREE.CanvasTexture;
  coachSideRoughness: THREE.CanvasTexture;
  coachRoofMap: THREE.CanvasTexture;
  coachRoofBump: THREE.CanvasTexture;
  coachRoofRoughness: THREE.CanvasTexture;
  coachWindowNight: THREE.CanvasTexture;
  blanketPlaid: THREE.CanvasTexture;
  blanketFloral: THREE.CanvasTexture;
  blanketWool: THREE.CanvasTexture;
  woodCabin: THREE.CanvasTexture;
  linoleumFloor: THREE.CanvasTexture;
  berthVinyl: THREE.CanvasTexture;
  berthLime: THREE.CanvasTexture;
  magazineTex: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
}

export function disposeTextureBundle(bundle: TextureBundle): void {
  Object.values(bundle).forEach((tex) => {
    if (tex && typeof tex.dispose === 'function') tex.dispose();
  });
}

function createGirderTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(1024, 256);
  const [bc, bctx] = makeCanvas(1024, 256);
  const [rc, rctx] = makeCanvas(1024, 256);
  const rand = seeded(101);

  // Base faded silver-grey/pale steel paint heavily weathered by sea salt & rust
  ctx.fillStyle = '#aeb4b5';
  ctx.fillRect(0, 0, 1024, 256);
  bctx.fillStyle = '#7e7e7e';
  bctx.fillRect(0, 0, 1024, 256);
  rctx.fillStyle = '#a6a6a6'; // ~0.65 semi-weathered painted iron base
  rctx.fillRect(0, 0, 1024, 256);

  // Mottled weathered oxidation patches
  for (let i = 0; i < 480; i++) {
    const x = rand() * 1024;
    const y = rand() * 256;
    const r = 10 + rand() * 38;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rand();
    if (tone < 0.45) {
      g.addColorStop(0, `rgba(118, 66, 38, ${0.12 + rand() * 0.25})`);
      g.addColorStop(1, 'rgba(118, 66, 38, 0)');
      rctx.fillStyle = `rgba(232, 232, 232, ${0.22 + rand() * 0.28})`; // rust = matte rough
      rctx.fillRect(x - r * 0.6, y - r * 0.6, r * 1.2, r * 1.2);
    } else if (tone < 0.78) {
      g.addColorStop(0, `rgba(74, 42, 26, ${0.1 + rand() * 0.22})`);
      g.addColorStop(1, 'rgba(74, 42, 26, 0)');
      rctx.fillStyle = `rgba(218, 218, 218, ${0.2 + rand() * 0.2})`;
      rctx.fillRect(x - r * 0.5, y - r * 0.5, r, r);
    } else {
      g.addColorStop(0, `rgba(195, 200, 198, ${0.12 + rand() * 0.18})`);
      g.addColorStop(1, 'rgba(195, 200, 198, 0)');
      rctx.fillStyle = `rgba(120, 120, 120, ${0.2 + rand() * 0.18})`; // bare salt-worn steel
      rctx.fillRect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8);
    }
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Heavy top & bottom flange dark rust grime
  const topGrad = ctx.createLinearGradient(0, 0, 0, 74);
  topGrad.addColorStop(0, 'rgba(58, 30, 16, 0.92)');
  topGrad.addColorStop(0.5, 'rgba(115, 58, 28, 0.42)');
  topGrad.addColorStop(1, 'rgba(115, 58, 28, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1024, 74);

  const botGrad = ctx.createLinearGradient(0, 196, 0, 256);
  botGrad.addColorStop(0, 'rgba(105, 55, 28, 0)');
  botGrad.addColorStop(1, 'rgba(55, 30, 16, 0.9)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 196, 1024, 60);

  // Vertical plate stiffener seams & rust drip streaks from every rib
  for (let x = 0; x < 1024; x += 64) {
    ctx.fillStyle = 'rgba(52, 34, 24, 0.55)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(205, 210, 212, 0.35)';
    ctx.fillRect(x + 5, 0, 3, 256);

    bctx.fillStyle = '#cfcfcf';
    bctx.fillRect(x, 0, 7, 256);

    // Rust drips alongside stiffener
    const drips = 4 + Math.floor(rand() * 5);
    for (let d = 0; d < drips; d++) {
      const dx = x - 14 + rand() * 32;
      const dh = 65 + rand() * 190;
      const dw = 2 + rand() * 7;
      const dg = ctx.createLinearGradient(0, 0, 0, dh);
      dg.addColorStop(0, `rgba(92, 42, 18, ${0.55 + rand() * 0.35})`);
      dg.addColorStop(0.65, `rgba(128, 62, 26, ${0.28 + rand() * 0.2})`);
      dg.addColorStop(1, 'rgba(128, 62, 26, 0)');
      ctx.fillStyle = dg;
      ctx.fillRect(dx, 6, dw, dh);
    }

    // Rivet rows
    for (let ry = 18; ry < 248; ry += 16) {
      ctx.fillStyle = 'rgba(58, 36, 22, 0.72)';
      ctx.beginPath();
      ctx.arc(x + 12, ry, 2, 0, Math.PI * 2);
      ctx.arc(x - 6, ry, 2, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = '#e5e5e5';
      bctx.beginPath();
      bctx.arc(x + 12, ry, 2.2, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  return {
    map: finalizeTexture(c, 1, 1, true),
    bump: finalizeTexture(bc, 1, 1, false),
    roughness: finalizeTexture(rc, 1, 1, false),
  };
}

function createPierTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);
  const rand = seeded(202);

  // Warm weathered pale grey concrete stone
  ctx.fillStyle = '#aba69a';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#eaeaea'; // dry matte concrete (~0.92 roughness)
  rctx.fillRect(0, 0, 512, 512);

  // Concrete aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = rand() > 0.5 ? 225 : 88;
    const s = 1 + rand() * 2.5;
    ctx.fillStyle = `rgba(${v},${v - 5},${v - 14},${0.06 + rand() * 0.12})`;
    ctx.fillRect(x, y, s, s);
    bctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    bctx.fillRect(x, y, s, s);
  }

  // Horizontal masonry / caisson pour rings
  for (let y = 36; y < 512; y += 58) {
    ctx.fillStyle = 'rgba(62, 58, 50, 0.46)';
    ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = 'rgba(220, 214, 198, 0.25)';
    ctx.fillRect(0, y + 4, 512, 3);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y, 512, 5);

    // Subtle vertical mortar joints
    for (let x = Math.floor(rand() * 30); x < 512; x += 68 + Math.floor(rand() * 18)) {
      ctx.fillStyle = 'rgba(68, 63, 55, 0.22)';
      ctx.fillRect(x, y - 58, 2, 58);
      bctx.fillStyle = '#555555';
      bctx.fillRect(x, y - 58, 2, 58);
    }
  }

  // Vertical water/salt runoff streaks
  for (let i = 0; i < 85; i++) {
    const x = rand() * 512;
    const w = 4 + rand() * 14;
    const h = 110 + rand() * 360;
    const dark = rand() > 0.35;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, dark ? 'rgba(60, 56, 46, 0.32)' : 'rgba(130, 86, 46, 0.22)');
    g.addColorStop(1, 'rgba(60, 56, 46, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, rand() * 80, w, h);
  }

  // Dark wet tidal band & mossy sea algae stain along pier bottom
  const wet = ctx.createLinearGradient(0, 320, 0, 512);
  wet.addColorStop(0, 'rgba(54, 62, 52, 0)');
  wet.addColorStop(0.55, 'rgba(44, 56, 44, 0.56)');
  wet.addColorStop(1, 'rgba(26, 38, 30, 0.92)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, 320, 512, 192);

  // Wet stone lowers roughness markedly so sea spray glints along tidal zone
  const rWet = rctx.createLinearGradient(0, 320, 0, 512);
  rWet.addColorStop(0, 'rgba(72, 72, 72, 0)');
  rWet.addColorStop(0.6, 'rgba(72, 72, 72, 0.65)');
  rWet.addColorStop(1, 'rgba(52, 52, 52, 0.95)');
  rctx.fillStyle = rWet;
  rctx.fillRect(0, 320, 512, 192);

  return {
    map: finalizeTexture(c, 2, 1, true),
    bump: finalizeTexture(bc, 2, 1, false),
    roughness: finalizeTexture(rc, 2, 1, false),
  };
}

function createRailRoughnessTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  const rand = seeded(252);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y += 2) {
    const shade = 80 + Math.floor(rand() * 75);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 2);
  }
  return finalizeTexture(c, 4, 1, false);
}

function createLocoTextures(): {
  side: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(1024, 512);
  const [bc, bctx] = makeCanvas(1024, 512);
  const [rc, rctx] = makeCanvas(1024, 512);
  const rand = seeded(303);

  // Classic Indian Railways WDM diesel deep forest green
  ctx.fillStyle = '#1f4931';
  ctx.fillRect(0, 0, 1024, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 1024, 512);
  rctx.fillStyle = '#7a7a7a'; // satin enamel ~0.48 roughness
  rctx.fillRect(0, 0, 1024, 512);

  // Subtle grime & oil weathering variation
  for (let i = 0; i < 420; i++) {
    const x = rand() * 1024;
    const y = rand() * 512;
    const r = 16 + rand() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(10,22,14,0.18)' : 'rgba(56,96,68,0.12)');
    g.addColorStop(1, 'rgba(10,22,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Cream / pale yellow livery bands along lower & middle waist
  ctx.fillStyle = '#ddd79c';
  ctx.fillRect(0, 308, 1024, 24);
  ctx.fillRect(0, 344, 1024, 16);
  ctx.fillStyle = '#183825';
  ctx.fillRect(0, 360, 1024, 152);

  // Subtle panel seam lines & vertical oil grime
  for (let x = 48; x < 1024; x += 68) {
    ctx.fillStyle = 'rgba(10, 22, 14, 0.35)';
    ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(215, 225, 200, 0.08)';
    ctx.fillRect(x + 2, 0, 2, 512);
    bctx.fillStyle = '#4a4a4a';
    bctx.fillRect(x, 0, 3, 512);
    rctx.fillStyle = '#b4b4b4';
    rctx.fillRect(x - 1, 0, 5, 512);
  }

  // Recessed dark louvered radiator grille bays
  ctx.fillStyle = '#14261c';
  ctx.fillRect(72, 118, 220, 116);
  ctx.fillRect(320, 148, 120, 86);
  bctx.fillStyle = '#262626';
  bctx.fillRect(72, 118, 220, 116);
  bctx.fillRect(320, 148, 120, 86);
  rctx.fillStyle = '#cfcfcf';
  rctx.fillRect(72, 118, 220, 116);
  rctx.fillRect(320, 148, 120, 86);
  ctx.strokeStyle = 'rgba(195, 205, 185, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 118, 220, 116);
  ctx.strokeRect(320, 148, 120, 86);
  for (let ly = 128; ly < 230; ly += 8) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(76, ly, 212, 2);
    bctx.fillStyle = '#bcbcbc';
    bctx.fillRect(76, ly, 212, 3);
  }
  for (let ly = 158; ly < 230; ly += 8) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(324, ly, 112, 2);
    bctx.fillStyle = '#bcbcbc';
    bctx.fillRect(324, ly, 112, 3);
  }

  // Painted TIDELINE & road number 4207
  ctx.fillStyle = '#f0ecd0';
  ctx.font = '700 42px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDELINE', 515, 258);
  ctx.font = '700 32px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('4207', 815, 286);

  // Subtle exhaust soot band near top edge
  const soot = ctx.createLinearGradient(0, 0, 0, 120);
  soot.addColorStop(0, 'rgba(14, 15, 13, 0.65)');
  soot.addColorStop(1, 'rgba(14, 15, 13, 0)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, 1024, 120);

  const rSoot = rctx.createLinearGradient(0, 0, 0, 120);
  rSoot.addColorStop(0, 'rgba(225, 225, 225, 0.85)');
  rSoot.addColorStop(1, 'rgba(225, 225, 225, 0)');
  rctx.fillStyle = rSoot;
  rctx.fillRect(0, 0, 1024, 120);

  // Roof texture
  const [rcf, rctx2] = makeCanvas(512, 256);
  rctx2.fillStyle = '#2c4134';
  rctx2.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    const r = 18 + rand() * 44;
    const g = rctx2.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.35 ? 'rgba(28, 25, 22, 0.42)' : 'rgba(92, 68, 48, 0.25)');
    g.addColorStop(1, 'rgba(28, 25, 22, 0)');
    rctx2.fillStyle = g;
    rctx2.fillRect(x - r, y - r, r * 2, r * 2);
  }

  return {
    side: finalizeTexture(c, 1, 1, true),
    bump: finalizeTexture(bc, 1, 1, false),
    roughness: finalizeTexture(rc, 1, 1, false),
    roof: finalizeTexture(rcf, 1, 1, true),
  };
}

function createCoachTextures(): {
  blue: THREE.CanvasTexture;
  sideBump: THREE.CanvasTexture;
  sideRoughness: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  roofRoughness: THREE.CanvasTexture;
  winNight: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(1024, 512);
  const [bc, bctx] = makeCanvas(1024, 512);
  const [src, srctx] = makeCanvas(1024, 512);
  const rand = seeded(404);

  // Iconic faded Indian Railways steel-blue lower body + pale ice-blue window band
  ctx.fillStyle = '#255286';
  ctx.fillRect(0, 0, 1024, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 1024, 512);
  srctx.fillStyle = '#6c6c6c'; // painted steel ~0.42 base roughness before clearcoat
  srctx.fillRect(0, 0, 1024, 512);

  // Upper window band
  ctx.fillStyle = '#b9c9d6';
  ctx.fillRect(0, 112, 1024, 188);
  // Subtle panel corrugation seams on coach flanks
  for (let x = 0; x < 1024; x += 128) {
    bctx.fillStyle = '#5a5a5a';
    bctx.fillRect(x, 0, 2, 512);
    srctx.fillStyle = '#a8a8a8';
    srctx.fillRect(x, 0, 3, 512);
  }
  for (let y = 330; y < 480; y += 36) {
    bctx.fillStyle = '#929292';
    bctx.fillRect(0, y, 1024, 4);
    bctx.fillStyle = '#6e6e6e';
    bctx.fillRect(0, y + 4, 1024, 3);
  }
  // Dark roof drip gutter band & lower skirt
  ctx.fillStyle = '#1b3e67';
  ctx.fillRect(0, 0, 1024, 62);
  ctx.fillRect(0, 300, 1024, 30);
  // Subtle crisp pale cream accent stripe below windows
  ctx.fillStyle = '#d9e3e8';
  ctx.fillRect(0, 294, 1024, 8);
  ctx.fillRect(0, 108, 1024, 6);

  // Weathering rain streaks & rust/dust mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * 1024;
    const y = rand() * 512;
    const r = 12 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const v = rand();
    if (v < 0.5) {
      g.addColorStop(0, 'rgba(20, 30, 44, 0.14)');
      g.addColorStop(1, 'rgba(20, 30, 44, 0)');
    } else if (v < 0.8) {
      g.addColorStop(0, 'rgba(130, 96, 68, 0.08)');
      g.addColorStop(1, 'rgba(130, 96, 68, 0)');
    } else {
      g.addColorStop(0, 'rgba(220, 228, 232, 0.1)');
      g.addColorStop(1, 'rgba(220, 228, 232, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Vertical soot/rain streaks underneath windows & roof seam
  for (let i = 0; i < 120; i++) {
    const x = rand() * 1024;
    const w = 2 + rand() * 8;
    const h = 40 + rand() * 150;
    const g = ctx.createLinearGradient(0, 286, 0, 286 + h);
    g.addColorStop(0, `rgba(28, 36, 46, ${0.14 + rand() * 0.16})`);
    g.addColorStop(1, 'rgba(28, 36, 46, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 286, w, h);
  }

  // Lower skirt grime from ballast & sea mist
  const skirt = ctx.createLinearGradient(0, 420, 0, 512);
  skirt.addColorStop(0, 'rgba(30, 28, 26, 0)');
  skirt.addColorStop(1, 'rgba(26, 22, 18, 0.65)');
  ctx.fillStyle = skirt;
  ctx.fillRect(0, 420, 1024, 92);

  const rSkirt = srctx.createLinearGradient(0, 410, 0, 512);
  rSkirt.addColorStop(0, 'rgba(218, 218, 218, 0)');
  rSkirt.addColorStop(1, 'rgba(218, 218, 218, 0.9)');
  srctx.fillStyle = rSkirt;
  srctx.fillRect(0, 410, 1024, 102);

  // Subtle center nameplate band
  ctx.fillStyle = 'rgba(225, 234, 240, 0.55)';
  ctx.font = '700 26px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDELINE', 512, 372);

  // Corrugated dusty metallic coach roof
  const [rc, rctx] = makeCanvas(1024, 256);
  const [rbc, rbctx] = makeCanvas(1024, 256);
  const [rrc, rrctx] = makeCanvas(1024, 256);
  rctx.fillStyle = '#8b9196';
  rctx.fillRect(0, 0, 1024, 256);
  rbctx.fillStyle = '#808080';
  rbctx.fillRect(0, 0, 1024, 256);
  rrctx.fillStyle = '#a8a8a8';
  rrctx.fillRect(0, 0, 1024, 256);

  // Longitudinal ribs
  for (let y = 0; y < 256; y += 8) {
    rctx.fillStyle = 'rgba(255,255,255,0.08)';
    rctx.fillRect(0, y, 1024, 2);
    rctx.fillStyle = 'rgba(40,45,50,0.12)';
    rctx.fillRect(0, y + 4, 1024, 2);
    rbctx.fillStyle = '#b6b6b6';
    rbctx.fillRect(0, y, 1024, 3);
    rbctx.fillStyle = '#525252';
    rbctx.fillRect(0, y + 4, 1024, 3);
  }
  // Dust & rust patches on roof
  for (let i = 0; i < 360; i++) {
    const x = rand() * 1024;
    const y = rand() * 256;
    const r = 16 + rand() * 48;
    const g = rctx.createRadialGradient(x, y, 2, x, y, r);
    const col = rand() > 0.4 ? '122, 102, 82' : '54, 52, 48';
    g.addColorStop(0, `rgba(${col}, ${0.12 + rand() * 0.22})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    rctx.fillStyle = g;
    rctx.fillRect(x - r, y - r, r * 2, r * 2);
    rrctx.fillStyle = 'rgba(224,224,224,0.22)';
    rrctx.fillRect(x - r * 0.5, y - r * 0.5, r, r);
  }
  // Diesel exhaust dark stripe near coach ends
  const endL = rctx.createLinearGradient(0, 0, 190, 0);
  endL.addColorStop(0, 'rgba(32, 30, 28, 0.72)');
  endL.addColorStop(1, 'rgba(32, 30, 28, 0)');
  rctx.fillStyle = endL;
  rctx.fillRect(0, 0, 190, 256);
  const endR = rctx.createLinearGradient(1024, 0, 834, 0);
  endR.addColorStop(0, 'rgba(32, 30, 28, 0.72)');
  endR.addColorStop(1, 'rgba(32, 30, 28, 0)');
  rctx.fillStyle = endR;
  rctx.fillRect(834, 0, 190, 256);

  // Warm interior night window texture (with gentle curtains / silhouette depth)
  const [wc, wctx] = makeCanvas(128, 128);
  const wg = wctx.createLinearGradient(0, 0, 0, 128);
  wg.addColorStop(0, '#ffe3a6');
  wg.addColorStop(0.55, '#f2b869');
  wg.addColorStop(1, '#c87e3c');
  wctx.fillStyle = wg;
  wctx.fillRect(0, 0, 128, 128);
  // Window bars
  wctx.fillStyle = 'rgba(38, 32, 28, 0.65)';
  for (let by = 32; by < 120; by += 26) wctx.fillRect(0, by, 128, 4);
  wctx.fillStyle = 'rgba(42, 30, 24, 0.32)';
  wctx.fillRect(0, 0, 18, 128);
  wctx.fillRect(110, 0, 18, 128);

  return {
    blue: finalizeTexture(c, 1, 1, true),
    sideBump: finalizeTexture(bc, 1, 1, false),
    sideRoughness: finalizeTexture(src, 1, 1, false),
    roof: finalizeTexture(rc, 1, 1, true),
    roofBump: finalizeTexture(rbc, 1, 1, false),
    roofRoughness: finalizeTexture(rrc, 1, 1, false),
    winNight: finalizeTexture(wc, 1, 1, true),
  };
}

function createFabricTextures() {
  // 1) Blue-white plaid cotton sheet/blanket (Sleeper bay left!)
  const [pc, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#dce4ec';
  pctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    pctx.fillStyle = 'rgba(72, 118, 166, 0.45)';
    pctx.fillRect(x, 0, 14, 256);
    pctx.fillStyle = 'rgba(45, 82, 122, 0.35)';
    pctx.fillRect(x + 20, 0, 4, 256);
  }
  for (let y = 0; y < 256; y += 32) {
    pctx.fillStyle = 'rgba(72, 118, 166, 0.45)';
    pctx.fillRect(0, y, 256, 14);
    pctx.fillStyle = 'rgba(45, 82, 122, 0.35)';
    pctx.fillRect(0, y + 20, 256, 4);
  }

  // 2) Cream floral diamond printed cotton sheet (Sleeper bay right!)
  const [fc, fctx] = makeCanvas(256, 256);
  fctx.fillStyle = '#e7dfd2';
  fctx.fillRect(0, 0, 256, 256);
  fctx.strokeStyle = 'rgba(130, 108, 86, 0.25)';
  fctx.lineWidth = 1.5;
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      // Subtle diamond floral motif
      fctx.beginPath();
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const px = x + Math.cos(ang) * 14;
        const py = y + Math.sin(ang) * 14;
        fctx.moveTo(x, y);
        fctx.lineTo(px, py);
      }
      fctx.stroke();
      fctx.fillStyle = '#385878';
      fctx.beginPath();
      fctx.arc(x, y, 7, 0, Math.PI * 2);
      fctx.fill();
      fctx.fillStyle = '#b98f5c';
      fctx.beginPath();
      fctx.arc(x, y, 3, 0, Math.PI * 2);
      fctx.fill();
    }
  }

  // 3) Soft grey-taupe AC wool blanket
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#6f6c68';
  wctx.fillRect(0, 0, 256, 256);
  const rand = seeded(505);
  for (let i = 0; i < 4000; i++) {
    const v = 90 + Math.floor(rand() * 42);
    wctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.22)`;
    wctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  // 4) Warm birch wood laminate (1A cabins)
  const [wdc, wdctx] = makeCanvas(256, 256);
  wdctx.fillStyle = '#d8be98';
  wdctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const tone = Math.sin(y * 0.14) * 10 + (rand() - 0.5) * 10;
    wdctx.fillStyle = `rgba(${162 + tone}, ${126 + tone}, ${86 + tone}, 0.25)`;
    wdctx.fillRect(0, y, 256, 2);
  }

  // 5) Coach floor speckled linoleum
  const [flc, flctx] = makeCanvas(256, 256);
  flctx.fillStyle = '#6c7a86';
  flctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const c = rand() > 0.5 ? 'rgba(220,226,232,0.12)' : 'rgba(30,38,44,0.14)';
    flctx.fillStyle = c;
    flctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  // 6) Blue vinyl berth mattress & Lime accent berth cover
  const [bvc, bvctx] = makeCanvas(256, 256);
  bvctx.fillStyle = '#4e7ea8';
  bvctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    bvctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(15,30,48,0.06)';
    bvctx.fillRect(rand() * 256, rand() * 256, 3, 2);
  }

  const [blc, blctx] = makeCanvas(256, 256);
  blctx.fillStyle = '#cde034';
  blctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    blctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(65,80,10,0.07)';
    blctx.fillRect(rand() * 256, rand() * 256, 3, 2);
  }

  // 7) "SAGAR" Chair Car pocket magazine!
  const [mgc, mgctx] = makeCanvas(128, 176);
  mgctx.fillStyle = '#5394c4';
  mgctx.fillRect(0, 0, 128, 176);
  mgctx.fillStyle = '#e7d85c';
  mgctx.beginPath();
  mgctx.arc(64, 108, 36, 0, Math.PI * 2);
  mgctx.fill();
  mgctx.fillStyle = '#1f537a';
  mgctx.fillRect(0, 118, 128, 58);
  mgctx.fillStyle = '#f5f5ef';
  mgctx.font = '700 26px "Barlow Condensed", sans-serif';
  mgctx.textAlign = 'center';
  mgctx.fillText('SAGAR', 64, 42);

  // 8) Soft diesel smoke puff sprite
  const [smc, smctx] = makeCanvas(128, 128);
  const sg = smctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(92, 96, 102, 0.55)');
  sg.addColorStop(0.5, 'rgba(116, 120, 128, 0.25)');
  sg.addColorStop(1, 'rgba(130, 134, 140, 0)');
  smctx.fillStyle = sg;
  smctx.fillRect(0, 0, 128, 128);

  return {
    blanketPlaid: finalizeTexture(pc, 2, 2, true),
    blanketFloral: finalizeTexture(fc, 2, 2, true),
    blanketWool: finalizeTexture(wc, 2, 2, true),
    woodCabin: finalizeTexture(wdc, 1, 1, true),
    linoleumFloor: finalizeTexture(flc, 8, 2, true),
    berthVinyl: finalizeTexture(bvc, 2, 1, true),
    berthLime: finalizeTexture(blc, 2, 1, true),
    magazineTex: finalizeTexture(mgc, 1, 1, true),
    smokePuff: finalizeTexture(smc, 1, 1, true),
  };
}

export function buildTextureBundle(): TextureBundle {
  const girder = createGirderTextures();
  const pier = createPierTextures();
  const railRoughness = createRailRoughnessTexture();
  const loco = createLocoTextures();
  const coach = createCoachTextures();
  const fabrics = createFabricTextures();

  return {
    girderMap: girder.map,
    girderBump: girder.bump,
    girderRoughness: girder.roughness,
    pierMap: pier.map,
    pierBump: pier.bump,
    pierRoughness: pier.roughness,
    railRoughness,
    locoSideMap: loco.side,
    locoSideBump: loco.bump,
    locoSideRoughness: loco.roughness,
    locoRoofMap: loco.roof,
    coachBlueMap: coach.blue,
    coachSideBump: coach.sideBump,
    coachSideRoughness: coach.sideRoughness,
    coachRoofMap: coach.roof,
    coachRoofBump: coach.roofBump,
    coachRoofRoughness: coach.roofRoughness,
    coachWindowNight: coach.winNight,
    ...fabrics,
  };
}
