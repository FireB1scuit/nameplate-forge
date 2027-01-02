// The stage: a cutting mat at true scale, the base, and the nameplate wrapped on it or laid out flat.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Base } from './data/bases';
import { MATERIALS, ZONES, coatOf, isGear, type Design, type Finish, type Paint } from './design';
import { PlateSurface, baseRing } from './geometry/basemap';
import { STRIDE, type Built, type Zoned } from './geometry/build';
import { PRINTERS, printedHeights, type PrinterId } from './geometry/printlook';
import type { Vec2, Vec3 } from './geometry/conemap';
import { edit, useForge, type Tab } from './store';

export type View = 'angle' | 'front' | 'left' | 'right' | 'top' | 'flat';
/** Where the camera stands for each view, from the plate: right, towards you, up. */
const FROM: Record<View, Vec3> = {
  angle: [0.2, -1, 0.5], front: [0, -1, 0.14], left: [-1, -0.75, 0.3], right: [1, -0.75, 0.3], top: [0, -0.35, 1], flat: [0, -0.0008, 1],
};
const FOV = 24;
/** Something this close to a middle line settles onto it, mm. */
const SNAP = 0.3;

const RESIN = '#9aa3a1';
/** The print preview is all one orange PLA, as a slicer shows it. */
const PLA = '#f26b1f';
const YELLOW = '#f7c21c';
const ROUGH: Record<Finish, number> = { matt: 0.92, satin: 0.55, gloss: 0.2, metal: 0.34, glow: 0.7 };

/**
 * The height map as it prints, read from a float texture by hand (float textures need not filter).
 * uPrint: layer height, on, how round a layer's edge is, nozzle width (0 for resin).
 */
const PRINTED = /* glsl */ `
  uniform sampler2D uH; uniform vec4 uPrint; uniform vec4 uGrid; uniform float uStep;
  float printed(vec2 p) {
    vec2 q = clamp((p - uGrid.xy) / uStep, vec2(0.0), uGrid.zw - 1.001);
    ivec2 i = ivec2(floor(q)); vec2 f = q - vec2(i);
    float a = texelFetch(uH, i, 0).r, b = texelFetch(uH, i + ivec2(1, 0), 0).r, c = texelFetch(uH, i + ivec2(0, 1), 0).r, d = texelFetch(uH, i + ivec2(1, 1), 0).r;
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
`;
const MORPH = /* glsl */ `
  attribute vec3 flatPos; attribute vec3 along; attribute vec3 out_; attribute float front;
  uniform float uFlat; uniform vec3 uShift;
  varying vec2 vPlate; varying vec3 vAlong; varying vec3 vOut; varying float vFront; varying vec3 vWorld;
  varying vec3 vBed; varying vec3 vAlong0; varying vec3 vOut0;
  ${PRINTED}
`;
/** The front moves to where the printer can put it: detail too fine for it sinks back into the plate. */
const MORPH_POS = /* glsl */ `
  vec3 transformed = mix(position, flatPos + uShift, uFlat);
  if (uPrint.y > 0.5 && front > 0.5) transformed += mix(out_, vec3(0.0, 0.0, 1.0), uFlat) * (printed(flatPos.xy) - flatPos.z);
`;

/** Sand and grit on top of the base, worked out in the shader. */
function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vGround;
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float blur(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y); }
        float grit(vec2 p) { return blur(p * 0.31) * 0.42 + blur(p * 1.3 + 7.0) * 0.26 + blur(p * 3.7 + 3.0) * 0.2 + blur(p * 7.9) * 0.12; }`,
      )
      .replace('#include <color_fragment>', 'float lie = grit(vGround); diffuseColor.rgb *= 0.62 + 0.62 * lie;')
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        vec2 e = vec2(0.07, 0.0); vec3 slope = vec3(grit(vGround - e.xy) - grit(vGround + e.xy), grit(vGround - e.yx) - grit(vGround + e.yx), 0.3);
        normal = normalize((viewMatrix * vec4(slope, 0.0)).xyz);`,
      );
  };
  return m;
}

/** Points on screen are compared in pixels, so a click with a shaky hand is still a click. */
const CLICK = 4;

type Hit = { x: number; y: number };
type Grab =
  | { kind: 'symbol'; id: string; at: Hit; x: number; y: number; way: 1 | -1; room: [Vec2, Vec2] }
  | { kind: 'line'; id: string; at: Hit; x: number; y: number; room: [Vec2, Vec2] }
  | { kind: 'turn'; id: string; cx: number; cy: number; size: number; r: number; a: number; rotation: number; way: 1 | -1 };

