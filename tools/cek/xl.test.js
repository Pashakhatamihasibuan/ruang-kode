/* Uji mesin rumus Excel (src/js/viz-xl.js) terhadap hasil Excel 365 yang sudah diketahui.
   Jalankan: node tools/cek/xl.test.js */
const XLE = require('../../src/js/viz-xl.js');
const s = new XLE.Sheet();
const data = [
  ['Tanggal', 'Kota', 'Produk', 'Qty', 'Harga'],
  ['2026-01-05', 'Medan', 'Kopi', 3, 25000],
  ['2026-01-12', 'Bandung', 'Teh', 10, 12000],
  ['2026-02-03', 'Medan', 'Roti', 5, 18000],
  ['2026-02-20', 'Jakarta', 'Kopi', 7, 25000],
  ['2026-03-01', 'Bandung', 'Kopi', 2, 25000],
  ['2026-03-15', 'Jakarta', 'Teh', '', 12000],
];
data.forEach((row, r) => row.forEach((v, c) => s.set(XLE.addr(r, c), v)));
let fail = 0, n = 0;
const T = (f, want, at = 'H1') => {
  n++; s.set(at, f); const p = XLE.parseAddr(at); const v = s.val(p.r, p.c);
  const ok = XLE.isE(want) ? XLE.isE(v) && v.c === want.c : XLE.same(v, want);
  if (!ok) { fail++; console.log('GAGAL', f, '→', v, 'harus', want); }
};
const E = XLE.E;
T('=SUM(D2:D7)', 27); T('=AVERAGE(D2:D7)', 5.4); T('=COUNT(D2:D7)', 5); T('=COUNTA(D2:D7)', 5); T('=COUNTBLANK(D2:D7)', 1);
T('=COUNTIF(B2:B7;"Medan")', 2); T('=COUNTIF(B2:B7,"medan")', 2); T('=COUNTIF(D2:D7;">=5")', 3); T('=COUNTIF(B2:B7;"B*")', 2); T('=COUNTIF(B2:B7;"<>Medan")', 4);
T('=SUMIF(B2:B7;"Medan";D2:D7)', 8); T('=SUMIFS(D2:D7;B2:B7;"Medan";C2:C7;"Kopi")', 3); T('=AVERAGEIF(C2:C7;"Kopi";D2:D7)', 4);
T('=MAXIFS(D2:D7;C2:C7;"Kopi")', 7); T('=MINIFS(D2:D7;C2:C7;"Kopi")', 2);
T('=D2*E2', 75000); T('=SUMPRODUCT(D2:D7;E2:E7)', 75000 + 120000 + 90000 + 175000 + 50000);
T('=IF(D2>=5;"Besar";"Kecil")', 'Kecil'); T('=IF(D3>=5,"Besar","Kecil")', 'Besar'); T('=IFS(D3>8;"A";D3>4;"B";TRUE;"C")', 'A');
T('=AND(D2>1;E2>1000)', true); T('=OR(D2>10;E2>100000)', false); T('=NOT(D2>1)', false);
T('=VLOOKUP("Teh";C2:E7;3;FALSE)', 12000); T('=VLOOKUP("Susu";C2:E7;3;FALSE)', E('#N/A')); T('=IFERROR(VLOOKUP("Susu";C2:E7;3;FALSE);0)', 0);
T('=XLOOKUP("Roti";C2:C7;E2:E7)', 18000); T('=XLOOKUP("Susu";C2:C7;E2:E7;"tidak ada")', 'tidak ada'); T('=XLOOKUP("Kopi";C2:C7;B2:B7;;0;-1)', 'Bandung');
T('=INDEX(B2:B7;MATCH("Roti";C2:C7;0))', 'Medan'); T('=MATCH("Teh";C2:C7;0)', 2); T('=INDEX(B2:E7;2;4)', 12000);
T('=LEFT("Jakarta";3)', 'Jak'); T('=RIGHT("INV-2026-001";3)', '001'); T('=MID("INV-2026-001";5;4)', '2026'); T('=LEN("Kopi")', 4);
T('=TRIM("  jalan   merdeka  ")', 'jalan merdeka'); T('=PROPER("budi SANTOSO")', 'Budi Santoso'); T('=UPPER("abc")', 'ABC');
T('=SUBSTITUTE("Rp 85.000";".";"")', 'Rp 85000'); T('=VALUE(SUBSTITUTE(SUBSTITUTE("Rp 85.000";"Rp ";"");".";""))', 85000);
T('=B2&" - "&C2', 'Medan - Kopi'); T('=CONCAT(B2;"-";C2)', 'Medan-Kopi'); T('=TEXTJOIN(", ";TRUE;C2:C4)', 'Kopi, Teh, Roti');
T('=FIND("-";"INV-2026")', 4); T('=SEARCH("k*";"Kopi Susu")', 1);
T('=YEAR(A2)', 2026); T('=MONTH(A4)', 2); T('=DAY(A3)', 12); T('=DATE(2026;1;5)=A2', true); T('=A3-A2', 7);
T('=EOMONTH(A2;0)', XLE.serial(2026, 1, 31)); T('=EOMONTH(A2;1)', XLE.serial(2026, 2, 28)); T('=EDATE(DATE(2026;1;31);1)', XLE.serial(2026, 2, 28));
T('=DATEDIF(DATE(2020;3;15);DATE(2026;12;17);"Y")', 6); T('=DATEDIF(DATE(2020;3;15);DATE(2026;12;17);"M")', 81); T('=DATEDIF(DATE(2020;3;15);DATE(2026;12;17);"YM")', 9);
T('=NETWORKDAYS(DATE(2026;12;1);DATE(2026;12;31))', 23); T('=WEEKDAY(DATE(2026;12;17))', 5); T('=WEEKDAY(DATE(2026;12;17);2)', 4);
T('=TEXT(A2;"dd/mm/yyyy")', '05/01/2026'); T('=TEXT(A2;"mmmm yyyy")', 'Januari 2026'); T('=TEXT(A2;"mmm")', 'Jan'); T('=TEXT(A2;"dddd")', 'Senin');
T('=TEXT(1234567.891;"#,##0")', '1.234.568'); T('=TEXT(1234567.891;"#.##0,00")', '1.234.567,89'); T('=TEXT(0.256;"0.0%")', '25,6%'); T('=TEXT(25000;"Rp #,##0")', 'Rp 25.000');
T('="INV-"&TEXT(7;"0000")', 'INV-0007'); T('=TEXT(5;"00")', '05'); T('=ROUND(2.345;2)', 2.35); T('=ROUND(-2.5;0)', -3); T('=ROUNDUP(2.001;0)', 3); T('=ROUNDDOWN(2.999;0)', 2); T('=MOD(10;3)', 1); T('=INT(-2.5)', -3);
T('=-2^2', 4); T('=2^3^2', 64); T('=10%*50', 5); T('=1/0', E('#DIV/0!')); T('="a"+1', E('#VALUE!')); T('="5"+1', 6); T('=FOO(1)', E('#NAME?'));
T('=MEDIAN(D2:D7)', 5); T('=MODE.SNGL(1;2;2;3)', 2); T('=STDEV.S(2;4;4;4;5;5;7;9)', 2.1380899353); T('=STDEV.P(2;4;4;4;5;5;7;9)', 2);
T('=PERCENTILE.INC(D2:D7;0.5)', 5); T('=QUARTILE.INC(D2:D7;1)', 3); T('=RANK.EQ(7;D2:D7)', 2); T('=LARGE(D2:D7;1)', 10); T('=SMALL(D2:D7;2)', 3);
T('=CORREL({1};{1})', E('#VALUE!'));
['-1000','300','400','600'].forEach((v,i)=>s.set('N'+(i+2),v));
T('=ROUND(PMT(1%;12;-10000000);2)', 888487.89); T('=ROUND(FV(0.5%;12;-1000000);0)', 12335562); T('=ROUND(NPV(10%;-1000;300;400;500);4)', -19.1244); T('=ROUND(IRR(N2:N5);4)', 0.1271, 'H9');
T('=ROUND(IRR({1};0.1);4)', E('#VALUE!'));
T('=ISNUMBER(D2)', true); T('=ISBLANK(D7)', true); T('=ISTEXT(B2)', true);
T('=ISNUMBER(SEARCH("zz";B2))', false); T('=ISERROR(SEARCH("zz";B2))', true);
T('=LET(x;D2*2;x+1)', 7); T('=SWITCH(B2;"Medan";"Sumut";"Bandung";"Jabar";"Lain")', 'Sumut'); T('=CHOOSE(2;"a";"b";"c")', 'b');
// array dinamis dan spill
s.set('J1', '=UNIQUE(B2:B7)'); n++; if (s.val(0, 9) !== 'Medan' || s.val(1, 9) !== 'Bandung' || s.val(2, 9) !== 'Jakarta' || s.val(3, 9) !== null) { fail++; console.log('GAGAL spill UNIQUE', s.val(0, 9), s.val(1, 9), s.val(2, 9), s.val(3, 9)); }
T('=COUNTA(J1#)', 3, 'H2');
s.set('K1', '=SORT(UNIQUE(C2:C7))'); n++; if (s.val(0, 10) !== 'Kopi' || s.val(1, 10) !== 'Roti' || s.val(2, 10) !== 'Teh') { fail++; console.log('GAGAL SORT'); }
s.set('L1', '=FILTER(C2:C7;B2:B7="Medan")'); n++; if (s.val(0, 11) !== 'Kopi' || s.val(1, 11) !== 'Roti') { fail++; console.log('GAGAL FILTER', s.val(0, 11)); }
s.set('L2', 'x'); n++; { const v = s.val(0, 11); if (!XLE.isE(v) || v.c !== '#SPILL!') { fail++; console.log('GAGAL #SPILL!', v); } } s.set('L2', '');
s.set('M1', '=SUMIFS(D2:D7;B2:B7;J1#)'); n++; if (s.val(0, 12) !== 8 || s.val(1, 12) !== 12 || s.val(2, 12) !== 7) { fail++; console.log('GAGAL SUMIFS spill', s.val(0, 12), s.val(1, 12), s.val(2, 12)); }
s.set('J1', ''); s.set('K1', ''); s.set('L1', ''); s.set('M1', '');
T('=SUM(D:D)', 27); T('=SUM(D2:D7*E2:E7)', 510000); T('=SEQUENCE(3)', 1, 'P1');
T('=SUM(H5)', 0); s.set('H5', '=H6'); s.set('H6', '=H5'); T('=H5', E('#CIRC!'), 'H7'); s.set('H5', ''); s.set('H6', '');
// salin rumus: relatif bergeser, $ terkunci
const sh = (f, dr, dc, want) => { n++; const g = XLE.shift(f, dr, dc); if (g !== want) { fail++; console.log('GAGAL shift', f, dr, dc, g, 'harus', want); } };
sh('=D2*E2', 1, 0, '=D3*E3'); sh('=D2*$H$1', 3, 0, '=D5*$H$1'); sh('=$A2*B$1', 1, 1, '=$A3*C$1'); sh('=SUM(D2:D7)', 0, 1, '=SUM(E2:E7)'); sh('=COUNTIF(B:B;"Medan")', 0, 1, '=COUNTIF(C:C;"Medan")'); sh('="A1"&B2', 1, 0, '="A1"&B3');
// format tampilan
const fm = (v, f, want) => { n++; const g = XLE.show(v, f); if (g !== want) { fail++; console.log('GAGAL show', v, f, g, 'harus', want); } };
fm(1250000, 'rp', 'Rp1.250.000'); fm(0.125, 'pct', '12,5%'); fm(XLE.serial(2026, 12, 17), 'date', '17/12/2026'); fm(1234.5, undefined, '1234,5'); fm(12345.678, undefined, '12.345,68');
console.log(`${n - fail}/${n} lulus`);
process.exit(fail ? 1 : 0);
