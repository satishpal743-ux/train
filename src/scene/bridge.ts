import * as THREE from 'three';
import type { TextureBundle } from './textures';

export const PIER_SPACING = 20;
const NUM_SPANS = 28; // covers 560 meters continuously

export class SeaBridgeSystem {
  public group: THREE.Group;
  public liftSpanGroup: THREE.Group;
  private spans: THREE.Group[] = [];
  private halfLength = (NUM_SPANS * PIER_SPACING) / 2;

  constructor(scene: THREE.Scene, tex: TextureBundle) {
    this.group = new THREE.Group();
    scene.add(this.group);

    // Shared PBR materials (weathered iron girders, cast stone piers, timber sleepers, brushed steel rails)
    const girderMat = new THREE.MeshStandardMaterial({
      map: tex.girderMap,
      bumpMap: tex.girderBump,
      bumpScale: 0.065,
      roughnessMap: tex.girderRoughness,
      roughness: 1.0,
      metalness: 0.44,
      envMapIntensity: 0.9,
    });
    const rustDarkMat = new THREE.MeshStandardMaterial({
      color: '#4e3123',
      roughness: 0.84,
      metalness: 0.48,
      envMapIntensity: 0.72,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: '#6b4d3c',
      roughnessMap: tex.railRoughness,
      roughness: 0.95,
      metalness: 0.78,
      envMapIntensity: 1.15,
    });
    const railTopMat = new THREE.MeshStandardMaterial({
      color: '#c8cfd4',
      roughness: 0.19,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });
    const sleeperMat = new THREE.MeshStandardMaterial({
      color: '#423024',
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.5,
    });
    const pierMat = new THREE.MeshStandardMaterial({
      map: tex.pierMap,
      bumpMap: tex.pierBump,
      bumpScale: 0.095,
      roughnessMap: tex.pierRoughness,
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.75,
    });
    const pierCapMat = new THREE.MeshStandardMaterial({
      color: '#9e998d',
      bumpMap: tex.pierBump,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.65,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#2b312e',
      roughness: 0.36,
      metalness: 0.08,
      envMapIntensity: 1.1,
    });

    // Build reusable geometries
    const webGeo = new THREE.BoxGeometry(PIER_SPACING + 0.08, 2.08, 0.24);
    const flangeGeo = new THREE.BoxGeometry(PIER_SPACING + 0.08, 0.22, 0.54);
    const stiffGeo = new THREE.BoxGeometry(0.14, 2.02, 0.42);
    const crossTieGeo = new THREE.BoxGeometry(0.32, 0.4, 3.05);
    const sleeperGeo = new THREE.BoxGeometry(0.34, 0.22, 2.95);
    const railGeo = new THREE.BoxGeometry(PIER_SPACING + 0.06, 0.17, 0.12);
    const railShineGeo = new THREE.BoxGeometry(PIER_SPACING + 0.06, 0.04, 0.09);
    const walkGeo = new THREE.BoxGeometry(PIER_SPACING, 0.12, 0.46);
    const caissonGeo = new THREE.CylinderGeometry(1.42, 1.72, 4.9, 14);
    const pierCutwaterGeo = new THREE.BoxGeometry(3.2, 4.9, 3.1);
    const pierCapGeo = new THREE.BoxGeometry(3.8, 0.72, 6.2);
    const bearingGeo = new THREE.BoxGeometry(0.82, 0.36, 0.74);

    for (let i = 0; i < NUM_SPANS; i++) {
      const span = new THREE.Group();
      const baseX = -this.halfLength + i * PIER_SPACING;
      span.position.x = baseX;

      // Twin plate girders (south + north sides)
      for (const side of [-1, 1]) {
        const gz = side * 1.44;
        const web = new THREE.Mesh(webGeo, girderMat);
        web.position.set(0, -1.32, gz);
        web.castShadow = true;
        web.receiveShadow = true;
        span.add(web);

        const topF = new THREE.Mesh(flangeGeo, rustDarkMat);
        topF.position.set(0, -0.26, gz);
        span.add(topF);

        const botF = new THREE.Mesh(flangeGeo, rustDarkMat);
        botF.position.set(0, -2.38, gz);
        span.add(botF);

        // Vertical girder stiffeners
        for (let sx = -PIER_SPACING / 2 + 1.25; sx < PIER_SPACING / 2; sx += 2.5) {
          const st = new THREE.Mesh(stiffGeo, girderMat);
          st.position.set(sx, -1.32, gz + side * 0.14);
          span.add(st);
        }

        // Narrow maintenance guard walkway beside track
        const walk = new THREE.Mesh(walkGeo, rustDarkMat);
        walk.position.set(0, -0.22, side * 1.88);
        span.add(walk);
      }

      // Cross beams inside girder deck
      for (let bx = -8; bx <= 8; bx += 4) {
        const ct = new THREE.Mesh(crossTieGeo, rustDarkMat);
        ct.position.set(bx, -0.68, 0);
        span.add(ct);
      }

      // Timber sleepers along bridge top
      const numSleepers = 24;
      for (let s = 0; s < numSleepers; s++) {
        const sx = -PIER_SPACING / 2 + (s + 0.5) * (PIER_SPACING / numSleepers);
        const sl = new THREE.Mesh(sleeperGeo, sleeperMat);
        sl.position.set(sx, -0.22, 0);
        sl.receiveShadow = true;
        span.add(sl);
      }

      // Broad-gauge running rails (1.676m scaled nicely) + shiny railheads
      for (const side of [-1, 1]) {
        const rz = side * 0.84;
        const r = new THREE.Mesh(railGeo, railMat);
        r.position.set(0, -0.08, rz);
        span.add(r);

        const rh = new THREE.Mesh(railShineGeo, railTopMat);
        rh.position.set(0, 0.0, rz);
        span.add(rh);

        // Inner safety check rail
        const cr = new THREE.Mesh(railGeo, rustDarkMat);
        cr.scale.set(1, 0.85, 0.65);
        cr.position.set(0, -0.09, side * 0.56);
        span.add(cr);
      }

      // Concrete pier assembly at left edge of each span (twin stone caissons + flared cap)
      const pier = new THREE.Group();
      pier.position.set(-PIER_SPACING / 2, 0, 0);

      const cap = new THREE.Mesh(pierCapGeo, pierCapMat);
      cap.position.y = -2.86;
      cap.castShadow = true;
      cap.receiveShadow = true;
      pier.add(cap);

      for (const side of [-1, 1]) {
        const c = new THREE.Mesh(caissonGeo, pierMat);
        c.position.set(0, -5.55, side * 1.62);
        c.castShadow = true;
        c.receiveShadow = true;
        pier.add(c);

        const br = new THREE.Mesh(bearingGeo, rustDarkMat);
        br.position.set(0, -2.42, side * 1.44);
        pier.add(br);
      }

      const mid = new THREE.Mesh(pierCutwaterGeo, pierMat);
      mid.position.set(0, -5.55, 0);
      pier.add(mid);

      // Subtle wet dark sea rocks peeking near alternating piers
      if (i % 2 === 0) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
        rock.position.set(1.8 + (i % 3) * 0.8, -5.9, 3.8);
        rock.scale.set(1.2, 0.55, 0.9);
        rock.rotation.y = i * 1.3;
        pier.add(rock);
      }

      span.add(pier);
      this.group.add(span);
      this.spans.push(span);
    }

