/* Dunia 3D jalur Git: kebun commit. Di depan ada dua meja: Direktori kerja dan Staging, berisi kartu berkas
   berwarna sesuai statusnya. Di belakang, commit tumbuh sebagai batu bulat di jalur cabang; garis menghubungkan
   commit dengan induknya. Bendera menandai cabang (biru), tag (ungu), dan cabang remote (abu-abu); kerucut kuning
   adalah HEAD. Semua posisi dihitung dari keadaan repositori yang direkam git sungguhan saat build. */
import * as THREE from "three";
import { BaseWorld, C, PAL, canvasTex, clip, fitText, type Theme } from "./base";
import { fileState, type GitRun, type GitState } from "./types";
import { rugMaterial } from "./stage";

const GAP = 1.9, LANE = 1.7, Z0 = -1.2;
const STATUS_COLOR: Record<string, number> = { kerja: 0xffe28a, stage: 0x9fd8b0, keduanya: 0xffe28a, bersih: 0xfffcf5, konflik: 0xf7a99a };

interface Stone { g: THREE.Group; x: number; z: number; on: boolean }
interface Flag { g: THREE.Group; draw: (t: string, bg?: string, fg?: string) => void }

export class GitWorld extends BaseWorld {
  private stones = new Map<string, Stone>();
  private lines = new THREE.Group();
  private flags = new Map<string, Flag>();
  private headCone: THREE.Group;
  private work: THREE.Group = new THREE.Group();
  private stage: THREE.Group = new THREE.Group();
  private stash: THREE.Group = new THREE.Group();
  private opSign: { sp: THREE.Sprite; draw: (t: string, bg?: string, fg?: string) => void };
  private ground!: THREE.Mesh;
  private width = 10;
  private runKey = "";
  private parents = new Map<string, string[]>();

