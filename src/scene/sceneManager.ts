import * as THREE from 'three';
import {
  COACH_DEFS,
  COACH_ROOF_Y,
  getCoachBerths,
  getCoachX,
  LOCO_X,
  TRAINS,
  type ViewMode,
} from '../data/trainData';
import type { TripStore } from '../state/store';
import { PIER_SPACING, SeaBridgeSystem } from './bridge';
import { CoachRakeSystem } from './coaches';
import { EnvironmentSystem } from './environment';
import { SeagullFlock } from './gulls';
import { DieselLocomotive } from './locomotive';
import { SkyAndSeaSystem } from './skyAndSea';
import { buildTextureBundle, disposeTextureBundle, type TextureBundle } from './textures';

export interface WorldLabelHook {
  onCoachClick: (coachId: string) => void;
  onBerthClick: (berthNumber: number) => void;
}

export class SceneManager {
  private canvas: HTMLCanvasElement;
  private labelsRoot: HTMLElement;
  private store: TripStore;
  private hooks: WorldLabelHook;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envSystem: EnvironmentSystem | null = null;
  private textures: TextureBundle | null = null;
  private skySea: SkyAndSeaSystem | null = null;
  private bridge: SeaBridgeSystem | null = null;
  private loco: DieselLocomotive | null = null;
  private rake: CoachRakeSystem | null = null;
  private gulls: SeagullFlock | null = null;

  public isWebGLSupported = true;
  private contextLost = false;
  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private scrollX = 0;
  private currentSpeed = 6.4;
  private pointerDown = false;
  private pointerMoved = false;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  // Camera state
  private camPos = new THREE.Vector3(78, 2.2, 34);
  private camTarget = new THREE.Vector3(56, 2.5, 0);
  private desiredPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private camUp = new THREE.Vector3(0, 1, 0);
  private desiredUp = new THREE.Vector3(0, 1, 0);
  private openingProgress = 0;
  private openingDone = false;

  // Interactive camera controls per mode
  private orbitYaw = 0.62;
  private orbitPitch = 0.08;
  private orbitDist = 30;
  private trainScrollX = getCoachX(10); // focused near S2
  private insideYaw = -Math.PI / 2; // looking straight out toward sea (-Z)
  private insidePitch = -0.05;
  private mobileCoachScrollNorm = 0.5; // 0..1 synced with vertical berth plan scroll

