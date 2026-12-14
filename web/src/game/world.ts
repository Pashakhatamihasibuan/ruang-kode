/* Dunia 3D pelajaran Python: rak memori, layar, gerbang keputusan, ban berjalan, mesin fungsi, dan robot Kodi.
   Semua model dibuat dari bentuk sederhana (tanpa aset luar) agar ringan dan sesuai gaya Ruang Kode. */
import * as THREE from "three";
import { fmt, frac, pickBoard, range } from "./board";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Stations, Step, Val } from "./types";

type Theme = "light" | "dark";
const PAL = {
  light: { ground: 0xf3eee3, plate: 0xebe4d5, edge: 0x121212, ink: "#121212", paper: "#fffcf5", screen: "#121212", screenInk: "#f5f0e6" },
  dark: { ground: 0x1e1e1e, plate: 0x2a2a2a, edge: 0xf5f0e6, ink: "#f5f0e6", paper: "#252525", screen: "#0e0e0e", screenInk: "#7fe0ac" },
};
const TYPE_COLOR: Record<string, number> = {
  int: 0x1d4fc4, float: 0x6e93e8, str: 0xd8301f, bool: 0xf5c400, NoneType: 0x9a948a,
  list: 0xfffcf5, tuple: 0xe8dcc0, dict: 0xcfe6d5, set: 0xf7c0b5, function: 0x2b2b2b, type: 0x7a7468, obj: 0x1d4fc4, deque: 0xfffcf5,
  // JavaScript / TypeScript
  number: 0x1d4fc4, bigint: 0x14306e, string: 0xd8301f, boolean: 0xf5c400, undefined: 0x9a948a, null: 0x7a7468, symbol: 0xe8dcc0,
  array: 0xfffcf5, object: 0xcfe6d5, Map: 0xcfe6d5, Set: 0xf7c0b5, Promise: 0xc9b3f5, Error: 0xff9a90, class: 0x7a7468, Date: 0xe8dcc0,
  // Java
  long: 0x14306e, short: 0x1d4fc4, byte: 0x1d4fc4, double: 0x6e93e8, char: 0xe76f00, String: 0xd8301f, StringBuilder: 0xb0281a,
  Integer: 0x1d4fc4, Long: 0x14306e, Double: 0x6e93e8, Character: 0xe76f00, Boolean: 0xf5c400,
  "int[]": 0xfffcf5, "long[]": 0xfffcf5, "double[]": 0xfffcf5, "char[]": 0xfffcf5, "String[]": 0xfffcf5, "boolean[]": 0xfffcf5,
  ArrayList: 0xfffcf5, LinkedList: 0xfffcf5, List: 0xfffcf5, ArrayDeque: 0xfffcf5, PriorityQueue: 0xfffcf5,
  HashMap: 0xcfe6d5, TreeMap: 0xcfe6d5, LinkedHashMap: 0xcfe6d5, HashSet: 0xf7c0b5, TreeSet: 0xf7c0b5, LinkedHashSet: 0xf7c0b5,
  Optional: 0xc9b3f5,
  // Kotlin
  Int: 0x7f52ff, Float: 0x6e93e8, Char: 0xe76f00, MutableList: 0xfffcf5, MutableMap: 0xcfe6d5, MutableSet: 0xf7c0b5,
  IntArray: 0xfffcf5, DoubleArray: 0xfffcf5, LongArray: 0xfffcf5, BooleanArray: 0xfffcf5, CharArray: 0xfffcf5, "Array<String>": 0xfffcf5, Pair: 0xe8dcc0,
};
const LIGHT = ["MutableList", "MutableMap", "MutableSet", "IntArray", "DoubleArray", "LongArray", "BooleanArray", "CharArray", "Array<String>", "Pair", "boolean[]", "int[]", "long[]", "double[]", "char[]", "String[]", "ArrayList", "LinkedList", "List", "ArrayDeque", "PriorityQueue", "HashMap", "TreeMap", "LinkedHashMap", "HashSet", "TreeSet", "LinkedHashSet", "Optional", "Boolean", "bool", "list", "tuple", "dict", "set", "obj", "deque", "boolean", "array", "object", "Map", "Set", "Promise", "Error", "undefined", "symbol", "Date"];
const INDEXED = ["list", "tuple", "deque", "array"];
type Kind = "py" | "js" | "dsa" | "data" | "java" | "kotlin";
const call = (f: string) => (f.includes(" ") ? f : `${f}()`);
interface Chip { key: string; g: THREE.Group; set: (t: string) => void }
const RED = 0xd8301f, BLUE = 0x1d4fc4, YELLOW = 0xf5c400, GREEN = 0x2f9e5b;

interface Tween { o: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number; prop: "position" | "scale"; done?: () => void }
interface Crate { g: THREE.Group; mat: THREE.MeshLambertMaterial; tex: THREE.CanvasTexture; cv: HTMLCanvasElement; val: string; type: string }

