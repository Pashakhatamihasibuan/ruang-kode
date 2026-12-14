import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;

import javax.tools.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/**
 * Pelacak langkah Java untuk game Ruang Kode.
 * Masukan (argumen): daftar folder job. Setiap folder berisi src/<Kelas>.java dan berkas "main" (nama kelas utama).
 * Keluaran (stdout): satu baris JSON per job {"dir", "s", "o", "err", "cut", "fin"}.
 * Langkah dicatat dengan JDI: step per baris di kelas milik pelajar, nilai variabel lokal dan field statis.
 */
public class JTrace {
    static final int MAX = Integer.getInteger("jtrace.max", 400);
    static final long TIMEOUT_MS = 15000;
    static final boolean KT = Boolean.getBoolean("jtrace.kt");
    static final String[] EXCL = KT
        ? new String[]{"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*", "jtr.*", "kotlin.*", "kotlinx.*", "org.intellij.*", "org.jetbrains.*"}
        : new String[]{"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*", "jtr.*"};
    /** Kotlin: nama yang dibuat kompiler (lambda, $default, akses properti) tidak ditampilkan sebagai pemanggilan. */
    static boolean accessor(Method m) {
        String n = m.name();
        if (n.matches("component\\d+|copy|copy\\$default|hashCode|equals|toString")) return true;
        if (n.matches("(get|set|is)[A-Z]\\w*")) {
            String f = n.startsWith("is") ? n : Character.toLowerCase(n.charAt(3)) + n.substring(4);
            try { if (m.declaringType().fieldByName(f) != null) return true; } catch (Exception ignored) {}
        }
        return false;
    }
    static boolean hidden(Method m) {
        String n = m.name();
        if (m.isSynthetic() || n.contains("lambda$") || n.contains("$lambda") || n.contains("$")) return true;
        if (!KT) return false;
        if (m.declaringType().name().contains("$") && (n.equals("invokeSuspend") || n.equals("invoke") || n.equals("emit") || n.equals("create"))) return true;
        if (n.matches("component\\d+|copy|hashCode|equals|toString|<clinit>")) return true;
        if (n.matches("(get|set|is)[A-Z]\\w*")) {
            String f = n.startsWith("is") ? n : Character.toLowerCase(n.charAt(3)) + n.substring(4);
            try { if (m.declaringType().fieldByName(f) != null) return true; } catch (Exception ignored) {}
        }
        return false;
    }

