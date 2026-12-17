"use client";
/* Visualisasi eksekusi kode: tulis atau tempel kode, lalu lihat langkah demi langkah baris yang dijalankan,
   frame fungsi beserta variabelnya, dan objek di memori dengan panah rujukan. Kode dijalankan di browser
   (Pyodide, mesin JavaScript di iframe sandbox, atau interpreter Java ringan), tidak dikirim ke server. */
import { useEffect, useState } from "react";
import { CodeEditor } from "./CodeEditor";
import { dec64, vizHash } from "@/lib/vizlink";
import { TraceView, type Trace } from "./TraceView";

type Lang = "python" | "js" | "ts" | "java";

export const CONTOH: { t: string; code: string; inp?: string }[] = [
  { t: "Variabel dan list yang dipakai bersama", code: "harga = [12000, 8500]\nkeranjang = harga\nkeranjang.append(5000)\nsalinan = list(harga)\nsalinan.append(1)\nprint(harga)\nprint(salinan)\n" },
  { t: "Fungsi dan nilai kembali", code: "def total(daftar, diskon):\n    jumlah = 0\n    for h in daftar:\n        jumlah = jumlah + h\n    return jumlah - diskon\n\nbelanja = [25000, 15000, 10000]\nbayar = total(belanja, 5000)\nprint(\"Bayar:\", bayar)\n" },
  { t: "Rekursi: faktorial", code: "def faktorial(n):\n    if n <= 1:\n        return 1\n    return n * faktorial(n - 1)\n\nhasil = faktorial(4)\nprint(hasil)\n" },
  { t: "Dictionary dan perulangan", code: "stok = {\"kopi\": 12, \"teh\": 0, \"gula\": 5}\nhabis = []\nfor nama, jumlah in stok.items():\n    if jumlah == 0:\n        habis.append(nama)\nstok[\"teh\"] = 20\nprint(habis, stok)\n" },
  { t: "Kelas dan objek", code: "class Akun:\n    def __init__(self, pemilik, saldo):\n        self.pemilik = pemilik\n        self.saldo = saldo\n\n    def setor(self, jumlah):\n        self.saldo = self.saldo + jumlah\n\nsari = Akun(\"Sari\", 50000)\nsari.setor(25000)\nprint(sari.pemilik, sari.saldo)\n" },
  { t: "Linked list sederhana", code: "class Simpul:\n    def __init__(self, nilai, berikut=None):\n        self.nilai = nilai\n        self.berikut = berikut\n\nkepala = Simpul(3)\nkepala = Simpul(2, kepala)\nkepala = Simpul(1, kepala)\n\np = kepala\nwhile p is not None:\n    print(p.nilai)\n    p = p.berikut\n" },
  { t: "Input dari pengguna", code: "nama = input(\"Nama: \")\numur = int(input(\"Umur: \"))\nif umur >= 17:\n    print(nama, \"boleh membuat KTP\")\nelse:\n    print(nama, \"belum cukup umur\")\n", inp: "Budi\n19" },
];

export const CONTOH_JS: { t: string; code: string; ts?: boolean }[] = [
  { t: "Array yang dipakai bersama", code: "const harga = [12000, 8500];\nconst keranjang = harga;\nkeranjang.push(5000);\nconst salinan = [...harga];\nsalinan.push(1);\nconsole.log(harga);\nconsole.log(salinan);\n" },
  { t: "Fungsi dan nilai kembali", code: "function total(daftar, diskon) {\n  let jumlah = 0;\n  for (const h of daftar) {\n    jumlah = jumlah + h;\n  }\n  return jumlah - diskon;\n}\n\nconst belanja = [25000, 15000, 10000];\nconst bayar = total(belanja, 5000);\nconsole.log(\"Bayar:\", bayar);\n" },
  { t: "Objek dan method", code: "const akun = { pemilik: \"Sari\", saldo: 50000 };\n\nfunction setor(a, jumlah) {\n  a.saldo = a.saldo + jumlah;\n}\n\nsetor(akun, 25000);\nconsole.log(akun.pemilik, akun.saldo);\n" },
  { t: "TypeScript: tipe dan interface", ts: true, code: "interface Produk {\n  nama: string;\n  stok: number;\n}\n\nconst daftar: Produk[] = [\n  { nama: \"kopi\", stok: 12 },\n  { nama: \"teh\", stok: 0 },\n];\nconst habis: string[] = [];\nfor (const p of daftar) {\n  if (p.stok === 0) habis.push(p.nama);\n}\nconsole.log(habis);\n" },
];

