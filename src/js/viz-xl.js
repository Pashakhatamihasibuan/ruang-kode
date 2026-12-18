/* ===================== EXCEL: MESIN RUMUS + LAB LEMBAR KERJA, PIVOT, DASHBOARD =====================
   Dipakai jalur Excel (src/js/track-excel.js, dibuat tools/gen/excel.py).
   XLE  : mesin rumus kecil yang meniru perilaku Excel 365 (referensi relatif/absolut, rentang, spill,
          error, kriteria COUNTIF, lookup, tanggal serial, fungsi teks, statistik, keuangan, array dinamis).
   Visual (VIZ2): xlsheet (lembar kerja dengan misi), xlpivot (PivotTable + PivotChart), xldash (dashboard + slicer).
   Mesin tidak menyentuh DOM, jadi bisa diuji di Node: tools/cek/xl.test.js. */
const XLE=(()=>{
  class XErr{constructor(c){this.c=c}toString(){return this.c}}
  const E=c=>new XErr(c),isE=v=>v instanceof XErr;
  class Arr{constructor(d){this.d=d;this.r=d.length;this.c=d.length?d[0].length:0}}
  const isA=v=>v instanceof Arr;
  const A1=v=>isA(v)?v:new Arr([[v]]);
  const colName=c=>{let s='';c++;while(c>0){const m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=Math.floor((c-1)/26)}return s};
  const colIdx=s=>{let n=0;for(const ch of s.toUpperCase())n=n*26+ch.charCodeAt(0)-64;return n-1};
  const addr=(r,c)=>colName(c)+(r+1);
  const parseAddr=a=>{const m=/^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(String(a).trim());return m?{r:+m[2]-1,c:colIdx(m[1])}:null};
  const parseRange=s=>{const [a,b]=String(s).split(':'),p=parseAddr(a),q=b?parseAddr(b):p;return p&&q?{r1:Math.min(p.r,q.r),c1:Math.min(p.c,q.c),r2:Math.max(p.r,q.r),c2:Math.max(p.c,q.c)}:null};
  const cells=s=>{const g=parseRange(s),o=[];if(!g)return o;for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++)o.push(addr(r,c));return o};

  /* ---------- tanggal serial (sistem 1900, sama dengan Excel untuk tanggal sesudah 1 Maret 1900) ---------- */
  const EPOCH=Date.UTC(1899,11,30),DAY=864e5;
  const serial=(y,m,d)=>Math.round((Date.UTC(y,m-1,d)-EPOCH)/DAY);
  const fromSerial=s=>{const t=new Date(EPOCH+Math.floor(s)*DAY);return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),w:t.getUTCDay()}};
  const todaySerial=()=>{const n=new Date();return serial(n.getFullYear(),n.getMonth()+1,n.getDate())};
  const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];

  /* ---------- tokenizer ---------- */
  const FN=/^([A-Za-z_][A-Za-z0-9_.]*)\s*\(/,REF=/^(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/,COLR=/^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![A-Za-z0-9_(])/,
    NUM=/^(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/,NAME=/^[A-Za-z_][A-Za-z0-9_.]*/,ERRT=/^#(DIV\/0!|N\/A|VALUE!|REF!|NAME\?|NUM!|NULL!|SPILL!|CALC!)/i;
  function tokens(src){
    const t=[];let i=0;
    while(i<src.length){const s=src.slice(i),ch=src[i];
      if(/\s/.test(ch)){i++;continue}
      let m;
      if(ch==='"'){let j=i+1,v='';for(;;){if(j>=src.length)throw E('#VALUE!');if(src[j]==='"'){if(src[j+1]==='"'){v+='"';j+=2;continue}break}v+=src[j++]}t.push({k:'str',v,p:i,e:j+1});i=j+1;continue}
      if((m=ERRT.exec(s))){t.push({k:'err',v:'#'+m[1].toUpperCase(),p:i,e:i+m[0].length});i+=m[0].length;continue}
      if((m=COLR.exec(s))){t.push({k:'col',a1:m[1],c1:colIdx(m[2]),a2:m[3],c2:colIdx(m[4]),p:i,e:i+m[0].length});i+=m[0].length;continue}
      if((m=REF.exec(s))){t.push({k:'ref',ac:!!m[1],c:colIdx(m[2]),ar:!!m[3],r:+m[4]-1,p:i,e:i+m[0].length});i+=m[0].length;continue}
      if((m=FN.exec(s))){t.push({k:'fn',v:m[1].toUpperCase(),p:i,e:i+m[0].length});i+=m[0].length;continue}
      if((m=NUM.exec(s))){t.push({k:'num',v:parseFloat(m[0]),p:i,e:i+m[0].length});i+=m[0].length;continue}
      if((m=NAME.exec(s))){const u=m[0].toUpperCase();t.push(u==='TRUE'||u==='FALSE'?{k:'bool',v:u==='TRUE',p:i,e:i+m[0].length}:{k:'name',v:u,p:i,e:i+m[0].length});i+=m[0].length;continue}
      const two=src.substr(i,2);
      if(['<=','>=','<>'].includes(two)){t.push({k:'op',v:two,p:i,e:i+2});i+=2;continue}
      if('+-*/^&=<>%(),;:#{}'.includes(ch)){t.push({k:ch===';'||ch===','?'sep':'op',v:ch,p:i,e:i+1});i++;continue}
      throw E('#NAME?');
    }
    return t;
  }
  /* ---------- parser (presedensi Excel: : > negasi > % > ^ > * / > + - > & > perbandingan) ---------- */
  function parse(src){
    const t=tokens(src);let i=0;
    const peek=()=>t[i],next=()=>t[i++],isOp=v=>t[i]&&t[i].k==='op'&&t[i].v===v;
    const bin=(lvl)=>{
      const L=[['=','<>','<','>','<=','>='],['&'],['+','-'],['*','/'],['^']];
      if(lvl>=L.length)return unary();
      let a=bin(lvl+1);
      while(t[i]&&t[i].k==='op'&&L[lvl].includes(t[i].v)){const op=next().v;a={k:'bin',op,a,b:bin(lvl+1)}}
      return a};
    const unary=()=>{if(isOp('-')){next();return post({k:'neg',a:unary()})}if(isOp('+')){next();return unary()}return post(prim())};
    const post=a=>{while(isOp('%')){next();a={k:'pct',a}}return a};
    const prim=()=>{const x=next();if(!x)throw E('#VALUE!');
      if(x.k==='num'||x.k==='str'||x.k==='bool')return {k:'lit',v:x.v};
      if(x.k==='err')return {k:'lit',v:E(x.v)};
      if(x.k==='col')return {k:'rng',r1:0,c1:Math.min(x.c1,x.c2),r2:Infinity,c2:Math.max(x.c1,x.c2)};
      if(x.k==='ref'){if(isOp(':')&&t[i+1]&&t[i+1].k==='ref'){next();const y=next();return {k:'rng',r1:Math.min(x.r,y.r),c1:Math.min(x.c,y.c),r2:Math.max(x.r,y.r),c2:Math.max(x.c,y.c)}}
        if(isOp('#')){next();return {k:'spill',r:x.r,c:x.c}}
        return {k:'ref',r:x.r,c:x.c}}
      if(x.k==='fn'){const args=[];if(isOp(')')){next();return {k:'fn',n:x.v,args}}
        for(;;){if(t[i]&&(t[i].k==='sep'||isOp(')')))args.push({k:'lit',v:null,empty:1});else args.push(bin(0));const y=next();if(!y)throw E('#VALUE!');if(y.k==='sep')continue;if(y.k==='op'&&y.v===')')break;throw E('#VALUE!')}
        return {k:'fn',n:x.v,args}}
      if(x.k==='name')return {k:'name',v:x.v};
      if(x.k==='op'&&x.v==='('){const a=bin(0);if(!isOp(')'))throw E('#VALUE!');next();return a}
      throw E('#VALUE!')};
    const ast=bin(0);if(i<t.length)throw E('#VALUE!');return ast;
  }

  /* ---------- konversi nilai ---------- */
  const numS=s=>{const x=String(s).trim();if(x==='')return E('#VALUE!');if(/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?%?$/.test(x))return x.endsWith('%')?parseFloat(x)/100:parseFloat(x);const d=parseDate(x);return d!=null?d:E('#VALUE!')};
  const num=v=>{if(isA(v))v=v.d[0][0];if(isE(v))return v;if(v==null)return 0;if(typeof v==='number')return v;if(typeof v==='boolean')return v?1:0;return numS(v)};
  const gen=n=>{if(!isFinite(n))return '#NUM!';if(Number.isInteger(n))return String(n);let s=String(+n.toPrecision(15));return s};
  const str=v=>{if(isA(v))v=v.d[0][0];if(isE(v))return v;if(v==null)return '';if(typeof v==='number')return gen(v);if(typeof v==='boolean')return v?'TRUE':'FALSE';return String(v)};
  const bool=v=>{if(isA(v))v=v.d[0][0];if(isE(v))return v;if(v==null)return false;if(typeof v==='boolean')return v;if(typeof v==='number')return v!==0;const u=String(v).toUpperCase();if(u==='TRUE')return true;if(u==='FALSE')return false;return E('#VALUE!')};
  function parseDate(x){let m;
    if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(x)))return serial(+m[1],+m[2],+m[3]);
    if((m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(x)))return serial(+m[3],+m[2],+m[1]);
    return null}
  const flat=v=>isA(v)?v.d.flat():[v];
  const firstErr=a=>a.find(isE);
  /* kumpulkan angka: nilai langsung dipaksa jadi angka, isi rentang hanya angka (teks dan logika diabaikan seperti Excel) */
  function nums(args){const o=[];for(const a of args){if(isA(a)){for(const v of a.d.flat()){if(isE(v))throw v;if(typeof v==='number')o.push(v)}}else{if(a==null&&a!==0)continue;const n=num(a);if(isE(n))throw n;o.push(n)}}return o}
  const cmp=(a,b)=>{/* urutan Excel: angka < teks < logika; teks tidak peka huruf besar */
    const ty=v=>v==null?0:typeof v==='number'?1:typeof v==='string'?2:3;
    if(a==null&&b==null)return 0;
    if(a==null)a=typeof b==='string'?'':typeof b==='boolean'?false:0;if(b==null)b=typeof a==='string'?'':typeof a==='boolean'?false:0;
    const ta=ty(a),tb=ty(b);if(ta!==tb)return ta-tb;
    if(ta===2){const x=a.toLowerCase(),y=b.toLowerCase();return x<y?-1:x>y?1:0}
    return a<b?-1:a>b?1:0};
  const wild=p=>new RegExp('^'+p.replace(/~([*?~])|([.+^${}()|[\]\\])|(\*)|(\?)/g,(m,lit,re,st,q)=>lit?'\\'+lit:re?'\\'+re:st?'[\\s\\S]*':'[\\s\\S]')+'$','i');
  function crit(c){/* kriteria COUNTIF/SUMIF: angka, teks (wildcard * ?), atau operator di depan */
    if(isE(c))return v=>isE(v)&&v.c===c.c;
    if(typeof c==='number')return v=>typeof v==='number'?v===c:typeof v==='string'&&v.trim()!==''&&+v===c;
    if(typeof c==='boolean')return v=>v===c;
    if(c==null)return v=>v==null||v==='';
    let s=String(c),op='=';const m=/^(<=|>=|<>|<|>|=)/.exec(s);if(m){op=m[1];s=s.slice(m[1].length)}
    const n=s.trim()!==''&&/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s.trim())?parseFloat(s):parseDate(s.trim());
    if(op==='='||op==='<>'){let f;
      if(s==='')f=v=>v==null||v==='';
      else if(n!=null)f=v=>typeof v==='number'?v===n:typeof v==='string'&&/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(v.trim())&&parseFloat(v)===n;
      else{const w=/[*?]/.test(s)?wild(s):null,lo=s.toLowerCase();f=v=>typeof v==='string'&&(w?w.test(v):v.toLowerCase()===lo)}
      return op==='='?f:v=>!f(v)}
    if(n!=null)return v=>typeof v==='number'&&({'<':v<n,'>':v>n,'<=':v<=n,'>=':v>=n})[op];
    return v=>typeof v==='string'&&({'<':cmp(v,s)<0,'>':cmp(v,s)>0,'<=':cmp(v,s)<=0,'>=':cmp(v,s)>=0})[op]}
  const round=(x,d)=>{const f=10**d;const y=Math.abs(x)*f;const r=Math.round(+y.toPrecision(15));return Math.sign(x)*r/f};
  const broadcast=(a,b,f)=>{if(!isA(a)&&!isA(b))return f(a,b);const A=A1(a),B=A1(b),R=Math.max(A.r,B.r),C=Math.max(A.c,B.c),o=[];
    for(let r=0;r<R;r++){const row=[];for(let c=0;c<C;c++){const x=A.r===1?(A.c===1?A.d[0][0]:A.d[0][c]):A.c===1?A.d[r]&&A.d[r][0]:A.d[r]&&A.d[r][c],y=B.r===1?(B.c===1?B.d[0][0]:B.d[0][c]):B.c===1?B.d[r]&&B.d[r][0]:B.d[r]&&B.d[r][c];row.push(x===undefined||y===undefined?E('#N/A'):f(x,y))}o.push(row)}return new Arr(o)};
  const map1=(a,f)=>isA(a)?new Arr(a.d.map(r=>r.map(f))):f(a);
  const arith=op=>(x,y)=>{const a=num(x),b=num(y);if(isE(a))return a;if(isE(b))return b;
    if(op==='+')return a+b;if(op==='-')return a-b;if(op==='*')return a*b;if(op==='/')return b===0?E('#DIV/0!'):a/b;const p=Math.pow(a,b);return isFinite(p)?p:E('#NUM!')};
  const cmpOp=op=>(x,y)=>{if(isE(x))return x;if(isE(y))return y;const c=cmp(x,y);return ({'=':c===0,'<>':c!==0,'<':c<0,'>':c>0,'<=':c<=0,'>=':c>=0})[op]};

  /* ---------- format tampilan & TEXT() ---------- */
  const grp=(s,sep)=>s.replace(/\B(?=(\d{3})+(?!\d))/g,sep);
  function fmtNum(n,dec,group=true){const neg=n<0;let s=round(Math.abs(n),dec).toFixed(dec);let [i,f]=s.split('.');if(group)i=grp(i,'.');return (neg&&+s!==0?'-':'')+i+(f?','+f:'')}
  function textFmt(v,f){
    if(isE(v))return v;f=String(f);
    if(typeof v==='string'&&numS(v)instanceof XErr)return v;
    const n=num(v);if(isE(n))return n;
    if(/[dmy]/i.test(f.replace(/"[^"]*"/g,''))&&!/[#0]/.test(f.replace(/"[^"]*"/g,''))){const t=fromSerial(n);
      return f.replace(/"([^"]*)"|yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d/gi,(k,lit)=>{if(lit!=null)return lit;const K=k.toLowerCase();
        return K==='yyyy'?String(t.y):K==='yy'?String(t.y).slice(2):K==='mmmm'?BLN[t.m-1]:K==='mmm'?BLN[t.m-1].slice(0,3):K==='mm'?String(t.m).padStart(2,'0'):K==='m'?String(t.m):K==='dddd'?HARI[t.w]:K==='ddd'?HARI[t.w].slice(0,3):K==='dd'?String(t.d).padStart(2,'0'):String(t.d)})}
    const m=/^((?:"[^"]*"|[^#0])*)([#0.,]+)(%?)((?:"[^"]*"|.)*)$/.exec(f);if(!m)return str(v);
    const lit=x=>x.replace(/"([^"]*)"/g,'$1');let core=m[2],pct=m[3]==='%',x=pct?n*100:n;
    /* "#,##0.00" (gaya Inggris) atau "#.##0,00" (gaya Indonesia) — keduanya ditampilkan dengan gaya Indonesia */
    let dec=0,group=false;
    const en=/^[#0]*,[#0]{3}(\.0+)?$/.test(core)||/^[#0]+\.0+$/.test(core)&&!/^#\.##0$/.test(core),id=/^[#0]*\.[#0]{3}(,0+)?$/.test(core)||/^[#0]+,0+$/.test(core);
    if(id&&!en){group=core.includes('.');const p=core.split(',');dec=p[1]?p[1].length:0}
    else{group=core.includes(',');const p=core.split('.');dec=p[1]?p[1].length:0}
    const ip=(id&&!en?core.split(',')[0]:core.split('.')[0]).replace(/[.,]/g,''),z=(ip.match(/0/g)||[]).length;
    let body=fmtNum(x,dec,group);if(z>1){const neg=body[0]==='-',b=neg?body.slice(1):body,[i,f]=b.split(',');const pad=i.replace(/\./g,'').padStart(z,'0');body=(neg?'-':'')+(group?pad.replace(/\B(?=(\d{3})+(?!\d))/g,'.'):pad)+(f!=null?','+f:'')}
    return lit(m[1])+body+(pct?'%':'')+lit(m[4])}
  function show(v,fmt){
    if(v==null)return '';if(isE(v))return v.c;if(typeof v==='boolean')return v?'TRUE':'FALSE';if(typeof v==='string')return v;
    if(!isFinite(v))return '#NUM!';
    if(fmt==='rp')return (v<0?'-':'')+'Rp'+fmtNum(Math.abs(v),Number.isInteger(round(v,2))?0:2);
    if(fmt==='pct')return fmtNum(v*100,Number.isInteger(round(v*100,1))?0:1)+'%';
    if(fmt==='pct2')return fmtNum(v*100,2)+'%';
    if(fmt==='date'){const t=fromSerial(v);return String(t.d).padStart(2,'0')+'/'+String(t.m).padStart(2,'0')+'/'+t.y}
    if(fmt==='mon'){const t=fromSerial(v);return BLN[t.m-1].slice(0,3)+' '+t.y}
    if(fmt==='int')return fmtNum(v,0);
    if(fmt==='dec2')return fmtNum(v,2);
    if(fmt==='raw')return gen(v);
    if(Number.isInteger(v))return Math.abs(v)>=1e4?fmtNum(v,0):String(v);
    const a=Math.abs(v),d=a>=100?2:a>=1?3:4;return fmtNum(v,d,a>=1e4).replace(/,?0+$/,'')}

  /* ---------- fungsi ---------- */
  const ISF=new Set(['ISERROR','ISNA','ISNUMBER','ISTEXT','ISBLANK']),F={},LAZY=new Set(['IF','IFS','IFERROR','IFNA','SWITCH','CHOOSE','LET','AND','OR']);
  const req=(a,n,m=n)=>{if(a.length<n||a.length>m)throw E('#VALUE!')};
  const N=v=>{const n=num(v);if(isE(n))throw n;return n};
  const S=v=>{const s=str(v);if(isE(s))throw s;return s};
  const B=v=>{const b=bool(v);if(isE(b))throw b;return b};
  const sc=v=>isA(v)?v.d[0][0]:v;
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const varS=(a,p)=>{if(a.length<(p?1:2))throw E('#DIV/0!');const m=mean(a);return a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-(p?0:1))};
  const pctl=(a,k)=>{if(!a.length||k<0||k>1)throw E('#NUM!');a=[...a].sort((x,y)=>x-y);const h=(a.length-1)*k,lo=Math.floor(h);return a[lo]+(h-lo)*((a[lo+1]??a[lo])-a[lo])};
  const EMPTY={empty:1,__v:null},em=v=>v===EMPTY;
  function condMask(pairs){let mask=null;for(let i=0;i<pairs.length;i+=2){const R=A1(pairs[i]),f=crit(sc(pairs[i+1])),m=R.d.map(r=>r.map(f));
      if(mask&&(mask.length!==m.length||mask[0].length!==m[0].length))throw E('#VALUE!');mask=mask?mask.map((r,ri)=>r.map((x,ci)=>x&&m[ri][ci])):m}return mask}
  Object.assign(F,{
    SUM:a=>nums(a).reduce((s,x)=>s+x,0),
    AVERAGE:a=>{const n=nums(a);if(!n.length)throw E('#DIV/0!');return mean(n)},
    MIN:a=>{const n=nums(a);return n.length?Math.min(...n):0},MAX:a=>{const n=nums(a);return n.length?Math.max(...n):0},
    COUNT:a=>a.flatMap(flat).filter(v=>typeof v==='number').length,
    COUNTA:a=>a.flatMap(flat).filter(v=>v!=null).length,
    COUNTBLANK:a=>a.flatMap(flat).filter(v=>v==null||v==='').length,
    PRODUCT:a=>nums(a).reduce((s,x)=>s*x,1),
    ROUND:a=>{req(a,2);return round(N(a[0]),N(a[1]))},
    ROUNDUP:a=>{req(a,2);const f=10**N(a[1]),x=N(a[0]);return Math.sign(x)*Math.ceil(+(Math.abs(x)*f).toPrecision(15))/f},
    ROUNDDOWN:a=>{req(a,2);const f=10**N(a[1]),x=N(a[0]);return Math.sign(x)*Math.floor(+(Math.abs(x)*f).toPrecision(15))/f},
    INT:a=>Math.floor(N(a[0])),ABS:a=>Math.abs(N(a[0])),SQRT:a=>{const x=N(a[0]);if(x<0)throw E('#NUM!');return Math.sqrt(x)},
    MOD:a=>{const x=N(a[0]),y=N(a[1]);if(y===0)throw E('#DIV/0!');return x-y*Math.floor(x/y)},POWER:a=>Math.pow(N(a[0]),N(a[1])),
    CEILING:a=>{const s=a.length>1?N(a[1]):1;return Math.ceil(N(a[0])/s)*s},FLOOR:a=>{const s=a.length>1?N(a[1]):1;return Math.floor(N(a[0])/s)*s},
    SUMPRODUCT:a=>{const A=a.map(A1);const r=A[0].r,c=A[0].c;if(A.some(x=>x.r!==r||x.c!==c))throw E('#VALUE!');let s=0;for(let i=0;i<r;i++)for(let j=0;j<c;j++){let p=1;for(const x of A){const v=x.d[i][j];if(isE(v))throw v;p*=typeof v==='number'?v:typeof v==='boolean'?+v:0}s+=p}return s},
    AND:(a,ev)=>{let r=true;for(const x of a){for(const v of flat(ev(x))){if(isE(v))throw v;if(v==null||typeof v==='string')continue;r=r&&B(v)}}return r},
    OR:(a,ev)=>{let r=false;for(const x of a){for(const v of flat(ev(x))){if(isE(v))throw v;if(v==null||typeof v==='string')continue;r=r||B(v)}}return r},
    NOT:a=>!B(a[0]),XOR:a=>a.flatMap(flat).filter(v=>v===true||typeof v==='number'&&v!==0).length%2===1,
    IF:(a,ev)=>{if(a.length<2||a.length>3)throw E('#VALUE!');const c=ev(a[0]);if(isA(c))return map1(c,x=>{const b=bool(x);if(isE(b))return b;const r=ev(a[b?1:2]||{k:'lit',v:false});return sc(r)});const b=B(c);if(b)return ev(a[1]);return a.length>2?(a[2].empty?0:ev(a[2])):false},
    IFS:(a,ev)=>{for(let i=0;i<a.length;i+=2){if(B(ev(a[i])))return ev(a[i+1])}throw E('#N/A')},
    IFERROR:(a,ev)=>{req(a,2);let v;try{v=ev(a[0])}catch(e){if(isE(e))return ev(a[1]);throw e}return isA(v)?map1(v,x=>isE(x)?sc(ev(a[1])):x):isE(v)?ev(a[1]):v},
    IFNA:(a,ev)=>{req(a,2);let v;try{v=ev(a[0])}catch(e){if(isE(e)&&e.c==='#N/A')return ev(a[1]);throw e}return isE(v)&&v.c==='#N/A'?ev(a[1]):v},
    SWITCH:(a,ev)=>{const x=sc(ev(a[0]));let i=1;for(;i+1<a.length;i+=2)if(cmp(x,sc(ev(a[i])))===0)return ev(a[i+1]);if(i<a.length)return ev(a[i]);throw E('#N/A')},
    CHOOSE:(a,ev)=>{const i=Math.floor(N(ev(a[0])));if(i<1||i>=a.length)throw E('#VALUE!');return ev(a[i])},
    COUNTIF:a=>{req(a,2);const f=crit(sc(a[1]));return flat(a[0]).filter(f).length},
    COUNTIFS:a=>{if(a.length%2)throw E('#VALUE!');return condMask(a).flat().filter(Boolean).length},
    SUMIF:a=>{req(a,2,3);const R=A1(a[0]),f=crit(sc(a[1])),T=A1(a.length>2?a[2]:a[0]);let s=0;R.d.forEach((r,i)=>r.forEach((v,j)=>{if(f(v)){const x=T.d[i]&&T.d[i][j];if(isE(x))throw x;if(typeof x==='number')s+=x}}));return s},
    SUMIFS:a=>{const T=A1(a[0]),m=condMask(a.slice(1));if(m.length!==T.r||m[0].length!==T.c)throw E('#VALUE!');let s=0;m.forEach((r,i)=>r.forEach((ok,j)=>{const x=T.d[i][j];if(ok){if(isE(x))throw x;if(typeof x==='number')s+=x}}));return s},
    AVERAGEIF:a=>{const R=A1(a[0]),f=crit(sc(a[1])),T=A1(a.length>2?a[2]:a[0]),o=[];R.d.forEach((r,i)=>r.forEach((v,j)=>{const x=T.d[i]&&T.d[i][j];if(f(v)&&typeof x==='number')o.push(x)}));if(!o.length)throw E('#DIV/0!');return mean(o)},
    AVERAGEIFS:a=>{const T=A1(a[0]),m=condMask(a.slice(1)),o=[];m.forEach((r,i)=>r.forEach((ok,j)=>{const x=T.d[i][j];if(ok&&typeof x==='number')o.push(x)}));if(!o.length)throw E('#DIV/0!');return mean(o)},
    MAXIFS:a=>{const T=A1(a[0]),m=condMask(a.slice(1)),o=[];m.forEach((r,i)=>r.forEach((ok,j)=>{const x=T.d[i][j];if(ok&&typeof x==='number')o.push(x)}));return o.length?Math.max(...o):0},
    MINIFS:a=>{const T=A1(a[0]),m=condMask(a.slice(1)),o=[];m.forEach((r,i)=>r.forEach((ok,j)=>{const x=T.d[i][j];if(ok&&typeof x==='number')o.push(x)}));return o.length?Math.min(...o):0},
    /* lookup */
    VLOOKUP:a=>{req(a,3,4);const x=sc(a[0]),T=A1(a[1]),k=Math.floor(N(a[2])),approx=a.length<4||em(a[3])?true:B(a[3]);if(k<1)throw E('#VALUE!');if(k>T.c)throw E('#REF!');
      const i=lookIdx(x,T.d.map(r=>r[0]),approx?1:0);if(i<0)throw E('#N/A');return T.d[i][k-1]??0},
    HLOOKUP:a=>{req(a,3,4);const x=sc(a[0]),T=A1(a[1]),k=Math.floor(N(a[2])),approx=a.length<4||em(a[3])?true:B(a[3]);if(k>T.r)throw E('#REF!');
      const i=lookIdx(x,T.d[0],approx?1:0);if(i<0)throw E('#N/A');return T.d[k-1][i]??0},
    MATCH:a=>{req(a,2,3);const L=A1(a[1]),v=L.r===1?L.d[0]:L.d.map(r=>r[0]),t=a.length>2?N(a[2]):1;const i=lookIdx(sc(a[0]),v,t,true);if(i<0)throw E('#N/A');return i+1},
    INDEX:a=>{req(a,2,3);const T=A1(a[0]);let r=Math.floor(N(a[1])),c=a.length>2?Math.floor(N(a[2])):0;
      if(T.r===1&&a.length===2){c=r;r=1}
      if(r>T.r||c>T.c||r<0||c<0)throw E('#REF!');
      if(r===0&&c===0)return T;if(r===0)return new Arr(T.d.map(x=>[x[c-1]]));if(c===0){if(T.c===1)return T.d[r-1][0];return new Arr([T.d[r-1]])}return T.d[r-1][c-1]??0},
    XLOOKUP:a=>{req(a,3,6);const x=sc(a[0]),L=A1(a[1]),R=A1(a[2]),vert=L.c===1,v=vert?L.d.map(r=>r[0]):L.d[0];
      const mm=a.length>4&&!em(a[4])?N(a[4]):0,sm=a.length>5&&!em(a[5])?N(a[5]):1;
      let idx=-1;const ord=sm<0?[...v.keys()].reverse():[...v.keys()];
      if(mm===0||mm===2){const f=mm===2&&typeof x==='string'?(y=>typeof y==='string'&&wild(x).test(y)):(y=>cmp(y,x)===0&&(y!=null||x==null));for(const i of ord)if(f(v[i])){idx=i;break}}
      else{let best=-1;for(const i of ord){const c=cmp(v[i],x);if(c===0){best=i;break}if(mm===-1&&c<0&&(best<0||cmp(v[i],v[best])>0))best=i;if(mm===1&&c>0&&(best<0||cmp(v[i],v[best])<0))best=i}idx=best}
      if(idx<0){if(a.length>3&&!em(a[3]))return a[3].__v;throw E('#N/A')}
      if(vert){if(R.c===1)return R.d[idx][0]??0;return new Arr([R.d[idx]])}if(R.r===1)return R.d[0][idx]??0;return new Arr(R.d.map(r=>[r[idx]]))},
    ROWS:a=>A1(a[0]).r,COLUMNS:a=>A1(a[0]).c,
    /* teks */
    LEFT:a=>{const s=S(a[0]),n=a.length>1?N(a[1]):1;if(n<0)throw E('#VALUE!');return s.slice(0,n)},
    RIGHT:a=>{const s=S(a[0]),n=a.length>1?N(a[1]):1;if(n<0)throw E('#VALUE!');return n?s.slice(-n):''},
    MID:a=>{req(a,3);const s=S(a[0]),i=N(a[1]),n=N(a[2]);if(i<1||n<0)throw E('#VALUE!');return s.substr(i-1,n)},
    LEN:a=>S(a[0]).length,
    FIND:a=>{const f=S(a[0]),s=S(a[1]),st=a.length>2?N(a[2]):1,i=s.indexOf(f,st-1);if(i<0)throw E('#VALUE!');return i+1},
    SEARCH:a=>{const f=S(a[0]),s=S(a[1]),st=a.length>2?N(a[2]):1;const re=new RegExp(wild(f).source.slice(1,-1),'i');const m=re.exec(s.slice(st-1));if(!m)throw E('#VALUE!');return m.index+st},
    TRIM:a=>S(a[0]).replace(/ +/g,' ').trim(),UPPER:a=>S(a[0]).toUpperCase(),LOWER:a=>S(a[0]).toLowerCase(),
    PROPER:a=>S(a[0]).toLowerCase().replace(/(^|[^a-zA-Z\u00C0-\u024F])([a-z\u00E0-\u024F])/g,(m,p,c)=>p+c.toUpperCase()),
    SUBSTITUTE:a=>{req(a,3,4);const s=S(a[0]),o=S(a[1]),n=S(a[2]);if(!o)return s;if(a.length>3){const k=N(a[3]);let i=-1;for(let j=0;j<k;j++){i=s.indexOf(o,i+1);if(i<0)return s}return s.slice(0,i)+n+s.slice(i+o.length)}return s.split(o).join(n)},
    REPLACE:a=>{req(a,4);const s=S(a[0]),i=N(a[1]),n=N(a[2]);return s.slice(0,i-1)+S(a[3])+s.slice(i-1+n)},
    CONCAT:a=>a.flatMap(flat).map(S).join(''),CONCATENATE:a=>a.map(S).join(''),
    TEXTJOIN:a=>{const d=S(a[0]),ign=B(a[1]);return a.slice(2).flatMap(flat).map(S).filter(x=>!(ign&&x==='')).join(d)},
    TEXT:a=>{req(a,2);const r=textFmt(sc(a[0]),S(a[1]));if(isE(r))throw r;return r},
    VALUE:a=>{const v=sc(a[0]);if(typeof v==='number')return v;const s=S(v).trim();const x=numS(s.replace(/^Rp\s?/i,''));if(isE(x))throw x;return x},
    REPT:a=>S(a[0]).repeat(Math.max(0,Math.floor(N(a[1])))),EXACT:a=>S(a[0])===S(a[1]),
    TEXTBEFORE:a=>{const s=S(a[0]),d=S(a[1]),i=s.indexOf(d);if(i<0)throw E('#N/A');return s.slice(0,i)},
    TEXTAFTER:a=>{const s=S(a[0]),d=S(a[1]),i=s.indexOf(d);if(i<0)throw E('#N/A');return s.slice(i+d.length)},
    /* tanggal */
    DATE:a=>{req(a,3);let y=Math.floor(N(a[0])),m=Math.floor(N(a[1])),d=Math.floor(N(a[2]));if(y<1900)y+=1900;return Math.round((Date.UTC(y,m-1,d)-EPOCH)/DAY)},
    TODAY:()=>todaySerial(),YEAR:a=>fromSerial(N(a[0])).y,MONTH:a=>fromSerial(N(a[0])).m,DAY:a=>fromSerial(N(a[0])).d,
    EOMONTH:a=>{const t=fromSerial(N(a[0])),k=Math.floor(N(a[1]));return Math.round((Date.UTC(t.y,t.m+k,0)-EPOCH)/DAY)},
    EDATE:a=>{const t=fromSerial(N(a[0])),k=Math.floor(N(a[1]));const last=new Date(Date.UTC(t.y,t.m+k,0)).getUTCDate();return Math.round((Date.UTC(t.y,t.m-1+k,Math.min(t.d,last))-EPOCH)/DAY)},
    WEEKDAY:a=>{const w=fromSerial(N(a[0])).w,t=a.length>1?N(a[1]):1;if(t===1)return w+1;if(t===2)return (w+6)%7+1;if(t===3)return (w+6)%7;throw E('#NUM!')},
    WEEKNUM:a=>{const s=Math.floor(N(a[0])),t=a.length>1?N(a[1]):1,y=fromSerial(s).y,j1=serial(y,1,1),w1=fromSerial(j1).w,off=t===2?(w1+6)%7:w1;return Math.floor((s-j1+off)/7)+1},
    DATEDIF:a=>{req(a,3);const s=Math.floor(N(a[0])),e=Math.floor(N(a[1])),u=S(a[2]).toUpperCase();if(s>e)throw E('#NUM!');const A=fromSerial(s),Bd=fromSerial(e);
      let mo=(Bd.y-A.y)*12+Bd.m-A.m;if(Bd.d<A.d)mo--;
      if(u==='D')return e-s;if(u==='M')return mo;if(u==='Y')return Math.floor(mo/12);if(u==='YM')return mo%12;
      if(u==='MD'){let d=Bd.d-A.d;if(d<0){d+=new Date(Date.UTC(Bd.y,Bd.m-1,0)).getUTCDate()}return d}
      if(u==='YD'){let y=Bd.y;let st=serial(y,A.m,A.d);if(st>e)st=serial(y-1,A.m,A.d);return e-st}throw E('#NUM!')},
    NETWORKDAYS:a=>{let s=Math.floor(N(a[0])),e=Math.floor(N(a[1])),sg=1;if(s>e){[s,e]=[e,s];sg=-1}const h=new Set(a.length>2?flat(a[2]).filter(v=>typeof v==='number').map(Math.floor):[]);let n=0;for(let d=s;d<=e;d++){const w=fromSerial(d).w;if(w!==0&&w!==6&&!h.has(d))n++}return n*sg},
    WORKDAY:a=>{let d=Math.floor(N(a[0])),k=Math.floor(N(a[1]));const h=new Set(a.length>2?flat(a[2]).filter(v=>typeof v==='number').map(Math.floor):[]);const st=k<0?-1:1;while(k!==0){d+=st;const w=fromSerial(d).w;if(w!==0&&w!==6&&!h.has(d))k-=st}return d},
    /* statistik */
    MEDIAN:a=>{const n=nums(a).sort((x,y)=>x-y);if(!n.length)throw E('#NUM!');const h=n.length>>1;return n.length%2?n[h]:(n[h-1]+n[h])/2},
    'MODE.SNGL':a=>{const n=nums(a),c=new Map();let best=null,bc=1;for(const x of n){const k=(c.get(x)||0)+1;c.set(x,k);if(k>bc){bc=k;best=x}}if(best==null)throw E('#N/A');return best},
    'STDEV.S':a=>Math.sqrt(varS(nums(a))),'STDEV.P':a=>Math.sqrt(varS(nums(a),1)),'VAR.S':a=>varS(nums(a)),'VAR.P':a=>varS(nums(a),1),
    'PERCENTILE.INC':a=>pctl(nums([a[0]]),N(a[1])),'QUARTILE.INC':a=>{const q=Math.floor(N(a[1]));if(q<0||q>4)throw E('#NUM!');return pctl(nums([a[0]]),q/4)},
    'RANK.EQ':a=>{const x=N(a[0]),n=nums([a[1]]),asc=a.length>2&&N(a[2])!==0;if(!n.includes(x))throw E('#N/A');return 1+n.filter(y=>asc?y<x:y>x).length},
    LARGE:a=>{const n=nums([a[0]]).sort((x,y)=>y-x),k=Math.floor(N(a[1]));if(k<1||k>n.length)throw E('#NUM!');return n[k-1]},
    SMALL:a=>{const n=nums([a[0]]).sort((x,y)=>x-y),k=Math.floor(N(a[1]));if(k<1||k>n.length)throw E('#NUM!');return n[k-1]},
    CORREL:a=>{const [x,y]=pairs(a[0],a[1]);const mx=mean(x),my=mean(y);let sxy=0,sx=0,sy=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sx+=(v-mx)**2;sy+=(y[i]-my)**2});if(!sx||!sy)throw E('#DIV/0!');return sxy/Math.sqrt(sx*sy)},
    SLOPE:a=>{const [y,x]=pairs(a[0],a[1]);return lin(x,y)[0]},INTERCEPT:a=>{const [y,x]=pairs(a[0],a[1]);return lin(x,y)[1]},
    'FORECAST.LINEAR':a=>{const t=N(a[0]),[y,x]=pairs(a[1],a[2]);const [m,b]=lin(x,y);return m*t+b},
    /* keuangan */
    PMT:a=>{const r=N(a[0]),n=N(a[1]),pv=N(a[2]),fv=a.length>3&&!em(a[3])?N(a[3]):0,t=a.length>4?N(a[4]):0;if(r===0)return -(pv+fv)/n;const q=(1+r)**n;return -(r*(pv*q+fv))/((1+r*t)*(q-1))},
    FV:a=>{const r=N(a[0]),n=N(a[1]),p=N(a[2]),pv=a.length>3?N(a[3]):0,t=a.length>4?N(a[4]):0;if(r===0)return -(pv+p*n);const q=(1+r)**n;return -(pv*q+p*(1+r*t)*(q-1)/r)},
    PV:a=>{const r=N(a[0]),n=N(a[1]),p=N(a[2]),fv=a.length>3?N(a[3]):0,t=a.length>4?N(a[4]):0;if(r===0)return -(fv+p*n);const q=(1+r)**n;return -(fv+p*(1+r*t)*(q-1)/r)/q},
    NPV:a=>{const r=N(a[0]);return nums(a.slice(1)).reduce((s,v,i)=>s+v/(1+r)**(i+1),0)},
    IRR:a=>{const v=nums([a[0]]);let r=a.length>1?N(a[1]):0.1;for(let k=0;k<100;k++){let f=0,d=0;v.forEach((x,i)=>{f+=x/(1+r)**i;d-=i*x/(1+r)**(i+1)});if(!d)break;const nr=r-f/d;if(Math.abs(nr-r)<1e-10){return nr}r=nr}throw E('#NUM!')},
    /* informasi */
    ISNUMBER:a=>typeof sc(a[0])==='number',ISTEXT:a=>typeof sc(a[0])==='string',ISBLANK:a=>sc(a[0])==null,ISERROR:a=>isE(sc(a[0])),ISNA:a=>isE(sc(a[0]))&&sc(a[0]).c==='#N/A',
    ISEVEN:a=>Math.floor(Math.abs(N(a[0])))%2===0,ISODD:a=>Math.floor(Math.abs(N(a[0])))%2===1,NA:()=>{throw E('#N/A')},
    /* array dinamis */
    UNIQUE:a=>{const T=A1(a[0]),once=a.length>2&&B(a[2]);const key=r=>r.map(v=>v==null?'':typeof v==='string'?'s'+v.toLowerCase():typeof v+String(v)).join('\u0001');const c=new Map();T.d.forEach(r=>{const k=key(r);c.set(k,(c.get(k)||{r,n:0}));c.get(k).n++});const o=[...c.values()].filter(x=>!once||x.n===1).map(x=>x.r);if(!o.length)throw E('#CALC!');return o.length===1&&o[0].length===1?o[0][0]:new Arr(o)},
    SORT:a=>{const T=A1(a[0]),k=a.length>1&&!em(a[1])?N(a[1]):1,ord=a.length>2&&!em(a[2])?N(a[2]):1;const o=[...T.d].sort((x,y)=>cmp(x[k-1],y[k-1])*ord);return new Arr(o)},
    SORTBY:a=>{const T=A1(a[0]),keys=[];for(let i=1;i<a.length;i+=2)keys.push([flat(a[i]),i+1<a.length?N(a[i+1]):1]);const ix=[...T.d.keys()].sort((x,y)=>{for(const [k,o] of keys){const c=cmp(k[x],k[y]);if(c)return c*o}return x-y});return new Arr(ix.map(i=>T.d[i]))},
    FILTER:a=>{const T=A1(a[0]),M=A1(a[1]);let o;if(M.c===1&&M.r===T.r)o=T.d.filter((r,i)=>{const v=M.d[i][0];if(isE(v))throw v;return bool(v)===true});else if(M.r===1&&M.c===T.c)o=T.d.map(r=>r.filter((v,j)=>bool(M.d[0][j])===true));else throw E('#VALUE!');
      if(!o.length||!o[0].length){if(a.length>2)return a[2].__v;throw E('#CALC!')}return new Arr(o)},
    SEQUENCE:a=>{const r=N(a[0]),c=a.length>1&&!em(a[1])?N(a[1]):1,st=a.length>2&&!em(a[2])?N(a[2]):1,sp=a.length>3&&!em(a[3])?N(a[3]):1,o=[];for(let i=0;i<r;i++){const row=[];for(let j=0;j<c;j++)row.push(st+(i*c+j)*sp);o.push(row)}return new Arr(o)},
    TAKE:a=>{const T=A1(a[0]),r=N(a[1]);return new Arr(r>=0?T.d.slice(0,r):T.d.slice(r))},
    CHOOSECOLS:a=>{const T=A1(a[0]),ix=a.slice(1).map(N);return new Arr(T.d.map(r=>ix.map(i=>r[i>0?i-1:r.length+i])))},
    HSTACK:a=>{const L=a.map(A1),R=Math.max(...L.map(x=>x.r));return new Arr([...Array(R).keys()].map(i=>L.flatMap(x=>x.d[i]||Array(x.c).fill(E('#N/A')))))},
    VSTACK:a=>{const L=a.map(A1),C=Math.max(...L.map(x=>x.c));return new Arr(L.flatMap(x=>x.d.map(r=>[...r,...Array(C-r.length).fill(E('#N/A'))])))},
    TRANSPOSE:a=>{const T=A1(a[0]);return new Arr(T.d[0].map((_,j)=>T.d.map(r=>r[j])))},
  });
  /* kriteria berupa array (misalnya J1#) menghasilkan array hasil, satu per kriteria, seperti Excel 365 */
  const CRIT={COUNTIF:i=>i===1,SUMIF:i=>i===1,AVERAGEIF:i=>i===1,COUNTIFS:i=>i%2===1,SUMIFS:i=>i>=2&&i%2===0,AVERAGEIFS:i=>i>=2&&i%2===0,MAXIFS:i=>i>=2&&i%2===0,MINIFS:i=>i>=2&&i%2===0};
  for(const [k,isC] of Object.entries(CRIT)){const f=F[k];F[k]=a=>{const j=a.findIndex((v,i)=>isC(i)&&isA(v));if(j<0)return f(a);
    return new Arr(a[j].d.map(r=>r.map(x=>{const b=[...a];b[j]=x;try{return F[k](b)}catch(e){if(isE(e))return e;throw e}})))}}
  Object.assign(F,{MODE:F['MODE.SNGL'],STDEV:F['STDEV.S'],RANK:F['RANK.EQ'],PERCENTILE:F['PERCENTILE.INC'],QUARTILE:F['QUARTILE.INC'],FORECAST:F['FORECAST.LINEAR'],VAR:F['VAR.S']});
  function pairs(a,b){const x=flat(a),y=flat(b);if(x.length!==y.length)throw E('#N/A');const X=[],Y=[];x.forEach((v,i)=>{if(typeof v==='number'&&typeof y[i]==='number'){X.push(v);Y.push(y[i])}});if(X.length<2)throw E('#DIV/0!');return [X,Y]}
  function lin(x,y){const mx=mean(x),my=mean(y);let sxy=0,sxx=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sxx+=(v-mx)**2});if(!sxx)throw E('#DIV/0!');const m=sxy/sxx;return [m,my-m*mx]}
  function lookIdx(x,v,type,isMatch){/* type 0 persis (wildcard untuk teks), 1 terbesar <= x (data naik), -1 terkecil >= x (data turun) */
    if(type===0){const f=typeof x==='string'&&/[*?]/.test(x)?(y=>typeof y==='string'&&wild(x).test(y)):(y=>y!=null&&cmp(y,x)===0);return v.findIndex(f)}
    let best=-1;for(let i=0;i<v.length;i++){if(v[i]==null)continue;if(typeof v[i]!==typeof x&&!(typeof x==='number'&&typeof v[i]==='number'))continue;const c=cmp(v[i],x);
      if(type>0){if(c<=0)best=i;else break}else{if(c>=0)best=i;else break}}return best}

  /* ---------- lembar kerja ---------- */
  class Sheet{
    constructor(){this.inp=new Map();this.fmt={};this.memo=new Map();this.spills=new Map();this.busy=new Set();this.usedR=0;this.usedC=0}
    clone(){const s=new Sheet();this.inp.forEach((v,k)=>s.inp.set(k,v));s.fmt={...this.fmt};s.usedR=this.usedR;s.usedC=this.usedC;return s}
    set(a,raw){const p=parseAddr(a);if(!p)return;const k=addr(p.r,p.c);this.memo.clear();this.spills.clear();
      if(raw===''||raw==null){this.inp.delete(k);return}
      this.inp.set(k,typeof raw==='string'?raw:raw);this.usedR=Math.max(this.usedR,p.r+1);this.usedC=Math.max(this.usedC,p.c+1)}
    raw(a){const v=this.inp.get(a);return v==null?'':typeof v==='number'?gen(v):typeof v==='boolean'?(v?'TRUE':'FALSE'):String(v)}
    isF(a){const v=this.inp.get(a);return typeof v==='string'&&v[0]==='='&&v.length>1}
    lit(v){/* isian konstanta seperti Excel: angka, persen, tanggal, TRUE/FALSE, selain itu teks */
      if(typeof v!=='string')return v;if(v[0]==="'")return v.slice(1);const t=v.trim();
      if(/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(t))return parseFloat(t);
      if(/^[-+]?(\d+(\.\d*)?|\.\d+)%$/.test(t))return parseFloat(t)/100;
      const u=t.toUpperCase();if(u==='TRUE'||u==='FALSE')return u==='TRUE';const d=parseDate(t);if(d!=null)return d;return v}
    val(r,c){const k=addr(r,c);
      if(this.memo.has(k))return this.memo.get(k);
      const v=this.inp.get(k);let out;
      if(v==null||v===''){out=this.spillAt(r,c)}
      else if(this.isF(k)){if(this.busy.has(k))return E('#CIRC!');this.busy.add(k);
        try{let x=this.calc(this.inp.get(k).slice(1));if(isA(x))x=this.spill(r,c,x);out=x}finally{this.busy.delete(k)}}
      else out=this.lit(v);
      this.memo.set(k,out);return out}
    spill(r,c,A){const k=addr(r,c);if(A.r===1&&A.c===1)return A.d[0][0];
      for(let i=0;i<A.r;i++)for(let j=0;j<A.c;j++){if(!i&&!j)continue;const kk=addr(r+i,c+j);if(this.inp.has(kk)&&this.inp.get(kk)!==''){this.spills.set(k,{r,c,A:null});return E('#SPILL!')}}
      this.spills.set(k,{r,c,A});return A.d[0][0]}
    spillAt(r,c){/* sel kosong bisa terisi tumpahan rumus array di kiri/atasnya */
      for(const [k,v] of this.inp){if(typeof v!=='string'||v[0]!=='=')continue;const p=parseAddr(k);if(p.r>r||p.c>c||(p.r===r&&p.c===c))continue;
        if(!this.memo.has(k)&&!this.busy.has(k))this.val(p.r,p.c);const s=this.spills.get(k);if(s&&s.A&&r<p.r+s.A.r&&c<p.c+s.A.c){const x=s.A.d[r-p.r][c-p.c];return x==null?null:x}}
      return null}
    spillArr(r,c){const k=addr(r,c);this.val(r,c);const s=this.spills.get(k);if(s&&s.A)return s.A;if(s)return E('#REF!');return A1(this.val(r,c))}
    range(g){let r2=g.r2;if(r2===Infinity)r2=Math.max(this.usedR-1,g.r1);const o=[];for(let r=g.r1;r<=r2;r++){const row=[];for(let c=g.c1;c<=g.c2;c++)row.push(this.val(r,c));o.push(row)}return new Arr(o)}
    calc(src,env){let ast;try{ast=parse(src)}catch(e){if(isE(e))return e;throw e}
      try{const v=this.ev(ast,env||{});if(isA(v)&&v.r===1&&v.c===1)return v.d[0][0];return v}catch(e){if(isE(e))return e;throw e}}
    ev(n,env){const ev=x=>this.ev(x,env);
      switch(n.k){
        case 'lit':return n.v;
        case 'ref':{const v=this.val(n.r,n.c);return v}
        case 'rng':return this.range(n);
        case 'spill':return this.spillArr(n.r,n.c);
        case 'name':if(n.v in env)return env[n.v];throw E('#NAME?');
        case 'neg':return map1(ev(n.a),x=>{const v=num(x);return isE(v)?v:-v});
        case 'pct':return map1(ev(n.a),x=>{const v=num(x);return isE(v)?v:v/100});
        case 'bin':{const a=ev(n.a),b=ev(n.b),o=n.op;
          if(o==='&')return broadcast(a,b,(x,y)=>{const s=str(x),t=str(y);return isE(s)?s:isE(t)?t:s+t});
          if('+-*/^'.includes(o))return broadcast(a,b,arith(o));return broadcast(a,b,cmpOp(o))}
        case 'fn':{const f=F[n.n];if(!f){if(n.n==='LET')return this.let(n.args,env);throw E('#NAME?')}
          if(LAZY.has(n.n))return f(n.args,ev);
          /* argumen yang dilewati menjadi EMPTY; nilai cadangan XLOOKUP/FILTER dibawa lewat __v agar error-nya tidak langsung dilempar */
          const cat=ISF.has(n.n),A=n.args.map((x,i)=>{if(x.empty)return EMPTY;let v;if(cat){try{v=ev(x)}catch(e){if(!isE(e))throw e;v=e}}else v=ev(x);if(n.n==='XLOOKUP'&&i===3||n.n==='FILTER'&&i===2)return {__v:v,empty:0};return v});
          for(const v of A)if(isE(v)&&!ISF.has(n.n)&&n.n!=='COUNTIF')throw v;
          return f(A,ev)}
      }
      throw E('#VALUE!')}
    let(args,env){const e={...env};let i=0;for(;i+1<args.length;i+=2){if(args[i].k!=='name')throw E('#VALUE!');e[args[i].v]=this.ev(args[i+1],e)}return this.ev(args[i],e)}
  }
  /* ---------- geser referensi saat rumus disalin (relatif berubah, $ terkunci) ---------- */
  function shift(src,dr,dc){if(!src||src[0]!=='=')return src;let t;try{t=tokens(src.slice(1))}catch(e){return src}let o='',p=0;const s=src.slice(1);
    for(const x of t){if(x.k!=='ref'&&x.k!=='col')continue;o+=s.slice(p,x.p);
      if(x.k==='ref'){const r=x.ar?x.r:x.r+dr,c=x.ac?x.c:x.c+dc;o+=r<0||c<0?'#REF!':(x.ac?'$':'')+colName(c)+(x.ar?'$':'')+(r+1)}
      else{const c1=x.a1?x.c1:x.c1+dc,c2=x.a2?x.c2:x.c2+dc;o+=(x.a1?'$':'')+colName(c1)+':'+(x.a2?'$':'')+colName(c2)}p=x.e}
    return '='+o+s.slice(p)}
  /* referensi di rumus (untuk mewarnai sel yang dirujuk seperti Excel) */
  function refsOf(src){if(!src||src[0]!=='=')return [];let t;try{t=tokens(src.slice(1))}catch(e){return []}const o=[];
    for(let i=0;i<t.length;i++){const x=t[i];if(x.k==='ref'){const y=t[i+1],z=t[i+2];if(y&&y.k==='op'&&y.v===':'&&z&&z.k==='ref'){o.push({r1:Math.min(x.r,z.r),c1:Math.min(x.c,z.c),r2:Math.max(x.r,z.r),c2:Math.max(x.c,z.c),p:x.p+1,e:z.e+1});i+=2}else o.push({r1:x.r,c1:x.c,r2:x.r,c2:x.c,p:x.p+1,e:x.e+1})}
      else if(x.k==='col')o.push({r1:0,c1:Math.min(x.c1,x.c2),r2:9999,c2:Math.max(x.c1,x.c2),p:x.p+1,e:x.e+1})}return o}
  const fnsOf=src=>{try{return tokens(String(src).replace(/^=/,'')).filter(x=>x.k==='fn').map(x=>x.v)}catch(e){return []}};
  const same=(a,b)=>{if(a==null||a==='')return b==null||b==='';if(b==null||b==='')return false;if(isE(a)||isE(b))return isE(a)&&isE(b)&&a.c===b.c;
    if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b));return typeof a===typeof b&&String(a)===String(b)};
  return {Sheet,Arr,XErr,E,isE,isA,parse,tokens,shift,refsOf,fnsOf,same,show,textFmt,addr,parseAddr,parseRange,cells,colName,colIdx,serial,fromSerial,BLN,HARI,F,fmtNum};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=XLE;

