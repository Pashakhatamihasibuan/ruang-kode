"""Pelajaran interaktif (game) untuk jalur SQL: setiap query dijalankan dengan SQLite saat build,
lalu dipecah menjadi tahap sesuai urutan eksekusi logis (FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT
-> DISTINCT -> ORDER BY -> LIMIT). Setiap baris membawa id, sehingga adegan 3D bisa menunjukkan baris mana
yang lolos, dibuang, digabung, atau berpindah urutan.

Sumber src/game/<jalur>.json dengan "_kind": "sql", dikunci dengan id pelajaran:
{
  "sql-3-2": {
    "intro": "...", "db": "toko",                    # db opsional (toko, bi, kosong)
    "main": "SELECT ... ;",                          # contoh utama (wajib)
    "missions": [
      {"t": "judul", "brief": "perintah", "code": "SELECT nama FROM produk WHERE harga {A} 50000;",
       "blanks": {"A": [">", "<"]}, "goal": {"sql": "SELECT nama FROM produk WHERE harga > 50000;"}},
      {"t": "judul", "brief": "Berapa baris hasilnya?", "code": "...", "ask": "rows", "choices": ["2", "3", "4"]}
    ]
  }
}
goal: {"sql": "query pembanding"} (hasil harus sama; urutan dicek bila query pembanding memakai ORDER BY)
atau {"rows": n}. Misi tebak: ask = rows (jumlah baris hasil) atau val (nilai sel pertama)."""
import itertools
import json
import re
import sqlite3
from pathlib import Path

MAX_ROWS = 30
KW = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "WINDOW", "ORDER BY", "LIMIT", "OFFSET", "UNION", "INTERSECT", "EXCEPT"]
AGG = re.compile(r"\b(COUNT|SUM|AVG|MIN|MAX|GROUP_CONCAT|TOTAL)\s*\(", re.I)
_SEEDS = {}


def seeds(root):
    if not _SEEDS:
        js = (Path(root) / "web" / "src" / "lib" / "sqle.js").read_text()
        m = re.search(r"const SEED=\{toko:`(.*?)`\};", js, re.S)
        _SEEDS["toko"] = m.group(1)
        for k, v in re.findall(r"SEED\.(\w+)=`(.*?)`;", js, re.S):
            _SEEDS[k] = v
        for k, v in re.findall(r"SEED\.(\w+)='(.*?)';", js, re.S):
            _SEEDS[k] = v
    return _SEEDS


def _db(seed):
    c = sqlite3.connect(":memory:", isolation_level=None)
    c.executescript(seed)
    return c


# ---------------------------------------------------------------- pemecah teks SQL
def _mask(sql):
    """Salinan sql dengan isi string, komentar, dan isi kurung diganti spasi, agar kata kunci tingkat atas mudah dicari."""
    out, depth, i, n = [], 0, 0, len(sql)
    while i < n:
        ch = sql[i]
        if ch == "'" or ch == '"':
            j = i + 1
            while j < n and not (sql[j] == ch and (j + 1 >= n or sql[j + 1] != ch)):
                j += 2 if sql[j] == ch else 1
            out.append(" " * (j + 1 - i)); i = j + 1; continue
        if sql.startswith("--", i):
            j = sql.find("\n", i)
            j = n if j < 0 else j
            out.append(" " * (j - i)); i = j; continue
        if ch == "(":
            depth += 1; out.append("("); i += 1; continue
        if ch == ")":
            depth -= 1; out.append(")"); i += 1; continue
        out.append(ch if depth == 0 else " ")
        i += 1
    return "".join(out)


def statements(code):
    """[(teks, offset)] dipisah titik koma tingkat atas."""
    m = _mask(code)
    res, start = [], 0
    for i, ch in enumerate(m):
        if ch == ";":
            if code[start:i].strip():
                res.append((code[start:i], start))
            start = i + 1
    if code[start:].strip() and _mask(code[start:]).strip():
        res.append((code[start:], start))
    # badan TRIGGER berisi titik koma: gabungkan sampai END
    merged = []
    for s, off in res:
        if merged and re.match(r"\s*CREATE\s+(TEMP\w*\s+)?TRIGGER\b", merged[-1][0], re.I) and not re.search(r"\bEND\s*$", merged[-1][0], re.I):
            merged[-1] = (merged[-1][0] + ";" + s, merged[-1][1])
        else:
            merged.append((s, off))
    res = merged
    out = []
    for s, off in res:
        lead = len(s) - len(s.lstrip())
        body = re.sub(r"^(\s*--[^\n]*\n)+", "", s.strip())
        out.append((body.strip(), off + lead + (len(s.strip()) - len(body))))
    return out


