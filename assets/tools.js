(function () {
  'use strict';
  var tabs = document.querySelectorAll('[data-tool-tab]');
  var panels = {
    hints: document.getElementById('panel-hints'),
    diff: document.getElementById('panel-diff'),
    stats: document.getElementById('panel-stats'),
    punct: document.getElementById('panel-punct')
  };

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var k = t.getAttribute('data-tool-tab');
      tabs.forEach(function (b) { b.setAttribute('aria-selected', b === t ? 'true' : 'false'); });
      Object.keys(panels).forEach(function (pk) {
        if (panels[pk]) panels[pk].hidden = pk !== k;
      });
    });
  });

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* 1. 学术表达提示 */
  var hintPresets = [
    '随着相关研究的不断深入，本文以坪坦河流域的风雨桥为研究对象，讨论地方性知识在桥梁日常维护中的运行机制与内在逻辑维度。值得注意的是，该方法必然显著提升了空间效率，具有重要的理论意义[1]。',
    '众所周知，数字人文工具绝对能够全面替代传统手工校对；不难发现，这一结论已经完全适用所有高校论文模板，无需更多样本检验。'
  ];
  var hintsInput = document.getElementById('hints-input');
  var hintsOut = document.getElementById('hints-output');
  var HINT_RULES = [
    { cat: '模板化过渡开头', rx: /随着[^，。；]{2,18}(?:不断深入|不断发展|快速发展)|众所周知|值得注意的是|不难发现|毋庸置疑/g, sug: '建议直接陈述研究对象、方法或具体事实，删去空泛过渡套话。' },
    { cat: '抽象概念连排', rx: /运行机制|内在逻辑|重要维度|重要作用|重要的理论意义/g, sug: '建议替换为具体可观察的过程或实际影响，避免抽象名词叠加。' },
    { cat: '绝对化断言风险', rx: /必然|绝对|完全|彻底|一切|所有/g, sug: '学术表述建议补充前提条件或改为「在试点样本中」「尚待进一步验证」。' }
  ];

  function runHints() {
    var text = hintsInput ? hintsInput.value : '';
    var items = [];
    HINT_RULES.forEach(function (r) {
      var m = text.match(r.rx);
      if (m) {
        items.push({ cat: r.cat, quote: m.slice(0, 3).join('、'), sug: r.sug });
      }
    });
    text.split(/[。！？；]/).forEach(function (sent) {
      if (sent.trim().length > 55) {
        items.push({ cat: '超长分句提醒', quote: sent.trim().slice(0, 42) + '…（共 ' + sent.trim().length + ' 字）', sug: '建议在从句边界合理切分为两句，保持学术叙述节奏清晰。' });
      }
    });
    if (!hintsOut) return;
    if (!items.length) {
      hintsOut.innerHTML = '<p class="result-title">本地规则检查结果</p><p class="hint-sug">当前文本未命中常见模板套话、绝对词或超长句规则。仍需作者自行核对语义与事实。</p>';
      return;
    }
    hintsOut.innerHTML = '<p class="result-title">命中 ' + items.length + ' 项本地表达提示</p>' +
      items.map(function (it) {
        return '<div class="hint-item"><span class="hint-badge">' + esc(it.cat) + '</span>' +
          '<p class="hint-quote">涉及片段：「' + esc(it.quote) + '」</p>' +
          '<p class="hint-sug">' + esc(it.sug) + '</p></div>';
      }).join('');
  }
  document.querySelectorAll('[data-hint-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      var idx = Number(b.getAttribute('data-hint-preset') || '0');
      if (hintsInput) { hintsInput.value = hintPresets[idx] || ''; runHints(); }
    });
  });
  var runHintsBtn = document.getElementById('run-hints-btn');
  if (runHintsBtn) runHintsBtn.addEventListener('click', runHints);
  runHints();

  /* 2. 词级 Diff 与保真核验 */
  var diffOrig = document.getElementById('diff-orig');
  var diffCand = document.getElementById('diff-cand');
  var diffRender = document.getElementById('diff-render');
  var diffGuards = document.getElementById('diff-guards');

  function tok(s) { return s.match(/[A-Za-z0-9.%]+|[^\s]/g) || []; }
  function computeDiff(aStr, bStr) {
    var A = tok(aStr), B = tok(bStr), n = A.length, m = B.length;
    if (n * m > 120000) return '<del>' + esc(aStr) + '</del><ins>' + esc(bStr) + '</ins>';
    var dp = Array.from({ length: n + 1 }, function () { return new Array(m + 1).fill(0); });
    for (var i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var i0 = 0, j0 = 0, out = '';
    while (i0 < n && j0 < m) {
      if (A[i0] === B[j0]) { out += esc(A[i0]); i0++; j0++; }
      else if (dp[i0 + 1][j0] >= dp[i0][j0 + 1]) { out += '<del>' + esc(A[i0++]) + '</del>'; }
      else { out += '<ins>' + esc(B[j0++]) + '</ins>'; }
    }
    while (i0 < n) out += '<del>' + esc(A[i0++]) + '</del>';
    while (j0 < m) out += '<ins>' + esc(B[j0++]) + '</ins>';
    return out;
  }

  function extractSorted(s, rx) {
    return (s.match(rx) || []).slice().sort().join('|');
  }

  function runDiff() {
    var a = diffOrig ? diffOrig.value : '';
    var b = diffCand ? diffCand.value : '';
    if (diffRender) diffRender.innerHTML = computeDiff(a, b);
    var checks = [
      { label: '数字与百分比', a: extractSorted(a, /\d+(?:\.\d+)?%?/g), b: extractSorted(b, /\d+(?:\.\d+)?%?/g) },
      { label: '引用锚点 [n]', a: extractSorted(a, /\[\d+\]/g), b: extractSorted(b, /\[\d+\]/g) },
      { label: '否定辖域词', a: extractSorted(a, /并未|不适用|没有|并非|无法|尚未/g), b: extractSorted(b, /并未|不适用|没有|并非|无法|尚未/g) },
      { label: '研究限定词', a: extractSorted(a, /试点|样本|局部|尚需|可能|仅/g), b: extractSorted(b, /试点|样本|局部|尚需|可能|仅/g) }
    ];
    if (diffGuards) {
      diffGuards.innerHTML = checks.map(function (c) {
        var same = c.a === c.b;
        return '<div class="guard-card"><strong>' + esc(c.label) + '</strong>' +
          '<span class="guard-status ' + (same ? 'ok' : 'warn') + '">' + (same ? '一致 ✓' : '变动需核对 ！') + '</span></div>';
      }).join('');
    }
  }
  var runDiffBtn = document.getElementById('run-diff-btn');
  if (runDiffBtn) runDiffBtn.addEventListener('click', runDiff);
  runDiff();

  /* 3. 字数与引用统计 */
  var statsInput = document.getElementById('stats-input');
  var statsGrid = document.getElementById('stats-grid');
  function runStats() {
    var t = statsInput ? statsInput.value : '';
    var cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length;
    var enWords = (t.match(/[A-Za-z]+(?:-[A-Za-z]+)*/g) || []).length;
    var nums = (t.match(/\d+(?:\.\d+)?%?/g) || []).length;
    var refs = (t.match(/\[\d+\]/g) || []).length;
    var sents = t.split(/[。！？!?]+/).filter(function (x) { return x.trim().length > 0; }).length;
    var noSpace = t.replace(/\s+/g, '').length;
    var avgLen = sents ? Math.round(noSpace / sents) : 0;
    var mins = Math.max(1, Math.ceil((cjk + enWords) / 320));
    if (!statsGrid) return;
    statsGrid.innerHTML =
      '<div class="stat-card"><b>' + noSpace + '</b><span>总字符（不含空白）</span></div>' +
      '<div class="stat-card"><b>' + cjk + '</b><span>中文汉字数</span></div>' +
      '<div class="stat-card"><b>' + enWords + '</b><span>英文单词数</span></div>' +
      '<div class="stat-card"><b>' + nums + '</b><span>数字与百分比串</span></div>' +
      '<div class="stat-card"><b>' + refs + '</b><span>[n] 引用锚点数</span></div>' +
      '<div class="stat-card"><b>' + sents + '</b><span>分句总数</span></div>' +
      '<div class="stat-card"><b>' + avgLen + '</b><span>平均句长（字）</span></div>' +
      '<div class="stat-card"><b>' + mins + ' 分钟</b><span>预估阅读时间</span></div>';
  }
  if (statsInput) statsInput.addEventListener('input', runStats);
  runStats();

  /* 4. 标点与格式体检 */
  var punctInput = document.getElementById('punct-input');
  var punctOut = document.getElementById('punct-output');
  function runPunct() {
    var t = punctInput ? punctInput.value : '';
    var issues = [];
    if (/[\u4e00-\u9fff][,.;:?!()]|[,.;:?!()][\u4e00-\u9fff]/.test(t)) {
      issues.push({ cat: '半全角混用', desc: '检测到中文字符旁紧邻半角英文标点（如 `,` `.` `(` `)`），建议统一为全角标点。' });
    }
    if (/[。，；！？]{2,}/.test(t)) {
      issues.push({ cat: '重复标点', desc: '检测到连续重复的中文标点（如 `。。` 或 `，，`），建议删除多余符号。' });
    }
    var pairs = [['“', '”'], ['（', '）'], ['(', ')'], ['[', ']']];
    pairs.forEach(function (pr) {
      var l = t.split(pr[0]).length - 1, r = t.split(pr[1]).length - 1;
      if (l !== r) issues.push({ cat: '括号/引号未闭合', desc: '「' + pr[0] + pr[1] + '」左右数量不一致（左 ' + l + ' 个，右 ' + r + ' 个）。' });
    });
    if (!punctOut) return;
    if (!issues.length) {
      punctOut.innerHTML = '<p class="result-title">体检结果</p><p class="hint-sug">未发现明显半全角混用、重复标点或未闭合括号。</p>';
      return;
    }
    punctOut.innerHTML = '<p class="result-title">发现 ' + issues.length + ' 项格式疏漏</p>' +
      issues.map(function (it) {
        return '<div class="hint-item"><span class="hint-badge">' + esc(it.cat) + '</span><p class="hint-sug">' + esc(it.desc) + '</p></div>';
      }).join('');
  }
  var runPunctBtn = document.getElementById('run-punct-btn');
  if (runPunctBtn) runPunctBtn.addEventListener('click', runPunct);
  runPunct();
})();