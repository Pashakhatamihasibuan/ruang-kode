/* Titik masuk: jalankan kode Java pelajar di browser dan kembalikan rekaman langkah (format game Run). */
import { Interp, type RunResult } from "./interp";
import { resetLib } from "./lib";

const WRAP = "import java.util.*; import java.util.function.*; import java.util.stream.*; public class Main { public static void main(String[] args) throws Exception {";

/** Sama dengan program() di tools/build/game_java.py: kelas lengkap atau potongan yang dibungkus main. */
export function program(code: string): { main: string; src: string; off: number } {
  const m = /public\s+(?:final\s+)?class\s+(\w+)/.exec(code);
  if (m && code.includes("static void main")) return { main: m[1], src: code, off: 0 };
  if (/^\s*(?:public\s+)?(?:final\s+)?class\s+\w+/m.test(code) && code.includes("static void main")) {
    const k = /class\s+(\w+)[^{]*\{[^}]*?static void main/s.exec(code);
    if (k) return { main: k[1], src: code, off: 0 };
  }
  return { main: "Main", src: WRAP + "\n" + code + "\n}}\n", off: 1 };
}

export function runJava(code: string, stdin = ""): RunResult {
  const p = program(code);
  resetLib();
  const it = new Interp(stdin);
  return it.run(p.src, p.main, p.off);
}

/** Kelas Java asli yang belum ditiru mesin browser ini: pesannya dibuat jelas agar tidak dikira salah ketik. */
const BELUM = /\b(Files|Paths|Path|File|FileWriter|FileReader|BufferedReader|BufferedWriter|PrintWriter|InputStreamReader|Pattern|Matcher|DateTimeFormatter|LocalDateTime|LocalTime|Instant|Duration|MessageDigest|Base64|HttpClient|URI|URL|Socket|Class|Method|Field|Annotation|ReentrantLock|CountDownLatch|Semaphore|ConcurrentHashMap|BigInteger|BigDecimal)\b/;

/** Dipanggil halaman Visualisasi. Menolak dengan { ln } untuk kesalahan kompilasi agar barisnya ditandai di editor. */
export async function traceJava(code: string, stdin = ""): Promise<import("../types").Run> {
  await new Promise((r) => setTimeout(r, 0));
  let r: RunResult;
  try { r = runJava(code, stdin); } catch {
    throw Object.assign(new Error("Mesin Java di browser belum bisa menjalankan bagian dari kode ini. Coba sederhanakan kodenya, atau jalankan di JDK sungguhan."), { ln: null });
  }
  if (r.err && r.err[0] === "CompileError" && !r.s.length) {
    const m = /^baris (\d+): ([\s\S]*)$/.exec(r.err[1]);
    const ln = m ? +m[1] : null, msg = m ? m[2] : r.err[1];
    const sym = /symbol:\s+(?:variable|class|method)\s+(\w+)/.exec(msg)?.[1] || /location: class (\w+)/.exec(msg)?.[1];
    const lineTxt = ln ? code.split("\n")[ln - 1] ?? "" : "";
    const lib = (sym && BELUM.test(sym)) ? sym : BELUM.exec(lineTxt)?.[1];
    if (/cannot find symbol/.test(msg) && lib)
      throw Object.assign(new Error(`Baris ${ln}: ${lib} memang ada di Java, tetapi belum didukung oleh visualisasi di browser. Jalankan kode ini di JDK sungguhan, atau coba kode tanpa ${lib}.`), { ln });
    throw Object.assign(new Error(`Kesalahan kompilasi di baris ${ln ?? "?"}:\n${msg}`), { ln });
  }
  if (r.slow && r.s.length <= 1) throw Object.assign(new Error("Program berjalan terlalu lama, jadi dihentikan. Periksa perulangan yang tidak pernah selesai."), { ln: r.s[0]?.ln ?? null });
  return r as unknown as import("../types").Run;
}