export const CONTOH_JAVA: { t: string; code: string; inp?: string }[] = [
  { t: "Array yang dipakai bersama", code: "int[] harga = {12000, 8500};\nint[] keranjang = harga;\nkeranjang[0] = 10000;\nint[] salinan = harga.clone();\nsalinan[1] = 1;\nSystem.out.println(Arrays.toString(harga));\nSystem.out.println(Arrays.toString(salinan));\n" },
  { t: "Method dan nilai kembali", code: "public class Main {\n    static int total(int[] daftar, int diskon) {\n        int jumlah = 0;\n        for (int h : daftar) {\n            jumlah = jumlah + h;\n        }\n        return jumlah - diskon;\n    }\n\n    public static void main(String[] args) {\n        int[] belanja = {25000, 15000, 10000};\n        int bayar = total(belanja, 5000);\n        System.out.println(\"Bayar: \" + bayar);\n    }\n}\n" },
  { t: "Rekursi: faktorial", code: "public class Main {\n    static int faktorial(int n) {\n        if (n <= 1) {\n            return 1;\n        }\n        return n * faktorial(n - 1);\n    }\n\n    public static void main(String[] args) {\n        int hasil = faktorial(4);\n        System.out.println(hasil);\n    }\n}\n" },
  { t: "Kelas dan objek", code: "class Akun {\n    String pemilik;\n    int saldo;\n\n    Akun(String pemilik, int saldo) {\n        this.pemilik = pemilik;\n        this.saldo = saldo;\n    }\n\n    void setor(int jumlah) {\n        saldo = saldo + jumlah;\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Akun sari = new Akun(\"Sari\", 50000);\n        sari.setor(25000);\n        System.out.println(sari.pemilik + \" \" + sari.saldo);\n    }\n}\n" },
  { t: "ArrayList dan HashMap", code: "List<String> habis = new ArrayList<>();\nMap<String, Integer> stok = new HashMap<>();\nstok.put(\"kopi\", 12);\nstok.put(\"teh\", 0);\nstok.put(\"gula\", 5);\nfor (String nama : stok.keySet()) {\n    if (stok.get(nama) == 0) {\n        habis.add(nama);\n    }\n}\nstok.put(\"teh\", 20);\nSystem.out.println(habis + \" \" + stok);\n" },
  { t: "Input dengan Scanner", code: "Scanner in = new Scanner(System.in);\nString nama = in.nextLine();\nint umur = in.nextInt();\nif (umur >= 17) {\n    System.out.println(nama + \" boleh membuat KTP\");\n} else {\n    System.out.println(nama + \" belum cukup umur\");\n}\n", inp: "Budi\n19" },
];

const LANGS: [Lang, string][] = [["python", "Python"], ["js", "JavaScript"], ["ts", "TypeScript"], ["java", "Java"]];
const first = (l: Lang) => (l === "python" ? CONTOH[0].code : l === "ts" ? CONTOH_JS[3].code : l === "java" ? CONTOH_JAVA[0].code : CONTOH_JS[0].code);
const hasInput = (l: Lang) => l === "python" || l === "java";

function readHash(): { code?: string; inp?: string; lang?: Lang } {
  const h = new URLSearchParams(location.hash.slice(1));
  const code = h.get("kode"), inp = h.get("input"), b = h.get("bahasa");
  return { code: code ? dec64(code) ?? undefined : undefined, inp: inp ? dec64(inp) ?? undefined : undefined, lang: b === "js" || b === "ts" || b === "java" ? b : undefined };
}