def clauses(stmt):
    """Pecah SELECT tingkat atas. Mengembalikan (awalan WITH, {klausa: (teks, offset)}) atau None bila tidak bisa."""
    m = _mask(stmt)
    prefix = ""
    up = m.upper()
    base = 0
    if re.match(r"\s*WITH\b", up):
        k = [x.start() for x in re.finditer(r"\bSELECT\b", up)]
        if not k:
            return None
        prefix, base = stmt[:k[0]], k[0]
        m, up = m[base:], up[base:]
    pos = []
    for kw in KW:
        pat = r"\b" + kw.replace(" ", r"\s+") + r"\b"
        for x in re.finditer(pat, up):
            pos.append((x.start(), x.end(), kw))
    pos.sort()
    if not pos or pos[0][2] != "SELECT" or pos[0][0] != len(up) - len(up.lstrip()):
        return None
    if [p for p in pos if p[2] in ("UNION", "INTERSECT", "EXCEPT")] or [p for p in pos if p[2] == "SELECT"][1:]:
        return None
    out = {}
    for i, (a, b, kw) in enumerate(pos):
        if kw in out:
            return None
        end = pos[i + 1][0] if i + 1 < len(pos) else len(m)
        out[kw] = (stmt[base + b:base + end].strip(), base + a)
    return prefix, out


def _line(code, off):
    return code.count("\n", 0, off) + 1


def _v(x):
    if x is None:
        return "NULL"
    if isinstance(x, float):
        return repr(round(x, 4)) if x != int(x) or abs(x) > 1e15 else repr(x)
    if isinstance(x, bytes):
        return "<blob>"
    return str(x)


def _q(c, sql):
    cur = c.execute(sql)
    cols = [d[0] for d in cur.description] if cur.description else []
    return cols, [list(r) for r in cur.fetchall()]


def _match(rows, prev, key=lambda r: r):
    """Pasangkan setiap baris dengan baris tahap sebelumnya yang nilainya sama (multiset). Mengembalikan daftar id."""
    pool = {}
    for p in prev:
        pool.setdefault(tuple(key(p)), []).append(p)
    ids = []
    for r in rows:
        lst = pool.get(tuple(r))
        ids.append(lst.pop(0)["id"] if lst else None)
    return ids


def _rows(vals, ids, extra=None):
    out = []
    for k, (v, i) in enumerate(zip(vals, ids)):
        r = {"id": i, "v": [_v(x) for x in v]}
        if extra:
            r.update(extra[k])
        out.append(r)
    return out


def _stage(k, ln, note, cols, rows, title="", **kw):
    st = {"k": k, "ln": ln, "note": note, "cols": cols, "rows": rows[:MAX_ROWS], "more": max(0, len(rows) - MAX_ROWS), "t": title}
    st.update(kw)
    return st


def _short(s, n=48):
    s = " ".join(s.split())
    return s if len(s) <= n else s[: n - 1] + "…"


