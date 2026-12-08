/* Dasar bersama dunia 3D Ruang Kode: kamera isometrik ortografis, kontrol orbit, animasi tween,
   dan render hemat (hanya saat ada yang bergerak). Setiap jalur membuat dunianya sendiri di atas kelas ini. */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type Theme = "light" | "dark";
export const PAL = {
  light: { ground: 0xf3eee3, plate: 0xebe4d5, edge: 0x121212, ink: "#121212", paper: "#fffcf5", muted: "#6b655a" },
  dark: { ground: 0x1e1e1e, plate: 0x2a2a2a, edge: 0xf5f0e6, ink: "#f5f0e6", paper: "#252525", muted: "#a59f93" },
};
export const C = { RED: 0xd8301f, BLUE: 0x1d4fc4, YELLOW: 0xf5c400, GREEN: 0x2f9e5b, PAPER: 0xfffcf5, INK: 0x121212 };
export const GROUPS = [0xf7c0b5, 0xcfe6d5, 0xbcd3ff, 0xffe28a, 0xe2c9f2, 0xffd0a6, 0xc8ece9, 0xe6e0d2];

interface Tween { o: THREE.Object3D; prop: "position" | "scale"; from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number; done?: () => void }

export function canvasTex(w: number, h: number) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { cv, tex, ctx: cv.getContext("2d")! };
}

export function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, weight = 700, mono = false) {
  let s = size;
  const fam = mono ? "ui-monospace, Menlo, Consolas, monospace" : "Jost, system-ui, sans-serif";
  do { ctx.font = `${weight} ${s}px ${fam}`; s -= 2; } while (ctx.measureText(text).width > max && s > 10);
  return ctx.font;
}

export function clip(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
}

export abstract class BaseWorld {
  protected renderer: THREE.WebGLRenderer;
  protected scene = new THREE.Scene();
  protected camera: THREE.OrthographicCamera;
  protected controls: OrbitControls;
  protected theme: Theme;
  protected motion: boolean;
  protected edgeMat: THREE.LineBasicMaterial;
  protected fit = { cx: new THREE.Vector3(0, 0, 0), w: 18, h: 10 };
  private tweens: Tween[] = [];
  private activeUntil = 0;
  private disposed = false;
  private running = false;
  private last = 0;
  private ro: ResizeObserver;
  /** Arah kamera dari titik pusat; dunia turunan boleh menggantinya lewat setView. */
  protected view = new THREE.Vector3(14, 13, 16);

