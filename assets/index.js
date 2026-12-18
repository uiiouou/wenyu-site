(function () {
  'use strict';

  /* ---------- 1. 轻质纸张颗粒底纹 + 顶部进度条 ---------- */
  (function initGrain() {
    var c = document.getElementById('paper-grain');
    if (!c) return;
    var ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = 160;
    c.height = 160;
    var img = ctx.createImageData(160, 160);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 132 + ((Math.random() - 0.5) * 80);
      d[i] = v;
      d[i + 1] = v - 4;
      d[i + 2] = v + 6;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  })();

  var scrollFill = document.getElementById('scroll-fill');
  function updateScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    if (scrollFill) scrollFill.style.setProperty('--scroll-p', p.toFixed(4));
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  /* ---------- 2. 顶部“核心功能”3 列下拉菜单 ---------- */
  var megaBtn = document.getElementById('mega-toggle');
  var megaMenu = document.getElementById('mega-menu');
  function setMega(open) {
    if (!megaBtn || !megaMenu) return;
    megaBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    megaMenu.hidden = !open;
  }
  if (megaBtn && megaMenu) {
    megaBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMega(megaMenu.hidden);
    });
    document.addEventListener('click', function (e) {
      if (!megaMenu.hidden && !megaMenu.contains(e.target) && e.target !== megaBtn) setMega(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !megaMenu.hidden) setMega(false);
    });
    megaMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMega(false); });
    });
  }

  /* ---------- 3. 合成示例数据（供 Hero 与 3 列对比轮播共用） ---------- */
  var SAMPLES = [
    {
      tag: '示例 01 · 建筑田野调查段落',
      guardLabel: '加粗术语 + 上标引用锁定',
      beforeMetric: '套话堆叠',
      afterMetric: '保真 6/6 ✓',
      beforeTags: ['空泛过渡词', '加粗术语需锁定', '上标引用 [1]'],
      afterTags: ['词级可追溯', '数字引用 0 变动', '加粗/上标原位保留'],
      plainText: '随着相关研究的不断深入，调查发现，地方性知识在桥梁的日常维护与内在运作逻辑中持续发挥重要作用，这一点在既有文献中较少被讨论[1]。',
      origHtml: '<mark>随着相关研究的不断深入</mark>，调查发现，<span class="tok-lock">地方性知识</span>在桥梁的<mark>日常维护与内在运作逻辑中持续发挥重要作用</mark>，这一点在既有文献中较少被讨论<span class="tok-sup">[1]</span>。',
      diffHtml: '调查发现，桥梁日常维护中<ins>持续可见</ins><span class="tok-lock">地方性知识</span><del>在桥梁的日常维护与内在运作逻辑中持续发挥重要作用，这一点在</del><ins>的实际作用；</ins>既有文献<del>中较少被讨论</del><ins>对此讨论较少</ins><span class="tok-sup">[1]</span>。',
      s1Orig: '调查发现，<span class="tok-lock">地方性知识</span>在桥梁的日常维护与内在运作逻辑中持续发挥重要作用，',
      s1Cand: '调查发现，桥梁日常维护中持续可见<span class="tok-lock">地方性知识</span>的实际作用；',
      s2Orig: '这一点在既有文献中较少被讨论<span class="tok-sup">[1]</span>。',
      s2Cand: '既有文献对此讨论较少<span class="tok-sup">[1]</span>。',
      xray: [
        { t: '可写', v: '调查发现，桥梁日常维护中持续可见', cls: '' },
        { t: '加粗锁定', v: '地方性知识', cls: 'locked' },
        { t: '可写', v: '的实际作用；既有文献对此讨论较少', cls: '' },
        { t: '上标锁定', v: '[1]', cls: 'locked-sup' }
      ],
      guardShort: '数字 · 引用 [1] · 加粗 已核验',
      hash: '006b9d46'
    },
    {
      tag: '示例 02 · 问卷统计数据段落',
      guardLabel: '4 组数字与单位锁定',
      beforeMetric: '4 组数值',
      afterMetric: '100% 一致',
      beforeTags: ['含百分比与整数', '均值描述模板化', '严防单位篡改'],
      afterTags: ['128 份 / 71 份锁定', '55.5% / 42 岁锁定', '句式更紧凑自然'],
      plainText: '本次调查共回收有效问卷 128 份，其中女性受访者 71 份，占比为 55.5%。统计结果显示，受访者的平均年龄为 42 岁，各项指标均处于合理范围。',
      origHtml: '本次调查共回收有效问卷 <span class="tok-lock">128 份</span>，其中女性受访者 <span class="tok-lock">71 份</span>，占比为 <span class="tok-lock">55.5%</span>。<mark>统计结果显示，</mark>受访者的平均年龄为 <span class="tok-lock">42 岁</span>，各项指标均<mark>处于合理范围</mark>。',
      diffHtml: '本次调查共回收有效问卷 <span class="tok-lock">128 份</span><del>，其中</del><ins>。</ins>女性受访者 <span class="tok-lock">71 份</span>，占比<del>为</del> <span class="tok-lock">55.5%</span><del>。</del><ins>；</ins><del>统计结果显示，</del>受访者平均年龄<del>为</del> <span class="tok-lock">42 岁</span>，各项指标均<del>处于合理范围</del><ins>在预期区间内</ins>。',
      s1Orig: '本次调查共回收有效问卷 128 份，其中女性受访者 71 份，占比为 55.5%。',
      s1Cand: '本次调查共回收有效问卷 128 份。女性受访者 71 份，占比 55.5%；',
      s2Orig: '统计结果显示，受访者的平均年龄为 42 岁，各项指标均处于合理范围。',
      s2Cand: '受访者平均年龄 42 岁，各项指标均在预期区间内。',
      xray: [
        { t: '数字锁定', v: '128 份 / 71 份 / 55.5% / 42 岁', cls: 'locked' },
        { t: '可写', v: '其余过渡衔接语可安全优化，数值单位计数零漂移', cls: '' }
      ],
      guardShort: '128 / 71 / 55.5% / 42 岁 已核验',
      hash: '4c81e20a'
    },
    {
      tag: '示例 03 · 研究边界与否定表述',
      guardLabel: '否定辖域 + 限定词锁定',
      beforeMetric: '否定辖域',
      afterMetric: '边界锁定 ✓',
      beforeTags: ['含双重否定限定', '样本外推边界', '引用锚点 [2]'],
      afterTags: ['“并未/不适用”保留', '“试点样本”不扩写', '上标 [2] 锚定'],
      plainText: '需要说明的是，该做法并未改变既有桥梁结构体系，也不适用于其他气候分区；结论基于试点样本，尚需更多案例检验[2]。',
      origHtml: '<mark>需要说明的是，</mark>该做法<span class="tok-lock">并未改变</span>既有桥梁结构体系，也<span class="tok-lock">不适用于</span>其他气候分区；结论基于<span class="tok-lock">试点样本</span>，<span class="tok-lock">尚需</span>更多案例检验<span class="tok-sup">[2]</span>。',
      diffHtml: '<del>需要说明的是，</del>该做法<span class="tok-lock">并未改变</span>既有桥梁结构体系，亦<span class="tok-lock">不适用于</span>其他气候分区<del>；</del><ins>。</ins>上述结论仅针对<span class="tok-lock">试点样本</span>，<span class="tok-lock">尚需</span>更多案例检验<span class="tok-sup">[2]</span>。',
      s1Orig: '需要说明的是，该做法并未改变既有桥梁结构体系，也不适用于其他气候分区；',
      s1Cand: '该做法并未改变既有桥梁结构体系，亦不适用于其他气候分区。',
      s2Orig: '结论基于试点样本，尚需更多案例检验[2]。',
      s2Cand: '上述结论仅针对试点样本，尚需更多案例检验<span class="tok-sup">[2]</span>。',
      xray: [
        { t: '否定锁定', v: '并未改变 / 不适用于', cls: 'locked' },
        { t: '限定锁定', v: '试点样本 / 尚需', cls: 'locked' },
        { t: '上标锁定', v: '[2]', cls: 'locked-sup' }
      ],
      guardShort: '否定辖域 · 限定词 · [2] 已核验',
      hash: '9a34d51f'
    }
  ];

  var state = {
    heroTab: 'doc',
    heroSample: 0,
    cmpSlide: 0,
    cmpMode: 'diff',
    choices: ['cand', 'cand'],
    stamped: false
  };

  /* ---------- 4. Hero 磨砂交互卡 ---------- */
  var tabBar = document.getElementById('hero-tab-bar');
  var heroTabBtns = document.querySelectorAll('[data-hero-tab]');
  var panelDoc = document.getElementById('panel-doc');
  var panelText = document.getElementById('panel-text');
  var samplePills = document.querySelectorAll('[data-sample-idx]');
  var heroSampleTag = document.getElementById('hero-sample-tag');
  var heroSampleGuard = document.getElementById('hero-sample-guard');
  var heroSampleOrig = document.getElementById('hero-sample-orig');
  var heroTextarea = document.getElementById('hero-textarea');
  var heroTextStats = document.getElementById('hero-text-stats');
  var heroGoBtn = document.getElementById('hero-go-btn');

  function updateTextStats() {
    if (!heroTextarea || !heroTextStats) return;
    var val = heroTextarea.value || '';
    var chars = val.replace(/\s+/g, '').length;
    var nums = (val.match(/\d+(?:\.\d+)?%?/g) || []).length;
    var refs = (val.match(/\[\d+\]/g) || []).length;
    heroTextStats.innerHTML =
      '<span class="stat-chip">字数 ' + chars + '</span>' +
      '<span class="stat-chip">识别数字 ' + nums + ' 处</span>' +
      '<span class="stat-chip">引用锚点 ' + refs + ' 处</span>';
  }

  function syncHeroSample(idx) {
    state.heroSample = idx;
    var sp = SAMPLES[idx];
    samplePills.forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.getAttribute('data-sample-idx')) === idx ? 'true' : 'false');
    });
    if (heroSampleTag) heroSampleTag.textContent = sp.tag;
    if (heroSampleGuard) heroSampleGuard.textContent = sp.guardLabel;
    if (heroSampleOrig) heroSampleOrig.innerHTML = sp.origHtml;
    if (heroTextarea) {
      heroTextarea.value = sp.plainText;
      updateTextStats();
    }
  }

  heroTabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = btn.getAttribute('data-hero-tab') || 'doc';
      state.heroTab = t;
      if (tabBar) tabBar.setAttribute('data-active', t);
      heroTabBtns.forEach(function (b) { b.setAttribute('aria-selected', b === btn ? 'true' : 'false'); });
      if (panelDoc) panelDoc.hidden = t !== 'doc';
      if (panelText) panelText.hidden = t !== 'text';
      if (t === 'text') updateTextStats();
    });
  });

  samplePills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      syncHeroSample(Number(btn.getAttribute('data-sample-idx') || '0'));
    });
  });

  if (heroTextarea) heroTextarea.addEventListener('input', updateTextStats);

  if (heroGoBtn) {
    heroGoBtn.addEventListener('click', function () {
      state.cmpSlide = state.heroSample;
      state.choices = ['cand', 'cand'];
      state.stamped = false;
      renderCompare();
      var cmp = document.getElementById('compare');
      if (cmp && cmp.scrollIntoView) cmp.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  syncHeroSample(0);

  /* ---------- 5. 3 列效果对比轮播 ---------- */
  var cmpTabs = document.querySelectorAll('[data-cmp-tab]');
  var cmpDots = document.querySelectorAll('[data-dot]');
  var beforeMetricEl = document.getElementById('cmp-before-metric');
  var afterMetricEl = document.getElementById('cmp-after-metric');
  var beforeCard = document.getElementById('cmp-before-card');
  var afterCard = document.getElementById('cmp-after-card');
  var cmpPrev = document.getElementById('cmp-prev');
  var cmpNext = document.getElementById('cmp-next');
  var cmpNextCenter = document.getElementById('cmp-next-center');

  function renderCompare() {
    var slide = state.cmpSlide;
    cmpTabs.forEach(function (t) {
      t.setAttribute('aria-selected', Number(t.getAttribute('data-cmp-tab')) === slide ? 'true' : 'false');
    });
    cmpDots.forEach(function (d) {
      d.setAttribute('aria-current', Number(d.getAttribute('data-dot')) === slide ? 'true' : 'false');
    });

    if (!beforeCard || !afterCard) return;

    if (slide === 3) {
      if (beforeMetricEl) beforeMetricEl.textContent = '三区定位';
      if (afterMetricEl) afterMetricEl.textContent = '真实工作台';
      beforeCard.innerHTML =
        '<div class="shot-frame">' +
          '<img src="assets/report.png" alt="文语检测报告三区定位视图">' +
          '<button class="floating-pill-btn shot-float-right" type="button" data-zoom-src="assets/report.png" data-zoom-cap="三区检测报告定位视图">放大报告视图 ›</button>' +
        '</div>' +
        '<div class="cmp-tags">' +
          '<span class="cmp-tag warn">读取文本层 PDF/TXT</span>' +
          '<span class="cmp-tag warn">前中后三区排优先级</span>' +
        '</div>';

      afterCard.innerHTML =
        '<div class="shot-frame">' +
          '<img src="assets/workspace.png" alt="文语桌面工作台词级行内对比界面">' +
          '<button class="floating-pill-btn shot-float-right" type="button" data-zoom-src="assets/workspace.png" data-zoom-cap="工作台：词级对比与逐句审校">放大查看界面 ›</button>' +
        '</div>' +
        '<div class="cmp-tags">' +
          '<span class="cmp-tag ok">隔离环境合成样本渲染</span>' +
          '<span class="cmp-tag ok">词级差异 · 逐句确认写回</span>' +
        '</div>';

      afterCard.querySelectorAll('[data-zoom-src]').forEach(bindZoomBtn);
      beforeCard.querySelectorAll('[data-zoom-src]').forEach(bindZoomBtn);
      return;
    }

    var sp = SAMPLES[slide];
    if (beforeMetricEl) beforeMetricEl.textContent = sp.beforeMetric;
    if (afterMetricEl) afterMetricEl.textContent = sp.afterMetric;

    beforeCard.innerHTML =
      '<div class="cmp-prose">' + sp.origHtml + '</div>' +
      '<div class="cmp-tags">' +
        sp.beforeTags.map(function (t) { return '<span class="cmp-tag warn">' + t + '</span>'; }).join('') +
      '</div>';

    var bodyHtml = '';
    if (state.cmpMode === 'diff') {
      bodyHtml = '<div class="cmp-prose">' + sp.diffHtml + '</div>';
    } else if (state.cmpMode === 'compose') {
      var s1 = state.choices[0] === 'orig' ? sp.s1Orig : sp.s1Cand;
      var s2 = state.choices[1] === 'orig' ? sp.s2Orig : sp.s2Cand;
      bodyHtml =
        '<div class="compose-box">' +
          '<div class="compose-row"><span>第 1 句选择</span><div class="compose-toggle">' +
            '<button class="compose-btn" type="button" data-sent="0" data-choice="orig" aria-pressed="' + (state.choices[0] === 'orig') + '">原文</button>' +
            '<button class="compose-btn" type="button" data-sent="0" data-choice="cand" aria-pressed="' + (state.choices[0] === 'cand') + '">改写</button>' +
          '</div></div>' +
          '<div class="compose-row"><span>第 2 句选择</span><div class="compose-toggle">' +
            '<button class="compose-btn" type="button" data-sent="1" data-choice="orig" aria-pressed="' + (state.choices[1] === 'orig') + '">原文</button>' +
            '<button class="compose-btn" type="button" data-sent="1" data-choice="cand" aria-pressed="' + (state.choices[1] === 'cand') + '">改写</button>' +
          '</div></div>' +
        '</div>' +
        '<div class="cmp-prose">' + s1 + s2 + '</div>';
    } else {
      bodyHtml =
        '<div class="xray-runs">' +
          sp.xray.map(function (r) {
            return '<span class="run-pill ' + r.cls + '"><span class="run-tag">' + r.t + '</span>' + r.v + '</span>';
          }).join('') +
        '</div>';
    }

    afterCard.innerHTML =
      '<div>' +
        '<div class="after-mini-tabs">' +
          '<div class="mini-tab-group" role="group" aria-label="右侧预览模式">' +
            '<button class="mini-tab" type="button" data-cmp-mode="diff" aria-pressed="' + (state.cmpMode === 'diff') + '">词级 Diff</button>' +
            '<button class="mini-tab" type="button" data-cmp-mode="compose" aria-pressed="' + (state.cmpMode === 'compose') + '">逐句合成</button>' +
            '<button class="mini-tab" type="button" data-cmp-mode="xray" aria-pressed="' + (state.cmpMode === 'xray') + '">格式 X 光</button>' +
          '</div>' +
          '<span class="stamp-chip' + (state.stamped ? ' is-stamped' : '') + '">已核对 · 可写回</span>' +
        '</div>' +
        bodyHtml +
      '</div>' +
      '<div class="after-foot">' +
        '<div class="guard-meta"><span>' + sp.guardShort + '</span><span>sha256: ' + sp.hash + (state.stamped ? '9b2e' : '…') + '</span></div>' +
        '<button class="floating-pill-btn" id="cmp-stamp-btn" type="button">' + (state.stamped ? '已盖章核验 ✓' : '模拟采纳盖章 ›') + '</button>' +
      '</div>';

    afterCard.querySelectorAll('[data-cmp-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.cmpMode = b.getAttribute('data-cmp-mode') || 'diff';
        renderCompare();
      });
    });
    afterCard.querySelectorAll('.compose-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-sent'));
        state.choices[idx] = b.getAttribute('data-choice') || 'cand';
        state.stamped = false;
        renderCompare();
      });
    });
    var stampBtn = document.getElementById('cmp-stamp-btn');
    if (stampBtn) {
      stampBtn.addEventListener('click', function () {
        state.stamped = true;
        renderCompare();
      });
    }
  }

  function gotoSlide(n) {
    state.cmpSlide = (n + 4) % 4;
    state.choices = ['cand', 'cand'];
    state.stamped = false;
    renderCompare();
  }

  cmpTabs.forEach(function (t) {
    t.addEventListener('click', function () { gotoSlide(Number(t.getAttribute('data-cmp-tab') || '0')); });
  });
  cmpDots.forEach(function (d) {
    d.addEventListener('click', function () { gotoSlide(Number(d.getAttribute('data-dot') || '0')); });
  });
  if (cmpPrev) cmpPrev.addEventListener('click', function () { gotoSlide(state.cmpSlide - 1); });
  if (cmpNext) cmpNext.addEventListener('click', function () { gotoSlide(state.cmpSlide + 1); });
  if (cmpNextCenter) cmpNextCenter.addEventListener('click', function () { gotoSlide(state.cmpSlide + 1); });
  renderCompare();

  /* ---------- 6. 常见问题手风琴 ---------- */
  var faqCards = document.querySelectorAll('#faq-list .faq-card');
  faqCards.forEach(function (card) {
    var btn = card.querySelector('.faq-trigger');
    var body = card.querySelector('.faq-body');
    if (!btn || !body) return;
    btn.addEventListener('click', function () {
      var willOpen = body.hidden;
      faqCards.forEach(function (c) {
        c.classList.remove('is-open');
        var b = c.querySelector('.faq-trigger');
        var p = c.querySelector('.faq-body');
        if (b) b.setAttribute('aria-expanded', 'false');
        if (p) p.hidden = true;
      });
      if (willOpen) {
        card.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        body.hidden = false;
      }
    });
  });

  /* ---------- 7. 截图灯箱 ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-caption');
  var lbClose = document.getElementById('lb-close');

  function openZoom(src, cap) {
    if (!lb || !lbImg || !lbCap || !lb.showModal) return;
    lbImg.src = src || 'assets/workspace.png';
    lbCap.textContent = cap || '工作台界面预览';
    if (!lb.open) lb.showModal();
  }
  function bindZoomBtn(btn) {
    btn.addEventListener('click', function () {
      openZoom(btn.getAttribute('data-zoom-src'), btn.getAttribute('data-zoom-cap'));
    });
  }
  document.querySelectorAll('[data-lb-src]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (lbImg) lbImg.src = b.getAttribute('data-lb-src') || 'assets/workspace.png';
      if (lbCap) lbCap.textContent = b.getAttribute('data-lb-cap') || '界面预览';
    });
  });
  var mobileShotBtn = document.getElementById('open-mobile-shot');
  if (mobileShotBtn) {
    mobileShotBtn.addEventListener('click', function () {
      openZoom('assets/mobile.png', '移动端：单段专注复核');
    });
  }
  if (lbClose && lb) lbClose.addEventListener('click', function () { lb.close(); });
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });

  /* ---------- 8. 复制联系邮箱 ---------- */
  var copyBtn = document.getElementById('copy-email-btn');
  var copyStatus = document.getElementById('copy-status');
  if (copyBtn && copyStatus) {
    copyBtn.addEventListener('click', function () {
      var email = '1502697204@qq.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          copyStatus.textContent = '✓ 已复制';
        }).catch(function () {
          copyStatus.textContent = email;
        });
      } else {
        copyStatus.textContent = email;
      }
    });
  }

  /* ---------- 9. 登录弹窗与演示账号态 ---------- */
  var loginModal = document.getElementById('login-modal');
  var openLoginBtn = document.getElementById('open-login-btn');
  var loginPillText = document.getElementById('login-pill-text');
  var lmClose = document.getElementById('lm-close');
  var lmTabs = document.querySelectorAll('[data-l-tab]');
  var lmPanels = {
    password: document.getElementById('lm-panel-password'),
    code: document.getElementById('lm-panel-code'),
    apply: document.getElementById('lm-panel-apply')
  };
  var lmFeedback = document.getElementById('login-feedback');
  var lmPwPass = document.getElementById('lm-pw-pass');
  var lmPwEye = document.getElementById('lm-pw-eye');
  var lmSendCode = document.getElementById('lm-send-code');
  var lmDemoBtn = document.getElementById('lm-demo-btn');
  var lmCopyEmail = document.getElementById('lm-copy-email');
  var codeTimer = 0;

  function syncDemoUserUi() {
    if (!openLoginBtn || !loginPillText) return;
    var user = '';
    try { user = sessionStorage.getItem('wenyu_demo_user') || ''; } catch (e) { user = ''; }
    if (user) {
      openLoginBtn.classList.add('is-logged');
      loginPillText.textContent = user + ' · 退出';
    } else {
      openLoginBtn.classList.remove('is-logged');
      loginPillText.textContent = '登录';
    }
  }
  syncDemoUserUi();

  function showLoginFeedback(msg, ok) {
    if (!lmFeedback) return;
    lmFeedback.textContent = msg;
    lmFeedback.className = 'lm-feedback ' + (ok ? 'is-ok' : 'is-warn');
    lmFeedback.hidden = false;
  }

  function setLoginTab(key) {
    lmTabs.forEach(function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-l-tab') === key ? 'true' : 'false');
    });
    Object.keys(lmPanels).forEach(function (k) {
      if (lmPanels[k]) lmPanels[k].hidden = k !== key;
    });
    if (lmFeedback) lmFeedback.hidden = true;
  }

  lmTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      setLoginTab(t.getAttribute('data-l-tab') || 'password');
    });
  });

  if (openLoginBtn) {
    openLoginBtn.addEventListener('click', function () {
      var user = '';
      try { user = sessionStorage.getItem('wenyu_demo_user') || ''; } catch (e) { user = ''; }
      if (user) {
        try { sessionStorage.removeItem('wenyu_demo_user'); } catch (e) {}
        syncDemoUserUi();
        return;
      }
      if (loginModal && loginModal.showModal) {
        if (lmFeedback) lmFeedback.hidden = true;
        loginModal.showModal();
      } else {
        window.location.href = 'login.html';
      }
    });
  }
  if (lmClose && loginModal) lmClose.addEventListener('click', function () { loginModal.close(); });
  if (loginModal) loginModal.addEventListener('click', function (e) { if (e.target === loginModal) loginModal.close(); });

  if (lmPwEye && lmPwPass) {
    lmPwEye.addEventListener('click', function () {
      var isPw = lmPwPass.type === 'password';
      lmPwPass.type = isPw ? 'text' : 'password';
      lmPwEye.textContent = isPw ? '隐藏' : '显示';
    });
  }

  if (lmSendCode) {
    lmSendCode.addEventListener('click', function () {
      var emailEl = document.getElementById('lm-code-email');
      var email = emailEl ? emailEl.value.trim() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showLoginFeedback('请先输入有效的接收邮箱地址。', false);
        return;
      }
      if (codeTimer) clearInterval(codeTimer);
      var sec = 60;
      lmSendCode.disabled = true;
      lmSendCode.textContent = sec + 's 后重发';
      showLoginFeedback('演示验证码：682419（仅用于静态页面表单流程预览，不发送真实邮件）。', true);
      codeTimer = setInterval(function () {
        sec -= 1;
        if (sec <= 0) {
          clearInterval(codeTimer);
          codeTimer = 0;
          lmSendCode.disabled = false;
          lmSendCode.textContent = '获取验证码';
        } else {
          lmSendCode.textContent = sec + 's 后重发';
        }
      }, 1000);
    });
  }

  if (lmPanels.password) {
    lmPanels.password.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = (document.getElementById('lm-pw-email').value || '').trim();
      var pw = document.getElementById('lm-pw-pass').value || '';
      var agree = document.getElementById('lm-pw-agree').checked;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showLoginFeedback('请输入正确的邮箱格式。', false); return; }
      if (pw.length < 6) { showLoginFeedback('密码长度需不少于 6 位。', false); return; }
      if (!agree) { showLoginFeedback('请先勾选同意服务协议与隐私说明。', false); return; }
      showLoginFeedback('官网为纯静态展示站，未接云端账号库；正式账号请发送邮件至 1502697204@qq.com 开通，或点击左下角「演示账号一键体验」。', false);
    });
  }

  if (lmPanels.code) {
    lmPanels.code.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = (document.getElementById('lm-code-email').value || '').trim();
      var code = (document.getElementById('lm-code-val').value || '').trim();
      var agree = document.getElementById('lm-code-agree').checked;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showLoginFeedback('请输入正确的邮箱格式。', false); return; }
      if (!/^\d{6}$/.test(code)) { showLoginFeedback('请输入 6 位数字验证码（可先点击获取验证码预览）。', false); return; }
      if (!agree) { showLoginFeedback('请先勾选同意服务协议与隐私说明。', false); return; }
      showLoginFeedback('官网为纯静态展示站，未接云端账号库；如需进入登录态体验请点击「演示账号一键体验」，正式开通请联系 1502697204@qq.com。', false);
    });
  }

  if (lmDemoBtn) {
    lmDemoBtn.addEventListener('click', function () {
      try { sessionStorage.setItem('wenyu_demo_user', '演示账号'); } catch (e) {}
      syncDemoUserUi();
      showLoginFeedback('已切换到「演示账号」预览状态。', true);
      setTimeout(function () { if (loginModal && loginModal.open) loginModal.close(); }, 450);
    });
  }

  if (lmCopyEmail) {
    lmCopyEmail.addEventListener('click', function () {
      var email = '1502697204@qq.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          showLoginFeedback('已复制邮箱：1502697204@qq.com', true);
        }).catch(function () {
          showLoginFeedback('联系邮箱：1502697204@qq.com', true);
        });
      } else {
        showLoginFeedback('联系邮箱：1502697204@qq.com', true);
      }
    });
  }

  var lmWxBtn = document.getElementById('lm-wx-btn');
  if (lmWxBtn) {
    lmWxBtn.addEventListener('click', function () {
      showLoginFeedback('微信扫码登录已接入工作台后端 OAuth 接口；域名已完成 ICP 备案，待微信开放平台主体资质核验后统一跳转扫码，当前可先点击下方「演示账号一键体验」。', false);
    });
  }

  /* ---------- 10. 移动端导航抽屉 ---------- */
  var mobileMenuBtn = document.getElementById('mobile-menu-btn');
  var mobileNav = document.getElementById('mobile-nav');
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = mobileNav.hidden;
      mobileNav.hidden = !open;
      mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileNav.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (!mobileNav.hidden && !mobileNav.contains(e.target) && e.target !== mobileMenuBtn) {
        mobileNav.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mobileNav.hidden) {
        mobileNav.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }
})();