  constructor(canvas: HTMLCanvasElement, theme: Theme) {
    super(canvas, theme, { title: "Ruang Git", sub: "Commit, branch, dan merge" });
    this.view = new THREE.Vector3(6, 13, 15);
    const P = PAL[theme];
    this.ground = this.box(1, 0.2, 1, rugMaterial(theme, theme === "dark" ? "#263228" : "#dfe9d6"));
    this.scene.add(this.ground, this.lines, this.work, this.stage, this.stash);
    // dua meja di depan
    for (const [g, name, x] of [[this.work, "DIREKTORI KERJA", -3.4], [this.stage, "STAGING", 3.4]] as const) {
      const top = this.box(6.2, 0.3, 3.2, new THREE.MeshStandardMaterial({ color: P.plate }));
      top.position.set(x, 0.15, 4.4);
      top.name = "meja";
      this.scene.add(top);
      const s = this.label(name, 3.6, 0.56);
      s.sp.position.set(x, 0.9, 2.6);
      this.scene.add(s.sp);
      g.position.set(x, 0, 4.4);
    }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 4), new THREE.MeshStandardMaterial({ color: C.YELLOW }));
    cone.rotation.x = Math.PI;
    cone.add(new THREE.LineSegments(new THREE.EdgesGeometry(cone.geometry), this.edgeMat));
    const hl = this.label("HEAD", 1.3, 0.46, { bg: "#f5c400", fg: "#121212", mono: true });
    hl.sp.position.y = 0.75;
    this.headCone = new THREE.Group();
    this.headCone.add(cone, hl.sp);
    this.headCone.visible = false;
    this.scene.add(this.headCone);
    this.opSign = this.label("", 4.4, 0.6, { bg: "#d8301f", fg: "#ffffff" });
    this.opSign.sp.visible = false;
    this.scene.add(this.opSign.sp);
  }

  /** Susun posisi semua commit yang pernah muncul selama satu jalannya skrip. */
  load(run: GitRun) {
    const states = [run.s0, ...run.steps.map((s) => s.s)];
    const key = JSON.stringify(states.map((s) => (s.c ?? []).map((c) => c[0])));
    if (key === this.runKey) return;
    this.runKey = key;
    for (const st of this.stones.values()) { this.scene.remove(st.g); this.disposeObj(st.g); }
    this.stones.clear();
    this.parents.clear();
    for (const f of this.flags.values()) { this.scene.remove(f.g); this.disposeObj(f.g); }
    this.flags.clear();
    const order: string[] = [];
    const lane = new Map<string, number>();
    const tips: (string | null)[] = [];
    const msg = new Map<string, string>();
    for (const s of states) for (const [h, ps, m] of s.c ?? []) {
      if (lane.has(h)) continue;
      order.push(h);
      msg.set(h, m);
      this.parents.set(h, ps);
      const p = ps[0];
      let L = p != null ? tips.indexOf(p) : -1;
      if (L < 0) { L = tips.indexOf(null); if (L < 0) { L = tips.length; tips.push(null); } }
      tips[L] = h;
      lane.set(h, L);
      // induk kedua (merge) menutup jalurnya
      for (const q of ps.slice(1)) { const k = tips.indexOf(q); if (k >= 0 && k !== L) tips[k] = null; }
    }
    const n = Math.max(order.length, 1);
    this.width = Math.max(10, n * GAP + 2);
    const lanes = Math.max(1, Math.max(0, ...lane.values()) + 1);
    order.forEach((h, i) => {
      const x = -((n - 1) * GAP) / 2 + i * GAP, z = Z0 - lane.get(h)! * LANE;
      const g = this.makeStone(h, msg.get(h) ?? "");
      g.position.set(x, 0.3, z);
      g.visible = false;
      this.scene.add(g);
      this.stones.set(h, { g, x, z, on: false });
    });
    const depth = 4.4 + 1.8 - (Z0 - (lanes - 1) * LANE - 2.2);
    this.ground.scale.set(Math.max(this.width, 14.5), 1, depth);
    this.ground.position.set(0, -0.1, 6.2 - depth / 2);
    const b = new THREE.Box3().setFromObject(this.ground);
    b.max.y = 2.6;
    this.frameBox(b);
  }

  private makeStone(h: string, m: string) {
    const g = new THREE.Group();
    const { tex, ctx, cv } = canvasTex(256, 256);
    ctx.fillStyle = "#cfd8dc"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#121212"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "700 80px ui-monospace, Menlo, monospace"; ctx.fillText(h.slice(0, 5), 128, 108);
    ctx.font = fitText(ctx, m, 200, 38, 600); ctx.fillText(clip(ctx, m, 200), 128, 176);
    void cv;
    const side = new THREE.MeshStandardMaterial({ color: 0xb0bec5 });
    const top = new THREE.MeshStandardMaterial({ map: tex });
    const geo = new THREE.CylinderGeometry(0.72, 0.8, 0.5, 28);
    const mesh = new THREE.Mesh(geo, [side, top, side]);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), this.edgeMat));
    g.add(mesh);
    g.name = h;
    return g;
  }

  private flag(key: string, text: string, kind: string) {
    let f = this.flags.get(key);
    if (!f) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0x5a554c }));
      pole.position.y = 0.55;
      const lb = this.label(text, Math.min(4.2, 0.24 * text.length + 0.7), 0.48, { mono: true });
      lb.sp.position.y = 1.2;
      g.add(pole, lb.sp);
      g.visible = false;
      this.scene.add(g);
      f = { g, draw: lb.draw };
      this.flags.set(key, f);
    }
    const col = kind === "b" ? ["#1d4fc4", "#ffffff"] : kind === "t" ? ["#7b4bb7", "#ffffff"] : ["#8a857a", "#ffffff"];
    f.draw(text, col[0], col[1]);
    return f;
  }

  private filesOn(g: THREE.Group, files: [string, string][]) {
    for (const c of [...g.children]) { g.remove(c); this.disposeObj(c); }
    files.slice(0, 9).forEach(([name, xy], i) => {
      const st = fileState(xy);
      const { tex, ctx } = canvasTex(256, 128);
      ctx.fillStyle = "#" + (STATUS_COLOR[st.area] ?? 0xfffcf5).toString(16).padStart(6, "0"); ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#121212"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = fitText(ctx, name, 236, 42, 700, true); ctx.fillText(name, 128, 50);
      ctx.font = "600 24px Jost, system-ui, sans-serif"; ctx.fillText(xy === "  " ? "bersih" : xy.replace(/ /g, "·"), 128, 100);
      const side = new THREE.MeshStandardMaterial({ color: STATUS_COLOR[st.area] ?? 0xfffcf5 });
      const card = this.box(1.8, 0.12, 0.9, [side, side, new THREE.MeshStandardMaterial({ map: tex }), side, side, side]);
      card.position.set(-2 + (i % 3) * 2, 0.38, -0.95 + Math.floor(i / 3) * 1.05);
      g.add(card);
    });
    if (files.length > 9) {
      const more = this.label(`+${files.length - 9} berkas`, 1.8, 0.4);
      more.sp.position.set(2, 0.8, 1.3);
      g.add(more.sp);
    }
  }

  /** Tampilkan satu keadaan repositori; commit baru jatuh ke tempatnya, bendera berpindah. */
  show(s: GitState | null, prev: GitState | null) {
    if (!s) return;
    const live = new Set((s.c ?? []).map((c) => c[0]));
    const had = new Set((prev?.c ?? []).map((c) => c[0]));
    for (const [h, st] of this.stones) {
      const on = live.has(h);
      if (on && !st.on) {
        st.g.visible = true;
        if (!had.has(h) && prev) { st.g.position.y = 3; this.tween(st.g, "position", new THREE.Vector3(st.x, 0.3, st.z), 520); }
        else st.g.position.set(st.x, 0.3, st.z);
      } else if (!on && st.on) {
        this.cancelTweens(st.g);
        st.g.visible = false;
      }
      st.on = on;
    }
    // garis induk
    for (const c of [...this.lines.children]) { this.lines.remove(c); this.disposeObj(c); }
    const pts: number[] = [];
    for (const h of live) {
      const a = this.stones.get(h);
      for (const p of this.parents.get(h) ?? []) {
        const b = this.stones.get(p);
        if (a && b && live.has(p)) pts.push(a.x, 0.32, a.z, b.x, 0.32, b.z);
      }
    }
    if (pts.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      this.lines.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: this.theme === "dark" ? 0xd7d2c6 : 0x3d3a34 })));
    }
    // bendera cabang, tag, remote; ditumpuk bila menunjuk commit yang sama
    const used = new Set<string>();
    const stack = new Map<string, number>();
    for (const [k, name, h] of s.r ?? []) {
      const st = this.stones.get(h);
      if (!st) continue;
      const key = k + ":" + name;
      used.add(key);
      const f = this.flag(key, k === "t" ? `🏷 ${name}` : name, k);
      const lvl = stack.get(h) ?? 0;
      stack.set(h, lvl + 1);
      const to = new THREE.Vector3(st.x + 0.25 + lvl * 0.12, 0.5 + lvl * 0.62, st.z - 0.25);
      if (!f.g.visible) { f.g.visible = true; f.g.position.copy(to); } else this.tween(f.g, "position", to, 480);
    }
    for (const [key, f] of this.flags) if (!used.has(key)) f.g.visible = false;
    // HEAD
    const hc = s.hc ? this.stones.get(s.hc) : undefined;
    if (hc) {
      const lvl = stack.get(s.hc!) ?? 0;
      const to = new THREE.Vector3(hc.x - 0.35, 1.25 + lvl * 0.62, hc.z + 0.2);
      if (!this.headCone.visible) { this.headCone.visible = true; this.headCone.position.copy(to); } else this.tween(this.headCone, "position", to, 480);
    } else this.headCone.visible = false;
    // meja
    this.filesOn(this.work, s.files.filter(([, xy]) => fileState(xy).area !== "stage"));
    this.filesOn(this.stage, s.files.filter(([, xy]) => ["stage", "keduanya"].includes(fileState(xy).area)));
    // stash
    for (const c of [...this.stash.children]) { this.stash.remove(c); this.disposeObj(c); }
    if (s.stash) {
      for (let i = 0; i < Math.min(s.stash, 4); i++) {
        const b = this.box(1, 0.4, 0.8, 0xc9a26b);
        b.position.set(0, 0.2 + i * 0.42, 0);
        this.stash.add(b);
      }
      const l = this.label(`stash · ${s.stash}`, 1.9, 0.42);
      l.sp.position.y = 0.6 + Math.min(s.stash, 4) * 0.42;
      this.stash.add(l.sp);
      this.stash.position.set(this.ground.position.x + Math.max(this.width, 14.5) / 2 - 1.2, 0, 2.2);
    }
    if (s.op) {
      this.opSign.draw(s.op === "merge" ? "MERGE BELUM SELESAI" : s.op === "rebase" ? "REBASE BERJALAN" : "BISECT BERJALAN", s.op === "bisect" ? "#1d4fc4" : "#d8301f", "#ffffff");
      this.opSign.sp.position.set(0, 3.1, Z0 - 0.5);
      this.opSign.sp.visible = true;
    } else this.opSign.sp.visible = false;
    if (!s.repo) this.headCone.visible = false;
    this.wake(900);
  }
}

export { webglOk } from "./base";
