/* Panggung realistis bersama untuk semua dunia 3D Ruang Kode.
   - Ruangan: lantai kayu, dinding plester, jendela, papan nama ruang, tanaman, dan lemari kecil.
     Dinding hanya terlihat dari dalam, jadi saat kamera berputar ke belakang dinding itu ikut "terbuka".
   - Cahaya: lingkungan pantulan (RoomEnvironment), cahaya langit, cahaya matahari dengan bayangan lembut,
     dan lampu hangat untuk tema gelap.
   - Kamera perspektif bebas 360 derajat: seret untuk memutar, klik kanan atau dua jari untuk menggeser,
     gulir atau cubit untuk zoom, dan keyboard (WASD/panah geser, Q/E putar, +/- zoom, R pusat).
   Semua tekstur digambar di kanvas, tanpa aset luar, agar tetap ringan. */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type StageTheme = "light" | "dark";

const ROOM = {
  light: { bg: 0xe8e0d2, wall: "#ece4d6", wallShade: "#e2d8c8", board: "#fbf8f1", wood: [196, 152, 108], sun: 0xfff0d8, sunI: 2.6, hemiSky: 0xfff6e8, hemiGround: 0x8a6b4a, hemiI: 0.9, env: 0.55 },
  dark: { bg: 0x141312, wall: "#34312d", wallShade: "#2b2926", board: "#d9d2c4", wood: [110, 78, 52], sun: 0xc8d6ff, sunI: 1.7, hemiSky: 0x8090b0, hemiGround: 0x3a2c20, hemiI: 1.05, env: 0.5 },
};

