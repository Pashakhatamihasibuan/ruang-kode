/* Dunia 3D jalur SQL: gudang tabel. Setiap baris tabel adalah ubin di lantai gudang.
   Papan alur di belakang menunjukkan urutan eksekusi logis query; baris yang tersaring jatuh ke bak "Dibuang",
   baris yang dikelompokkan diberi warna kelompok lalu dilebur menjadi satu baris ringkasan, dan ORDER BY menggeser
   ubin ke urutan baru. Semua bentuk prosedural, tanpa aset luar. */
import * as THREE from "three";
import { BaseWorld, C, GROUPS, PAL, canvasTex, clip, type Theme } from "./base";
import type { SqlRow, SqlStage } from "./types";
import { rugMaterial } from "./stage";

const ROW_D = 1.0, GAP = 0.14, TH = 0.26;

interface Tile { g: THREE.Group; top: THREE.CanvasTexture; cv: HTMLCanvasElement; side: THREE.MeshStandardMaterial; key: string; v: string[]; dying?: boolean }

export class SqlWorld extends BaseWorld {
  private tiles = new Map<string, Tile>();
  private header!: Tile;
  private W = 9;
  private z0 = -2;
  private big!: { sp: THREE.Sprite; draw: (t: string, bg?: string, fg?: string) => void };
  private bin!: THREE.Group;
  private floor!: THREE.Mesh;
  private cols: string[] = [];
  private weights: number[] = [1];
  private shelf!: THREE.Group;

  constructor(canvas: HTMLCanvasElement, theme: Theme) {
    super(canvas, theme, { title: "Gudang SQL", sub: "Tabel, baris, dan kueri" });
    // kamera dari depan-atas agar tabel terbaca seperti lembar kerja
    this.view = new THREE.Vector3(4, 15, 12);
    this.build();
  }

