'use strict';
// Static LMS fixture. A later snapshot may remove a role or an action.
// Only the role editor changes the simulated LMS permissions.
const tenant={id:'skillaz-demo-01',name:'Skillaz Демо'};
const storageKey='skillaz.mcp.simple.v3.'+tenant.id;
const defaultRole='employee';
const roleMap=new Map(roles.map(r=>[r.id,r]));
const toolMap=new Map(tools.map(t=>[t.id,t]));
function dayLabel(timestamp){return new Date(timestamp).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})}
function connection(agent,days=30,name='',used=true){
 const now=Date.now(),end=new Date(now);end.setDate(end.getDate()+days);
 return {agent,name:name||agent+' · '+dayLabel(now),expires:end.getTime(),used:used?now:0,revoked:false}
}
const active=entry=>!entry.revoked&&entry.expires>Date.now();
const defaults=()=>Object.fromEntries(roles.map(r=>[r.id,{
 profile:!['intern','contractor'].includes(r.id),manage:r.id==='admin',removed:[],off:[],apps:r.id==='employee'?[connection('OpenCode')]:[],connectionsVersion:1
}]));
function effective(ids,excluded){
 const set=new Set(ids.filter(id=>toolMap.has(id)&&!excluded.includes(id)));
 let n;
 do{
  n=set.size;
  for(const id of set)if(toolMap.get(id).requires.some(k=>!set.has(k)))set.delete(id);
 }while(set.size!==n);
 return tools.filter(t=>set.has(t.id))
}
function catalog(id,settings){
 const row=settings[id],r=roleMap.get(id);
 return row&&r?effective(r.rights,row.removed):[]
}
function loadSettings(raw){
 const data=defaults();
 if(!raw)return data;
 for(const {id,rights} of roles){
  const value=raw[id];
  if(!value)continue;
  const row=data[id];
  row.profile=value.profile===true;
  row.manage=id==='admin'&&value.manage===true;
  row.removed=rights.filter(key=>Array.isArray(value.removed)&&value.removed.includes(key));
  row.off=catalog(id,data).map(t=>t.id).filter(k=>Array.isArray(value.off)&&value.off.includes(k));
  const previous=Array.isArray(value.apps)?value.apps:[];
  if(!row.profile)row.apps=[];
  else if(value.connectionsVersion===1)row.apps=previous.filter(x=>x&&agentList.includes(x.agent)&&typeof x.name==='string'&&Number.isFinite(x.expires)&&x.expires>0&&x.expires<8640000000000000&&typeof x.revoked==='boolean');
  else if(previous.length)row.apps=agentList.filter(app=>previous.includes(app)).map(app=>connection(app));
 }
 return data;
}
function profileTools(id,settings){
 return settings[id]?.profile?effective(catalog(id,settings).map(t=>t.id),settings[id].off):[]
}
function connectionTools(id,app,settings){
 return settings[id]?.apps.some(x=>x.agent===app&&active(x))?profileTools(id,settings):[];
}
function saveRights(id,draft,settings){
 const row=settings[id];
 row.profile=draft.profile;
 row.manage=id==='admin'&&draft.manage;
 row.removed=roleMap.get(id).rights.filter(k=>draft.removed.includes(k));
 row.off=catalog(id,settings).map(t=>t.id).filter(k=>row.off.includes(k));
 if(!row.profile)row.apps=[];
}
function saveTools(id,off,settings){
 if(!settings.admin?.manage||!roleMap.has(id))return false;
 const scope=catalog(id,settings).map(t=>t.id);
 const on=new Set(effective(scope,off).map(t=>t.id));
 settings[id].off=scope.filter(k=>!on.has(k));
 return true
}
function changeTool(scope,key,enable,off){
 if(!scope.includes(key))return off;
 const disabled=new Set(off);
 function turnOn(k){
  if(!scope.includes(k)||!disabled.has(k))return;
  disabled.delete(k);
  toolMap.get(k).requires.forEach(turnOn)
 }
 if(enable)turnOn(key);else disabled.add(key);
 const on=new Set(effective(scope,[...disabled]).map(t=>t.id));
 return scope.filter(k=>!on.has(k))
}
function readStored(){
 try{
  const raw=JSON.parse(localStorage.getItem(storageKey));
  const state=loadSettings(raw);
  // Fix the sample connection date once so it can expire across reloads.
  if(!raw?.employee?.connectionsVersion&&state.employee)try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}
  return state
 }catch{return defaults()}
}

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ico=name=>'<i aria-hidden="true" class="i i-'+name+'"></i>';
const pill=(v,c='')=>'<span class="pill '+c+'">'+v+'</span>';
const btn=(label,action,cls='btn',attr='')=>'<button type="button" class="'+cls+'" data-act="'+action+'" '+attr+'>'+label+'</button>';
const sw=(label,action,on,disabled=false)=>btn('',action,'toggle','role="switch" aria-label="'+esc(label)+'" aria-checked="'+on+'" '+(disabled?'disabled':''));
const jump=(label,to,cls='link')=>btn(label,'go:'+to,cls);
const norm=s=>s.toLowerCase().trim().replaceAll('ё','е');
const matches=(q,s)=>norm(q).split(/\s+/).every(w=>norm(s).includes(w));
const search=(id,placeholder,value='')=>'<label class="search">'+ico('search')+'<input autocomplete="off" type="search" id="'+id+'" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>';
const empty=(title,text)=>'<div class="empty"><h3>'+title+'</h3><p>'+text+'</p></div>';
const freshFilter=()=>({q:'',op:[],status:[],module:[],keys:[]});
let saved=readStored(),role=defaultRole,route='tools',draft,filter=freshFilter(),folded=new Set(),showCodes=false;
let rightsTab='pages',filtersExpanded=false,missingRole=false;
let tour=null;
try{const last=sessionStorage.getItem(storageKey+'.role')||localStorage.getItem(storageKey+'.role');
 if(roleMap.has(last))role=last;else if(last)missingRole=true}catch{}
