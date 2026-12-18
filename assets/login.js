(function () {
  'use strict';
  var tabs = document.querySelectorAll('[data-tab]');
  var panels = {
    password: document.getElementById('panel-password'),
    code: document.getElementById('panel-code'),
    apply: document.getElementById('panel-apply')
  };
  var feedback = document.getElementById('login-feedback');
  var heading = document.getElementById('page-login-heading');
  var sub = document.getElementById('page-login-sub');
  var pwPass = document.getElementById('pw-pass');
  var pwEye = document.getElementById('pw-eye');
  var sendCodeBtn = document.getElementById('send-code-btn');
  var demoBtn = document.getElementById('demo-login-btn');
  var copyBtn = document.getElementById('copy-email-btn');
  var timer = 0;

  function showMsg(msg, ok) {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.className = 'feedback ' + (ok ? 'is-ok' : 'is-warn');
    feedback.hidden = false;
  }

  function syncExistingSession() {
    var user = '';
    try { user = sessionStorage.getItem('wenyu_demo_user') || ''; } catch (e) { user = ''; }
    if (user && heading && sub) {
      heading.textContent = '已登录：' + user;
      sub.textContent = '当前会话处于演示登录状态，可返回首页浏览完整工作台';
    }
  }
  syncExistingSession();

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var key = t.getAttribute('data-tab') || 'password';
      tabs.forEach(function (b) { b.setAttribute('aria-selected', b === t ? 'true' : 'false'); });
      Object.keys(panels).forEach(function (k) {
        if (panels[k]) panels[k].hidden = k !== key;
      });
      if (feedback) feedback.hidden = true;
    });
  });

  if (pwEye && pwPass) {
    pwEye.addEventListener('click', function () {
      var isPw = pwPass.type === 'password';
      pwPass.type = isPw ? 'text' : 'password';
      pwEye.textContent = isPw ? '隐藏' : '显示';
    });
  }

  if (sendCodeBtn) {
    sendCodeBtn.addEventListener('click', function () {
      var email = (document.getElementById('code-email').value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMsg('请先填写有效的接收邮箱地址。', false);
        return;
      }
      if (timer) clearInterval(timer);
      var sec = 60;
      sendCodeBtn.disabled = true;
      sendCodeBtn.textContent = sec + 's 后重发';
      showMsg('演示验证码：682419（静态页面本地流程预览，不发送外部邮件）。', true);
      timer = setInterval(function () {
        sec -= 1;
        if (sec <= 0) {
          clearInterval(timer);
          timer = 0;
          sendCodeBtn.disabled = false;
          sendCodeBtn.textContent = '获取验证码';
        } else {
          sendCodeBtn.textContent = sec + 's 后重发';
        }
      }, 1000);
    });
  }

  if (panels.password) {
    panels.password.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = (document.getElementById('pw-email').value || '').trim();
      var pw = document.getElementById('pw-pass').value || '';
      var agree = document.getElementById('pw-agree').checked;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showMsg('请输入正确的邮箱格式。', false); return; }
      if (pw.length < 6) { showMsg('密码长度需不少于 6 位。', false); return; }
      if (!agree) { showMsg('请先勾选同意服务协议与隐私说明。', false); return; }
      showMsg('正式账号请点击上方「前往正式工作台登录 →」进入 beta.wenyutext.site 登录；尚未开通账号请发邮件至 1502697204@qq.com。', false);
    });
  }

  if (panels.code) {
    panels.code.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = (document.getElementById('code-email').value || '').trim();
      var code = (document.getElementById('code-val').value || '').trim();
      var agree = document.getElementById('code-agree').checked;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showMsg('请输入正确的邮箱格式。', false); return; }
      if (!/^\d{6}$/.test(code)) { showMsg('请输入 6 位数字验证码。', false); return; }
      if (!agree) { showMsg('请先勾选同意服务协议与隐私说明。', false); return; }
      showMsg('正式账号请点击上方「前往正式工作台登录 →」进入 beta.wenyutext.site 登录；尚未开通账号请发邮件至 1502697204@qq.com。', false);
    });
  }

  if (demoBtn) {
    demoBtn.addEventListener('click', function () {
      try { sessionStorage.setItem('wenyu_demo_user', '演示账号'); } catch (e) {}
      syncExistingSession();
      showMsg('已登录为「演示账号」，点击右侧「返回首页查看已登录态 →」即可同步顶部导航状态。', true);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = '1502697204@qq.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          showMsg('已复制联系邮箱：1502697204@qq.com', true);
        }).catch(function () {
          showMsg('联系邮箱：1502697204@qq.com', true);
        });
      } else {
        showMsg('联系邮箱：1502697204@qq.com', true);
      }
    });
  }
  var pageWxBtn = document.getElementById('page-wx-btn');
  if (pageWxBtn) {
    pageWxBtn.addEventListener('click', function () {
      showMsg('微信扫码登录已接入工作台后端 OAuth 接口；域名已完成 ICP 备案，待微信开放平台主体资质核验后跳转扫码，当前可先点击「演示账号一键体验」。', false);
    });
  }
})();