  private build() {
    const P = PAL[this.theme];
    this.floor = this.box(1, 0.3, 1, rugMaterial(this.theme));
    this.floor.position.y = -0.15;
    this.scene.add(this.floor);
    // rak gudang tempat tabel asal disimpan
    this.shelf = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const s = this.box(3.2, 0.14, 1.4, 0x8a6a45);
      s.position.set(0, 0.5 + i * 0.9, 0);
      this.shelf.add(s);
      const crate = this.box(0.9, 0.55, 0.9, [C.BLUE, C.RED, C.YELLOW][i]);
      crate.position.set(-0.8 + i * 0.6, 0.85 + i * 0.9, 0);
      this.shelf.add(crate);
    }
    for (const x of [-1.55, 1.55]) {
      const post = this.box(0.12, 2.6, 1.4, 0x6e5435);
      post.position.set(x, 1.3, 0);
      this.shelf.add(post);
    }
    const sl = this.label("GUDANG · tabel", 3.4, 0.6);
    sl.sp.position.set(0, 3.2, 0);
    this.shelf.add(sl.sp);
    this.scene.add(this.shelf);
    // bak baris yang dibuang
    this.bin = new THREE.Group();
    const bb = this.box(2.4, 0.9, 2.4, 0x9a948a);
    bb.position.y = 0.45;
    this.bin.add(bb);
    const hole = this.box(2.0, 0.05, 2.0, 0x2b2b2b, false);
    hole.position.y = 0.92;
    this.bin.add(hole);
    const bl = this.label("Dibuang", 2.2, 0.55);
    bl.sp.position.set(0, 1.6, 0);
    this.bin.add(bl.sp);
    this.scene.add(this.bin);
    this.big = this.label("Tabel", 7, 0.8, { mono: true });
    this.scene.add(this.big.sp);
    this.header = this.makeTile("__head", ["kolom"], true);
    this.scene.add(this.header.g);
    this.layout(9, 8);
  }

  /** Atur ukuran panggung sesuai jumlah kolom dan baris terbanyak di seluruh langkah. */
  layout(maxCols: number, maxRows: number) {
    this.W = Math.max(7, Math.min(17, 2.1 * maxCols + 1.5));
    const rows = Math.max(3, Math.min(maxRows, 30));
    this.z0 = -((rows - 1) * (ROW_D + GAP)) / 2;
    const depth = rows * (ROW_D + GAP) + 5.6;
    const width = this.W + 1.6;
    this.floor.scale.set(width, 1, depth);
    this.floor.position.set(0, -0.15, this.z0 + depth / 2 - 5.0);
    this.header.g.position.set(0, TH / 2, this.z0 - 1.15);
    this.rebuildHeader();
    this.big.sp.position.set(0, 0.9, this.z0 - 2.2);
    this.big.sp.scale.set(Math.min(this.W - 6.5, 8), 0.8, 1);
    this.shelf.position.set(-this.W / 2 + 1.7, 0, this.z0 - 3.6);
    this.bin.position.set(this.W / 2 - 1.4, 0, this.z0 - 3.3);
    const b = new THREE.Box3().setFromObject(this.floor);
    b.max.y = 2.6;
    this.frameBox(b);
  }

  private rowPos(i: number) { return new THREE.Vector3(0, TH / 2, this.z0 + i * (ROW_D + GAP)); }

  private makeTile(key: string, v: string[], head = false, g?: number): Tile {
    const P = PAL[this.theme];
    const { cv, tex } = canvasTex(1024, Math.round(1024 * ROW_D / this.W) || 96);
    const side = new THREE.MeshStandardMaterial({ color: head ? C.YELLOW : g != null ? GROUPS[g % GROUPS.length] : (this.theme === "dark" ? 0x3a3a3a : C.PAPER) });
    const top = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = this.box(1, TH, ROW_D, [side, side, top, side, side, side]);
    mesh.scale.x = this.W;
    const grp = new THREE.Group();
    grp.add(mesh);
    const t: Tile = { g: grp, top: tex, cv, side, key: "", v };
    this.paint(t, v, head, g);
    void P;
    return t;
  }

  private paint(t: Tile, v: string[], head = false, g?: number, hl?: string) {
    const key = JSON.stringify([v, head, g, hl, this.W, this.weights]);
    if (t.key === key) return;
    t.key = key;
    t.v = v;
    const P = PAL[this.theme];
    const ctx = t.cv.getContext("2d")!;
    const H = Math.max(64, Math.round(1024 * ROW_D / this.W));
    if (t.cv.height !== H) t.cv.height = H;
    const W = t.cv.width;
    const bg = hl ?? (head ? "#f5c400" : g != null ? "#" + GROUPS[g % GROUPS.length].toString(16).padStart(6, "0") : P.paper);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#121212"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
    const ws = this.weights.length === v.length ? this.weights : v.map(() => 1);
    const tot = ws.reduce((a, b) => a + b, 0);
    const xs: number[] = [0];
    ws.forEach((w) => xs.push(xs[xs.length - 1] + (W * w) / tot));
    const dark = this.theme === "dark" && !head && g == null && !hl;
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    // satu ukuran huruf untuk seluruh baris agar mudah dibaca
    let size = H * 0.52;
    const fam = head ? "Jost, system-ui, sans-serif" : "ui-monospace, Menlo, Consolas, monospace";
    v.forEach((s, i) => {
      const cw = xs[i + 1] - xs[i] - 14;
      ctx.font = `${head ? 800 : 600} ${size}px ${fam}`;
      const m = ctx.measureText(s).width;
      if (m > cw) size = Math.max(H * 0.3, (size * cw) / m);
    });
    ctx.font = `${head ? 800 : 600} ${Math.floor(size)}px ${fam}`;
    v.forEach((s, i) => {
      const x0 = xs[i], cw = xs[i + 1] - xs[i];
      if (i) { ctx.beginPath(); ctx.moveTo(x0, 6); ctx.lineTo(x0, H - 6); ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = s === "NULL" ? "#8a8478" : dark ? "#f5f0e6" : "#121212";
      ctx.fillText(clip(ctx, s, cw - 10), x0 + cw / 2, H / 2 + 1);
    });
    t.top.needsUpdate = true;
    t.side.color.setHex(hl === "#ffe28a" ? C.YELLOW : hl === "#bcd3ff" ? 0x6e93e8 : hl === "#f7c0b5" ? C.RED : head ? C.YELLOW : g != null ? GROUPS[g % GROUPS.length] : (this.theme === "dark" ? 0x3a3a3a : C.PAPER));
    this.wake(200);
  }

  private rebuildHeader() {
    const old = this.header;
    const t = this.makeTile("__head", this.cols.length ? this.cols : ["kolom"], true);
    t.g.position.copy(old.g.position);
    this.scene.remove(old.g); this.disposeObj(old.g);
    this.scene.add(t.g);
    this.header = t;
    // ubin lain mengikuti lebar baru
    for (const [, x] of this.tiles) { (x.g.children[0] as THREE.Mesh).scale.x = this.W; x.key = ""; }
  }

  private setPipe(k: string | null, label: string, tone: "ok" | "err" | "tx" = "ok") {
    void k;
    const P = PAL[this.theme];
    this.big.draw(label, tone === "err" ? "#d8301f" : tone === "tx" ? "#1d4fc4" : P.paper, tone === "ok" ? P.ink : "#ffffff");
    this.wake();
  }

  private kill(t: Tile, id: string, toBin: boolean) {
    if (t.dying) return;
    t.dying = true;
    this.tiles.delete(id);
    const done = () => { this.scene.remove(t.g); this.disposeObj(t.g); };
    if (toBin) {
      this.paint(t, t.v, false, undefined, "#f7c0b5");
      const b = this.bin.position;
      this.tween(t.g, "position", new THREE.Vector3(t.g.position.x + 1.5, 1.6, t.g.position.z), 260, () => {
        this.tween(t.g, "position", new THREE.Vector3(b.x, 1.2, b.z), 420, () => this.tween(t.g, "scale", new THREE.Vector3(0.05, 0.05, 0.05), 220, done));
      });
    } else {
      this.tween(t.g, "scale", new THREE.Vector3(1, 0.01, 0.01), 260, done);
    }
  }

  private clear(lift = true) {
    for (const [id, t] of [...this.tiles]) {
      if (lift) { t.dying = true; this.tiles.delete(id); this.tween(t.g, "position", t.g.position.clone().add(new THREE.Vector3(0, 3, 0)), 300, () => { this.scene.remove(t.g); this.disposeObj(t.g); }); }
      else this.kill(t, id, false);
    }
  }

  /** Tampilkan satu tahap. prev adalah tahap sebelumnya (null bila mulai dari awal). */
  show(s: SqlStage | null, prev: SqlStage | null) {
    this.wake();
    if (!s) { this.clear(false); this.cols = []; this.rebuildHeader(); this.setPipe(null, "Tekan Putar untuk menjalankan query"); return; }
    const fresh = !prev || ["from", "join", "before", "create", "drop", "error"].includes(s.k) || (s.k === "result" && !s.rows.some((r) => this.tiles.has(r.id)));
    if (fresh) this.clear(true);
    const ws = s.cols.map((c, k) => Math.max(3, Math.min(16, Math.max(c.length, ...s.rows.map((r) => (r.v[k] ?? "").length)))));
    if (s.cols.join("\u0001") !== this.cols.join("\u0001") || ws.join() !== this.weights.join()) { this.cols = s.cols; this.weights = ws; this.rebuildHeader(); }
    // label besar
    const lbl: Record<string, string> = {
      from: `FROM ${s.t}`, join: "JOIN", where: "WHERE", group: "GROUP BY", agg: "Agregat", having: "HAVING", select: "SELECT kolom",
      distinct: "DISTINCT", order: "ORDER BY", limit: "LIMIT", result: "Hasil", before: `Tabel ${s.t}`, write: `Tabel ${s.t} diubah`,
      create: `Tabel ${s.t}`, drop: `DROP ${s.t}`, tx: s.tx ?? "Transaksi", note: "Perintah", error: "Error",
    };
    this.setPipe(s.k, s.more ? `${lbl[s.k]} (+${s.more} baris)` : lbl[s.k], s.k === "error" || s.k === "drop" ? "err" : s.k === "tx" ? "tx" : "ok");
    // baris yang hilang
    const want = new Set(s.rows.map((r) => r.id));
    const drop = new Set(s.drop ?? []);
    const merging = new Map<string, string>(); // id sumber -> id tujuan
    for (const r of s.rows) for (const x of r.src ?? []) merging.set(x, r.id);
    s.rows.forEach((r, i) => this.place(r, i, s, merging));
    for (const [id, t] of [...this.tiles]) {
      if (want.has(id)) continue;
      if (merging.has(id)) {
        const to = s.rows.findIndex((r) => r.id === merging.get(id));
        t.dying = true; this.tiles.delete(id);
        this.tween(t.g, "position", this.rowPos(to).add(new THREE.Vector3(0, 0.4, 0)), 520, () => this.tween(t.g, "scale", new THREE.Vector3(1, 0.01, 0.01), 200, () => { this.scene.remove(t.g); this.disposeObj(t.g); }));
      } else this.kill(t, id, drop.has(id));
    }
  }

  private place(r: SqlRow, i: number, s: SqlStage, merging: Map<string, string>) {
    const hl = s.hl?.includes(r.id) ? "#ffe28a" : s.k === "tx" && s.tx === "ROLLBACK" ? "#bcd3ff" : undefined;
    const g = s.k === "group" || s.k === "agg" || s.k === "having" ? r.g : undefined;
    let t = this.tiles.get(r.id);
    const pos = this.rowPos(i);
    if (t) {
      this.paint(t, r.v, false, g, hl);
      this.tween(t.g, "position", pos, 420 + Math.min(i, 12) * 20);
      return;
    }
    t = this.makeTile(r.id, r.v, false, g);
    if (hl) this.paint(t, r.v, false, g, hl);
    this.tiles.set(r.id, t);
    this.scene.add(t.g);
    const delay = Math.min(i, 14) * 35;
    if (r.src?.length || merging.size) {
      // baris ringkasan muncul setelah sumber-sumbernya meleleh ke dalamnya
      t.g.position.copy(pos); t.g.scale.set(1, 0.01, 0.01);
      this.tween(t.g, "scale", new THREE.Vector3(1, 1, 1), 650);
    } else if (s.k === "join") {
      t.g.position.copy(pos).add(new THREE.Vector3(i % 2 ? this.W + 4 : -this.W - 4, 0, 0));
      this.tween(t.g, "position", pos, 520 + delay);
    } else {
      const from = s.k === "from" || s.k === "before" ? this.shelf.position.clone().add(new THREE.Vector3(0, 2.2, 0)) : pos.clone().add(new THREE.Vector3(0, 3.5, 0));
      t.g.position.copy(from);
      t.g.scale.set(0.3, 1, 0.3);
      this.tween(t.g, "position", pos, 520 + delay);
      this.tween(t.g, "scale", new THREE.Vector3(1, 1, 1), 520 + delay);
    }
  }
}

export { webglOk } from "./base";
