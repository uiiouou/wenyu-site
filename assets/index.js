(function () {
  'use strict';
  var toastEl = document.getElementById('toast-top');
  var toastTimer = null;
  document.querySelectorAll('[data-soon]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!toastEl) return;
      toastEl.textContent = b.getAttribute('data-soon') + ' 即将开放';
      toastEl.hidden = false;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3500);
    });
  });
  var bar = document.getElementById('announce-bar');
  var closeBtn = document.getElementById('announce-close');
  if (bar && closeBtn) {
    closeBtn.addEventListener('click', function () {
      bar.hidden = true;
    });
  }

  var faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(function (item) {
    var btn = item.querySelector('.faq-btn');
    var panel = item.querySelector('.faq-panel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var nextOpen = btn.getAttribute('aria-expanded') !== 'true';
      faqItems.forEach(function (other) {
        var b = other.querySelector('.faq-btn');
        var p = other.querySelector('.faq-panel');
        if (b && p) {
          b.setAttribute('aria-expanded', 'false');
          p.hidden = true;
        }
        other.classList.remove('is-open');
      });
      if (nextOpen) {
        btn.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        item.classList.add('is-open');
      }
    });
  });

  var copyQqBtn = document.getElementById('copy-qq-btn');
  var copyQqTip = document.getElementById('copy-qq-tip');
  if (copyQqBtn) {
    copyQqBtn.addEventListener('click', function () {
      var qq = '1502697204';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(qq).then(function () {
          if (copyQqTip) copyQqTip.textContent = '已复制（添加请备注「文语」）';
        }).catch(function () {
          if (copyQqTip) copyQqTip.textContent = qq;
        });
      } else if (copyQqTip) {
        copyQqTip.textContent = qq;
      }
    });
  }

  var copyBtn = document.getElementById('copy-email-btn');
  var copyTip = document.getElementById('copy-tip');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = '1502697204@qq.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          if (copyTip) copyTip.textContent = '已复制';
        }).catch(function () {
          if (copyTip) copyTip.textContent = email;
        });
      } else if (copyTip) {
        copyTip.textContent = email;
      }
    });
  }
})();