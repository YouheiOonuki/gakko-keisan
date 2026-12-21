// ===========================
// 開いた時に結果の欄へ出す「例の値」（出席日数・内申点）。純粋関数。DOM に触らない
// ブラウザでは window.GakkoExample、Node（テスト）では module.exports
//   例の値は入力欄の placeholder と同じ。結果は計算の lib に渡して出す（字で焼かない）
//   入力が 1 つでも入っていたら（保存した入力を含む）、例は出さない
// ===========================
(function (root) {
  'use strict';

  // 出席日数: 授業 70 回・3 分の 2 以上・10 回休んだ（→ あと 13 回、上限 23 回）
  var SHUSSEKI = { ratio: '2/3', total: 70, absent: 10 };

  function empty(v) { return v == null || String(v) === ''; }

  /** 出席日数の画面の入力が、何も入っていないか（割合・回数・単位数・欠席に数えない回数・科目の行） */
  function shussekiBlank(d) {
    d = d || {};
    return ['ratio', 'custom', 'total', 'absent', 'units', 'excused'].every(function (k) { return empty(d[k]); }) &&
      (Array.isArray(d.rows) ? d.rows : []).every(function (r) { r = r || {}; return empty(r.name) && empty(r.units) && empty(r.absent); });
  }

  // 内申点: 選んだ都府県で、どの学年の 9 教科の評定もすべて 3（Q-1234、D1069）。学力検査と目標点も入れた答えを出す（Q-2218）
  //   学力検査は各都府県の欄の placeholder と同じ。目標点は都府県ごとの満点に合わせ、要る学力検査が満点の 8 割前後になる値
  //   評定のタイル・欄には書き込まない（結果だけを lib から出す）
  var NAISHIN = {
    grade: 3,
    ex: {
      tokyo: { gaku: 350, target: 800 },
      kanagawa: { gaku: 350, target: 700 },
      saitama: { gaku: 350, target: 600 },
      chiba: { gaku: 350, target: 500 },
      osaka: { gaku: 300, target: 650 },
      hyogo: { gaku: 350, target: 350 },
    },
  };

  function same(v, w) { return String(v == null ? '' : v) === String(w); }

  /**
   * 内申点の画面の入力が、何も入っていないか。都府県はどれでもよく（選んだ都府県の例を出す）、中 1・中 2 の合計と中 3 の評定は空、
   * 各都府県の欄・目標点はすべて既定のまま。保存した入力が 1 つでもあれば false（V は lib/naishin-values.js の値）
   */
  function naishinBlank(d, tgt, V) {
    d = d || {}; tgt = tgt || {};
    var t = d.tokyo || {}, k = d.kanagawa || {}, h = d.hyogo || {}, o = d.osaka || {}, s = d.saitama || {}, c = d.chiba || {};
    var P = V.PREFS;
    return empty(d.sum1) && empty(d.sum2) && Object.keys(d.g3 || {}).length === 0 &&
      same(t.kyoka == null ? '5' : t.kyoka, '5') && same(t.ratio == null ? '7:3' : t.ratio, '7:3') && empty(t.gaku) && empty(t.esat) &&
      same(k.f == null ? P.kanagawa.fDefault : k.f, P.kanagawa.fDefault) && empty(k.gaku) && same(k.gakuMax == null ? '500' : k.gakuMax, '500') &&
      empty(h.gaku) && empty(h.gakku) &&
      same(o.type == null ? P.osaka.typeDefault : o.type, P.osaka.typeDefault) && empty(o.gaku) &&
      same(s.ratio == null ? P.saitama.ratioDefault : s.ratio, P.saitama.ratioDefault) && same(s.conv == null ? P.saitama.convDefault : s.conv, P.saitama.convDefault) &&
      empty(s.gaku) && empty(s.mensetsu) && same(s.mmul == null ? '1' : s.mmul, '1') &&
      same(c.k == null ? P.chiba.kDefault : c.k, P.chiba.kDefault) && empty(c.gaku) &&
      Object.keys(tgt).every(function (p) { return empty(tgt[p]); });
  }

  /** 例の評定（教科の id の一覧から、すべて NAISHIN.grade の { id: 3 } を作る） */
  function naishinGrades(ids) {
    var g = {};
    ids.forEach(function (id) { g[id] = NAISHIN.grade; });
    return g;
  }

  /**
   * 例の入力（画面の current() と同じ形）。d を元に、評定・学年の合計・その都府県の学力検査・目標点だけを例の値にした写しを返す。d は変えない。
   * gaku は線の上の印で動かした学力検査の点（省くか null なら例の点）
   */
  function naishinInput(d, ids, pref, gaku) {
    var x = NAISHIN.ex[pref], sum = String(NAISHIN.grade * ids.length), o = {};
    Object.keys(d || {}).forEach(function (k) { o[k] = d[k]; });
    o.pref = pref; o.sum1 = sum; o.sum2 = sum; o.g3 = naishinGrades(ids);
    o[pref] = {}; Object.keys((d || {})[pref] || {}).forEach(function (k) { o[pref][k] = d[pref][k]; });
    o[pref].gaku = String(gaku == null ? x.gaku : gaku);
    o.target = {}; Object.keys((d || {}).target || {}).forEach(function (k) { o.target[k] = d.target[k]; });
    o.target[pref] = String(x.target);
    return o;
  }

  // 例の 1 行（都府県の名前は V.PREFS の name から括弧を除いた物）。gaku は naishinInput と同じ
  function naishinLine(pref, V, gaku) {
    var x = NAISHIN.ex[pref];
    var years = pref === 'kanagawa' ? '中2・中3 の ' : ['osaka', 'saitama', 'chiba'].indexOf(pref) >= 0 ? '中1〜中3 の ' : '';
    return '例: ' + V.PREFS[pref].name.replace(/（.*）/, '') + '・' + years + '9 教科すべて ' + NAISHIN.grade + '・学力検査 ' + (gaku == null ? x.gaku : gaku) + ' 点・目標 ' + x.target + ' 点の場合';
  }

  function shussekiLine() {
    return '例: 授業 ' + SHUSSEKI.total + ' 回・3 分の 2 以上・' + SHUSSEKI.absent + ' 回休んだ場合';
  }

  var api = { SHUSSEKI: SHUSSEKI, NAISHIN: NAISHIN, naishinBlank: naishinBlank, naishinGrades: naishinGrades, naishinInput: naishinInput, naishinLine: naishinLine, shussekiBlank: shussekiBlank, shussekiLine: shussekiLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GakkoExample = api;
})(typeof window !== 'undefined' ? window : globalThis);
