"""Lapisan contoh bertahap: src/contoh/<jalur>.json (atau <jalur>.<bagian>.json) ditimpakan ke isi pelajaran hasil ekspor.

Format (dikunci dengan id pelajaran, misalnya "python-1-3"):
{
  "<id>": {
    "code": "...", "out": "...",          # opsional: ganti contoh utama yang melompat materi
    "trs": [["kalimat", "baris kode"]],   # opsional: tabel "Dari kalimat ke kode" untuk contoh utama baru
    "exs": [{"t": "Judul kasus", "d": "penjelasan singkat (opsional)", "code": "...", "out": "..."}],
    "cx":  [{"t": "Judul kasus nyata", "b": "penjelasan", "code": "...", "out": "..."}],  # ganti seluruh Pendalaman
    "ex":  [["Label tombol", "SELECT ..."]]  # opsional: ganti contoh kueri siap-klik di konsol SQL
  }
}
Semua contoh hanya boleh memakai konsep yang sudah diajarkan sampai pelajaran itu (dicek tools/cek/urutan.py).

Lapisan materi: src/materi/<jalur>.json, juga dikunci dengan id pelajaran, untuk materi yang lebih dalam:
{
  "<id>": {
    "b":    ["### Subjudul", "paragraf HTML", ...],   # ganti seluruh Materi; butir yang diawali "### " tampil sebagai subjudul
    "tambah": ["### Subjudul", "paragraf HTML", ...], # tambahkan di bawah Materi yang sudah ada (materi lama diberi subjudul "Inti materi")
    "cara": [{"t": "Langkah", "d": "penjelasan (HTML)", "code": "...", "lang": "html"}],  # Cara pakai, langkah demi langkah
    "tb":   [{"c": "Judul tabel", "h": ["Kolom", ...], "r": [["isi (HTML)", ...]]}]          # tabel rujukan
  }
}
Kode di "cara" ikut dicek urutan konsepnya oleh tools/cek/urutan.py."""
import json
from pathlib import Path

KUNCI = {"code", "out", "trs", "exs", "cx", "ex"}
KUNCI_MATERI = {"b", "tambah", "cara", "tb"}


def muat(root, track):
    """Gabungkan src/contoh/<jalur>.json dan src/contoh/<jalur>.<bagian>.json (jalur besar dipecah per bagian)."""
    d = Path(root) / "src" / "contoh"
    files = ([d / f"{track}.json"] if (d / f"{track}.json").exists() else []) + sorted(d.glob(f"{track}.*.json"))
    data = {}
    for f in files:
        for lid, c in json.loads(f.read_text()).items():
            if lid in data:
                raise SystemExit(f"{f.name}: id {lid} sudah ada di berkas contoh lain")
            data[lid] = c
    return data


def muat_materi(root, track):
    f = Path(root) / "src" / "materi" / f"{track}.json"
    return json.loads(f.read_text()) if f.exists() else {}


def terapkan_materi(data, bodies, nama="materi"):
    byid = {b["id"]: b for b in bodies.values()}
    for lid, c in data.items():
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"{nama}: id pelajaran tidak dikenal: {lid}")
        asing = set(c) - KUNCI_MATERI
        if asing:
            raise SystemExit(f"{nama}: {lid}: kunci tidak dikenal {sorted(asing)}")
        if c.get("b"):
            b["b"] = c["b"]
        if c.get("tambah"):
            lama = list(b.get("b") or [])
            if lama and not any(x.startswith("### ") for x in lama):
                lama = ["### Inti materi"] + lama
            b["b"] = lama + c["tambah"]
        for x in c.get("cara") or []:
            if not x.get("t") or not x.get("code"):
                raise SystemExit(f"{nama}: {lid}: setiap langkah cara butuh t dan code")
        if c.get("cara"):
            b["cara"] = [{"t": x["t"], "d": x.get("d"), "code": x["code"], "lang": x.get("lang", b.get("lang"))} for x in c["cara"]]
        for x in c.get("tb") or []:
            if not x.get("c") or not x.get("h") or any(len(r) != len(x["h"]) for r in x.get("r", [])):
                raise SystemExit(f"{nama}: {lid}: tabel butuh c, h, dan baris sepanjang h")
        if c.get("tb"):
            b["tb"] = c["tb"]


def terapkan(data, bodies, nama="contoh"):
    byid = {b["id"]: b for b in bodies.values()}
    for lid, c in data.items():
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"{nama}: id pelajaran tidak dikenal: {lid}")
        asing = set(c) - KUNCI
        if asing:
            raise SystemExit(f"{nama}: {lid}: kunci tidak dikenal {sorted(asing)}")
        if c.get("code"):
            b["code"] = c["code"]
            b["out"] = c.get("out")
            b.pop("trc", None)  # jejak langkah lama tidak cocok lagi dengan kode baru
            b.pop("fig", None)
            if c.get("trs"):
                b["trs"] = c["trs"]
            else:
                b.pop("trs", None)
        for e in c.get("exs") or []:
            if not e.get("t") or not e.get("code"):
                raise SystemExit(f"{nama}: {lid}: setiap exs butuh t dan code")
        if c.get("exs"):
            b["exs"] = [{"t": e["t"], "code": e["code"], "out": e.get("out"), "d": e.get("d")} for e in c["exs"]]
        if "ex" in c:
            if not all(isinstance(x, list) and len(x) == 2 for x in c["ex"]):
                raise SystemExit(f"{nama}: {lid}: ex harus berisi pasangan [label, kueri]")
            b["ex"] = c["ex"]
        if "cx" in c:
            deep = b.setdefault("deep", {"ist": [], "cx": []})
            deep["cx"] = [{"t": x["t"], "b": x.get("b", ""), "code": x["code"], "lang": x.get("lang", b.get("lang")), "out": x.get("out")}
                          for x in c["cx"]]
