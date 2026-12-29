import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HOUR_PALETTES, type AtmospherePalette } from './skyAndSea';

interface CachedPresetEnv {
  target: THREE.WebGLRenderTarget;
  sourceTex: THREE.Texture | null;
}

/**
 * Generates a linear HDR-range equirectangular sky/sea environment texture
 * directly in memory so offline/local Vite dev never fails on external .hdr files.
 * Returns a DataTexture with bright specular sun/moon lobes for realistic PBR reflections.
 */
function buildProceduralHdrEquirect(palette: AtmospherePalette): THREE.DataTexture | null {
  const width = 128;
  const height = 64;
  const data = new Float32Array(width * height * 4);

  const sunDir = palette.sunDir.clone().normalize();
  const moonDir = new THREE.Vector3(-0.32, 0.44, -0.84).normalize();
  const dir = new THREE.Vector3();
  const col = new THREE.Color();
  const seaBounce = palette.seaDeep.clone().lerp(palette.seaShallow, 0.35);

  for (let y = 0; y < height; y++) {
    // v = 0 at bottom (-Y), 1 at top (+Y) for EquirectangularReflectionMapping
    const v = (y + 0.5) / height;
    const phi = (1.0 - v) * Math.PI; // 0 at zenith (+Y), PI at nadir (-Y)
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const theta = u * Math.PI * 2.0;

      dir.set(sinPhi * Math.cos(theta), cosPhi, sinPhi * Math.sin(theta)).normalize();

      if (dir.y >= 0.0) {
        const h = dir.y;
        const midMix = THREE.MathUtils.smoothstep(h, 0.0, 0.32);
        const zenMix = THREE.MathUtils.smoothstep(h, 0.24, 0.88);
        col.copy(palette.horizon).lerp(palette.midSky, midMix).lerp(palette.zenith, zenMix);

        // Subtle cloud luminance sheen in upper sky
        const cloudLobe = Math.max(0, Math.sin(theta * 3.0 + h * 5.0) * Math.cos(theta * 2.0 - h * 3.0));
        col.lerp(palette.cloudLight, cloudLobe * 0.14 * (1.0 - palette.starIntensity * 0.7));

        // Linear HDR sun/sky directional radiance boost
        const sunDot = Math.max(0, dir.dot(sunDir));
        const sunGlow = Math.pow(sunDot, 10.0) * (0.65 * palette.sunDiscIntensity + 0.12);
        const sunCore = Math.pow(sunDot, 96.0) * palette.sunDiscIntensity * 5.8;
        col.r += palette.sunColor.r * (sunGlow + sunCore);
        col.g += palette.sunColor.g * (sunGlow + sunCore);
        col.b += palette.sunColor.b * (sunGlow + sunCore);

        // Cool moonlight specular lobe for blue hour / night presets
        if (palette.moonIntensity > 0.01) {
          const mDot = Math.max(0, dir.dot(moonDir));
          const mGlow = Math.pow(mDot, 18.0) * palette.moonIntensity * 0.45;
          const mCore = Math.pow(mDot, 128.0) * palette.moonIntensity * 2.4;
          col.r += 0.78 * (mGlow + mCore);
          col.g += 0.88 * (mGlow + mCore);
          col.b += 1.0 * (mGlow + mCore);
        }
      } else {
        // Lower hemisphere: water bounce fading from horizon to deep sea
        const depth = THREE.MathUtils.smoothstep(-dir.y, 0.0, 0.45);
        col.copy(palette.horizon).multiplyScalar(0.55).lerp(seaBounce, depth);
      }

      const idx = (y * width + x) * 4;
      data[idx] = col.r;
      data[idx + 1] = col.g;
      data[idx + 2] = col.b;
      data[idx + 3] = 1.0;
    }
  }

  try {
    const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

export class EnvironmentSystem {
  private pmrem: THREE.PMREMGenerator;
  private cache = new Map<number, CachedPresetEnv>();
  private fallbackTarget: THREE.WebGLRenderTarget | null = null;
  private activePreset = -1;
  private currentIntensity = 1.0;
  private targetIntensity = 1.0;

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
  }

  private getPresetIntensity(index: number): number {
    // Physical environment reflection balance per departure hour:
    // 0: Morning (22:40), 1: Sunset (05:45), 2: Blue hour (07:10), 3: Night (10:00)
    const table = [1.05, 0.92, 0.72, 0.52];
    return table[index] ?? 0.9;
  }

  private ensurePresetTarget(index: number): THREE.WebGLRenderTarget {
    const existing = this.cache.get(index);
    if (existing) return existing.target;

    const palette = HOUR_PALETTES[index] ?? HOUR_PALETTES[0];
    const equirect = buildProceduralHdrEquirect(palette);

    if (equirect) {
      try {
        const target = this.pmrem.fromEquirectangular(equirect);
        this.cache.set(index, { target, sourceTex: equirect });
        return target;
      } catch {
        equirect.dispose();
      }
    }

    // Safe built-in fallback using Three.js RoomEnvironment if float HDR texture fails
    if (!this.fallbackTarget) {
      const room = new RoomEnvironment();
      this.fallbackTarget = this.pmrem.fromScene(room, 0.04);
      room.dispose();
    }
    return this.fallbackTarget;
  }

  public snapToHour(scene: THREE.Scene, hourValue: number): void {
    const idx = THREE.MathUtils.clamp(Math.round(hourValue), 0, HOUR_PALETTES.length - 1);
    this.activePreset = idx;
    const target = this.ensurePresetTarget(idx);
    scene.environment = target.texture;
    this.currentIntensity = this.getPresetIntensity(idx);
    this.targetIntensity = this.currentIntensity;
    scene.environmentIntensity = this.currentIntensity;
  }

  public update(scene: THREE.Scene, dt: number, hourValue: number): void {
    const idx = THREE.MathUtils.clamp(Math.round(hourValue), 0, HOUR_PALETTES.length - 1);
    if (idx !== this.activePreset) {
      this.activePreset = idx;
      const target = this.ensurePresetTarget(idx);
      scene.environment = target.texture;
      this.targetIntensity = this.getPresetIntensity(idx);
    }

    const lo = Math.floor(THREE.MathUtils.clamp(hourValue, 0, HOUR_PALETTES.length - 1));
    const hi = Math.min(HOUR_PALETTES.length - 1, lo + 1);
    const t = THREE.MathUtils.clamp(hourValue - lo, 0, 1);
    const blendedTarget = THREE.MathUtils.lerp(
      this.getPresetIntensity(lo),
      this.getPresetIntensity(hi),
      t
    );
    this.targetIntensity = blendedTarget;

    const f = 1 - Math.exp(-2.4 * dt);
    this.currentIntensity = THREE.MathUtils.lerp(this.currentIntensity, this.targetIntensity, f);
    scene.environmentIntensity = this.currentIntensity;
  }

  public rebuild(renderer: THREE.WebGLRenderer, scene: THREE.Scene, hourValue: number): void {
    this.dispose();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.activePreset = -1;
    this.snapToHour(scene, hourValue);
  }

  public dispose(): void {
    this.cache.forEach(({ target, sourceTex }) => {
      sourceTex?.dispose();
      target.dispose();
    });
    this.cache.clear();
    if (this.fallbackTarget) {
      this.fallbackTarget.dispose();
      this.fallbackTarget = null;
    }
    this.pmrem.dispose();
  }
}