/** Angka acak tetap (seed) supaya tekstur sama setiap dibuka. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function tex(cv: HTMLCanvasElement, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

function woodCanvas(theme: StageTheme) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d")!;
  const r = rng(7);
  const [R, G, B] = ROOM[theme].wood;
  const rows = 8, ph = 1024 / rows;
  for (let y = 0; y < rows; y++) {
    let x = -Math.floor(r() * 400);
    while (x < 1024) {
      const len = 380 + Math.floor(r() * 360);
      const k = 0.86 + r() * 0.24;
      ctx.fillStyle = `rgb(${Math.round(R * k)},${Math.round(G * k)},${Math.round(B * k)})`;
      ctx.fillRect(x, y * ph, len, ph);
      // serat kayu
      for (let i = 0; i < 14; i++) {
        const gy = y * ph + 4 + r() * (ph - 8);
        ctx.strokeStyle = `rgba(${theme === "dark" ? "20,12,6" : "90,55,25"},${0.05 + r() * 0.08})`;
        ctx.lineWidth = 0.8 + r() * 1.6;
        ctx.beginPath(); ctx.moveTo(x, gy);
        for (let sx = x; sx < x + len; sx += 40) ctx.lineTo(sx, gy + Math.sin(sx * 0.013 + i) * 2.2);
        ctx.stroke();
      }
      // simpul kayu sesekali
      if (r() < 0.35) {
        const kx = x + 40 + r() * (len - 80), ky = y * ph + ph / 2 + (r() - 0.5) * ph * 0.5;
        ctx.fillStyle = `rgba(${theme === "dark" ? "15,9,4" : "80,48,22"},0.18)`;
        ctx.beginPath(); ctx.ellipse(kx, ky, 10 + r() * 10, 4 + r() * 3, 0, 0, Math.PI * 2); ctx.fill();
      }
      // sambungan papan
      ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(x, y * ph, 2, ph);
      x += len;
    }
    ctx.fillStyle = "rgba(0,0,0,0.32)"; ctx.fillRect(0, y * ph, 1024, 2);
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, y * ph + 2, 1024, 2);
  }
  return cv;
}

function wallCanvas(theme: StageTheme) {
  const P = ROOM[theme];
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 512;
  const ctx = cv.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, P.wall); g.addColorStop(1, P.wallShade);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  // tekstur plester halus
  const r = rng(11);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.025)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  // panel bawah (wainscot) dan plint
  const pb = 512 * 0.62;
  ctx.fillStyle = theme === "dark" ? "rgba(0,0,0,0.18)" : "rgba(120,96,64,0.07)";
  ctx.fillRect(0, pb, 512, 512 - pb);
  ctx.fillStyle = theme === "dark" ? "#4a4540" : "#f8f3ea"; ctx.fillRect(0, pb - 6, 512, 8);
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(0, pb + 2, 512, 2);
  ctx.fillStyle = theme === "dark" ? "#24211e" : "#faf6ee"; ctx.fillRect(0, 512 - 30, 512, 30);
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, 512 - 30, 512, 2);
  return cv;
}

function windowCanvas(theme: StageTheme) {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 640;
  const ctx = cv.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  if (theme === "dark") { sky.addColorStop(0, "#0d1630"); sky.addColorStop(1, "#33395a"); }
  else { sky.addColorStop(0, "#8fc3ee"); sky.addColorStop(0.7, "#d8ecf7"); sky.addColorStop(1, "#f4efe2"); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 640);
  const r = rng(5);
  if (theme === "dark") {
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; ctx.fillRect(r() * 512, r() * 400, 2, 2); }
    ctx.fillStyle = "#f4f1e0"; ctx.beginPath(); ctx.arc(380, 140, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (const [x, y, s] of [[120, 150, 1], [360, 220, 0.8]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 70 * s, 22 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 40 * s, y - 14 * s, 44 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // siluet pohon dan gedung di kejauhan
  ctx.fillStyle = theme === "dark" ? "#0a0f1c" : "#9bb59a";
  for (let x = 0; x < 512; x += 46) { const h = 60 + r() * 70; ctx.beginPath(); ctx.ellipse(x + 20, 640 - h * 0.4, 36, h * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
  // kusen
  ctx.strokeStyle = theme === "dark" ? "#5b544b" : "#fffdf8"; ctx.lineWidth = 30; ctx.strokeRect(15, 15, 482, 610);
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 640); ctx.moveTo(0, 320); ctx.lineTo(512, 320); ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 3; ctx.strokeRect(30, 30, 452, 580);
  return cv;
}

function boardCanvas(theme: StageTheme, title: string, sub: string) {
  const cv = document.createElement("canvas");
  cv.width = 1024; cv.height = 512;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = theme === "dark" ? "#6e5232" : "#8a6640"; ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = ROOM[theme].board; ctx.fillRect(22, 22, 980, 468);
  ctx.fillStyle = "#121212"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.font = "800 96px Jost, system-ui, sans-serif"; ctx.fillText(title, 70, 200);
  ctx.fillStyle = "#d8301f"; ctx.fillRect(70, 236, 140, 14);
  ctx.fillStyle = "#1d4fc4"; ctx.fillRect(210, 236, 90, 14);
  ctx.fillStyle = "#f5c400"; ctx.fillRect(300, 236, 60, 14);
  ctx.fillStyle = "#3d3a35"; ctx.font = "500 46px Jost, system-ui, sans-serif"; ctx.fillText(sub, 70, 330);
  ctx.font = "600 38px ui-monospace, Menlo, monospace"; ctx.fillStyle = "#6b655a"; ctx.fillText("Ruang Kode", 70, 430);
  return cv;
}

export interface StageOpts { title: string; sub?: string }

export class Stage {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private room = new THREE.Group();
  private sun: THREE.DirectionalLight;
  private lamp?: THREE.PointLight;
  private envRT: THREE.WebGLRenderTarget;
  private seen = new WeakSet<THREE.Object3D>();
  private dir = new THREE.Vector3(14, 13, 16).normalize();
  private center = new THREE.Vector3();
  private radius = 10;
  private bounds = new THREE.Box3(new THREE.Vector3(-20, -1, -20), new THREE.Vector3(20, 10, 20));
  private onKey: (e: KeyboardEvent) => void;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private canvas: HTMLCanvasElement, private theme: StageTheme, private opts: StageOpts, private wake: (ms?: number) => void) {
    const P = ROOM[theme];
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = theme === "dark" ? 1.05 : 1.0;
    scene.background = new THREE.Color(P.bg);
    scene.fog = new THREE.Fog(P.bg, 60, 140);

    const pm = new THREE.PMREMGenerator(renderer);
    this.envRT = pm.fromScene(new RoomEnvironment(), 0.04);
    pm.dispose();
    scene.environment = this.envRT.texture;
    scene.environmentIntensity = P.env;

    scene.add(new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemiI));
    this.sun = new THREE.DirectionalLight(P.sun, P.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 4;
    scene.add(this.sun, this.sun.target);
    if (theme === "dark") {
      this.lamp = new THREE.PointLight(0xffc98a, 140, 50, 1.5);
      scene.add(this.lamp);
    }
    scene.add(this.room);

    this.camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 400);
    this.controls = new OrbitControls(this.camera, canvas);
    const c = this.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = true;
    c.screenSpacePanning = false;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.9;
    c.minPolarAngle = 0.05;
    c.maxPolarAngle = Math.PI * 0.47;
    c.addEventListener("change", () => { this.clampTarget(); this.wake(600); });

    if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;
    this.onKey = (e) => this.key(e);
    canvas.addEventListener("keydown", this.onKey);
  }

  setView(v: THREE.Vector3) { this.dir.copy(v).normalize(); }

  /** Bangun ruangan di sekitar kotak b (isi dunia), lalu arahkan kamera agar isinya pas di layar. */
  frame(b: THREE.Box3) {
    const size = b.getSize(new THREE.Vector3());
    this.center = b.getCenter(new THREE.Vector3());
    this.radius = Math.max(4, size.length() / 2);
    this.buildRoom(b);
    this.controls.minDistance = this.radius * 0.45;
    this.controls.maxDistance = this.radius * 4;
    this.resize();
    this.resetView();
  }

  private buildRoom(b: THREE.Box3) {
    // buang ruangan lama
    this.room.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mt of mats) { (mt as THREE.MeshStandardMaterial).map?.dispose(); mt.dispose(); }
    });
    this.room.clear();
    const T = this.theme;
    const margin = 3.2;
    const x0 = b.min.x - margin, x1 = b.max.x + margin, z0 = b.min.z - margin, z1 = b.max.z + margin;
    const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const fy = b.min.y - 0.002;
    const H = Math.max(6.5, b.max.y - fy + 2.4);
    this.bounds.set(new THREE.Vector3(x0, fy, z0), new THREE.Vector3(x1, fy + H, z1));

    // lantai kayu
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex(woodCanvas(T), W / 7, D / 7), roughness: 0.48, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, fy, cz);
    floor.receiveShadow = true;
    floor.userData.room = true;
    this.room.add(floor);

    // dinding: hanya sisi dalam yang digambar, jadi dinding di depan kamera tidak menghalangi
    const wallCv = wallCanvas(T);
    const wall = (w: number, x: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), new THREE.MeshStandardMaterial({ map: tex(wallCv, w / 6, 1), roughness: 0.92 }));
      m.position.set(x, fy + H / 2, z); m.rotation.y = ry;
      m.receiveShadow = true;
      this.room.add(m);
      return m;
    };
    wall(W, cx, z0, 0);
    wall(W, cx, z1, Math.PI);
    wall(D, x0, cz, Math.PI / 2);
    wall(D, x1, cz, -Math.PI / 2);

    // jendela di dinding belakang dan kiri (memberi kesan cahaya masuk)
    const wtex = tex(windowCanvas(T));
    const win = (x: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.25), new THREE.MeshBasicMaterial({ map: wtex }));
      m.position.set(x, fy + H * 0.55, z); m.rotation.y = ry;
      this.room.add(m);
    };
    win(cx + W * 0.28, z0 + 0.02, 0);
    win(x0 + 0.02, cz - D * 0.2, Math.PI / 2);

    // papan nama ruang di dinding belakang
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshStandardMaterial({ map: tex(boardCanvas(T, this.opts.title, this.opts.sub ?? "")), roughness: 0.7 }));
    board.position.set(cx - W * 0.18, fy + H * 0.6, z0 + 0.03);
    this.room.add(board);

    // tanaman di sudut belakang kiri
    const plant = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.8, 24), new THREE.MeshStandardMaterial({ color: 0xb8643c, roughness: 0.85 }));
    pot.position.y = 0.4;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 1 }));
    soil.position.y = 0.79;
    plant.add(pot, soil);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d4a, roughness: 0.6, side: THREE.DoubleSide });
    const r = rng(3);
    for (let i = 0; i < 11; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), leafMat);
      leaf.scale.set(0.5, 1.9, 0.18);
      const a = (i / 11) * Math.PI * 2, tilt = 0.35 + r() * 0.5;
      leaf.position.set(Math.cos(a) * 0.22, 1.15 + r() * 0.35, Math.sin(a) * 0.22);
      leaf.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
      plant.add(leaf);
    }
    plant.position.set(x0 + 0.8, fy, z0 + 0.8);
    this.room.add(plant);

    // lemari rendah berisi buku di sudut belakang kanan
    const cab = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: T === "dark" ? 0x5a4330 : 0x9c7650, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.7), wood); body.position.y = 0.55;
    cab.add(body);
    const colors = [0xd8301f, 0x1d4fc4, 0xf5c400, 0x2f9e5b, 0xfffcf5, 0x7f52ff, 0xe76f00];
    let bx = -1.15;
    for (let i = 0; bx < 1.1; i++) {
      const w = 0.12 + r() * 0.08, h = 0.45 + r() * 0.2;
      const bk = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.42), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.75 }));
      bk.position.set(bx + w / 2, 1.1 + h / 2, 0);
      if (i % 6 === 5) bk.rotation.z = 0.25;
      cab.add(bk);
      bx += w + 0.02;
    }
    cab.position.set(x1 - 1.8, fy, z0 + 0.45);
    this.room.add(cab);

    // matahari masuk dari arah jendela kiri belakang
    const span = Math.max(W, D) / 2 + 2;
    const sc = this.sun.shadow.camera;
    sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 0.5; sc.far = 120;
    sc.updateProjectionMatrix();
    this.sun.target.position.set(cx, fy, cz);
    this.sun.position.set(cx - span * 0.9, fy + span * 1.6, cz - span * 0.6);
    if (this.lamp) this.lamp.position.set(cx + W * 0.2, fy + H - 1, cz + D * 0.1);
  }

  /** Pastikan setiap benda (termasuk yang baru ditambahkan) memberi dan menerima bayangan dan memakai bahan realistis. */
  polish() {
    this.scene.traverse((o) => {
      if (this.seen.has(o)) return;
      this.seen.add(o);
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const basic = mats.every((x) => (x as THREE.Material).type === "MeshBasicMaterial");
      if (!basic) { m.receiveShadow = true; if (!m.userData.room) m.castShadow = !mats.some((x) => x.transparent && x.opacity < 0.7); }
      for (const x of mats) {
        const s = x as THREE.MeshStandardMaterial;
        if (s.isMeshStandardMaterial && !s.userData.polished) {
          s.userData.polished = true;
          if (s.roughness === 1) s.roughness = 0.55;
        }
      }
    });
  }

  render() {
    this.polish();
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.canvas.clientWidth || 600, h = this.canvas.clientHeight || 400;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake(300);
  }

  private fitDistance() {
    const v = THREE.MathUtils.degToRad(this.camera.fov);
    const hz = 2 * Math.atan(Math.tan(v / 2) * this.camera.aspect);
    return (this.radius / Math.sin(Math.min(v, hz) / 2)) * 0.92;
  }

  resetView() {
    this.wake();
    this.controls.target.copy(this.center);
    this.camera.position.copy(this.center).addScaledVector(this.dir, this.fitDistance());
    this.camera.lookAt(this.center);
  }

  zoomBy(f: number) {
    this.wake();
    const t = this.controls.target;
    const off = this.camera.position.clone().sub(t);
    const d = THREE.MathUtils.clamp(off.length() / f, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(t).addScaledVector(off.normalize(), d);
  }

  rotateBy(rad: number) {
    this.wake();
    const t = this.controls.target;
    const p = this.camera.position.clone().sub(t).applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
    this.camera.position.copy(t).add(p);
  }

  /** Geser kamera sejajar lantai: dx ke kanan, dz ke depan (satuan dunia). */
  pan(dx: number, dz: number) {
    this.wake();
    const fwd = this.controls.target.clone().sub(this.camera.position).setY(0);
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
    const mv = right.multiplyScalar(dx).addScaledVector(fwd, dz);
    this.controls.target.add(mv);
    this.camera.position.add(mv);
    this.clampTarget();
  }

  private clampTarget() {
    const t = this.controls.target;
    const before = t.clone();
    t.x = THREE.MathUtils.clamp(t.x, this.bounds.min.x, this.bounds.max.x);
    t.z = THREE.MathUtils.clamp(t.z, this.bounds.min.z, this.bounds.max.z);
    t.y = THREE.MathUtils.clamp(t.y, this.bounds.min.y, this.bounds.max.y);
    if (!t.equals(before)) this.camera.position.add(t.clone().sub(before));
  }

  private key(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = this.radius * 0.08;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") this.pan(0, step);
    else if (k === "s" || k === "arrowdown") this.pan(0, -step);
    else if (k === "a" || k === "arrowleft") this.pan(-step, 0);
    else if (k === "d" || k === "arrowright") this.pan(step, 0);
    else if (k === "q") this.rotateBy(-Math.PI / 12);
    else if (k === "e") this.rotateBy(Math.PI / 12);
    else if (k === "+" || k === "=") this.zoomBy(1.15);
    else if (k === "-" || k === "_") this.zoomBy(1 / 1.15);
    else if (k === "r") this.resetView();
    else return;
    e.preventDefault();
  }

  dispose() {
    this.canvas.removeEventListener("keydown", this.onKey);
    this.controls.dispose();
    this.envRT.dispose();
  }
}

