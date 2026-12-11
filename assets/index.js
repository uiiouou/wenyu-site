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

  try {
    soundOn = localStorage.getItem('wenyu_demo_sound') === '1';
  } catch (e) { soundOn = false; }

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
        g.addColorStop(0, 'rgba(53,80,217,0.09)');
        g.addColorStop(1, 'rgba(53,80,217,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(23,32,51,0.038)';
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

  function clearIntroTimers() {
    while (introTimers.length) clearTimeout(introTimers.pop());
  }

  function closeIntro(immediate) {
    clearIntroTimers();
    if (!curtain) return;
    try { sessionStorage.setItem('wenyu_intro_seen', '1'); } catch (e) {}
    if (immediate) {
      curtain.classList.add('is-hidden');
      return;
    }
    curtain.classList.add('is-done');
    introTimers.push(setTimeout(function () { curtain.classList.add('is-hidden'); }, 520));
  }

  function playIntro(force) {
    if (!curtain) return;
    var seen = false;
    try { seen = sessionStorage.getItem('wenyu_intro_seen') === '1'; } catch (e) {}
    if (reduced || (seen && !force)) {
      curtain.classList.add('is-hidden');
      return;
    }
    clearIntroTimers();
    curtain.classList.remove('is-hidden', 'is-done', 'phase-cut', 'phase-write', 'phase-seal');
    if (introTc) introTc.textContent = '00:00';
    introTimers.push(setTimeout(function () {
      curtain.classList.add('phase-cut');
      if (introTc) introTc.textContent = '00:01';
    }, 280));
    introTimers.push(setTimeout(function () {
      curtain.classList.add('phase-write');
    }, 760));
    introTimers.push(setTimeout(function () {
      curtain.classList.add('phase-seal');
      if (introTc) introTc.textContent = '00:02';
    }, 1220));
    introTimers.push(setTimeout(function () {
      closeIntro(false);
    }, 2050));
  }

  if (introSkip) introSkip.addEventListener('click', function () { playSwitch(); closeIntro(false); });
  if (replayBtn) replayBtn.addEventListener('click', function () { playSwitch(); playIntro(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && curtain && !curtain.classList.contains('is-hidden')) closeIntro(false);
  });
  playIntro(false);

  /* ---------- 4. 交互式微缩校对沙盒 ---------- */
  var proseEl = document.getElementById('sandbox-prose');
  var composeBar = document.getElementById('compose-bar');
  var hashEl = document.getElementById('sandbox-hash');
  var stampBadge = document.getElementById('stamp-badge');
  var stampBtn = document.getElementById('stamp-btn');
  var tabs = document.querySelectorAll('.sandbox-tab');
  var composeBtns = document.querySelectorAll('.compose-btn');
  var sandboxMode = 'diff';
  var sentChoices = ['cand', 'cand'];

  var SENTENCES = [
    {
      orig: '本文以坪坦河流域的风雨桥为研究对象，采用实地测绘与半结构访谈的方法，讨论其空间组织。',
      cand: '本文以坪坦河流域的风雨桥为研究对象，结合实地测绘与半结构访谈，讨论其空间组织。'
    },
    {
      origHtml: '调查发现，<span class="tok-lock" data-hover-tip="加粗术语 run：写回时原样保留字体加粗属性">地方性知识</span>在桥梁的日常维护中持续发挥作用，这一点在既有文献中较少被讨论<span class="tok-sup" data-hover-tip="上标引用 run：只读锚定，绝不破坏上标格式">[1]</span>。',
      candHtml: '调查发现，桥梁日常维护中持续可见<span class="tok-lock" data-hover-tip="加粗术语 run：写回时原样保留字体加粗属性">地方性知识</span>的作用，既有文献对此讨论较少<span class="tok-sup" data-hover-tip="上标引用 run：只读锚定，绝不破坏上标格式">[1]</span>。'
    }
  ];

  function renderSandbox() {
    if (!proseEl) return;
    if (composeBar) composeBar.hidden = sandboxMode !== 'compose';
    if (sandboxMode === 'diff') {
      proseEl.innerHTML =
        '本文以坪坦河流域的风雨桥为研究对象，<del>采用</del><ins>结合</ins>实地测绘与半结构访谈<del>的方法</del>，讨论其空间组织。' +
        '调查发现，<ins>桥梁日常维护中持续可见</ins><span class="tok-lock" data-hover-tip="加粗术语 run：只保留原位置属性，绝不丢失加粗">地方性知识</span><del>在桥梁的日常维护中持续发挥作用，这一点在</del><ins>的作用，</ins>既有文献<del>中较少被讨论</del><ins>对此讨论较少</ins><span class="tok-sup" data-hover-tip="上标引用 run：受保护上标，写入位置与格式不变">[1]</span>。';
    } else if (sandboxMode === 'compose') {
      var s1 = sentChoices[0] === 'orig' ? SENTENCES[0].orig : SENTENCES[0].cand;
      var s2 = sentChoices[1] === 'orig' ? SENTENCES[1].origHtml : SENTENCES[1].candHtml;
      proseEl.innerHTML = s1 + s2;
    } else {
      proseEl.innerHTML =
        '<div class="xray-runs">' +
        '<span class="run-pill"><span class="run-tag">可写</span>调查发现，桥梁日常维护中持续可见</span>' +
        '<span class="run-pill locked" data-hover-tip="加粗 run（bold=True）锁定不动"><span class="run-tag">加粗锁定</span>地方性知识</span>' +
        '<span class="run-pill"><span class="run-tag">可写</span>的作用，既有文献对此讨论较少</span>' +
        '<span class="run-pill locked-sup" data-hover-tip="上标 run（superscript=True）锁定不动"><span class="run-tag">上标锁定</span>[1]</span>' +
        '<span class="run-pill"><span class="run-tag">可写</span>。</span>' +
        '</div>';
    }
    if (hashEl) {
      var code = sentChoices[0] === 'cand' && sentChoices[1] === 'cand' ? '006b9d46' : (sentChoices[0] === 'orig' && sentChoices[1] === 'orig' ? 'e41c7a90' : '8b32f019');
      hashEl.textContent = '快照校验 · sha256: ' + code + '…';
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      sandboxMode = tab.getAttribute('data-mode') || 'diff';
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
      if (stampBadge) stampBadge.classList.remove('is-stamped');
      playSwitch();
      renderSandbox();
    });
  });

  composeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = Number(btn.getAttribute('data-sent'));
      var ch = btn.getAttribute('data-choice');
      sentChoices[idx] = ch;
      composeBtns.forEach(function (b) {
        if (Number(b.getAttribute('data-sent')) === idx) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        }
      });
      if (stampBadge) stampBadge.classList.remove('is-stamped');
      playSwitch();
      renderSandbox();
    });
  });

  if (stampBtn && stampBadge) {
    stampBtn.addEventListener('click', function () {
      stampBadge.classList.remove('is-stamped');
      void stampBadge.offsetWidth;
      stampBadge.classList.add('is-stamped');
      if (hashEl) hashEl.textContent = '导出就绪 · sha256: 006b9d464b03fa2e（含加粗与上标）';
      playStamp();
    });
  }
  renderSandbox();

  /* ---------- 5. 滚动进度条、标尺、入场动效与数字递增 ---------- */
  var scrollFill = document.getElementById('scroll-fill');
  var flowFill = document.getElementById('flow-rail-fill');
  var rulerNum = document.getElementById('ruler-num');
  var rulerName = document.getElementById('ruler-name');
  var flowSection = document.getElementById('flow');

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
          var lbl = entry.target.getAttribute('data-label');
          if (num && rulerNum) rulerNum.textContent = num;
          if (lbl && rulerName) rulerName.textContent = lbl;
          if (entry.target === flowSection && flowFill) {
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

  /* ---------- 6. Bento 卡片微光、定制指针与渐进 Hover Label ---------- */
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  document.querySelectorAll('details.faq-item').forEach(function (det) {
    det.addEventListener('toggle', function () { playSwitch(); });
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
      var interactive = e.target && e.target.closest ? e.target.closest('button, a, summary, .zoomable, .tok-lock, .tok-sup') : null;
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

  /* ---------- 8. 正式版申请开通（mailto + 复制模板 + 本地草稿备份） ---------- */
  var f = document.getElementById('signup-form');
  var note = document.getElementById('signup-note');
  var copyBtn = document.getElementById('copy-apply-btn');

  function collectForm() {
    var data = {};
    if (!f) return data;
    new FormData(f).forEach(function (v, k) { data[k] = String(v || '').trim(); });
    return data;
  }

  function buildBody(data) {
    return [
      '称呼：' + (data.name || '（未填）'),
      '联系方式：' + (data.contact || '（未填）'),
      '使用场景：' + (data.scene || '中文学术写作'),
      '稿件情况与需求：' + (data.note || '（待补充）')
    ].join('\n');
  }

  if (copyBtn && note) {
    copyBtn.addEventListener('click', function () {
      var data = collectForm();
      var txt = '主题：申请开通文语账号\n' + buildBody(data);
      note.classList.remove('notice-ok', 'notice-err');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          note.textContent = '已复制申请模板，请直接粘贴发送至 1502697204@qq.com。';
          note.classList.add('notice-ok');
          playConfirm();
        }).catch(function () {
          note.textContent = '无法自动写入剪贴板，请直接发邮件至 1502697204@qq.com。';
        });
      } else {
        note.textContent = '当前环境不支持一键复制，请直接发邮件至 1502697204@qq.com。';
      }
    });
  }

  if (f && note) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = collectForm();
      note.classList.remove('notice-ok', 'notice-err');
      if (!data.name || !data.contact) {
        note.textContent = '请填写称呼与联系方式（也可直接发邮件至 1502697204@qq.com）。';
        note.classList.add('notice-err');
        return;
      }
      try {
        var all = JSON.parse(localStorage.getItem('wenyu_demo_signups') || '[]');
        all.push(Object.assign(data, { at: new Date().toISOString() }));
        localStorage.setItem('wenyu_demo_signups', JSON.stringify(all));
      } catch (err) {}
      var mailUrl = 'mailto:1502697204@qq.com?subject=' +
        encodeURIComponent('申请开通文语账号 - ' + data.name) +
        '&body=' + encodeURIComponent(buildBody(data));
      note.innerHTML = '已生成邮件草稿并准备呼出邮箱客户端；若未自动跳转，请发邮件至 <a href="mailto:1502697204@qq.com">1502697204@qq.com</a>。';
      note.classList.add('notice-ok');
      playConfirm();
      window.location.href = mailUrl;
    });
  }
})();