  private coachLabelPool = new Map<string, HTMLButtonElement>();
  private berthLabelPool = new Map<string, HTMLButtonElement>();
  private projVec = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    labelsRoot: HTMLElement,
    store: TripStore,
    hooks: WorldLabelHook
  ) {
    this.canvas = canvas;
    this.labelsRoot = labelsRoot;
    this.store = store;
    this.hooks = hooks;
  }

  public async init(onProgress: (fraction: number, caption: string) => void): Promise<boolean> {
    const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 45));

    try {
      const test = document.createElement('canvas');
      const gl = test.getContext('webgl2') || test.getContext('webgl');
      if (!gl) {
        this.isWebGLSupported = false;
        onProgress(1, 'Photo mode ready');
        return false;
      }
    } catch {
      this.isWebGLSupported = false;
      onProgress(1, 'Photo mode ready');
      return false;
    }

    onProgress(0.14, 'Warming the coast');
    await tick();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true, // required for "Save as picture" ticket snapshot!
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMappingExposure = 1.04;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#a9c7d9', 0.0029);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.15, 720);
    this.camera.position.copy(this.camPos);

    onProgress(0.32, 'Weathering iron & stone');
    await tick();
    this.textures = buildTextureBundle();
    const initialHour = this.resolveHourFromDeparture();

    onProgress(0.54, 'Laying the sea bridge');
    await tick();
    this.envSystem = new EnvironmentSystem(this.renderer);
    this.envSystem.snapToHour(this.scene, initialHour);
    this.skySea = new SkyAndSeaSystem(this.scene, PIER_SPACING);
    this.skySea.snapHour(initialHour);
    this.bridge = new SeaBridgeSystem(this.scene, this.textures);

    onProgress(0.74, 'Coupling locomotive 4207');
    await tick();
    this.loco = new DieselLocomotive(this.scene, this.textures);
    this.gulls = new SeagullFlock(this.scene);

    onProgress(0.9, 'Preparing twelve coaches');
    await tick();
    this.rake = new CoachRakeSystem(this.scene, this.textures);
    this.syncFromStore('init');

    // Bind pointer & resize events
    this.bindEvents();
    onProgress(1.0, 'All aboard');

    this.lastTs = performance.now();
    this.loop(this.lastTs);
    return true;
  }

  public startOpeningGlide(): void {
    this.openingProgress = 0;
    this.openingDone = false;
    this.camPos.set(92, 5.2, 46);
    this.camTarget.set(52, 1.8, 0);
  }

  public setMobileCoachScroll(norm: number): void {
    this.mobileCoachScrollNorm = THREE.MathUtils.clamp(norm, 0, 1);
  }

  private resolveHourFromDeparture(): number {
    const dep = this.store.state.departure;
    const match = TRAINS.find((t) => t.departs === dep);
    return match ? match.hourValue : this.store.state.train.hourValue;
  }

  public captureFrameDataUrl(): string | null {
    if (this.contextLost || !this.renderer || !this.scene || !this.camera) return null;
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL('image/jpeg', 0.92);
  }

  public syncFromStore(reason: string): void {
    if (!this.skySea || !this.rake) return;
    const s = this.store.state;
    this.skySea.setTargetHour(this.resolveHourFromDeparture());

    const openId = s.view === 'coach' || s.view === 'inside' || s.view === 'form' ? s.coachId : null;
    this.rake.syncState(openId, s.availability, s.selectedBerths);

    if (reason === 'class' || reason === 'view' || reason === 'another') {
      const coachX = getCoachX(this.store.getCoach().rakeIndex);
      if (s.view === 'train') {
        this.trainScrollX = coachX;
      }
    }

    if (reason === 'inside' && s.selectedBerths.length > 0) {
      const coach = this.store.getCoach();
      if (coach.classCode !== 'PC' && coach.classCode !== 'V1') {
        const b = getCoachBerths(coach.classCode).find((x) => x.number === s.selectedBerths[0]);
        if (b) {
          this.insideYaw = b.isSide ? -Math.PI * 0.52 : -Math.PI * 0.5;
          this.insidePitch = -0.06;
        }
      }
    }

    if (reason === 'openCoach') {
      this.mobileCoachScrollNorm = 0.5;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.rafId);
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    if (!this.renderer || !this.scene) return;
    this.envSystem?.rebuild(this.renderer, this.scene, this.resolveHourFromDeparture());
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private onResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDown = true;
    this.pointerMoved = false;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    const view = this.store.state.view;

    // Hover feedback inside open coach
    if (!this.pointerDown && (view === 'coach' || view === 'inside')) {
      const hit = this.raycastBerth(e.clientX, e.clientY);
      this.rake?.setHoveredBerth(hit);
      this.canvas.classList.toggle('is-pointer', Boolean(hit));
    }

    if (!this.pointerDown) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;

    if (Math.hypot(e.clientX - this.startX, e.clientY - this.startY) > 6) {
      this.pointerMoved = true;
    }

    if (view === 'sea') {
      this.orbitYaw -= dx * 0.0055;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.0045, -0.05, 0.72);
    } else if (view === 'train') {
      const isPortrait = window.innerWidth < window.innerHeight;
      const delta = isPortrait ? -dy : -dx;
      const minX = getCoachX(0) - 4;
      const maxX = LOCO_X - 4;
      this.trainScrollX = THREE.MathUtils.clamp(this.trainScrollX + delta * 0.14, minX, maxX);
    } else if (view === 'inside') {
      this.insideYaw -= dx * 0.006;
      this.insidePitch = THREE.MathUtils.clamp(this.insidePitch - dy * 0.005, -0.45, 0.55);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    if (this.pointerMoved) return;

    const view = this.store.state.view;
    if (view === 'coach' || view === 'inside') {
      const hit = this.raycastBerth(e.clientX, e.clientY);
      if (hit) {
        this.hooks.onBerthClick(hit.num);
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    const view = this.store.state.view;
    if (view === 'sea') {
      e.preventDefault();
      this.orbitDist = THREE.MathUtils.clamp(this.orbitDist + e.deltaY * 0.035, 16, 78);
    } else if (view === 'train') {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const minX = getCoachX(0) - 4;
      const maxX = LOCO_X - 4;
      this.trainScrollX = THREE.MathUtils.clamp(this.trainScrollX + delta * 0.08, minX, maxX);
    }
  };

  private raycastBerth(clientX: number, clientY: number): { coachId: string; num: number } | null {
    if (!this.camera || !this.rake) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    const coach = this.rake.getOpenCoach(this.store.state.coachId);
    if (!coach || coach.hitMeshes.length === 0) return null;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(coach.hitMeshes, false);
    if (hits.length === 0) return null;
    const ud = hits[0].object.userData;
    return { coachId: ud.coachId, num: ud.berthNumber };
  }

  private computeDesiredCamera(dt: number, view: ViewMode): void {
    const isPortrait = window.innerHeight > window.innerWidth * 1.05;
    this.desiredUp.set(0, 1, 0);

    if (view === 'sea') {
      if (this.store.state.showOverviewAngle) {
        // Panoramic high bridge shot matching screenshot 02-the-long-bridge.jpg
        this.desiredTarget.set(16, 1.5, 0);
        this.desiredPos.set(-18, 22, 54);
      } else {
        // Hero angle framing locomotive 4207 & rolling blue coaches over stone piers
        const pivotX = 52;
        const pivotY = 1.9;
        if (!this.openingDone) {
          this.openingProgress = Math.min(1, this.openingProgress + dt * 0.48);
          if (this.openingProgress >= 1) this.openingDone = true;
        }
        const breath = Math.sin(this.elapsed * 0.25) * 0.45;
        this.desiredTarget.set(pivotX, pivotY, 0);
        const r = this.orbitDist;
        const cp = Math.cos(this.orbitPitch);
        this.desiredPos.set(
          pivotX + Math.sin(this.orbitYaw) * r * cp,
          pivotY + Math.sin(this.orbitPitch) * r + 1.0 + breath * 0.15,
          Math.cos(this.orbitYaw) * r * cp
        );
      }
      return;
    }

    if (view === 'train') {
      // Overhead drag-along view showing coaches + free berth labels
      if (isPortrait) {
        this.desiredTarget.set(this.trainScrollX, 2.0, 0);
        this.desiredPos.set(this.trainScrollX - 1.5, 42, 0.2);
        this.desiredUp.set(1, 0, 0); // vertical train on portrait phone!
      } else {
        this.desiredTarget.set(this.trainScrollX, 1.6, 0);
        this.desiredPos.set(this.trainScrollX - 11, 22, 34);
      }
      return;
    }

    const activeCoach = this.store.getCoach();
    const cx = getCoachX(activeCoach.rakeIndex);

    if (view === 'coach') {
      if (isPortrait) {
        // Upright coach standing vertically above scrollable berth plan!
        const offsetAlong = (0.5 - this.mobileCoachScrollNorm) * 14.0;
        this.desiredTarget.set(cx + offsetAlong, 1.6, 2.4);
        this.desiredPos.set(cx + offsetAlong, 24.5, 2.6);
        this.desiredUp.set(1, 0, 0);
      } else {
        // Landscape crisp cutaway coach centered slightly high above low berth plan strip
        this.desiredTarget.set(cx, 1.5, 2.15);
        this.desiredPos.set(cx, 17.8, 12.6);
      }
      return;
    }

    if (view === 'inside') {
      // Swoop down inside bay/cabin/row, looking right out at the rolling ocean!
      const cc = activeCoach.classCode;
      const bNum = this.store.state.selectedBerths[0] ?? 1;
      const berths = cc !== 'PC' && cc !== 'V1' ? getCoachBerths(cc) : [];
      const b = berths.find((x) => x.number === bNum) ?? berths[0];

      if (b && cc === 'CC') {
        const clampedLocalX = THREE.MathUtils.clamp(b.localX - 2.1, -7.8, 7.2);
        const eyeX = cx + clampedLocalX;
        const eyeY = 2.95;
        const eyeZ = 0.72;
        this.desiredPos.set(eyeX, eyeY, eyeZ);
        const dir = new THREE.Vector3(
          Math.cos(this.insidePitch) * Math.cos(this.insideYaw + 0.55),
          Math.sin(this.insidePitch),
          Math.cos(this.insidePitch) * Math.sin(this.insideYaw + 0.55)
        );
        this.desiredTarget.copy(this.desiredPos).addScaledVector(dir, 5);
      } else if (b) {
        const clampedLocalX = THREE.MathUtils.clamp(
          b.localX + (b.isSide ? -0.35 : b.facingX * 0.65),
          -7.6,
          7.6
        );
        const eyeX = cx + clampedLocalX;
        const eyeY = 3.05;
        const eyeZ = 0.72;
        this.desiredPos.set(eyeX, eyeY, eyeZ);
        const dir = new THREE.Vector3(
          Math.cos(this.insidePitch) * Math.cos(this.insideYaw),
          Math.sin(this.insidePitch),
          Math.cos(this.insidePitch) * Math.sin(this.insideYaw)
        );
        this.desiredTarget.copy(this.desiredPos).addScaledVector(dir, 5);
      }
      return;
    }

    if (view === 'form') {
      // Slide open coach nicely to the LEFT half while paper form slides in on the RIGHT!
      if (isPortrait) {
        this.desiredTarget.set(cx, 1.4, 7.2);
        this.desiredPos.set(cx, 25.0, 7.5);
        this.desiredUp.set(1, 0, 0);
      } else {
        this.desiredTarget.set(cx + 5.8, 1.6, 1.6);
        this.desiredPos.set(cx + 5.8, 20.5, 16.5);
      }
      return;
    }

    if (view === 'ticket') {
      // Serene low side-on view rolling steadily right past behind the transparent ticket window!
      if (isPortrait) {
        this.desiredTarget.set(cx - 2, 1.9, 0);
        this.desiredPos.set(cx - 2, 2.5, 19.5);
      } else {
        this.desiredTarget.set(cx - 10, 1.35, 0);
        this.desiredPos.set(cx - 10, 2.0, 22.8);
      }
    }
  }

  private updateWorldLabels(): void {
    if (!this.camera || !this.rake) return;
    const view = this.store.state.view;
    const w = window.innerWidth;
    const h = window.innerHeight;

    // 1) Floating coach badges in 'train' view
    for (const def of COACH_DEFS) {
      let el = this.coachLabelPool.get(def.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'coach-pill';
        el.dataset.screen = 'berth';
        el.addEventListener('click', () => this.hooks.onCoachClick(def.id));
        this.labelsRoot.appendChild(el);
        this.coachLabelPool.set(def.id, el);
      }

      if (view !== 'train' || !def.bookable || def.classCode === 'PC' || def.classCode === 'V1') {
        el.style.display = 'none';
        continue;
      }

      this.projVec.set(getCoachX(def.rakeIndex), COACH_ROOF_Y + 0.9, 0);
      this.projVec.project(this.camera);
      if (this.projVec.z > 1 || this.projVec.z < -1) {
        el.style.display = 'none';
        continue;
      }
      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;
      if (sx < -40 || sx > w + 40 || sy < 40 || sy > h - 100) {
        el.style.display = 'none';
        continue;
      }

      const full = this.store.state.train.fullOverrides[def.classCode];
      const free = this.store.getFreeCount(def.id);
      const active = this.store.state.coachId === def.id;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-full', Boolean(full));
      el.innerHTML = `<strong>${def.label}</strong><span>${full ? full.status : `${free} free`}</span>`;
      el.style.display = 'flex';
      el.style.left = `${sx}px`;
      el.style.top = `${sy}px`;
    }

    // 2) Floating berth number tags in 'coach', 'inside', and 'form' views
    const showBerths = view === 'coach' || view === 'inside' || view === 'form';
    const openCoach = showBerths ? this.rake.getOpenCoach(this.store.state.coachId) : undefined;
    const selectedSet = new Set(this.store.state.selectedBerths);
    const takenSet = this.store.state.availability[this.store.state.coachId] ?? new Set<number>();
    const activeBay =
      view === 'inside' && openCoach && openCoach.def.classCode !== 'PC' && openCoach.def.classCode !== 'V1'
        ? getCoachBerths(openCoach.def.classCode).find((b) => this.store.state.selectedBerths.includes(b.number))?.bayIndex
        : undefined;

    const activeKeys = new Set<string>();
    if (openCoach && openCoach.interiorBuilt) {
      openCoach.berthVisuals.forEach((bv, num) => {
        const isSel = selectedSet.has(num);
        const isNearbyFree =
          view === 'inside' && !isSel && !takenSet.has(num) && Math.abs(bv.info.bayIndex - (activeBay ?? -99)) <= 1;
        if (!isSel && !isNearbyFree) return;

        const key = `${openCoach.def.id}-${num}`;
        activeKeys.add(key);
        let el = this.berthLabelPool.get(key);
        if (!el) {
          el = document.createElement('button');
          el.type = 'button';
          el.className = 'berth-tag';
          el.textContent = String(num);
          el.addEventListener('click', () => this.hooks.onBerthClick(num));
          this.labelsRoot.appendChild(el);
          this.berthLabelPool.set(key, el);
        }

        this.projVec.set(
          openCoach.worldX + bv.labelAnchor.x,
          bv.labelAnchor.y,
          bv.labelAnchor.z
        );
        this.projVec.project(this.camera!);
        if (this.projVec.z > 1 || this.projVec.z < -1) {
          el.style.display = 'none';
          return;
        }
        const sx = (this.projVec.x * 0.5 + 0.5) * w;
        const sy = (-this.projVec.y * 0.5 + 0.5) * h;
        if (sx < 10 || sx > w - 10 || sy < 50 || sy > h - 20) {
          el.style.display = 'none';
          return;
        }
        el.classList.toggle('is-free', !isSel);
        el.style.display = 'block';
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
      });
    }

    this.berthLabelPool.forEach((el, key) => {
      if (!activeKeys.has(key)) el.style.display = 'none';
    });
  }

  private loop = (ts: number): void => {
    if (this.contextLost) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (!this.renderer || !this.scene || !this.camera || !this.skySea || !this.bridge || !this.loco || !this.rake || !this.gulls) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += dt;

    const view = this.store.state.view;
    // Train keeps rolling smoothly the whole time, easing gently when inspecting open berths
    const targetSpeed = view === 'coach' || view === 'form' ? 3.2 : view === 'inside' ? 4.4 : 6.4;
    this.currentSpeed = THREE.MathUtils.lerp(
      this.currentSpeed,
      targetSpeed,
      1 - Math.exp(-3.0 * dt)
    );
    this.scrollX += this.currentSpeed * dt;

    this.skySea.update(dt, this.elapsed, this.scrollX, this.renderer, this.scene);
    this.envSystem?.update(this.scene, dt, this.skySea.getCurrentHour());
    const lampGlow = this.skySea.getLampGlow();
    this.bridge.update(this.scrollX);
    this.loco.update(dt, this.currentSpeed, lampGlow, this.scrollX);
    this.rake.update(dt, this.currentSpeed, lampGlow, this.scrollX);
    this.gulls.update(this.elapsed);

    // Frame-rate-independent smooth camera damping
    this.computeDesiredCamera(dt, view);
    const damp = view === 'inside' && this.pointerDown ? 14 : view === 'sea' && !this.openingDone ? 2.0 : 5.4;
    const f = 1 - Math.exp(-damp * dt);
    const upF = 1 - Math.exp(-6.2 * dt);
    this.camPos.lerp(this.desiredPos, f);
    this.camTarget.lerp(this.desiredTarget, f);
    this.camUp.lerp(this.desiredUp, upF).normalize();

    this.camera.position.copy(this.camPos);
    this.camera.up.copy(this.camUp);
    this.camera.lookAt(this.camTarget);

    this.renderer.render(this.scene, this.camera);
    this.updateWorldLabels();
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.envSystem?.dispose();
    this.envSystem = null;
    this.skySea?.dispose();
    this.bridge?.dispose();
    this.loco?.dispose();
    this.rake?.dispose();
    this.gulls?.dispose();
    if (this.textures) {
      disposeTextureBundle(this.textures);
      this.textures = null;
    }
    if (this.scene) {
      this.scene.environment = null;
    }
    this.renderer?.dispose();
  }
}
