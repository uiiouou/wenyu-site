(function(){
  'use strict';
  var topMode = 'detect', subMode = 'text', lang = 'zh', plat = 'cnki';
  var reportFileName = '', docxFileName = '';
  var toastTimer = null;

  var toastEl = document.getElementById('toast-top');
  var toastMsg = document.getElementById('toast-msg');
  function showToast(msg, showLogin){
    if(!toastEl || !toastMsg) return;
    toastMsg.textContent = msg;
    var link = toastEl.querySelector('.toast-login');
    if(link) link.hidden = !showLogin;
    toastEl.hidden = false;
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.hidden = true; }, 4000);
  }

  var closeBtn = document.getElementById('announce-close');
  if(closeBtn){
    closeBtn.addEventListener('click', function(){
      document.getElementById('announce-bar').hidden = true;
    });
  }

  var textarea = document.getElementById('trial-text');
  var paneText = document.getElementById('pane-text');
  var paneFile = document.getElementById('pane-file');
  var langGroup = document.getElementById('lang-group');
  var submitBtn = document.getElementById('btn-submit');
  var dzReport = document.getElementById('dz-report');
  var dzDocx = document.getElementById('dz-docx');
  var dzReportState = document.getElementById('dz-report-state');
  var dzDocxState = document.getElementById('dz-docx-state');

  function syncUI(){
    document.querySelectorAll('[data-top]').forEach(function(b){
      b.setAttribute('aria-selected', b.getAttribute('data-top') === topMode ? 'true' : 'false');
    });
    document.querySelectorAll('[data-sub]').forEach(function(b){
      b.setAttribute('aria-selected', b.getAttribute('data-sub') === subMode ? 'true' : 'false');
    });
    paneText.hidden = subMode !== 'text';
    paneFile.hidden = subMode !== 'file';
    langGroup.hidden = topMode !== 'deai';
    submitBtn.textContent = topMode === 'detect' ? '开始检测' : '开始降AI';
    var hasVal = subMode === 'text' ? textarea.value.trim().length > 0 : Boolean(docxFileName);
    submitBtn.disabled = !hasVal;
  }

  document.querySelectorAll('[data-top]').forEach(function(b){
    b.addEventListener('click', function(){ topMode = b.getAttribute('data-top'); syncUI(); });
  });
  document.querySelectorAll('[data-sub]').forEach(function(b){
    b.addEventListener('click', function(){ subMode = b.getAttribute('data-sub'); syncUI(); });
  });
  document.querySelectorAll('[data-lang]').forEach(function(b){
    b.addEventListener('click', function(){
      lang = b.getAttribute('data-lang');
      document.querySelectorAll('[data-lang]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });
  document.querySelectorAll('[data-plat]').forEach(function(b){
    b.addEventListener('click', function(){
      plat = b.getAttribute('data-plat');
      document.querySelectorAll('[data-plat]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });

  textarea.addEventListener('input', syncUI);

  function bindDrop(el, kind){
    el.addEventListener('dragover', function(e){ e.preventDefault(); el.classList.add('is-drag'); });
    el.addEventListener('dragleave', function(){ el.classList.remove('is-drag'); });
    el.addEventListener('drop', function(e){
      e.preventDefault(); el.classList.remove('is-drag');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if(!f) return;
      if(kind === 'report'){
        if(!f.name.toLowerCase().endsWith('.pdf')){ showToast('检测报告仅支持 PDF 文件', false); return; }
        reportFileName = f.name; dzReportState.textContent = f.name;
      } else {
        if(!f.name.toLowerCase().endsWith('.docx')){ showToast('原文仅支持 .docx 文件', false); return; }
        if(f.size > 10 * 1024 * 1024){ showToast('文件超过 10MB 限制', false); return; }
        docxFileName = f.name; dzDocxState.textContent = f.name;
      }
      syncUI();
    });
    el.addEventListener('click', function(){ showToast('请登录后使用', true); });
  }
  bindDrop(dzReport, 'report');
  bindDrop(dzDocx, 'docx');

  document.getElementById('btn-clear').addEventListener('click', function(){
    if(subMode === 'text'){ textarea.value = ''; }
    else { reportFileName = ''; docxFileName = ''; dzReportState.textContent = '未选择'; dzDocxState.textContent = '未选择'; }
    syncUI();
  });
  document.getElementById('btn-upload').addEventListener('click', function(){
    subMode = 'file'; syncUI();
  });
  submitBtn.addEventListener('click', function(){
    showToast('请登录后使用', true);
  });

  document.querySelectorAll('[data-soon]').forEach(function(b){
    b.addEventListener('click', function(){ showToast(b.getAttribute('data-soon') + ' 即将开放', false); });
  });

  document.querySelectorAll('.faq-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      var panel = btn.nextElementSibling;
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      btn.querySelector('span:last-child').textContent = open ? '+' : '−';
      panel.hidden = open;
    });
  });

  syncUI();
})();