export class Viewer {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1500);
  private controls: OrbitControls;
  private key = new THREE.DirectionalLight('#fff3e2', 3.1);
  private fill = new THREE.DirectionalLight('#a9c7d6', 1.1);
  private plate: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private base = new THREE.Group();
  private skirt = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  private ground = groundMaterial();
  private mat: THREE.Mesh;
  private box: LineSegments2;
  private guides: [LineSegments2, LineSegments2];
  private handle: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private u = {
    uFlat: { value: 0 },
    uShift: { value: new THREE.Vector3() },
    uA: { value: null as THREE.Texture | null },
    uB: { value: null as THREE.Texture | null },
    uC: { value: null as THREE.Texture | null },
    uTilt: { value: null as THREE.Texture | null },
    uGrid: { value: new THREE.Vector4() },
    uStep: { value: 1 },
    uCol: { value: ZONES.map(() => new THREE.Color(RESIN)) },
    uFin: { value: ZONES.map(() => new THREE.Vector3(0.6, 0, 0)) },
    uWash: { value: new THREE.Vector2(0.3, 0) },
    uH: { value: null as THREE.Texture | null },
    uPrint: { value: new THREE.Vector4() },
  };
  private paint: { p: Paint; on: boolean } | null = null;
  private printer: PrinterId | null = null;
  /** printed height maps already worked out, for the plate now showing */
  private prints = new Map<PrinterId, Float32Array>();
  /** printed height maps the worker has been asked for, for the plate now showing */
  private asked = new Set<PrinterId>();
  /** the height map the print preview is drawing from */
  private heights: Float32Array | null = null;
  private built: Built | null = null;
  private design: Design | null = null;
  private surf: PlateSurface | null = null;
  view: View = 'angle';
  private goal = 0; // 0 on the base, 1 laid flat
  private baseOn = true;
  private dirty = true;
  private glide: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; k: number } | null = null;
  private raf = 0;
  private last = 0;
  private stop: (() => void)[] = [];
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private touched = false; // someone has turned the view themselves

  constructor(
    private host: HTMLElement,
    private open: (t: Tab, id?: string) => void,
    /** works out a printed height map off the main thread; without it, it is done here */
    private printed?: (z: Zoned, id: PrinterId, standing: boolean) => Promise<Float32Array>,
  ) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(Math.min(2, devicePixelRatio));
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(r.domElement);
    this.camera.up.set(0, 0, 1);
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;
    pm.dispose();
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.intensity = 0.62;
    this.key.shadow.radius = 4;
    this.scene.add(this.key, this.key.target, this.fill, this.fill.target);

    this.plate = new THREE.Mesh(new THREE.BufferGeometry(), this.plateMaterial());
    this.plate.castShadow = this.plate.receiveShadow = true;
    this.plate.frustumCulled = false;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 flatPos; attribute vec3 out_; attribute float front; uniform float uFlat; uniform vec3 uShift;\n${PRINTED}`)
        .replace('#include <begin_vertex>', MORPH_POS);
    };
    this.plate.customDepthMaterial = depth;
    this.mat = this.makeMat();
    this.scene.add(this.plate, this.base, this.mat);

    const line = (color: string, width: number) => {
      const l = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color, linewidth: width, depthTest: false, transparent: true }));
      l.renderOrder = 4;
      l.frustumCulled = false;
      l.visible = false;
      return l;
    };
    this.box = line(YELLOW, 2);
    this.guides = [line('#ffffff', 1.5), line('#ffffff', 1.5)];
    this.handle = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: YELLOW, depthTest: false, transparent: true, toneMapped: false }));
    this.handle.renderOrder = 6;
    this.handle.visible = false;
    this.scene.add(this.box, this.handle, ...this.guides);

    this.bindPointer(); // before the orbit controls, so a grab can keep them from turning
    this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.controls, { enableDamping: !this.still, dampingFactor: 0.14, minDistance: 12, maxDistance: 700, rotateSpeed: 0.8, maxPolarAngle: Math.PI / 2 - 0.015 });
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.controls.addEventListener('start', () => {
      this.glide = null;
      this.touched = true;
    });
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(host);
    this.stop.push(() => ro.disconnect());
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      this.tick();
      this.controls.update();
      if (this.dirty) this.render();
    };
    this.resize();
    loop();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.stop.forEach((f) => f());
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------------------------------------------------------------- materials

  /** Shaded from the height map and coloured by zone, both worked out for every pixel. */
  private plateMaterial() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, emissive: '#ffffff' });
    const n = ZONES.length;
    const at = (z: (typeof ZONES)[number]) => ZONES.indexOf(z);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${MORPH}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(out_, vec3(0.0, 0.0, 1.0), uFlat));')
        .replace(
          '#include <begin_vertex>',
          `${MORPH_POS}
          vPlate = flatPos.xy; vFront = front; vWorld = transformed;
          // where it is on the base, as printed: the layers are slices of the model standing as it is
          vBed = position + (uPrint.y > 0.5 && front > 0.5 ? out_ * (printed(flatPos.xy) - flatPos.z) : vec3(0.0));
          vAlong0 = along; vOut0 = out_;
          vAlong = mix(along, vec3(1.0, 0.0, 0.0), uFlat); vOut = mix(out_, vec3(0.0, 0.0, 1.0), uFlat);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vPlate; varying vec3 vAlong; varying vec3 vOut; varying float vFront; varying vec3 vWorld;
          varying vec3 vBed; varying vec3 vAlong0; varying vec3 vOut0;
          uniform sampler2D uA, uB, uC, uTilt;
          ${PRINTED}
          uniform vec3 uCol[${n}]; uniform vec3 uFin[${n}]; uniform vec2 uWash;
          float zoneEdge(float v) { float w = max(fwidth(v), 1e-4) * 0.75; return smoothstep(0.5 - w, 0.5 + w, v); }
          void lay(inout vec3 c, inout vec3 f, int z, float k) { c = mix(c, uCol[z], k); f = mix(f, uFin[z], k); }
          // printed standing just as it sits on the base: every layer a horizontal slice, whose flat top
          // faces up and whose edge is a squashed bead of plastic
          vec3 layered(vec3 nT, vec3 nS, vec3 nO, inout vec3 col) {
            vec3 o0 = normalize(vOut0), t0 = normalize(vAlong0 - o0 * dot(vAlong0, o0)), s0 = cross(o0, t0);
            vec3 n0; // the printed surface on the base, before it is cut into layers
            if (vFront > 0.5) {
              float e = uStep;
              vec2 g = vec2(printed(vPlate + vec2(e, 0.0)) - printed(vPlate - vec2(e, 0.0)), printed(vPlate + vec2(0.0, e)) - printed(vPlate - vec2(0.0, e))) / (2.0 * e);
              n0 = normalize(o0 - g.x * t0 - g.y * s0);
            } else n0 = normalize(cross(dFdx(vBed), dFdy(vBed)));
            const vec3 up = vec3(0.0, 0.0, 1.0);
            float c = n0.z;
            vec3 across = n0 - up * c;
            float wide = length(across);
            vec3 side = wide > 1e-4 ? across / wide : t0;
            float slope = wide / max(abs(c), 1e-3);
            vec3 top = c >= 0.0 ? up : -up;
            float t = vBed.z / uPrint.x + 0.002;
            float f = fract(t);
            // fine enough to see: layer lines smaller than a pixel just blur to the plain surface
            float seen = 1.0 - smoothstep(0.3, 0.65, fwidth(t));
            // the steeper it is, the more of each step is the layer's edge rather than its flat top
            float k = clamp(slope * 0.55 / (1.0 + slope * 0.55), 0.0, 1.0);
            vec3 n = top;
            if (f > 1.0 - k) {
              float r = (f - (1.0 - k)) / max(k, 1e-4);
              float y = mix(-uPrint.z, uPrint.z, r);
              n = normalize(side * sqrt(max(0.0, 1.0 - y * y)) + up * y);
              col *= 1.0 - 0.32 * seen * (1.0 - smoothstep(0.0, 0.22, r)) * uPrint.z; // the seam under each bead
            } else if (uPrint.w > 0.0) {
              // the top of each layer is drawn in lines a nozzle wide, at 45 degrees
              float a = dot(vBed.xy, vec2(0.7071, 0.7071)) / uPrint.w;
              float lines = (1.0 - smoothstep(0.15, 0.45, fwidth(a))) * (1.0 - k);
              n = normalize(top + vec3(0.7071, 0.7071, 0.0) * sin(a * 6.2832) * 0.16 * lines);
            }
            n = normalize(mix(n0, n, seen));
            // carried from the plate on the base to wherever it is shown, laid flat or not
            return normalize(nT * dot(n, t0) + nS * dot(n, s0) + nO * dot(n, o0));
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `vec2 grid = (vPlate - uGrid.xy) / uStep + 0.5; vec2 uvz = grid / uGrid.zw;
          vec4 za = texture2D(uA, uvz), zb = texture2D(uB, uvz), zc = texture2D(uC, uvz);
          float isTrim = zoneEdge(za.r), isDet = zoneEdge(za.a);
          vec3 col = uCol[${at('plate')}], fin = uFin[${at('plate')}];
          lay(col, fin, ${at('pattern')}, isDet * (1.0 - isTrim));
          lay(col, fin, ${at('field')}, zoneEdge(zc.r));
          vec3 tc = uCol[${at('bottom')}], tf = uFin[${at('bottom')}];
          lay(tc, tf, ${at('top')}, step(0.5, za.b)); lay(tc, tf, ${at('ends')}, step(0.5, za.g));
          lay(tc, tf, ${at('detail')}, isDet);
          col = mix(col, tc, isTrim); fin = mix(fin, tf, isTrim);
          lay(col, fin, ${at('back')}, zoneEdge(zb.a));
          lay(col, fin, ${at('symbol')}, zoneEdge(zb.b));
          int made = int(floor(texelFetch(uC, ivec2(clamp(grid, vec2(0.0), uGrid.zw - 1.0)), 0).g * 255.0 / 16.0 + 0.5));
          if (made > 0) { col = uCol[${at(MATERIALS[0]) - 1} + min(made, ${MATERIALS.length})]; fin = uFin[${at(MATERIALS[0]) - 1} + min(made, ${MATERIALS.length})]; }
          lay(col, fin, ${at('sub')}, zoneEdge(zb.g)); lay(col, fin, ${at('name')}, zoneEdge(zb.r));
          float cav = (zc.b - 0.5) * 2.0 * vFront;
          col = mix(col, col * vec3(0.16, 0.14, 0.13), uWash.x * smoothstep(0.02, 0.75, -cav));
          col = mix(col, mix(col, vec3(1.0), 0.55), uWash.y * smoothstep(0.12, 0.8, cav));
          diffuseColor.rgb = col;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fin.x + uWash.x * 0.25 * smoothstep(0.1, 0.8, -cav), 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fin.y;')
        .replace(
          '#include <normal_fragment_begin>',
          `float faceDirection = 1.0;
          vec3 nO = normalize(vOut), nT = normalize(vAlong - nO * dot(vAlong, nO)), nS = cross(nO, nT);
          vec2 tilt = texture2D(uTilt, uvz).rg;
          vec3 nW = vFront > 0.5 ? normalize(nT * tilt.x + nS * tilt.y + nO * sqrt(max(0.0, 1.0 - dot(tilt, tilt)))) : normalize(cross(dFdx(vWorld), dFdy(vWorld)));
          if (uPrint.y > 0.5) nW = layered(nT, nS, nO, diffuseColor.rgb);
          vec3 normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz); vec3 nonPerturbedNormal = normal;`,
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * fin.z * 1.6;')
        // the room is dimmed for resin; metal is mostly reflection, so it sees the room at full strength
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance *= mix(1.0, 3.6, metalnessFactor);');
    };
    return m;
  }

  /** The cutting mat: 10 mm squares, drawn in the shader so they stay crisp however close you look. */
  private makeMat() {
    const m = new THREE.MeshStandardMaterial({ color: '#26447f', roughness: 0.95, transparent: true });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = position.xy;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vMat;
          float rule(float v, float every, float wide) { float d = abs(fract(v / every + 0.5) - 0.5) * every; float w = max(fwidth(v), 1e-4); return (1.0 - smoothstep(wide - w * 0.6, wide + w * 0.6, d)) * min(1.0, wide * 3.0 / w); }
          float speck(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }`,
        )
        .replace(
          '#include <color_fragment>',
          `float r = length(vMat);
          float fine = max(rule(vMat.x, 10.0, 0.05), rule(vMat.y, 10.0, 0.05)) * 0.4;
          float bold = max(rule(vMat.x, 50.0, 0.1), rule(vMat.y, 50.0, 0.1)) * 0.75;
          float slant = rule((vMat.x + vMat.y) * 0.7071, 70.71, 0.05) * 0.4;
          float ink = max(max(fine, bold), slant) * (1.0 - smoothstep(60.0, 170.0, r));
          diffuseColor.rgb *= 0.95 + 0.1 * speck(vMat * 7.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.5, 0.78), ink * 0.8);
          diffuseColor.a = 1.0 - smoothstep(70.0, 300.0, r);`,
        );
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), m);
    mesh.receiveShadow = true;
    mesh.position.z = -0.02;
    return mesh;
  }

  private setBase(b: Base) {
    for (const c of this.base.children as THREE.Mesh[]) c.geometry.dispose();
    this.base.clear();
    if (b.shape === 'flat') return;
    const round = b.shape === 'round' || b.shape === 'oval';
    const bevel = Math.min(0.35, b.height * 0.1);
    const rings: Vec3[][] = [[0, 0], [1 - bevel / b.height, 0], [1, bevel * 0.8]].map(([f, pull]) =>
      baseRing(b, f, 200).map(([x, y]): Vec3 => {
        const l = Math.hypot(x, y) || 1;
        return [x - (x / l) * pull, y - (y / l) * pull, f * b.height];
      }),
    );
    const side: number[] = [];
    for (let r = 0; r < 2; r++)
      rings[r].forEach((p, i) => {
        const k = (i + 1) % rings[r].length;
        side.push(...p, ...rings[r][k], ...rings[r + 1][k], ...p, ...rings[r + 1][k], ...rings[r + 1][i]);
      });
    const top: number[] = [];
    rings[2].forEach((p, i) => top.push(0, 0, b.height, ...p, ...rings[2][(i + 1) % rings[2].length]));
    const make = (v: number[], m: THREE.Material, smooth: boolean) => {
      let g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.computeVertexNormals();
      if (smooth) g = toCreasedNormals(g, 0.5);
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = true;
      this.base.add(mesh);
    };
    make(side, this.skirt, round);
    make(top, this.ground, false);
  }

  // ---------------------------------------------------------------- what to show

  setPlate(b: Built, d: Design) {
    const first = !this.built;
    const before = this.design;
    this.built = b;
    this.design = d;
    this.surf = new PlateSurface(d, b.info.y0, b.info.y1);
    this.surf.shift = b.info.shift;
    const geo = new THREE.BufferGeometry();
    const buf = new THREE.InterleavedBuffer(b.vertices, STRIDE);
    const put = (name: string, n: number, o: number) => geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, n, o));
    put('position', 3, 0);
    put('flatPos', 3, 3);
    put('along', 3, 6);
    put('out_', 3, 9);
    put('front', 1, 12);
    geo.setIndex(new THREE.BufferAttribute(b.triangles, 1));
    this.plate.geometry.dispose();
    this.plate.geometry = geo;
    const z = b.zones;
    const tex = (data: Uint8Array | Uint16Array, format: THREE.PixelFormat, type: THREE.TextureDataType) => {
      const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, z.nu, z.nv, format, type);
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      return t;
    };
    for (const k of ['uA', 'uB', 'uC', 'uTilt'] as const) this.u[k].value?.dispose();
    this.u.uA.value = tex(z.a, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.u.uB.value = tex(z.b, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.u.uC.value = tex(z.c, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.u.uTilt.value = tex(z.tilt, THREE.RGFormat, THREE.HalfFloatType);
    this.u.uGrid.value.set(z.x0, z.y0, z.nu, z.nv);
    this.u.uStep.value = z.step;
    const lift = d.base.shape === 'flat' ? 0 : d.plate.gap;
    this.u.uShift.value.set(0, -(b.info.y0 + b.info.y1) / 2, -lift);
    this.prints.clear();
    this.asked.clear();
    this.applyPrint();
    if (!before || before.base !== d.base) this.setBase(d.base);
    // a bigger or differently shaped base needs a new camera spot; anything else leaves the view alone
    const moved = !before || before.base.shape !== d.base.shape || before.base.size.join() !== d.base.size.join() || before.plate.angle !== d.plate.angle;
    if (moved) this.look(d.base.shape === 'flat' ? 'flat' : this.view === 'flat' && before?.base.shape === 'flat' ? 'angle' : this.view, first);
    else if (!this.touched && before && Math.abs(this.fit(before) - this.fit(d)) > 0.12 * this.fit(d)) this.look(this.view);
    this.showBase(this.baseOn);
    this.dirty = true;
  }

  setPaint(p: Paint, on: boolean) {
    this.paint = { p, on };
    this.applyPaint();
  }

  /** Show the plate as it would come off a printer, or as designed (null). */
  setPrinter(id: PrinterId | null) {
    if (id === this.printer) return;
    this.printer = id;
    this.applyPrint();
    this.applyPaint();
  }

  private applyPrint() {
    const id = this.printer;
    const b = this.built;
    const z = b?.zones;
    if (!id || !z) {
      this.setHeights(null);
      this.u.uPrint.value.set(0, 0, 0, 0);
      return void (this.dirty = true);
    }
    const pr = PRINTERS[id];
    const standing = this.design?.base.shape !== 'flat';
    this.u.uPrint.value.set(pr.layer, 1, pr.round, id === 'resin' ? 0 : pr.line);
    const have = this.prints.get(id);
    if (have) return this.setHeights(have);
    if (!this.printed) {
      const h = printedHeights(z.height, z.nu, z.nv, z.step, pr, standing);
      this.prints.set(id, h);
      return this.setHeights(h);
    }
    // the heights as sculpted stand in for the moment the worker takes
    this.setHeights(z.height);
    if (this.asked.has(id)) return;
    this.asked.add(id);
    this.printed(z, id, standing).then(
      (h) => {
        if (this.built !== b) return;
        this.prints.set(id, h);
        if (this.printer === id) this.setHeights(h);
      },
      () => this.built === b && this.asked.delete(id),
    );
  }

  private setHeights(h: Float32Array | null) {
    const z = this.built?.zones;
    if (h === this.heights && this.u.uH.value) return;
    this.heights = h;
    this.u.uH.value?.dispose();
    this.u.uH.value = null;
    if (h && z) {
      const t = new THREE.DataTexture(h as Float32Array<ArrayBuffer>, z.nu, z.nv, THREE.RedFormat, THREE.FloatType);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      this.u.uH.value = t;
    }
    this.dirty = true;
  }

  private applyPaint() {
    if (this.printer) {
      for (let i = 0; i < ZONES.length; i++) {
        this.u.uCol.value[i].set(PLA);
        this.u.uFin.value[i].set(0.42, 0, 0);
      }
      this.u.uWash.value.set(0, 0);
    }
    if (!this.paint) return void (this.dirty = true);
    const { p } = this.paint;
    // the base is the model's own, not part of the print, so the print preview shows it unpainted
    const on = this.paint.on && !this.printer;
    if (!this.printer) {
      ZONES.forEach((z, i) => {
        const c = coatOf(p, z);
        this.u.uCol.value[i].set(on ? c.c : RESIN);
        this.u.uFin.value[i].set(on ? ROUGH[c.f] : 0.62, on && c.f === 'metal' ? 1 : 0, on && c.f === 'glow' ? 1 : 0);
      });
      this.u.uWash.value.set(on ? p.wash : 0.5, on ? p.edge : 0.35);
    }
    const rim = coatOf(p, 'rim');
    const ground = coatOf(p, 'ground');
    this.skirt.color.set(on ? rim.c : '#3a4040');
    this.skirt.roughness = on ? ROUGH[rim.f] : 0.6;
    this.skirt.metalness = on && rim.f === 'metal' ? 1 : 0;
    this.ground.color.set(on ? ground.c : '#444b4a');
    this.dirty = true;
  }

  showBase(on: boolean) {
    this.baseOn = on;
    this.base.visible = on && this.u.uFlat.value < 0.5 && this.design?.base.shape !== 'flat';
    this.dirty = true;
  }

  // ---------------------------------------------------------------- camera

  private fit(d: Design | null = this.design) {
    return (this.built?.info.W ?? 30) + (d?.plate.height ?? 5);
  }

  look(v: View, now = false) {
    if (this.design?.base.shape === 'flat' && v !== 'top' && v !== 'angle') v = 'flat';
    this.view = v;
    this.touched = false;
    this.goal = v === 'flat' || this.design?.base.shape === 'flat' ? 1 : 0;
    const { surf, built, design } = this;
    if (!surf || !built || !design) return;
    const { W } = built.info;
    const tan = Math.tan((FOV * Math.PI) / 360);
    const asp = this.camera.aspect;
    let at = new THREE.Vector3();
    let wide = W * 1.1 + 3;
    let tall = design.plate.height * 2.4 + 4;
    const dir = new THREE.Vector3(...FROM[v]);
    if (this.goal === 0) {
      const p = surf.at(0, surf.mid, 0);
      const across = Math.max(...design.base.size);
      const plate = new THREE.Vector3(...p);
      const seen = Math.min(W, across + 3); // a plate that wraps round is never wider than its base
      // turn the whole rig with the plate when it is moved round the base
      const f = surf.frame(0, surf.mid);
      const turn = Math.atan2(f.n[0], -f.n[1]);
      dir.applyAxisAngle(new THREE.Vector3(0, 0, 1), turn);
      if (v === 'top') {
        at.set(0, 0, 0);
        wide = tall = across * 1.35 + 6;
      } else if (v === 'angle') {
        at = plate.clone().lerp(new THREE.Vector3(0, 0, design.base.height / 2), 0.32);
        wide = Math.max(seen * 1.2, Math.min(across * 1.05, W * 1.9)) + 5;
        tall = wide * 0.5;
      } else {
        at = plate;
        wide = seen * 1.16 + 4;
      }
    }
    const dist = Math.max(wide / (2 * tan * asp), tall / (2 * tan)) * 1.04;
    const pos = dir.normalize().multiplyScalar(dist).add(at);
    if (now || this.still) {
      this.camera.position.copy(pos);
      this.controls.target.copy(at);
      this.u.uFlat.value = this.goal;
      this.showBase(this.baseOn);
      this.glide = null;
    } else this.glide = { p0: this.camera.position.clone(), p1: pos, t0: this.controls.target.clone(), t1: at, k: 0 };
    this.dirty = true;
  }

  private tick() {
    const flat = this.u.uFlat;
    // by the clock rather than by the frame, so a slow computer takes no longer to get there
    const now = performance.now();
    const step = Math.min(0.34, (now - this.last) / 480);
    this.last = now;
    if (this.glide) {
      const g = this.glide;
      g.k = Math.min(1, g.k + step);
      const k = g.k < 0.5 ? 4 * g.k ** 3 : 1 - (-2 * g.k + 2) ** 3 / 2;
      const target = g.t0.clone().lerp(g.t1, k);
      // swing round the target rather than cutting straight across
      const a = g.p0.clone().sub(g.t0);
      const b = g.p1.clone().sub(g.t1);
      const len = a.length() * (1 - k) + b.length() * k;
      this.controls.target.copy(target);
      this.camera.position.copy(a.lerp(b, k).setLength(len)).add(target);
      if (g.k === 1) this.glide = null;
      this.dirty = true;
    }
    if (flat.value !== this.goal) {
      const was = flat.value < 0.5;
      flat.value += Math.sign(this.goal - flat.value) * Math.min(step, Math.abs(this.goal - flat.value));
      if (was !== flat.value < 0.5) this.showBase(this.baseOn);
      this.refresh();
      this.dirty = true;
    }
  }

  private resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.touched) this.look(this.view, true);
    this.dirty = true;
  }

  /** The lights hang from the camera, upper left, so raised and carved parts always read the same way. */
  private light(cam: THREE.Camera, target: THREE.Vector3, reach: number) {
    const x = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const z = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2);
    const spot = (a: number, b: number, c: number) => target.clone().addScaledVector(x, a * reach * 3).addScaledVector(y, b * reach * 3).addScaledVector(z, c * reach * 3);
    this.key.position.copy(spot(-0.62, 0.66, 0.72));
    this.key.position.z = Math.max(this.key.position.z, target.z + reach * 1.6);
    this.fill.position.copy(spot(0.85, 0.05, 0.35));
    for (const l of [this.key, this.fill]) {
      l.target.position.copy(target);
      l.target.updateMatrixWorld();
    }
    const c = this.key.shadow.camera;
    if (c.right !== reach) {
      Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach * 0.2, far: reach * 7 });
      c.updateProjectionMatrix();
    }
    this.key.shadow.bias = -0.00025;
    this.key.shadow.normalBias = reach * 0.0012;
  }

  private render() {
    this.dirty = false;
    this.camera.updateMatrixWorld();
    const wide = this.goal ? (this.built?.info.W ?? 30) / 2 + 6 : Math.max((this.built?.info.W ?? 30) / 2 + 6, Math.min(48, Math.max(...(this.design?.base.size ?? [40])) * 0.62));
    this.light(this.camera, this.controls.target, wide);
    this.handle.scale.setScalar(this.camera.position.distanceTo(this.handle.position) * 0.0075);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this.host.clientWidth, this.host.clientHeight);
    this.renderer.render(this.scene, this.camera);
    const s = this.strip();
    if (!s) return;
    this.renderer.setViewport(s.x, s.y, s.w, s.h);
    this.renderer.setScissor(s.x, s.y, s.w, s.h);
    this.renderer.setScissorTest(true);
    this.renderer.setClearColor('#1a2a50', 1);
    this.unrolled(s.w, s.h);
    this.renderer.setClearColor('#000000', 0);
    this.renderer.setScissorTest(false);
  }

  /** Where the unrolled copy of a wrapped plate goes, in pixels from the bottom left. Its ends are hidden on the base itself. */
  strip(): { x: number; y: number; w: number; h: number } | null {
    const W = this.host.clientWidth;
    const H = this.host.clientHeight;
    const z = this.built?.zones;
    if (!z || this.goal || this.u.uFlat.value > 0 || W < 520 || H < 420) return null;
    const shape = this.design!.base.shape;
    if ((shape !== 'round' && shape !== 'oval') || this.built!.info.degrees < 60) return null; // all of it is in view already
    const most = H * 0.15;
    const w = Math.round(Math.min(W - 40, 720, ((most - 12) * z.nu) / z.nv + 24));
    const h = Math.round(Math.min(most, Math.max(44, (w * z.nv) / z.nu + 12)));
    return { x: Math.round((W - w) / 2), y: 58, w, h };
  }

  /** Draws the plate alone, laid out flat and filling w by h. */
  private unrolled(w: number, h: number) {
    const z = this.built!.zones;
    const hidden = [this.base, this.mat, this.box, this.handle, ...this.guides];
    const vis = hidden.map((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    const flat = this.u.uFlat.value;
    this.u.uFlat.value = 1;
    const wide = z.nu * z.step;
    const tall = z.nv * z.step;
    const px = Math.max(wide / w, tall / h) * 1.02;
    const cam = new THREE.OrthographicCamera((-w / 2) * px, (w / 2) * px, (h / 2) * px, (-h / 2) * px, 1, 200);
    const cy = z.y0 + tall / 2 + this.u.uShift.value.y;
    cam.position.set(0, cy, 100);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, cy, 0);
    cam.updateMatrixWorld();
    this.light(cam, new THREE.Vector3(0, cy, 0.5), wide / 2 + 3);
    this.renderer.render(this.scene, cam);
    this.u.uFlat.value = flat;
    hidden.forEach((o, i) => (o.visible = vis[i]));
  }

  // ---------------------------------------------------------------- points on the plate

  /** Where a plate point is on the stage right now, w above the plate's face. */
  private place(x: number, y: number, w: number): THREE.Vector3 {
    const d = this.design!;
    const lift = (d.base.shape === 'flat' ? 0 : d.plate.gap) + d.plate.thickness + w;
    const k = this.u.uFlat.value;
    const s = this.u.uShift.value;
    const a = k < 1 ? new THREE.Vector3(...this.surf!.at(x, y, lift)) : new THREE.Vector3();
    return k > 0 ? a.lerp(new THREE.Vector3(x, y + s.y, lift + s.z), k) : a;
  }

  private ray(e: { clientX: number; clientY: number }) {
    const b = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    const r = new THREE.Raycaster();
    r.setFromCamera(ndc, this.camera);
    return { r, ndc };
  }

  /** The plate point under the pointer. */
  private hit(e: { clientX: number; clientY: number }): Hit | null {
    const { surf, design, built } = this;
    if (!surf || !design || !built) return null;
    const { r } = this.ray(e);
    const { origin: o, direction: d } = r.ray;
    const face = (design.base.shape === 'flat' ? 0 : design.plate.gap) + design.plate.thickness;
    if (this.u.uFlat.value > 0.5) {
      const s = this.u.uShift.value;
      const t = (face + s.z + 0.2 - o.z) / d.z;
      return t > 0 ? { x: o.x + d.x * t, y: o.y + d.y * t - s.y } : null;
    }
    const at = (t: number) => surf.locate([o.x + d.x * t, o.y + d.y * t, o.z + d.z * t]);
    // walk in from the camera until the ray passes through the plate's face
    const mid = this.controls.target.distanceTo(o);
    const reach = Math.max(...design.base.size) + 10;
    let t0 = Math.max(0.1, mid - reach);
    let prev = at(t0)[2];
    const steps = 90;
    for (let i = 1; i <= steps; i++) {
      const t1 = Math.max(0.1, mid - reach) + (i / steps) * reach * 2;
      const w = at(t1)[2];
      if (prev > face && w <= face) {
        let a = t0;
        let b = t1;
        for (let k = 0; k < 22; k++) {
          const m = (a + b) / 2;
          if (at(m)[2] > face) a = m;
          else b = m;
        }
        const [x, y] = at(b);
        return { x, y };
      }
      prev = w;
      t0 = t1;
    }
    return null;
  }

  private sampleZones(p: Hit) {
    const z = this.built!.zones;
    const i = Math.round((p.x - z.x0) / z.step);
    const j = Math.round((p.y - z.y0) / z.step);
    if (i < 0 || j < 0 || i >= z.nu || j >= z.nv) return null;
    const o = (j * z.nu + i) * 4;
    return { trim: z.a[o] > 127, end: z.a[o + 1] > 127, top: z.a[o + 2] > 127, det: z.a[o + 3] > 127, name: z.b[o], sub: z.b[o + 1], field: z.c[o] > 127 };
  }

  /** What is under the pointer: a symbol, some lettering, or a part of the plate. */
  private pick(e: PointerEvent): { at: Hit; symbol?: Built['info']['symbols'][number]; line?: string; tab?: Tab; side?: 'left' | 'right' } | null {
    const at = this.hit(e);
    const { built } = this;
    if (at && built) {
      const { info } = built;
      const { W, y0, y1 } = info;
      const tab = useForge.getState().tab;
      const line = info.lines.find((l) => at.x > l.box[0] - 0.15 && at.x < l.box[2] + 0.15 && at.y > l.box[1] - 0.15 && at.y < l.box[3] + 0.15);
      if (line && (tab === 'name' || tab === 'fonts')) return { at, line: line.id };
      for (let i = info.symbols.length - 1; i >= 0; i--) {
        const s = info.symbols[i];
        const r = (s.rotation * Math.PI) / 180;
        const a = at.x - s.x;
        const b = at.y - s.y;
        const u = a * Math.cos(r) - b * Math.sin(r);
        const v = a * Math.sin(r) + b * Math.cos(r);
        if (Math.abs(u) <= Math.max(0.5, s.w) && Math.abs(v) <= Math.max(0.5, s.h)) return { at, symbol: s };
      }
      if (line) return { at, line: line.id };
      if (Math.abs(at.x) < W / 2 && at.y > y0 && at.y < y1 + 3) {
        const z = this.sampleZones(at);
        if (z?.trim) return { at, tab: z.end ? 'corners' : z.top ? 'top' : 'bottom', side: at.x < 0 ? 'left' : 'right' };
        if (z?.field) return { at, tab: 'name' };
        return { at, tab: at.x < info.area[0] - 0.4 && Math.abs(at.x) > W / 2 - 0.8 ? 'corners' : 'texture', side: at.x < 0 ? 'left' : 'right' };
      }
    }
    if (this.base.visible && this.ray(e).r.intersectObjects(this.base.children).length) return { at: at ?? { x: 0, y: 0 }, tab: 'base' };
    return null;
  }

  // ---------------------------------------------------------------- selection

  /** Box in the symbol or line being worked on. */
  refresh() {
    this.box.visible = this.handle.visible = false;
    this.dirty = true;
    const { built, design, surf } = this;
    if (!built || !design || !surf) return;
    const st = useForge.getState();
    const pts: Vec3[] = [];
    const draw = (cx: number, cy: number, hw: number, hh: number, rot: number, up: number) => {
      const r = (rot * Math.PI) / 180;
      const put = (a: number, b: number) => this.place(cx + a * Math.cos(r) + b * Math.sin(r), cy - a * Math.sin(r) + b * Math.cos(r), up).toArray() as Vec3;
      const corners: Vec2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]];
      for (let c = 0; c < 4; c++) {
        const n = Math.max(2, Math.ceil(hw));
        for (let i = 0; i < n; i++)
          for (const t of [i / n, (i + 1) / n]) pts.push(put((corners[c][0] + (corners[c + 1][0] - corners[c][0]) * t) * hw, (corners[c][1] + (corners[c + 1][1] - corners[c][1]) * t) * hh));
      }
      return put;
    };
    if (st.tab === 'symbols') {
      const copies = built.info.symbols.filter((s) => s.id === st.selected);
      const layer = design.symbols.find((s) => s.id === st.selected);
      if (layer)
        copies.forEach((s, i) => {
          const up = isGear(layer.art) ? 0.8 : Math.max(0, layer.height) + 0.35;
          const put = draw(s.x, s.y, s.w + 0.22, s.h + 0.22, s.rotation, up);
          if (i === copies.length - 1) {
            this.handle.position.set(...put(s.w + 0.22, s.h + 0.22));
            this.handle.visible = true;
          }
        });
    } else if (st.tab === 'name' || (st.tab === 'fonts' && built.info.lines.length > 1)) {
      const l = built.info.lines.find((x) => x.id === st.line) ?? built.info.lines[0];
      if (l) draw((l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2, (l.box[2] - l.box[0]) / 2 + 0.2, (l.box[3] - l.box[1]) / 2 + 0.2, 0, 0.6);
    }
    if (!pts.length) return;
    this.box.geometry.dispose();
    this.box.geometry = new LineSegmentsGeometry();
    this.box.geometry.setPositions(pts.flat());
    this.box.visible = true;
  }

  /** The plate's middle lines, brighter while something sits exactly on one. */
  private guide(onX: boolean, onY: boolean) {
    const { built } = this;
    if (!built) return;
    const { W, y0, y1, area } = built.info;
    const midY = (area[1] + area[3]) / 2;
    const seg = (n: number, f: (t: number) => THREE.Vector3) => {
      const out: number[] = [];
      for (let i = 0; i < n; i++) out.push(...f(i / n).toArray(), ...f((i + 1) / n).toArray());
      return out;
    };
    const lines = [seg(8, (t) => this.place(0, y0 + (y1 - y0) * t, 0.6)), seg(60, (t) => this.place(-W / 2 + W * t, midY, 0.6))];
    this.guides.forEach((g, i) => {
      g.geometry.dispose();
      g.geometry = new LineSegmentsGeometry();
      g.geometry.setPositions(lines[i]);
      g.material.linewidth = (i ? onY : onX) ? 3 : 1.2;
      g.material.opacity = (i ? onY : onX) ? 1 : 0.6;
      g.visible = true;
    });
    this.dirty = true;
  }

  private onHandle(e: PointerEvent) {
    if (!this.handle.visible) return false;
    const el = this.renderer.domElement;
    const v = this.handle.position.clone().project(this.camera);
    const { ndc } = this.ray(e);
    return Math.hypot((v.x - ndc.x) * el.clientWidth, (v.y - ndc.y) * el.clientHeight) < (e.pointerType === 'touch' ? 52 : 28);
  }

  /** Only the tab about a thing lets you drag it; on any other tab a drag turns the view. */
  private movable(p: ReturnType<Viewer['pick']>) {
    const { tab } = useForge.getState();
    return (!!p?.symbol && tab === 'symbols') || (!!p?.line && tab === 'name');
  }
  /** How far something may be dragged each way before its edge reaches the edge of the plate. */
  private room([x0, x1]: Vec2, [y0, y1]: Vec2): [Vec2, Vec2] {
    const { W, y0: low, y1: high } = this.built!.info;
    const way = (a: number, b: number): Vec2 => [Math.min(0, a, b), Math.max(0, a, b)];
    return [way(-W / 2 - x0, W / 2 - x1), way(low - y0, high - y1)];
  }

  private bindPointer() {
    const el = this.renderer.domElement;
    let grab: Grab | null = null;
    let start: { x: number; y: number; what: ReturnType<Viewer['pick']>; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const st = useForge.getState();
      const what = this.pick(e);
      start = { x: e.clientX, y: e.clientY, what, moved: false };
      const sel = st.design.symbols.find((s) => s.id === st.selected);
      const copy = sel && this.built?.info.symbols.filter((s) => s.id === sel.id).pop();
      if (sel && copy && this.onHandle(e)) {
        const h = this.hit(e) ?? { x: copy.x + copy.w, y: copy.y + copy.h };
        const a = h.x - copy.x;
        const b = h.y - copy.y;
        grab = { kind: 'turn', id: sel.id, cx: copy.x, cy: copy.y, size: sel.size, r: Math.max(0.3, Math.hypot(a, b)), a: Math.atan2(b, a), rotation: sel.rotation, way: copy.rotation === sel.rotation ? 1 : -1 };
      } else if (what?.symbol && st.tab === 'symbols') {
        const s = st.design.symbols.find((q) => q.id === what.symbol!.id);
        if (!s) return;
        grab = { kind: 'symbol', id: s.id, at: what.at, x: what.symbol.moved[0], y: what.symbol.moved[1], way: what.symbol.side === 1 ? -1 : 1, room: this.room([what.symbol.x, what.symbol.x], [what.symbol.y, what.symbol.y]) };
        this.open('symbols', s.id);
      } else if (what?.line && st.tab === 'name') {
        const l = st.design.lines.find((q) => q.id === what.line);
        const on = this.built?.info.lines.find((q) => q.id === what.line);
        if (!l || !on) return;
        grab = { kind: 'line', id: l.id, at: what.at, x: on.moved[0], y: on.moved[1], room: this.room([on.box[0], on.box[2]], [on.box[1], on.box[3]]) };
        this.open('name', l.id);
      }
      if (!grab) return;
      e.stopImmediatePropagation();
      this.controls.enabled = false;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > CLICK) start.moved = true;
      if (!grab) {
        if (e.buttons) return;
        const p = this.pick(e);
        el.style.cursor = this.onHandle(e) ? 'nwse-resize' : this.movable(p) ? 'move' : p ? 'pointer' : '';
        return;
      }
      if (!start?.moved) return;
      useForge.getState().begin();
      const h = this.hit(e);
      if (!h) return;
      const snap = (v: number) => (!e.altKey && Math.abs(v) < SNAP ? 0 : round(v));
      if (grab.kind === 'turn') {
        const a = h.x - grab.cx;
        const b = h.y - grab.cy;
        let rot = grab.rotation - ((grab.way * (Math.atan2(b, a) - grab.a)) * 180) / Math.PI;
        rot = ((((rot + 180) % 360) + 360) % 360) - 180;
        const near = Math.round(rot / 45) * 45;
        if (Math.abs(rot - near) < 4 && !e.altKey) rot = near === -180 ? 180 : near;
        edit.symbol(grab.id, { size: round(Math.min(40, Math.max(0.8, (grab.size * Math.hypot(a, b)) / grab.r))), rotation: Math.round(rot) });
        return;
      }
      const way = grab.kind === 'symbol' ? grab.way : 1;
      const within = (v: number, [lo, hi]: Vec2) => Math.max(lo, Math.min(hi, v));
      const x = snap(grab.x + way * within(h.x - grab.at.x, grab.room[0]));
      const y = snap(grab.y + within(h.y - grab.at.y, grab.room[1]));
      if (grab.kind === 'symbol') edit.symbol(grab.id, { x, y });
      else edit.line(grab.id, { x, y });
      this.guide(x === 0, y === 0);
    };
    const up = () => {
      if (grab) {
        grab = null;
        this.guides.forEach((g) => (g.visible = false));
        this.dirty = true;
        this.controls.enabled = true;
        useForge.getState().end();
      } else if (start && !start.moved) {
        const w = start.what;
        if (w?.symbol) this.open('symbols', w.symbol.id);
        else if (w?.line) this.open(useForge.getState().tab === 'fonts' ? 'fonts' : 'name', w.line);
        else if (w?.tab) this.open(w.tab, w.side);
        else useForge.getState().select(null);
      }
      start = null;
    };
    el.addEventListener('pointerdown', down, { capture: true });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // ---------------------------------------------------------------- pictures

  /** The plate by itself, laid flat on nothing, for lists of saved plates and presets. */
  snapshot(w = 480, h = 150): string {
    if (!this.built) return '';
    const printer = this.printer;
    const print = this.u.uPrint.value.y;
    // saved plates are pictured as designed, never as a print preview
    if (printer) {
      this.printer = null;
      this.u.uPrint.value.y = 0;
      this.applyPaint();
    }
    const old = this.renderer.getSize(new THREE.Vector2());
    const pr = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.renderer.setViewport(0, 0, w, h);
    this.unrolled(w, h);
    const url = this.renderer.domElement.toDataURL('image/webp', 0.86);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(old.x, old.y);
    if (printer) {
      this.printer = printer;
      this.u.uPrint.value.y = print;
      this.applyPaint();
    }
    this.dirty = true;
    return url;
  }
}
const round = (v: number) => Math.round(v * 100) / 100;
