import type { Metadata } from "next";
import { CodeViz } from "@/components/CodeViz";

export const metadata: Metadata = {
  title: "Visualisasi eksekusi kode Python langkah demi langkah",
  description: "Tulis kode Python lalu lihat jalannya baris demi baris: variabel di setiap frame fungsi, objek di memori dengan panah rujukan, dan keluaran program. Gratis, berjalan di browser.",
  alternates: { canonical: "/visualisasi" },
};

export default function Visualisasi() {
  return (
    <div className="wrap">
      <ol className="crumbs" aria-label="Lokasi"><li><a href="/">Beranda</a></li><li aria-current="page">Visualisasi kode</li></ol>
      <div className="card" style={{ marginBottom: 20 }}>
        <span className="eyebrow">Python</span>
        <h1>Visualisasi eksekusi kode</h1>
        <p className="muted" style={{ margin: 0 }}>Lihat apa yang terjadi di dalam komputer saat kodemu berjalan: baris mana yang dijalankan, isi setiap variabel, dan bagaimana list, dictionary, serta objek saling merujuk di memori. Maju dan mundur sesukamu.</p>
      </div>
      <div className="card">
        <CodeViz />
      </div>
      <section className="card" style={{ marginTop: 20 }}>
        <h2>Cara membaca visualisasi</h2>
        <ul>
          <li><b>Panah hijau</b> menunjuk baris yang baru saja dijalankan, <b>panah merah</b> menunjuk baris yang akan dijalankan berikutnya.</li>
          <li><b>Frame</b> adalah tempat variabel disimpan. Frame global berisi variabel di luar fungsi. Setiap pemanggilan fungsi membuat frame baru yang hilang saat fungsi selesai.</li>
          <li><b>Objek</b> seperti list, dictionary, dan objek kelas disimpan terpisah. Variabel hanya menyimpan rujukan (titik dengan panah) ke objek itu. Dua variabel yang menunjuk objek yang sama akan ikut berubah bersama.</li>
          <li>Angka, teks, True/False, dan None ditulis langsung di dalam frame agar mudah dibaca.</li>
        </ul>
      </section>
    </div>
  );
}
