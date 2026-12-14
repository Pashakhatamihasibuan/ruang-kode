<?php
// Pelacak langkah PHP untuk game interaktif (dipanggil oleh tools/build/game_native.py).
// php ptrace.php main.php -> RK_DIR/res.json
// Kode pelajar diberi titik rekam \RKT::t(__LINE__, get_defined_vars()) sebelum setiap pernyataan, memakai
// tokenizer PHP agar nomor baris tidak bergeser. `return x;` menjadi `return \RKT::r(x);` untuk mencatat nilai kembali.

final class RKCut extends Error {}

final class RKT
{
    public static array $steps = [];
    public static int $max = 400;
    public static ?int $base = null;
    public static array $rets = [];
    public static string $file = '';

    public static function val($v, int $d = 0): array
    {
        if (is_int($v)) return [(string)$v, 'int'];
        if (is_float($v)) {
            $s = var_export($v, true);
            return [$s, 'float'];
        }
        if (is_bool($v)) return [$v ? 'true' : 'false', 'bool'];
        if ($v === null) return ['null', 'null'];
        if (is_string($v)) return [json_encode(mb_substr($v, 0, 200), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 'string'];
        if (is_array($v)) {
            $n = count($v);
            if (array_is_list($v)) {
                $items = [];
                foreach (array_slice($v, 0, 24) as $x) $items[] = $d < 2 ? array_slice(self::val($x, $d + 1), 0, 2) : ['…', 'object'];
                return ['[' . implode(', ', array_map(fn($i) => $i[0], array_slice($items, 0, 12))) . ($n > 12 ? ', …' : '') . ']', 'array', ['items' => $items, 'n' => $n]];
            }
            $pairs = [];
            foreach (array_slice($v, 0, 24, true) as $k => $x) {
                $r = $d < 2 ? self::val($x, $d + 1) : ['…', 'object'];
                $pairs[] = [is_int($k) ? (string)$k : json_encode($k, JSON_UNESCAPED_UNICODE), $r[0], $r[1]];
            }
            return ['[' . implode(', ', array_map(fn($p) => $p[0] . ' => ' . $p[1], array_slice($pairs, 0, 6))) . ($n > 6 ? ', …' : '') . ']', 'array', ['pairs' => $pairs, 'n' => $n]];
        }
        if ($v instanceof UnitEnum) {
            return [(new ReflectionClass($v))->getShortName() . '::' . $v->name, 'enum'];
        }
        if ($v instanceof Closure) return ['fungsi', 'Closure'];
        if (is_object($v)) {
            $cls = (new ReflectionClass($v))->getShortName();
            $attrs = [];
            if ($d < 2) {
                foreach ((array)$v as $k => $x) {
                    $k = preg_replace('/^\0.*\0/', '', (string)$k);
                    $r = self::val($x, $d + 1);
                    $attrs[] = [$k, $r[0], $r[1]];
                }
            }
            $body = implode(', ', array_map(fn($a) => $a[0] . '=' . $a[1], array_slice($attrs, 0, 6)));
            return [$cls . '{' . $body . '}', 'obj', ['cls' => $cls, 'attrs' => $attrs]];
        }
        return [gettype($v), gettype($v)];
    }

    public static function vars(array $vs): array
    {
        $out = [];
        foreach ($vs as $k => $v) {
            if (str_starts_with((string)$k, '__rk')) continue;
            $out[$k] = self::val($v);
        }
        return $out;
    }

    private static function frame(): array
    {
        $bt = debug_backtrace(DEBUG_BACKTRACE_PROVIDE_OBJECT);
        // [0] = panggilan RKT::t/r, [1] = fungsi yang memanggilnya
        $depth = count($bt);
        $f = $bt[2] ?? [];
        $fn = $f['function'] ?? '';
        if (in_array($fn, ['include', 'require', '__rk_run'], true)) $fn = '';
        elseif (isset($f['class']) && $f['class'] !== '') $fn = (new ReflectionClass($f['class']))->getShortName() . ($f['type'] ?? '::') . $fn;
        if (str_contains($fn, '{closure')) $fn = 'fungsi anonim';
        $obj = $f['object'] ?? null;
        if (self::$base === null) self::$base = $depth;
        return [$depth - self::$base + 1, $fn, $obj];
    }

    public static array $main = [];

    public static function t(int $ln, array $vs): void
    {
        if (count(self::$steps) >= self::$max) throw new RKCut();
        [$depth, $fn, $obj] = self::frame();
        $s = ['ln' => $ln, 'fn' => $fn, 'depth' => $depth, 'o' => ob_get_contents() ?: ''];
        if ($fn === '' && $depth === 1) {
            self::$main = self::vars($vs);
            $s['g'] = self::$main;
        } else {
            $s['g'] = self::$main;
            $l = self::vars($vs);
            if ($obj !== null) $l = ['this' => self::val($obj)] + $l;
            $s['l'] = $l;
        }
        self::$steps[] = $s;
    }

    public static function r($v)
    {
        [$depth] = self::frame();
        self::$rets[] = [count(self::$steps), $depth, self::val($v)];
        return $v;
    }
}

function __rk_instrument(string $code): string
{
    $toks = token_get_all($code);
    $n = count($toks);
    $id = fn($t) => is_array($t) ? $t[0] : $t;
    $out = '';
    $ctx = ['stmt']; // jenis setiap kurung kurawal yang terbuka: stmt | class | expr | switch
    $paren = 0;
    $stmtStart = true;  // token berikutnya adalah awal pernyataan
    $header = [];       // token sejak awal pernyataan terakhir
    $retOpen = [];      // kedalaman kurung saat `return \RKT::r(` dibuka
    $label = false;     // sedang di label case ... :
    $savedParen = [];
    $loopLine = null;
    $wraps = [];
    $skipStart = [T_CASE, T_DEFAULT, T_ELSE, T_ELSEIF, T_CATCH, T_FINALLY, T_NAMESPACE, T_USE, T_DECLARE,
        T_CLASS, T_INTERFACE, T_TRAIT, T_ENUM, T_FUNCTION, T_ABSTRACT, T_FINAL, T_READONLY, T_ATTRIBUTE, T_INLINE_HTML,
        T_CLOSE_TAG, T_OPEN_TAG];
    for ($i = 0; $i < $n; $i++) {
        $t = $toks[$i];
        $k = $id($t);
        $txt = is_array($t) ? $t[1] : $t;
        $ws = in_array($k, [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT], true);
        if ($stmtStart && !$ws) {
            $top = end($ctx);
            $isWhileAfterDo = false;
            if ($k === T_WHILE) {
                // `} while (...)` milik do-while
                for ($j = strlen($out) - 1; $j >= 0 && ctype_space($out[$j]); $j--);
                $isWhileAfterDo = $j >= 0 && $out[$j] === '}' && !empty($GLOBALS['__rk_do_close']);
            }
            if (in_array($top, ['stmt', 'switch'], true) && $paren === 0 && !in_array($k, $skipStart, true) && $k !== '}' && $k !== ')' && !$isWhileAfterDo
                && !($top === 'switch' && !in_array($k, [T_CASE, T_DEFAULT], true) && !$GLOBALS['__rk_case_open'])) {
                $line = is_array($t) ? $t[2] : null;
                if ($line === null) {
                    for ($j = $i + 1; $j < $n && !is_array($toks[$j]); $j++);
                    $line = is_array($toks[$j] ?? null) ? $toks[$j][2] : 1;
                }
                if (in_array($k, [T_FOR, T_FOREACH, T_WHILE], true)) $loopLine = $line;
                else $out .= '\RKT::t(' . $line . ', get_defined_vars()); ';
            }
            if (in_array($k, [T_CASE, T_DEFAULT], true)) $label = true;
            $stmtStart = false;
            $header = [];
        }
        if (!$ws) $header[] = $k;
        $out .= $txt;
        if ($k === T_RETURN) {
            for ($j = $i + 1; $j < $n && in_array($id($toks[$j]), [T_WHITESPACE, T_COMMENT], true); $j++);
            if (($toks[$j] ?? ';') !== ';') {
                $out .= ' \RKT::r(';
                $retOpen[] = $paren;
            }
            continue;
        }
        if ($k === '(' || $k === T_CURLY_OPEN || $k === T_DOLLAR_OPEN_CURLY_BRACES || $k === '[') {
            if ($k === '(' || $k === '[') $paren++;
            if ($k !== '(' && $k !== '[') $ctx[] = 'expr';
            continue;
        }
        if ($k === ')' || $k === ']') {
            $paren--;
            if ($k === ')' && $paren === 0 && $header && in_array($header[0], [T_IF, T_ELSEIF, T_FOR, T_FOREACH, T_WHILE], true) && in_array(end($ctx), ['stmt', 'switch'], true)) {
                for ($j = $i + 1; $j < $n && in_array($id($toks[$j]), [T_WHITESPACE, T_COMMENT], true); $j++);
                $nx = $id($toks[$j] ?? ';');
                $isLoop = in_array($header[0], [T_FOR, T_FOREACH, T_WHILE], true);
                if ($nx !== '{' && $nx !== ':' && $nx !== ';') {
                    $ln2 = $isLoop ? $loopLine : (is_array($toks[$j]) ? $toks[$j][2] : null);
                    $out .= ' { ' . ($ln2 ? '\RKT::t(' . $ln2 . ', get_defined_vars()); ' : '');
                    $wraps[] = count($ctx);
                    $header = [];
                } elseif ($nx === '{' && $isLoop) {
                    $pendingLoop = $loopLine;
                }
            }
            continue;
        }
        if ($k === ';' || ($k === ':' && $label && $paren === 0)) {
            if ($k === ';' && $retOpen && end($retOpen) === $paren) {
                array_pop($retOpen);
                $out = substr($out, 0, -1) . ');';
            }
            while ($k === ';' && $paren === 0 && $wraps && end($wraps) === count($ctx)) {
                array_pop($wraps);
                $out .= ' }';
            }
            if ($paren === 0 && in_array(end($ctx), ['stmt', 'switch'], true)) {
                $stmtStart = true;
                if ($label) { $GLOBALS['__rk_case_open'] = true; }
            }
            $label = false;
            continue;
        }
        if ($k === '{') {
            $h = $header;
            $type = 'stmt';
            if (array_intersect($h, [T_CLASS, T_INTERFACE, T_TRAIT, T_ENUM]) && !in_array(T_FUNCTION, $h, true)) $type = 'class';
            elseif (in_array(T_MATCH, $h, true)) $type = 'expr';
            elseif ($h && $h[0] === T_SWITCH) $type = 'switch';
            elseif (end($ctx) === 'expr' && !in_array(T_FUNCTION, $h, true) && !in_array(T_FN, $h, true)) $type = 'expr';
            $GLOBALS['__rk_do_close'] = false;
            if ($h && $h[0] === T_DO) $GLOBALS['__rk_do_open'][] = count($ctx);
            $ctx[] = $type;
            $savedParen[] = $paren;
            $paren = 0;
            if ($type === 'switch') $GLOBALS['__rk_case_open'] = false;
            if (!empty($pendingLoop)) {
                $out .= ' \RKT::t(' . $pendingLoop . ', get_defined_vars());';
                $pendingLoop = null;
            }
            if ($type === 'stmt' || $type === 'switch' || $type === 'class') $stmtStart = $type !== 'class' || true;
            $header = [];
            continue;
        }
        if ($k === '}') {
            $closed = array_pop($ctx);
            $paren = array_pop($savedParen) ?? 0;
            $dos = $GLOBALS['__rk_do_open'] ?? [];
            $GLOBALS['__rk_do_close'] = $dos && end($dos) === count($ctx);
            if ($GLOBALS['__rk_do_close']) array_pop($GLOBALS['__rk_do_open']);
            if (in_array(end($ctx), ['stmt', 'switch', 'class'], true) && $closed !== 'expr') {
                $stmtStart = true;
                $header = [];
            }
            continue;
        }
        if ($k === T_OPEN_TAG) { $stmtStart = true; continue; }
    }
    return $out;
}

$GLOBALS['__rk_case_open'] = false;
$GLOBALS['__rk_do_open'] = [];
$GLOBALS['__rk_do_close'] = false;

$file = $argv[1];
$dir = getenv('RK_DIR') ?: dirname($file);
RKT::$max = (int)(getenv('RK_MAX') ?: 400);
$code = file_get_contents($file);
$inst = __rk_instrument($code);
$tmp = $dir . '/rk_inst.php';
file_put_contents($tmp, $inst);

$GLOBALS['__rk_err'] = null;
$GLOBALS['__rk_cut'] = false;
register_shutdown_function(function () use ($dir) {
    $out = '';
    while (ob_get_level() > 0) $out = ob_get_clean() . $out;
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_COMPILE_ERROR, E_CORE_ERROR], true) && !$GLOBALS['__rk_err']) {
        $GLOBALS['__rk_err'] = ['Fatal error', preg_replace('/ in \/.*$/s', '', $e['message'])];
    }
    file_put_contents($dir . '/res.json', json_encode([
        'steps' => RKT::$steps, 'out' => $out, 'stderr' => '', 'cut' => $GLOBALS['__rk_cut'], 'err' => $GLOBALS['__rk_err'], 'exit' => 0,
        'rets' => RKT::$rets,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE));
});

function __rk_run($__rk_f)
{
    include $__rk_f;
}

ob_start();
try {
    __rk_run($tmp);
} catch (RKCut $e) {
    $GLOBALS['__rk_cut'] = true;
} catch (Throwable $e) {
    $GLOBALS['__rk_err'] = [(new ReflectionClass($e))->getShortName(), $e->getMessage()];
}