/* ===================== TAMPILAN LAB (hanya di browser) ===================== */
if(typeof VIZ2!=='undefined'){(()=>{
const X=XLE,q$=(s,r)=>r.querySelector(s),qa=(s,r)=>[...r.querySelectorAll(s)],H=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* penjelasan fungsi dalam bahasa Indonesia: [argumen, arti] */
const FH={SUM:['angka1; [angka2]; …','menjumlahkan angka atau rentang'],AVERAGE:['angka1; [angka2]; …','rata-rata'],MIN:['angka1; …','nilai terkecil'],MAX:['angka1; …','nilai terbesar'],
 COUNT:['nilai1; …','menghitung sel berisi angka'],COUNTA:['nilai1; …','menghitung sel yang tidak kosong'],COUNTBLANK:['rentang','menghitung sel kosong'],ROUND:['angka; jumlah_desimal','membulatkan'],ROUNDUP:['angka; jumlah_desimal','membulatkan ke atas'],ROUNDDOWN:['angka; jumlah_desimal','membulatkan ke bawah'],
 IF:['uji_logika; jika_benar; [jika_salah]','memilih hasil berdasarkan kondisi'],IFS:['uji1; hasil1; [uji2; hasil2]; …','banyak kondisi tanpa IF bersarang'],AND:['logika1; logika2; …','TRUE jika semua benar'],OR:['logika1; logika2; …','TRUE jika salah satu benar'],NOT:['logika','membalik TRUE/FALSE'],
 IFERROR:['nilai; jika_error','mengganti hasil error dengan nilai lain'],IFNA:['nilai; jika_na','mengganti #N/A saja'],SWITCH:['ekspresi; nilai1; hasil1; …; [bawaan]','mencocokkan satu nilai ke banyak pilihan'],
 COUNTIF:['rentang; kriteria','menghitung sel yang memenuhi satu kriteria'],COUNTIFS:['rentang1; kriteria1; [rentang2; kriteria2]; …','menghitung dengan banyak kriteria'],
 SUMIF:['rentang; kriteria; [rentang_jumlah]','menjumlahkan dengan satu kriteria'],SUMIFS:['rentang_jumlah; rentang1; kriteria1; …','menjumlahkan dengan banyak kriteria'],AVERAGEIFS:['rentang_rata; rentang1; kriteria1; …','rata-rata dengan kriteria'],AVERAGEIF:['rentang; kriteria; [rentang_rata]','rata-rata dengan satu kriteria'],MAXIFS:['rentang_maks; rentang1; kriteria1; …','nilai terbesar dengan kriteria'],MINIFS:['rentang_min; rentang1; kriteria1; …','nilai terkecil dengan kriteria'],
 VLOOKUP:['nilai_dicari; tabel; kolom_ke; [FALSE=persis]','mencari di kolom pertama tabel, mengambil kolom lain'],HLOOKUP:['nilai_dicari; tabel; baris_ke; [FALSE]','seperti VLOOKUP tetapi mendatar'],XLOOKUP:['nilai_dicari; kolom_cari; kolom_hasil; [jika_tidak_ada]; [mode_cocok]; [mode_cari]','pencarian modern ke segala arah'],
 INDEX:['rentang; nomor_baris; [nomor_kolom]','mengambil sel pada posisi tertentu'],MATCH:['nilai_dicari; rentang; [0=persis]','posisi nilai di rentang'],
 LEFT:['teks; [jumlah_karakter]','karakter dari kiri'],RIGHT:['teks; [jumlah_karakter]','karakter dari kanan'],MID:['teks; mulai; jumlah','karakter dari tengah'],LEN:['teks','panjang teks'],TRIM:['teks','membuang spasi berlebih'],UPPER:['teks','HURUF BESAR'],LOWER:['teks','huruf kecil'],PROPER:['teks','Huruf Awal Kapital'],
 SUBSTITUTE:['teks; teks_lama; teks_baru; [ke-berapa]','mengganti potongan teks'],REPLACE:['teks; mulai; jumlah; teks_baru','mengganti berdasarkan posisi'],FIND:['dicari; teks; [mulai]','posisi teks (peka huruf besar)'],SEARCH:['dicari; teks; [mulai]','posisi teks (tidak peka huruf besar, boleh * ?)'],
 CONCAT:['teks1; teks2; …','menggabungkan teks'],TEXTJOIN:['pemisah; abaikan_kosong; teks1; …','menggabungkan dengan pemisah'],TEXT:['nilai; "format"','mengubah angka/tanggal menjadi teks berformat'],VALUE:['teks','mengubah teks angka menjadi angka'],TEXTBEFORE:['teks; pembatas','teks sebelum pembatas'],TEXTAFTER:['teks; pembatas','teks sesudah pembatas'],
 DATE:['tahun; bulan; hari','membuat tanggal'],TODAY:['','tanggal hari ini'],YEAR:['tanggal','tahun'],MONTH:['tanggal','bulan (1-12)'],DAY:['tanggal','tanggal (1-31)'],EOMONTH:['tanggal; jumlah_bulan','akhir bulan'],EDATE:['tanggal; jumlah_bulan','tanggal yang sama n bulan kemudian'],
 DATEDIF:['awal; akhir; "Y"/"M"/"D"/"YM"','selisih tanggal (fungsi tersembunyi, tidak muncul di daftar fungsi)'],NETWORKDAYS:['awal; akhir; [libur]','jumlah hari kerja Senin-Jumat'],WORKDAY:['awal; jumlah_hari; [libur]','tanggal setelah n hari kerja'],WEEKDAY:['tanggal; [2=Senin 1]','nomor hari dalam seminggu'],WEEKNUM:['tanggal; [2=mulai Senin]','minggu ke-berapa dalam setahun'],
 MEDIAN:['angka1; …','nilai tengah'],'MODE.SNGL':['angka1; …','nilai paling sering muncul'],'STDEV.S':['angka1; …','simpangan baku sampel'],'PERCENTILE.INC':['rentang; k (0-1)','persentil'],'QUARTILE.INC':['rentang; kuartil (0-4)','kuartil'],'RANK.EQ':['angka; rentang; [1=naik]','peringkat'],LARGE:['rentang; k','nilai terbesar ke-k'],SMALL:['rentang; k','nilai terkecil ke-k'],
 CORREL:['rentang1; rentang2','korelasi -1 sampai 1'],'FORECAST.LINEAR':['x; y_diketahui; x_diketahui','prediksi garis lurus'],SLOPE:['y_diketahui; x_diketahui','kemiringan garis'],
 PMT:['bunga_per_periode; jumlah_periode; pokok; [nilai_akhir]; [tipe]','cicilan tetap per periode'],FV:['bunga; periode; setoran; [pv]','nilai masa depan'],PV:['bunga; periode; pembayaran; [fv]','nilai sekarang'],NPV:['bunga; arus1; arus2; …','nilai bersih sekarang'],IRR:['rentang_arus_kas; [tebakan]','tingkat pengembalian internal'],
 UNIQUE:['rentang; [per_kolom]; [hanya_sekali]','daftar nilai unik (tumpah/spill)'],SORT:['rentang; [kolom_ke]; [1 naik / -1 turun]','mengurutkan (spill)'],SORTBY:['rentang; kunci1; [urutan1]; …','mengurutkan berdasarkan kolom lain'],FILTER:['rentang; kondisi; [jika_kosong]','menyaring baris (spill)'],SEQUENCE:['baris; [kolom]; [mulai]; [langkah]','deret angka'],
 SUMPRODUCT:['larik1; [larik2]; …','jumlah hasil kali'],LET:['nama1; nilai1; …; perhitungan','memberi nama pada hasil antara'],ISNUMBER:['nilai','apakah angka'],ISBLANK:['nilai','apakah kosong'],ISTEXT:['nilai','apakah teks'],CHOOSE:['indeks; pilihan1; pilihan2; …','memilih berdasarkan nomor'],ROWS:['rentang','jumlah baris'],TAKE:['rentang; jumlah_baris','mengambil n baris pertama'],
 MOD:['angka; pembagi','sisa bagi'],INT:['angka','bulat ke bawah'],ABS:['angka','nilai mutlak'],PROPERTY:['',''],REPT:['teks; jumlah','mengulang teks']};
const EH={'#DIV/0!':'pembagian dengan nol atau sel kosong. Bungkus dengan IFERROR atau periksa penyebutnya.','#N/A':'nilai yang dicari tidak ditemukan. Periksa ejaan, spasi berlebih (TRIM), atau tipe angka vs teks.',
 '#VALUE!':'tipe data salah, misalnya teks dijumlahkan dengan angka, atau susunan argumen keliru.','#NAME?':'nama fungsi salah ketik atau teks lupa diberi tanda kutip.','#REF!':'referensi tidak sah, misalnya kolom_ke melebihi lebar tabel.','#NUM!':'angka tidak valid untuk fungsi ini.',
 '#SPILL!':'hasil array tidak bisa tumpah karena sel tujuannya sudah berisi. Kosongkan sel di bawah/kanan.','#CALC!':'hasil array kosong, misalnya FILTER tidak menemukan baris.','#CIRC!':'referensi melingkar: rumus merujuk dirinya sendiri secara langsung atau tidak langsung.'};
const ST=()=>typeof store!=='undefined'?store:{get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const mission=(msg)=>{if(typeof award==='function')try{award(5,msg)}catch(e){}};
const csv=rows=>rows.map(r=>r.map(v=>{const s=v==null?'':String(v);return /[",;\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n');
function download(name,text,type='text/csv'){try{const b=new Blob(['\ufeff'+text],{type:type+';charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},500)}catch(e){}}
const slug=s=>String(s||'data').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'data';

/* ---------- 1. LEMBAR KERJA DENGAN MISI ---------- */
function baseSheet(L){const s=new X.Sheet();(L.d||[]).forEach((row,r)=>row.forEach((v,c)=>{if(v!==''&&v!=null)s.set(X.addr(r,c),v)}));
  Object.entries(L.x||{}).forEach(([a,v])=>s.set(a,v));
  Object.entries(L.f||{}).forEach(([k,f])=>{s.fmt[k]=f});return s}
const fmtOf=(s,a,L)=>{const p=X.parseAddr(a),c=X.colName(p.c);if(L.cf&&L.cf[a])return L.cf[a];if(p.r===0&&L.d&&L.d.length)return 'txt';return s.fmt[c]};
function autoFmt(s,a,L){/* format hasil rumus: pakai format kolom, atau format sel pertama yang dirujuk, kecuali fungsi hitung */
  const f=fmtOf(s,a,L);if(f)return f;if(!s.isF(a))return undefined;const raw=s.raw(a),fn=X.fnsOf(raw);
  if(fn.some(n=>/^(DATE|TODAY|EOMONTH|EDATE|WORKDAY)$/.test(n))&&!fn.some(n=>/^(YEAR|MONTH|DAY|DATEDIF|NETWORKDAYS|WEEKDAY|WEEKNUM|TEXT)$/.test(n)))return 'date';
  if(fn.some(n=>/^(COUNT|COUNTA|COUNTIF|COUNTIFS|COUNTBLANK|MATCH|ROWS|COLUMNS|LEN|FIND|SEARCH|YEAR|MONTH|DAY|DATEDIF|NETWORKDAYS|WEEKDAY|WEEKNUM|RANK|RANK\.EQ|CORREL)$/.test(n)))return undefined;
  const rf=X.refsOf(raw)[0];if(rf){const c=X.colName(rf.c1);const g=s.fmt[c];if(g&&g!=='date')return g;if(g==='date'&&/[-]/.test(raw)&&fn.length===0)return undefined;if(g==='date'&&fn.length===0&&/\+/.test(raw))return 'date'}return undefined}

function xlsheetViz(host,o){
  const L=(o&&o.lesson&&o.lesson.xl)||{d:[['Barang','Qty','Harga','Total'],['Kopi',3,25000,''],['Teh',5,12000,'']],f:{C:'rp',D:'rp'},tasks:[{q:'Di D2, hitung total = Qty × Harga, lalu isi ke bawah sampai D3.',at:'D2',a:'=B2*C2',fill:'D2:D3'}]};
  const key='rk-xl:'+((o&&o.lesson&&o.lesson.t)||'demo')+(L.id?':'+L.id:''),tasks=L.tasks||[];
  let saved=ST().get(key,{c:{},d:[]});
  let s=baseSheet(L);Object.entries(saved.c||{}).forEach(([a,v])=>s.set(a,v));
  const data=L.d||[];let R=Math.max(data.length+3,...Object.keys(L.x||{}).map(a=>X.parseAddr(a).r+2),...tasks.flatMap(t=>X.cells(t.fill||t.at)).map(a=>X.parseAddr(a).r+2),8);
  let C=Math.max(...data.map(r=>r.length),...Object.keys(L.x||{}).map(a=>X.parseAddr(a).c+1),...tasks.flatMap(t=>X.cells(t.fill||t.at)).map(a=>X.parseAddr(a).c+1),4)+1;
  R=Math.min(R,60);C=Math.min(C,18);
  let sel={r:tasks[0]?X.parseAddr(tasks[0].at).r:1,c:tasks[0]?X.parseAddr(tasks[0].at).c:0},anc=null,editing=false,drag=null,pick=null;
  const done=new Set(saved.d||[]);
  host.innerHTML=`<div class="xl">
   <div class="xl-top"><span class="xl-file">📗 ${H(L.n||'Buku1.xlsx')}</span><span class="xl-hint">Pemisah argumen boleh <b>;</b> (Excel berbahasa Indonesia) atau <b>,</b> · desimal pakai titik</span></div>
   <div class="xl-bar"><output class="xl-nb" aria-label="Kotak nama">A1</output><span class="xl-fx" aria-hidden="true">fx</span>
    <input class="xl-in" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Bilah rumus" placeholder="Ketik angka, teks, atau rumus yang diawali =">
    <button class="xl-ok" type="button" title="Masukkan (Enter)" aria-label="Masukkan">✓</button></div>
   <div class="xl-help" aria-live="polite"></div>
   <div class="xl-wrap" tabindex="0" role="grid" aria-label="Lembar kerja"><table class="xl-grid"></table></div>
   <div class="xl-tools">
    <button class="btn" data-a="down" title="Ctrl+D">⤓ Isi ke bawah</button><button class="btn" data-a="right" title="Ctrl+R">⤑ Isi ke kanan</button>
    <button class="btn" data-a="abs" title="F4 saat mengedit">$ Kunci referensi (F4)</button><button class="btn" data-a="del" title="Delete">⌫ Hapus isi</button>
    <button class="btn" data-a="reset">↺ Atur ulang</button><button class="btn" data-a="csv">⬇ Unduh data (.csv)</button><button class="btn" data-a="copy">⧉ Salin untuk ditempel ke Excel</button></div>
   <div class="xl-tabs" aria-hidden="true"><span class="on">${H(L.sh||'Sheet1')}</span>${(L.tabs||[]).map(t=>`<span>${H(t)}</span>`).join('')}<span class="xl-plus">+</span></div>
   ${tasks.length?`<div class="xl-ms"><div class="xl-ms-h"><b>Misi</b><span class="xl-ms-n"></span></div><ol class="xl-tasks">${tasks.map((t,i)=>`<li data-t="${i}"><span class="xl-st" aria-hidden="true"></span><div><p>${t.q}</p><div class="xl-tact"><button class="tlink" data-go="${i}">Pilih sel ${H(t.at)}</button>${t.h?`<details><summary>Petunjuk</summary><p>${t.h}</p></details>`:''}<details class="xl-ans"><summary>Lihat jawaban</summary><code>${H(t.a)}</code>${t.fill?` lalu isi sampai ${H(t.fill.split(':')[1])}`:''}</details></div><p class="xl-fb" aria-live="polite"></p></div></li>`).join('')}</ol></div>`:''}
  </div>`;
  const inp=q$('.xl-in',host),grid=q$('.xl-grid',host),wrap=q$('.xl-wrap',host),help=q$('.xl-help',host),nb=q$('.xl-nb',host);
  const persist=()=>{const c={};s.inp.forEach((v,k)=>{const b=baseSheet(L);if(b.raw(k)!==s.raw(k))c[k]=s.raw(k)});baseSheet(L).inp.forEach((v,k)=>{if(!s.inp.has(k))c[k]=''});saved={c,d:[...done]};ST().set(key,saved)};
  const widths=Array.from({length:C},(_,c)=>(L.w&&L.w[X.colName(c)])||Math.min(220,Math.max(72,...data.map(r=>String(r[c]??'').length*8+18))));
  function draw(){
    const ed=editing&&inp.value[0]==='='?X.refsOf(inp.value):[];
    const inRef=(r,c)=>ed.findIndex(g=>r>=g.r1&&r<=g.r2&&c>=g.c1&&c<=g.c2);
    const g=selRange();
    let h=`<colgroup><col style="width:38px">${widths.map(w=>`<col style="width:${w}px">`).join('')}</colgroup><thead><tr><th class="xl-corner"></th>${Array.from({length:C},(_,c)=>`<th class="${c>=g.c1&&c<=g.c2?'on':''}">${X.colName(c)}</th>`).join('')}</tr></thead><tbody>`;
    for(let r=0;r<R;r++){h+=`<tr><th class="${r>=g.r1&&r<=g.r2?'on':''}">${r+1}</th>`;
      for(let c=0;c<C;c++){const a=X.addr(r,c),v=s.val(r,c),f=s.isF(a),k=inRef(r,c);
        const ty=v==null?'':X.isE(v)?'e':typeof v==='number'?'n':typeof v==='boolean'?'b':'t';
        const cls=[ty&&'x'+ty,f&&'xf',r===sel.r&&c===sel.c&&'cur',r>=g.r1&&r<=g.r2&&c>=g.c1&&c<=g.c2&&(g.r1!==g.r2||g.c1!==g.c2)&&'rg',k>=0&&'xr xr'+(k%6),r===0&&data.length&&c<(data[0]||[]).length&&'xh',!f&&v!=null&&!s.inp.has(a)&&'xsp',isTarget(a)&&'xt'].filter(Boolean).join(' ');
        h+=`<td data-a="${a}" class="${cls}" role="gridcell"${r===sel.r&&c===sel.c?' aria-selected="true"':''}>${H(X.show(v,autoFmt(s,a,L)))}</td>`}
      h+='</tr>'}
    grid.innerHTML=h+'</tbody>';nb.textContent=g.r1===g.r2&&g.c1===g.c2?X.addr(sel.r,sel.c):`${X.addr(g.r1,g.c1)}:${X.addr(g.r2,g.c2)}`;
    if(!editing){inp.value=s.raw(X.addr(sel.r,sel.c));explain()}
    checkAll(false)}
  const tset=new Set(tasks.flatMap(t=>X.cells(t.fill||t.at)));
  const isTarget=a=>tset.has(a)&&s.raw(a)==='';
  const selRange=()=>{const a=anc||sel;return {r1:Math.min(a.r,sel.r),c1:Math.min(a.c,sel.c),r2:Math.max(a.r,sel.r),c2:Math.max(a.c,sel.c)}};
  function explain(){const v=inp.value,cur=s.val(sel.r,sel.c);let msg='';
    if(v[0]==='='){/* fungsi terdalam yang sedang diketik */
      const pos=inp.selectionStart??v.length,pre=v.slice(0,pos);let depth=0,fn='';
      for(let i=pre.length-1;i>=0;i--){const ch=pre[i];if(ch===')')depth++;else if(ch==='('){if(depth===0){const m=/([A-Za-z.]+)\s*$/.exec(pre.slice(0,i));fn=m?m[1].toUpperCase():'';break}depth--}}
      if(fn&&FH[fn])msg=`<code>${fn}(${H(FH[fn][0])})</code> · ${H(FH[fn][1])}`;
      else if(!editing&&X.isE(cur))msg=`<b class="bad">${cur.c}</b>: ${H(EH[cur.c]||'')}`;
      else if(!editing){const fns=[...new Set(X.fnsOf(v))].filter(n=>FH[n]);msg=fns.length?fns.map(n=>`<code>${n}</code> ${H(FH[n][1])}`).join(' · '):'Rumus: hasilnya dihitung ulang otomatis setiap kali sel yang dirujuk berubah.'}}
    else if(!editing&&X.isE(cur))msg=`<b class="bad">${cur.c}</b>: ${H(EH[cur.c]||'')}`;
    help.innerHTML=msg}
  function commit(move){if(!editing&&inp.value===s.raw(X.addr(sel.r,sel.c)))return mv(move);
    let v=inp.value;if(v[0]==='='){const open=(v.match(/\(/g)||[]).length-(v.match(/\)/g)||[]).length;if(open>0)v+=')'.repeat(open)}
    const a=X.addr(sel.r,sel.c);s.set(a,v.trim()===''?'':v);editing=false;persist();anc=null;
    const before=new Set(done);checkAll(true,a);mv(move);
    const nw=[...done].filter(i=>!before.has(i));if(nw.length)mission('· Misi Excel selesai')}
  function mv(d){editing=false;anc=null;if(d==='down')sel={r:Math.min(R-1,sel.r+1),c:sel.c};else if(d==='right')sel={r:sel.r,c:Math.min(C-1,sel.c+1)};draw();wrap.focus({preventScroll:true});scrollCur()}
  const scrollCur=()=>{const td=q$('td.cur',grid);if(td&&td.scrollIntoView)td.scrollIntoView({block:'nearest',inline:'nearest'})};
  /* periksa misi: hasil sel siswa dibandingkan dengan hasil rumus jawaban di salinan lembar yang berisi jawaban misi sebelumnya */
  function expected(i){const t=s.clone();t.inp=new Map();baseSheet(L).inp.forEach((v,k)=>t.inp.set(k,v));
    s.inp.forEach((v,k)=>{if(!tset.has(k))t.inp.set(k,v)});
    for(let j=0;j<=i;j++){const tk=tasks[j],p0=X.parseAddr(tk.at);for(const a of X.cells(tk.fill||tk.at)){const p=X.parseAddr(a);t.inp.set(a,X.shift(tk.a,p.r-p0.r,p.c-p0.c))}}
    t.memo.clear();return t}
  function check(i){const t=tasks[i],tg=X.cells(t.fill||t.at),ex=expected(i);
    for(const a of tg){const raw=s.raw(a);if(raw==='')return {ok:false,m:tg.length>1&&a!==tg[0]?`Sel ${a} masih kosong. Pilih ${tg[0]}, lalu tekan <b>Isi ke bawah</b>${t.fill&&X.parseRange(t.fill).c2>X.parseRange(t.fill).c1?' atau <b>Isi ke kanan</b>':''}.`:''};
      if(!t.val&&raw[0]!=='=')return {ok:false,m:`Sel ${a} berisi angka ketikan. Pakai rumus agar hasilnya ikut berubah saat data berubah.`};
      const p=X.parseAddr(a),v=s.val(p.r,p.c),w=ex.val(p.r,p.c);
      if(!X.same(v,w))return {ok:false,m:`Hasil ${a} = <b>${H(X.show(v,autoFmt(s,a,L)))}</b>, seharusnya <b>${H(X.show(w,autoFmt(ex,a,L)))}</b>.${X.isE(v)?' '+H(EH[v.c]||''):''}`}}
    const raw=s.raw(tg[0]).toUpperCase(),fns=X.fnsOf(raw);
    for(const n of t.need||[]){const alt=Array.isArray(n)?n:[n];if(!alt.some(x=>fns.includes(x)))return {ok:false,m:`Hasilnya benar, tetapi misi ini meminta fungsi <code>${alt.join('</code> atau <code>')}</code>.`}}
    if(t.abs&&!raw.includes('$'))return {ok:false,m:'Hasilnya benar, tetapi kunci referensinya dengan <code>$</code> agar aman saat disalin.'};
    return {ok:true,m:t.ok||'Benar! 🎉'}}
  function checkAll(talk,changed){let n=0;tasks.forEach((t,i)=>{const li=q$(`[data-t="${i}"]`,host);if(!li)return;const tg=X.cells(t.fill||t.at);
      const r=check(i);if(r.ok){done.add(i)}const ok=r.ok||done.has(i)&&r.ok;li.classList.toggle('ok',r.ok);
      if(talk&&changed&&tg.includes(changed)||talk&&changed&&r.ok&&!li.dataset.said){q$('.xl-fb',li).innerHTML=r.m;if(r.ok)li.dataset.said=1}
      if(r.ok)n++});
    const mn=q$('.xl-ms-n',host);if(mn)mn.textContent=`${n}/${tasks.length} selesai${n===tasks.length&&tasks.length?' · semua misi beres 🎉':''}`;
    if(talk)persist()}
  /* mengisi rumus ke rentang (seperti menarik fill handle) */
  function fill(dir){const g=selRange(),src=X.addr(g.r1,g.c1);let r2=g.r2,c2=g.c2;
    if(g.r1===g.r2&&g.c1===g.c2){if(dir==='down'){let last=g.r1;const nb2=[g.c1-1,g.c1+1].filter(c=>c>=0&&c<C);for(const c of nb2){let r=g.r1;while(r+1<R&&s.val(r+1,c)!=null)r++;last=Math.max(last,r)}
        if(last===g.r1){let r=g.r1;while(r+1<data.length)r++;last=r}r2=last}
      else{let c=g.c1;while(c+1<C&&s.val(0,c+1)!=null)c++;if(c===g.c1){const t=tasks.find(t=>t.fill&&X.cells(t.fill).includes(src));if(t)c=X.parseRange(t.fill).c2}c2=c}}
    const raw=s.raw(src);if(raw===''){help.innerHTML='Pilih sel yang berisi rumus dulu, lalu isi ke bawah atau ke kanan.';return}
    if(dir==='down')for(let r=g.r1+1;r<=r2;r++)for(let c=g.c1;c<=g.c2;c++)s.set(X.addr(r,c),X.shift(s.raw(X.addr(g.r1,c)),r-g.r1,0));
    else for(let c=g.c1+1;c<=c2;c++)for(let r=g.r1;r<=g.r2;r++)s.set(X.addr(r,c),X.shift(s.raw(X.addr(r,g.c1)),0,c-g.c1));
    persist();const before=new Set(done);anc=null;draw();checkAll(true,dir==='down'?X.addr(r2,g.c1):X.addr(g.r1,c2));
    help.innerHTML=`Rumus disalin ke ${dir==='down'?X.addr(g.r1,g.c1)+':'+X.addr(r2,g.c2):X.addr(g.r1,g.c1)+':'+X.addr(g.r2,c2)}. Referensi relatif ikut bergeser, referensi ber-$ tetap.`;
    if([...done].some(i=>!before.has(i)))mission('· Misi Excel selesai')}
  /* F4: ganti A1 → $A$1 → A$1 → $A1 → A1 pada referensi di posisi kursor */
  function toggleAbs(){const v=inp.value,pos=inp.selectionStart??v.length;if(v[0]!=='=')return;
    const re=/(\$?)([A-Za-z]{1,3})(\$?)(\d+)/g;let m,hit=null;while((m=re.exec(v))){if(pos>=m.index&&pos<=m.index+m[0].length){hit=m;break}}if(!hit){re.lastIndex=0;let last=null;while((m=re.exec(v))){if(m.index<pos)last=m}hit=last}
    if(!hit)return;const st=(hit[1]?2:0)+(hit[3]?1:0),nx={0:3,3:1,1:2,2:0}[st];const rep=(nx&2?'$':'')+hit[2]+(nx&1?'$':'')+hit[4];
    inp.value=v.slice(0,hit.index)+rep+v.slice(hit.index+hit[0].length);const np=hit.index+rep.length;inp.setSelectionRange(np,np);editing=true;draw();explain()}
  const canPoint=()=>{const v=inp.value,pos=inp.selectionStart??v.length;return editing&&v[0]==='='&&/[=(;,+\-*/^&<>:]\s*$|[=(;,+\-*/^&<>]\s*[$A-Za-z]{0,4}\$?\d*$/.test(v.slice(0,pos))};
  grid.addEventListener('mousedown',e=>{const td=e.target.closest('td[data-a]');if(!td)return;const p=X.parseAddr(td.dataset.a);
    if(canPoint()){e.preventDefault();/* mode menunjuk: klik sel memasukkan referensinya ke rumus */
      const v=inp.value,pos=inp.selectionStart??v.length;let pre=v.slice(0,pos);const mm=/\$?[A-Za-z]{1,3}\$?\d+(:\$?[A-Za-z]{1,3}\$?\d+)?$/.exec(pre);if(mm&&pick)pre=pre.slice(0,mm.index);
      pick={p,start:pre.length,post:v.slice(pos)};const ins=X.addr(p.r,p.c);inp.value=pre+ins+pick.post;inp.focus();inp.setSelectionRange(pre.length+ins.length,pre.length+ins.length);drag='pick';draw();explain();return}
    pick=null;if(editing)commit(null);
    if(e.shiftKey){anc=anc||{...sel};sel=p}else{anc=null;sel=p}drag='sel';draw();wrap.focus({preventScroll:true})});
  grid.addEventListener('mouseover',e=>{if(!drag||!(e.buttons&1))return;const td=e.target.closest('td[data-a]');if(!td)return;const p=X.parseAddr(td.dataset.a);
    if(drag==='pick'&&pick){const a=X.addr(pick.p.r,pick.p.c),b=X.addr(p.r,p.c),ins=a===b?a:X.addr(Math.min(pick.p.r,p.r),Math.min(pick.p.c,p.c))+':'+X.addr(Math.max(pick.p.r,p.r),Math.max(pick.p.c,p.c));
      const v=inp.value;inp.value=v.slice(0,pick.start)+ins+pick.post;inp.setSelectionRange(pick.start+ins.length,pick.start+ins.length);draw();return}
    if(drag==='sel'){anc=anc||{...sel};if(anc.r===p.r&&anc.c===p.c&&sel.r===p.r&&sel.c===p.c)return;sel=p;draw()}});
  addEventListener('mouseup',()=>{drag=null},{passive:true});
  grid.addEventListener('dblclick',e=>{const td=e.target.closest('td[data-a]');if(!td)return;editing=true;inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);draw()});
  inp.addEventListener('focus',()=>{if(!editing){editing=true;draw();inp.focus()}});
  inp.addEventListener('input',()=>{editing=true;pick=null;draw();explain()});
  inp.addEventListener('keyup',e=>{if(/Arrow|Home|End/.test(e.key))explain()});inp.addEventListener('click',explain);
  inp.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();commit(e.shiftKey?null:'down')}
    else if(e.key==='Tab'){e.preventDefault();commit('right')}
    else if(e.key==='Escape'){e.preventDefault();editing=false;pick=null;draw();wrap.focus({preventScroll:true})}
    else if(e.key==='F4'){e.preventDefault();toggleAbs()}});
  q$('.xl-ok',host).onclick=()=>commit(null);
  wrap.addEventListener('keydown',e=>{if(e.target!==wrap)return;const k=e.key;
    const mvTo=(dr,dc)=>{e.preventDefault();if(e.shiftKey){anc=anc||{...sel}}else anc=null;sel={r:Math.max(0,Math.min(R-1,sel.r+dr)),c:Math.max(0,Math.min(C-1,sel.c+dc))};draw();scrollCur()};
    if(k==='ArrowDown')mvTo(1,0);else if(k==='ArrowUp')mvTo(-1,0);else if(k==='ArrowLeft')mvTo(0,-1);else if(k==='ArrowRight')mvTo(0,1);
    else if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='d'){e.preventDefault();fill('down')}else if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='r'){e.preventDefault();fill('right')}
    else if(k==='Delete'||k==='Backspace'){e.preventDefault();clearSel()}
    else if(k==='Enter'||k==='F2'){e.preventDefault();editing=true;inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length)}
    else if(k.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();editing=true;inp.value=k;inp.focus();inp.setSelectionRange(1,1);draw();explain()}});
  function clearSel(){const g=selRange();for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++)s.set(X.addr(r,c),'');persist();draw()}
  host.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-go]');if(!b||b.tagName==='TD')return;
    if(b.dataset.go!=null){const t=tasks[+b.dataset.go];sel=X.parseAddr(t.at);anc=null;editing=false;draw();scrollCur();wrap.focus({preventScroll:true});return}
    const a=b.dataset.a;
    if(a==='down'||a==='right')fill(a);else if(a==='abs'){if(!editing){editing=true;inp.focus()}toggleAbs()}else if(a==='del')clearSel();
    else if(a==='reset'){if(!confirm('Kembalikan lembar ke data awal? Rumus yang kamu ketik akan dihapus.'))return;s=baseSheet(L);done.clear();qa('.xl-fb',host).forEach(x=>x.innerHTML='');qa('[data-said]',host).forEach(x=>delete x.dataset.said);persist();draw()}
    else if(a==='csv'){const rows=[];for(let r=0;r<Math.max(data.length,1);r++){const row=[];for(let c=0;c<C-1;c++){const v=s.val(r,c),f=autoFmt(s,X.addr(r,c),L);row.push(v==null?'':X.isE(v)?v.c:f==='date'&&typeof v==='number'?X.show(v,'date'):typeof v==='number'?X.show(v,'raw'):v)}rows.push(row)}download(slug(L.n)+'.csv',csv(rows))}
    else if(a==='copy'){const rows=[];for(let r=0;r<data.length;r++){rows.push((data[r]||[]).map((v,c)=>{const x=s.val(r,c);return x==null?'':typeof x==='number'&&autoFmt(s,X.addr(r,c),L)==='date'?X.show(x,'date'):typeof x==='number'?X.show(x,'raw').replace('.',','):String(x)}).join('\t'))}
      const txt=rows.join('\n');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{help.innerHTML='Data disalin. Buka Excel, klik sel A1, lalu tekan Ctrl+V.'},()=>{help.innerHTML='Browser menolak menyalin otomatis. Pakai tombol Unduh data.'})}});
  draw();checkAll(false);
  qa('.xl-tasks li',host).forEach((li,i)=>{if(done.has(i)){li.classList.add('ok');q$('.xl-fb',li).innerHTML=tasks[i].ok||'Benar! 🎉'}});
}

/* ---------- pivot: hitung dari baris data ---------- */
const AGG={sum:'Jumlah',count:'Hitung',avg:'Rata-rata',max:'Maks',min:'Min',dc:'Hitung unik'};
const SHOW={'':'Tanpa perhitungan',pt:'% dari total keseluruhan',pc:'% dari total kolom',pr:'% dari total baris',rk:'Peringkat (terbesar = 1)',df:'Selisih dari baris sebelumnya'};
const GRP={'':'Tanpa kelompok',d:'Hari',m:'Bulan',q:'Kuartal',y:'Tahun'};
function recs(D){const h=D[0];return D.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))}
const isDateF=(f,fmt)=>fmt&&fmt[f]==='date';
const toSer=v=>typeof v==='number'?v:typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?X.serial(+v.slice(0,4),+v.slice(5,7),+v.slice(8,10)):v;
function gkey(v,f,cfg){if(!isDateF(f,cfg.fmt)||!cfg.grp)return v;const t=X.fromSerial(toSer(v));
  return cfg.grp==='y'?String(t.y):cfg.grp==='q'?`${t.y} K${Math.ceil(t.m/3)}`:cfg.grp==='m'?`${t.y}-${String(t.m).padStart(2,'0')}`:toSer(v)}