  constructor(protected canvas: HTMLCanvasElement, theme: Theme) {
    this.theme = theme;
    this.motion = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 300);
    this.camera.position.set(14, 13, 16);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minZoom = 0.5;
    this.controls.maxZoom = 3;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minPolarAngle = Math.PI * 0.08;
    this.controls.addEventListener("change", () => this.wake(600));
    const p = PAL[theme];
    this.edgeMat = new THREE.LineBasicMaterial({ color: p.edge });
    this.scene.background = new THREE.Color(p.ground);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(6, 14, 9);
    this.scene.add(sun);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
  }

  protected wake(ms = 1600) { this.activeUntil = Math.max(this.activeUntil, performance.now() + ms); }

  protected box(w: number, h: number, d: number, color: number | THREE.Material | THREE.Material[], edges = true) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = typeof color === "number" ? new THREE.MeshLambertMaterial({ color }) : color;
    const m = new THREE.Mesh(geo, mat);
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.edgeMat));
    return m;
  }

  /** Papan nama datar yang menghadap kamera. */
  protected label(text: string, w: number, h: number, opts: { bg?: string; fg?: string; mono?: boolean } = {}) {
    const { cv, tex, ctx } = canvasTex(512, Math.max(64, Math.round((512 * h) / w)));
    const draw = (t: string, bg = opts.bg, fg = opts.fg) => {
      const P = PAL[this.theme];
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = bg ?? P.paper; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = P.ink; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cv.width - 8, cv.height - 8);
      ctx.fillStyle = fg ?? P.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = fitText(ctx, t, cv.width - 40, cv.height * 0.56, 700, opts.mono);
      ctx.fillText(t, cv.width / 2, cv.height / 2 + 2);
      tex.needsUpdate = true;
    };
    draw(text);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sp.scale.set(w, h, 1);
    sp.renderOrder = 10;
    return { sp, draw };
  }

  protected tween(o: THREE.Object3D, prop: "position" | "scale", to: THREE.Vector3, dur: number, done?: () => void) {
    this.tweens = this.tweens.filter((t) => !(t.o === o && t.prop === prop));
    this.wake(dur + 200);
    if (!this.motion || dur <= 0) { o[prop].copy(to); done?.(); return; }
    this.tweens.push({ o, prop, from: o[prop].clone(), to: to.clone(), t0: performance.now(), dur, done });
  }

  protected cancelTweens(o: THREE.Object3D) { this.tweens = this.tweens.filter((t) => t.o !== o); }

  /** Dipanggil setiap frame aktif; kembalikan true bila masih ada animasi milik dunia turunan. */
  protected tick(_dt: number): boolean { return false; }

  private frame = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - (this.last || now)) / 1000, 0.05);
    this.last = now;
    const fin: Tween[] = [];
    this.tweens = this.tweens.filter((t) => {
      const k = Math.min(1, (now - t.t0) / t.dur);
      t.o[t.prop].lerpVectors(t.from, t.to, 1 - Math.pow(1 - k, 3));
      if (k >= 1) fin.push(t);
      return k < 1;
    });
    fin.forEach((t) => t.done?.());
    if (this.tweens.length || this.tick(dt)) this.wake(300);
    const damp = this.controls.update();
    if (!damp && now > this.activeUntil) return;
    this.renderer.render(this.scene, this.camera);
  };

  start() { if (!this.running && !this.disposed) { this.running = true; this.last = 0; this.wake(); this.renderer.setAnimationLoop(this.frame); } }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }

  /** Arahkan kamera agar kotak b memenuhi kanvas. */
  protected frameBox(b: THREE.Box3) {
    const dir = this.view.clone().normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(right).normalize();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
      const x = c.dot(right), y = c.dot(up);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const center = b.getCenter(new THREE.Vector3());
    center.add(right.clone().multiplyScalar((minX + maxX) / 2 - center.dot(right))).add(up.clone().multiplyScalar((minY + maxY) / 2 - center.dot(up)));
    this.fit = { cx: center, w: (maxX - minX) * 1.06, h: (maxY - minY) * 1.1 };
    this.resetView();
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 600, h = this.canvas.clientHeight || 400;
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const view = Math.max(this.fit.h, this.fit.w / aspect);
    this.camera.left = (-view * aspect) / 2; this.camera.right = (view * aspect) / 2;
    this.camera.top = view / 2; this.camera.bottom = -view / 2;
    this.camera.updateProjectionMatrix();
    this.wake(300);
    if (!this.running) this.renderer.render(this.scene, this.camera);
  }

  resetView() {
    this.wake();
    this.controls.target.copy(this.fit.cx);
    this.camera.position.copy(this.fit.cx).add(this.view);
    this.camera.zoom = 1; this.camera.updateProjectionMatrix();
  }
  zoomBy(f: number) {
    this.wake();
    this.camera.zoom = Math.max(0.5, Math.min(3, this.camera.zoom * f));
    this.camera.updateProjectionMatrix();
  }
  rotateBy(rad: number) {
    this.wake();
    const p = this.camera.position.clone().sub(this.controls.target);
    p.applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
    this.camera.position.copy(this.controls.target).add(p);
  }

  protected disposeObj(o: THREE.Object3D) {
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) {
        if (mt === this.edgeMat) continue;
        (mt as THREE.MeshBasicMaterial).map?.dispose();
        mt.dispose();
      }
    });
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.ro.disconnect();
    this.controls.dispose();
    this.disposeObj(this.scene);
    this.renderer.dispose();
  }
}

export function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}
