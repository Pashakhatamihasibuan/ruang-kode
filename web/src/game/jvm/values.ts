/* Nilai runtime interpreter Java.
   int/short/byte = number, long = bigint, boolean = boolean, String = string, null = null,
   double = Dbl, float = Flt, char = Chr, objek pelajar = JObj, array = JArr, objek pustaka = LibObj. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ClassDecl, MethodDecl, FieldDecl, TypeRef } from "./parse";

export class Dbl { constructor(public v: number) {} }
export class Flt { constructor(public v: number) {} }
export class Chr { constructor(public c: number) {} }

let OID = 0;
export function resetIds() { OID = 0; }
export function nextId() { return ++OID; }

export class RClass {
  name: string; bin: string; pkg = ""; decl: ClassDecl | null; sup: RClass | null = null; ifaces: RClass[] = [];
  kind: "class" | "interface" | "enum" | "record";
  builtin = false; isAbstract = false; isStaticNested = true;
  outer: RClass | null = null; env: any = null; inner = new Map<string, RClass>();
  methods = new Map<string, MethodDecl[]>();
  ifields: FieldDecl[] = []; sfields = new Map<string, { v: any; t: TypeRef }>();
  inited = 0; hasClinit = false; enumConsts: JObj[] = []; tparams: string[] = [];
  constructor(name: string, kind: RClass["kind"], decl: ClassDecl | null) { this.name = name; this.bin = name; this.kind = kind; this.decl = decl; }
  isSub(o: RClass): boolean {
    if (this === o) return true;
    if (this.sup && this.sup.isSub(o)) return true;
    return this.ifaces.some((i) => i.isSub(o));
  }
  fqn(): string { return this.pkg ? this.pkg + "." + this.bin : this.bin; }
}

export class JObj {
  f: Record<string, any> = Object.create(null);
  ft: Record<string, TypeRef> = Object.create(null);
  outer: JObj | null = null;
  id = 0;
  enumName?: string; ordinal?: number;
  constructor(public cls: RClass) {}
}

export class JArr {
  id = 0;
  constructor(public et: TypeRef, public a: any[]) {}
}

export abstract class LibObj {
  id = 0;
  abstract jname: string;
}

/** Referensi ke kelas (untuk akses statis): kelas pelajar atau kelas pustaka (Math, Integer, ...). */
export class ClassRef {
  constructor(public cls: RClass | null, public lib: string | null) {}
}

/** Lambda, referensi method, atau objek fungsional pustaka. */
export class JFunc {
  id = 0;
  iface: RClass | null = null;
  /** nama tipe tujuan (mis. IntBinaryOperator), untuk menentukan parameter lambda primitif atau boxed */
  ifn = "";
  constructor(public arity: number, public fn: (args: any[]) => any, public label = "λ") {}
}

export class JThrow extends Error {
  ln = 0; uncaughtRecorded = false; partial = "";
  constructor(public exc: JObj) { super("java exception"); }
}

export const T = (n: string, dims = 0): TypeRef => ({ n, dims, ln: 0 });
export const PRIMS = new Set(["int", "long", "double", "float", "boolean", "char", "byte", "short"]);
export const BOX: Record<string, string> = { int: "Integer", long: "Long", double: "Double", float: "Float", boolean: "Boolean", char: "Character", byte: "Byte", short: "Short" };
export const UNBOX: Record<string, string> = Object.fromEntries(Object.entries(BOX).map(([a, b]) => [b, a]));

export function isNum(v: any): boolean { return typeof v === "number" || typeof v === "bigint" || v instanceof Dbl || v instanceof Flt || v instanceof Chr; }
