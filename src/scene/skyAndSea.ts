import * as THREE from 'three';

export interface AtmospherePalette {
  zenith: THREE.Color;
  midSky: THREE.Color;
  horizon: THREE.Color;
  cloudLight: THREE.Color;
  cloudDark: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  sunDiscIntensity: number;
  moonIntensity: number;
  starIntensity: number;
  seaDeep: THREE.Color;
  seaShallow: THREE.Color;
  fogColor: THREE.Color;
  sunLightIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  lampGlow: number;
  exposure: number;
}

export const HOUR_PALETTES: AtmospherePalette[] = [
  // 0: Morning (clear crisp Indian coastal morning like 01-hero.jpg)
  {
    zenith: new THREE.Color('#3b78b8'),
    midSky: new THREE.Color('#70a6d4'),
    horizon: new THREE.Color('#c8dce8'),
    cloudLight: new THREE.Color('#f7f8f6'),
    cloudDark: new THREE.Color('#a4bacd'),
    sunColor: new THREE.Color('#fff5dc'),
    sunDir: new THREE.Vector3(0.46, 0.56, 0.68).normalize(),
    sunDiscIntensity: 0.9,
    moonIntensity: 0.0,
    starIntensity: 0.0,
    seaDeep: new THREE.Color('#134866'),
    seaShallow: new THREE.Color('#2c7d96'),
    fogColor: new THREE.Color('#a9c7d9'),
    sunLightIntensity: 2.35,
    hemiSky: new THREE.Color('#b6d8f2'),
    hemiGround: new THREE.Color('#3a5c6b'),
    hemiIntensity: 1.05,
    lampGlow: 0.0,
    exposure: 1.04,
  },
  // 1: Sunset (warm low golden hour like 03-sunset.jpg)
  {
    zenith: new THREE.Color('#2f5a87'),
    midSky: new THREE.Color('#7a8ea3'),
    horizon: new THREE.Color('#e0b384'),
    cloudLight: new THREE.Color('#ffd39f'),
    cloudDark: new THREE.Color('#6f6d7b'),
    sunColor: new THREE.Color('#ffc078'),
    sunDir: new THREE.Vector3(0.84, 0.19, 0.5).normalize(),
    sunDiscIntensity: 1.25,
    moonIntensity: 0.0,
    starIntensity: 0.05,
    seaDeep: new THREE.Color('#0f2d45'),
    seaShallow: new THREE.Color('#265570'),
    fogColor: new THREE.Color('#a99e98'),
    sunLightIntensity: 2.1,
    hemiSky: new THREE.Color('#d4b49a'),
    hemiGround: new THREE.Color('#2b3c4b'),
    hemiIntensity: 0.85,
    lampGlow: 0.28,
    exposure: 1.02,
  },
  // 2: Blue hour (deep coastal twilight)
  {
    zenith: new THREE.Color('#102344'),
    midSky: new THREE.Color('#23416e'),
    horizon: new THREE.Color('#5a6a8a'),
    cloudLight: new THREE.Color('#7b86a3'),
    cloudDark: new THREE.Color('#23324e'),
    sunColor: new THREE.Color('#ffa270'),
    sunDir: new THREE.Vector3(0.92, 0.04, -0.32).normalize(),
    sunDiscIntensity: 0.2,
    moonIntensity: 0.55,
    starIntensity: 0.52,
    seaDeep: new THREE.Color('#0b1e34'),
    seaShallow: new THREE.Color('#1a3d5a'),
    fogColor: new THREE.Color('#344869'),
    sunLightIntensity: 0.95,
    hemiSky: new THREE.Color('#5274a6'),
    hemiGround: new THREE.Color('#152230'),
    hemiIntensity: 0.72,
    lampGlow: 0.78,
    exposure: 1.04,
  },
  // 3: Night (starry moonlit coastal night like 04-night.jpg)
  {
    zenith: new THREE.Color('#081326'),
    midSky: new THREE.Color('#11243f'),
    horizon: new THREE.Color('#243b57'),
    cloudLight: new THREE.Color('#314864'),
    cloudDark: new THREE.Color('#111d30'),
    sunColor: new THREE.Color('#9ec0e6'),
    sunDir: new THREE.Vector3(-0.32, 0.44, -0.84).normalize(),
    sunDiscIntensity: 0.0,
    moonIntensity: 1.0,
    starIntensity: 1.0,
    seaDeep: new THREE.Color('#061221'),
    seaShallow: new THREE.Color('#10283d'),
    fogColor: new THREE.Color('#192b42'),
    sunLightIntensity: 0.78,
    hemiSky: new THREE.Color('#4a6e98'),
    hemiGround: new THREE.Color('#101924'),
    hemiIntensity: 0.58,
    lampGlow: 1.0,
    exposure: 1.08,
  },
];