def select_stages(c, stmt, off, code):
    """Tahap-tahap satu SELECT. Mengembalikan (tahap, hasil akhir (cols, rows))."""
    cl = clauses(stmt)
    final_cols, final_rows = _q(c, stmt)
    ln0 = _line(code, off)
    if not cl or "FROM" not in cl[1]:
        rows = _rows(final_rows, [f"r{i}" for i in range(len(final_rows))])
        return [_stage("result", ln0, "Query dijalankan dan hasilnya disusun menjadi tabel.", final_cols, rows, "Hasil")], (final_cols, final_rows)
    pre, C = cl
    L = lambda kw: _line(code, off + C[kw][1])  # noqa: E731
    sel = C["SELECT"][0]
    distinct = bool(re.match(r"DISTINCT\b", sel, re.I))
    sel_nd = re.sub(r"^DISTINCT\s+", "", sel, flags=re.I)
    frm = C["FROM"][0]
    where = C.get("WHERE", ("", 0))[0]
    W = f" WHERE {where}" if where else ""
    st = []
    joined = bool(re.search(r"\bJOIN\b", _mask(frm), re.I)) or "," in _mask(frm)
    cols, vals = _q(c, f"{pre}SELECT * FROM {frm}")
    base = _rows(vals, [f"r{i}" for i in range(len(vals))])
    tbl = _short(frm, 40)
    st.append(_stage("join" if joined else "from", L("FROM"),
                     (f"JOIN menggabungkan tabel menjadi {len(vals)} baris gabungan." if joined else f"FROM mengambil semua {len(vals)} baris dari tabel {tbl}."),
                     cols, base, tbl))
    cur = base
    if where:
        _, wv = _q(c, f"{pre}SELECT * FROM {frm}{W}")
        ids = _match([tuple(_v(x) for x in r) for r in wv], cur, key=lambda r: r["v"])
        kept = _rows(wv, ids)
        drop = [r["id"] for r in cur if r["id"] not in set(ids)]
        st.append(_stage("where", L("WHERE"), f"WHERE {_short(where)} menyaring: {len(kept)} baris lolos, {len(drop)} dibuang.", cols, kept, tbl, drop=drop))
        cur = kept
    group = C.get("GROUP BY", ("", 0))[0]
    having = C.get("HAVING", ("", 0))[0]
    sel_m = _mask(sel_nd)
    is_agg = bool(group) or (bool(AGG.search(sel_m)) and not re.search(r"\bOVER\b", sel_m, re.I))
    if is_agg:
        gexprs = [x.strip() for x in _split_commas(group)] if group else []
        if gexprs:
            gk, gv = _q(c, f"{pre}SELECT {group}, * FROM {frm}{W}")
            ng = len(gexprs)
            ids = _match([tuple(_v(x) for x in r[ng:]) for r in gv], cur, key=lambda r: r["v"])
            keys, grp_of = {}, {}
            for r, i in zip(gv, ids):
                k = tuple(_v(x) for x in r[:ng])
                keys.setdefault(k, len(keys))
                grp_of[i] = keys[k]
            ordered = sorted(cur, key=lambda r: grp_of.get(r["id"], 0))
            grows = [dict(r, g=grp_of.get(r["id"], 0)) for r in ordered]
            st.append(_stage("group", L("GROUP BY"), f"GROUP BY {_short(group)} mengelompokkan baris menjadi {len(keys)} kelompok.", cols, grows, tbl))
            ac, av = _q(c, f"{pre}SELECT {group}, {sel_nd} FROM {frm}{W} GROUP BY {group}")
            agg_rows = []
            for r in av:
                k = tuple(_v(x) for x in r[:ng])
                gi = keys.get(k, len(keys))
                agg_rows.append({"id": f"g{gi}", "v": [_v(x) for x in r[ng:]], "src": [i for i, g in grp_of.items() if g == gi], "g": gi, "_k": k})
            acols = ac[ng:]
        else:
            keys = {(): 0}
            ac, av = _q(c, f"{pre}SELECT {sel_nd} FROM {frm}{W}")
            agg_rows = [{"id": "g0", "v": [_v(x) for x in av[0]], "src": [r["id"] for r in cur], "g": 0, "_k": ()}] if av else []
            acols = ac
        st.append(_stage("agg", L("SELECT"), f"Fungsi agregat meringkas setiap kelompok menjadi satu baris ({len(agg_rows)} baris).", acols, [_clean(r) for r in agg_rows], "Ringkasan"))
        cur = agg_rows
        if having:
            hc, hv = _q(c, f"{pre}SELECT {group}, {sel_nd} FROM {frm}{W} GROUP BY {group} HAVING {having}")
            keep = {tuple(_v(x) for x in r[:len(gexprs)]) for r in hv}
            kept = [r for r in cur if r["_k"] in keep]
            drop = [r["id"] for r in cur if r["_k"] not in keep]
            st.append(_stage("having", L("HAVING"), f"HAVING {_short(having)} menyaring kelompok: {len(kept)} lolos, {len(drop)} dibuang.", acols, [_clean(r) for r in kept], "Ringkasan", drop=drop))
            cur = kept
        cur_cols = acols
    else:
        sc, sv = _q(c, f"{pre}SELECT {sel_nd}, * FROM {frm}{W}")
        ns = len(sc) - len(cols)
        ids = _match([tuple(_v(x) for x in r[ns:]) for r in sv], cur, key=lambda r: r["v"])
        nrows = _rows([r[:ns] for r in sv], ids)
        if sc[:ns] != cols or len(nrows) != len(cur):
            st.append(_stage("select", L("SELECT"), f"SELECT memilih kolom: {', '.join(sc[:ns])}.", sc[:ns], nrows, "Hasil"))
        cur, cur_cols = nrows, sc[:ns]
        if distinct:
            seen, kept, drop = set(), [], []
            for r in cur:
                t = tuple(r["v"])
                (drop.append(r["id"]) if t in seen else kept.append(r))
                seen.add(t)
            st.append(_stage("distinct", L("SELECT"), f"DISTINCT membuang {len(drop)} baris kembar.", cur_cols, kept, "Hasil", drop=drop))
            cur = kept
    order = C.get("ORDER BY")
    limit = C.get("LIMIT")
    if order:
        no_limit = stmt[: C["LIMIT"][1]] if limit else stmt
        _, ov = _q(c, no_limit)
        ids = _match([tuple(_v(x) for x in r) for r in ov], cur, key=lambda r: r["v"])
        cur2 = _rows(ov, [i or f"o{k}" for k, i in enumerate(ids)])
        st.append(_stage("order", L("ORDER BY"), f"ORDER BY {_short(order[0])} mengurutkan baris.", cur_cols, cur2, "Hasil"))
        cur = cur2
    if limit:
        ids = _match([tuple(_v(x) for x in r) for r in final_rows], cur, key=lambda r: r["v"])
        kept = _rows(final_rows, [i or f"l{k}" for k, i in enumerate(ids)])
        drop = [r["id"] for r in cur if r["id"] not in set(ids)]
        st.append(_stage("limit", L("LIMIT"), f"LIMIT hanya menyisakan {len(kept)} baris teratas.", cur_cols, kept, "Hasil", drop=drop))
        cur = kept
    # tahap terakhir harus sama persis dengan hasil sungguhan
    last = st[-1]
    if [r["v"] for r in last["rows"]] != [[_v(x) for x in r] for r in final_rows][:MAX_ROWS] or last["cols"] != final_cols:
        st.append(_stage("result", ln0, "Hasil akhir query.", final_cols, _rows(final_rows, [f"z{i}" for i in range(len(final_rows))]), "Hasil"))
    st[-1]["final"] = True
    return st, (final_cols, final_rows)


