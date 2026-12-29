import * as THREE from 'three';
import { LOCO_X } from '../data/trainData';
import type { TextureBundle } from './textures';

interface SmokeParticle {
  sprite: THREE.Sprite;
  age: number;
  life: number;
  driftZ: number;
  riseY: number;
}

export class DieselLocomotive {
  public group: THREE.Group;
  private wheels: THREE.Mesh[] = [];
  private smokeParticles: SmokeParticle[] = [];
  private headlightCones: THREE.Mesh[] = [];
  private headlightBulbs: THREE.MeshStandardMaterial[] = [];
  private cabGlowMat: THREE.MeshStandardMaterial;
  private spotLight: THREE.SpotLight;

  constructor(scene: THREE.Scene, tex: TextureBundle) {
    this.group = new THREE.Group();
    this.group.position.set(LOCO_X, 0, 0);
    scene.add(this.group);

    // Physical clearcoated enamel paint on diesel locomotive exteriors
    const sideMat = new THREE.MeshPhysicalMaterial({
      map: tex.locoSideMap,
      bumpMap: tex.locoSideBump,
      bumpScale: 0.035,
      roughnessMap: tex.locoSideRoughness,
      roughness: 1.0,
      metalness: 0.3,
      clearcoat: 0.38,
      clearcoatRoughness: 0.36,
      envMapIntensity: 1.15,
    });
    const greenSolid = new THREE.MeshPhysicalMaterial({
      color: '#1f4931',
      roughness: 0.5,
      metalness: 0.28,
      clearcoat: 0.34,
      clearcoatRoughness: 0.38,
      envMapIntensity: 1.1,
    });
    const darkGreen = new THREE.MeshPhysicalMaterial({
      color: '#173624',
      roughness: 0.62,
      metalness: 0.32,
      clearcoat: 0.22,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.95,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: tex.locoRoofMap,
      roughness: 0.78,
      metalness: 0.26,
      envMapIntensity: 0.85,
    });
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: '#dcd69c',
      roughness: 0.48,
      metalness: 0.14,
      clearcoat: 0.28,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.0,
    });
    const redMat = new THREE.MeshPhysicalMaterial({
      color: '#a33728',
      roughness: 0.54,
      metalness: 0.28,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
      envMapIntensity: 1.0,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#6b7278',
      roughness: 0.32,
      metalness: 0.86,
      envMapIntensity: 1.35,
    });
    const railWhiteMat = new THREE.MeshStandardMaterial({
      color: '#dfe3df',
      roughness: 0.36,
      metalness: 0.64,
      envMapIntensity: 1.2,
    });
    const underMat = new THREE.MeshStandardMaterial({
      color: '#1e2123',
      roughness: 0.84,
      metalness: 0.42,
      envMapIntensity: 0.75,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#122634',
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.92,
      envMapIntensity: 1.65,
    });

    // Main underframe deck running length (18.2m long, 3.16m wide)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.52, 3.18), darkGreen);
    frame.position.set(0, 1.48, 0);
    frame.castShadow = true;
    frame.receiveShadow = true;
    this.group.add(frame);

    // Cream side sill trim
    const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(18.04, 0.14, 3.22), creamMat);
    sillTrim.position.set(0, 1.66, 0);
    this.group.add(sillTrim);

    // Long rear diesel hood (-X side)
    const hoodMaterials = [greenSolid, greenSolid, roofMat, underMat, sideMat, sideMat];
    const longHood = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.38, 2.16), hoodMaterials);
    longHood.position.set(-2.5, 2.92, 0);
    longHood.castShadow = true;
    longHood.receiveShadow = true;
    this.group.add(longHood);

    // Chamfered roof crown over long hood
    const hoodRoof = new THREE.Mesh(new THREE.BoxGeometry(10.58, 0.28, 1.85), roofMat);
    hoodRoof.position.set(-2.5, 4.22, 0);
    this.group.add(hoodRoof);

    // Roof radiator fans & exhaust stack
    for (const fx of [-5.8, -4.1]) {
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.24, 14), steelMat);
      fanRing.position.set(fx, 4.44, 0);
      this.group.add(fanRing);
    }
    const exhaust = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.92), underMat);
    exhaust.position.set(-0.6, 4.5, 0);
    this.group.add(exhaust);

    // Elevated Driver Cab (+X middle-front)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.86, 3.02), greenSolid);
    cab.position.set(4.15, 3.16, 0);
    cab.castShadow = true;
    cab.receiveShadow = true;
    this.group.add(cab);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.34, 3.06), roofMat);
    cabRoof.position.set(4.15, 4.68, 0);
    this.group.add(cabRoof);

    // Cream stripe wrapped around cab waist
    const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(3.29, 0.2, 3.06), creamMat);
    cabStripe.position.set(4.15, 2.38, 0);
    this.group.add(cabStripe);

    // Side & front cab windshields with warm emissive cab accent
    this.cabGlowMat = new THREE.MeshStandardMaterial({
      color: '#2c2216',
      emissive: new THREE.Color('#ffca74'),
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0.0,
      roughness: 0.4,
      metalness: 0.0,
    });
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.06), glassMat);
      sw.position.set(4.55, 3.74, side * 1.52);
      this.group.add(sw);
      const swGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.84), this.cabGlowMat);
      swGlow.position.set(4.55, 3.74, side * 1.56);
      if (side < 0) swGlow.rotation.y = Math.PI;
      this.group.add(swGlow);
    }
    for (const fz of [-0.66, 0.66]) {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.92), glassMat);
      fw.position.set(5.78, 3.82, fz);
      this.group.add(fw);
    }

    // Twin cab-brow illuminated number boards (4207)
    for (const nz of [-0.62, 0.62]) {
      const nb = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.34, 0.62),
        new THREE.MeshBasicMaterial({ color: '#ece9d2' })
      );
      nb.position.set(5.82, 4.46, nz);
      this.group.add(nb);
    }

    // Short Front Nose Hood (+X front)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.98, 2.12), greenSolid);
    nose.position.set(7.05, 2.72, 0);
    nose.castShadow = true;
    this.group.add(nose);

    const noseRoof = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 1.78), roofMat);
    noseRoof.position.set(7.05, 3.8, 0);
    this.group.add(noseRoof);

    // Cream nose chevron / wraparound stripes
    const noseBand1 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 2.16), creamMat);
    noseBand1.position.set(7.05, 2.38, 0);
    this.group.add(noseBand1);
    const noseBand2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 2.16), creamMat);
    noseBand2.position.set(7.05, 2.76, 0);
    this.group.add(noseBand2);

    // Front Nose Twin Headlights + Lower Marker Lamps
    const headBulbPositions = [
      [8.38, 3.12, -0.52],
      [8.38, 3.12, 0.52],
    ];
    for (const [hx, hy, hz] of headBulbPositions) {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.24, 12), underMat);
      housing.rotation.z = Math.PI / 2;
      housing.position.set(hx - 0.04, hy, hz);
      this.group.add(housing);

      const bMat = new THREE.MeshStandardMaterial({
        color: '#fff6da',
        emissive: new THREE.Color('#ffe19c'),
        emissiveIntensity: 0.8,
        roughness: 0.15,
        metalness: 0.05,
      });
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), bMat);
      bulb.rotation.y = Math.PI / 2;
      bulb.position.set(hx + 0.09, hy, hz);
      this.group.add(bulb);
      this.headlightBulbs.push(bMat);

      // Volumetric headlight cone (visible at dusk/night!)
      const coneGeo = new THREE.ConeGeometry(4.4, 34, 16, 1, true);
      coneGeo.translate(0, -17, 0);
      coneGeo.rotateZ(Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        color: '#ffeec4',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(hx + 0.1, hy, hz);
      this.group.add(cone);
      this.headlightCones.push(cone);
    }

    // Real dynamic SpotLight casting beam onto the rusty iron rails ahead at night
    this.spotLight = new THREE.SpotLight('#fff0c8', 0, 56, Math.PI / 7, 0.55, 1.3);
    this.spotLight.position.set(8.6, 3.2, 0);
    this.spotLight.target.position.set(36, -0.5, 0);
    this.group.add(this.spotLight, this.spotLight.target);

    // Vermilion-red front & rear buffer beams + cowcatcher cattle guard + buffers
    for (const endDir of [1, -1]) {
      const bx = endDir * 9.02;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 3.12), redMat);
      beam.position.set(bx, 1.24, 0);
      this.group.add(beam);

      // Twin classic round buffers
      for (const bz of [-0.94, 0.94]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.62, 10), underMat);
        stem.rotation.z = Math.PI / 2;
        stem.position.set(bx + endDir * 0.28, 1.26, bz);
        this.group.add(stem);

        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), steelMat);
        disc.rotation.z = Math.PI / 2;
        disc.position.set(bx + endDir * 0.6, 1.26, bz);
        this.group.add(disc);
      }

      // Striped cattle guard / cowcatcher at front
      if (endDir === 1) {
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.68, 2.55), redMat);
        guard.position.set(bx + 0.18, 0.66, 0);
        guard.rotation.z = 0.28;
        this.group.add(guard);
        for (let gz = -1.0; gz <= 1.0; gz += 0.28) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.06), creamMat);
          bar.position.set(bx + 0.22, 0.66, gz);
          bar.rotation.z = 0.28;
          this.group.add(bar);
        }
      }
    }

    // Stainless safety handrails along both running boards & nose platform
    const railPostGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.05, 6);
    for (const side of [-1, 1]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.055, 0.055), railWhiteMat);
      topRail.position.set(0, 2.74, side * 1.54);
      this.group.add(topRail);
      for (let px = -8.6; px <= 8.6; px += 2.15) {
        if (px > 2.4 && px < 5.6) continue; // cab doorway
        const post = new THREE.Mesh(railPostGeo, railWhiteMat);
        post.position.set(px, 2.22, side * 1.54);
        this.group.add(post);
      }
    }
    // Front nose cross handrail
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 3.08), railWhiteMat);
    frontBar.position.set(8.88, 2.74, 0);
    this.group.add(frontBar);
    for (const pz of [-1.45, -0.5, 0.5, 1.45]) {
      const p = new THREE.Mesh(railPostGeo, railWhiteMat);
      p.position.set(8.88, 2.22, pz);
      this.group.add(p);
    }

    // Underbody slung fuel tank & compressed air cylinders
    const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.92, 2.5), underMat);
    fuelTank.position.set(0, 0.86, 0);
    this.group.add(fuelTank);

    // Twin 3-axle Co-Co Bogies with 6 spinning flanged wheels per bogie!
    const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.16, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const flangeGeo = new THREE.CylinderGeometry(0.61, 0.61, 0.05, 16);
    flangeGeo.rotateX(Math.PI / 2);

    for (const bogieX of [-5.2, 5.1]) {
      const bogieFrame = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.42, 2.42), underMat);
      bogieFrame.position.set(bogieX, 0.72, 0);
      this.group.add(bogieFrame);

      for (const side of [-1, 1]) {
        const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.36, 0.24), steelMat);
        sideBeam.position.set(bogieX, 0.62, side * 1.16);
        this.group.add(sideBeam);
      }

      for (const ax of [-1.62, 0, 1.62]) {
        for (const side of [-1, 1]) {
          const wheel = new THREE.Mesh(wheelGeo, steelMat);
          wheel.position.set(bogieX + ax, 0.54, side * 0.84);
          this.group.add(wheel);
          this.wheels.push(wheel);

          const fl = new THREE.Mesh(flangeGeo, steelMat);
          fl.position.set(bogieX + ax, 0.54, side * 0.75);
          this.group.add(fl);
        }
      }
    }

    // Soft exhaust diesel smoke plumes trailing backward from stack
    for (let i = 0; i < 16; i++) {
      const smMat = new THREE.SpriteMaterial({
        map: tex.smokePuff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(smMat);
      this.group.add(sprite);
      this.smokeParticles.push({
        sprite,
        age: (i / 16) * 2.8,
        life: 2.8,
        driftZ: (Math.random() - 0.5) * 0.6,
        riseY: 0.7 + Math.random() * 0.55,
      });
    }
  }

  public update(dt: number, trainSpeed: number, lampGlow: number, scrollX = 0): void {
    // Spin all locomotive wheels matching bridge speed (v / r)
    const omega = trainSpeed / 0.54;
    for (const w of this.wheels) {
      w.rotation.z -= omega * dt;
    }

    // Subtle suspension bounce and roll synced to bridge distance for lifelike motion
    const speedFactor = Math.min(1, trainSpeed / 6.4);
    this.group.position.y = Math.sin(scrollX * 0.42) * 0.018 * speedFactor;
    this.group.rotation.x = Math.sin(scrollX * 0.21 + 0.7) * 0.003 * speedFactor;

    // Smooth headlight intensity, cab glow, and volumetric beams
    const beamOpacity = Math.max(0.0, (lampGlow - 0.12) * 0.34);
    for (const cone of this.headlightCones) {
      (cone.material as THREE.MeshBasicMaterial).opacity = beamOpacity;
    }
    this.spotLight.intensity = lampGlow * 42.0;
    this.cabGlowMat.opacity = lampGlow * 0.72;
    this.cabGlowMat.emissiveIntensity = 0.25 + lampGlow * 1.9;

    for (const bm of this.headlightBulbs) {
      bm.emissiveIntensity = 0.65 + lampGlow * 3.8;
    }

    // Animate drifting diesel smoke plume trailing toward -X
    for (const p of this.smokeParticles) {
      p.age += dt;
      if (p.age >= p.life) {
        p.age = 0;
        p.driftZ = (Math.random() - 0.5) * 0.8;
      }
      const u = p.age / p.life;
      p.sprite.position.set(
        -0.6 - u * (7.5 + trainSpeed * 0.9),
        4.65 + u * p.riseY * 2.1,
        u * p.driftZ * 1.4
      );
      const scale = 0.7 + u * 3.1;
      p.sprite.scale.set(scale * 1.35, scale, 1);
      const alpha = Math.sin(u * Math.PI) * 0.26 * (1 - lampGlow * 0.25);
      (p.sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, alpha);
    }
  }

  public dispose(): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        geos.add(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
        else mats.add(obj.material);
      } else if (obj instanceof THREE.Sprite) {
        mats.add(obj.material);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
}