const currentRole=()=>roleMap.get(role);
const data=()=>saved[role];
function changed(){
 if(route==='roles')return draft.profile!==data().profile||draft.manage!==data().manage||String(draft.removed)!==String(data().removed);
 return route==='tools'&&saved.admin?.manage&&JSON.stringify(draft.off)!==JSON.stringify(data().off)
}
function resetDraft(){
 draft=structuredClone(data());filtersExpanded=false;filter=freshFilter();folded.clear();
 resetWizard();showHistory=false;
}
const demoModes=()=>'<div class="viewmodes" role="group" aria-label="Режим просмотра демо">'+
 ['Я администратор','Я сотрудник'].map((t,i)=>{
  const selected=(route==='connect')===!!i;
  return btn(t,'go:'+(i?'connect':'tools'),selected?'currentmode':'','aria-pressed="'+selected+'" '+(selected?'disabled':''))
 }).join('')+'</div>';
function topBar(self){
 return '<header id="head">'+btn(ico('list'),'menu','ic mobile','aria-label="Меню"')+'<span class="workspace">'+(self?'Портал':'Настройки платформы')+'</span>'+
 '<span class="grow"></span>'+jump('Смотреть демо','demo','plain demo-start')+
 '<a class="help" href="./guide/" target="_blank" rel="noopener">'+ico('question')+'Гайд</a><span class="demo">Режим просмотра</span>'+demoModes()+'</header>'
}
function roleChoices(q=''){
 return roles.filter(r=>matches(q,r.name)).map(r=>btn('<span>'+esc(r.name)+'<small>Инструменты LMS · '+catalog(r.id,saved).length+'</small></span>'+(role===r.id?ico('ok'):''),'pick:'+r.id,'choice','aria-pressed="'+(role===r.id)+'"')).join('')||empty('Роль не найдена','Измените запрос.')
}
function adminRail(){
 return '<aside id="rail" aria-label="Навигация"><div class="brand"></div><div class="navlist">'+
 '<div class="rail-section">Моя компания</div>'+jump(ico('company')+'Ролевая модель','roles','navrow '+(route==='roles'?'active':''))+
 (saved.admin?.manage?'<div class="rail-section">Настройки</div>'+jump(ico('settings')+'Инструменты MCP','tools','navrow '+(route==='tools'?'active':'')):'')+
 '</div><div class="railend"><a class="navrow" target="_blank" rel="noopener" href="./guide/">'+ico('question')+'Как подключить ИИ</a></div></aside>'
}
function rolePicker(){
 return '<div class="tenant">Роли из LMS · '+tenant.name+'</div><div class="roleline">'+btn(ico('team')+'<strong>'+esc(currentRole().name)+'</strong>'+ico('chevron'),'choose','btn rolepick','aria-haspopup="dialog"')+
 (route==='tools'?'<span class="muted" id="roleCount"></span><span class="grow"></span>'+jump('Ролевая модель'+ico('chevron'),'roles'):'')+'</div><p class="hint sync">Роли и права обновляются со стенда автоматически.</p>'
}
function rightsView(){
 const isAdmin=role==='admin';
 const row=(heading,desc,action,on,locked=false)=>'<div class="rightrow"><div><h3>'+heading+'</h3><p class="hint">'+desc+'</p></div>'+sw(heading,action,on,locked)+'</div>';
 const tabs='<nav id="tabs">'+['pages','actions'].map((k,i)=>btn(i?'Права на действия':'Доступ к страницам','tab:'+k,'','aria-pressed="'+(rightsTab===k)+'"')).join('')+'</nav>';
 const head='<div class="path">Моя компания / Ролевая модель</div><h1>Управление ролями</h1>'+rolePicker()+tabs;
 if(rightsTab==='actions'){
  const actions=currentRole().rights.map(k=>toolMap.get(k)).filter(Boolean);
  return head+'<section class="permissions"><h2>Настройки системы</h2>'+
 row('Управлять инструментами MCP',isAdmin?'Открывает администратору настройки инструментов для ролей LMS. Личное подключение настраивается отдельно.':'В демо это право доступно только системному администратору. '+btn('Перейти к роли «Администратор»','pick:admin','link'),'manage',draft.manage,!isAdmin)+
 '<details class="actionList"><summary>Действия роли в LMS · '+(actions.length-draft.removed.length)+' из '+actions.length+'</summary><p class="hint">Снятое право исчезнет и из списка инструментов MCP.</p>'+
 actions.map(t=>row(t.name,t.desc,'lms:'+t.id,!draft.removed.includes(t.id))).join('')+'</details></section>'+backTools()
 }
 return head+
 '<section class="permissions"><h2>Мой профиль</h2>'+
 row('Подключать ИИ в профиле',draft.profile?'В профиле доступен раздел «Подключение ИИ». При отключении действующие подключения этой роли перестанут работать.':'Раздел скрыт. Даже по прямой ссылке приложение не получит доступ к инструментам.','profile',draft.profile)+
 '</section>'+backTools()
}
function backTools(){return (saved.admin?.manage?jump(ico('back')+'К инструментам MCP','tools','plain back'):'') 
}
function toolsView(){
 if(!saved.admin?.manage)return '<h1>Настройки платформы</h1>'+empty('Управление MCP недоступно','В разделе «Ролевая модель» выберите «Администратор», откройте «Права на действия» и включите «Управлять инструментами MCP».')+'<div class="center">'+btn('Открыть права администратора','admin-rights','btn primary')+'</div>';

 return '<div class="path">Настройки</div><h1>Инструменты MCP</h1>'+
 '<p class="intro">Отключите инструменты, которыми ИИ не должен пользоваться от имени этой роли.</p>'+
 rolePicker()+
 (!data().profile?'<div class="note warm">'+ico('lock')+'<div>Подключение ИИ скрыто в профиле этой роли. '+jump('Открыть ролевую модель','roles')+'</div></div>':'')+
 filterToolbar()+'<div id="results"></div>'
}
function renderResults(){
 if(!$('results'))return;
 const full=catalog(role,saved);
 if(!full.length){
  $('roleCount').textContent='Нет инструментов';
  $('results').innerHTML=empty('У роли нет доступных инструментов','Проверьте права на действия в ролевой модели.');
  return
 }
 const on=t=>!draft.off.includes(t.id);
 const list=full.filter(t=>accepts('module',t.module)&&accepts('op',t.write?'write':'read')&&accepts('status',on(t)?'on':'off')&&matches(filter.q,[t.id,t.name,t.group,t.desc].join(' ')));
 const mods=modules.filter(m=>list.some(t=>t.module===m.id));
 const expanded=mods.every(m=>!folded.has(m.id));
 $('roleCount').textContent='Включено '+full.filter(on).length+' из '+full.length;
 $('results').innerHTML='<div class="summary"><span role="status">Найдено · '+list.length+'</span>'+
 (filter.q||appliedCount(filter)?btn(filter.q?(appliedCount(filter)?'Сбросить всё':'Очистить поиск'):'Сбросить фильтры','reset','link'):'')+'<span class="grow"></span>'+
 (draft.off.length?btn('Включить все для роли','restore','link'):'')+
 (mods.length>1?btn(expanded?'Свернуть все':'Развернуть все',expanded?'fold':'expand','link'):'')+'</div>'+
 (mods.map(m=>{
  const rows=list.filter(t=>t.module===m.id),open=!folded.has(m.id);
  let group='';
  return '<section class="module"><div class="modhead">'+btn(ico(m.icon)+'<b>'+m.name+'</b><span class="muted">'+rows.filter(on).length+' из '+rows.length+'</span><span class="grow"></span>'+ico('chevron'),'module:'+m.id,'','aria-expanded="'+open+'"')+'</div>'+
   (open?rows.map(t=>{
    let label=group===t.group?'':'<div class="subgroup">'+t.group+'</div>';group=t.group;
    return label+'<div class="tool"><div class="toolinfo"><div class="toolname">'+t.name+'</div><div class="desc">'+t.desc+'</div>'+(showCodes?'<code>'+t.id+'</code>':'')+'</div>'+
    pill(t.write?'Запись':'Чтение',t.write?'warm':'')+sw(t.name,'toggle:'+t.id,on(t))+'</div>'
   }).join(''):'')+'</section>'
 }).join('')||empty('Инструменты не найдены','Измените запрос или сбросьте фильтры.'))
}
function renderBottom(){
 if(!$('bottom'))return;
 $('bottom').hidden=!changed();
 $('bottom').innerHTML='<span class="footnote">Изменения для роли «'+currentRole().name+'»</span><span class="grow"></span>'+btn('Отменить','cancel')+btn('Сохранить','save','btn primary')
}
function render(keep=false){
 const detailsOpen=keep&&document.querySelector('.actionList')?.open;
 const pos=keep?$('page')?.scrollTop||0:0;
 const prior=keep?document.activeElement?.dataset.act:null;
 const self=route==='connect';
 document.title=(self?(data().profile?(wizard.step?'Новое подключение':'Подключение агентов'):'Мой профиль'):route==='roles'?'Управление ролями':'Инструменты MCP')+' · Skillaz LMS';
 $('screen').innerHTML=self?profileView():adminRail()+'<div id="space">'+topBar(false)+'<main id="panel"><div id="page" tabindex="-1">'+(route==='roles'?rightsView():toolsView())+'</div><div id="bottom"></div></main></div>';
 if(detailsOpen&&document.querySelector('.actionList'))document.querySelector('.actionList').open=true;
 renderResults();renderBottom();
 $('page').scrollTop=pos;
 const target=prior&&[...$('screen').querySelectorAll('[data-act]')].find(x=>x.dataset.act===prior);
 (target||$('page')).focus({preventScroll:true})
}

