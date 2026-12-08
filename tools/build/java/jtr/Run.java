package jtr;

import java.io.FileDescriptor;
import java.io.FileOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

/** Menjalankan main milik pelajar dengan System.out tanpa buffer agar keluaran langsung terbaca pelacak. */
public final class Run {
    public static void main(String[] a) throws Throwable {
        System.setOut(new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8));
        Class<?> c = Class.forName(a[0]);
        try {
            c.getMethod("main", String[].class).invoke(null, (Object) new String[0]);
        } catch (java.lang.reflect.InvocationTargetException e) {
            throw e.getCause();
        }
    }
}
