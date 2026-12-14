/* Pratinjau kode HTML/CSS/JS siswa. Iframe ini sandbox (asal data buram), jadi kode siswa
   tidak bisa membaca cookie, localStorage, atau DOM situs induk.
   Mode rekam (game): halaman dirangkai seperti saat build (tools/build/webtrace.mjs), lalu tata letaknya
   dibaca dengan ekstraktor yang sama (/lab/webextract.js) dan dikirim ke induk.
   (Tanpa requestAnimationFrame: iframe tersembunyi tidak menerima frame animasi.) */
(function () {
  function esc(s, tag) { return String(s || "").replace(new RegExp("</" + tag, "gi"), "<\\/" + tag); }
  function traceDoc(d) {
    var fw = d.fw === "tw" ? '<script src="https://cdn.tailwindcss.com"></scr' + 'ipt>'
      : d.fw === "bs" ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">'
      : d.fw === "jq" ? '<script src="https://cdn.jsdelivr.net/npm/jquery@4.1.0/dist/jquery.min.js"></scr' + 'ipt>' : "";
    var wait = d.fw === "tw" ? 450 : 60;
    var pre = '<script>window.__rkErr=null;addEventListener("error",function(e){if(!window.__rkErr)window.__rkErr=String(e.message||e)});</scr' + 'ipt>';
    var post = '<script src="/lab/webextract.js"></scr' + 'ipt><script>(function(){var sel=' + JSON.stringify(d.sel || null) + ';' +
      'var act=' + JSON.stringify(d.act || "") + ';' +
      'function go(){try{if(act){try{(0,eval)(act)}catch(e){if(!window.__rkErr)window.__rkErr=String(e.message||e)}}var r=RK_EXTRACT(sel);if(window.__rkErr)r.err=["Error",window.__rkErr];parent.postMessage({rkWeb:1,trace:r},"*")}catch(e){parent.postMessage({rkWeb:1,fail:String(e&&e.message||e)},"*")}}' +
      'function later(){setTimeout(go,' + (wait + 40) + ')}' +
      'var done=0;function start(){if(done)return;done=1;(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(later,later)}' +
      'if(document.readyState==="complete")start();else{addEventListener("load",start);setTimeout(start,2500)}})();</scr' + 'ipt>';
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + pre + fw +
      '<style>' + esc(d.css, "style") + '</style></head><body>' + (d.html || "") + (d.js ? '<script>' + esc(d.js, "script") + '</scr' + 'ipt>' : "") + post + '</body></html>';
  }
  addEventListener("message", function f(e) {
    if (e.source !== parent) return;
    var d = e.data || {};
    var doc = d.rkTrace ? traceDoc(d) : d.doc;
    if (typeof doc !== "string") return;
    removeEventListener("message", f);
    document.open();
    document.write(doc);
    document.close();
  });
  parent.postMessage({ rkWeb: 1, ready: 1 }, "*");
})();