def _clean(r):
    return {k: v for k, v in r.items() if not k.startswith("_")}


def _split_commas(s):
    m = _mask(s)
    out, start = [], 0
    for i, ch in enumerate(m):
        if ch == ",":
            out.append(s[start:i]); start = i + 1
    out.append(s[start:])
    return out


def _table_state(c, t):
    cols, vals = _q(c, f"SELECT rowid AS __rid, * FROM {t}")
    return cols[1:], [{"id": f"t{r[0]}", "v": [_v(x) for x in r[1:]]} for r in vals]


def _schema(c, t):
    info = c.execute(f"PRAGMA table_info({t})").fetchall()
    return [[r[1], r[2] or "", "PK" if r[5] else ("NOT NULL" if r[3] else "")] for r in info]


def run(seed, code):
    """Jalankan semua statement. Mengembalikan {s: tahap, cols, rows (hasil terakhir), err}."""
    c = _db(seed)
    stages, last, err, last_tbl = [], None, None, None
    for stmt, off in statements(code):
        ln = _line(code, off)
        head = _mask(stmt).strip().upper()
        word = head.split()[0] if head else ""
        try:
            if word in ("SELECT", "WITH", "VALUES"):
                st, last = select_stages(c, stmt, off, code)
                stages += st
            elif word in ("INSERT", "UPDATE", "DELETE", "REPLACE"):
                m = re.search(r"^(?:INSERT\s+(?:OR\s+\w+\s+)?INTO|REPLACE\s+INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+([\w.]+)", stmt, re.I)
                t = m.group(1)
                bc, before = _table_state(c, t)
                if not stages or stages[-1].get("t") != t or stages[-1]["k"] not in ("write", "before", "create"):
                    stages.append(_stage("before", ln, f"Isi tabel {t} sebelum diubah: {len(before)} baris.", bc, before, t))
                cur = c.execute(stmt)
                n = cur.rowcount
                ac, after = _table_state(c, t)
                bmap = {r["id"]: r["v"] for r in before}
                hl = [r["id"] for r in after if bmap.get(r["id"]) != r["v"]]
                drop = [r["id"] for r in before if r["id"] not in {x["id"] for x in after}]
                verb = {"INSERT": "menambah", "REPLACE": "menulis", "UPDATE": "mengubah", "DELETE": "menghapus"}[word]
                stages.append(_stage("write", ln, f"{word} {verb} {n} baris di tabel {t}.", ac, after, t, hl=hl, drop=drop))
                last, last_tbl = (ac, [r["v"] for r in after]), t
            elif word in ("CREATE", "ALTER", "DROP"):
                c.execute(stmt)
                m = re.search(r"^(?:CREATE|ALTER|DROP)\s+(?:TEMP\w*\s+)?(TABLE|VIEW|INDEX|TRIGGER)\s+(?:IF\s+(?:NOT\s+)?EXISTS\s+)?([\w.]+)", stmt, re.I)
                kind, name = (m.group(1).upper(), m.group(2)) if m else ("", "")
                if word == "DROP":
                    stages.append(_stage("drop", ln, f"DROP {kind} menghapus {name} beserta isinya.", [], [], name))
                elif kind in ("TABLE",):
                    sc = _schema(c, name)
                    ac, after = _table_state(c, name)
                    stages.append(_stage("create", ln, f"{word} TABLE menyiapkan tabel {name} dengan {len(sc)} kolom.", ac, after, name, schema=sc))
                    last_tbl = name
                elif kind == "VIEW":
                    vc, vv = _q(c, f"SELECT * FROM {name}")
                    stages.append(_stage("create", ln, f"VIEW {name} menyimpan query. Isinya selalu dihitung ulang dari tabel asal.", vc, _rows(vv, [f"v{i}" for i in range(len(vv))]), name))
                elif kind == "TRIGGER":
                    stages.append(_stage("note", ln, f"TRIGGER {name} dipasang. Ia akan berjalan otomatis saat datanya berubah.", [], [], name))
                else:
                    stages.append(_stage("note", ln, f"{word} {kind} {name} selesai.", [], [], name))
            elif word in ("BEGIN", "COMMIT", "END", "ROLLBACK", "SAVEPOINT", "RELEASE"):
                c.execute(stmt)
                note = {"BEGIN": "BEGIN membuka transaksi. Perubahan berikutnya belum permanen.",
                        "COMMIT": "COMMIT menyimpan semua perubahan transaksi secara permanen.",
                        "END": "END menutup transaksi dan menyimpan perubahan.",
                        "ROLLBACK": "ROLLBACK membatalkan perubahan sejak awal transaksi (atau sejak savepoint).",
                        "SAVEPOINT": "SAVEPOINT memasang titik simpan di tengah transaksi.",
                        "RELEASE": "RELEASE melepas savepoint."}[word]
                if word == "ROLLBACK" and last_tbl:
                    ac, after = _table_state(c, last_tbl)
                    stages.append(_stage("tx", ln, note, ac, after, last_tbl, tx=word))
                    last = (ac, [r["v"] for r in after])
                else:
                    stages.append(_stage("tx", ln, note, [], [], last_tbl or "", tx=word))
            else:
                cur = c.execute(stmt)
                if cur.description:
                    cols, vals = [d[0] for d in cur.description], [list(r) for r in cur.fetchall()]
                    stages.append(_stage("result", ln, "Perintah dijalankan.", cols, _rows(vals, [f"x{i}" for i in range(len(vals))]), "Hasil"))
                    last = (cols, vals)
                else:
                    stages.append(_stage("note", ln, f"{word} dijalankan.", [], [], ""))
        except sqlite3.Error as e:
            err = [type(e).__name__, str(e)]
            stages.append(_stage("error", ln, f"Error: {e}", [], [], ""))
            break
    res = {"s": stages, "err": err}
    if last:
        res["cols"] = last[0]
        res["rows"] = [[_v(x) for x in r] for r in last[1]][:MAX_ROWS]
        res["n"] = len(last[1])
    return res