function glabel(k,f,cfg){if(isDateF(f,cfg.fmt)&&cfg.grp==='m'){const [y,m]=String(k).split('-');return X.BLN[+m-1].slice(0,3)+' '+y}if(isDateF(f,cfg.fmt)&&(!cfg.grp||cfg.grp==='d'))return X.show(toSer(k),'date');return String(k)}
function agg(vals,a){const n=vals.filter(v=>typeof v==='number');if(a==='count')return vals.filter(v=>v!==''&&v!=null).length;if(a==='dc')return new Set(vals.map(String)).size;
  if(!n.length)return null;if(a==='sum')return n.reduce((s,x)=>s+x,0);if(a==='avg')return n.reduce((s,x)=>s+x,0)/n.length;if(a==='max')return Math.max(...n);return Math.min(...n)}
function pivot(rows,cfg){/* cfg: r baris, c kolom, v nilai, agg, show, flt:[bidang,nilai], grp, sort, top */
  let R=rows;if(cfg.flt&&cfg.flt[0]&&cfg.flt[1]!=='')R=R.filter(x=>String(x[cfg.flt[0]])===String(cfg.flt[1]));
  if(cfg.sl)for(const [f,vs] of Object.entries(cfg.sl))if(vs&&vs.length)R=R.filter(x=>vs.includes(String(x[f])));
  const a=cfg.agg||'sum',vf=cfg.v,kr=x=>cfg.r?gkey(x[cfg.r],cfg.r,cfg):'Total',kc=x=>cfg.c?gkey(x[cfg.c],cfg.c,cfg):'';
  const rk=[...new Set(R.map(kr))],ck=cfg.c?[...new Set(R.map(kc))]:[''];
  const sortK=(ks,f)=>ks.sort((p,q)=>typeof p==='number'&&typeof q==='number'?p-q:String(p).localeCompare(String(q),'id',{numeric:true}));
  sortK(rk,cfg.r);sortK(ck,cfg.c);
  const cell={},vals=x=>vf?x[vf]:1;
  for(const r of rk)for(const c of ck)cell[r+'\u0001'+c]=agg(R.filter(x=>kr(x)===r&&kc(x)===c).map(vals),vf?a:'count');
  const rt=Object.fromEntries(rk.map(r=>[r,agg(R.filter(x=>kr(x)===r).map(vals),vf?a:'count')])),ct=Object.fromEntries(ck.map(c=>[c,agg(R.filter(x=>kc(x)===c).map(vals),vf?a:'count')])),gt=agg(R.map(vals),vf?a:'count');
  let order=[...rk];
  if(cfg.sort==='desc'||cfg.sort==='asc')order.sort((p,q)=>((rt[p]??-Infinity)-(rt[q]??-Infinity))*(cfg.sort==='desc'?-1:1));
  if(cfg.top)order=order.slice(0,cfg.top);
  const sh=cfg.show||'';const T=(v,r,c)=>{if(v==null)return null;if(sh==='pt')return gt?v/gt:null;if(sh==='pc')return ct[c]?v/ct[c]:null;if(sh==='pr')return rt[r]?v/rt[r]:null;return v};
  const out={rk:order,ck,cell:(r,c)=>T(cell[r+'\u0001'+c],r,c),rt:r=>sh==='pt'?(gt?rt[r]/gt:null):sh==='pr'?1:sh==='pc'?(gt?rt[r]/gt:null):rt[r],ct:c=>sh==='pt'||sh==='pc'?(gt?ct[c]/gt:null):sh==='pr'?(gt?ct[c]/gt:null):ct[c],gt:sh?1:gt,raw:cell,n:R.length};
  if(sh==='rk'){const byV=[...order].sort((p,q)=>(rt[q]??0)-(rt[p]??0));out.cell=(r,c)=>cfg.c?null:byV.indexOf(r)+1;out.rt=r=>byV.indexOf(r)+1;out.gt=null}
  if(sh==='df'){out.cell=(r,c)=>{const i=order.indexOf(r);if(i<1)return null;const a2=cell[r+'\u0001'+c],b2=cell[order[i-1]+'\u0001'+c];return a2==null||b2==null?null:a2-b2};out.rt=r=>{const i=order.indexOf(r);return i<1?null:rt[r]-rt[order[i-1]]};out.gt=null}
  return out}
