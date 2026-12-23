// 開いた時の例（lib/example.js。ROADMAP 続き 71 の答え D1058・D1060、QUEUE Q-1224）: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../lib/example.js');
const S = require('../lib/shusseki.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const blankShusseki = { ratio: '', custom: '', total: '', absent: '', units: '', excused: '', rows: [{ name: '', units: '', absent: '' }] };

test('出席日数の例: lib に渡した結果が「あと 13 回・上限 23 回」。例の 1 行は例の値から作る', () => {
  const x = E.SHUSSEKI;
  const l = S.limit({ total: x.total, absent: x.absent, ratio: S.ratioOf(x.ratio) });
  assert.equal(l.remain, 13);
  assert.equal(l.allowed, 23);
  assert.equal(E.shussekiLine(), '例: 授業 70 回・3 分の 2 以上・10 回休んだ場合');
});

test('出席日数: 何も入っていなければ例を出し、1 つでも入っていれば（保存した入力も）出さない', () => {
  assert.equal(E.shussekiBlank(blankShusseki), true);
  assert.equal(E.shussekiBlank({}), true);
  for (const k of ['ratio', 'custom', 'total', 'absent', 'units', 'excused']) {
    assert.equal(E.shussekiBlank({ ...blankShusseki, [k]: '1' }), false, k);
  }
  assert.equal(E.shussekiBlank({ ...blankShusseki, rows: [{ name: '数学', units: '', absent: '' }] }), false);
  assert.equal(E.shussekiBlank({ ...blankShusseki, rows: [{ name: '', units: '2', absent: '' }] }), false);
});

test('例の値は入力欄の placeholder と同じ（出席日数 70・10）', () => {
  const sh = read('shusseki/index.html');
  assert.match(sh, /id="total"[^>]*placeholder="例：70"/);
  assert.match(sh, /id="absent"[^>]*placeholder="例：10"/);
});

test('画面: 例の 1 行の要素と lib/example.js を持ち、app.js が例を出して、入力の欄は空のまま（値を書き込まない）', () => {
  for (const dir of ['shusseki']) {
    const html = read(dir + '/index.html'), app = read(dir + '/app.js');
    assert.match(html, /<p class="ex-note" id="r-example" hidden><\/p>/, dir);
    assert.ok(html.indexOf('../lib/example.js') > 0 && html.indexOf('../lib/example.js') < html.indexOf('./app.js'), dir + ' の script の順');
    assert.match(app, /E\.shussekiBlank\(d\)/, dir);
    assert.match(app, /\$\('r-example'\)\.hidden = !ex/, dir);
  }
  // 出席日数の「1 回休む」だけが、例を欄に入れる（押した時）
  assert.match(read('shusseki/app.js'), /if \(lastEx\)/);
});

// ---- 内申点（Q-1234、ROADMAP 続き 72 の答え D1069・D1060） ----
const NV = require('../lib/naishin-values.js');
const NA = require('../lib/naishin.js');
const SUBJ = NV.SUBJECTS.map((s) => s.id);
const blankNaishin = () => ({
  pref: 'tokyo', sum1: '', sum2: '', g3: {},
  tokyo: { kyoka: '5', ratio: '7:3', gaku: '', esat: '' },
  kanagawa: { f: String(NV.PREFS.kanagawa.fDefault), gaku: '', gakuMax: '500' },
  hyogo: { gaku: '', gakku: '' },
  osaka: { type: NV.PREFS.osaka.typeDefault, gaku: '' },
  saitama: { ratio: NV.PREFS.saitama.ratioDefault, conv: String(NV.PREFS.saitama.convDefault), gaku: '', mensetsu: '', mmul: '1' },
  chiba: { k: String(NV.PREFS.chiba.kDefault), gaku: '' },
  target: { tokyo: '', kanagawa: '', hyogo: '', osaka: '', saitama: '', chiba: '' },
});
const tgt0 = () => ({ tokyo: '', kanagawa: '', hyogo: '', osaka: '', saitama: '', chiba: '' });

test('内申点の例: 東京都・9 教科すべて 3 を lib に渡した結果（素内申 27・換算内申 39）が、例の評定と同じ入力で出る。例の 1 行は例の値から作る', () => {
  const g = E.naishinGrades(SUBJ);
  assert.equal(Object.keys(g).length, 9);
  assert.ok(Object.values(g).every((v) => v === 3));
  const r = NA.calc('tokyo', { g, kyoka: '5', ratio: '7:3', gaku: '', esat: '', target: '' });
  assert.equal(r.sonaishin, 27);
  assert.equal(r.main5, 15);
  assert.equal(r.jitsugi4, 12);
  assert.equal(r.kansan, 39);
  assert.equal(E.naishinLine('tokyo', NV), '例: 東京都・9 教科すべて 3・学力検査 350 点・目標 800 点の場合');
});

test('内申点: 何も入っていなければ、どの都府県を選んでも例を出す（Q-2218）', () => {
  assert.equal(E.naishinBlank(blankNaishin(), tgt0(), NV), true);
  assert.equal(E.naishinBlank({}, {}, NV), true);
  for (const p of ['kanagawa', 'saitama', 'chiba', 'osaka', 'hyogo']) assert.equal(E.naishinBlank({ ...blankNaishin(), pref: p }, tgt0(), NV), true, p);
});

test('内申点: 評定を 1 つ選ぶ・ほかの欄に入れる、のどれかで例を消す', () => {
  const t = (mut) => { const d = blankNaishin(); mut(d); return E.naishinBlank(d, tgt0(), NV); };
  assert.equal(t((d) => { d.g3 = { kokugo: 3 }; }), false, '評定を 1 つ');
  assert.equal(t((d) => { d.sum1 = '30'; }), false, 'sum1');
  assert.equal(t((d) => { d.sum2 = '30'; }), false, 'sum2');
  assert.equal(t((d) => { d.tokyo.gaku = '350'; }), false, '学力検査');
  assert.equal(t((d) => { d.tokyo.kyoka = '3'; }), false, '3 教科');
  assert.equal(t((d) => { d.tokyo.ratio = '6:4'; }), false, '比率');
  assert.equal(t((d) => { d.tokyo.esat = 'A'; }), false, 'ESAT-J');
  assert.equal(t((d) => { d.kanagawa.f = '4'; }), false, '神奈川の比率');
  assert.equal(t((d) => { d.osaka.gaku = '300'; }), false, '大阪の学力検査');
  assert.equal(t((d) => { d.saitama.mensetsu = '10'; }), false, '埼玉の面接');
  assert.equal(t((d) => { d.chiba.gaku = '300'; }), false, '千葉の学力検査');
  assert.equal(t((d) => { d.hyogo.gakku = '3'; }), false, '兵庫の学区');
  assert.equal(E.naishinBlank(blankNaishin(), { ...tgt0(), tokyo: '800' }, NV), false, '目標点');
});

test('内申点: 保存した入力がある人（評定・合計・欄）には出さない', () => {
  const saved = { ...blankNaishin(), g3: Object.fromEntries(SUBJ.map((id) => [id, 4])) };
  assert.equal(E.naishinBlank(saved, tgt0(), NV), false);
  assert.equal(E.naishinBlank({ ...blankNaishin(), pref: 'chiba', sum1: '30', sum2: '31' }, tgt0(), NV), false);
});

test('画面: 内申点は例の 1 行の要素と lib/example.js を持ち、app.js が例の評定で lib を呼び、評定のタイルには値を書き込まない', () => {
  const html = read('naishin/index.html'), app = read('naishin/app.js');
  assert.match(html, /<p class="ex-note" id="r-example" hidden><\/p>/);
  assert.ok(html.indexOf('../lib/example.js') > 0 && html.indexOf('../lib/example.js') < html.indexOf('./app.js'));
  assert.match(app, /E\.naishinBlank\(d, tgt, V\)/);
  assert.match(app, /E\.naishinInput\(d, SUBJ, pref, exGaku\)/);   // 例の評定は naishinInput の中で naishinGrades が作る
  assert.match(app, /\$\('r-example'\)\.hidden = !ex/);
  // 例の評定は calcInput に渡すだけで、writeGrades（タイルを選んだ状態にする）は例の経路で呼ばない
  assert.ok(!/ex[^;\n]*writeGrades/.test(app));
});

// ---- 内申点の例に学力検査と目標点（Q-2218） ----
// app.js の calcInput と同じ組み立て（画面の current() の形 → calc の入力）
const toCalc = (pref, d) => {
  const t = d.target[pref];
  return pref === 'tokyo' ? { g: d.g3, kyoka: d.tokyo.kyoka, ratio: d.tokyo.ratio, gaku: d.tokyo.gaku, esat: d.tokyo.esat, target: t }
    : pref === 'kanagawa' ? { sum2: d.sum2, g3: d.g3, f: d.kanagawa.f, gaku: d.kanagawa.gaku, gakuMax: d.kanagawa.gakuMax, target: t }
      : pref === 'osaka' ? { sum1: d.sum1, sum2: d.sum2, g3: d.g3, type: d.osaka.type, gaku: d.osaka.gaku, target: t }
        : pref === 'saitama' ? { sum1: d.sum1, sum2: d.sum2, g3: d.g3, ratio: d.saitama.ratio, conv: d.saitama.conv, gaku: d.saitama.gaku, mensetsu: d.saitama.mensetsu, mmul: d.saitama.mmul, target: t }
          : pref === 'chiba' ? { sum1: d.sum1, sum2: d.sum2, g3: d.g3, k: d.chiba.k, gaku: d.chiba.gaku, target: t }
            : { g: d.g3, gaku: d.hyogo.gaku, gakku: d.hyogo.gakku, target: t };
};
const PREFS6 = ['tokyo', 'kanagawa', 'saitama', 'chiba', 'osaka', 'hyogo'];

test('内申点の例: 6 都府県とも、例の答え（合計の得点・要る学力検査）が、同じ値を自分で入れた時の答えと同じ', () => {
  for (const p of PREFS6) {
    const x = E.NAISHIN.ex[p];
    const exAns = NA.calc(p, toCalc(p, E.naishinInput({ ...blankNaishin(), pref: p }, SUBJ, p)));
    // 自分で入れた形: 評定のタイルを全部 3、学年の合計 27、学力検査と目標点の欄に例の値
    const own = blankNaishin();
    own.pref = p; own.sum1 = '27'; own.sum2 = '27';
    own.g3 = Object.fromEntries(SUBJ.map((id) => [id, 3]));
    own[p].gaku = String(x.gaku);
    own.target[p] = String(x.target);
    const ownAns = NA.calc(p, toCalc(p, own));
    assert.deepEqual(exAns, ownAns, p);
    assert.ok(exAns.exam, p + ': 学力検査を足した合計が出る');
    assert.ok(exAns.need && !exAns.need.over && exAns.need.raw > x.gaku, p + ': 目標に要る学力検査が出て、満点の内で例の点より上');
  }
  // 東京都の例の値: 総合得点 670 / 1020、目標 800 に必要な学力検査の点数は 約 443 点
  const tk = NA.calc('tokyo', toCalc('tokyo', E.naishinInput(blankNaishin(), SUBJ, 'tokyo')));
  assert.equal(tk.exam.total1020, 670);
  assert.equal(Math.ceil(tk.need.raw - 1e-9), 443);
});

// 5 府県の例の答えを、要綱の式の手計算と 1 件ずつ比べる（Q-2349）。例は 9 教科すべて 3 なので、1 学年の合計は 3 × 9 ＝ 27、5 教科は 15、実技 4 教科は 12
const exAnswer = (p) => {
  const d = { ...blankNaishin(), pref: p };
  assert.equal(E.naishinBlank(d, tgt0(), NV), true, p + ': 選んだ時点で例を出す');
  return NA.calc(p, toCalc(p, E.naishinInput(d, SUBJ, p)));
};

test('内申点の例・神奈川県: 27＋27×2＝81/135 → ａ 60、350/500 → ｂ 70、Ｓ１ 60×5＋70×5＝650。目標 700 は (700−300)÷5×5＝400 点', () => {
  const r = exAnswer('kanagawa');
  assert.deepEqual([r.A, r.aMax, r.a, r.f, r.g], [81, 135, 60, 5, 5]);
  assert.deepEqual([r.exam.b, r.exam.S1], [70, 650]);
  assert.deepEqual(r.need, { target: 700, raw: 400, over: false });
  assert.equal(E.naishinLine('kanagawa', NV), '例: 神奈川県・中2・中3 の 9 教科すべて 3・学力検査 350 点・目標 700 点の場合');
});

test('内申点の例・埼玉県: 27＋27＋27×2＝108/180 → ×300÷180＝180/300、350＋180＝530。目標 600 は 600−180＝420 点', () => {
  const r = exAnswer('saitama');
  assert.deepEqual([r.base, r.baseMax, r.cho, r.conv], [108, 180, 180, 300]);
  assert.equal(r.exam.total, 530);
  assert.deepEqual(r.need, { target: 600, raw: 420, over: false });
  assert.equal(E.naishinLine('saitama', NV), '例: 埼玉県・中1〜中3 の 9 教科すべて 3・学力検査 350 点・目標 600 点の場合');
});

test('内申点の例・千葉県: 27×3＝81/135、Ｋ＝1 で 81、350＋81＝431。目標 500 は 500−81＝419 点', () => {
  const r = exAnswer('chiba');
  assert.deepEqual([r.sum, r.sumMax, r.k, r.cho], [81, 135, 1, 81]);
  assert.equal(r.exam.total, 431);
  assert.deepEqual(r.need, { target: 500, raw: 419, over: false });
  assert.equal(E.naishinLine('chiba', NV), '例: 千葉県・中1〜中3 の 9 教科すべて 3・学力検査 350 点・目標 500 点の場合');
});

test('内申点の例・大阪府: 27×2＋27×2＋27×6＝270/450、タイプⅢ（1.0・1.0）で 300＋270＝570/900。目標 650 は 650−270＝380 点', () => {
  const r = exAnswer('osaka');
  assert.deepEqual([r.cho, r.choMax, r.type.gaku, r.type.cho, r.choConv], [270, 450, 1, 1, 270]);
  assert.equal(r.exam.total, 570);
  assert.deepEqual(r.need, { target: 650, raw: 380, over: false });
  assert.equal(E.naishinLine('osaka', NV), '例: 大阪府・中1〜中3 の 9 教科すべて 3・学力検査 300 点・目標 650 点の場合');
});

test('内申点の例・兵庫県: 15×4＋12×7.5＝150/250、350×0.5＝175 を足して 325/500。目標 350 は (350−150)÷0.5＝400 点', () => {
  const r = exAnswer('hyogo');
  assert.deepEqual([r.A, r.aMax, r.kasan], [150, 250, 0]);
  assert.deepEqual([r.exam.C, r.exam.soten], [175, 325]);
  assert.deepEqual(r.need, { target: 350, raw: 400, over: false });
  assert.equal(E.naishinLine('hyogo', NV), '例: 兵庫県・9 教科すべて 3・学力検査 350 点・目標 350 点の場合');
});

test('内申点の例: 例の入力を作っても、元の入力（保存して在る値）は変わらない', () => {
  for (const p of PREFS6) {
    const d = blankNaishin(); d.pref = p;
    const before = JSON.stringify(d);
    E.naishinInput(d, SUBJ, p);
    assert.equal(JSON.stringify(d), before, p);
  }
});

test('内申点の例: 学力検査の例は各都府県の欄の placeholder と同じ。目標点の placeholder は app.js が例から入れ、HTML の既定は東京都の例', () => {
  const html = read('naishin/index.html'), app = read('naishin/app.js');
  const id = { tokyo: 't-gaku', kanagawa: 'k-gaku', saitama: 's-gaku', chiba: 'c-gaku', osaka: 'o-gaku', hyogo: 'h-gaku' };
  for (const p of PREFS6) assert.match(html, new RegExp('id="' + id[p] + '"[^>]*placeholder="例：' + E.NAISHIN.ex[p].gaku + '"'), p);
  assert.match(html, new RegExp('id="target"[^>]*placeholder="例：' + E.NAISHIN.ex.tokyo.target + '"'));
  assert.match(app, /\$\('target'\)\.placeholder = '例：' \+ E\.NAISHIN\.ex\[pref\]\.target/);
  // 例の間は、要る点を結果の欄（折りたたみの外）に出す
  assert.match(html, /<div id="result-main"[\s\S]*?<p class="result-sub" id="r-need" hidden><\/p>[\s\S]*?<\/div>/);
  assert.ok(html.indexOf('id="r-need"') < html.indexOf('id="d-exam"'));
  assert.match(app, /E\.naishinInput\(d, SUBJ, pref, exGaku\)/);
});

// ---- 例の間に線の上の印を引く（Q-2230） ----
test('内申点の例: 印で動かした点を渡すと、学力検査だけが替わる。評定・目標・要る点は例のまま、元の入力は変わらない', () => {
  for (const p of PREFS6) {
    const x = E.NAISHIN.ex[p], d = { ...blankNaishin(), pref: p }, before = JSON.stringify(d);
    const base = E.naishinInput(d, SUBJ, p), moved = E.naishinInput(d, SUBJ, p, x.gaku + 50);
    assert.equal(moved[p].gaku, String(x.gaku + 50), p);
    assert.deepEqual({ ...moved, [p]: { ...moved[p], gaku: base[p].gaku } }, base, p + ': 学力検査のほかは同じ');
    const a = NA.calc(p, toCalc(p, base)), b = NA.calc(p, toCalc(p, moved));
    assert.deepEqual(b.need, a.need, p + ': 目標に要る点');
    assert.notDeepEqual(b.exam, a.exam, p + ': 合計の得点');
    assert.equal(JSON.stringify(d), before, p);
    assert.match(E.naishinLine(p, NV, x.gaku + 50), new RegExp('学力検査 ' + (x.gaku + 50) + ' 点・目標 ' + x.target + ' 点の場合$'), p);
  }
  // 左の端の 0 点は「例の点に戻す」ではなく 0 点
  assert.equal(E.naishinInput(blankNaishin(), SUBJ, 'tokyo', 0).tokyo.gaku, '0');
  assert.match(E.naishinLine('tokyo', NV, 0), /学力検査 0 点/);
  // 東京都: 350 → 443 点で、目標の 800 点に届く
  const at = (g) => NA.calc('tokyo', toCalc('tokyo', E.naishinInput(blankNaishin(), SUBJ, 'tokyo', g))).exam.total1020;
  assert.ok(at(442) < 800 && at(443) >= 800);
});

test('画面: 例の間に印を引いても学力検査の欄に書き込まない。例が消えるか都府県を替えたら、例の点に戻る', () => {
  const app = read('naishin/app.js');
  assert.match(app, /if \(exOn\) exGaku = x; else f\.value = String\(x\);/);
  assert.match(app, /if \(!ex\) exGaku = null;/);
  assert.match(app, /lastPref = pref; exGaku = null;/);
  assert.match(app, /E\.naishinLine\(pref, V, exGaku\)/);
});