def _same(res, ref, ordered):
    if res["err"] or "rows" not in res:
        return False
    a, b = res["rows"], ref["rows"]
    if len(res["cols"]) != len(ref["cols"]) or res.get("n") != ref.get("n"):
        return False
    return a == b if ordered else sorted(map(tuple, a)) == sorted(map(tuple, b))


def _fill(code, combo):
    for k, v in combo.items():
        code = code.replace("{" + k + "}", v)
    return code


def build(root, src, body, lid):
    seed = seeds(root)[src.get("db", "toko")]
    g = {"kind": "sql", "db": src.get("db", "toko"), "intro": src.get("intro") or "", "parts": src.get("parts") or []}
    main = src.get("main")
    if not main:
        raise SystemExit(f"game {lid}: butuh main")
    r = run(seed, main)
    if r["err"]:
        raise SystemExit(f"game {lid}: contoh utama error {r['err']}")
    g["main"] = {"code": main.strip("\n"), **r}
    ms = []
    for i, m in enumerate(src.get("missions") or []):
        tag = f"game {lid} misi {i + 1}"
        if not m.get("t") or not m.get("code") or not m.get("brief"):
            raise SystemExit(f"{tag}: butuh t, brief, code")
        if m.get("choices"):
            res = run(seed, m["code"])
            if res["err"]:
                raise SystemExit(f"{tag}: kode tebak error {res['err']}")
            ask = m.get("ask", "rows")
            first = res["rows"][0] if res.get("rows") else [""]
            ans = str(res["n"]) if ask == "rows" else first[-1] if ask == "last" else first[0]
            if ans not in m["choices"]:
                raise SystemExit(f"{tag}: jawaban sungguhan {ans!r} tidak ada di pilihan {m['choices']}")
            ms.append({"type": "tebak", "t": m["t"], "brief": m["brief"], "code": m["code"], "choices": m["choices"],
                       "a": m["choices"].index(ans), "run": res, "hint": m.get("hint", ""), "why": m.get("why", "")})
            continue
        blanks = m.get("blanks") or {}
        names = sorted(blanks)
        for n in names:
            if "{" + n + "}" not in m["code"]:
                raise SystemExit(f"{tag}: isian {n} tidak ada di kode")
        goal = m.get("goal") or {}
        ref = run(seed, goal["sql"]) if "sql" in goal else None
        if ref and ref["err"]:
            raise SystemExit(f"{tag}: query pembanding error {ref['err']}")
        ordered = bool(ref) and bool(re.search(r"\bORDER\s+BY\b", _mask(goal["sql"]), re.I))
        runs, n_ok = {}, 0
        for vals in itertools.product(*(blanks[n] for n in names)):
            res = run(seed, _fill(m["code"], dict(zip(names, vals))))
            res["ok"] = _same(res, ref, ordered) if ref else (not res["err"] and res.get("n") == goal.get("rows"))
            n_ok += res["ok"]
            runs["|".join(vals)] = res
        if n_ok == 0:
            raise SystemExit(f"{tag}: tidak ada kombinasi yang benar")
        if n_ok == len(runs):
            raise SystemExit(f"{tag}: semua kombinasi benar, misi terlalu mudah")
        tgt = {"cols": ref["cols"], "rows": ref["rows"], "n": ref["n"]} if ref else {"n": goal.get("rows")}
        ms.append({"type": "isi", "t": m["t"], "brief": m["brief"], "code": m["code"], "blanks": [[n, blanks[n]] for n in names],
                   "goal": tgt, "runs": runs, "hint": m.get("hint", ""), "why": m.get("why", "")})
    g["missions"] = ms
    return g


def codes(src):
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        yield lid, "contoh utama", s.get("main", "")
        for m in s.get("missions") or []:
            if m.get("blanks"):
                for vals in itertools.product(*m["blanks"].values()):
                    yield lid, m["t"], _fill(m["code"], dict(zip(m["blanks"], vals)))
            else:
                yield lid, m["t"], m["code"]


def terapkan(root, track, src, bodies):
    byid = {b["id"]: b for b in bodies.values()}
    for lid, s in src.items():
        if lid.startswith("_"):
            continue
        b = byid.get(lid)
        if not b:
            raise SystemExit(f"src/game/{track}.json: id pelajaran tidak dikenal: {lid}")
        b["game"] = build(root, s, b, lid)
    return len(src)
