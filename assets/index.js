(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  document.documentElement.classList.add('js-anim');

  /* ---------- 1. 轻量原生 Web Audio API 声效（默认关闭） ---------- */
  var soundBtn = document.getElementById('sound-toggle');
  var soundLabel = document.getElementById('sound-label');
  var soundOn = false;
  var audioCtx = null;
  var lastHoverAudio = 0;

  try { soundOn = localStorage.getItem('wenyu_demo_sound') === '1'; } catch (e) { soundOn = false; }

  function syncSoundUi() {
    if (!soundBtn || !soundLabel) return;
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundLabel.textContent = soundOn ? '声效：开' : '声效：关';
  }
  syncSoundUi();

  function ensureAudio() {
    if (!soundOn) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    return audioCtx;
  }

  function tone(freq, dur, gainVal, type, endFreq) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playHover() {
    var now = Date.now();
    if (!soundOn || now - lastHoverAudio < 85) return;
    lastHoverAudio = now;
    tone(760, 0.025, 0.018, 'sine', 920);
  }
  function playSwitch() { tone(440, 0.045, 0.04, 'triangle', 580); }
  function playStamp() {
    tone(140, 0.11, 0.09, 'sine', 62);
    setTimeout(function () { tone(320, 0.045, 0.03, 'triangle', 210); }, 28);
  }
  function playConfirm() {
    tone(523.25, 0.08, 0.04, 'sine', 523.25);
    setTimeout(function () { tone(659.25, 0.12, 0.045, 'sine', 659.25); }, 70);
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundOn = !soundOn;
      try { localStorage.setItem('wenyu_demo_sound', soundOn ? '1' : '0'); } catch (e) {}
      syncSoundUi();
      if (soundOn) playConfirm();
    });
  }

  /* ---------- 2. 纸张颗粒画布 + Hero 稿纸网格 ---------- */
  (function initGrain() {
    var c = document.getElementById('paper-grain');
    if (!c) return;
    var ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = 180;
    c.height = 180;
    var img = ctx.createImageData(180, 180);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 128 + ((Math.random() - 0.5) * 90);
      d[i] = v;
      d[i + 1] = v - 3;
      d[i + 2] = v - 8;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  })();

  (function initHeroField() {
    var c = document.getElementById('hero-field');
    var hero = document.getElementById('hero');
    if (!c || !hero || reduced || coarse) return;
    var ctx = c.getContext('2d');
    if (!ctx) return;
    var mx = -999, my = -999, raf = 0;

    function resize() {
      var rect = hero.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.floor(rect.width * dpr));
      c.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      raf = 0;
      var w = hero.clientWidth, h = hero.clientHeight;
      ctx.clearRect(0, 0, w, h);
      if (mx > 0 && my > 0) {
        var g = ctx.createRadialGradient(mx, my, 12, mx, my, 240);
        g.addColorStop(0, 'rgba(53,80,217,0.08)');
        g.addColorStop(1, 'rgba(53,80,217,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(23,32,51,0.032)';
      ctx.lineWidth = 1;
      for (var x = 48; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (var y = 40; y < h; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }

    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(draw);
    });
    hero.addEventListener('mouseleave', function () {
      mx = -999; my = -999;
      if (!raf) raf = requestAnimationFrame(draw);
    });
    window.addEventListener('resize', resize);
    resize();
  })();

  /* ---------- 3. 开场 2 秒校对动效（带 SKIP 与重播） ---------- */
  var curtain = document.getElementById('intro-curtain');
  var introSkip = document.getElementById('intro-skip');
  var introTc = document.getElementById('intro-tc');
  var replayBtn = document.getElementById('replay-intro');
  var introTimers = [];

  function clearIntroTimers() { while (introTimers.length) clearTimeout(introTimers.pop()); }

  function closeIntro(immediate) {
    clearIntroTimers();
    if (!curtain) return;
    try { sessionStorage.setItem('wenyu_intro_seen', '1'); } catch (e) {}
    if (immediate) { curtain.classList.add('is-hidden'); return; }
    curtain.classList.add('is-done');
    introTimers.push(setTimeout(function () { curtain.classList.add('is-hidden'); }, 520));
  }

  function playIntro(force) {
    if (!curtain) return;
    var seen = false;
    try { seen = sessionStorage.getItem('wenyu_intro_seen') === '1'; } catch (e) {}
    if (reduced || (seen && !force)) { curtain.classList.add('is-hidden'); return; }
    clearIntroTimers();
    curtain.classList.remove('is-hidden', 'is-done', 'phase-cut', 'phase-write', 'phase-seal');
    if (introTc) introTc.textContent = '00:00';
    introTimers.push(setTimeout(function () {
      curtain.classList.add('phase-cut');
      if (introTc) introTc.textContent = '00:01';
    }, 280));
    introTimers.push(setTimeout(function () { curtain.classList.add('phase-write'); }, 760));
    introTimers.push(setTimeout(function () {
      curtain.classList.add('phase-seal');
      if (introTc) introTc.textContent = '00:02';
    }, 1220));
    introTimers.push(setTimeout(function () { closeIntro(false); }, 2050));
  }

  if (introSkip) introSkip.addEventListener('click', function () { playSwitch(); closeIntro(false); });
  if (replayBtn) replayBtn.addEventListener('click', function () { playSwitch(); playIntro(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && curtain && !curtain.classList.contains('is-hidden')) closeIntro(false);
  });
  playIntro(false);

  /* ---------- 4. 主工作台交互（3 模式 × 3 报告模式 × 3 合成示例） ---------- */
  var stageEl = document.getElementById('wb-stage');
  var hashEl = document.getElementById('sandbox-hash');
  var guardEl = document.getElementById('guard-line');
  var stampBadge = document.getElementById('stamp-badge');
  var stampBtn = document.getElementById('stamp-btn');
  var modeTabs = document.querySelectorAll('.wb-tab');
  var reportBtns = document.querySelectorAll('[data-report]');
  var sampleBtns = document.querySelectorAll('[data-sample]');

  var state = { mode: 'diff', report: 'cnki', sample: 0, choices: ['cand', 'cand'] };

  var REPORT_TAGS = {
    cnki: { label: '中部高风险区 · 优先处理', cls: 'high' },
    plain: { label: '全文检测导入 · 标准改写', cls: '' },
    docx: { label: '纯 Word 原稿 · 格式锁定', cls: 'mint' }
  };

  var SAMPLES = [
    {
      origHtml: '本文以坪坦河流域的风雨桥为研究对象，采用实地测绘与半结构访谈的方法，讨论其空间组织。调查发现，<span class="tok-lock" data-hover-tip="加粗术语 run：锁定原位置与加粗格式">地方性知识</span>在桥梁的日常维护中持续发挥作用，这一点在既有文献中较少被讨论<span class="tok-sup" data-hover-tip="上标引用 run：只读锚定，不破坏上标格式">[1]</span>。',
      diffHtml: '本文以坪坦河流域的风雨桥为研究对象，<del>采用</del><ins>结合</ins>实地测绘与半结构访谈<del>的方法</del>，讨论其空间组织。调查发现，<ins>桥梁日常维护中持续可见</ins><span class="tok-lock" data-hover-tip="加粗术语 run：写回时保留加粗">地方性知识</span><del>在桥梁的日常维护中持续发挥作用，这一点在</del><ins>的作用，</ins>既有文献<del>中较少被讨论</del><ins>对此讨论较少</ins><span class="tok-sup" data-hover-tip="上标引用 run：原位锁定">[1]</span>。',
      s1Orig: '本文以坪坦河流域的风雨桥为研究对象，采用实地测绘与半结构访谈的方法，讨论其空间组织。',
      s1Cand: '本文以坪坦河流域的风雨桥为研究对象，结合实地测绘与半结构访谈，讨论其空间组织。',
      s2Orig: '调查发现，<span class="tok-lock">地方性知识</span>在桥梁的日常维护中持续发挥作用，这一点在既有文献中较少被讨论<span class="tok-sup">[1]</span>。',
      s2Cand: '调查发现，桥梁日常维护中持续可见<span class="tok-lock">地方性知识</span>的作用，既有文献对此讨论较少<span class="tok-sup">[1]</span>。',
      xray: [
        { t: '可写', v: '调查发现，桥梁日常维护中持续可见', cls: '' },
        { t: '加粗锁定', v: '地方性知识', cls: 'locked' },
        { t: '可写', v: '的作用，既有文献对此讨论较少', cls: '' },
        { t: '上标锁定', v: '[1]', cls: 'locked-sup' },
        { t: '可写', v: '。', cls: '' }
      ],
      guard: '数字 · 引用 · 否定 · 加粗/上标 已核验 ✓',
      hash: '006b9d46'
    },
    {
      origHtml: '本次调查共回收有效问卷 128 份，其中女性受访者 71 份，占比为 55.5%。统计结果显示，受访者的平均年龄为 42 岁，各项指标均处于合理范围。',
      diffHtml: '本次调查共回收有效问卷 128 份<del>，其中</del><ins>。</ins>女性受访者 71 份，占比<del>为</del> 55.5%<del>。</del><ins>；</ins><del>统计结果显示，</del>受访者平均年龄<del>为</del> 42 岁，各项指标均<del>处于合理范围</del><ins>在预期区间内</ins>。',
      s1Orig: '本次调查共回收有效问卷 128 份，其中女性受访者 71 份，占比为 55.5%。',
      s1Cand: '本次调查共回收有效问卷 128 份，女性受访者 71 份，占比 55.5%。',
      s2Orig: '统计结果显示，受访者的平均年龄为 42 岁，各项指标均处于合理范围。',
      s2Cand: '受访者平均年龄 42 岁，各项指标均在预期区间内。',
      xray: [
        { t: '数字锁定', v: '128 份 / 71 份 / 55.5% / 42 岁', cls: 'locked' },
        { t: '可写', v: '其余连接与句式可安全调整，数字与单位计数 100% 一致', cls: '' }
      ],
      guard: '128 份 / 71 份 / 55.5% / 42 岁 · 数量单位 ✓',
      hash: '4c81e20a'
    },
    {
      origHtml: '需要说明的是，该做法并未改变既有桥梁结构体系，也不适用于其他气候分区；结论基于试点样本，尚需更多案例检验[2]。',
      diffHtml: '<del>需要说明的是，</del>该做法并未改变既有桥梁结构体系，亦不适用于其他气候分区<del>；</del><ins>。</ins>上述结论仅针对试点样本，尚需更多案例检验<span class="tok-sup">[2]</span>。',
      s1Orig: '需要说明的是，该做法并未改变既有桥梁结构体系，也不适用于其他气候分区；',
      s1Cand: '该做法并未改变既有桥梁结构体系，亦不适用于其他气候分区。',
      s2Orig: '结论基于试点样本，尚需更多案例检验[2]。',
      s2Cand: '上述结论仅针对试点样本，尚需更多案例检验<span class="tok-sup">[2]</span>。',
      xray: [
        { t: '否定锁定', v: '并未改变 / 不适用于', cls: 'locked' },
        { t: '限定锁定', v: '试点样本 / 尚需', cls: 'locked' },
        { t: '上标锁定', v: '[2]', cls: 'locked-sup' }
      ],
      guard: '否定辖域 · 限定词 · 引用 [2] 锚点 ✓',
      hash: '9a34d51f'
    }
  ];

  function renderWorkbench() {
    if (!stageEl) return;
    var sp = SAMPLES[state.sample];
    var rep = REPORT_TAGS[state.report];
    if (guardEl) guardEl.textContent = sp.guard;

    if (state.mode === 'diff') {
      stageEl.innerHTML =
        '<div class="split-pane">' +
          '<div class="pane-box">' +
            '<div class="pane-head"><span>原文段落</span><span class="pane-badge ' + rep.cls + '">' + rep.label + '</span></div>' +
            '<div class="pane-text">' + sp.origHtml + '</div>' +
          '</div>' +
          '<div class="pane-box">' +
            '<div class="pane-head"><span>改写建议（词级行内 Diff）</span><span class="pane-badge mint">已过保真校验</span></div>' +
            '<div class="pane-text">' + sp.diffHtml + '</div>' +
          '</div>' +
        '</div>';
    } else if (state.mode === 'compose') {
      var s1 = state.choices[0] === 'orig' ? sp.s1Orig : sp.s1Cand;
      var s2 = state.choices[1] === 'orig' ? sp.s2Orig : sp.s2Cand;
      stageEl.innerHTML =
        '<div class="split-pane">' +
          '<div class="pane-box">' +
            '<div class="pane-head"><span>逐句选择</span><span class="pane-badge">不额外耗额度</span></div>' +
            '<div class="compose-list">' +
              '<div class="compose-row"><span>第 1 句</span><div class="compose-toggle">' +
                '<button class="compose-btn" type="button" data-sent="0" data-choice="orig" aria-pressed="' + (state.choices[0] === 'orig') + '">原文</button>' +
                '<button class="compose-btn" type="button" data-sent="0" data-choice="cand" aria-pressed="' + (state.choices[0] === 'cand') + '">改写</button>' +
              '</div></div>' +
              '<div class="compose-row"><span>第 2 句</span><div class="compose-toggle">' +
                '<button class="compose-btn" type="button" data-sent="1" data-choice="orig" aria-pressed="' + (state.choices[1] === 'orig') + '">原文</button>' +
                '<button class="compose-btn" type="button" data-sent="1" data-choice="cand" aria-pressed="' + (state.choices[1] === 'cand') + '">改写</button>' +
              '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="pane-box">' +
            '<div class="pane-head"><span>合成预览</span><span class="pane-badge mint">即时混拼</span></div>' +
            '<div class="pane-text">' + s1 + s2 + '</div>' +
          '</div>' +
        '</div>';
      stageEl.querySelectorAll('.compose-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(btn.getAttribute('data-sent'));
          state.choices[idx] = btn.getAttribute('data-choice') || 'cand';
          if (stampBadge) stampBadge.classList.remove('is-stamped');
          playSwitch();
          renderWorkbench();
        });
      });
    } else {
      var pills = sp.xray.map(function (r) {
        return '<span class="run-pill ' + r.cls + '"><span class="run-tag">' + r.t + '</span>' + r.v + '</span>';
      }).join('');
      stageEl.innerHTML =
        '<div class="xray-box">' +
          '<div class="pane-head"><span>DOCX 有效格式 run 层拆解</span><span class="pane-badge">run 级映射</span></div>' +
          '<div class="xray-runs">' + pills + '</div>' +
        '</div>';
    }

    if (hashEl) hashEl.textContent = 'sha256: ' + sp.hash + '…';
  }

  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      state.mode = tab.getAttribute('data-mode') || 'diff';
      modeTabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
      if (stampBadge) stampBadge.classList.remove('is-stamped');
      playSwitch();
      renderWorkbench();
    });
  });

  reportBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.report = btn.getAttribute('data-report') || 'cnki';
      reportBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      playSwitch();
      renderWorkbench();
    });
  });

  sampleBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.sample = Number(btn.getAttribute('data-sample') || '0');
      state.choices = ['cand', 'cand'];
      sampleBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (stampBadge) stampBadge.classList.remove('is-stamped');
      playSwitch();
      renderWorkbench();
    });
  });

  if (stampBtn && stampBadge) {
    stampBtn.addEventListener('click', function () {
      stampBadge.classList.remove('is-stamped');
      void stampBadge.offsetWidth;
      stampBadge.classList.add('is-stamped');
      if (hashEl) hashEl.textContent = '导出就绪 · sha256: ' + SAMPLES[state.sample].hash + '9b2e';
      playStamp();
    });
  }
  renderWorkbench();

  /* ---------- 5. 滚动进度条、标尺、入场动效与数字递增 ---------- */
  var scrollFill = document.getElementById('scroll-fill');
  var flowFill = document.getElementById('flow-rail-fill');
  var rulerNum = document.getElementById('ruler-num');
  var applySection = document.getElementById('apply');

  function updateScroll() {
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var p = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
    if (scrollFill) scrollFill.style.setProperty('--scroll-p', p.toFixed(4));
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  function animateCount(el) {
    var target = Number(el.getAttribute('data-count') || '0');
    if (reduced || target <= 0) { el.textContent = String(target); return; }
    var start = performance.now();
    var dur = 680;
    function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var num = entry.target.getAttribute('data-section');
          if (num && rulerNum) rulerNum.textContent = num;
          if (entry.target === applySection && flowFill) {
            flowFill.style.setProperty('--flow-p', '1');
          }
        }
      });
    }, { rootMargin: '-32% 0px -52% 0px' });

    document.querySelectorAll('[data-section]').forEach(function (s) { secObs.observe(s); });

    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        entry.target.querySelectorAll('[data-count]').forEach(function (c) {
          if (!c.getAttribute('data-counted')) {
            c.setAttribute('data-counted', '1');
            animateCount(c);
          }
        });
        revObs.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { revObs.observe(el); });
  }

  /* ---------- 6. 卡片微光、定制指针与渐进 Hover Label ---------- */
  document.querySelectorAll('.vs-card').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  var cursorEl = document.getElementById('proof-cursor');
  var cursorTag = document.getElementById('cursor-tag');
  var tipEl = document.getElementById('hover-tip');

  if (!coarse && !reduced && cursorEl && tipEl) {
    var cx = -100, cy = -100, tx = -100, ty = -100, cRaf = 0;

    function loopCursor() {
      cx += (tx - cx) * 0.24;
      cy += (ty - cy) * 0.24;
      cursorEl.style.transform = 'translate3d(' + (cx - 7).toFixed(1) + 'px,' + (cy - 7).toFixed(1) + 'px,0)';
      if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) {
        cRaf = requestAnimationFrame(loopCursor);
      } else {
        cRaf = 0;
      }
    }

    document.addEventListener('mousemove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      cursorEl.classList.add('is-visible');
      if (!cRaf) cRaf = requestAnimationFrame(loopCursor);

      var target = e.target;
      var cursorNode = target && target.closest ? target.closest('[data-cursor]') : null;
      if (cursorNode && cursorTag) {
        cursorTag.textContent = cursorNode.getAttribute('data-cursor') || '操作';
        cursorEl.classList.add('is-hot', 'has-tag');
      } else {
        cursorEl.classList.remove('is-hot', 'has-tag');
      }

      var tipNode = target && target.closest ? target.closest('[data-hover-tip]') : null;
      if (tipNode) {
        var msg = tipNode.getAttribute('data-hover-tip');
        if (msg) {
          tipEl.textContent = msg;
          var x = Math.min(window.innerWidth - 276, e.clientX + 16);
          var y = Math.min(window.innerHeight - 90, e.clientY + 18);
          tipEl.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
          tipEl.classList.add('is-on');
          tipEl.setAttribute('aria-hidden', 'false');
        }
      } else {
        tipEl.classList.remove('is-on');
        tipEl.setAttribute('aria-hidden', 'true');
      }
    }, { passive: true });

    document.addEventListener('mouseover', function (e) {
      var interactive = e.target && e.target.closest ? e.target.closest('button, a, .zoomable, .tok-lock, .tok-sup') : null;
      if (interactive) playHover();
    });

    document.addEventListener('mouseleave', function () {
      cursorEl.classList.remove('is-visible');
      tipEl.classList.remove('is-on');
    });
  }

  /* ---------- 7. 截图放大灯箱 ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-caption');
  var lbClose = document.getElementById('lb-close');

  function openLightbox(fig) {
    if (!lb || !lbImg || !lbCap || !lb.showModal) return;
    lbImg.src = fig.getAttribute('data-src') || 'assets/workspace.png';
    lbCap.textContent = fig.getAttribute('data-caption') || '产品界面预览';
    playSwitch();
    lb.showModal();
  }

  document.querySelectorAll('figure.zoomable').forEach(function (fig) {
    fig.addEventListener('click', function () { openLightbox(fig); });
    fig.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(fig); }
    });
  });
  if (lbClose && lb) lbClose.addEventListener('click', function () { playSwitch(); lb.close(); });
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });

  /* ---------- 8. 复制联系邮箱 ---------- */
  var copyBtn = document.getElementById('copy-email-btn');
  var copyStatus = document.getElementById('copy-status');
  if (copyBtn && copyStatus) {
    copyBtn.addEventListener('click', function () {
      var email = '1502697204@qq.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          copyStatus.textContent = '已复制';
          playConfirm();
        }).catch(function () {
          copyStatus.textContent = email;
        });
      } else {
        copyStatus.textContent = email;
      }
    });
  }
})();