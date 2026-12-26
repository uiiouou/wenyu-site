(function(){
  'use strict';
  var qEl=document.getElementById('q'), pEl=document.getElementById('prov'), cntEl=document.getElementById('cnt');
  var rows=Array.prototype.slice.call(document.querySelectorAll('#tb tr'));
  var curLv='';
  function filter(){
    var q=(qEl.value||'').trim().toLowerCase(), pv=pEl.value, n=0;
    for(var i=0;i<rows.length;i++){
      var r=rows[i];
      var ok=(!pv||r.dataset.prov===pv)&&(!curLv||r.dataset.lv.indexOf(curLv)>=0)&&(!q||r.dataset.q.indexOf(q)>=0);
      if(ok){r.classList.remove('is-hidden');n++;}else{r.classList.add('is-hidden');}
    }
    cntEl.textContent='共 '+rows.length+' 条 · 当前显示 '+n+' 条';
  }
  qEl.addEventListener('input',filter);
  pEl.addEventListener('change',filter);
  document.querySelectorAll('#lvs [data-lv]').forEach(function(b){
    b.addEventListener('click',function(){
      curLv=b.dataset.lv;
      document.querySelectorAll('#lvs [data-lv]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
      filter();
    });
  });
})();