const vfmt=(cfg,fmt)=>cfg.show&&cfg.show!=='df'&&cfg.show!=='rk'?'pct':cfg.agg==='count'||cfg.agg==='dc'||!cfg.v?'int':fmt&&fmt[cfg.v]||'int';
/* ---------- grafik SVG ---------- */
function chartSVG(type,labels,series,fmt,pal,o={}){
  const W=o.w||560,Hh=o.h||260,pad={l:o.bar?118:58,r:16,t:16,b:o.bar?18:44},cw=W-pad.l-pad.r,ch=Hh-pad.t-pad.b;
  const sh=v=>v==null?'':fmt==='rp'?compact(v,'Rp'):fmt==='pct'?X.show(v,'pct'):compact(v,'');
  const col=i=>pal[i%pal.length];
  if(!labels.length)return '<p class="muted">Tidak ada data untuk ditampilkan.</p>';
  if(type==='pie'){const tot=series[0].vals.reduce((s,v)=>s+(v||0),0)||1,cx=W/2-90,cy=Hh/2,r=Math.min(Hh/2-14,110),ri=r*.58;let a0=-Math.PI/2,h='';
    labels.forEach((l,i)=>{const v=series[0].vals[i]||0,a1=a0+v/tot*Math.PI*2,lg=a1-a0>Math.PI?1:0,p=(a,rr)=>[cx+rr*Math.cos(a),cy+rr*Math.sin(a)];const [x0,y0]=p(a0,r),[x1,y1]=p(a1,r),[x2,y2]=p(a1,ri),[x3,y3]=p(a0,ri);
      h+=`<path d="M${x0} ${y0}A${r} ${r} 0 ${lg} 1 ${x1} ${y1}L${x2} ${y2}A${ri} ${ri} 0 ${lg} 0 ${x3} ${y3}Z" fill="${col(i)}"><title>${H(l)}: ${H(sh(v))} (${X.show(v/tot,'pct')})</title></path>`;a0=a1});
    h+=`<text x="${cx}" y="${cy-2}" text-anchor="middle" class="xc-big">${H(sh(tot))}</text><text x="${cx}" y="${cy+16}" text-anchor="middle" class="xc-lb">total</text>`;
    h+=labels.map((l,i)=>`<g transform="translate(${W/2+40},${24+i*22})"><rect width="12" height="12" rx="3" fill="${col(i)}"/><text x="18" y="11" class="xc-lg">${H(String(l).slice(0,22))} · ${X.show((series[0].vals[i]||0)/tot,'pct')}</text></g>`).join('');
    return `<svg viewBox="0 0 ${W} ${Hh}" class="xc" role="img" aria-label="Grafik donat">${h}</svg>`}
  const all=series.flatMap(s=>s.vals).filter(v=>v!=null),mx=Math.max(0,...all),mn=Math.min(0,...all),span=(mx-mn)||1,nice=niceMax(mx),lo=mn<0?-niceMax(-mn):0,rg=nice-lo||1;
  let h='';const ticks=4;
  if(o.bar){/* batang mendatar */
    const bh=ch/labels.length,g=Math.min(26,bh*.7/series.length);
    for(let i=0;i<=ticks;i++){const x=pad.l+cw*i/ticks;h+=`<line x1="${x}" x2="${x}" y1="${pad.t}" y2="${pad.t+ch}" class="xc-gr"/>`}
    labels.forEach((l,i)=>{const y=pad.t+i*bh+(bh-g*series.length)/2;h+=`<text x="${pad.l-8}" y="${y+g*series.length/2+4}" text-anchor="end" class="xc-ax">${H(String(l).slice(0,16))}</text>`;
      series.forEach((s,k)=>{const v=s.vals[i]||0,w=Math.max(0,(v-lo)/rg*cw);h+=`<rect x="${pad.l}" y="${y+k*g}" width="${w}" height="${g-3}" rx="3" fill="${col(series.length>1?k:o.hi!=null&&o.hi!==i?1:0)}"><title>${H(l)}: ${H(sh(v))}</title></rect>${series.length===1?`<text x="${pad.l+w+5}" y="${y+g/2+3}" class="xc-v">${H(sh(v))}</text>`:''}`})});
    return `<svg viewBox="0 0 ${W} ${Math.max(Hh,labels.length*30+40)}" class="xc" role="img" aria-label="Grafik batang">${h}</svg>`.replace(`0 0 ${W} ${Hh}`,`0 0 ${W} ${Hh}`)}
  for(let i=0;i<=ticks;i++){const v=lo+rg*i/ticks,y=pad.t+ch-(v-lo)/rg*ch;h+=`<line x1="${pad.l}" x2="${pad.l+cw}" y1="${y}" y2="${y}" class="xc-gr"/><text x="${pad.l-6}" y="${y+4}" text-anchor="end" class="xc-ax">${H(sh(v))}</text>`}
  const bw=cw/labels.length,step=Math.ceil(labels.length/12);
  labels.forEach((l,i)=>{if(i%step===0)h+=`<text x="${pad.l+bw*i+bw/2}" y="${Hh-pad.b+16}" text-anchor="middle" class="xc-ax">${H(String(l).slice(0,10))}</text>`});
  const y0=pad.t+ch-(0-lo)/rg*ch;
  if(type==='line'){series.forEach((s,k)=>{const pts=s.vals.map((v,i)=>v==null?null:[pad.l+bw*i+bw/2,pad.t+ch-(v-lo)/rg*ch]);const d=pts.filter(Boolean).map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
      if(series.length===1&&pts.filter(Boolean).length>1){const f=pts.filter(Boolean);h+=`<path d="${d}L${f[f.length-1][0]} ${y0}L${f[0][0]} ${y0}Z" fill="${col(k)}" opacity=".12"/>`}
      h+=`<path d="${d}" fill="none" stroke="${col(k)}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`+pts.map((p,i)=>p?`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${col(k)}"><title>${H(labels[i])}${s.n?' · '+H(s.n):''}: ${H(sh(s.vals[i]))}</title></circle>`:'').join('')});
    if(series.length===1){const v=series[0].vals,mxI=v.indexOf(Math.max(...v.filter(x=>x!=null)));if(mxI>=0)h+=`<text x="${pad.l+bw*mxI+bw/2}" y="${pad.t+ch-(v[mxI]-lo)/rg*ch-10}" text-anchor="middle" class="xc-v">${H(sh(v[mxI]))}</text>`}}
  else{const g=Math.min(44,bw*.72/series.length);labels.forEach((l,i)=>series.forEach((s,k)=>{const v=s.vals[i];if(v==null)return;const x=pad.l+bw*i+(bw-g*series.length)/2+k*g,y=pad.t+ch-(Math.max(v,0)-lo)/rg*ch,hh=Math.abs(v)/rg*ch;
      h+=`<rect x="${x}" y="${v>=0?y:y0}" width="${g-3}" height="${hh}" rx="3" fill="${col(series.length>1?k:o.hi!=null&&o.hi!==i?1:0)}"><title>${H(l)}${s.n?' · '+H(s.n):''}: ${H(sh(v))}</title></rect>${series.length===1&&labels.length<=12?`<text x="${x+(g-3)/2}" y="${(v>=0?y:y0+hh)-5}" text-anchor="middle" class="xc-v">${H(sh(v))}</text>`:''}`}))}
  if(series.length>1)h+=series.map((s,k)=>`<g transform="translate(${pad.l+k*120},${Hh-12})"><rect width="10" height="10" rx="2" fill="${col(k)}"/><text x="14" y="9" class="xc-lg">${H(String(s.n).slice(0,14))}</text></g>`).join('');
  return `<svg viewBox="0 0 ${W} ${Hh}" class="xc" role="img" aria-label="Grafik">${h}</svg>`}