export function CodeViz() {
  const [lang, setLang] = useState<Lang>("python");
  const [code, setCode] = useState(CONTOH[0].code);
  const [inp, setInp] = useState("");
  const [tr, setTr] = useState<{ t: Trace; after: boolean; say?: (i: number) => string | null; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState<{ msg: string; ln: number | null } | null>(null);

  useEffect(() => {
    const h = readHash();
    if (h.lang) setLang(h.lang);
    if (h.code) { setCode(h.code); setInp(h.inp ?? ""); }
    else if (h.lang) setCode(first(h.lang));
  }, []);

  function pickLang(l: Lang) {
    if (l === lang) return;
    setLang(l); setErr(null); setInp("");
    setCode(first(l));
  }

  const examples: { t: string; code: string; inp?: string }[] = lang === "python" ? CONTOH : lang === "java" ? CONTOH_JAVA : CONTOH_JS.filter((c) => lang === "ts" || !c.ts);

  async function go() {
    setBusy(true); setErr(null); setMsg("Menyiapkan…");
    try {
      if (lang === "python") {
        const { tracePy } = await import("@/game/pytrace");
        const r = await tracePy<Trace>(code, (s) => setMsg(s), { mod: "viz", inputs: inp }, 60000);
        if (!r.steps.length && r.err) { setErr({ msg: r.err.msg, ln: r.err.ln || null }); return; }
        setTr({ t: r, after: false, code });
      } else if (lang === "java") {
        const [{ traceJava }, { fromGame }, { narrate }] = await Promise.all([import("@/game/jvm"), import("@/lib/fromgame"), import("@/game/narrate")]);
        setMsg("Menjalankan…");
        const r = await traceJava(code, inp);
        const t = fromGame(r);
        const c = code;
        setTr({ t, after: true, code: c, say: (k) => (r.s[k] ? narrate(r.s[k], r.s[k - 1], c, "java") : null) });
      } else {
        const [{ traceJs }, { fromGame }, { narrate }] = await Promise.all([import("@/game/jstrace"), import("@/lib/fromgame"), import("@/game/narrate")]);
        const r = await traceJs(code, lang, undefined, (s) => setMsg(s));
        const t = fromGame(r);
        const c = code;
        setTr({ t, after: true, code: c, say: (k) => (r.s[k] ? narrate(r.s[k], r.s[k - 1], c, "js") : null) });
      }
      history.replaceState(null, "", "#" + vizHash(code, hasInput(lang) ? inp : undefined, lang));
    } catch (e) {
      const x = e as Error & { ln?: number | null };
      setErr({ msg: x.message, ln: x.ln ?? null });
    } finally { setBusy(false); setMsg(""); }
  }

  if (tr) return <TraceView trace={tr.t} code={tr.code} after={tr.after} say={tr.say} onEdit={() => setTr(null)} limit={lang === "python" ? 1000 : 400} />;

  const name = LANGS.find(([k]) => k === lang)![1];
  return (
    <div className="cv">
      <div className="cv-langs" role="radiogroup" aria-label="Bahasa pemrograman">
        {LANGS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={lang === k} className={`chip-btn ${lang === k ? "on" : ""}`} onClick={() => pickLang(k)}>{l}</button>)}
      </div>
      <div className="cv-bar">
        <label className="small" htmlFor="cv-ex">Contoh</label>
        <select id="cv-ex" key={lang} className="input" defaultValue="" onChange={(e) => { const c = examples[+e.target.value]; if (c) { setCode(c.code); setInp(c.inp || ""); setErr(null); } }}>
          <option value="" disabled>Pilih contoh program…</option>
          {examples.map((c, k) => <option key={k} value={k}>{c.t}</option>)}
        </select>
      </div>
      <CodeEditor value={code} onChange={setCode} lang={lang} errLine={err?.ln ?? null} onRun={go} runLabel="▶ Visualisasikan eksekusi" busy={busy} note={msg || `Tulis atau tempel kode ${name}, lalu tekan Visualisasikan.`} ariaLabel={`Kode ${name} yang akan divisualisasikan`} />
      {hasInput(lang) && (
        <details className="cv-inp" key={lang} open={!!inp}>
          <summary>{lang === "java" ? "Isian untuk Scanner (opsional)" : "Isian untuk input() (opsional)"}</summary>
          <textarea className="input" rows={3} value={inp} onChange={(e) => setInp(e.target.value)} placeholder={"Satu jawaban per baris, misalnya:\nBudi\n19"} aria-label="Isian input, satu per baris" />
        </details>
      )}
      {err && <pre className="out err" role="alert" style={{ marginTop: 12 }}>{err.msg}</pre>}
      <p className="small muted" style={{ marginTop: 10 }}>{lang === "python"
        ? "Kode dijalankan di browsermu sendiri dan tidak dikirim ke server. Pertama kali dibuka, mesin Python (sekitar 10 MB) diunduh sekali. Maksimal 1.000 langkah."
        : lang === "java"
        ? "Kode dijalankan oleh mesin Java ringan di browsermu sendiri dan tidak dikirim ke server. Mendukung dasar Java, kelas, koleksi, stream, dan Scanner. Berkas, jaringan, dan thread sungguhan belum didukung. Maksimal 400 langkah."
        : "Kode dijalankan di browsermu sendiri, di ruang terpisah yang aman, dan tidak dikirim ke server. Maksimal 400 langkah."}</p>
    </div>
  );
}