function lerpPalette(a: AtmospherePalette, b: AtmospherePalette, t: number, out: AtmospherePalette): void {
  out.zenith.copy(a.zenith).lerp(b.zenith, t);
  out.midSky.copy(a.midSky).lerp(b.midSky, t);
  out.horizon.copy(a.horizon).lerp(b.horizon, t);
  out.cloudLight.copy(a.cloudLight).lerp(b.cloudLight, t);
  out.cloudDark.copy(a.cloudDark).lerp(b.cloudDark, t);
  out.sunColor.copy(a.sunColor).lerp(b.sunColor, t);
  out.sunDir.copy(a.sunDir).lerp(b.sunDir, t).normalize();
  out.sunDiscIntensity = THREE.MathUtils.lerp(a.sunDiscIntensity, b.sunDiscIntensity, t);
  out.moonIntensity = THREE.MathUtils.lerp(a.moonIntensity, b.moonIntensity, t);
  out.starIntensity = THREE.MathUtils.lerp(a.starIntensity, b.starIntensity, t);
  out.seaDeep.copy(a.seaDeep).lerp(b.seaDeep, t);
  out.seaShallow.copy(a.seaShallow).lerp(b.seaShallow, t);
  out.fogColor.copy(a.fogColor).lerp(b.fogColor, t);
  out.sunLightIntensity = THREE.MathUtils.lerp(a.sunLightIntensity, b.sunLightIntensity, t);
  out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, t);
  out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.lampGlow = THREE.MathUtils.lerp(a.lampGlow, b.lampGlow, t);
  out.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
}

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizon;
  uniform vec3 uCloudLight;
  uniform vec3 uCloudDark;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunDisc;
  uniform float uMoon;
  uniform float uStars;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = max(dir.y, 0.0);

    vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.34, h));
    sky = mix(sky, uZenith, smoothstep(0.24, 0.88, h));

    // Sun glow + disc
    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    sky += uSunColor * pow(sunAmt, 10.0) * (0.28 * uSunDisc + 0.14);
    sky += uSunColor * smoothstep(0.9965, 0.9992, sunAmt) * uSunDisc * 1.4;

    // Moon disc & cool halo
    vec3 moonDir = normalize(vec3(-0.32, 0.44, -0.84));
    float mAmt = max(dot(dir, moonDir), 0.0);
    sky += vec3(0.55, 0.72, 0.96) * pow(mAmt, 24.0) * 0.25 * uMoon;
    sky += vec3(0.88, 0.93, 1.0) * smoothstep(0.9985, 0.9994, mAmt) * uMoon * 1.2;

    // Crisp twinkling stars above horizon
    if (uStars > 0.01 && dir.y > 0.02) {
      vec2 sp = dir.xz / (dir.y + 0.18) * 140.0;
      vec2 cell = floor(sp);
      vec2 frac = fract(sp) - 0.5;
      float r = hash(cell);
      if (r > 0.986) {
        float dist = length(frac);
        float twinkle = 0.72 + 0.28 * sin(uTime * 1.8 + r * 90.0);
        float star = smoothstep(0.18, 0.02, dist) * twinkle;
        sky += vec3(0.88, 0.92, 1.0) * star * uStars * smoothstep(0.02, 0.2, dir.y) * 1.4;
      }
    }

    // Soft coastal cumulus clouds
    if (dir.y > 0.015) {
      vec2 uv = dir.xz / (dir.y + 0.24) * 1.35 + vec2(uTime * 0.008, uTime * 0.002);
      float c = fbm(uv * vec2(1.1, 0.9));
      float c2 = fbm(uv * 2.1 + vec2(4.2, 1.7));
      float density = smoothstep(0.47, 0.79, c * 0.78 + c2 * 0.28);
      float horizonFade = smoothstep(0.015, 0.19, dir.y);
      density *= horizonFade * 0.92;
      float lightBias = clamp(smoothstep(0.32, 0.84, c2) + pow(sunAmt, 4.0) * 0.4, 0.0, 1.0);
      vec3 cCol = mix(uCloudDark, uCloudLight, lightBias);
      sky = mix(sky, cCol, density * (0.95 - uStars * 0.55));
    }

    // Lower hemisphere water bounce blend
    if (dir.y < 0.0) {
      sky = mix(uHorizon, uZenith * 0.45, smoothstep(0.0, -0.35, dir.y));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const SEA_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.095 + wp.z * 0.065 + uTime * 1.35) * 0.22;
    float w2 = sin(wp.x * 0.17 - wp.z * 0.14 + uTime * 1.95) * 0.12;
    float w3 = cos(wp.z * 0.24 + wp.x * 0.05 - uTime * 1.1) * 0.08;
    float w4 = sin(wp.x * 0.31 + wp.z * 0.27 - uTime * 2.15) * 0.045;
    wp.y += w1 + w2 + w3 + w4;
    vWaveHeight = w1 + w2 + w3 + w4;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SEA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScrollX;
  uniform float uPierSpacing;
  uniform vec3 uSeaDeep;
  uniform vec3 uSeaShallow;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunDisc;
  uniform float uLampGlow;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec3 vWorldPos;
  varying float vWaveHeight;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.06 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Scroll world sampling coordinates gently so the sea streams past naturally
    vec2 wp = vWorldPos.xz + vec2(uScrollX, 0.0);

    // Multi-scale animated water ripples & normal perturbation
    float eps = 0.42;
    vec2 flowA = vec2(uTime * 0.14, uTime * 0.22);
    vec2 flowB = vec2(-uTime * 0.25, uTime * 0.18);
    float h0 = fbm(wp * 0.14 + flowA);
    float hx = fbm((wp + vec2(eps, 0.0)) * 0.14 + flowA);
    float hz = fbm((wp + vec2(0.0, eps)) * 0.14 + flowA);
    float h1 = fbm(wp * 0.52 + flowB);
    float hx1 = fbm((wp + vec2(eps * 0.45, 0.0)) * 0.52 + flowB);
    float hz1 = fbm((wp + vec2(0.0, eps * 0.45)) * 0.52 + flowB);

    vec3 N = normalize(vec3(
      (h0 - hx) * 2.35 + (h1 - hx1) * 1.25,
      1.0,
      (h0 - hz) * 2.35 + (h1 - hz1) * 1.25
    ));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float NdotV = max(dot(N, V), 0.0);
    // Physically grounded Schlick Fresnel (F0 = 0.02 for seawater)
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 4.6);
    fresnel = clamp(fresnel * 1.05 + 0.06, 0.0, 0.96);

    // Deep blue-green water body with subtle turquoise chop crests
    float crest = smoothstep(-0.08, 0.34, vWaveHeight + (h0 - 0.5) * 0.42);
    vec3 waterCol = mix(uSeaDeep, uSeaShallow, crest * 0.74 + (1.0 - abs(vWorldPos.z) / 140.0) * 0.18);

    // View-angle sky reflection tinted from zenith to horizon matching active departure preset
    vec3 R = reflect(-V, N);
    float skyElev = clamp(R.y * 1.65, 0.0, 1.0);
    vec3 envSky = mix(uSkyHorizon * 1.04, uSkyZenith * 1.08, pow(skyElev, 0.72));
    vec3 refl = mix(waterCol, envSky, fresnel);

    // Subtle bridge/train silhouette reflection & shadow corridor under deck
    float underBridge = exp(-pow(vWorldPos.z / 4.2, 2.0));
    float corridorRefl = exp(-pow((vWorldPos.z + R.z * 3.8) / 5.2, 2.0)) * smoothstep(-140.0, 80.0, vWorldPos.x);
    refl = mix(refl, refl * 0.68 + uSeaDeep * 0.14, max(underBridge * 0.38, corridorRefl * 0.22));

    // Crisp dual-lobe sun/moon specular sparkle tracking across ripples
    vec3 H = normalize(L + V);
    float specTight = pow(max(dot(N, H), 0.0), 140.0);
    float specBroad = pow(max(dot(N, H), 0.0), 18.0);
    refl += uSunColor * (specTight * 1.6 + specBroad * 0.18) * (0.34 + uSunDisc * 0.88);

    // Warm headlamp + lit coach window reflection shimmer on water at dusk/night
    if (uLampGlow > 0.05) {
      float trainGlowBand = exp(-pow((vWorldPos.z - 6.5) / 11.0, 2.0)) * smoothstep(-120.0, 40.0, vWorldPos.x) * smoothstep(95.0, 42.0, vWorldPos.x);
      float headPath = exp(-pow((vWorldPos.x - 86.0) / 18.0, 2.0)) * exp(-pow(vWorldPos.z / 6.8, 2.0));
      float rippleMask = 0.45 + 0.55 * smoothstep(0.32, 0.84, h1 + (h0 - 0.5) * 0.4);
      refl += vec3(1.0, 0.78, 0.42) * uLampGlow * (trainGlowBand * 0.16 + headPath * 0.28) * rippleMask;
    }

    // Fine white foam caps on tall ocean chop
    float chopFoam = smoothstep(0.68, 0.86, h0 * 0.65 + h1 * 0.45 + vWaveHeight * 0.45) * 0.36;

    // Analytical pier foam rings & trailing tidal wakes locked precisely to repeating piers!
    float localPierX = mod(vWorldPos.x + uScrollX + uPierSpacing * 0.5, uPierSpacing) - uPierSpacing * 0.5;
    // Two stone caissons per pier aligned at z = -1.6 and z = +1.6
    float dA = length(vec2(localPierX * 0.82, vWorldPos.z + 1.55));
    float dB = length(vec2(localPierX * 0.82, vWorldPos.z - 1.55));
    float pierDist = min(dA, dB);

    float foamNoise = fbm(vec2(localPierX * 0.75, vWorldPos.z * 0.45) + vec2(0.0, uTime * 0.42));
    // Tight churning collar hugging each stone caisson
    float collar = smoothstep(4.2, 1.35, pierDist + (foamNoise - 0.5) * 1.9);
    // Downstream tidal foam ribbons streaming along +/- Z away from each pier
    float wakeBand = exp(-pow(localPierX / 2.9, 2.0));
    float wakeLen = smoothstep(14.5, 1.2, abs(vWorldPos.z)) * wakeBand;
    float wakeFoam = smoothstep(0.46, 0.72, foamNoise + wakeLen * 0.48) * wakeLen;

    float totalFoam = clamp(chopFoam + collar * 0.92 + wakeFoam * 0.78, 0.0, 1.0);
    // Keep crisp foam visible even in distance, slightly softened by lighting
    vec3 foamCol = mix(vec3(0.76, 0.84, 0.9), vec3(0.95, 0.97, 0.98), clamp(uSunDisc * 0.8 + 0.25, 0.0, 1.0));
    vec3 finalCol = mix(refl, foamCol, totalFoam);

    // Distance atmospheric fog
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.65));
    finalCol = mix(finalCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export class SkyAndSeaSystem {
  public skyMesh: THREE.Mesh;
  public seaMesh: THREE.Mesh;
  public coastGroup: THREE.Group;
  public lighthouseBeam: THREE.Mesh;
  public lighthouseLantern: THREE.MeshBasicMaterial;
  public sunLight: THREE.DirectionalLight;
  public hemiLight: THREE.HemisphereLight;
  public fillLight: THREE.DirectionalLight;
  public currentPalette: AtmospherePalette;

  private skyMat: THREE.ShaderMaterial;
  private seaMat: THREE.ShaderMaterial;
  private currentHour = 0;
  private targetHour = 0;
  private tempPalette: AtmospherePalette;
  private beamAngle = 0;

  constructor(scene: THREE.Scene, pierSpacing: number) {
    this.currentPalette = this.clonePalette(HOUR_PALETTES[0]);
    this.tempPalette = this.clonePalette(HOUR_PALETTES[0]);

    // Lights
    this.sunLight = new THREE.DirectionalLight('#fff5dc', 2.35);
    this.sunLight.position.set(55, 70, 82);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    this.sunLight.shadow.camera.left = -95;
    this.sunLight.shadow.camera.right = 95;
    this.sunLight.shadow.camera.top = 55;
    this.sunLight.shadow.camera.bottom = -55;
    this.sunLight.shadow.bias = -0.0006;
    scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight('#b6d8f2', '#3a5c6b', 1.05);
    scene.add(this.hemiLight);

    this.fillLight = new THREE.DirectionalLight('#8ab8dc', 0.45);
    this.fillLight.position.set(-40, 26, -65);
    scene.add(this.fillLight);

    // Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: this.currentPalette.zenith.clone() },
        uMidSky: { value: this.currentPalette.midSky.clone() },
        uHorizon: { value: this.currentPalette.horizon.clone() },
        uCloudLight: { value: this.currentPalette.cloudLight.clone() },
        uCloudDark: { value: this.currentPalette.cloudDark.clone() },
        uSunDir: { value: this.currentPalette.sunDir.clone() },
        uSunColor: { value: this.currentPalette.sunColor.clone() },
        uSunDisc: { value: this.currentPalette.sunDiscIntensity },
        uMoon: { value: this.currentPalette.moonIntensity },
        uStars: { value: this.currentPalette.starIntensity },
        uTime: { value: 0 },
      },
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 24), this.skyMat);
    scene.add(this.skyMesh);

    // Ocean Plane (huge subdivided sheet for crisp swells near camera)
    const seaGeo = new THREE.PlaneGeometry(920, 760, 96, 84);
    seaGeo.rotateX(-Math.PI / 2);
    this.seaMat = new THREE.ShaderMaterial({
      vertexShader: SEA_VERT,
      fragmentShader: SEA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uScrollX: { value: 0 },
        uPierSpacing: { value: pierSpacing },
        uSeaDeep: { value: this.currentPalette.seaDeep.clone() },
        uSeaShallow: { value: this.currentPalette.seaShallow.clone() },
        uSkyZenith: { value: this.currentPalette.zenith.clone() },
        uSkyHorizon: { value: this.currentPalette.horizon.clone() },
        uSunDir: { value: this.currentPalette.sunDir.clone() },
        uSunColor: { value: this.currentPalette.sunColor.clone() },
        uSunDisc: { value: this.currentPalette.sunDiscIntensity },
        uLampGlow: { value: this.currentPalette.lampGlow },
        uFogColor: { value: this.currentPalette.fogColor.clone() },
        uFogDensity: { value: 0.0029 },
      },
    });
    this.seaMesh = new THREE.Mesh(seaGeo, this.seaMat);
    this.seaMesh.position.y = -5.9;
    scene.add(this.seaMesh);

    // Distant low coast with coconut palms & lighthouse (Prompt 3)
    const coast = this.buildDistantCoast();
    this.coastGroup = coast.group;
    this.lighthouseBeam = coast.beam;
    this.lighthouseLantern = coast.lanternMat;
    scene.add(this.coastGroup);
  }

  private clonePalette(p: AtmospherePalette): AtmospherePalette {
    return {
      ...p,
      zenith: p.zenith.clone(),
      midSky: p.midSky.clone(),
      horizon: p.horizon.clone(),
      cloudLight: p.cloudLight.clone(),
      cloudDark: p.cloudDark.clone(),
      sunColor: p.sunColor.clone(),
      sunDir: p.sunDir.clone(),
      seaDeep: p.seaDeep.clone(),
      seaShallow: p.seaShallow.clone(),
      fogColor: p.fogColor.clone(),
      hemiSky: p.hemiSky.clone(),
      hemiGround: p.hemiGround.clone(),
    };
  }

  private buildDistantCoast() {
    const group = new THREE.Group();
    group.position.set(18, -5.85, -245);

    // Low sandy coastal strip
    const landMat = new THREE.MeshStandardMaterial({
      color: '#5f6f58',
      roughness: 0.96,
      metalness: 0.0,
    });
    const sandMat = new THREE.MeshStandardMaterial({
      color: '#c4b89c',
      roughness: 0.95,
    });

    const beach = new THREE.Mesh(new THREE.BoxGeometry(540, 1.3, 38), sandMat);
    beach.position.set(0, 0.4, 0);
    group.add(beach);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(490, 2.2, 26), landMat);
    ridge.position.set(8, 1.8, -8);
    group.add(ridge);

    // Silhouette coconut palms along the shore
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3f34', roughness: 0.95 });
    const frondMat = new THREE.MeshStandardMaterial({ color: '#395239', roughness: 0.85 });
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 7.2, 5);
    const frondGeo = new THREE.ConeGeometry(2.6, 2.8, 6);

    for (let i = -28; i <= 28; i++) {
      const px = i * 8.6 + Math.sin(i * 2.1) * 2.2;
      const pz = -2 + Math.cos(i * 1.4) * 5;
      const scale = 0.72 + (Math.sin(i * 3.7) * 0.5 + 0.5) * 0.55;
      const palm = new THREE.Group();
      palm.position.set(px, 2.2, pz);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 3.2 * scale;
      trunk.rotation.z = Math.sin(i * 1.9) * 0.14;
      trunk.scale.setScalar(scale);
      palm.add(trunk);

      const crown = new THREE.Mesh(frondGeo, frondMat);
      crown.position.set(Math.sin(i * 1.9) * 0.8 * scale, 6.2 * scale, 0);
      crown.scale.set(1.3 * scale, 0.65 * scale, 1.3 * scale);
      palm.add(crown);
      group.add(palm);
    }

    // Striped red & white lighthouse on the headland
    const lh = new THREE.Group();
    lh.position.set(88, 2.0, -4);
    const stripeWhite = new THREE.MeshStandardMaterial({ color: '#ece9df', roughness: 0.8 });
    const stripeRed = new THREE.MeshStandardMaterial({ color: '#a83c2c', roughness: 0.82 });
    const towerSegs = 5;
    for (let s = 0; s < towerSegs; s++) {
      const rBot = 3.1 - s * 0.32;
      const rTop = 3.1 - (s + 1) * 0.32;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, 4.4, 12),
        s % 2 === 0 ? stripeWhite : stripeRed
      );
      seg.position.y = 2.2 + s * 4.4;
      lh.add(seg);
    }

    const gallery = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 1.8, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: '#2b3236', roughness: 0.6 })
    );
    gallery.position.y = towerSegs * 4.4 + 0.4;
    lh.add(gallery);

    const lanternMat = new THREE.MeshBasicMaterial({ color: '#ffe8a8' });
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.9, 10), lanternMat);
    lantern.position.y = towerSegs * 4.4 + 1.8;
    lh.add(lantern);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.8, 10), stripeRed);
    cap.position.y = towerSegs * 4.4 + 3.6;
    lh.add(cap);

    // Sweeping soft beacon cone
    const beamGeo = new THREE.ConeGeometry(12, 84, 16, 1, true);
    beamGeo.translate(0, -42, 0);
    beamGeo.rotateZ(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ffefc2',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = towerSegs * 4.4 + 1.8;
    lh.add(beam);

    group.add(lh);
    return { group, beam, lanternMat };
  }

  public setTargetHour(hourValue: number): void {
    this.targetHour = THREE.MathUtils.clamp(hourValue, 0, HOUR_PALETTES.length - 1);
  }

  public snapHour(hourValue: number): void {
    this.targetHour = hourValue;
    this.currentHour = hourValue;
    this.applyHourPalette(hourValue);
  }

  private applyHourPalette(val: number): void {
    const lo = Math.floor(val);
    const hi = Math.min(HOUR_PALETTES.length - 1, lo + 1);
    const t = val - lo;
    lerpPalette(HOUR_PALETTES[lo], HOUR_PALETTES[hi], t, this.tempPalette);
    this.currentPalette = this.tempPalette;

    this.skyMat.uniforms.uZenith.value.copy(this.tempPalette.zenith);
    this.skyMat.uniforms.uMidSky.value.copy(this.tempPalette.midSky);
    this.skyMat.uniforms.uHorizon.value.copy(this.tempPalette.horizon);
    this.skyMat.uniforms.uCloudLight.value.copy(this.tempPalette.cloudLight);
    this.skyMat.uniforms.uCloudDark.value.copy(this.tempPalette.cloudDark);
    this.skyMat.uniforms.uSunDir.value.copy(this.tempPalette.sunDir);
    this.skyMat.uniforms.uSunColor.value.copy(this.tempPalette.sunColor);
    this.skyMat.uniforms.uSunDisc.value = this.tempPalette.sunDiscIntensity;
    this.skyMat.uniforms.uMoon.value = this.tempPalette.moonIntensity;
    this.skyMat.uniforms.uStars.value = this.tempPalette.starIntensity;

    this.seaMat.uniforms.uSeaDeep.value.copy(this.tempPalette.seaDeep);
    this.seaMat.uniforms.uSeaShallow.value.copy(this.tempPalette.seaShallow);
    this.seaMat.uniforms.uSkyZenith.value.copy(this.tempPalette.zenith);
    this.seaMat.uniforms.uSkyHorizon.value.copy(this.tempPalette.horizon);
    this.seaMat.uniforms.uSunDir.value.copy(this.tempPalette.sunDir);
    this.seaMat.uniforms.uSunColor.value.copy(this.tempPalette.sunColor);
    this.seaMat.uniforms.uSunDisc.value = this.tempPalette.sunDiscIntensity;
    this.seaMat.uniforms.uLampGlow.value = this.tempPalette.lampGlow;
    this.seaMat.uniforms.uFogColor.value.copy(this.tempPalette.fogColor);

    this.sunLight.color.copy(this.tempPalette.sunColor);
    this.sunLight.intensity = this.tempPalette.sunLightIntensity;
    this.sunLight.position.copy(this.tempPalette.sunDir).multiplyScalar(115);

    this.hemiLight.color.copy(this.tempPalette.hemiSky);
    this.hemiLight.groundColor.copy(this.tempPalette.hemiGround);
    this.hemiLight.intensity = this.tempPalette.hemiIntensity;

    // Lighthouse glow & sweeping beacon at dusk/night
    const beamMat = this.lighthouseBeam.material as THREE.MeshBasicMaterial;
    beamMat.opacity = this.tempPalette.lampGlow * 0.24;
    this.lighthouseLantern.color.setHex(this.tempPalette.lampGlow > 0.2 ? 0xfff0b5 : 0xd8c8a0);
  }

  public update(dt: number, elapsed: number, scrollX: number, renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    // Smooth atmospheric glide between train departure hours (frame-rate independent)
    if (Math.abs(this.targetHour - this.currentHour) > 0.001) {
      const f = 1 - Math.exp(-2.1 * dt);
      this.currentHour = THREE.MathUtils.lerp(this.currentHour, this.targetHour, f);
    } else {
      this.currentHour = this.targetHour;
    }
    this.applyHourPalette(this.currentHour);

    this.skyMat.uniforms.uTime.value = elapsed;
    this.seaMat.uniforms.uTime.value = elapsed;
    this.seaMat.uniforms.uScrollX.value = scrollX;

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.currentPalette.fogColor);
    }
    renderer.toneMappingExposure = this.currentPalette.exposure;

    this.beamAngle += dt * 0.72;
    this.lighthouseBeam.rotation.y = this.beamAngle;
  }

  public getCurrentHour(): number {
    return this.currentHour;
  }

  public getLampGlow(): number {
    return this.currentPalette.lampGlow;
  }

  public dispose(): void {
    this.skyMesh.geometry.dispose();
    this.skyMat.dispose();
    this.seaMesh.geometry.dispose();
    this.seaMat.dispose();
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    this.coastGroup.traverse((obj) => {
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
