import * as THREE from 'three';
import {
  type BerthInfo,
  COACH_DEFS,
  COACH_FLOOR_Y,
  COACH_LENGTH,
  COACH_ROOF_Y,
  COACH_WIDTH,
  type CoachDefinition,
  getCoachBerths,
  getCoachX,
  type TrainClassCode,
} from '../data/trainData';
import type { TextureBundle } from './textures';

interface BerthVisual {
  info: BerthInfo;
  mattress: THREE.Mesh;
  hitBox: THREE.Mesh;
  sleeperGroup?: THREE.Group;
  linenGroup?: THREE.Group;
  labelAnchor: THREE.Vector3; // coach-local coords
}

export interface CoachObject {
  def: CoachDefinition;
  root: THREE.Group;
  roofHinge: THREE.Group;
  nearWallHinge: THREE.Group;
  windowGlowMats: THREE.MeshStandardMaterial[];
  interiorGroup: THREE.Group;
  wheels: THREE.Mesh[];
  openAmount: number;
  targetOpen: number;
  interiorBuilt: boolean;
  berthVisuals: Map<number, BerthVisual>;
  hitMeshes: THREE.Mesh[];
  worldX: number;
}

function makeLabelTexture(text: string, bg = '#d9e3ea', fg = '#152533'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 64);
  ctx.strokeStyle = '#255286';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 152, 56);
  ctx.fillStyle = fg;
  ctx.font = '700 38px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CoachRakeSystem {
  public coaches = new Map<string, CoachObject>();
  public allCoachList: CoachObject[] = [];
  private tex: TextureBundle;
  private berthMatFree: THREE.MeshStandardMaterial;
  private berthMatSelected: THREE.MeshStandardMaterial;
  private berthMatTaken: THREE.MeshStandardMaterial;
  private berthMatHover: THREE.MeshStandardMaterial;
  private hoveredBerth: { coachId: string; num: number } | null = null;
  private lastAvailabilityRef: Record<string, Set<number>> | null = null;
  private lastSelectedRef: number[] = [];
  private lastOpenCoachId: string | null = null;
  private interiorLights: THREE.PointLight[] = [];

  constructor(scene: THREE.Scene, tex: TextureBundle) {
    this.tex = tex;

    // Warm moving interior fill lights attached above whichever coach is open (keeps Night/Blue Hour crisp!)
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight('#ffebd0', 0, 14, 1.4);
      scene.add(pl);
      this.interiorLights.push(pl);
    }

    this.berthMatFree = new THREE.MeshStandardMaterial({
      map: tex.berthVinyl,
      roughness: 0.72,
      metalness: 0.04,
    });
    this.berthMatTaken = new THREE.MeshStandardMaterial({
      color: '#466179',
      roughness: 0.85,
      metalness: 0.02,
    });
    this.berthMatSelected = new THREE.MeshStandardMaterial({
      map: tex.berthLime,
      emissive: new THREE.Color('#7a8e14'),
      emissiveIntensity: 0.28,
      roughness: 0.56,
      metalness: 0.05,
    });
    this.berthMatHover = new THREE.MeshStandardMaterial({
      color: '#b7d466',
      emissive: new THREE.Color('#5a6e14'),
      emissiveIntensity: 0.2,
      roughness: 0.62,
    });

    // Painted coach exteriors using MeshPhysicalMaterial with subtle clearcoat & micro-detail maps
    const blueSideMat = new THREE.MeshPhysicalMaterial({
      map: tex.coachBlueMap,
      bumpMap: tex.coachSideBump,
      bumpScale: 0.032,
      roughnessMap: tex.coachSideRoughness,
      roughness: 1.0,
      metalness: 0.24,
      clearcoat: 0.42,
      clearcoatRoughness: 0.34,
      envMapIntensity: 1.18,
    });
    const blueSolid = new THREE.MeshPhysicalMaterial({
      color: '#234e80',
      roughness: 0.52,
      metalness: 0.22,
      clearcoat: 0.32,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.05,
    });
    const roofExtMat = new THREE.MeshStandardMaterial({
      map: tex.coachRoofMap,
      bumpMap: tex.coachRoofBump,
      bumpScale: 0.055,
      roughnessMap: tex.coachRoofRoughness,
      roughness: 1.0,
      metalness: 0.36,
      envMapIntensity: 0.92,
    });
    const ceilingWhite = new THREE.MeshStandardMaterial({
      color: '#ecebe6',
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.65,
    });
    const darkRubber = new THREE.MeshStandardMaterial({
      color: '#202326',
      roughness: 0.94,
      metalness: 0.05,
      envMapIntensity: 0.45,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#636b72',
      roughness: 0.34,
      metalness: 0.84,
      envMapIntensity: 1.32,
    });
    const glassDay = new THREE.MeshPhysicalMaterial({
      color: '#1b3e54',
      roughness: 0.07,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.92,
      transparent: true,
      opacity: 0.52,
      envMapIntensity: 1.7,
    });

    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 14);
    wheelGeo.rotateX(Math.PI / 2);

    const sideFrameHeight = COACH_ROOF_Y - COACH_FLOOR_Y; // ~2.74m

    for (const def of COACH_DEFS) {
      const root = new THREE.Group();
      const wx = getCoachX(def.rakeIndex);
      root.position.set(wx, 0, 0);
      scene.add(root);

      const windowGlowMats: THREE.MeshStandardMaterial[] = [];
      const wheels: THREE.Mesh[] = [];

      // Floor / chassis slab
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(COACH_LENGTH, 0.34, COACH_WIDTH),
        darkRubber
      );
      chassis.position.set(0, COACH_FLOOR_Y - 0.17, 0);
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      root.add(chassis);

      // Underframe equipment boxes & battery banks
      const underBox = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.62, 2.35), steelMat);
      underBox.position.set(0, 0.94, 0);
      root.add(underBox);

      // Twin 2-axle bogies with spinning wheels
      for (const bx of [-7.1, 7.1]) {
        const bFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 2.28), darkRubber);
        bFrame.position.set(bx, 0.66, 0);
        root.add(bFrame);
        for (const ax of [-1.05, 1.05]) {
          for (const side of [-1, 1]) {
            const w = new THREE.Mesh(wheelGeo, steelMat);
            w.position.set(bx + ax, 0.46, side * 0.84);
            root.add(w);
            wheels.push(w);
          }
        }
      }

      // Vestibule gangway bellows & steel coupler knuckles at front (+X)
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.35, 1.56), darkRubber);
      bellows.position.set(COACH_LENGTH / 2 + 0.56, COACH_FLOOR_Y + 1.24, 0);
      root.add(bellows);
      const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.34), steelMat);
      coupler.position.set(COACH_LENGTH / 2 + 0.52, COACH_FLOOR_Y - 0.18, 0);
      root.add(coupler);
      for (const bz of [-0.94, 0.94]) {
        const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), steelMat);
        buf.rotation.z = Math.PI / 2;
        buf.position.set(COACH_LENGTH / 2 + 0.58, COACH_FLOOR_Y - 0.14, bz);
        root.add(buf);
      }

      // Rear red marker lamps on V1 tail coach
      if (def.id === 'V1') {
        for (const lz of [-1.1, 1.1]) {
          const lamp = new THREE.Mesh(
            new THREE.CircleGeometry(0.14, 10),
            new THREE.MeshBasicMaterial({ color: '#e5382a' })
          );
          lamp.rotation.y = -Math.PI / 2;
          lamp.position.set(-COACH_LENGTH / 2 - 0.03, COACH_FLOOR_Y + 1.1, lz);
          root.add(lamp);
        }
      }

      // Coach end bulkheads
      for (const endDir of [-1, 1]) {
        const endWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, sideFrameHeight, COACH_WIDTH),
          blueSolid
        );
        endWall.position.set(endDir * (COACH_LENGTH / 2 - 0.09), COACH_FLOOR_Y + sideFrameHeight / 2, 0);
        endWall.castShadow = true;
        endWall.receiveShadow = true;
        root.add(endWall);
      }

      // Far side wall (-Z, stays standing when coach opens, with transparent window openings!)
      const farWall = this.buildFarWall(def, blueSideMat, glassDay, windowGlowMats);
      root.add(farWall);

      // Near side wall (+Z) mounted on bottom hinge so it folds cleanly down like screenshot 06!
      const nearWallHinge = new THREE.Group();
      nearWallHinge.position.set(0, COACH_FLOOR_Y, COACH_WIDTH / 2);
      const nearWall = this.buildNearWall(def, blueSideMat, glassDay, windowGlowMats);
      nearWallHinge.add(nearWall);
      root.add(nearWallHinge);

      // Roof assembly mounted on far-top hinge so it folds cleanly backward like screenshot 06!
      const roofHinge = new THREE.Group();
      roofHinge.position.set(0, COACH_ROOF_Y, -COACH_WIDTH / 2);

      const roofSlab = new THREE.Mesh(
        new THREE.BoxGeometry(COACH_LENGTH + 0.06, 0.24, COACH_WIDTH + 0.12),
        [blueSolid, blueSolid, roofExtMat, ceilingWhite, blueSolid, blueSolid]
      );
      roofSlab.position.set(0, 0.12, COACH_WIDTH / 2);
      roofSlab.castShadow = true;
      roofSlab.receiveShadow = true;
      roofHinge.add(roofSlab);

      // Roof AC pods / ventilator units
      const isAC = def.classCode !== 'SL' && def.classCode !== 'PC';
      if (isAC) {
        for (const ax of [-7.4, 7.4]) {
          const pod = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.26, 2.05),
            new THREE.MeshStandardMaterial({ color: '#787e84', roughness: 0.8 })
          );
          pod.position.set(ax, 0.32, COACH_WIDTH / 2);
          roofHinge.add(pod);
          for (const fz of [-0.5, 0.5]) {
            const fan = new THREE.Mesh(
              new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12),
              darkRubber
            );
            fan.position.set(ax + (fz < 0 ? -0.45 : 0.45), 0.46, COACH_WIDTH / 2 + fz * 0.2);
            roofHinge.add(fan);
          }
        }
      } else {
        for (let vx = -7.5; vx <= 7.5; vx += 3.0) {
          const cowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8),
            new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.85 })
          );
          cowl.position.set(vx, 0.32, COACH_WIDTH / 2 + (vx % 2 === 0 ? 0.55 : -0.55));
          roofHinge.add(cowl);
        }
      }
      root.add(roofHinge);

      // Interior group (lazy-built when coach opens for blazing startup speed!)
      const interiorGroup = new THREE.Group();
      root.add(interiorGroup);

      const coachObj: CoachObject = {
        def,
        root,
        roofHinge,
        nearWallHinge,
        windowGlowMats,
        interiorGroup,
        wheels,
        openAmount: 0,
        targetOpen: 0,
        interiorBuilt: false,
        berthVisuals: new Map(),
        hitMeshes: [],
        worldX: wx,
      };
      this.coaches.set(def.id, coachObj);
      this.allCoachList.push(coachObj);
    }
  }

  private buildFarWall(
    def: CoachDefinition,
    blueSideMat: THREE.Material,
    glassDay: THREE.Material,
    windowGlowMats: THREE.MeshStandardMaterial[]
  ): THREE.Group {
    const g = new THREE.Group();
    const z = -COACH_WIDTH / 2 + 0.08;
    const innerCream = new THREE.MeshStandardMaterial({
      color: def.classCode === '1A' ? '#dfcaa6' : '#e5e3da',
      roughness: 0.88,
    });
    const frameDark = new THREE.MeshStandardMaterial({ color: '#394652', roughness: 0.55 });
    const blindMat = new THREE.MeshStandardMaterial({ color: '#7b8a97', roughness: 0.85 });

    // Lower solid wall panel below window sill (0 to 1.05m above floor)
    const lowerWall = new THREE.Mesh(
      new THREE.BoxGeometry(COACH_LENGTH, 1.05, 0.16),
      [blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerCream, blueSideMat]
    );
    lowerWall.position.set(0, COACH_FLOOR_Y + 0.525, z);
    g.add(lowerWall);

    // Upper header lintel above windows (2.05m to 2.74m)
    const upperWall = new THREE.Mesh(
      new THREE.BoxGeometry(COACH_LENGTH, 0.72, 0.16),
      [blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerCream, blueSideMat]
    );
    upperWall.position.set(0, COACH_FLOOR_Y + 2.38, z);
    g.add(upperWall);

    // End vestibule solid walls & pillars between real window openings (you literally see the rolling ocean!)
    const winCount = def.classCode === '1A' ? 6 : def.classCode === 'CC' ? 9 : 9;
    const spanLen = COACH_LENGTH - 3.6;
    const bayStep = spanLen / winCount;
    const winW = bayStep * (def.classCode === 'CC' ? 0.78 : 0.66);

    // End vestibule pillars
    for (const endDir of [-1, 1]) {
      const vest = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 1.0, 0.16),
        [blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerCream, blueSideMat]
      );
      vest.position.set(endDir * (COACH_LENGTH / 2 - 0.92), COACH_FLOOR_Y + 1.54, z);
      g.add(vest);
    }

    const glowMat = new THREE.MeshStandardMaterial({
      map: this.tex.coachWindowNight,
      emissive: new THREE.Color('#ffcb77'),
      emissiveMap: this.tex.coachWindowNight,
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0,
      roughness: 0.35,
      metalness: 0.0,
    });
    windowGlowMats.push(glowMat);

    for (let i = 0; i < winCount; i++) {
      const cx = -spanLen / 2 + (i + 0.5) * bayStep;
      // Pillar left of window
      const pilW = bayStep - winW;
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(pilW + 0.02, 1.0, 0.16),
        [blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerCream, blueSideMat]
      );
      pil.position.set(cx - bayStep / 2, COACH_FLOOR_Y + 1.54, z);
      g.add(pil);

      // Exterior window glass (subtle so sea gleams clearly from inside!)
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, 0.96), glassDay);
      pane.position.set(cx, COACH_FLOOR_Y + 1.54, z - 0.09);
      pane.rotation.y = Math.PI;
      g.add(pane);

      // Nighttime warm glowing window overlay on exterior
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.06, 0.88), glowMat);
      glow.position.set(cx, COACH_FLOOR_Y + 1.54, z - 0.1);
      glow.rotation.y = Math.PI;
      g.add(glow);

      // Authentic horizontal Indian train security bars on SL/3A/2A/1A windows
      if (def.classCode !== 'CC' && def.classCode !== 'V1') {
        for (const barY of [1.26, 1.5, 1.74]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.026, 0.028), frameDark);
          bar.position.set(cx, COACH_FLOOR_Y + barY, z + 0.02);
          g.add(bar);
        }
      }

      // Half-pulled coastal window blind (matches screenshots 07, 08, 10, 12!)
      const blind = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.42, 0.34, 0.022), blindMat);
      blind.position.set(cx - winW * 0.24, COACH_FLOOR_Y + 1.84, z + 0.06);
      g.add(blind);
    }

    // Final right pillar
    const endPil = new THREE.Mesh(
      new THREE.BoxGeometry((bayStep - winW) + 0.02, 1.0, 0.16),
      [blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerCream, blueSideMat]
    );
    endPil.position.set(spanLen / 2, COACH_FLOOR_Y + 1.54, z);
    g.add(endPil);

    return g;
  }

  private buildNearWall(
    def: CoachDefinition,
    blueSideMat: THREE.Material,
    glassDay: THREE.Material,
    windowGlowMats: THREE.MeshStandardMaterial[]
  ): THREE.Group {
    const g = new THREE.Group();
    const h = COACH_ROOF_Y - COACH_FLOOR_Y;
    const innerLight = new THREE.MeshStandardMaterial({ color: '#ece9e0', roughness: 0.85 });

    // Solid exterior shell panel hinged at y = 0 (relative to floor)
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(COACH_LENGTH, h, 0.14),
      [blueSideMat, blueSideMat, blueSideMat, blueSideMat, blueSideMat, innerLight]
    );
    wall.position.set(0, h / 2, -0.07);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    // Exterior row of crisp recessed windows & nighttime warm glow panes
    const winCount = def.classCode === 'V1' ? 6 : def.classCode === 'CC' ? 9 : 9;
    const spanLen = COACH_LENGTH - 3.6;
    const step = spanLen / winCount;
    const winW = step * (def.classCode === 'V1' ? 0.84 : def.classCode === 'CC' ? 0.72 : 0.64);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#2b3e4f', roughness: 0.5 });

    const glowMat = new THREE.MeshStandardMaterial({
      map: this.tex.coachWindowNight,
      emissive: new THREE.Color('#ffcb77'),
      emissiveMap: this.tex.coachWindowNight,
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0,
      roughness: 0.35,
      metalness: 0.0,
    });
    windowGlowMats.push(glowMat);

    for (let i = 0; i < winCount; i++) {
      const cx = -spanLen / 2 + (i + 0.5) * step;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, 0.98, 0.04), frameMat);
      frame.position.set(cx, 1.54, 0.01);
      g.add(frame);

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, 0.86), glassDay);
      pane.position.set(cx, 1.54, 0.036);
      g.add(pane);

      const glow = new THREE.Mesh(new THREE.PlaneGeometry(winW, 0.86), glowMat);
      glow.position.set(cx, 1.54, 0.042);
      g.add(glow);

      if (def.classCode !== 'CC' && def.classCode !== 'V1') {
        for (const by of [1.34, 1.54, 1.74]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.025, 0.02), frameMat);
          bar.position.set(cx, by, 0.048);
          g.add(bar);
        }
      }
    }

    // Exterior doors & crisp coach number plates (S2, B1, H1, C1...) near both vestibules
    const plateTex = makeLabelTexture(def.label);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    for (const endDir of [-1, 1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.02, 0.04), frameMat);
      door.position.set(endDir * (COACH_LENGTH / 2 - 1.05), 1.08, 0.015);
      g.add(door);

      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), plateMat);
      plate.position.set(endDir * (COACH_LENGTH / 2 - 1.95), 0.72, 0.032);
      g.add(plate);
    }

    return g;
  }

  private buildInteriorForCoach(coach: CoachObject): void {
    if (coach.interiorBuilt || coach.def.classCode === 'PC' || coach.def.classCode === 'V1') return;
    coach.interiorBuilt = true;

    const cc = coach.def.classCode as TrainClassCode;
    const g = coach.interiorGroup;

    // Saloon floor linoleum
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.tex.linoleumFloor,
      roughness: 0.72,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(COACH_LENGTH - 0.3, 0.04, COACH_WIDTH - 0.2), floorMat);
    floor.position.set(0, COACH_FLOOR_Y + 0.02, 0);
    floor.receiveShadow = true;
    g.add(floor);

    // Bright end vestibule washroom partition walls & grab bars (matching screenshots 06, 09, 11!)
    const partMat = new THREE.MeshStandardMaterial({ color: '#ecebe4', roughness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.3, metalness: 0.8 });
    for (const endDir of [-1, 1]) {
      const vx = endDir * (COACH_LENGTH / 2 - 1.85);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 2.2), partMat);
      wall.position.set(vx, COACH_FLOOR_Y + 1.24, -0.35);
      g.add(wall);

      const sideToilet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.35, 0.1), partMat);
      sideToilet.position.set(endDir * (COACH_LENGTH / 2 - 1.15), COACH_FLOOR_Y + 1.18, 0.55);
      g.add(sideToilet);

      // Stainless ladder/grab rack near vestibule
      for (const rz of [-0.95, 0.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), railMat);
        post.position.set(vx - endDir * 0.25, COACH_FLOOR_Y + 0.78, rz);
        g.add(post);
      }
    }

    const berths = getCoachBerths(cc);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#e2e5e6', roughness: 0.4, metalness: 0.55 });
    const tableMat = new THREE.MeshStandardMaterial({ color: '#e8e4da', roughness: 0.6 });
    const bottleMat = new THREE.MeshStandardMaterial({
      color: '#255682',
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const slipperMat = new THREE.MeshStandardMaterial({ color: '#2b3440', roughness: 0.9 });
    const curtainMat = new THREE.MeshStandardMaterial({ color: '#d8d0be', roughness: 0.92 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: '#ffdf9e',
      emissiveIntensity: 0.65,
    });
    const woodMat = new THREE.MeshStandardMaterial({ map: this.tex.woodCabin, roughness: 0.68 });
    const dividerMat =
      cc === '1A' ? woodMat : new THREE.MeshStandardMaterial({ color: '#cfd7dc', roughness: 0.75 });

    const innerLen = COACH_LENGTH - 3.6;
    const bays =
      cc === 'SL' || cc === '3A' ? 9 : cc === '2A' ? 8 : cc === '1A' ? 6 : 15;
    const bayLen = innerLen / bays;

    // Partition walls between bays/cabins + folding sea-side tables + lamps + curtains
    if (cc !== 'CC') {
      for (let b = 0; b <= bays; b++) {
        const px = -innerLen / 2 + b * bayLen;
        const pW = cc === '1A' ? 0.08 : 0.06;
        const pH = cc === '1A' ? 2.48 : 2.28;
        const partZ = cc === '1A' ? 0.0 : -0.58;
        const partDepth = cc === '1A' ? 2.8 : 1.72;
        const part = new THREE.Mesh(new THREE.BoxGeometry(pW, pH, partDepth), dividerMat);
        part.position.set(px, COACH_FLOOR_Y + pH / 2, partZ);
        g.add(part);

        // Side berth divider panels on SL/3A/2A
        if (cc !== '1A') {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 0.72), dividerMat);
          sp.position.set(px, COACH_FLOOR_Y + 0.95, 1.14);
          g.add(sp);
        }

        // Bay interior journey details (table, water bottle, slippers, reading lamp, curtain!)
        if (b < bays) {
          const bx = px + bayLen / 2;
          // Sea-side snack table
          const table = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.44), tableMat);
          table.position.set(bx, COACH_FLOOR_Y + 0.76, -1.24);
          g.add(table);

          // Water bottle / steel flask on table or floor edge
          const bottle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.048, 0.05, 0.28, 8),
            b % 2 === 0 ? bottleMat : railMat
          );
          bottle.position.set(bx + 0.14, COACH_FLOOR_Y + 0.92, -1.28);
          g.add(bottle);

          // Coat hook / small wall reading lamp on far sea-side wall
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.08), lampMat);
          lamp.position.set(px + 0.14, COACH_FLOOR_Y + 1.38, -1.32);
          g.add(lamp);

          // Pleated gathered curtain beside windows in 2A & 1A
          if (cc === '2A' || cc === '1A') {
            const curt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.09), curtainMat);
            curt.position.set(bx - bayLen * 0.38, COACH_FLOOR_Y + 1.54, -1.36);
            g.add(curt);
            const curtR = curt.clone();
            curtR.position.x = bx + bayLen * 0.38;
            g.add(curtR);
          }

          // Slippers tucked neatly under lower berth
          if (b % 2 === 1) {
            const sl1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.09), slipperMat);
            sl1.position.set(bx - 0.18, COACH_FLOOR_Y + 0.06, -0.15);
            const sl2 = sl1.clone();
            sl2.position.set(bx - 0.12, COACH_FLOOR_Y + 0.06, -0.02);
            g.add(sl1, sl2);
          }

          // Angled white tubular ladder in 1A cabins (iconic screenshot 09 & 10!)
          if (cc === '1A') {
            for (const side of [-1, 1]) {
              const ladder = new THREE.Group();
              ladder.position.set(bx + side * 0.62, COACH_FLOOR_Y, 0.32);
              for (const lx of [-0.18, 0.18]) {
                const stile = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.92, 6), poleMat);
                stile.position.set(lx, 0.96, 0);
                stile.rotation.x = -0.18;
                ladder.add(stile);
              }
              for (let ry = 0.4; ry <= 1.5; ry += 0.38) {
                const rung = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.06), poleMat);
                rung.position.set(0, ry, -(ry - 0.96) * 0.18);
                ladder.add(rung);
              }
              g.add(ladder);
            }
          }
        }
      }
    } else {
      // Chair Car ceiling light strips & overhead luggage rail accents
      const rackMat = new THREE.MeshStandardMaterial({ color: '#d4d8dc', roughness: 0.5, metalness: 0.4 });
      for (const side of [-1, 1]) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(innerLen, 0.05, 0.45), rackMat);
        rack.position.set(0, COACH_FLOOR_Y + 2.02, side * 1.18);
        g.add(rack);
      }
      // Subtle travel duffle bag on one window seat (matching screenshot 12!)
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.28, 0.26),
        new THREE.MeshStandardMaterial({ color: '#5c544b', roughness: 0.9 })
      );
      bag.position.set(-innerLen / 2 + 8 * bayLen + 0.45, COACH_FLOOR_Y + 0.66, -1.16);
      g.add(bag);
    }

    // Build every single clickable berth or chair-car seat!
    const blanketMats = [
      new THREE.MeshStandardMaterial({ map: this.tex.blanketPlaid, roughness: 0.94 }),
      new THREE.MeshStandardMaterial({ map: this.tex.blanketFloral, roughness: 0.94 }),
      new THREE.MeshStandardMaterial({ map: this.tex.blanketWool, roughness: 0.96 }),
    ];
    const pillowMat = new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: 0.95 });
    const headrestMat = new THREE.MeshStandardMaterial({ color: '#d9dfe3', roughness: 0.8 });
    const magMat = new THREE.MeshStandardMaterial({ map: this.tex.magazineTex, roughness: 0.7 });

    for (const info of berths) {
      let mattress: THREE.Mesh;
      let hitBox: THREE.Mesh;
      let sleeperGroup: THREE.Group | undefined;
      let linenGroup: THREE.Group | undefined;
      let labelAnchor = new THREE.Vector3(info.localX, info.localY + 0.28, info.localZ);

      if (cc === 'CC') {
        // Reclining plush Chair Car seat
        const seatGroup = new THREE.Group();
        seatGroup.position.set(info.localX, COACH_FLOOR_Y, info.localZ);

        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.46), this.berthMatFree);
        cushion.position.set(0, 0.42, 0);
        cushion.castShadow = true;
        seatGroup.add(cushion);

        const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.46), this.berthMatFree);
        back.position.set(-0.18, 0.82, 0);
        back.rotation.z = 0.12;
        seatGroup.add(back);

        // White antimacassar headrest cover (becomes lime when selected!)
        const hr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.42), headrestMat);
        hr.position.set(-0.22, 1.12, 0);
        hr.rotation.z = 0.12;
        seatGroup.add(hr);

        // Seat-back tray & cute "SAGAR" magazine pocket
        if (info.number % 3 === 0) {
          const mag = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.18), magMat);
          mag.position.set(-0.26, 0.68, 0);
          seatGroup.add(mag);
        }

        // Pedestal leg
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.32), poleMat);
        leg.position.set(-0.04, 0.19, 0);
        seatGroup.add(leg);

        // Sleeping/seated passenger silhouette for taken chairs
        sleeperGroup = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.34), blanketMats[info.number % 3]);
        torso.position.set(-0.02, 0.72, 0);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hairMat);
        head.position.set(-0.02, 1.08, 0);
        sleeperGroup.add(torso, head);
        sleeperGroup.visible = false;
        seatGroup.add(sleeperGroup);

        g.add(seatGroup);
        mattress = hr; // headrest lights up unmistakable lime!
        hitBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.95, 0.52),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitBox.position.set(info.localX, COACH_FLOOR_Y + 0.75, info.localZ);
        g.add(hitBox);
        labelAnchor = new THREE.Vector3(info.localX - 0.18, COACH_FLOOR_Y + 1.32, info.localZ);
      } else {
        // Sleeper / 3A / 2A / 1A berth mattress
        const lenX = info.isSide ? bayLen - 0.2 : 0.66;
        const depZ = info.isSide ? 0.64 : cc === '1A' ? 1.88 : 1.72;
        const thick = 0.13;

        mattress = new THREE.Mesh(
          new THREE.BoxGeometry(lenX, thick, depZ),
          this.berthMatFree
        );
        mattress.position.set(info.localX, info.localY, info.localZ);
        mattress.castShadow = true;
        mattress.receiveShadow = true;
        g.add(mattress);

        // Thin vertical berth suspension pole / chain for realism
        if (info.kind !== 'Lower' && info.kind !== 'Side lower') {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6), poleMat);
          pole.position.set(
            info.localX + (info.isSide ? 0 : info.facingX * 0.26),
            info.localY - 0.44,
            info.localZ + (info.isSide ? -0.26 : 0.78)
          );
          g.add(pole);
        }

        // Folded sheets & pillow on free berths (authentic journey detail!)
        linenGroup = new THREE.Group();
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.46), pillowMat);
        pillow.position.set(
          info.localX + (info.isSide ? -0.58 : 0),
          info.localY + 0.11,
          info.localZ + (info.isSide ? 0 : -0.62)
        );
        linenGroup.add(pillow);

        if (cc === '3A' || cc === '2A' || cc === '1A') {
          const folded = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, 0.09, 0.44),
            blanketMats[2]
          );
          folded.position.set(
            info.localX + (info.isSide ? -0.25 : 0),
            info.localY + 0.11,
            info.localZ + (info.isSide ? 0 : -0.18)
          );
          const sheetFold = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.42), pillowMat);
          sheetFold.position.copy(folded.position);
          sheetFold.position.y += 0.065;
          linenGroup.add(folded, sheetFold);
        }
        g.add(linenGroup);

        // 3D Sleeping passenger under patterned cotton blanket on taken berths!
        sleeperGroup = new THREE.Group();
        const bMat = blanketMats[info.number % blanketMats.length];
        const quilt = new THREE.Mesh(
          new THREE.BoxGeometry(info.isSide ? lenX * 0.78 : lenX * 0.84, 0.22, info.isSide ? depZ * 0.78 : depZ * 0.78),
          bMat
        );
        quilt.position.set(
          info.localX + (info.isSide ? 0.06 : 0),
          info.localY + 0.16,
          info.localZ + (info.isSide ? 0 : 0.08)
        );
        quilt.scale.set(1, 1.05, 1);

        const sPillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.42), pillowMat);
        sPillow.position.set(
          info.localX + (info.isSide ? -0.62 : 0),
          info.localY + 0.12,
          info.localZ + (info.isSide ? 0 : -0.64)
        );

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), hairMat);
        head.position.set(
          info.localX + (info.isSide ? -0.52 : 0),
          info.localY + 0.21,
          info.localZ + (info.isSide ? 0 : -0.52)
        );
        sleeperGroup.add(quilt, sPillow, head);
        sleeperGroup.visible = false;
        g.add(sleeperGroup);

        hitBox = new THREE.Mesh(
          new THREE.BoxGeometry(lenX + 0.08, 0.34, depZ + 0.06),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitBox.position.set(info.localX, info.localY + 0.12, info.localZ);
        g.add(hitBox);

        labelAnchor = new THREE.Vector3(
          info.localX,
          info.localY + 0.26,
          info.localZ + (info.isSide ? 0 : 0.34)
        );
      }

      hitBox.userData = { coachId: coach.def.id, berthNumber: info.number };
      coach.hitMeshes.push(hitBox);
      coach.berthVisuals.set(info.number, {
        info,
        mattress,
        hitBox,
        sleeperGroup,
        linenGroup,
        labelAnchor,
      });
    }
  }

  public setHoveredBerth(hit: { coachId: string; num: number } | null): void {
    const prev = this.hoveredBerth;
    if (prev?.coachId === hit?.coachId && prev?.num === hit?.num) return;
    this.hoveredBerth = hit;
    if (this.lastAvailabilityRef && this.lastOpenCoachId) {
      this.syncState(this.lastOpenCoachId, this.lastAvailabilityRef, this.lastSelectedRef);
    }
  }

  public syncState(
    openCoachId: string | null,
    availability: Record<string, Set<number>>,
    selectedBerths: number[]
  ): void {
    this.lastOpenCoachId = openCoachId;
    this.lastAvailabilityRef = availability;
    this.lastSelectedRef = selectedBerths;

    for (const c of this.allCoachList) {
      const shouldOpen = c.def.id === openCoachId && c.def.bookable;
      c.targetOpen = shouldOpen ? 1 : 0;
      if (shouldOpen && !c.interiorBuilt) {
        this.buildInteriorForCoach(c);
      }

      if (c.interiorBuilt) {
        const takenSet = availability[c.def.id] ?? new Set<number>();
        const isSelectedCoach = c.def.id === openCoachId;
        c.berthVisuals.forEach((bv, num) => {
          const isTaken = takenSet.has(num);
          const isSel = isSelectedCoach && selectedBerths.includes(num);
          const isHover =
            !isTaken &&
            !isSel &&
            this.hoveredBerth?.coachId === c.def.id &&
            this.hoveredBerth?.num === num;

          if (isSel) {
            bv.mattress.material = this.berthMatSelected;
          } else if (isHover) {
            bv.mattress.material = this.berthMatHover;
          } else if (isTaken) {
            bv.mattress.material = this.berthMatTaken;
          } else {
            bv.mattress.material = this.berthMatFree;
          }

          if (bv.sleeperGroup) bv.sleeperGroup.visible = isTaken && !isSel;
          if (bv.linenGroup) bv.linenGroup.visible = !isTaken;
        });
      }
    }
  }

  public getOpenCoach(coachId: string): CoachObject | undefined {
    return this.coaches.get(coachId);
  }

  public update(dt: number, trainSpeed: number, lampGlow: number, scrollX = 0): void {
    const omega = trainSpeed / 0.46;
    const winOpacity = Math.max(0, Math.min(0.92, (lampGlow - 0.14) * 1.15));
    const speedFactor = Math.min(1, trainSpeed / 6.4);
    const roofDamp = 1 - Math.exp(-5.4 * dt);

    for (const c of this.allCoachList) {
      // Smooth roof/wall cutaway fold animation (frame-rate independent)
      if (Math.abs(c.targetOpen - c.openAmount) > 0.002) {
        c.openAmount = THREE.MathUtils.lerp(c.openAmount, c.targetOpen, roofDamp);
      } else {
        c.openAmount = c.targetOpen;
      }

      // Subtle suspension bounce when closed; stays rock-steady when open for easy berth clicking
      const dampOpen = 1 - c.openAmount;
      const phase = c.def.rakeIndex * 0.65;
      c.root.position.y = Math.sin(scrollX * 0.38 + phase) * 0.014 * speedFactor * dampOpen;
      c.root.rotation.x = Math.sin(scrollX * 0.19 + phase * 1.2) * 0.0025 * speedFactor * dampOpen;

      // Roof folds back cleanly over far edge (-Z) showing white underside rim like screenshot 06
      const roofAngle = -c.openAmount * Math.PI * 0.88;
      c.roofHinge.rotation.x = roofAngle;

      // Near wall hinges cleanly down flat along bottom apron like screenshot 06
      const wallAngle = c.openAmount * (Math.PI * 0.56);
      c.nearWallHinge.rotation.x = wallAngle;

      // Interior visibility optimization
      c.interiorGroup.visible = c.openAmount > 0.02;

      // Spin wheels matched to bridge rolling speed
      for (const w of c.wheels) {
        w.rotation.z -= omega * dt;
      }

      // Warm emissive coach windows at sunset/blue hour/night
      for (const gm of c.windowGlowMats) {
        gm.opacity = winOpacity;
        gm.emissiveIntensity = lampGlow * 1.65;
      }
    }

    // Track warm interior fill lights over the open coach
    const openObj = this.lastOpenCoachId ? this.coaches.get(this.lastOpenCoachId) : undefined;
    const lightIntensity = openObj && openObj.openAmount > 0.1 ? (0.45 + lampGlow * 1.45) * openObj.openAmount : 0;
    const offsets = [-5.4, 0, 5.4];
    for (let i = 0; i < this.interiorLights.length; i++) {
      const pl = this.interiorLights[i];
      if (openObj && lightIntensity > 0.01) {
        pl.position.set(openObj.worldX + offsets[i], COACH_ROOF_Y - 0.35, 0.0);
        pl.intensity = lightIntensity * 3.8;
      } else {
        pl.intensity = 0;
      }
    }
  }

  public dispose(): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    for (const c of this.allCoachList) {
      c.root.traverse((obj) => {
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