/** Petunjuk kontrol kamera yang sama di semua dunia. */
export const CAMERA_HINT = "Seret untuk memutar 360°, klik kanan atau dua jari untuk menggeser, gulir atau cubit untuk zoom. Keyboard: WASD geser, Q/E putar, +/− zoom, R kembali ke pusat.";

/** Bahan karpet tenun dengan bingkai, untuk alas panggung setiap dunia. */
export function rugMaterial(theme: StageTheme, base?: string) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d")!;
  const fill = base ?? (theme === "dark" ? "#3b3630" : "#e9dfcc");
  ctx.fillStyle = fill; ctx.fillRect(0, 0, 1024, 1024);
  const r = rng(21);
  // serat tenun halus
  for (let y = 0; y < 1024; y += 3) { ctx.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.025})`; ctx.fillRect(0, y, 1024, 1); }
  for (let x = 0; x < 1024; x += 3) { ctx.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`; ctx.fillRect(x, 0, 1, 1024); }
  // bingkai bertingkat
  const band = (inset: number, w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.strokeRect(inset, inset, 1024 - inset * 2, 1024 - inset * 2); };
  band(10, 20, theme === "dark" ? "#2a2622" : "#c9b48f");
  band(34, 6, theme === "dark" ? "#6b5a44" : "#b0452f");
  band(48, 3, theme === "dark" ? "#55493a" : "#c9b48f");
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
}