function canvasTex(w: number, h: number) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { cv, tex, ctx: cv.getContext("2d")! };
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, weight = 700, mono = false) {
  let s = size;
  const fam = mono ? "ui-monospace, Menlo, Consolas, monospace" : "Jost, system-ui, sans-serif";
  do { ctx.font = `${weight} ${s}px ${fam}`; s -= 2; } while (ctx.measureText(text).width > max && s > 12);
  return ctx.font;
}

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private theme: Theme;
  private tweens: Tween[] = [];
  /** Render hanya saat ada yang bergerak, supaya CPU dan baterai tidak terkuras. */
  private activeUntil = 0;
  private wake(ms = 1600) { this.activeUntil = Math.max(this.activeUntil, performance.now() + ms); }
  private disposed = false;
  private running = false;
  private last = performance.now();
  private delta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; return d; }
  private edgeMat: THREE.LineBasicMaterial;
  private groundMat: THREE.MeshLambertMaterial;
  private plateMat: THREE.MeshLambertMaterial;
  private crates = new Map<string, Crate>();
  private locals = new Map<string, Crate>();
  private signs: { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; cv: HTMLCanvasElement; text: string }[] = [];
  private screen!: { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; cv: HTMLCanvasElement };
  private gate!: THREE.Group; private lamp!: THREE.Mesh; private gateLabel!: ReturnType<World["sign"]>; private ball!: THREE.Mesh;
  private belt!: THREE.Group; private beltTex!: THREE.CanvasTexture; private beltLabel!: ReturnType<World["sign"]>; private tokens: THREE.Group[] = [];
  private machine!: THREE.Group; private machineBody!: THREE.Mesh; private machineLabel!: ReturnType<World["sign"]>; private retToken: THREE.Group | null = null;
  private bot!: THREE.Group; private botTarget = new THREE.Vector3();
  private alarm!: THREE.Mesh;
  private spin = 0;
  private stations: Stations = { gate: true, belt: true, machine: true };
  private ro: ResizeObserver;
  private motion = true;
  private fit = { cx: new THREE.Vector3(0, 0.6, 0), w: 18, h: 10 };
  private statics: THREE.Object3D[] = [];

  private kind: Kind;
  private loop!: THREE.Group; private ring!: THREE.Mesh;
  /** DSA: papan data berisi batang untuk list angka */
  private board?: { g: THREE.Group; bars: { pivot: THREE.Group; mat: THREE.MeshLambertMaterial }[]; strip: { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture }; label: ReturnType<World["sign"]>; name?: string };
  private chips: Record<"st" | "api" | "mac" | "mic", Chip[]> = { st: [], api: [], mac: [], mic: [] };

  constructor(private canvas: HTMLCanvasElement, theme: Theme, kind: Kind = "py") {
    this.theme = theme;
    this.kind = kind;
    this.motion = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 200);
    this.camera.position.set(14, 13, 16);
    this.camera.lookAt(0, 0.6, 0);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.addEventListener("change", () => this.wake(600));
    this.controls.enablePan = false;
    this.controls.minZoom = 0.6;
    this.controls.maxZoom = 2.4;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minPolarAngle = Math.PI * 0.12;
    this.controls.target.set(0, 0.6, 0);

    const p = PAL[theme];
    this.edgeMat = new THREE.LineBasicMaterial({ color: p.edge });
    this.groundMat = new THREE.MeshLambertMaterial({ color: p.ground });
    this.plateMat = new THREE.MeshLambertMaterial({ color: p.plate });
    this.scene.background = new THREE.Color(p.ground);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(6, 14, 9);
    this.scene.add(sun);

    this.build();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  /* ---------- pembangun bentuk ---------- */
  private box(w: number, h: number, d: number, color: number | THREE.Material | THREE.Material[], edges = true) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = typeof color === "number" ? new THREE.MeshLambertMaterial({ color }) : color;
    const m = new THREE.Mesh(geo, mat);
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.edgeMat));
    return m;
  }

  private sign(text: string, w = 2.6, h = 0.7, bg?: string) {
    const { cv, tex, ctx } = canvasTex(512, Math.round(512 * h / w));
    const s = { tex, ctx, cv, text: "", bg };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    const api = {
      mesh,
      set: (t: string, color?: string) => {
        if (t === s.text && !color) return;
        s.text = t;
        const P = PAL[this.theme];
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = color ?? bg ?? P.paper;
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 10; ctx.strokeRect(5, 5, cv.width - 10, cv.height - 10);
        ctx.fillStyle = color && color !== P.paper ? "#ffffff" : P.ink;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = fitText(ctx, t, cv.width - 40, cv.height * 0.55, 700, /[=<>()"']/.test(t));
        ctx.fillText(t, cv.width / 2, cv.height / 2 + 2);
        tex.needsUpdate = true;
      },
    };
    this.signs.push(s);
    api.set(text);
    return api;
  }

  private ground() {
    const base = this.box(17, 0.5, 12.5, this.groundMat);
    base.position.y = -0.25;
    this.scene.add(base);
  }

  private build() {
    this.ground();
    // rak memori
    const shelf = this.box(6.2, 0.3, 4, this.plateMat);
    shelf.position.set(-4.9, 0.15, -3.6);
    this.scene.add(shelf);
    this.statics.push(shelf);
    const ms = this.sign("MEMORI · variabel", 3.6, 0.6);
    ms.mesh.position.set(-4.9, 0.32, -1.45); ms.mesh.rotation.x = -Math.PI / 2.6;
    this.scene.add(ms.mesh);

    // layar keluaran
    const stand = this.box(0.4, 1.4, 0.4, 0x2b2b2b);
    stand.position.set(3.9, 0.7, -4.6);
    const mon = this.box(5.4, 3.4, 0.35, 0x2b2b2b);
    mon.position.set(3.9, 3, -4.6);
    const { cv, tex, ctx } = canvasTex(1024, 594);
    this.screen = { cv, tex, ctx };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.95), new THREE.MeshBasicMaterial({ map: tex }));
    scr.position.set(3.9, 3, -4.41);
    const sl = this.sign(this.kind === "js" ? "KONSOL · console.log" : this.kind === "kotlin" ? "KONSOL · println" : this.kind === "java" ? "KONSOL · System.out" : "LAYAR · keluaran", 3, 0.55);
    sl.mesh.position.set(3.9, 0.04, -3.6); sl.mesh.rotation.x = -Math.PI / 2;
    this.scene.add(stand, mon, scr, sl.mesh);
    this.statics.push(mon, stand);
    this.drawScreen("", null);

    // gerbang keputusan
    this.gate = new THREE.Group();
    const GC = this.kind === "js" ? BLUE : this.kind === "java" ? 0x14306e : this.kind === "kotlin" ? 0x7f52ff : RED;
    const pl = this.box(0.5, 2.6, 0.5, GC), pr = this.box(0.5, 2.6, 0.5, GC), top = this.box(3.4, 0.5, 0.6, GC);
    pl.position.set(-1.45, 1.3, 0); pr.position.set(1.45, 1.3, 0); top.position.set(0, 2.85, 0);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshLambertMaterial({ color: 0x9a948a, emissive: 0x000000 }));
    this.lamp.position.set(0, 3.55, 0);
    this.gateLabel = this.sign("if kondisi", 3.4, 0.62);
    this.gateLabel.mesh.position.set(0, 2.85, 0.31);
    const tT = this.box(1.6, 0.08, 2, GREEN), tF = this.box(1.6, 0.08, 2, 0x9a948a);
    tT.position.set(-0.85, 0.04, 2.1); tF.position.set(0.85, 0.04, 2.1);
    const lc = this.kind === "js" || this.kind === "java" || this.kind === "kotlin";
    const lT = this.sign(lc ? "true" : "True", 1.4, 0.5, "#2f9e5b"), lF = this.sign(lc ? "false" : "False", 1.4, 0.5, "#7a7468");
    lT.mesh.rotation.x = lF.mesh.rotation.x = -Math.PI / 2;
    lT.mesh.position.set(-0.85, 0.1, 2.6); lF.mesh.position.set(0.85, 0.1, 2.6);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshLambertMaterial({ color: YELLOW }));
    this.ball.position.set(0, 0.3, -1.2);
    this.gate.add(pl, pr, top, this.lamp, this.gateLabel.mesh, tT, tF, lT.mesh, lF.mesh, this.ball);
    this.gate.position.set(-4.6, 0, 1.8);
    this.scene.add(this.gate);

    // ban berjalan
    this.belt = new THREE.Group();
    const bt = canvasTex(512, 64);
    bt.ctx.fillStyle = "#2b2b2b"; bt.ctx.fillRect(0, 0, 512, 64);
    bt.ctx.fillStyle = "#f5c400";
    for (let i = 0; i < 8; i++) bt.ctx.fillRect(i * 64 + 4, 6, 26, 52);
    bt.tex.wrapS = THREE.RepeatWrapping; bt.tex.repeat.set(3, 1);
    this.beltTex = bt.tex;
    const topMat = new THREE.MeshLambertMaterial({ map: bt.tex });
    const side = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });
    const beltBox = this.box(6.4, 0.5, 1.5, [side, side, topMat, side, side, side]);
    beltBox.position.set(0, 0.55, 0);
    const legs = [-2.8, 2.8].map((x) => { const l = this.box(0.35, 0.3, 1.3, 0x2b2b2b); l.position.set(x, 0.15, 0); return l; });
    this.beltLabel = this.sign("PERULANGAN · putaran 0", 4.2, 0.62);
    this.beltLabel.mesh.position.set(0, 0.06, 1.35); this.beltLabel.mesh.rotation.x = -Math.PI / 2;
    this.belt.add(beltBox, ...legs, this.beltLabel.mesh);
    this.belt.position.set(3.9, 0, 2.6);
    this.scene.add(this.belt);

    // mesin fungsi
    this.machine = new THREE.Group();
    this.machineBody = this.box(2.6, 2, 2, this.kind === "js" ? YELLOW : this.kind === "java" ? 0xe76f00 : this.kind === "kotlin" ? 0xe44857 : this.kind === "dsa" ? 0x6a3fb5 : this.kind === "data" ? 0x2f7d5b : BLUE);
    this.machineBody.position.set(0, 1, 0);
    const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.45, 0.9, 4, 1, true), new THREE.MeshLambertMaterial({ color: this.kind === "js" ? 0x2b2b2b : YELLOW, side: THREE.DoubleSide }));
    hop.rotation.y = Math.PI / 4; hop.position.set(0, 2.45, 0);
    hop.add(new THREE.LineSegments(new THREE.EdgesGeometry(hop.geometry), this.edgeMat));
    const chute = this.box(1, 0.5, 0.9, 0x2b2b2b); chute.position.set(0, 0.3, 1.3);
    this.machineLabel = this.sign(this.kind === "java" ? "METHOD" : this.kind === "kotlin" ? "FUN" : "FUNGSI", 2.4, 0.6);
    this.machineLabel.mesh.position.set(0, 1.25, 1.01);
    const tray = this.box(3.6, 0.16, 1.8, this.plateMat); tray.position.set(3.4, 0.08, 0.2);
    const trayLabel = this.sign("lokal", 1.4, 0.42); trayLabel.mesh.rotation.x = -Math.PI / 2; trayLabel.mesh.position.set(3.4, 0.18, 1.3);
    this.machine.add(this.machineBody, hop, chute, this.machineLabel.mesh, tray, trayLabel.mesh);
    this.machine.position.set(-0.9, 0, -1.3);
    this.scene.add(this.machine);

    // alarm error
    this.alarm = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 16), new THREE.MeshLambertMaterial({ color: RED, emissive: 0x000000 }));
    this.alarm.position.set(6.3, 5.1, -4.6);
    this.scene.add(this.alarm);

    if (this.kind === "js") { this.buildJeka(); this.buildLoop(); return; }
    if (this.kind === "dsa" || this.kind === "data" || this.kind === "java" || this.kind === "kotlin") this.buildBoard();
    // robot Kodi
    this.bot = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1, 20), new THREE.MeshLambertMaterial({ color: YELLOW }));
    body.position.y = 0.6;
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 30), this.edgeMat));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshLambertMaterial({ color: 0xfffcf5 }));
    head.position.y = 1.45;
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x121212 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeM), e2 = e1.clone();
    e1.position.set(-0.15, 1.5, 0.36); e2.position.set(0.15, 1.5, 0.36);
    const ant = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshLambertMaterial({ color: RED }));
    ant.position.y = 1.98;
    this.bot.add(body, head, e1, e2, ant);
    this.bot.position.set(0, 0, 1.6);
    this.botTarget.copy(this.bot.position);
    this.scene.add(this.bot);
  }

  /** Robot Jeka (dunia JavaScript): badan kotak kuning, kepala layar hitam, topi koki dapur event loop. */
  private buildJeka() {
    this.bot = new THREE.Group();
    const body = this.box(0.95, 0.95, 0.7, YELLOW); body.position.y = 0.6;
    const head = new THREE.Group();
    const face = this.box(0.85, 0.6, 0.6, 0x1d1d1d);
    const eyeM = new THREE.MeshBasicMaterial({ color: YELLOW });
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.04), eyeM), e2 = e1.clone();
    e1.position.set(-0.17, 0.04, 0.31); e2.position.set(0.17, 0.04, 0.31);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.45, 18), new THREE.MeshLambertMaterial({ color: 0xfffcf5 }));
    hat.position.y = 0.52; hat.add(new THREE.LineSegments(new THREE.EdgesGeometry(hat.geometry, 30), this.edgeMat));
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 10), new THREE.MeshLambertMaterial({ color: 0xfffcf5 }));
    puff.position.y = 0.8;
    head.add(face, e1, e2, hat, puff);
    head.position.y = 1.4;
    this.bot.add(body, head);
    this.bot.position.set(0, 0, 1.6);
    this.botTarget.copy(this.bot.position);
    this.scene.add(this.bot);
  }

  /** Dapur event loop: call stack, Web API, antrean macrotask dan microtask. */
  private buildLoop() {
    this.loop = new THREE.Group();
    const base = this.box(17, 0.5, 6.6, this.groundMat); base.position.set(0, -0.25, 0);
    const pad = this.box(2.8, 0.2, 2, 0x2b2b2b); pad.position.set(-6, 0.1, -0.4);
    const oven = this.box(3.8, 0.9, 3, 0x2b2b2b); oven.position.set(-2.1, 0.45, -0.4);
    const mac = this.box(8, 0.24, 1.3, 0x2b2b2b); mac.position.set(4.3, 0.12, -1.5);
    const mic = this.box(8, 0.24, 1.3, YELLOW); mic.position.set(4.3, 0.12, 1.3);
    const sgn = (t: string, x: number, z: number, w = 3.4) => { const a = this.sign(t, w, 0.55); a.mesh.rotation.x = -Math.PI / 2; a.mesh.position.set(x, 0.03, z); return a.mesh; };
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 10, 32), new THREE.MeshLambertMaterial({ color: BLUE }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(0.9, 0.3, -0.1);
    this.loop.add(base, pad, oven, mac, mic, this.ring, sgn("event loop", 0.9, 1.0, 1.9),
      sgn("CALL STACK", -6, 1.4, 2.8), sgn("WEB API · timer", -2.1, 1.75, 3.4),
      sgn("ANTREAN MACROTASK", 4.3, -0.4, 4.2), sgn("ANTREAN MICROTASK · didahulukan", 4.3, 2.45, 5.4));
    this.loop.position.set(0, 0, 9.6);
    this.loop.visible = false;
    this.scene.add(this.loop);
  }

  /** Lab algoritma: papan batang di depan pabrik. Tinggi batang = nilai, kuning = baru berubah, biru = ditunjuk penunjuk indeks. */
  private buildBoard() {
    const g = new THREE.Group();
    const base = this.box(17, 0.5, 5.6, this.groundMat); base.position.set(0, -0.25, 0);
    const deck = this.box(15.6, 0.16, 4.4, 0x1f3b45); deck.position.set(0, 0.08, 0);
    g.add(base, deck);
    const bars: { pivot: THREE.Group; mat: THREE.MeshLambertMaterial }[] = [];
    for (let i = 0; i < 9; i++) {
      const mat = new THREE.MeshLambertMaterial({ color: 0x3fb6a8 });
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const m = new THREE.Mesh(geo, mat);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.edgeMat));
      m.position.y = 0.5;
      const pivot = new THREE.Group();
      pivot.add(m);
      pivot.position.set(-6.4 + i * 1.6, 0.16, -0.9);
      pivot.scale.set(1.1, 0.01, 1.1);
      pivot.visible = false;
      g.add(pivot);
      bars.push({ pivot, mat });
    }
    const { cv, tex, ctx } = canvasTex(1536, 256);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 2.53), new THREE.MeshBasicMaterial({ map: tex }));
    strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.17, 1.0);
    const label = this.sign("PAPAN DATA", 4.6, 0.6);
    label.mesh.rotation.x = -Math.PI / 2; label.mesh.position.set(-5.2, 0.18, -2.45);
    g.add(strip, label.mesh);
    g.position.set(0, 0, 9.4);
    g.visible = false;
    this.scene.add(g);
    this.board = { g, bars, strip: { cv, ctx, tex }, label };
    this.drawBoard(null, null);
  }

  private drawBoard(s: Step | null, prev: Step | null) {
    const B = this.board;
    if (!B) return;
    const b = pickBoard(s, prev, B.name);
    B.name = b?.name;
    const head = this.kind === "java" ? "PAPAN ARRAY" : this.kind === "kotlin" ? "PAPAN LIST" : "PAPAN DATA";
    B.label.set(b ? `${head} · ${b.name}${b.n > b.vals.length ? ` (${b.vals.length} dari ${b.n})` : ""}` : this.kind === "java" ? "PAPAN ARRAY · belum ada array angka" : this.kind === "kotlin" ? "PAPAN LIST · belum ada list angka" : "PAPAN DATA · belum ada list angka");
    const vals = b?.vals ?? [];
    const rg = range(vals);
    const ptrAt = new Map<number, string[]>();
    for (const [k, i] of b?.ptrs ?? []) ptrAt.set(i, [...(ptrAt.get(i) ?? []), k]);
    B.bars.forEach((bar, i) => {
      if (i >= vals.length) { bar.pivot.visible = false; return; }
      bar.pivot.visible = true;
      bar.pivot.position.x = -6.4 + (i + (9 - vals.length) / 2) * 1.6;
      const h = 0.25 + 3.4 * frac(vals[i], rg);
      bar.mat.color.setHex(b!.changed.includes(i) ? YELLOW : ptrAt.has(i) ? 0x5b8def : 0x3fb6a8);
      this.tween(bar.pivot, "scale", new THREE.Vector3(1.1, h, 1.1), 320);
    });
    const { cv, ctx, tex } = B.strip;
    const P = PAL[this.theme];
    ctx.fillStyle = P.paper; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cv.width - 8, cv.height - 8);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const cw = cv.width / 9.5, off = (9 - vals.length) / 2;
    vals.forEach((v, i) => {
      const x = (1.2 + (i + off) * 1.6) * (cv.width / 15.2);
      ctx.fillStyle = P.ink;
      const t = fmt(v);
      ctx.font = fitText(ctx, t, cw - 18, 64, 800, true);
      ctx.fillText(t, x, 52);
      ctx.fillStyle = this.theme === "dark" ? "#a59f93" : "#6b655a"; ctx.font = "600 36px ui-monospace, Menlo, monospace";
      ctx.fillText(`[${i}]`, x, 116);
      const pt = ptrAt.get(i);
      if (pt) { ctx.fillStyle = "#1d4fc4"; ctx.font = fitText(ctx, "▲ " + pt.join(","), cw - 8, 44, 800, true); ctx.fillText("▲ " + pt.join(","), x, 190); }
    });
    if (!vals.length) { ctx.fillStyle = P.ink; ctx.font = "600 52px Jost, system-ui, sans-serif"; ctx.fillText(this.kind === "java" ? "Array angka akan tampil di sini sebagai batang" : this.kind === "kotlin" ? "List angka akan tampil di sini sebagai batang" : "List angka akan tampil di sini sebagai batang", cv.width / 2, cv.height / 2); }
    tex.needsUpdate = true;
  }

  private chip(text: string, color: number, w: number): Chip {
    const g = new THREE.Group();
    const m = this.box(w, 0.42, 0.8, color); m.position.y = 0.21;
    const lab = this.sign(text, w + 0.3, 0.5);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: (lab.mesh.material as THREE.MeshBasicMaterial).map, depthTest: false }));
    lab.mesh.geometry.dispose();
    sp.scale.set(w + 0.3, 0.5, 1);
    sp.position.set(0, 0.55, 0.3);
    sp.renderOrder = 6;
    g.add(m, sp);
    return { key: text, g, set: (t) => lab.set(t) };
  }

  private syncZone(zone: "st" | "api" | "mac" | "mic", items: { key: string; text: string }[], pos: (i: number) => THREE.Vector3, color: number, w: number, from?: THREE.Vector3) {
    const old = this.chips[zone];
    const used = new Set<Chip>();
    const next: Chip[] = [];
    items.forEach((it, i) => {
      let c = old.find((x) => x.key === it.key && !used.has(x));
      const p = pos(i).add(this.loop.position);
      if (!c) {
        c = this.chip(it.text, color, w);
        c.key = it.key;
        c.g.position.copy(from ? from.clone().add(this.loop.position) : p.clone().add(new THREE.Vector3(0, 2.5, 0)));
        this.scene.add(c.g);
      }
      c.set(it.text);
      used.add(c);
      this.tween(c.g, "position", p, 420);
      next.push(c);
    });
    for (const c of old) if (!used.has(c)) { this.scene.remove(c.g); this.disposeObj(c.g); }
    this.chips[zone] = next;
  }

  private syncLoop(q: NonNullable<Step["q"]> | null) {
    if (!this.loop?.visible) return;
    const z = q ?? { st: [], api: [], mac: [], mic: [], t: 0 };
    this.syncZone("st", z.st.map((x, i) => ({ key: `${i}:${x}`, text: x })), (i) => new THREE.Vector3(-6, 0.22 + i * 0.5, -0.4), 0x6e93e8, 2.6);
    this.syncZone("api", z.api.map(([a, ms]) => ({ key: a, text: ms == null ? `${a.split(" · ")[0]} · menunggu` : `${a.split(" · ")[0]} · ${ms} ms lagi` })), (i) => new THREE.Vector3(-3.0 + (i % 2) * 1.85, 0.92, -1.35 + Math.floor(i / 2) * 0.95), 0xf5f0e6, 1.8);
    this.syncZone("mac", z.mac.map((a) => ({ key: a, text: a.split(" · ")[0] })), (i) => new THREE.Vector3(1.1 + i * 1.85, 0.26, -1.5), 0xfffcf5, 1.8, new THREE.Vector3(-2.1, 1, -0.4));
    this.syncZone("mic", z.mic.map((a) => ({ key: a, text: a })), (i) => new THREE.Vector3(1.1 + i * 1.85, 0.26, 1.3), 0xfffcf5, 1.8);
  }

  /* ---------- stasiun ---------- */
  setStations(s: Stations) {
    this.stations = s;
    this.gate.visible = s.gate;
    this.belt.visible = s.belt;
    this.machine.visible = s.machine;
    if (this.loop) this.loop.visible = !!s.loop;
    if (this.board) this.board.g.visible = !!s.board;
    this.frameAll();
  }

  /** Arahkan kamera ke stasiun yang terlihat agar panggung memenuhi kanvas. */
  private frameAll() {
    const box = new THREE.Box3();
    for (const o of [...this.statics, this.gate, this.belt, this.machine, ...(this.loop ? [this.loop] : []), ...(this.board ? [this.board.g] : [])]) if (o.visible) box.expandByObject(o);
    box.expandByPoint(new THREE.Vector3(0, 0, 2.2)); // tempat Kodi menunggu
    const dir = new THREE.Vector3(14, 13, 16).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(right).normalize();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const x = c.dot(right), y = c.dot(up);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const center = box.getCenter(new THREE.Vector3());
    // geser pusat ke tengah proyeksi
    const cx = (minX + maxX) / 2 - center.dot(right), cy = (minY + maxY) / 2 - center.dot(up);
    center.add(right.clone().multiplyScalar(cx)).add(up.clone().multiplyScalar(cy));
    this.fit = { cx: center, w: (maxX - minX) * 1.08, h: (maxY - minY) * 1.12 };
    this.resetView();
    this.resize();
  }

  private drawScreen(text: string, err: [string, string] | null) {
    const { ctx, cv, tex } = this.screen;
    const P = PAL[this.theme];
    ctx.fillStyle = err ? "#3a0f0b" : P.screen;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.font = "700 112px ui-monospace, Menlo, Consolas, monospace";
    ctx.textBaseline = "top"; ctx.textAlign = "left";
    const lines = text.replace(/\n$/, "").split("\n");
    const rows = err ? [...lines.slice(-1), `${err[0]}:`, err[1]] : lines.slice(-4);
    rows.slice(-4).forEach((ln, i) => {
      ctx.fillStyle = err && i >= rows.length - 2 ? "#ff9a90" : P.screenInk;
      let s = ln;
      while (ctx.measureText(s).width > cv.width - 50 && s.length > 4) s = s.slice(0, -2);
      ctx.fillText(s === ln ? s : s + "…", 40, 34 + i * 136);
    });
    if (!text && !err) { ctx.fillStyle = "#7a7468"; ctx.fillText("> _", 34, 30); }
    tex.needsUpdate = true;
  }

  private makeCrate(name: string, val: Val, small = false): Crate {
    const s = small ? 1 : 1.25;
    const { cv, tex, ctx } = canvasTex(384, 384);
    const mat = new THREE.MeshLambertMaterial({ color: TYPE_COLOR[val[1]] ?? 0xfffcf5 });
    const face = new THREE.MeshLambertMaterial({ map: tex });
    const mesh = this.box(s, s, s, [mat, mat, mat, mat, face, mat]);
    mesh.position.y = s / 2;
    const g = new THREE.Group();
    g.add(mesh);
    const tag = this.sign(name, 1.6, 0.5);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: (tag.mesh.material as THREE.MeshBasicMaterial).map, depthTest: false }));
    tag.mesh.geometry.dispose();
    (tag.mesh.material as THREE.Material).dispose();
    sp.scale.set(1.9, 0.6, 1);
    sp.position.set(0, s + 0.45, 0);
    sp.renderOrder = 5;
    g.add(sp);
    const c: Crate = { g, mat, tex, cv, val: "", type: "" };
    void ctx;
    this.paintCrate(c, val);
    return c;
  }

  private paintCrate(c: Crate, val: Val) {
    c.val = val[0] + JSON.stringify(val[2] ?? ""); c.type = val[1];
    c.mat.color.setHex(TYPE_COLOR[val[1]] ?? 0xfffcf5);
    const ctx = c.cv.getContext("2d")!;
    const S = c.cv.width;
    const x = val[2];
    const light = LIGHT.includes(val[1]) || !(val[1] in TYPE_COLOR);
    ctx.fillStyle = val[1] === "obj" ? "#fffcf5" : "#" + (TYPE_COLOR[val[1]] ?? 0xfffcf5).toString(16).padStart(6, "0");
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = light ? "#121212" : "#ffffff";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (x?.df) {
      // tabel DataFrame: kepala kolom kuning, maksimal 5 baris
      const d = x.df, nc = Math.max(d.cols.length, 1), nr = Math.min(d.rows.length, 5);
      const cw = (S - 40) / nc, rh = (S - 110) / 6;
      ctx.fillStyle = "#fffcf5"; ctx.fillRect(14, 14, S - 28, S - 28);
      d.cols.forEach((c, j) => {
        ctx.fillStyle = "#f5c400"; ctx.fillRect(20 + j * cw, 20, cw - 2, rh);
        ctx.fillStyle = "#121212"; ctx.font = fitText(ctx, c, cw - 10, rh * 0.55, 800, true); ctx.fillText(c, 20 + j * cw + cw / 2, 20 + rh / 2);
      });
      for (let r = 0; r < nr; r++) d.rows[r].forEach((v, j) => {
        const y = 20 + (r + 1) * rh;
        ctx.fillStyle = "#121212"; ctx.font = fitText(ctx, v, cw - 10, rh * 0.5, 600, true); ctx.fillText(v, 20 + j * cw + cw / 2, y + rh / 2);
        ctx.strokeStyle = "#d8d0c0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, y + rh); ctx.lineTo(S - 20, y + rh); ctx.stroke();
      });
      ctx.fillStyle = "#121212"; ctx.font = "600 36px Jost, system-ui, sans-serif";
      ctx.fillText(`${d.nr} baris × ${d.nc} kolom`, S / 2, S - 40);
    } else if (x?.items) {
      // rak list: sel bernomor indeks
      const n = x.items.length, cols = n <= 4 ? 2 : 3, rows = Math.max(1, Math.ceil(n / cols));
      const cw = (S - 40) / cols, ch = (S - 96) / Math.max(rows, 2);
      x.items.forEach(([v], i) => {
        const cx = 20 + (i % cols) * cw, cy = 20 + Math.floor(i / cols) * ch;
        ctx.fillStyle = "#fffcf5"; ctx.fillRect(cx + 4, cy + 4, cw - 8, ch - 8);
        ctx.strokeStyle = "#121212"; ctx.lineWidth = 3; ctx.strokeRect(cx + 4, cy + 4, cw - 8, ch - 8);
        ctx.fillStyle = "#6b655a"; ctx.font = "600 22px ui-monospace, Menlo, monospace"; ctx.textAlign = "left";
        if (INDEXED.includes(val[1])) ctx.fillText(String(i), cx + 12, cy + 22);
        ctx.fillStyle = "#121212"; ctx.textAlign = "center";
        ctx.font = fitText(ctx, v, cw - 22, Math.min(54, ch * 0.42), 700, true);
        ctx.fillText(v, cx + cw / 2, cy + ch / 2 + 6);
      });
      if (!n) { ctx.font = "700 60px ui-monospace, Menlo, monospace"; ctx.fillText(val[1] === "dict" ? "{}" : val[1] === "tuple" ? "()" : val[1] === "Set" ? "Set{}" : "[]", S / 2, S / 2 - 30); }
      ctx.fillStyle = "#121212"; ctx.font = "600 38px Jost, system-ui, sans-serif";
      ctx.fillText(`${val[1]} · ${x.n ?? n} isi${(x.n ?? n) > n ? " (sebagian)" : ""}`, S / 2, S - 40);
    } else if (x?.pairs) {
      // loker dict: kunci → nilai
      const rows = Math.max(x.pairs.length, 1), rh = (S - 96) / Math.max(rows, 3);
      x.pairs.forEach(([k, v], i) => {
        const y = 20 + i * rh;
        ctx.fillStyle = "#f5c400"; ctx.fillRect(20, y + 4, S * 0.42, rh - 8);
        ctx.fillStyle = "#fffcf5"; ctx.fillRect(24 + S * 0.42, y + 4, S - 44 - S * 0.42, rh - 8);
        ctx.strokeStyle = "#121212"; ctx.lineWidth = 3; ctx.strokeRect(20, y + 4, S - 40, rh - 8);
        ctx.fillStyle = "#121212";
        ctx.font = fitText(ctx, k, S * 0.42 - 16, Math.min(44, rh * 0.5), 700, true); ctx.fillText(k, 20 + S * 0.21, y + rh / 2);
        ctx.font = fitText(ctx, v, S * 0.5 - 30, Math.min(44, rh * 0.5), 700, true); ctx.fillText(v, 24 + S * 0.42 + (S - 44 - S * 0.42) / 2, y + rh / 2);
      });
      if (!x.pairs.length) { ctx.font = "700 60px ui-monospace, Menlo, monospace"; ctx.fillText("{}", S / 2, S / 2 - 30); }
      ctx.font = "600 38px Jost, system-ui, sans-serif";
      ctx.fillText(`${val[1]} · ${x.n ?? 0} pasang`, S / 2, S - 40);
    } else if (x?.cls) {
      // objek: kartu cetak biru kelas
      ctx.fillStyle = "#1d4fc4"; ctx.fillRect(0, 0, S, 78);
      ctx.fillStyle = "#ffffff"; ctx.font = fitText(ctx, x.cls, S - 40, 50, 800); ctx.fillText(x.cls, S / 2, 42);
      const at = x.attrs ?? [], rh = (S - 110) / Math.max(at.length, 3);
      at.forEach(([k, v], i) => {
        const y = 92 + i * rh;
        ctx.fillStyle = "#6b655a"; ctx.textAlign = "left"; ctx.font = fitText(ctx, k, S * 0.38, Math.min(36, rh * 0.5), 600, true); ctx.fillText(k, 22, y + rh / 2);
        ctx.fillStyle = "#121212"; ctx.textAlign = "right"; ctx.font = fitText(ctx, v, S * 0.52, Math.min(40, rh * 0.55), 700, true); ctx.fillText(v, S - 22, y + rh / 2);
        ctx.strokeStyle = "#d8d0c0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, y + rh); ctx.lineTo(S - 18, y + rh); ctx.stroke();
      });
      ctx.textAlign = "center";
    } else {
      ctx.font = fitText(ctx, val[0], S - 36, 110, 700, true);
      ctx.fillText(val[0], S / 2, S * 0.46);
      ctx.font = "600 44px Jost, system-ui, sans-serif";
      ctx.fillText(val[1], S / 2, S * 0.83);
    }
    ctx.strokeStyle = "#121212"; ctx.lineWidth = 12; ctx.strokeRect(6, 6, S - 12, S - 12);
    c.tex.needsUpdate = true;
  }

  private slot(i: number) {
    const col = i % 4, row = Math.floor(i / 4);
    return new THREE.Vector3(-7.15 + col * 1.5, 0.3, -4.85 + row * 1.85);
  }
  private localSlot(i: number) {
    const m = this.machine.position;
    return new THREE.Vector3(m.x + 2.3 + (i % 3) * 1.1, 0.16, m.z - 0.2 + Math.floor(i / 3) * 1.1 - 0.0);
  }

  private syncCrates(map: Map<string, Crate>, vars: Record<string, Val>, slot: (i: number) => THREE.Vector3, small: boolean) {
    for (const [k, c] of map) if (!(k in vars)) { this.scene.remove(c.g); this.disposeObj(c.g); map.delete(k); }
    let i = 0;
    for (const [k, v] of Object.entries(vars)) {
      const pos = slot(i++);
      const c = map.get(k);
      if (!c) {
        const n = this.makeCrate(k, v, small);
        map.set(k, n);
        n.g.position.copy(pos).add(new THREE.Vector3(0, 4, 0));
        this.scene.add(n.g);
        this.tween(n.g, "position", pos, 450);
      } else {
        if (c.val !== v[0] + JSON.stringify(v[2] ?? "") || c.type !== v[1]) {
          this.paintCrate(c, v);
          c.g.scale.set(1.25, 1.25, 1.25);
          this.tween(c.g, "scale", new THREE.Vector3(1, 1, 1), 380);
        }
        if (!c.g.position.equals(pos)) this.tween(c.g, "position", pos, 300);
      }
    }
  }

  private token(text: string, color: number) {
    const g = new THREE.Group();
    const m = this.box(0.9, 0.5, 0.9, color);
    m.position.y = 0.25;
    const lab = this.sign(text, 1.1, 0.5);
    lab.mesh.rotation.x = -Math.PI / 2; lab.mesh.position.y = 0.52;
    g.add(m, lab.mesh);
    return g;
  }

  /* ---------- tampilkan satu langkah ---------- */
  show(s: Step | null, prev: Step | null) {
    this.wake();
    if (!s) {
      this.syncCrates(this.crates, {}, (i) => this.slot(i), false);
      this.syncCrates(this.locals, {}, (i) => this.localSlot(i), true);
      this.drawScreen("", null);
      this.setLamp(null);
      this.gateLabel.set(this.kind === "js" || this.kind === "java" || this.kind === "kotlin" ? "if (kondisi)" : "if kondisi");
      this.syncLoop(null);
      this.drawBoard(null, null);
      this.beltLabel.set("PERULANGAN · putaran 0");
      this.machineLabel.set(this.kind === "java" ? "METHOD" : this.kind === "kotlin" ? "FUN" : "FUNGSI");
      this.tokens.forEach((t) => { this.scene.remove(t); this.disposeObj(t); }); this.tokens = [];
      if (this.retToken) { this.scene.remove(this.retToken); this.disposeObj(this.retToken); this.retToken = null; }
      (this.alarm.material as THREE.MeshLambertMaterial).emissive.setHex(0x000000);
      (this.machineBody.material as THREE.MeshLambertMaterial).emissive.setHex(0x000000);
      this.botTarget.set(0, 0, 1.6);
      return;
    }
    const globals = Object.fromEntries(Object.entries(s.g).filter(([, v]) => v[1] !== "function"));
    const fns = Object.entries(s.g).filter(([, v]) => v[1] === "function").map(([k]) => k);
    this.syncCrates(this.crates, globals, (i) => this.slot(i), false);
    this.syncCrates(this.locals, s.fn ? s.l ?? {} : {}, (i) => this.localSlot(i), true);
    if (prev?.o !== s.o || s.k === "error" || !prev) this.drawScreen(s.o, s.err ?? null);
    (this.alarm.material as THREE.MeshLambertMaterial).emissive.setHex(s.k === "error" ? 0xd8301f : 0x000000);
    const mb = this.machineBody.material as THREE.MeshLambertMaterial;
    mb.emissive.setHex(s.fn ? 0x14306e : 0x000000);
    this.machineLabel.set(s.fn ? call(s.fn) : fns.length ? call(fns[fns.length - 1]) : this.kind === "java" ? "METHOD" : this.kind === "kotlin" ? "FUN" : "FUNGSI");
    if (s.q) this.syncLoop(s.q);
    if (this.board) this.drawBoard(s, prev);

    const P = this.stationPos(s);
    this.botTarget.copy(P);

    if ((s.k === "if" || s.k === "while" || s.k === "case") && s.cond != null) {
      this.gateLabel.set(this.kind === "js" || this.kind === "java" || this.kind === "kotlin" ? `${s.k} (${s.cond})` : `${s.k === "case" ? "case" : s.k} ${s.cond}`);
      this.setLamp(s.c == null ? null : !!s.c);
      const b = this.ball.position;
      b.set(0, 0.3, -1.2);
      if (s.c != null) this.tween(this.ball, "position", new THREE.Vector3(s.c ? -0.85 : 0.85, 0.3, 2.4), 600);
    }
    if (s.k === "for" || s.k === "while") {
      this.beltLabel.set(s.it ? `PERULANGAN · putaran ${s.it}` : "PERULANGAN · selesai");
      if (s.it) {
        const val = s.k === "for" ? (s.fn ? s.l : s.g)?.[s.var ?? ""]?.[0] ?? String(s.it) : String(s.it);
        const t = this.token(val, YELLOW);
        const bp = this.belt.position;
        t.position.set(bp.x - 3, 0.8, bp.z);
        this.scene.add(t);
        this.tokens.push(t);
        this.tween(t, "position", new THREE.Vector3(bp.x - 1.6, 0.8, bp.z), 350);
        this.tokens.slice(0, -1).forEach((o, i, arr) => this.tween(o, "position", new THREE.Vector3(bp.x - 1.6 + (arr.length - i) * 1.05, 0.8, bp.z), 350));
        while (this.tokens.length > 4) { const o = this.tokens.shift()!; this.scene.remove(o); this.disposeObj(o); }
      } else {
        this.tokens.forEach((o) => { this.scene.remove(o); this.disposeObj(o); }); this.tokens = [];
      }
    }
    if (s.k === "leave") {
      if (this.retToken) { this.scene.remove(this.retToken); this.disposeObj(this.retToken); }
      const m = this.machine.position;
      const none = this.kind === "js" ? "undefined" : this.kind === "java" ? "void" : this.kind === "kotlin" ? "Unit" : "None";
      const rt = this.token(s.ret ? s.ret[0] : none, TYPE_COLOR[s.ret?.[1] ?? "NoneType"] ?? YELLOW);
      rt.position.set(m.x, 0.3, m.z + 1.4);
      this.scene.add(rt);
      this.retToken = rt;
      this.tween(rt, "position", new THREE.Vector3(m.x, 0.3, m.z + 2.8), 500);
    } else if (s.k === "enter" && this.retToken) {
      this.scene.remove(this.retToken); this.disposeObj(this.retToken); this.retToken = null;
    }
  }

  private stationPos(s: Step) {
    const v = new THREE.Vector3();
    if (s.k === "error" || s.k === "print") v.set(3.9, 0, -2.6);
    else if (this.loop?.visible && s.q && s.k === "enter" && s.q.st.length === 1) v.set(-4.2, 0, 10.6);
    else if ((s.k === "if" || s.k === "case" || s.k === "while") && this.stations.gate) v.set(-4.6, 0, 0.2);
    else if (s.k === "for" && this.stations.belt) v.set(3.9, 0, 4.4);
    else if ((s.fn || s.k === "enter" || s.k === "leave" || s.k === "def") && this.stations.machine) v.set(-0.9, 0, 1.6);
    else v.set(-4.9, 0, -0.9);
    return v;
  }

  private setLamp(on: boolean | null) {
    const m = this.lamp.material as THREE.MeshLambertMaterial;
    m.color.setHex(on == null ? 0x9a948a : on ? GREEN : RED);
    m.emissive.setHex(on == null ? 0x000000 : on ? 0x1b5e36 : 0x6e1a12);
  }

  /* ---------- animasi ---------- */
  private tween(o: THREE.Object3D, prop: "position" | "scale", to: THREE.Vector3, dur: number) {
    this.tweens = this.tweens.filter((t) => !(t.o === o && t.prop === prop));
    if (!this.motion) { o[prop].copy(to); return; }
    this.tweens.push({ o, prop, from: o[prop].clone(), to: to.clone(), t0: performance.now(), dur });
  }

  private frame = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(this.delta(), 0.05);
    this.tweens = this.tweens.filter((t) => {
      const k = Math.min(1, (now - t.t0) / t.dur);
      const e = 1 - Math.pow(1 - k, 3);
      t.o[t.prop].lerpVectors(t.from, t.to, e);
      return k < 1;
    });
    // robot berjalan ke stasiun
    const b = this.bot.position;
    const d = this.botTarget.clone().sub(b);
    const moving = this.tweens.length > 0 || d.length() > 0.02;
    if (moving) this.wake(400);
    const damp = this.controls.update();
    if (!damp && now > this.activeUntil) return;
    if (d.length() > 0.02) {
      b.add(d.multiplyScalar(this.motion ? Math.min(1, dt * 4) : 1));
      this.bot.lookAt(this.botTarget.x, 0, this.botTarget.z);
    }
    if (this.motion) {
      this.spin += dt;
      this.bot.children[1].position.y = (this.kind === "js" ? 1.4 : 1.45) + Math.sin(this.spin * 4) * 0.04;
      if (this.loop?.visible && this.tweens.length) this.ring.rotation.z -= dt * 3;
      if (this.belt.visible && this.tokens.length) this.beltTex.offset.x -= dt * 0.6;
      const am = this.alarm.material as THREE.MeshLambertMaterial;
      if (am.emissive.getHex() !== 0) this.alarm.rotation.y += dt * 6;
    }
    this.renderer.render(this.scene, this.camera);
  };

  start() { if (!this.running && !this.disposed) { this.running = true; this.delta(); this.wake(); this.renderer.setAnimationLoop(this.frame); } }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }

  resize() {
    const w = this.canvas.clientWidth || 600, h = this.canvas.clientHeight || 400;
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const view = Math.max(this.fit.h, this.fit.w / aspect);
    this.camera.left = (-view * aspect) / 2; this.camera.right = (view * aspect) / 2;
    this.camera.top = view / 2; this.camera.bottom = -view / 2;
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderer.render(this.scene, this.camera);
  }

  resetView() {
    this.wake();
    this.controls.target.copy(this.fit.cx);
    this.camera.position.copy(this.fit.cx).add(new THREE.Vector3(14, 13, 16));
    this.camera.zoom = 1; this.camera.updateProjectionMatrix();
  }
  zoomBy(f: number) {
    this.wake();
    this.camera.zoom = Math.max(0.6, Math.min(2.4, this.camera.zoom * f));
    this.camera.updateProjectionMatrix();
  }
  rotateBy(rad: number) {
    this.wake();
    const p = this.camera.position.clone().sub(this.controls.target);
    p.applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
    this.camera.position.copy(this.controls.target).add(p);
  }

  private disposeObj(o: THREE.Object3D) {
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) {
        if (mt === this.edgeMat || mt === this.plateMat || mt === this.groundMat) continue;
        const mm = mt as THREE.MeshBasicMaterial;
        mm.map?.dispose();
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
