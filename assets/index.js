(function(){
  'use strict';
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
})();