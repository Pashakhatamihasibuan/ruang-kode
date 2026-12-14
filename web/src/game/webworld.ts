/* Dunia 3D jalur web: maket halaman. Halaman yang dirender browser dibentangkan di atas papan, lalu setiap elemen
   menjadi lempengan setebal satu lantai: makin dalam bersarang, makin tinggi lantainya. Langkah demi langkah browser
   memasang elemen sesuai urutan dokumen. Elemen yang sedang dibahas diberi bingkai kuning, dengan margin (oranye),
   padding (hijau), dan area konten (biru) dari box model-nya. Semua bentuk prosedural, tanpa aset luar. */
import * as THREE from "three";
import { BaseWorld, C, PAL, canvasTex, clip, fitText, type Theme } from "./base";
import { elName, type WebEl, type WebRun } from "./types";

const TH = 0.14, LAYER = 0.34, SPAN = 16;

interface Slab { g: THREE.Group; y: number; shown: boolean }

function tint(hex: string | undefined, fallback: number) {
  return hex ? new THREE.Color(hex).getHex() : fallback;
}

export class WebWorld extends BaseWorld {
  private plate!: THREE.Mesh;
  private chrome!: THREE.Group;
  private slabs: (Slab | null)[] = [];
  private els: WebEl[] = [];
  private s = 0.025;
  private ox = 0;
  private oz = 0;
  private hl: THREE.Group = new THREE.Group();
  private tag!: { sp: THREE.Sprite; draw: (t: string, bg?: string, fg?: string) => void };
  private runKey = "";