    public static void main(String[] args) throws Exception {
        PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8);
        JavaCompiler jc = ToolProvider.getSystemJavaCompiler();
        for (String d : args) {
            String json;
            try {
                json = runJob(jc, Paths.get(d));
            } catch (Throwable t) {
                json = "{\"s\":[],\"o\":\"\",\"err\":[\"InternalError\"," + q(String.valueOf(t)) + "],\"cut\":false,\"fin\":{}}";
            }
            out.println("{\"dir\":" + q(d) + "," + json.substring(1));
        }
    }

    // ---------- kompilasi ----------
    static String runJob(JavaCompiler jc, Path dir) throws Exception {
        String mainCls = Files.readString(dir.resolve("main")).trim();
        int off = Integer.parseInt(Files.readString(dir.resolve("off")).trim());
        Path src = dir.resolve("src"), bin = dir.resolve("bin");
        if (Files.exists(dir.resolve("cerr")))
            return "{\"s\":[],\"o\":\"\",\"err\":[\"CompileError\"," + q(Files.readString(dir.resolve("cerr")).trim()) + "],\"cut\":false,\"fin\":{}}";
        if (Files.exists(dir.resolve("pre"))) {
            List<String> lines0 = Files.readAllLines(src.resolve(Files.readString(dir.resolve("file")).trim()), StandardCharsets.UTF_8);
            return new Tracer(bin, mainCls, lines0, off).run();
        }
        Files.createDirectories(bin);
        List<File> files = new ArrayList<>();
        try (var st = Files.list(src)) { st.forEach(p -> files.add(p.toFile())); }
        DiagnosticCollector<JavaFileObject> diag = new DiagnosticCollector<>();
        try (StandardJavaFileManager fm = jc.getStandardFileManager(diag, Locale.ROOT, StandardCharsets.UTF_8)) {
            boolean ok = jc.getTask(null, fm, diag, List.of("-g", "-d", bin.toString(), "-encoding", "UTF-8", "-nowarn", "-Xlint:none", "--release", "21", "-proc:none"),
                    null, fm.getJavaFileObjectsFromFiles(files)).call();
            if (!ok) {
                String msg = "";
                for (Diagnostic<?> dg : diag.getDiagnostics()) if (dg.getKind() == Diagnostic.Kind.ERROR) { msg = "baris " + (dg.getLineNumber() - off) + ": " + dg.getMessage(Locale.ROOT); break; }
                return "{\"s\":[],\"o\":\"\",\"err\":[\"CompileError\"," + q(msg) + "],\"cut\":false,\"fin\":{}}";
            }
        }
        List<String> lines = Files.readAllLines(src.resolve(Files.readString(dir.resolve("file")).trim()), StandardCharsets.UTF_8);
        return new Tracer(bin, mainCls, lines, off).run();
    }

    // ---------- pelacak ----------
    static class Step {
        int ln; String fn; String k; String g; String l; String o; String ret; String err; int depth; String extra = "";
        String var; Integer it; Boolean c; String cond;
    }

    static class Tracer {
        final Path bin; final String mainCls; final List<String> lines; final int off;
        VirtualMachine vm; ThreadReference mainThread; StepRequest step; MethodExitRequest exitReq; MethodEntryRequest entryReq;
        final List<Step> steps = new ArrayList<>();
        final StringBuilder outBuf = new StringBuilder();
        InputStream procOut;
        boolean cut = false; String err = null; String fin = "{}";
        String[] kindOf; String[] condOf; String[] varOf; int[] blockEnd; boolean[] inl; String[] inlBody;

        Tracer(Path bin, String mainCls, List<String> lines, int off) { this.bin = bin; this.mainCls = mainCls; this.lines = lines; this.off = off; analyse(); }

        void analyse() {
            int n = lines.size();
            inl = new boolean[n + 2]; inlBody = new String[n + 2]; kindOf = new String[n + 2]; condOf = new String[n + 2]; varOf = new String[n + 2]; blockEnd = new int[n + 2];
            for (int i = 0; i < n; i++) {
                String t = lines.get(i).trim();
                String k = "stmt";
                String head = t.startsWith("}") ? t.substring(1).trim() : t;
                if (head.startsWith("if ") || head.startsWith("if(") || head.startsWith("else if")) { k = "if"; condOf[i + 1] = paren(head); }
                else if (head.startsWith("while ") || head.startsWith("while(")) { k = t.startsWith("}") ? "stmt" : "while"; condOf[i + 1] = paren(head); }
                else if (head.startsWith("for ") || head.startsWith("for(")) {
                    k = "for";
                    String p = paren(head);
                    if (p != null) {
                        if (KT && p.contains(" in ")) p = p.substring(0, p.indexOf(" in ")).replace("(", "").replace(")", "").split(",")[0] + "=";
                        String first = p.contains(":") && !p.contains(";") ? p.substring(0, p.indexOf(':')) : (p.contains(";") ? p.substring(0, p.indexOf(';')) : p);
                        first = first.trim();
                        int eq = first.indexOf('=');
                        if (eq > 0) first = first.substring(0, eq).trim();
                        String[] parts = first.split("\\s+");
                        varOf[i + 1] = parts[parts.length - 1];
                    }
                }
                else if (head.startsWith("return")) k = "return";
                else if (head.startsWith("System.out.print") || head.startsWith("IO.print") || (KT && (head.startsWith("println(") || head.startsWith("print(")))) k = "print";
                else if (KT && head.matches("^(va[lr])\\s+\\w+.*=[^=].*")) k = "assign";
                else if (KT && (head.startsWith("when ") || head.startsWith("when("))) { k = "if"; condOf[i + 1] = paren(head); }
                else if (head.matches("^[\\w<>\\[\\], .?]+\\s+\\w+\\s*=[^=].*") || head.matches("^[\\w.\\[\\]]+\\s*([+\\-*/%]?=|\\+\\+|--).*")) k = "assign";
                kindOf[i + 1] = k;
                blockEnd[i + 1] = i + 1;
                if (k.equals("if") || k.equals("while")) {
                    // badan pada baris yang sama (if (x) y = 1) atau when: hasil kondisi tidak bisa ditebak dari baris berikutnya
                    String h2 = stripStr(head);
                    int a = h2.indexOf('('), d = 0, e = -1;
                    for (int c = Math.max(a, 0); a >= 0 && c < h2.length(); c++) { char ch = h2.charAt(c); if (ch == '(') d++; else if (ch == ')') { d--; if (d == 0) { e = c; break; } } }
                    String rest = e >= 0 ? h2.substring(e + 1).trim() : "";
                    if ((!rest.isEmpty() && !rest.startsWith("{")) || head.startsWith("when")) { inl[i + 1] = true; inlBody[i + 1] = head.startsWith("when") ? null : rest; }
                }
                int open = t.lastIndexOf('{');
                if (open >= 0 && countOpen(t) > 0) {
                    int depth = 0;
                    outer:
                    for (int j = i; j < n; j++) {
                        String s = stripStr(lines.get(j));
                        for (int c = (j == i ? 0 : 0); c < s.length(); c++) {
                            char ch = s.charAt(c);
                            if (ch == '{') depth++;
                            else if (ch == '}') { depth--; if (depth == 0 && j > i) { blockEnd[i + 1] = j + 1; break outer; } }
                        }
                        if (j == i && depth <= 0) break;
                    }
                } else if (k.equals("if") || k.equals("for") || k.equals("while")) {
                    blockEnd[i + 1] = i + 2; // satu pernyataan tanpa kurung kurawal di baris berikutnya
                }
            }
        }

        static int countOpen(String t) { String s = stripStr(t); int d = 0; for (char ch : s.toCharArray()) { if (ch == '{') d++; else if (ch == '}') d--; } return d; }
        static String stripStr(String s) { return s.replaceAll("\"([^\"\\\\]|\\\\.)*\"", "\"\"").replaceAll("'([^'\\\\]|\\\\.)'", "''").replaceAll("//.*$", ""); }
        static String paren(String h) {
            int a = h.indexOf('('); if (a < 0) return null;
            int d = 0;
            for (int i = a; i < h.length(); i++) { char c = h.charAt(i); if (c == '(') d++; else if (c == ')') { d--; if (d == 0) return h.substring(a + 1, i).trim(); } }
            return h.substring(a + 1).trim();
        }

        String run() throws Exception {
            LaunchingConnector lc = Bootstrap.virtualMachineManager().defaultConnector();
            Map<String, Connector.Argument> a = lc.defaultArguments();
            a.get("main").setValue("jtr.Run " + mainCls);
            String jtr = Paths.get(System.getProperty("jtrace.home", ".")).toString();
            a.get("options").setValue("-cp " + bin + File.pathSeparator + jtr + System.getProperty("jtrace.cp", "") + " -Xshare:auto -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Xss4m -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -Duser.language=en");
            vm = lc.launch(a);
            Process p = vm.process();
            procOut = p.getInputStream();
            p.getOutputStream().close();
            Thread errDrain = new Thread(() -> { try { p.getErrorStream().transferTo(OutputStream.nullOutputStream()); } catch (IOException ignored) {} });
            errDrain.setDaemon(true); errDrain.start();
            EventRequestManager erm = vm.eventRequestManager();
            ClassPrepareRequest cpr = erm.createClassPrepareRequest();
            cpr.addClassFilter(mainCls);
            cpr.enable();
            // Pengecualian yang ditangkap refleksi (jtr.Run) atau tidak ditangkap = error program pelajar.
            ExceptionRequest ex = erm.createExceptionRequest(null, true, true);
            ex.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
            ex.enable();
            long t0 = System.currentTimeMillis();
            EventQueue q = vm.eventQueue();
            boolean done = false;
            try {
                while (!done) {
                    if (System.currentTimeMillis() - t0 > TIMEOUT_MS) { cut = true; break; }
                    EventSet es = q.remove(1000);
                    if (es == null) continue;
                    for (Event e : es) {
                        if (e instanceof VMDeathEvent || e instanceof VMDisconnectEvent) { done = true; dead = true; break; }
                        if (e instanceof ClassPrepareEvent cpe) {
                            ReferenceType rt = cpe.referenceType();
                            for (Method m : rt.methodsByName("main")) {
                                List<Location> locs;
                                try { locs = m.allLineLocations(); } catch (AbsentInformationException x) { continue; }
                                if (locs.isEmpty()) continue;
                                BreakpointRequest bp = erm.createBreakpointRequest(locs.get(0));
                                bp.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
                                bp.enable();
                            }
                        } else if (e instanceof BreakpointEvent be) {
                            mainThread = be.thread();
                            be.request().disable();
                            step = erm.createStepRequest(mainThread, StepRequest.STEP_LINE, StepRequest.STEP_INTO);
                            for (String x : EXCL) step.addClassExclusionFilter(x);
                            step.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
                            step.enable();
                            exitReq = erm.createMethodExitRequest();
                            exitReq.addThreadFilter(mainThread);
                            for (String x : EXCL) exitReq.addClassExclusionFilter(x);
                            exitReq.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
                            exitReq.enable();
                            entryReq = erm.createMethodEntryRequest();
                            entryReq.addThreadFilter(mainThread);
                            for (String x : EXCL) entryReq.addClassExclusionFilter(x);
                            entryReq.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
                            entryReq.enable();
                            record(be.thread(), be.location(), null, null);
                        } else if (e instanceof StepEvent se) {
                            record(se.thread(), se.location(), null, null);
                        } else if (e instanceof MethodEntryEvent me) {
                            Method m = me.method();
                            if (!isMainMethod(m) && !hidden(m)) record(me.thread(), me.location(), "enter", null);
                        } else if (e instanceof MethodExitEvent mx) {
                            Method m = mx.method();
                            if (!isMainMethod(m) && !hidden(m)) record(mx.thread(), mx.location(), "leave", mx.returnValue());
                        } else if (e instanceof ExceptionEvent xe) {
                            Location cl = xe.catchLocation();
                            if (mainThread == null || !xe.thread().equals(mainThread)) continue;
                            if (cl != null) {
                                String cn = cl.declaringType().name();
                                if (!(cn.startsWith("jdk.internal.reflect") || cn.startsWith("java.lang.reflect") || cn.startsWith("jtr.") || cn.startsWith("java.lang.invoke"))) continue;
                            }
                            ObjectReference exc = xe.exception();
                            String name = exc.referenceType().name();
                            name = name.substring(name.lastIndexOf('.') + 1);
                            String msg = "";
                            Location ul0 = userLocation(xe.thread());
                            Value mv = invoke(exc, xe.thread(), "getMessage", "()Ljava/lang/String;");
                            if (mv instanceof StringReference sr) msg = sr.value();
                            err = "[" + q(name) + "," + q(msg) + "]";
                            Location loc = xe.location();
                            drain();
                            Step s = new Step();
                            Location ul = ul0;
                            s.ln = ul != null ? ul.lineNumber() - off : (steps.isEmpty() ? 1 : steps.get(steps.size() - 1).ln);
                            s.fn = steps.isEmpty() ? "" : steps.get(steps.size() - 1).fn;
                            s.k = "error"; s.g = steps.isEmpty() ? "{}" : steps.get(steps.size() - 1).g; s.l = steps.isEmpty() ? null : steps.get(steps.size() - 1).l;
                            s.o = outBuf.toString(); s.err = err;
                            steps.add(s);
                            done = true;
                            break;
                        }
                        if (steps.size() >= MAX) { cut = true; done = true; break; }
                    }
                    if (!done) es.resume();
                }
            } catch (VMDisconnectedException ignored) {
                dead = true;
            } catch (Exception ex2) {
                if (err == null) err = "[\"InternalError\"," + q(String.valueOf(ex2)) + "]";
            } finally {
                if (!steps.isEmpty() && !"error".equals(steps.get(steps.size() - 1).k) && !cut) {
                    // biarkan program selesai agar keluaran lengkap
                }
                try { if (!dead) vm.exit(0); } catch (Exception ignored) {}
                try { p.waitFor(java.util.concurrent.TimeUnit.SECONDS.toMillis(5), java.util.concurrent.TimeUnit.MILLISECONDS); } catch (Exception ignored) {}
                drainAll();
                p.destroyForcibly();
            }
            if (!cut && err == null && !steps.isEmpty()) {
                // pastikan keluaran akhir tercermin di langkah terakhir
                Step last = steps.get(steps.size() - 1);
                if (!outBuf.toString().equals(last.o)) {
                    Step s = new Step();
                    s.ln = last.ln; s.fn = ""; s.k = "stmt"; s.g = lastMainG; s.l = null; s.o = outBuf.toString();
                    steps.add(s);
                }
            }
            post();
            StringBuilder sb = new StringBuilder("{\"s\":[");
            for (int i = 0; i < steps.size(); i++) { if (i > 0) sb.append(','); sb.append(json(steps.get(i))); }
            sb.append("],\"o\":").append(q(outBuf.toString())).append(",\"err\":").append(err == null ? "null" : err)
              .append(",\"cut\":").append(cut).append(",\"fin\":").append(lastMainG == null ? "{}" : lastMainG).append('}');
            return sb.toString();
        }

        String lastMainG = "{}";
        boolean dead = false;

        boolean isMainMethod(Method m) {
            String c = m.declaringType().name();
            if (m.name().equals("main") && c.equals(mainCls)) return true;
            // Kotlin: badan runBlocking { } di main dijalankan oleh kelas continuation MainKt$main$1
            return KT && c.matches(java.util.regex.Pattern.quote(mainCls) + "\\$main\\$\\d+") && (m.name().equals("invokeSuspend") || m.name().equals("invoke"));
        }
        /** Nama yang ditampilkan untuk fungsi yang sedang berjalan. */
        String fnName(Method m) {
            if (m.isConstructor()) return "new " + simple(m.declaringType().name());
            String n = m.name(), c = m.declaringType().name();
            if (KT && c.contains("$") && (n.equals("invokeSuspend") || n.equals("invoke") || n.equals("emit"))) {
                String[] p = c.substring(c.lastIndexOf('.') + 1).split("\\$");
                return p.length == 3 && !p[1].equals("main") ? p[1] : "lambda";
            }
            if (n.contains("lambda$") || n.contains("$lambda")) return "lambda";
            return n;
        }

        Location userLocation(ThreadReference t) {
            try {
                for (StackFrame f : t.frames()) {
                    String n = f.location().declaringType().name();
                    if (!excluded(n)) return f.location();
                }
            } catch (Exception ignored) {}
            return null;
        }

        static boolean excluded(String n) {
            for (String e : EXCL) if (n.startsWith(e.substring(0, e.length() - 1))) return true;
            return false;
        }

        void drain() {
            try {
                int n;
                byte[] buf = new byte[8192];
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                while ((n = procOut.available()) > 0) {
                    int r = procOut.read(buf, 0, Math.min(n, buf.length));
                    if (r <= 0) break;
                    bo.write(buf, 0, r);
                }
                if (bo.size() > 0) outBuf.append(bo.toString(StandardCharsets.UTF_8));
            } catch (IOException ignored) {}
        }

        void drainAll() {
            try { outBuf.append(new String(procOut.readAllBytes(), StandardCharsets.UTF_8)); } catch (IOException ignored) {}
        }

        void record(ThreadReference t, Location loc, String kind, Value ret) throws Exception {
            String cls = loc.declaringType().name();
            if (excluded(cls)) return;
            int ln = loc.lineNumber();
            if (ln < 0) return;
            if (ln - off < 1 || ln > lines.size()) return;
            if (kind == null && KT && !isMainMethod(loc.method()) && accessor(loc.method())) return; // kode inline Kotlin memakai nomor baris palsu di luar berkas
            drain();
            if (step != null) step.disable();
            if (exitReq != null) exitReq.disable();
            if (entryReq != null) entryReq.disable();
            try {
                Step s = new Step();
                Method m = loc.method();
                s.ln = ln - off;
                s.depth = t.frameCount();
                boolean inMain = isMainMethod(m);
                String fn = inMain ? "" : fnName(m);
                s.fn = fn;
                // Ambil semua nilai dari bingkai dulu: invokeMethod (toString dsb.) membatalkan StackFrame.
                List<String> gN = new ArrayList<>(); List<Value> gV = new ArrayList<>();
                ReferenceType mainType = null;
                for (ReferenceType rt : vm.classesByName(mainCls)) mainType = rt;
                if (mainType != null) {
                    for (Field f : mainType.allFields()) {
                        if (!f.isStatic() || f.isSynthetic() || f.name().contains("$")) continue;
                        try { gV.add(mainType.getValue(f)); gN.add(f.name()); } catch (Exception ignored) {}
                    }
                }
                for (StackFrame f : t.frames()) {
                    if (!isMainMethod(f.location().method())) continue;
                    try {
                        for (LocalVariable lv : f.visibleVariables()) {
                            if (lv.name().equals("args") || lv.name().contains("$")) continue;
                            gN.add(lv.name()); gV.add(f.getValue(lv));
                        }
                    } catch (AbsentInformationException ignored) {}
                    break;
                }
                List<String> lN = new ArrayList<>(); List<Value> lV = new ArrayList<>();
                if (!inMain) {
                    StackFrame f0 = t.frame(0);
                    ObjectReference self = f0.thisObject();
                    if (self != null && !(KT && m.declaringType().name().contains("$"))) { lN.add("this"); lV.add(self); }
                    try {
                        for (LocalVariable lv : f0.visibleVariables()) { if (lv.name().contains("$")) continue; lN.add(lv.name()); lV.add(f0.getValue(lv)); }
                    } catch (AbsentInformationException ignored) {}
                }
                StringBuilder g = new StringBuilder("{");
                for (int i = 0; i < gN.size(); i++) { if (i > 0) g.append(','); g.append(q(gN.get(i))).append(':').append(val(gV.get(i), t, 0)); }
                g.append('}');
                s.g = g.toString();
                if (inMain) lastMainG = s.g;
                if (!inMain) {
                    StringBuilder l = new StringBuilder("{");
                    for (int i = 0; i < lN.size(); i++) { if (i > 0) l.append(','); l.append(q(lN.get(i))).append(':').append(val(lV.get(i), t, 0)); }
                    l.append('}');
                    s.l = l.toString();
                }
                s.o = outBuf.toString();
                if (kind != null) {
                    s.k = kind;
                    if (kind.equals("enter")) {
                        try { s.ln = m.allLineLocations().get(0).lineNumber() - off; } catch (Exception ignored) {}
                    }
                    if (ret != null || kind.equals("leave")) s.ret = (m.returnTypeName().equals("void") || m.isConstructor() || ret instanceof VoidValue) ? null : val(ret, t, 0);
                } else {
                    int sl = ln;
                    s.k = sl < kindOf.length && kindOf[sl] != null ? kindOf[sl] : "stmt";
                    if (sl < condOf.length && condOf[sl] != null) s.cond = condOf[sl];
                    if (sl < varOf.length && varOf[sl] != null) s.var = varOf[sl];
                }
                steps.add(s);
            } finally {
                if (step != null) step.enable();
                if (exitReq != null) exitReq.enable();
                if (entryReq != null) entryReq.enable();
            }
        }

        // isi c (if/while) dan it (for/while) berdasarkan langkah berikutnya di bingkai yang sama
        void post() {
            Map<String, Integer> iter = new HashMap<>();
            for (int i = 0; i < steps.size(); i++) {
                Step s = steps.get(i);
                if (s.k == null) continue;
                if (!(s.k.equals("if") || s.k.equals("while") || s.k.equals("for"))) continue;
                Step nx = null;
                for (int j = i + 1; j < steps.size(); j++) {
                    Step c = steps.get(j);
                    if (c.depth == s.depth && !"enter".equals(c.k) && !"leave".equals(c.k)) { nx = c; break; }
                    if (c.depth < s.depth) break;
                }
                int L = s.ln + off, E = L < blockEnd.length ? blockEnd[L] : L;
                boolean inside = nx != null && nx.ln + off > L && nx.ln + off <= E;
                if (E == L) inside = false;
                String key = s.depth + ":" + s.fn + ":" + s.ln;
                if (L < inl.length && inl[L]) {
                    // badan di baris yang sama: tebak hasil kondisi dari akibatnya
                    String body = inlBody[L];
                    if (!s.k.equals("if") || body == null || body.matches("^(break|continue)\\b.*")) continue;
                    Step n1 = i + 1 < steps.size() ? steps.get(i + 1) : null;
                    if (body.matches("^(return|throw)\\b.*")) {
                        s.c = n1 != null && (("leave".equals(n1.k) && n1.depth == s.depth) || "error".equals(n1.k));
                    } else if (n1 != null && "enter".equals(n1.k) && n1.depth > s.depth) {
                        s.c = true;
                    } else {
                        java.util.regex.Matcher tm = java.util.regex.Pattern.compile("^(?:this\\.)?(\\w+)\\s*(?:\\[[^\\]]*\\]\\s*)?(?:[+\\-*/%]?=(?!=)|\\+\\+|--|\\.)").matcher(body);
                        boolean ch;
                        if (nx == null) ch = false;
                        else if (!java.util.Objects.equals(nx.o, s.o)) ch = true;
                        else if (tm.find()) {
                            String v = tm.group(1);
                            String a0 = s.fn.isEmpty() ? s.g : s.l, a1 = s.fn.isEmpty() ? nx.g : nx.l;
                            ch = !java.util.Objects.equals(field(a0, v), field(a1, v));
                            if (!ch && field(a0, "this") != null) ch = !java.util.Objects.equals(field(a0, "this"), field(a1, "this"));
                        } else ch = false;
                        if (nx == null && n1 != null && "error".equals(n1.k)) ch = true;
                        s.c = ch;
                    }
                    continue;
                }
                if (s.k.equals("if")) { s.c = inside; }
                else {
                    if (s.k.equals("while")) s.c = inside;
                    if (inside) { int n = iter.getOrDefault(key, 0) + 1; iter.put(key, n); s.it = n; }
                    else { s.it = 0; iter.remove(key); }
                }
            }
        }

        /** Nilai mentah kunci tingkat atas di objek JSON (tanpa pustaka JSON). */
        static String field(String js, String key) {
            if (js == null) return null;
            String k = "\"" + key + "\":";
            int d = 0; boolean str = false;
            for (int i = 0; i < js.length(); i++) {
                char ch = js.charAt(i);
                if (str) { if (ch == '\\') i++; else if (ch == '"') str = false; continue; }
                if (ch == '{' || ch == '[') d++;
                else if (ch == '}' || ch == ']') d--;
                else if (ch == '"') {
                    if (d == 1 && js.startsWith(k, i)) {
                        int st = i + k.length(), e = st, dd = 0; boolean s2 = false;
                        for (; e < js.length(); e++) {
                            char c2 = js.charAt(e);
                            if (s2) { if (c2 == '\\') e++; else if (c2 == '"') s2 = false; continue; }
                            if (c2 == '"') s2 = true;
                            else if (c2 == '{' || c2 == '[') dd++;
                            else if (c2 == '}' || c2 == ']') { if (dd == 0) break; dd--; }
                            else if (c2 == ',' && dd == 0) break;
                        }
                        return js.substring(st, e);
                    }
                    str = true;
                }
            }
            return null;
        }

        String json(Step s) {
            StringBuilder b = new StringBuilder("{\"ln\":").append(s.ln).append(",\"fn\":").append(q(s.fn)).append(",\"g\":").append(s.g).append(",\"o\":").append(q(s.o)).append(",\"k\":").append(q(s.k));
            if (s.l != null) b.append(",\"l\":").append(s.l);
            if (s.ret != null) b.append(",\"ret\":").append(s.ret);
            if (s.err != null) b.append(",\"err\":").append(s.err);
            if (s.cond != null) b.append(",\"cond\":").append(q(s.cond));
            if (s.c != null) b.append(",\"c\":").append(s.c);
            if (s.it != null) b.append(",\"it\":").append(s.it);
            if (s.var != null) b.append(",\"var\":").append(q(s.var));
            return b.append('}').toString();
        }

        // ---------- nilai ----------
        String val(Value v, ThreadReference t, int depth) {
            try { return val0(v, t, depth); } catch (Exception e) { return "[" + q("?") + "," + q("object") + "]"; }
        }

        String val0(Value v, ThreadReference t, int depth) throws Exception {
            if (v == null) return "[\"null\",\"null\"]";
            if (v instanceof BooleanValue b) return "[" + q(String.valueOf(b.value())) + ",\"boolean\"]";
            if (v instanceof CharValue c) return "[" + q("'" + c.value() + "'") + ",\"char\"]";
            if (v instanceof DoubleValue d) return "[" + q(Double.toString(d.value())) + ",\"double\"]";
            if (v instanceof FloatValue f) return "[" + q(Float.toString(f.value())) + ",\"float\"]";
            if (v instanceof PrimitiveValue p) return "[" + q(p.toString()) + "," + q(p.type().name()) + "]";
            if (v instanceof StringReference s) return "[" + q(quote(s.value())) + ",\"String\"]";
            if (v instanceof ArrayReference a) {
                int n = a.length();
                List<Value> vs = a.getValues(0, Math.min(n, 12));
                StringBuilder r = new StringBuilder("["), items = new StringBuilder("[");
                for (int i = 0; i < vs.size(); i++) {
                    String one = depth < 1 ? val(vs.get(i), t, depth + 1) : "[\"…\",\"object\"]";
                    if (i > 0) { r.append(", "); items.append(','); }
                    r.append(reprOf(one));
                    items.append(one);
                }
                if (n > 12) r.append(", …");
                r.append(']');
                items.append(']');
                String tn = simple(a.referenceType().name());
                return "[" + q(r.toString()) + "," + q(tn) + ",{\"items\":" + items + ",\"n\":" + n + "}]";
            }
            if (v instanceof ObjectReference o) {
                ReferenceType rt = o.referenceType();
                String cn = rt.name();
                String sn = simple(cn);
                if (cn.contains("$$Lambda") || cn.contains("$Lambda")) return "[\"λ\",\"function\"]";
                if (rt instanceof ClassType ct && isEnum(ct)) {
                    Value nm = o.getValue(findField(rt, "name"));
                    return "[" + q(((StringReference) nm).value()) + "," + q(sn) + "]";
                }
                if (excluded(cn) && (isA(rt, "java.lang.Thread"))) {
                    Value nm = invoke(o, t, "getName", "()Ljava/lang/String;");
                    return "[" + q("Thread " + (nm instanceof StringReference sr ? sr.value() : "?")) + ",\"Thread\"]";
                }
                if (excluded(cn) && (isA(rt, "java.util.concurrent.Executor") || isA(rt, "java.util.concurrent.Future") || isA(rt, "java.util.Scanner"))) {
                    // toString-nya memuat status yang bergantung waktu atau alamat memori
                    return "[" + q(sn) + "," + q(sn) + "]";
                }
                if (excluded(cn)) {
                    String str = invokeToString(o, t);
                    String extra = "";
                    if (depth < 1 && isA(rt, "java.util.Collection")) {
                        Value arr = invoke(o, t, "toArray", "()[Ljava/lang/Object;");
                        if (arr instanceof ArrayReference ar) {
                            StringBuilder items = new StringBuilder("[");
                            List<Value> vs = ar.getValues(0, Math.min(ar.length(), 12));
                            for (int i = 0; i < vs.size(); i++) { if (i > 0) items.append(','); items.append(val(vs.get(i), t, depth + 1)); }
                            items.append(']');
                            extra = ",{\"items\":" + items + ",\"n\":" + ar.length() + "}";
                        }
                    } else if (depth < 1 && isA(rt, "java.util.Map")) {
                        Value es = invoke(o, t, "entrySet", "()Ljava/util/Set;");
                        if (es instanceof ObjectReference eso) {
                            Value arr = invoke(eso, t, "toArray", "()[Ljava/lang/Object;");
                            if (arr instanceof ArrayReference ar) {
                                StringBuilder pairs = new StringBuilder("[");
                                List<Value> vs = ar.getValues(0, Math.min(ar.length(), 8));
                                for (int i = 0; i < vs.size(); i++) {
                                    ObjectReference en = (ObjectReference) vs.get(i);
                                    String kk = val(invoke(en, t, "getKey", "()Ljava/lang/Object;"), t, 1);
                                    String vv = val(invoke(en, t, "getValue", "()Ljava/lang/Object;"), t, 1);
                                    if (i > 0) pairs.append(',');
                                    pairs.append('[').append(q(reprOf(kk))).append(',').append(q(reprOf(vv))).append(',').append(q(typeOf(vv))).append(']');
                                }
                                pairs.append(']');
                                extra = ",{\"pairs\":" + pairs + ",\"n\":" + ar.length() + "}";
                            }
                        }
                    }
                    String tn = sn;
                    if (cn.equals("java.lang.Integer") || cn.equals("java.lang.Long") || cn.equals("java.lang.Short") || cn.equals("java.lang.Byte")) tn = sn;
                    return "[" + q(cut(str, 60)) + "," + q(tn) + extra + "]";
                }
                // objek milik pelajar: tampilkan field
                StringBuilder r = new StringBuilder(sn + (KT ? "(" : "{")), pairs = new StringBuilder("[");
                int i = 0;
                for (Field f : rt.allFields()) {
                    if (f.isStatic() || f.isSynthetic() || f.name().contains("$")) continue;
                    String one = depth < 1 ? val(o.getValue(f), t, depth + 1) : "[\"…\",\"object\"]";
                    if (i > 0) { r.append(", "); pairs.append(','); }
                    r.append(f.name()).append('=').append(reprOf(one));
                    pairs.append('[').append(q(f.name())).append(',').append(q(reprOf(one))).append(',').append(q(typeOf(one))).append(']');
                    i++;
                }
                r.append(KT ? ')' : '}');
                pairs.append(']');
                return "[" + q(cut(r.toString(), 60)) + ",\"obj\",{\"cls\":" + q(sn) + ",\"attrs\":" + pairs + "}]";
            }
            return "[" + q(String.valueOf(v)) + ",\"object\"]";
        }

        static String reprOf(String one) { int a = one.indexOf('"'), b = indexEndStr(one, a); return unq(one.substring(a, b + 1)); }
        static String typeOf(String one) { int a = one.indexOf('"'), b = indexEndStr(one, a); int c = one.indexOf('"', b + 1), d = indexEndStr(one, c); return unq(one.substring(c, d + 1)); }
        static int indexEndStr(String s, int a) { for (int i = a + 1; i < s.length(); i++) { char ch = s.charAt(i); if (ch == '\\') { i++; continue; } if (ch == '"') return i; } return s.length() - 1; }
        static String unq(String s) {
            StringBuilder b = new StringBuilder();
            for (int i = 1; i < s.length() - 1; i++) {
                char c = s.charAt(i);
                if (c == '\\' && i + 1 < s.length() - 1) {
                    char n = s.charAt(++i);
                    switch (n) { case 'n' -> b.append('\n'); case 't' -> b.append('\t'); case 'r' -> b.append('\r'); case 'u' -> { b.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16)); i += 4; } default -> b.append(n); }
                } else b.append(c);
            }
            return b.toString();
        }

        static boolean isEnum(ClassType ct) { ClassType s = ct.superclass(); return s != null && s.name().equals("java.lang.Enum"); }
        static boolean isA(ReferenceType rt, String iface) {
            if (rt instanceof ClassType ct) {
                for (InterfaceType it : ct.allInterfaces()) if (it.name().equals(iface)) return true;
                for (ClassType c = ct; c != null; c = c.superclass()) if (c.name().equals(iface)) return true;
            }
            return false;
        }

        String invokeToString(ObjectReference o, ThreadReference t) {
            Value v = invoke(o, t, "toString", "()Ljava/lang/String;");
            String r = v instanceof StringReference s ? s.value() : simple(o.referenceType().name());
            // buang bagian yang berubah tiap run sebelum teks dipotong
            return r.replaceAll("[\\w$.]*\\$\\$Lambda(?:/0x[0-9a-f]+)?@[0-9a-f]+", "λ").replaceAll("@[0-9a-f]{4,8}\\b", "");
        }

        Value invoke(ObjectReference o, ThreadReference t, String name, String sig) {
            try {
                Method m = o.referenceType().methodsByName(name, sig).stream().findFirst().orElse(null);
                if (m == null && o.referenceType() instanceof ClassType ct) m = ct.concreteMethodByName(name, sig);
                if (m == null) return null;
                return o.invokeMethod(t, m, List.of(), ObjectReference.INVOKE_SINGLE_THREADED);
            } catch (Exception e) { return null; }
        }
    }

    static Field findField(ReferenceType rt, String name) {
        for (Field f : rt.allFields()) if (f.name().equals(name)) return f;
        return null;
    }

    static String simple(String n) {
        if (n.startsWith("java.util.ImmutableCollections$List") || n.equals("java.util.Arrays$ArrayList")) return "List";
        if (n.startsWith("java.util.ImmutableCollections$Set")) return "Set";
        if (n.startsWith("java.util.ImmutableCollections$Map")) return "Map";
        String s = n.substring(n.lastIndexOf('.') + 1);
        if (s.contains("$")) s = s.substring(s.lastIndexOf('$') + 1);
        return s.replaceFirst("^[0-9]+", "");
    }

    static String cut(String s, int n) { return s.length() > n ? s.substring(0, n - 1) + "…" : s; }

    static String quote(String s) { return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\t", "\\t") + "\""; }

    static String q(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                default -> { if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c); }
            }
        }
        return b.append('"').toString();
    }
}