    // Iconic white vertical-lift / bascule steel truss tower (inspired by Pamban Bridge, screenshot 01!)
    this.liftSpanGroup = this.buildLiftTower();
    // Anchor down-track on the left horizon behind the train so hero silhouette looks unmistakable
    this.liftSpanGroup.position.set(-108, 0, 0);
    scene.add(this.liftSpanGroup);
  }

  private buildLiftTower(): THREE.Group {
    const g = new THREE.Group();
    const steelWhite = new THREE.MeshStandardMaterial({
      color: '#dfe6ea',
      roughness: 0.62,
      metalness: 0.35,
    });
    const pierGrey = new THREE.MeshStandardMaterial({
      color: '#989a95',
      roughness: 0.92,
    });

    // Concrete base plinth
    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.4, 8.8), pierGrey);
      base.position.set(side * 16.5, -4.4, 0);
      g.add(base);
    }

    // Twin tall white portal lift towers
    const towerH = 26;
    const legGeo = new THREE.BoxGeometry(0.62, towerH, 0.62);
    for (const tx of [-15.8, 15.8]) {
      for (const tz of [-3.4, 3.4]) {
        const leg = new THREE.Mesh(legGeo, steelWhite);
        leg.position.set(tx, towerH / 2 - 1.5, tz);
        g.add(leg);
      }
      // Cross portal tie beams
      for (let ty = 6; ty <= towerH - 2; ty += 6.2) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 7.2), steelWhite);
        tie.position.set(tx, ty, 0);
        g.add(tie);
      }
      // Diagonal bracing
      for (let ty = 1; ty < towerH - 5; ty += 6.2) {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.6, 0.32), steelWhite);
        diag.position.set(tx, ty + 3.1, 0);
        diag.rotation.x = 0.72;
        g.add(diag);
        const diag2 = diag.clone();
        diag2.rotation.x = -0.72;
        g.add(diag2);
      }
    }

    // Elevated white truss lift span beams joining towers
    const spanTop = new THREE.Mesh(new THREE.BoxGeometry(32.5, 0.9, 0.7), steelWhite);
    spanTop.position.set(0, 15.2, -3.4);
    g.add(spanTop);
    const spanTopR = spanTop.clone();
    spanTopR.position.z = 3.4;
    g.add(spanTopR);

    for (let x = -12; x <= 12; x += 6) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 16.5, 0.42), steelWhite);
      diag.position.set(x, 7.4, -3.4);
      diag.rotation.z = x % 12 === 0 ? 0.36 : -0.36;
      g.add(diag);
      const diagR = diag.clone();
      diagR.position.z = 3.4;
      g.add(diagR);
    }

    // Small blue control house on far pier
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 3.6, 3.8),
      new THREE.MeshStandardMaterial({ color: '#4f7ba4', roughness: 0.7 })
    );
    cabin.position.set(-16.5, 1.8, 5.2);
    g.add(cabin);

    return g;
  }

  public update(scrollX: number): void {
    const modOffset = ((scrollX % PIER_SPACING) + PIER_SPACING) % PIER_SPACING;
    for (let i = 0; i < this.spans.length; i++) {
      const x = -this.halfLength + i * PIER_SPACING - modOffset;
      this.spans[i].position.x = x;
    }
  }

  public dispose(): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    for (const root of [this.group, this.liftSpanGroup]) {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          geos.add(obj.geometry);
          if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
          else mats.add(obj.material);
        }
      });
    }
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
}
