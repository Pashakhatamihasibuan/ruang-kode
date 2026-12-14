# Pelacak langkah Ruby untuk game interaktif (dipanggil oleh tools/build/game_native.py).
# ruby rtrace.rb main.rb -> RK_DIR/res.json berisi langkah mentah: baris, fungsi, kedalaman, variabel, keluaran.
require "json"
require "stringio"

FILE = File.expand_path(ARGV[0])
MAX = (ENV["RK_MAX"] || "400").to_i
SRC = File.read(FILE).split("\n", -1)
FIRST = {}
SRC.each_with_index do |l, i|
  l.scan(/[a-z_]\w*/).each { |w| FIRST[w] ||= i + 1 }
end

class CutError < StandardError; end

def rk_val(v, d = 0)
  t = v.class.name || "Object"
  case v
  when Integer, Float, TrueClass, FalseClass, NilClass, Symbol, String, Range
    [v.inspect[0, 200], t]
  when Array
    items = d < 2 ? v.first(24).map { |x| rk_val(x, d + 1)[0, 2] } : []
    [v.inspect[0, 200], "Array", { "items" => items, "n" => v.size }]
  when Hash
    pairs = d < 2 ? v.first(24).map { |k, x| r = rk_val(x, d + 1); [k.inspect, r[0], r[1]] } : []
    [v.inspect[0, 200], "Hash", { "pairs" => pairs, "n" => v.size }]
  when Struct
    attrs = v.each_pair.map { |k, x| r = rk_val(x, d + 1); [k.to_s, r[0], r[1]] }
    ["#{t}{#{attrs.first(6).map { |a| "#{a[0]}=#{a[1]}" }.join(", ")}}", "obj", { "cls" => t, "attrs" => attrs }]
  else
    ivs = v.instance_variables
    if ivs.empty?
      [v.inspect.sub(/:0x[0-9a-f]+/, "")[0, 120], t]
    else
      attrs = d < 2 ? ivs.map { |k| r = rk_val(v.instance_variable_get(k), d + 1); [k.to_s, r[0], r[1]] } : []
      ["#{t}{#{attrs.first(6).map { |a| "#{a[0]}=#{a[1]}" }.join(", ")}}", "obj", { "cls" => t, "attrs" => attrs }]
    end
  end
rescue StandardError
  ["?", "?"]
end

def rk_vars(b, line)
  out = {}
  b.local_variables.each do |n|
    s = n.to_s
    next if s.start_with?("_")
    v = b.local_variable_get(n)
    next if v.nil? && (FIRST[s] || 0) >= line
    out[s] = rk_val(v)
  end
  out
rescue StandardError
  {}
end

$rk_out = StringIO.new
$rk_steps = []
$rk_stack = [] # [nama fungsi, binding, baris]
$rk_main = nil
$rk_cut = false
$rk_mainline = 1

def rk_snap(tp, k = nil, ln = nil)
  line = ln || tp.lineno
  g = $rk_stack.empty? ? rk_vars(tp.binding, line) : ($rk_main ? rk_vars($rk_main, $rk_mainline) : {})
  s = { "ln" => line, "fn" => $rk_stack.empty? ? "" : $rk_stack.last[0], "g" => g, "o" => $rk_out.string.dup, "depth" => $rk_stack.size + 1 }
  unless $rk_stack.empty?
    b = tp.binding
    l = b ? rk_vars(b, line) : {}
    slf = b && b.receiver
    if slf && !slf.equal?(TOPLEVEL_BINDING.receiver) && !slf.instance_variables.empty?
      l = { "self" => rk_val(slf) }.merge(l)
    end
    s["l"] = l
  end
  s["k"] = k if k
  s
end

$rk_it = Hash.new(0)
tp = TracePoint.new(:line, :call, :return, :b_call) do |t|
  next unless t.path == FILE
  raise CutError if $rk_steps.size >= MAX
  case t.event
  when :line
    $rk_it[[$rk_stack.size, t.lineno]] = 0
    if $rk_stack.empty?
      $rk_main = t.binding
      $rk_mainline = t.lineno
    else
      $rk_stack.last[2] = t.lineno
    end
    last = $rk_steps.last
    next if last && last["k"] == "for" && last["ln"] == t.lineno && last["depth"] == $rk_stack.size + 1 && last["blk"]
    $rk_steps << rk_snap(t)
  when :b_call
    key = [$rk_stack.size, t.lineno]
    $rk_it[key] += 1
    if $rk_stack.empty?
      $rk_main = t.binding
      $rk_mainline = t.lineno
    end
    s = rk_snap(t, "for")
    s["it"] = $rk_it[key]
    s["blk"] = true
    $rk_steps << s
  when :call
    name = t.method_id.to_s
    cls = t.defined_class
    name = "#{cls.name}##{name}" if cls && cls.name && cls != Object
    name = "#{t.binding.receiver.name}.#{t.method_id}" if cls&.singleton_class? && t.binding.receiver.is_a?(Module)
    $rk_stack.push([name, t.binding, t.lineno])
    $rk_steps << rk_snap(t, "enter")
  when :return
    s = rk_snap(t, "leave")
    s["ret"] = rk_val(t.return_value)
    $rk_steps << s
    $rk_stack.pop
  end
end

err = nil
real = $stdout
$stdout = $rk_out
begin
  tp.enable
  load FILE
rescue CutError
  $rk_cut = true
rescue SystemExit
  nil
rescue Exception => e
  err = [e.class.name, e.message]
ensure
  tp.disable
  $stdout = real
end

res = { "steps" => $rk_steps, "out" => $rk_out.string, "stderr" => "", "cut" => $rk_cut, "err" => err, "exit" => 0 }
File.write(File.join(ENV["RK_DIR"] || ".", "res.json"), JSON.generate(res))
