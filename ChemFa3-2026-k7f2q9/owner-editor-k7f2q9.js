/* OWNER CODE PICKER — click any element, edit its text/HTML, save locally or to the edit layer. */
(function(){
  'use strict';
  try{ if(sessionStorage.getItem('cb.own')!=='1') return; }catch(e){ return; }

  var CLOUD='https://yhegmrpzblolbhmnqdch.supabase.co';
  var PUB='sb_publishable_OUg15CxMSFxbwrK3_IKFNA_JdNOZ8UJ';
  var TOK='cbbuild-9f3a7e21';
  var KEY='cb.editor.v1';
  var $=function(s){ return document.querySelector(s); };
  var edits=[], sel=null, selPath='', mode='text', baseHtml='', baseText='';
  var picking=false;

  try{
    var raw=localStorage.getItem(KEY);
    var pack=raw?JSON.parse(raw):null;
    if(pack&&Array.isArray(pack.edits)) edits=pack.edits;
  }catch(e){}

  var css=[
    '#cbEditDock{position:fixed;right:10px;bottom:calc(54px + env(safe-area-inset-bottom,0px));z-index:9993;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;cursor:pointer;background:rgba(4,14,20,.94);border:1px solid #1d4a5a;color:#ffd38a;font:16px/1 ui-monospace,Consolas,monospace;box-shadow:0 6px 20px rgba(0,0,0,.5)}',
    '#cbEditDock.on{border-color:#ffcf6b;color:#fff0bd;box-shadow:0 0 0 2px rgba(255,207,107,.2)}',
    '#cbEditPanel{position:fixed;right:10px;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:9994;width:min(420px,94vw);max-height:min(72vh,640px);display:none;flex-direction:column;background:#050b10;border:1px solid #2a4b58;box-shadow:-20px 20px 60px rgba(0,0,0,.62);border-radius:10px;overflow:hidden;color:#b7e6f2;font:12px/1.55 ui-monospace,Consolas,monospace}',
    '#cbEditPanel.on{display:flex}',
    '#cbEditPanel .ceH{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #17333e;background:#071218}',
    '#cbEditPanel .ceH b{font-size:12px;letter-spacing:1.5px;color:#ffd38a}',
    '#cbEditPanel .ceH span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#6b99a6;font-size:10.5px}',
    '#cbEditPanel .ceH button{border:0;background:transparent;color:#8fc2d0;font:16px/1 monospace;cursor:pointer}',
    '#cbEditPanel .ceTabs{display:flex;gap:6px;padding:8px 10px 0;background:#071218}',
    '#cbEditPanel .ceTabs button{height:28px;padding:0 10px;border:1px solid #1d4a5a;border-radius:6px;background:#050d12;color:#7fa9b6;font:11px monospace;cursor:pointer}',
    '#cbEditPanel .ceTabs button.on{border-color:#d6a94e;color:#ffd38a;background:rgba(214,169,78,.08)}',
    '#cbEditPanel #cbPick{margin-left:auto;color:#9be7ff}',
    '#cbMeta{padding:7px 12px 0;color:#61909d;font-size:10.5px}',
    '#cbArea{box-sizing:border-box;width:calc(100% - 20px);margin:8px 10px;min-height:150px;flex:1;resize:vertical;background:#02080c;border:1px solid #1d4a5a;border-radius:7px;color:#cfe9ef;padding:8px;font:11px/1.5 ui-monospace,Consolas,monospace;outline:none}',
    '#cbArea:focus{border-color:#d6a94e}',
    '#cbEditPanel .ceBtns{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 8px}',
    '#cbEditPanel .ceBtns button{height:28px;padding:0 9px;border:1px solid #1d4a5a;border-radius:6px;background:#071218;color:#9fcbd5;font:11px monospace;cursor:pointer}',
    '#cbEditPanel .ceBtns button.pri{border-color:#3d8fa5;color:#cfefff;background:rgba(35,160,190,.12)}',
    '#cbEditPanel .ceBtns button.warn{border-color:#6b3b3b;color:#ffb0a0}',
    '#cbMsg{padding:0 12px 10px;color:#75a7b2;font-size:10.5px;min-height:15px}',
    '.cbSelOutline{outline:2px solid #ffcf6b !important;outline-offset:2px !important}'
  ].join('\n');

  document.body.insertAdjacentHTML('beforeend',
    '<style>'+css+'</style>'+
    '<div id="cbEditDock" title="点选改代码">✎</div>'+
    '<div id="cbEditPanel">'+
      '<div class="ceH"><b>CODE PICKER</b><span id="cbPath">点右上✎，再点页面里的文字或框</span><button id="cbClose" title="收起">×</button></div>'+
      '<div class="ceTabs"><button type="button" data-m="text" class="on">文字</button><button type="button" data-m="code">代码</button><button type="button" id="cbPick">重新拾取</button></div>'+
      '<div id="cbMeta"></div>'+
      '<textarea id="cbArea" spellcheck="false" placeholder="选中后这里显示对应代码"></textarea>'+
      '<div class="ceBtns"><button type="button" id="cbApply" class="pri">应用</button><button type="button" id="cbSave">存本机</button><button type="button" id="cbUpload">上传</button><button type="button" id="cbExport">导出整页</button><button type="button" id="cbUndo" class="warn">还原</button></div>'+
      '<div id="cbMsg"></div>'+
    '</div>'
  );

  var dock=$('#cbEditDock'), panel=$('#cbEditPanel'), pathEl=$('#cbPath'), meta=$('#cbMeta'), area=$('#cbArea'), msg=$('#cbMsg');

  function setMsg(t,bad){
    msg.textContent=t||'';
    msg.style.color=bad?'#ff9b8a':'#75a7b2';
  }

  function pathOf(el){
    if(!el||el.nodeType!==1) return '';
    if(el===document.body) return 'body';
    var simple=function(x){ return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(x); };
    var seg=[], cur=el;
    while(cur&&cur.nodeType===1&&cur!==document.body){
      if(cur.id&&simple(cur.id)){ seg.unshift('#'+cur.id); } else {
      var tag=cur.tagName.toLowerCase();
      var i=1, sib=cur;
      while((sib=sib.previousElementSibling)){ if(sib.tagName===cur.tagName) i++; }
      seg.unshift(tag+':nth-of-type('+i+')');
      }
      cur=cur.parentElement;
    }
    return 'body > '+seg.join(' > ');
  }

  function unhighlight(){
    if(sel){ try{ sel.classList.remove('cbSelOutline'); }catch(e){} }
  }
  function highlight(el){ try{ el.classList.add('cbSelOutline'); }catch(e){} }

  function setMode(m){
    if(mode===m) return;
    mode=m;
    document.querySelectorAll('#cbEditPanel .ceTabs [data-m]').forEach(function(b){ b.classList.toggle('on',b.dataset.m===m); });
    if(sel){
      area.value=(m==='text')?baseText:baseHtml;
      meta.textContent=(m==='text'?'文字节点':'HTML 片段')+' · '+(sel.tagName||'').toLowerCase()+' · '+selPath;
    }
  }

  function selectEl(el){
    if(!el||el.nodeType!==1||el===document.body||el===document.documentElement) return;
    if(el.closest&&el.closest('#cbEditPanel,#cbEditDock,#ownPanel,#ownGate,#ownDock')) return;
    unhighlight();
    sel=el; selPath=pathOf(el); baseHtml=el.outerHTML; baseText=el.textContent;
    highlight(el);
    pathEl.textContent=selPath;
    meta.textContent=(mode==='text'?'文字节点':'HTML 片段')+' · '+el.tagName.toLowerCase()+' · '+(el.children.length?'含 '+el.children.length+' 个子标签':'无子标签');
    area.value=(mode==='text')?baseText:baseHtml;
    panel.classList.add('on');
    setMsg('已选中，改完点「应用」；文字模式不会动子标签以外的东西。');
    area.focus();
  }

  function setPicking(v){
    picking=!!v;
    dock.classList.toggle('on',picking);
    if(picking){
      panel.classList.add('on');
      setMsg('拾取中：点页面上任意文字、按钮或框。Esc 取消。');
      pathEl.textContent='等待点选…';
    }else{
      setMsg('拾取已关闭。');
    }
  }

  dock.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); setPicking(!picking); });
  $('#cbClose').onclick=function(){ setPicking(false); panel.classList.remove('on'); };
  $('#cbPick').onclick=function(){ setPicking(true); };
  document.addEventListener('click',function(e){
    if(!picking) return;
    if(e.target.closest&&e.target.closest('#cbEditPanel,#cbEditDock,#ownPanel,#ownGate,#ownDock')) return;
    e.preventDefault(); e.stopPropagation();
    selectEl(e.target);
    setPicking(false);
    setMsg('已选中，改完点「应用」；文字模式不会动子标签以外的东西。');
  },true);
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){ setPicking(false); panel.classList.remove('on'); }
  });
  document.querySelectorAll('#cbEditPanel .ceTabs [data-m]').forEach(function(b){
    b.onclick=function(){ setMode(b.dataset.m); };
  });

  function findEl(path){
    try{ return document.querySelector(path) || document.querySelector(String(path).replace(/^body > /,'')); }
    catch(e){ return null; }
  }

  function applyPatch(p, quiet){
    var el=findEl(p.p);
    if(!el) return false;
    try{
      if(p.m==='text'){
        el.textContent=p.v;
      }else{
        var tpl=document.createElement('template');
        tpl.innerHTML=String(p.v||'').trim();
        if(!tpl.content.childNodes.length) throw new Error('空代码');
        el.replaceWith(tpl.content);
      }
      return true;
    }catch(e){
      if(!quiet) setMsg('应用失败：'+e.message,true);
      return false;
    }
  }

  function saveLocal(){
    try{
      localStorage.setItem(KEY,JSON.stringify({ts:Date.now(),edits:edits}));
      return true;
    }catch(e){ setMsg('本机存不下：'+e.message,true); return false; }
  }

  function upsert(p){
    edits=edits.filter(function(x){ return x.p!==p.p; });
    edits.push(p);
    saveLocal();
  }

  function applyCurrent(remember){
    if(!sel){ setMsg('先点一下页面里的文字或框',true); return; }
    var v=area.value;
    try{
      if(mode==='text'){
        if(sel.children.length&&!confirm('这个框里有子标签，改文字会清掉它们。继续？')) return;
        sel.textContent=v;
      }else{
        var tpl=document.createElement('template');
        tpl.innerHTML=v.trim();
        if(!tpl.content.childNodes.length) throw new Error('代码为空');
        sel.replaceWith(tpl.content);
        sel=findEl(selPath);
      }
      if(remember){ upsert({p:selPath,m:mode,v:v,t:Date.now()}); }
      baseHtml=sel?sel.outerHTML:''; baseText=sel?sel.textContent:'';
      highlight(sel);
      setMsg(remember?'已应用，并记到本机'+(edits.length?'（'+edits.length+' 条）':''):'已应用（还没保存）');
    }catch(e){ setMsg('应用失败：'+e.message,true); }
  }

  $('#cbApply').onclick=function(){ applyCurrent(true); };
  $('#cbSave').onclick=function(){
    if(!sel){ setMsg('先选中一个位置',true); return; }
    if(!area.value){ setMsg('内容为空，没保存',true); return; }
    upsert({p:selPath,m:mode,v:area.value,t:Date.now()});
    setMsg('已存本机，共 '+edits.length+' 条；刷新后自动套用。');
  };
  $('#cbUndo').onclick=function(){
    if(!sel){ setMsg('先选中一个位置',true); return; }
    try{
      if(mode==='text') sel.textContent=baseText;
      else{
        var tpl=document.createElement('template'); tpl.innerHTML=baseHtml.trim();
        if(tpl.content.childNodes.length) sel.replaceWith(tpl.content);
      }
      edits=edits.filter(function(x){ return x.p!==selPath; });
      saveLocal();
      sel=findEl(selPath);
      baseHtml=sel?sel.outerHTML:''; baseText=sel?sel.textContent:'';
      highlight(sel);
      area.value=(mode==='text')?baseText:baseHtml;
      setMsg('已还原这个位置，并移出本机编辑层。');
    }catch(e){ setMsg('还原失败：'+e.message,true); }
  };

  $('#cbExport').onclick=function(){
    try{
      var html='<!DOCTYPE html>\n'+document.documentElement.outerHTML;
      var blob=new Blob([html],{type:'text/html;charset=utf-8'});
      var a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='chem-bench-owner-edited.html';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); },500);
      setMsg('已导出整页；这个文件就是当前改动后的完整站。');
    }catch(e){ setMsg('导出失败：'+e.message,true); }
  };

  $('#cbUpload').onclick=async function(){
    if(!edits.length){ setMsg('本机还没有编辑记录，先点「应用」或「存本机」',true); return; }
    setMsg('正在上传编辑层…');
    try{
      var r=await fetch(CLOUD+'/rest/v1/builds',{
        method:'POST',
        headers:{'apikey':PUB,'Authorization':'Bearer '+PUB,'Content-Type':'application/json','Prefer':'return=minimal'},
        body:JSON.stringify({token:TOK,ver:'owner-edit',body:JSON.stringify({ts:Date.now(),edits:edits})})
      });
      if(!r.ok) throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,80));
      setMsg('已上传到云端编辑层，共 '+edits.length+' 条；下次打开主人页会自动套用。');
    }catch(e){ setMsg('上传失败：'+e.message,true); }
  };

  async function loadRemote(){
    try{
      var r=await fetch(CLOUD+'/rest/v1/builds?ver=eq.owner-edit&select=body&order=id.desc&limit=1',{
        headers:{'apikey':PUB,'Authorization':'Bearer '+PUB}
      });
      if(!r.ok) return;
      var rows=await r.json();
      if(!rows.length||!rows[0].body) return;
      var pack=JSON.parse(rows[0].body);
      if(!pack||!Array.isArray(pack.edits)||!pack.edits.length) return;
      var localTs=0; try{ localTs=+(JSON.parse(localStorage.getItem(KEY)||'{}').ts||0); }catch(e){}
      if((pack.ts||0)<localTs) return;
      edits=pack.edits;
      saveLocal();
      edits.forEach(function(p){ applyPatch(p,true); });
      setMsg('已从云端套用 '+edits.length+' 条编辑。');
    }catch(e){}
  }

  function boot(){
    edits.forEach(function(p){ applyPatch(p,true); });
    loadRemote();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else setTimeout(boot,80);
})();
