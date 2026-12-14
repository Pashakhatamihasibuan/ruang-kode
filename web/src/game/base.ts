/* Dasar bersama dunia 3D Ruang Kode: kamera isometrik ortografis, kontrol orbit, animasi tween,
   dan render hemat (hanya saat ada yang bergerak). Setiap jalur membuat dunianya sendiri di atas kelas ini. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Stage, type StageOpts } from "./stage";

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
  protected rig: Stage;
  protected theme: Theme;
  protected motion: boolean;
  protected edgeMat: THREE.LineBasicMaterial;
    private tweens: Tween[] = [];
  private activeUntil = 0;
  private disposed = false;
  private running = false;
  private last = 0;
  private ro: ResizeObserver;
  /** Arah kamera dari titik pusat; dunia turunan boleh menggantinya lewat setView. */
  protected view = new THREE.Vector3(14, 13, 16);

  constructor(protected canvas: HTMLCanvasElement, theme: Theme, opts: StageOpts) {
    this.theme = theme;
    this.motion = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const p = PAL[theme];
    this.edgeMat = new THREE.LineBasicMaterial({ color: p.edge });
    this.edgeMat.visible = false; // gaya realistis: tanpa garis tepi kartun
    this.rig = new Stage(this.renderer, this.scene, canvas, theme, opts, (ms) => this.wake(ms));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
  }

  protected wake(ms = 1600) { this.activeUntil = Math.max(this.activeUntil, performance.now() + ms); }

  protected box(w: number, h: number, d: number, color: number | THREE.Material | THREE.Material[], edges = true) {
    // sudut sedikit membulat seperti benda nyata; garis tepi kartun tidak dipakai lagi
    void edges;
    const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(0.08, Math.min(w, h, d) * 0.12));
    const mat = typeof color === "number" ? new THREE.MeshStandardMaterial({ color }) : color;
    return new THREE.Mesh(geo, mat);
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
    const damp = this.rig.controls.update();
    if (!damp && now > this.activeUntil) return;
    this.rig.render();
  };

  start() { if (!this.running && !this.disposed) { this.running = true; this.last = 0; this.wake(); this.renderer.setAnimationLoop(this.frame); } }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }

  /** Bangun ruangan di sekitar kotak b dan arahkan kamera agar isinya pas. */
  protected frameBox(b: THREE.Box3) {
    this.rig.setView(this.view);
    this.rig.frame(b);
    if (!this.running) this.rig.render();
  }

  resize() {
    this.rig.resize();
    if (!this.running) this.rig.render();
  }

  resetView() { this.rig.resetView(); }
  zoomBy(f: number) { this.rig.zoomBy(f); }
  rotateBy(rad: number) { this.rig.rotateBy(rad); }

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
    this.rig.dispose();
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