const niceMax=v=>{if(v<=0)return 1;const e=10**Math.floor(Math.log10(v)),m=v/e;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*e};
const compact=(v,p)=>{const a=Math.abs(v),s=v<0?'-':'';if(a>=1e9)return s+p+X.fmtNum(a/1e9,a>=1e10?0:1).replace(/,0$/,'')+' M';if(a>=1e6)return s+p+X.fmtNum(a/1e6,a>=1e7?0:1).replace(/,0$/,'')+' jt';if(a>=1e4)return s+p+X.fmtNum(a/1e3,0)+' rb';return s+p+X.show(v)};
const PALS={hijau:['#1E7145','#8BC34A','#F4B400','#2B7CD3','#D9534F','#7E57C2','#26A69A'],biru:['#1F4E79','#5B9BD5','#ED7D31','#A5A5A5','#FFC000','#70AD47','#264478'],senja:['#F2545B','#F7B32B','#2EC4B6','#7B61FF','#3D348B','#FF8C42','#06D6A0']};

/* ---------- 2. PIVOTTABLE ---------- */
function xlpivotViz(host,o){
  const L=(o&&o.lesson&&o.lesson.xlp)||{d:[['Kota','Produk','Omzet'],['Medan','Kopi',100],['Medan','Teh',50],['Bandung','Kopi',80]],tasks:[]};
  const rows=recs(L.d),F=L.d[0],fmt=L.f||{},tasks=L.tasks||[],key='rk-xlp:'+((o&&o.lesson&&o.lesson.t)||'demo');
  const sv=ST().get(key,{});let cfg={r:'',c:'',v:'',agg:'sum',show:'',flt:['',''],grp:'',sort:'',top:0,heat:false,chart:'col',tot:true,fmt,...(L.start||{}),...(sv.cfg||{})};cfg.fmt=fmt;
  const done=new Set(sv.d||[]);
  const numF=f=>rows.some(x=>typeof x[f]==='number')&&!isDateF(f,fmt);
  host.innerHTML=`<div class="xp">
   <div class="xp-side"><div class="xp-h">Bidang PivotTable</div><p class="xp-tip">Seret bidang ke area di bawah, atau klik bidang lalu pilih areanya.</p>
    <div class="xp-fields">${F.map(f=>`<button class="xp-f" draggable="true" data-f="${H(f)}" type="button"><span class="xp-ic">${isDateF(f,fmt)?'📅':numF(f)?'∑':'Aa'}</span>${H(f)}</button>`).join('')}</div>
    <div class="xp-menu" hidden></div>
    <div class="xp-areas">${[['flt','Filter'],['c','Kolom'],['r','Baris'],['v','Nilai']].map(([k,t])=>`<div class="xp-area" data-z="${k}"><div class="xp-ah">${t}</div><div class="xp-slot"></div></div>`).join('')}</div>
    <div class="xp-opts">
     <label>Ringkas nilai dengan<select class="inp" data-o="agg">${Object.entries(AGG).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
     <label>Tampilkan nilai sebagai<select class="inp" data-o="show">${Object.entries(SHOW).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
     <label class="xp-grp">Kelompokkan tanggal<select class="inp" data-o="grp">${Object.entries(GRP).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
     <label class="xp-fv">Nilai filter<select class="inp" data-o="fv"></select></label>
     <label>Urutkan baris<select class="inp" data-o="sort"><option value="">A ke Z</option><option value="desc">Nilai terbesar dulu</option><option value="asc">Nilai terkecil dulu</option></select></label>
     <label>Tampilkan<select class="inp" data-o="top"><option value="0">Semua baris</option><option value="3">3 teratas</option><option value="5">5 teratas</option><option value="10">10 teratas</option></select></label>
     <label>PivotChart<select class="inp" data-o="chart"><option value="col">Kolom</option><option value="bar">Batang mendatar</option><option value="line">Garis</option><option value="pie">Donat</option><option value="">Tanpa grafik</option></select></label>
     <label class="xp-ck"><input type="checkbox" data-o="heat"> Skala warna (conditional formatting)</label>
     <label class="xp-ck"><input type="checkbox" data-o="tot"> Total keseluruhan</label>
     <button class="btn" data-a="clear" type="button">Kosongkan pivot</button>
    </div></div>
   <div class="xp-main"><div class="xp-cap"></div><div class="xp-tbl" tabindex="0" role="region" aria-label="Hasil PivotTable"></div><div class="xp-chart"></div><details class="xp-eq"><summary>Rumus yang setara (SUMIFS/COUNTIFS)</summary><div class="xp-eqb"></div></details>
    ${tasks.length?`<div class="xl-ms"><div class="xl-ms-h"><b>Misi PivotTable</b><span class="xl-ms-n"></span></div><ol class="xl-tasks">${tasks.map((t,i)=>`<li data-t="${i}"><span class="xl-st" aria-hidden="true"></span><div><p>${t.q}</p>${t.h?`<details><summary>Petunjuk</summary><p>${t.h}</p></details>`:''}</div></li>`).join('')}</ol></div>`:''}
    <div class="xp-act"><button class="btn" data-a="csv" type="button">⬇ Unduh data mentah (.csv)</button><button class="btn" data-a="pcsv" type="button">⬇ Unduh hasil pivot (.csv)</button></div></div></div>`;
  const menu=q$('.xp-menu',host);
  const put=(f,z)=>{if(z==='flt')cfg.flt=[f,''];else{for(const k of ['r','c','v'])if(cfg[k]===f)cfg[k]='';if(cfg.flt[0]===f)cfg.flt=['',''];cfg[z]=f;if(z==='v'&&!numF(f))cfg.agg='count';if(z==='v'&&numF(f)&&cfg.agg==='count')cfg.agg='sum'}draw()};
  qa('.xp-f',host).forEach(b=>{b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',b.dataset.f)});
    b.addEventListener('click',()=>{menu.hidden=false;menu.innerHTML=`<b>${H(b.dataset.f)}</b> ke: ${[['r','Baris'],['c','Kolom'],['v','Nilai'],['flt','Filter']].map(([k,t])=>`<button class="chip" data-z2="${k}" data-f="${H(b.dataset.f)}" type="button">${t}</button>`).join('')}`;const c=q$('.chip',menu);if(c)c.focus()})});
  menu.addEventListener('click',e=>{const b=e.target.closest('[data-z2]');if(!b)return;menu.hidden=true;put(b.dataset.f,b.dataset.z2)});
  qa('.xp-area',host).forEach(a=>{a.addEventListener('dragover',e=>{e.preventDefault();a.classList.add('on')});a.addEventListener('dragleave',()=>a.classList.remove('on'));a.addEventListener('drop',e=>{e.preventDefault();a.classList.remove('on');const f=e.dataTransfer.getData('text/plain');if(F.includes(f))put(f,a.dataset.z)})});
  host.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){const z=x.dataset.x;if(z==='flt')cfg.flt=['',''];else cfg[z]='';draw();return}
    const b=e.target.closest('[data-a]');if(!b)return;
    if(b.dataset.a==='clear'){cfg={...cfg,r:'',c:'',v:'',flt:['',''],show:'',grp:'',sort:'',top:0};draw()}
    if(b.dataset.a==='csv')download(slug(L.n)+'.csv',csv(L.d.map(r=>r.map((v,i)=>fmt[F[i]]==='date'&&typeof v==='number'?X.show(v,'date'):v))));
    if(b.dataset.a==='pcsv'){const P=pivot(rows,cfg),out=[[cfg.r||'',...P.ck.map(c=>cfg.c?glabel(c,cfg.c,cfg):(cfg.v?`${AGG[cfg.agg]} ${cfg.v}`:'Hitung')),'Total']];P.rk.forEach(r=>out.push([glabel(r,cfg.r,cfg),...P.ck.map(c=>P.cell(r,c)),P.rt(r)]));download('pivot-'+slug(L.n)+'.csv',csv(out))}});
  host.addEventListener('change',e=>{const t=e.target.dataset.o;if(!t)return;const v=e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(t==='fv')cfg.flt=[cfg.flt[0],v];else if(t==='top')cfg.top=+v;else cfg[t]=v;draw()});
  function draw(){
    qa('.xp-area',host).forEach(a=>{const z=a.dataset.z,f=z==='flt'?cfg.flt[0]:cfg[z];q$('.xp-slot',a).innerHTML=f?`<span class="xp-tag">${z==='v'?H(AGG[cfg.agg]+' '+f):H(f)}<button data-x="${z}" type="button" aria-label="Keluarkan ${H(f)}">×</button></span>`:'<span class="xp-empty">seret ke sini</span>'});
    qa('.xp-f',host).forEach(b=>b.classList.toggle('on',[cfg.r,cfg.c,cfg.v,cfg.flt[0]].includes(b.dataset.f)));
    qa('[data-o]',host).forEach(el=>{const t=el.dataset.o;if(el.type==='checkbox')el.checked=!!cfg[t];else if(t==='fv'){el.innerHTML=`<option value="">(Semua)</option>`+(cfg.flt[0]?[...new Set(rows.map(x=>String(x[cfg.flt[0]])))].sort().map(v=>`<option${v===cfg.flt[1]?' selected':''}>${H(v)}</option>`).join(''):'');el.disabled=!cfg.flt[0]}else el.value=String(cfg[t]??'')});
    q$('.xp-grp',host).hidden=!(isDateF(cfg.r,fmt)||isDateF(cfg.c,fmt));q$('.xp-fv',host).hidden=!cfg.flt[0];
    const cap=q$('.xp-cap',host),tb=q$('.xp-tbl',host),chEl=q$('.xp-chart',host),eq=q$('.xp-eqb',host);
    if(!cfg.r&&!cfg.v){cap.innerHTML='';tb.innerHTML=`<div class="xp-blank"><b>PivotTable masih kosong</b><span>Mulai dengan menaruh satu bidang kategori ke <b>Baris</b> dan satu bidang angka ke <b>Nilai</b>.</span></div>`;chEl.innerHTML='';eq.innerHTML='';status();return}
    const P=pivot(rows,cfg),vf=vfmt(cfg,fmt),vn=cfg.v?`${AGG[cfg.agg]} dari ${cfg.v}`:'Hitung baris';
    cap.innerHTML=`${cfg.flt[0]?`<span class="xp-chip">${H(cfg.flt[0])}: ${H(cfg.flt[1]||'(Semua)')}</span>`:''}<span>${P.n} baris data diringkas menjadi ${P.rk.length} baris${cfg.c?` × ${P.ck.length} kolom`:''}</span>`;
    const cells=P.rk.flatMap(r=>P.ck.map(c=>P.cell(r,c))).filter(v=>typeof v==='number'),mx=Math.max(...cells,0),mn=Math.min(...cells,0);
    const heat=v=>cfg.heat&&typeof v==='number'&&mx!==mn?` style="background:color-mix(in srgb,#1E7145 ${Math.round(8+(v-mn)/(mx-mn)*55)}%,var(--surface))"`:'';
    tb.innerHTML=`<table class="xp-t"><thead>${cfg.c?`<tr><th class="xp-th0">${H(vn)}</th><th colspan="${P.ck.length+(cfg.tot?1:0)}">Label kolom: ${H(cfg.c)}${cfg.grp&&isDateF(cfg.c,fmt)?' ('+GRP[cfg.grp]+')':''}</th></tr>`:''}<tr><th>${H(cfg.r?cfg.r+(cfg.grp&&isDateF(cfg.r,fmt)?' ('+GRP[cfg.grp]+')':''):'')}</th>${P.ck.map(c=>`<th>${H(cfg.c?glabel(c,cfg.c,cfg):vn)}</th>`).join('')}${cfg.c&&cfg.tot?'<th>Total</th>':''}</tr></thead>
     <tbody>${P.rk.map(r=>`<tr><th>${H(cfg.r?glabel(r,cfg.r,cfg):'Total')}</th>${P.ck.map(c=>{const v=P.cell(r,c);return `<td${heat(v)}>${H(X.show(v,cfg.show==='rk'?'int':vf))}</td>`}).join('')}${cfg.c&&cfg.tot?`<td class="xp-rt">${H(X.show(P.rt(r),cfg.show==='rk'?'int':vf))}</td>`:''}</tr>`).join('')}</tbody>
     ${cfg.tot&&cfg.r&&cfg.show!=='rk'&&cfg.show!=='df'?`<tfoot><tr><th>Total keseluruhan</th>${P.ck.map(c=>`<td>${H(X.show(P.ct(c),vf))}</td>`).join('')}${cfg.c?`<td>${H(X.show(P.gt,vf))}</td>`:''}</tr></tfoot>`:''}</table>`;
    if(cfg.chart&&cfg.r){const labels=P.rk.map(r=>glabel(r,cfg.r,cfg)),series=cfg.c&&cfg.chart!=='pie'?P.ck.map(c=>({n:glabel(c,cfg.c,cfg),vals:P.rk.map(r=>P.cell(r,c))})):[{n:vn,vals:P.rk.map(r=>cfg.c?P.rt(r):P.cell(r,''))}];
      chEl.innerHTML=`<div class="xp-ch-h">PivotChart · ${H(vn)} per ${H(cfg.r)}</div>`+chartSVG(cfg.chart==='bar'?'col':cfg.chart,labels,series,vf,PALS.hijau,{bar:cfg.chart==='bar'})}else chEl.innerHTML='';
    /* rumus setara: menghubungkan PivotTable dengan SUMIFS yang sudah dipelajari */
    const col=f=>X.colName(F.indexOf(f)),n=L.d.length,rng=f=>`${col(f)}2:${col(f)}${n}`;
    if(cfg.r&&!isDateF(cfg.r,fmt)&&(!cfg.agg||['sum','count','avg','max','min'].includes(cfg.agg))&&!cfg.c){const fn={sum:'SUMIFS',count:'COUNTIFS',avg:'AVERAGEIFS',max:'MAXIFS',min:'MINIFS'}[cfg.v?cfg.agg:'count'];
      const ex=P.rk.slice(0,3).map(r=>`=${fn}(${fn==='COUNTIFS'?'':rng(cfg.v)+';'}${rng(cfg.r)};"${r}"${cfg.flt[0]&&cfg.flt[1]?`;${rng(cfg.flt[0])};"${cfg.flt[1]}"`:''})   → ${X.show(P.raw[r+'\u0001'],vfmt({...cfg,show:''},fmt))}`).join('\n');
      eq.innerHTML=`<p class="muted">PivotTable menghitung hal yang sama dengan rumus berikut untuk setiap baris, tanpa kamu menulisnya satu per satu:</p><pre class="code">${H(ex)}</pre>`}
    else eq.innerHTML='<p class="muted">Rumus setara ditampilkan untuk pivot satu bidang baris (bukan tanggal) tanpa bidang kolom.</p>';
    ST().set(key,{cfg:{...cfg,fmt:undefined},d:[...done]});status()}
  function status(){let n=0;tasks.forEach((t,i)=>{const w=t.want,ok=Object.entries(w).every(([k,v])=>k==='flt'?String(cfg.flt[0])===String(v[0])&&String(cfg.flt[1])===String(v[1]):String(cfg[k]??'')===String(v??''));
      const li=q$(`[data-t="${i}"]`,host);if(ok&&!done.has(i)){done.add(i);mission('· Misi PivotTable selesai');ST().set(key,{cfg:{...cfg,fmt:undefined},d:[...done]})}
      if(li)li.classList.toggle('ok',ok||done.has(i));if(ok||done.has(i))n++});
    const mn=q$('.xl-ms-n',host);if(mn)mn.textContent=`${n}/${tasks.length} selesai${n===tasks.length&&tasks.length?' · semua misi beres 🎉':''}`}
  draw();
}

