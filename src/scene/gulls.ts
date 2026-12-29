import * as THREE from 'three';

interface GullAgent {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  flapSpeed: number;
}

export class SeagullFlock {
  public group: THREE.Group;
  private gulls: GullAgent[] = [];

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    scene.add(this.group);

    const bodyMat = new THREE.MeshStandardMaterial({ color: '#f2f4f5', roughness: 0.72 });
    const tipMat = new THREE.MeshStandardMaterial({ color: '#3b4248', roughness: 0.8 });

    const bodyGeo = new THREE.ConeGeometry(0.14, 0.92, 6);
    bodyGeo.rotateZ(Math.PI / 2);

    const innerWingGeo = new THREE.BoxGeometry(0.46, 0.04, 0.72);
    const outerWingGeo = new THREE.BoxGeometry(0.32, 0.035, 0.56);

    const configs = [
      { x: 46, y: 12.2, z: -12, rx: 14, rz: 9, sp: 0.28, ph: 0.2, fs: 4.5 },
      { x: 34, y: 10.6, z: 14, rx: 12, rz: 8, sp: 0.31, ph: 1.5, fs: 4.9 },
      { x: 60, y: 14.4, z: 11, rx: 18, rz: 12, sp: 0.22, ph: 2.9, fs: 4.2 },
      { x: 76, y: 11.8, z: -9, rx: 15, rz: 10, sp: 0.26, ph: 4.1, fs: 5.1 },
      { x: 22, y: 13.0, z: -16, rx: 16, rz: 11, sp: 0.24, ph: 5.0, fs: 4.4 },
      { x: 52, y: 9.8, z: -19, rx: 13, rz: 9, sp: 0.29, ph: 0.8, fs: 4.7 },
      { x: -12, y: 12.8, z: 18, rx: 19, rz: 12, sp: 0.21, ph: 3.4, fs: 4.3 },
      { x: 10, y: 11.2, z: -14, rx: 15, rz: 9, sp: 0.27, ph: 2.1, fs: 4.6 },
    ];

    for (const cfg of configs) {
      const root = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      root.add(body);

      const leftWing = new THREE.Group();
      const lw1 = new THREE.Mesh(innerWingGeo, bodyMat);
      lw1.position.set(0, 0, -0.36);
      const lw2 = new THREE.Mesh(outerWingGeo, tipMat);
      lw2.position.set(-0.08, 0.04, -0.88);
      lw2.rotation.y = 0.28;
      leftWing.add(lw1, lw2);

      const rightWing = new THREE.Group();
      const rw1 = new THREE.Mesh(innerWingGeo, bodyMat);
      rw1.position.set(0, 0, 0.36);
      const rw2 = new THREE.Mesh(outerWingGeo, tipMat);
      rw2.position.set(-0.08, 0.04, 0.88);
      rw2.rotation.y = -0.28;
      rightWing.add(rw1, rw2);

      root.add(leftWing, rightWing);
      root.scale.setScalar(0.95 + Math.random() * 0.3);
      this.group.add(root);

      this.gulls.push({
        root,
        leftWing,
        rightWing,
        baseX: cfg.x,
        baseY: cfg.y,
        baseZ: cfg.z,
        radiusX: cfg.rx,
        radiusZ: cfg.rz,
        speed: cfg.sp,
        phase: cfg.ph,
        flapSpeed: cfg.fs,
      });
    }
  }

  public update(elapsed: number): void {
    for (const g of this.gulls) {
      const t = elapsed * g.speed + g.phase;
      const x = g.baseX + Math.cos(t) * g.radiusX;
      const z = g.baseZ + Math.sin(t) * g.radiusZ;
      const y = g.baseY + Math.sin(t * 1.7 + g.phase) * 0.85;

      const dx = -Math.sin(t) * g.radiusX;
      const dz = Math.cos(t) * g.radiusZ;
      g.root.position.set(x, y, z);
      g.root.rotation.y = Math.atan2(-dz, dx);
      g.root.rotation.x = Math.sin(t) * 0.14;

      // Occasional effortless coastal gliding mixed with gentle wing beats
      const glideMix = Math.max(0.18, Math.sin(elapsed * 0.55 + g.phase * 2) * 0.5 + 0.55);
      const flap = Math.sin(elapsed * g.flapSpeed + g.phase * 3) * 0.42 * glideMix;
      g.leftWing.rotation.x = flap + 0.12;
      g.rightWing.rotation.x = -flap - 0.12;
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
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
}