// Skillgrid multiple filters. Keep the tool draft independent from UI conditions.
const dimensions={module:'Раздел',op:'Операция',status:'Состояние'};
const appliedCount=f=>Object.keys(dimensions).filter(k=>f[k].length).length;
const accepts=(k,v)=>!filter[k].length||filter[k].includes(v);
function valuesFor(k){
 if(k==='op')return [['read','Чтение'],['write','Запись']];
 if(k==='status')return [['on','Включены'],['off','Отключены']];
 const scope=new Set(catalog(role,saved).map(t=>t.module));
 return modules.filter(m=>scope.has(m.id)).map(m=>[m.id,m.name])
}
function selectedLabel(f,k){
 const first=valuesFor(k).find(([v])=>v===f[k][0]);
 return first?'<span class="f-first">'+esc(first[1])+'</span>'+(f[k].length>1?'<span>ещё '+(f[k].length-1)+'</span>':''):''
}
function filterToolbar(){
 return '<div class="toolbar">'+search('q','Название или код',filter.q)+'<div id="filters">'+triggerMarkup()+'</div>'+
 '<label class="inline"><input id="codes" type="checkbox" '+(showCodes?'checked':'')+'>Коды MCP</label>'+
 '<div id="conditions" '+(filtersExpanded?'':'hidden')+'>'+conditionsMarkup()+'</div><div id="f-drop" hidden></div></div>'
}
function triggerMarkup(){
 const n=appliedCount(filter);
 return '<div class="f-trigger">'+btn(ico('filter')+'<span class="f-caption">Фильтры</span>'+(n?'<span class="f-count">'+n+'</span>':''),'filters','','aria-label="Фильтры'+(n?' · '+n:'')+'" aria-expanded="'+filtersExpanded+'" aria-controls="conditions"')+
 (n?btn(ico('close'),'clear-filters','f-clear','aria-label="Сбросить все фильтры"'):'')+'</div>'
}
function conditionsMarkup(){
 return filter.keys.map(k=>'<div class="f-trigger">'+btn(dimensions[k]+selectedLabel(filter,k)+ico('chevron'),'edit-filter:'+k,'','aria-expanded="false"')+
 btn(ico('close'),'remove-filter:'+k,'f-clear','aria-label="Удалить фильтр «'+dimensions[k]+'»"')+'</div>').join('')+
 btn(ico('plus')+'Фильтр','add-filter','link','aria-expanded="false"')
}
function refreshFilters(){
 $('filters').innerHTML=triggerMarkup();
 $('conditions').hidden=!filtersExpanded;
 $('conditions').innerHTML=conditionsMarkup();
 folded.clear();renderResults()
}
function toggleFilters(){
 closeDrop();filtersExpanded=!filtersExpanded;refreshFilters();
 if(filtersExpanded&&!filter.keys.length)dropFilters('keys');
 else filterButton('filters').focus()
}
const filterButton=act=>document.querySelector('.toolbar [data-act="'+act+'"]');
const anchorFor=k=>filterButton(k==='keys'?'add-filter':'edit-filter:'+k);
function closeDrop(focus=false){
 const el=$('f-drop');if(!el||el.hidden)return;
 const anchor=anchorFor(el.dataset.key);
 el.hidden=true;el.replaceChildren();anchor?.setAttribute('aria-expanded','false');
 if(focus)anchor?.focus({preventScroll:true})
}
function dimensionRows(f){
 const keys=Object.keys(dimensions).sort((a,b)=>Number(f.keys.includes(b))-Number(f.keys.includes(a)));
 return keys.map(k=>btn(dimensions[k]+'<span class="grow"></span>'+(f.keys.includes(k)?ico('ok'):''),'dimension:'+k,'f-row','aria-pressed="'+f.keys.includes(k)+'"')).join('')
}
function valueRows(f,k){
 const options=valuesFor(k).sort(([a],[b])=>Number(f[k].includes(b))-Number(f[k].includes(a)));
 return (options.length>5?search('filterSearch','Поиск по разделам'):'')+'<div class="f-options">'+options.map(([id,text])=>'<label class="f-row"><input type="checkbox" data-field="'+k+'" value="'+esc(id)+'" '+(f[k].includes(id)?'checked':'')+'>'+esc(text)+'</label>').join('')+'</div><p class="hint" '+(options.length?'hidden':'')+'>Ничего не найдено</p>'
}
function placeDrop(){
 const el=$('f-drop');if(!el||el.hidden)return;
 const anchor=anchorFor(el.dataset.key),rect=anchor.getBoundingClientRect(),bar=el.parentElement.getBoundingClientRect();
 const page=$('page').getBoundingClientRect();
 const below=page.bottom-rect.bottom-8,above=rect.top-page.top-8;
 const up=below<Math.min(360,el.scrollHeight+2)&&above>below;
 el.style.maxHeight=Math.max(80,Math.min(360,up?above:below))+'px';
 el.style.left=Math.min(rect.left-bar.left,bar.width-el.offsetWidth)+'px';
 el.style.top=(up?rect.top-4-el.offsetHeight:rect.bottom+4)-bar.top+'px'
}
function dropFilters(k){
 const el=$('f-drop'),same=!el.hidden&&el.dataset.key===k;
 closeDrop();if(same)return;
 const anchor=anchorFor(k);
 anchor.setAttribute('aria-expanded','true');
 el.dataset.key=k;el.innerHTML=k==='keys'?dimensionRows(filter):valueRows(filter,k);
 el.hidden=false;el.scrollTop=0;placeDrop();el.querySelector('input,button')?.focus({preventScroll:true})
}
function chooseDimension(k){
 if(filter.keys.includes(k)){removeFilter(k);return}
 closeDrop();filter.keys.push(k);refreshFilters();dropFilters(k)
}
function removeFilter(k){
 closeDrop();filter.keys=filter.keys.filter(x=>x!==k);filter[k]=[];
 refreshFilters();anchorFor('keys').focus()
}
function clearFilters(){
 closeDrop();filter={...freshFilter(),q:filter.q};refreshFilters();filterButton('filters').focus()
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.field;if(!k||tour)return;
 const f=filter,v=e.target.value;
 f[k]=e.target.checked?[...f[k],v]:f[k].filter(id=>id!==v);
 refreshFilters();anchorFor(k).setAttribute('aria-expanded','true');placeDrop()
});
document.addEventListener('input',e=>{
 if(e.target.id!=='filterSearch')return;
 const parent=e.target.closest('#f-drop');
 for(const row of parent.querySelectorAll('.f-row'))row.hidden=!matches(e.target.value,row.textContent);
 parent.querySelector('p').hidden=!!parent.querySelector('.f-row:not([hidden])');placeDrop()
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#f-drop,#conditions'))closeDrop()});
document.addEventListener('focusin',e=>{if(!e.target.closest('#f-drop,#conditions'))closeDrop()});
document.addEventListener('keydown',e=>{
 const el=$('f-drop');if(!el||el.hidden)return;
 if(e.key==='Escape'){closeDrop(true);return}
 if(!el.contains(e.target))return;
 const items=[...el.querySelectorAll('button,input')].filter(item=>item.offsetWidth);
 const i=items.indexOf(e.target);
 if(e.key==='Tab'&&(e.shiftKey?i===0:i===items.length-1)){closeDrop(true);return}
 if(e.key==='Enter'&&e.target.type==='checkbox'){e.preventDefault();e.target.click();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()
 }
});
window.addEventListener('resize',placeDrop);
document.addEventListener('scroll',e=>{if(e.target.id==='page')placeDrop()},true);

let wizard,watchTimer,showHistory=false;
const promptText='Покажи мой контекст в Skillaz LMS';
const demoCommand=agent=>'# DEMO · '+({'Claude Code':'claude mcp add --transport http','Codex':'codex mcp add','OpenCode':'opencode mcp add'})[agent]+' skillaz https://lms.example.invalid/mcp · ••••DEMO';
function resetWizard(){
 clearTimeout(watchTimer);
 wizard={step:0,agent:'',days:30,name:'',copied:false,phrase:false,entry:null}
}
function syncWizard(){
 if(!data().profile||!profileTools(role,saved).length){resetWizard();return}
 if(!wizard.entry)return;
 const x=data().apps.find(a=>a.expires===wizard.entry.expires&&a.agent===wizard.agent);
 if(!x||!active(x))resetWizard();else wizard.entry=x
}
function wizardStep(step){
 clearTimeout(watchTimer);
 if(!step)resetWizard();
 else if(!profileTools(role,saved).length||step>1&&!wizard.agent||step>2&&!wizard.entry)return;
 else wizard.step=step;
 render();
 if(step===4)watchTimer=setTimeout(verified,14000)
}
function selectAgent(agent){
 const prev=wizard.agent;
 if(!agentList.includes(agent))return;
 wizard.agent=agent;
 if(prev!==agent)wizard.name=agent+' · '+dayLabel(Date.now());
 document.querySelector('[data-act="step:2"]').disabled=false
}
function createEntry(){
 if(wizard.step!==2||!wizard.name.trim()||!profileTools(role,saved).length)return;
 wizard.entry=connection(wizard.agent,wizard.days,wizard.name.trim(),false);
 data().apps.unshift(wizard.entry);persist();wizardStep(3)
}
async function copyDemo(action){
 const cmd=action==='copy-command',value=cmd?demoCommand(wizard.agent):promptText;
 const current=wizard;
 try{await navigator.clipboard.writeText(value)}
 catch{
  const area=document.createElement('textarea');area.value=value;
  document.body.append(area);area.select();
  let ok=false;
  try{ok=document.execCommand('copy')}catch{}finally{area.remove()}
  if(!ok){
   if(current===wizard&&route==='connect'&&!tour){
    const block=document.querySelector('.copy-panel code');
    if(!block)return;
    getSelection().selectAllChildren(block);
    toast('Буфер обмена недоступен. Скопируйте выделенный текст вручную.');
    if(cmd){wizard.copied=true;document.querySelector('[data-act="step:4"]').disabled=false}
   }
   return
  }
 }
 if(current!==wizard||tour||wizard.step!==(cmd?3:4))return;
 if(cmd)wizard.copied=true;
 else{wizard.phrase=true;clearTimeout(watchTimer);watchTimer=setTimeout(verified,2500)}
 render(true)
}
function verified(){
 if(tour||route!=='connect'||wizard.step!==4)return;
 syncWizard();
 if(!wizard.entry||!connectionTools(role,wizard.agent,saved).length){resetWizard();render();return}
 wizard.entry.used=Date.now();persist();wizardStep(5)
}
function confirmRevoke(index){
 const x=data().apps[index];if(!x||!active(x))return;
 box('Отозвать подключение?','<p>Агент «'+esc(x.name)+'» потеряет доступ к LMS через это подключение.</p>',btn('Отмена','close')+btn('Отозвать','confirm:'+index,'btn red'))
}
function revokeEntry(index){
 $('dialog').close();
 const x=data().apps[index];if(!x||!active(x))return;
 x.revoked=true;persist('Подключение отозвано');render()
}
function profileView(){
 const available=!missingRole&&data().profile;
 const rail='<aside id="rail" aria-label="Навигация портала"><div class="brand"></div><div class="navlist"><div class="rail-section">Мой профиль</div>'+
 (available?jump(ico('spark')+'Подключение ИИ','connect','navrow active'):'')+'</div><div class="railend">'+(missingRole?'':'<div class="rail-section">Роль в демо · '+esc(currentRole().name)+'</div>')+
 '<a class="navrow" target="_blank" rel="noopener" href="./guide/">'+ico('question')+'Как подключить ИИ</a></div></aside>';
 const body=missingRole?empty('Роль недоступна','Выбранной роли больше нет на стенде. Обратитесь к администратору LMS.'):
 !available?'<h1>Мой профиль</h1>'+empty('Раздел недоступен','Для этой роли отключено подключение приложений. Администратор может вернуть его в разделе «Ролевая модель» → «Управление ролями» → «Доступ к страницам» → «Подключать ИИ в профиле».'):
 wizard.step?newAgent():connections();
 return rail+'<div id="space" class="portal">'+topBar(true)+'<main id="panel"><div id="page" tabindex="-1">'+body+'</div></main></div>'
}
function connections(){
 const canConnect=profileTools(role,saved).length>0;
 const rows=data().apps.map((x,i)=>{
  if(!active(x)&&!showHistory)return '';
  const used=x.used?'был '+(dayLabel(x.used)===dayLabel(Date.now())?'сегодня':dayLabel(x.used)):'Нет запросов';
  return '<tr><td><b>'+esc(x.name)+'</b><small>'+x.agent+', …DEMO</small></td><td data-label="Срок">до '+dayLabel(x.expires)+'</td><td data-label="Использование">'+used+'</td><td>'+(active(x)?btn('Отозвать','disconnect:'+i,'btn neutral'):pill(x.revoked?'Отозвано':'Срок истёк'))+'</td></tr>'
 }).join('');
 return '<div class="connection-head"><h1>Подключение агентов</h1><p>Подключите ИИ-агента, чтобы он работал с LMS от вашего имени и с вашими правами</p>'+
 btn('Подключить агента','new-agent','btn primary',canConnect?'':'disabled')+'</div>'+
 (canConnect?'':'<p class="note">Подключение недоступно. Обратитесь к администратору LMS.</p>')+
 (rows?'<div class="connection-list"><table><thead><tr><th>Подключение</th><th>Срок</th><th>Использование</th><th>Действия</th></tr></thead><tbody>'+rows+'</tbody></table></div>':empty('Пока нет подключений','Подключите первого агента, и он появится здесь'))+
 '<label class="inline history"><input id="history" type="checkbox" '+(showHistory?'checked':'')+'>Показать истёкшие и отозванные</label>'
}
function newAgent(){
 const {step,agent,days,copied,phrase,name}=wizard;
 const back=btn('К подключениям','step:0','btn neutral');
 const progress=['Агент','Токен','Команда','Проверка'].map((title,i)=>'<li class="'+(step>i?'done':'')+'" '+(step===i+1?'aria-current="step"':'')+'>'+(i+1)+'. '+title+'</li>').join('');
 const radio=(field,value,label,checked)=>'<label><input type="radio" name="'+field+'" value="'+value+'" '+(checked?'checked':'')+'>'+label+'</label>';
 const next=(n,enabled=true)=>btn('Далее','step:'+n,'btn primary',enabled?'':'disabled');
 const footer=buttons=>'<div class="wizard-buttons">'+buttons+'</div>';
 const copy=(text,label,act,done)=>'<div class="copy-panel"><code>'+esc(text)+'</code><div class="copy-actions">'+btn(ico('copy')+label,act,'btn')+(done?'<span role="status">Скопировано</span>':'')+'</div></div>';
 let content='';
 if(step===1)content='<h2>Какого агента вы подключаете?</h2><div class="agents" role="radiogroup" aria-label="Агент">'+agentList.map(a=>radio('agent',a,a,a===agent)).join('')+'</div>'+footer(next(2,!!agent));
 if(step===2)content='<h2>Создайте токен</h2><label class="entry-name">Название подключения<input id="connectionName" autocomplete="off" maxlength="80" required value="'+esc(name)+'"></label>'+
 '<fieldset><legend>Срок действия</legend>'+[7,30,90].map(d=>radio('term',d,d+' дней',days===d)).join('')+'</fieldset>'+
 footer(btn('Назад','step:1','btn neutral')+btn('Создать токен','create','btn primary',name.trim()?'':'disabled'));
 if(step===3)content='<h2>Подключите '+agent+'</h2><p>Скопируйте команду для '+agent+'. В демо запускать её в терминале не нужно.</p>'+
 copy(demoCommand(agent),'Скопировать команду','copy-command',copied)+'<p class="token-note">'+ico('lock')+'Храните токен в секрете. Не передавайте его другим людям.</p>'+footer(next(4,copied));
 if(step===4)content='<h2><span class="waiting"></span>Ждём первый запрос агента</h2><p>Запустите агента и отправьте ему эту фразу</p>'+
 copy(promptText,'Скопировать фразу','copy-phrase',phrase)+'<p class="hint">В демо запрос появится автоматически.</p>'+footer(btn('Показать команду ещё раз','step:3','btn neutral')+btn('Пропустить','step:0','link'));
 if(step===5)content='<h2>'+ico('ok')+'Агент подключён</h2><p>'+agent+' отправил первый запрос в Skillaz LMS.</p>'+footer(btn('Готово','step:0','btn primary'));
 return '<section class="wizard">'+back+'<h1>Новое подключение</h1><ol class="progress">'+progress+'</ol>'+content+'<small>Демо · Токен не создаётся, обращения к LMS не выполняются.</small></section>'
}

// The walkthrough runs the same renderers against an isolated, temporary snapshot.
const scenes=[
 ['Подключение в профиле','В «Управлении ролями» выберите роль «Сотрудник». На вкладке «Доступ к страницам» включите «Подключать ИИ в профиле».'],
 ['Управление MCP','Для роли «Администратор» отдельно включите «Управлять инструментами MCP» на вкладке «Права на действия».'],
 ['Ограничение для роли','В MCP автоматически появятся инструменты роли из LMS. Отключите «Мои сертификаты» для роли «Сотрудник» и сохраните.'],
 ['Подключение агентов','В портале нажмите «Подключить агента». У сотрудника уже есть подключение OpenCode.'],
 ['Агент','Выберите Codex и нажмите «Далее». Права роли применяются автоматически.'],
 ['Токен','Проверьте название и срок действия. Нажмите «Создать токен». В демо токен не создаётся.'],
 ['Команда','Скопируйте демонстрационную команду и нажмите «Далее». Запускать её не нужно.'],
 ['Проверка','Скопируйте фразу для первого запроса. В демо запрос появится автоматически.'],
 ['Агент подключён','Нажмите «Готово», чтобы вернуться к списку.'],
 ['Мои подключения','Оба агента подключены. Чтобы отключить одного из них, нажмите «Отозвать» и подтвердите.']
];
function startTour(){
 tour={step:0,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,origin:route,role,saved};
 $('screen').inert=true;$('tour').hidden=false;document.body.classList.add('watching');scene(0)
}
function scene(index){
 clearTimeout(tour.timer);
 tour.step=index;
 saved=defaults();role=index===1?'admin':'employee';
 route=index<=1?'roles':index===2?'tools':'connect';
 rightsTab=index===1?'actions':'pages';
 if(index>=3)saved.employee.off=['get_my_certificates'];
 resetDraft();
 if(index===2)draft.off=['get_my_certificates'];
 if(index>=4){
  wizard.agent='Codex';wizard.name='Codex · '+dayLabel(Date.now());
  wizard.step=index===9?0:index-3;
  if(index>=6){wizard.entry=connection('Codex',30,'',index>=8);saved.employee.apps.unshift(wizard.entry)}
  wizard.copied=index>=6;wizard.phrase=index>=7
 }
 render();
 const focus=['[data-act=profile]','[data-act=manage]','[data-act="toggle:get_my_certificates"]','[data-act=new-agent]','.agents','[data-act=create]','[data-act=copy-command]','[data-act=copy-phrase]','.wizard h2','.connection-list'][index];
 const target=document.querySelector(focus);
 if(target&&innerWidth<=850)requestAnimationFrame(()=>{
  if(!target.isConnected)return;
  target.scrollIntoView({block:index===4?'start':'nearest'})
 });
 const [title,copy]=scenes[index];
 $('tour').innerHTML='<div class="tourtext" aria-live="polite"><b>'+ (index+1)+' из '+scenes.length+' · '+title+'</b><p>'+copy+'</p></div><div class="controls">'+btn('Назад','prev','plain',index?'':'disabled')+btn(tour.paused?'Продолжить':'Пауза','pause','btn')+btn(index===scenes.length-1?'Повторить':'Далее','next','btn primary')+btn(ico('close'),'exit','ic','aria-label="Закрыть демо"')+'</div>';
 if(!tour.paused)tour.timer=setTimeout(()=>{
  if(index<scenes.length-1)scene(index+1);
  else{tour.paused=true;document.querySelector('[data-act=pause]').hidden=true}
 },6500)
}
function endTour(){
 clearTimeout(tour.timer);
 saved=tour.saved;role=tour.role;route=tour.origin;tour=null;
 $('tour').hidden=true;$('tour').replaceChildren();$('screen').inert=false;document.body.classList.remove('watching')
}

let pending=null,timer;
function toast(message){
 clearTimeout(timer);
 $('toast').textContent=message;$('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,3200)
}
function box(title,content,foot=''){
 const d=$('dialog');
 d.innerHTML='<div class="dhead"><h2 id="modalHead">'+title+'</h2>'+btn(ico('close'),'close','ic','aria-label="Закрыть"')+'</div><div class="dbody">'+content+'</div>'+(foot?'<div class="dfoot">'+foot+'</div>':'');
 if(!d.open)d.showModal();
 if(innerWidth>750)$('roleSearch')?.focus()
}
function persist(message){
 try{localStorage.setItem(storageKey,JSON.stringify(saved))}
 catch{toast('Изменения действуют только до закрытия страницы.');return}
 if(message)toast(message)
}
function commit(){
 if(route==='roles')saveRights(role,draft,saved);
 else if(route!=='tools'||!saveTools(role,draft.off,saved))return;
 draft=structuredClone(data());render(true);persist('Изменения сохранены для роли «'+currentRole().name+'»')
}
function rememberRole(){
 try{sessionStorage.setItem(storageKey+'.role',role);localStorage.setItem(storageKey+'.role',role)}catch{}
}
function setHash(to,replace=false){
 const hash=to==='tools'?'':'#'+to;
 if(hash!==location.hash)history[replace?'replaceState':'pushState'](null,'',location.href.split('#')[0]+hash)
}
function navigate(to,replace=false){
 $('toast').hidden=true;menu(false);$('dialog').close();
 if(tour)endTour();
 if(to==='demo'){setHash(to,replace);startTour();return}
 route=to;rightsTab='pages';
 if(route!=='connect')missingRole=false;
 if(!missingRole)try{sessionStorage.setItem(storageKey+'.role',role)}catch{}
 setHash(to,replace);resetDraft();render()
}
function readRoute(){
 const key=location.hash.slice(1);
 const target={mail:'connect',grant:'tools',pilot:'tools',connect:'connect',roles:'roles',demo:'demo'}[key];
 return typeof target==='string'?target:'tools'
}
function menu(on){
 document.body.classList.toggle('menuopen',on);
 if($('space'))$('space').inert=on;
 if(on)document.querySelector('#rail button')?.focus()
}
function guarded(fn){
 if(!changed()){fn();return}
 pending=fn;
 box('Сохранить изменения?', '<p>Вы изменили настройки роли «'+currentRole().name+'».</p>',btn('Не сохранять','leave')+btn('Сохранить и продолжить','continue','btn primary'))
}
function chooseRole(id){
 if(!roleMap.has(id))return;
 $('dialog').close();
 if(id===role)return;
 guarded(()=>{role=id;rememberRole();resetDraft();render()})
}
function toggleTool(key,lms){
 if(lms?route!=='roles':route!=='tools'||!saved.admin?.manage)return;
 const field=lms?'removed':'off';
 const scope=lms?currentRole().rights:catalog(role,saved).map(t=>t.id);
 const was=draft[field],enable=was.includes(key);
 draft[field]=changeTool(scope,key,enable,was);
 const delta=scope.filter(k=>k!==key&&was.includes(k)!==draft[field].includes(k));
 if(delta.length)toast((enable?'Также включены связанные действия · ':'Также отключены связанные действия · ')+delta.length);
 const oldY=$('page').scrollTop;
 render(true);
 if(lms){
  document.querySelector('.actionList').open=true;
  document.querySelector('[data-act="lms:'+key+'"]')?.focus({preventScroll:true});
  $('page').scrollTop=oldY
 }
}
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='roleSearch')$('choices').innerHTML=roleChoices(el.value);
 if(el.id==='q'){filter.q=el.value;folded.clear();renderResults()}
 if(el.id==='connectionName'){wizard.name=el.value;document.querySelector('[data-act=create]').disabled=!wizard.name.trim()}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.name==='agent')selectAgent(el.value);
 if(el.name==='term')wizard.days=Number(el.value);
 if(el.id==='history'){showHistory=el.checked;render(true);$('history').focus({preventScroll:true})}
 if(el.id==='codes'){showCodes=el.checked;renderResults()}
});
document.addEventListener('click',e=>{
 $('toast').hidden=true;
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
 const [action,id]=b.dataset.act.split(':');
 if(tour){
  const n=tour.step;
  if(action==='exit')navigate(tour.origin,true);
  else if(action==='pause'){tour.paused=!tour.paused;scene(n)}
  else if(action==='next')scene((n+1)%scenes.length);
  else if(action==='prev'&&n)scene(n-1);
  return
 }
 switch(action){
  case 'menu':menu(true);break;
  case 'go':menu(false);guarded(()=>navigate(id));break;
  case 'choose':box('Выберите роль',search('roleSearch','Поиск по ролям')+'<div id="choices">'+roleChoices()+'</div>');break;
  case 'pick':chooseRole(id);break;
  case 'admin-rights':role='admin';rememberRole();navigate('roles');rightsTab='actions';render();break;
  case 'tab':rightsTab=id;render(true);break;
  case 'profile':draft.profile=!draft.profile;render(true);break;
  case 'manage':if(role==='admin'){draft.manage=!draft.manage;render(true)}break;
  case 'lms':toggleTool(id,true);break;
  case 'toggle':toggleTool(id,false);break;
  case 'restore':draft.off=[];render(true);break;
  case 'save':commit();break;
  case 'cancel':draft=structuredClone(data());render(true);break;
  case 'leave':case 'continue':{
   $('dialog').close();
   const fn=pending;pending=null;
   if(action==='continue')commit();else draft=structuredClone(data());
   fn?.();break
  }
  case 'filters':toggleFilters();break;
  case 'add-filter':dropFilters('keys');break;
  case 'dimension':chooseDimension(id);break;
  case 'edit-filter':dropFilters(id);break;
  case 'remove-filter':removeFilter(id);break;
  case 'clear-filters':clearFilters();break;
  case 'reset':filter=freshFilter();filtersExpanded=false;folded.clear();render();$('q').focus();break;
  case 'fold':folded=new Set(modules.map(m=>m.id));render(true);break;
  case 'expand':folded.clear();render(true);break;
  case 'module':folded.has(id)?folded.delete(id):folded.add(id);render(true);break;
  case 'new-agent':resetWizard();wizardStep(1);break;
  case 'step':wizardStep(Number(id));break;
  case 'create':createEntry();break;
  case 'copy-command':case 'copy-phrase':copyDemo(action);break;
  case 'disconnect':confirmRevoke(Number(id));break;
  case 'confirm':revokeEntry(Number(id));break;
  case 'close':$('dialog').close();break
 }
});
document.addEventListener('click',e=>{
 if(document.body.classList.contains('menuopen')&&!e.target.closest('#rail')){
  e.preventDefault();e.stopImmediatePropagation();menu(false)
 }
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(tour)navigate(tour.origin,true);
  else if(document.body.classList.contains('menuopen')){menu(false);document.querySelector('.mobile')?.focus()}
 }
});
matchMedia('(max-width:1120px)').addEventListener('change',()=>menu(false));
window.addEventListener('hashchange',()=>{
 const target=readRoute();
 if(tour)endTour();
 if(changed())setHash(route,true);
 guarded(()=>navigate(target,true))
});
window.addEventListener('storage',e=>{
 if(e.key!==storageKey&&e.key!==null)return;
 const fresh=readStored();
 if(tour){tour.saved=fresh;return}
 // Never let an outdated editor overwrite permissions changed in another tab.
 const editing=changed(),before=data();
 const conflict=editing&&['profile','manage','removed','off'].some(k=>String(before[k])!==String(fresh[role][k]));
 saved=fresh;
 if(conflict||!editing||!saved.admin?.manage&&route==='tools')draft=structuredClone(data());
 $('dialog').close();syncWizard();render(true);
 if(conflict)toast('Настройки роли изменены в другой вкладке. Загружена актуальная версия.')
});
resetDraft();navigate(readRoute(),true);