/* ---------- 3. DASHBOARD DENGAN SLICER ---------- */
function xldashViz(host,o){
  const L=(o&&o.lesson&&o.lesson.xld)||null;if(!L){host.innerHTML='<p class="muted">Data dashboard tidak tersedia.</p>';return}
  const rows=recs(L.d),fmt=L.f||{},sl={};let pal='hijau';(L.sl||[]).forEach(f=>sl[f]=[]);
  host.innerHTML=`<div class="xd" data-pal="hijau"><div class="xd-top"><div><div class="xd-k">${H(L.k||'Dashboard')}</div><h4 class="xd-t">${H(L.n||'Dashboard penjualan')}</h4></div>
    <div class="xd-th" role="group" aria-label="Tema warna">${Object.keys(PALS).map(k=>`<button type="button" data-p="${k}" aria-pressed="${k==='hijau'}" title="Tema ${k}"><i style="background:${PALS[k][0]}"></i><i style="background:${PALS[k][1]}"></i><i style="background:${PALS[k][2]}"></i></button>`).join('')}</div></div>
   <div class="xd-sl">${(L.sl||[]).map(f=>`<div class="xd-s"><div class="xd-sh"><span>${H(f)}</span><button type="button" data-clr="${H(f)}" title="Hapus filter" aria-label="Hapus filter ${H(f)}">⨯</button></div><div class="xd-sb">${[...new Set(rows.map(x=>String(x[f])))].sort((a,b)=>a.localeCompare(b,'id',{numeric:true})).map(v=>`<button type="button" data-s="${H(f)}" data-v="${H(v)}" aria-pressed="false">${H(v)}</button>`).join('')}</div></div>`).join('')}</div>
   <div class="xd-kpi"></div><div class="xd-ch"></div><p class="xd-n"></p></div>`;
  const draw=()=>{const box=q$('.xd',host);box.dataset.pal=pal;const P=PALS[pal];
    const R=rows.filter(x=>Object.entries(sl).every(([f,vs])=>!vs.length||vs.includes(String(x[f]))));
    q$('.xd-kpi',host).innerHTML=(L.kpi||[]).map((k,i)=>{const v=k.fn?k.fn:agg(R.map(x=>k.v?x[k.v]:1),k.v?k.agg||'sum':'count');let val=v;
        if(k.ratio){const a=agg(R.map(x=>x[k.ratio[0]]),'sum'),b=agg(R.map(x=>x[k.ratio[1]]),'sum');val=b?a/b:null}
        const full=k.ratio?null:agg(rows.map(x=>k.v?x[k.v]:1),k.v?k.agg||'sum':'count'),share=full&&!k.ratio&&(k.agg||'sum')==='sum'&&R.length<rows.length?` · ${X.show(val/full,'pct')} dari total`:'';
        return `<div class="xd-card" style="--a:${P[i%P.length]}"><span>${H(k.t)}</span><b>${H(k.f==='rp'?compact(val,'Rp'):X.show(val,k.f||'int'))}</b><small>${H(k.s||'')}${share}</small></div>`}).join('');
    q$('.xd-ch',host).innerHTML=(L.ch||[]).map(c=>{const cfg={r:c.r,v:c.v,agg:c.agg||'sum',grp:c.grp||'',sort:c.sort||'',top:c.top||0,fmt,c:c.c||''},Pv=pivot(R,cfg),labels=Pv.rk.map(r=>glabel(r,c.r,cfg));
        const series=c.c?Pv.ck.map(k=>({n:glabel(k,c.c,cfg),vals:Pv.rk.map(r=>Pv.cell(r,k))})):[{n:c.v,vals:Pv.rk.map(r=>Pv.cell(r,''))}];
        const vals=series[0].vals,hi=c.hi?vals.indexOf(Math.max(...vals.filter(v=>v!=null))):null;
        return `<figure class="xd-fig${c.wide?' wide':''}"><figcaption>${H(c.t)}</figcaption>${chartSVG(c.type==='bar'?'col':c.type,labels,series,c.agg==='count'?'int':fmt[c.v]||'int',P,{bar:c.type==='bar',hi,h:c.h||230,w:c.wide?760:420})}</figure>`}).join('');
    const act=Object.entries(sl).filter(([f,v])=>v.length).map(([f,v])=>`${f}: ${v.join(', ')}`);
    q$('.xd-n',host).textContent=`${R.length} dari ${rows.length} transaksi${act.length?' · filter '+act.join(' · '):' · klik tombol slicer untuk menyaring semua grafik sekaligus'}`;
    qa('[data-s]',host).forEach(b=>b.setAttribute('aria-pressed',sl[b.dataset.s].includes(b.dataset.v)));qa('[data-p]',host).forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===pal))};
  host.addEventListener('click',e=>{const b=e.target.closest('[data-s],[data-clr],[data-p]');if(!b)return;
    if(b.dataset.p){pal=b.dataset.p}else if(b.dataset.clr!=null){sl[b.dataset.clr]=[]}else{const f=b.dataset.s,v=b.dataset.v,a=sl[f];sl[f]=e.ctrlKey||e.metaKey?(a.includes(v)?a.filter(x=>x!==v):[...a,v]):(a.length===1&&a[0]===v?[]:[v])}draw()});
  draw();
}
Object.assign(VIZ2,{xlsheet:xlsheetViz,xlpivot:xlpivotViz,xldash:xldashViz});
Object.assign(VIZ2T,{xlsheet:'Lab Excel: lembar kerja dengan misi',xlpivot:'Lab PivotTable & PivotChart',xldash:'Dashboard interaktif dengan slicer'});
})()}