  constructor(canvas: HTMLCanvasElement, theme: Theme) {
    super(canvas, theme, { title: "Studio Web", sub: "Halaman, kotak, dan gaya" });
    this.view = new THREE.Vector3(5, 15, 13);
    const P = PAL[theme];
    this.plate = this.box(1, 0.2, 1, new THREE.MeshStandardMaterial({ color: theme === "dark" ? 0x30302e : 0xffffff }));
    this.scene.add(this.plate);
    this.chrome = new THREE.Group();
    const bar = this.box(1, 0.3, 0.7, new THREE.MeshStandardMaterial({ color: P.plate }));
    bar.name = "bar";
    this.chrome.add(bar);
    [C.RED, C.YELLOW, C.GREEN].forEach((c, i) => {
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20), new THREE.MeshStandardMaterial({ color: c }));
      dot.position.set(0.4 + i * 0.36, 0.19, 0);
      dot.name = "dot";
      this.chrome.add(dot);
    });
    this.scene.add(this.chrome);
    this.scene.add(this.hl);
    this.tag = this.label("elemen", 4.2, 0.62, { mono: true });
    this.tag.sp.visible = false;
    this.scene.add(this.tag.sp);
  }

  /** Bangun ulang semua lempengan untuk satu hasil render. */
  load(run: WebRun) {
    const key = JSON.stringify([run.W, run.els.length, run.els.map((e) => [e.x, e.y, e.w, e.h, e.bg, e.tx])]);
    if (key === this.runKey) return;
    this.runKey = key;
    for (const sl of this.slabs) if (sl) { this.scene.remove(sl.g); this.disposeObj(sl.g); }
    this.slabs = [];
    this.els = run.els;
    let maxX = Math.max(run.W || 320, 320), maxY = 120;
    for (const e of run.els) {
      maxX = Math.max(maxX, e.x + e.w + (e.mg?.[1] ?? 0));
      maxY = Math.max(maxY, e.y + e.h + (e.mg?.[2] ?? 0));
    }
    // Halaman pendek tetap digambar seperti lembar halaman, bukan pita tipis, agar kamera membingkainya dengan baik.
    maxY = Math.min(Math.max(maxY + 8, maxX * 0.5), 2400);
    this.s = SPAN / maxX;
    const pw = maxX * this.s, pd = maxY * this.s;
    this.ox = -pw / 2;
    this.oz = -pd / 2;
    this.plate.scale.set(pw + 0.4, 1, pd + 0.4);
    this.plate.position.set(0, -0.1, 0);
    const bar = this.chrome.getObjectByName("bar")!;
    bar.scale.x = pw + 0.4;
    this.chrome.position.set(0, 0, this.oz - 0.6);
    this.chrome.children.filter((c) => c.name === "dot").forEach((d, i) => d.position.set(this.ox + 0.4 + i * 0.36, 0.19, 0));
    run.els.forEach((e) => this.slabs.push(this.makeSlab(e)));
    const b = new THREE.Box3().setFromObject(this.plate);
    b.min.z -= 1;
    b.max.y = 2.2;
    this.frameBox(b);
  }

  private makeSlab(e: WebEl): Slab | null {
    if (e.w < 1 || e.h < 1) return null;
    const w = Math.max(e.w * this.s, 0.04), d = Math.max(e.h * this.s, 0.04);
    const g = new THREE.Group();
    const dark = this.theme === "dark";
    const base = e.bg ? tint(e.bg, 0xffffff) : dark ? 0x4a4a46 : 0xf4efe4;
    const side = new THREE.MeshStandardMaterial({ color: base, transparent: !e.bg, opacity: e.bg ? 1 : 0.55 });
    let top: THREE.Material = side;
    if (e.tx && w > 0.25 && d > 0.12) {
      const ratio = d / w;
      const W = 512, H = Math.max(32, Math.min(512, Math.round(W * ratio)));
      const { cv, tex, ctx } = canvasTex(W, H);
      ctx.fillStyle = e.bg ?? (dark ? "#4a4a46" : "#f4efe4");
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = e.fg ?? (dark ? "#f5f0e6" : "#121212");
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const pad = (e.pd?.[3] ?? 0) * (W / e.w) + 6;
      ctx.font = fitText(ctx, e.tx, W - pad - 8, Math.min(H * 0.6, ((e.fs ?? 16) * W) / e.w * 1.1), 600);
      ctx.fillText(clip(ctx, e.tx, W - pad - 8), pad, H / 2);
      void cv;
      top = new THREE.MeshStandardMaterial({ map: tex, transparent: !e.bg, opacity: e.bg ? 1 : 0.9 });
    }
    const m = this.box(w, TH, d, [side, side, top, side, side, side]);
    g.add(m);
    if (e.bd && e.bc && e.bd.some((v) => v > 0)) {
      const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.02, TH + 0.02, d + 0.02)), new THREE.LineBasicMaterial({ color: tint(e.bc, 0x121212) }));
      g.add(rim);
    }
    const y = 0.04 + TH / 2 + e.d * LAYER;
    g.position.set(this.ox + (e.x + e.w / 2) * this.s, y, this.oz + (e.y + e.h / 2) * this.s);
    g.visible = false;
    this.scene.add(g);
    return { g, y, shown: false };
  }

  /** Tampilkan elemen 0..k; elemen k (atau focus) disorot dengan box model-nya. */
  show(k: number, focus?: number) {
    this.slabs.forEach((sl, i) => {
      if (!sl) return;
      const on = i <= k;
      if (on && !sl.shown) {
        sl.g.visible = true;
        sl.g.position.y = sl.y + 2.2;
        this.tween(sl.g, "position", new THREE.Vector3(sl.g.position.x, sl.y, sl.g.position.z), 420);
      } else if (!on && sl.shown) {
        this.cancelTweens(sl.g);
        sl.g.visible = false;
      }
      sl.shown = on;
    });
    this.highlight(k >= 0 ? (focus ?? k) : -1);
    this.wake(800);
  }

  private highlight(i: number) {
    for (const c of [...this.hl.children]) { this.hl.remove(c); this.disposeObj(c); }
    const e = this.els[i];
    if (!e || e.w < 1 || e.h < 1) { this.tag.sp.visible = false; return; }
    const s = this.s;
    const y = 0.04 + TH / 2 + e.d * LAYER;
    const at = (x: number, z: number, w: number, d: number, h: number, yy: number, color: number, op: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.02), h, Math.max(d, 0.02)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
      m.position.set(this.ox + x * s, yy, this.oz + z * s);
      this.hl.add(m);
      return m;
    };
    const [mt, mr, mb, ml] = e.mg ?? [0, 0, 0, 0];
    if (mt || mr || mb || ml) at(e.x - ml + (e.w + ml + mr) / 2, e.y - mt + (e.h + mt + mb) / 2, (e.w + ml + mr) * s, (e.h + mt + mb) * s, 0.03, y - TH / 2 - 0.01, 0xff9a3c, 0.45);
    const [bt, br, bb, bl] = e.bd ?? [0, 0, 0, 0];
    const [pt, pr, pb, pl] = e.pd ?? [0, 0, 0, 0];
    if (pt || pr || pb || pl) at(e.x + bl + (e.w - bl - br) / 2, e.y + bt + (e.h - bt - bb) / 2, (e.w - bl - br) * s, (e.h - bt - bb) * s, 0.03, y + TH / 2 + 0.02, 0x2f9e5b, 0.55);
    const cw = e.w - bl - br - pl - pr, ch = e.h - bt - bb - pt - pb;
    if (cw > 0 && ch > 0) at(e.x + bl + pl + cw / 2, e.y + bt + pt + ch / 2, cw * s, ch * s, 0.03, y + TH / 2 + 0.05, 0x1d4fc4, 0.45);
    // bingkai kuning
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(e.w * s + 0.08, TH + 0.12, e.h * s + 0.08)), new THREE.LineBasicMaterial({ color: C.YELLOW, linewidth: 2 }));
    fr.position.set(this.ox + (e.x + e.w / 2) * s, y, this.oz + (e.y + e.h / 2) * s);
    this.hl.add(fr);
    const txt = `<${elName(e)}> ${e.w}×${e.h}`;
    this.tag.draw(txt, "#f5c400", "#121212");
    this.tag.sp.scale.set(Math.min(6.5, 0.2 * txt.length + 1), 0.62, 1);
    this.tag.sp.position.set(this.ox + (e.x + e.w / 2) * s, y + 1.1, this.oz + e.y * s);
    this.tag.sp.visible = true;
  }
}

export { webglOk } from "./base";
