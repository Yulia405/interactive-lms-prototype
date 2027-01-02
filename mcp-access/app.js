'use strict';
// Static LMS fixture. A later snapshot may remove a role or an action.
// Only the role editor changes the simulated LMS permissions.
const tenant={id:'skillaz-demo-01',name:'Skillaz Демо'};
const storageKey='skillaz.mcp.simple.v3.'+tenant.id;
const defaultRole='employee';
const roleMap=new Map(roles.map(r=>[r.id,r]));
const toolMap=new Map(tools.map(t=>[t.id,t]));
const defaults=()=>Object.fromEntries(roles.map(r=>[r.id,{
 profile:!['intern','contractor'].includes(r.id),manage:r.id==='admin',removed:[],off:[],apps:[]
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
  row.apps=row.profile?agentList.filter(app=>Array.isArray(value.apps)&&value.apps.includes(app)):[];
 }
 return data;
}
function profileTools(id,settings){
 return settings[id]?.profile?effective(catalog(id,settings).map(t=>t.id),settings[id].off):[]
}
function connectionTools(id,app,settings){
 return settings[id]?.apps.includes(app)?profileTools(id,settings):[];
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
 try{return loadSettings(JSON.parse(localStorage.getItem(storageKey)))}catch{return defaults()}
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
const freshFilter=()=>({q:'',op:'',status:'',module:''});
let saved=readStored(),role=defaultRole,route='tools',draft,filter=freshFilter(),folded=new Set(),showCodes=false;
let rightsTab='pages',compactFilters=false,missingRole=false;
let appIndex=0,showActions=false,question=false,profileQuery='',tour=null;
try{const last=sessionStorage.getItem(storageKey+'.role')||localStorage.getItem(storageKey+'.role');
 if(roleMap.has(last))role=last;else if(last)missingRole=true}catch{}
const currentRole=()=>roleMap.get(role);
const data=()=>saved[role];
function changed(){
 if(route==='roles')return draft.profile!==data().profile||draft.manage!==data().manage||String(draft.removed)!==String(data().removed);
 return route==='tools'&&saved.admin?.manage&&JSON.stringify(draft.off)!==JSON.stringify(data().off)
}
function resetDraft(){
 draft=structuredClone(data());compactFilters=false;filter=freshFilter();folded.clear();
 profileQuery='';showActions=false;question=false;
 appIndex=Math.max(0,agentList.indexOf(data().apps[0]))
}
const demoModes=()=>'<div class="viewmodes" role="group" aria-label="Режим просмотра демо">'+
 ['Я администратор','Я сотрудник'].map((t,i)=>{
  const selected=(route==='connect')===!!i;
  return btn(t,'go:'+(i?'connect':'tools'),selected?'currentmode':'','aria-pressed="'+selected+'" '+(selected?'disabled':''))
 }).join('')+'</div>';
function topBar(self){
 return '<header id="head">'+(self?'<div class="mybrand" aria-label="Skillaz"></div>':btn(ico('list'),'menu','ic mobile','aria-label="Меню"')+'<span class="workspace">Настройки платформы</span>')+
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
function selectFilter(key,title,options){
 return '<select aria-label="'+title+'" id="'+key+'">'+[['',title],...options].map(([value,label])=>'<option value="'+value+'" '+(filter[key]===value?'selected':'')+'>'+label+'</option>').join('')+'</select>'
}
function filtersButton(){
 const n=[filter.module,filter.status,filter.op].filter(Boolean).length;
 return btn(ico('filter')+'Фильтры'+(n?' · '+n:''),'filters','btn small-filters','aria-expanded="'+compactFilters+'"')
}
function toolsView(){
 if(!saved.admin?.manage)return '<h1>Настройки платформы</h1>'+empty('Управление MCP недоступно','В разделе «Ролевая модель» выберите «Администратор», откройте «Права на действия» и включите «Управлять инструментами MCP».')+'<div class="center">'+btn('Открыть права администратора','admin-rights','btn primary')+'</div>';
 const mods=modules.filter(m=>catalog(role,saved).some(t=>t.module===m.id));
 return '<div class="path">Настройки</div><h1>Инструменты MCP</h1>'+
 '<p class="intro">Отключите инструменты, которыми ИИ не должен пользоваться от имени этой роли.</p>'+
 rolePicker()+
 (!data().profile?'<div class="note warm">'+ico('lock')+'<div>Подключение ИИ скрыто в профиле этой роли. '+jump('Открыть ролевую модель','roles')+'</div></div>':'')+
 '<div class="toolbar '+(compactFilters?'opened':'')+'">'+search('q',innerWidth<=750?'Название или код':'Название или код инструмента',filter.q)+filtersButton()+
 selectFilter('module','Все разделы',mods.map(m=>[m.id,m.name]))+
 selectFilter('op','Все операции',[['read','Чтение'],['write','Запись']])+
 selectFilter('status','Все состояния',[['on','Включены'],['off','Отключены']])+
 '<label class="inline"><input id="codes" type="checkbox" '+(showCodes?'checked':'')+'>Коды MCP</label></div><div id="results"></div>'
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
 const list=full.filter(t=>(!filter.module||filter.module===t.module)&&(!filter.op||filter.op===(t.write?'write':'read'))&&(!filter.status||filter.status===(on(t)?'on':'off'))&&matches(filter.q,[t.id,t.name,t.group,t.desc].join(' ')));
 const mods=modules.filter(m=>list.some(t=>t.module===m.id));
 const expanded=mods.every(m=>!folded.has(m.id));
 $('roleCount').textContent='Включено '+full.filter(on).length+' из '+full.length;
 $('results').innerHTML='<div class="summary"><span role="status">Найдено · '+list.length+'</span>'+
 (Object.values(filter).some(Boolean)?btn('Сбросить фильтры','reset','link'):'')+'<span class="grow"></span>'+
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
 document.title=(self?(data().profile?'Подключение ИИ':'Мой профиль'):route==='roles'?'Управление ролями':'Инструменты MCP')+' · Skillaz LMS';
 $('screen').innerHTML=self?profileView():adminRail()+'<div id="space">'+topBar(false)+'<main id="panel"><div id="page" tabindex="-1">'+(route==='roles'?rightsView():toolsView())+'</div><div id="bottom"></div></main></div>';
 if(detailsOpen&&document.querySelector('.actionList'))document.querySelector('.actionList').open=true;
 renderResults();renderBottom();
 $('page').scrollTop=pos;
 const target=prior&&[...$('screen').querySelectorAll('[data-act]')].find(x=>x.dataset.act===prior);
 (target||$('page')).focus({preventScroll:true})
}

function profileView(){
 const row=data(),list=profileTools(role,saved);
 const app=agentList[appIndex],connected=row.apps.includes(app);
 const header='<div class="path">Мой профиль · Роль «'+esc(currentRole().name)+'»</div>';
 let content;
 if(missingRole)return '<div id="mySkillaz">'+topBar(true)+'<main id="page" tabindex="-1">'+empty('Роль недоступна','Выбранной роли больше нет на стенде. Обратитесь к администратору LMS.')+'</main></div>';
 if(!row.profile){
  content='<h1>Мой профиль</h1>'+empty('Раздел недоступен','Для этой роли отключено подключение приложений. Администратор может вернуть его в разделе «Ролевая модель» → «Управление ролями» → «Доступ к страницам» → «Подключать ИИ в профиле».')
 }else{
  const actions='<div class="myrole">'+ico('lock')+'<div><b>Доступные действия · '+list.length+'</b><small>ИИ видит только данные, доступные вам в LMS.</small>'+btn(showActions?'Скрыть действия':'Показать действия','actions','link','aria-expanded="'+showActions+'"')+'</div></div>';
  const apps=agentList.map((name,i)=>btn(esc(name)+(row.apps.includes(name)?pill('Подключено','green'):'<span class="myradio"></span>'),'app:'+i,'myapp','aria-pressed="'+(i===appIndex)+'"')).join('');
  const panel=showActions?'<div class="myformhead"><h2>Доступные действия</h2>'+btn('К подключению','actions','link')+'</div>'+search('actionQuery','Найти действие',profileQuery)+'<div id="actionList">'+actionsList()+'</div>':
    connected?connectedView(app):list.length?setupView(app):empty('Нет доступных действий','Обратитесь к администратору LMS. Подключение станет доступно, когда у роли появятся инструменты.');
  content='<h1>Подключение ИИ</h1><div class="mygrid"><aside><h3>Выберите приложение</h3><div class="myapps">'+apps+'</div>'+actions+'</aside><section class="mywork">'+panel+'</section></div>'
 }
 return '<div id="mySkillaz">'+topBar(true)+'<main id="page" tabindex="-1"><div class="mybox">'+header+content+'</div></main></div>'
}
function actionsList(){
 const available=profileTools(role,saved);
 return modules.map(m=>{
  const part=available.filter(t=>t.module===m.id&&matches(profileQuery,t.name+' '+t.desc+' '+m.name+' '+t.id));
  return part.length?'<h3 class="mymodule">'+ico(m.icon)+m.name+'</h3>'+part.map(t=>'<div class="mytool"><div><b>'+t.name+'</b><small>'+t.desc+'</small></div>'+pill(t.write?'Запись':'Чтение',t.write?'warm':'')+'</div>').join(''):''
 }).join('')||empty(available.length?'Ничего не найдено':'Нет доступных действий',available.length?'Измените запрос.':'Обратитесь к администратору LMS.')
}
function setupView(app){
 return '<div class="myformhead"><h2>Как подключить '+app+'</h2><a href="'+docs[appIndex]+'" target="_blank" rel="noopener">Справка '+app+' ↗</a></div>'+
 '<section class="mystep"><span>1</span><div><h3>Добавьте Skillaz в настройки приложения</h3><p>'+how[appIndex]+'</p>'+
 '<details class="config"><summary>Пример настроек · '+files[appIndex]+'</summary><div class="mycode"><pre>'+esc(configs[appIndex])+'</pre></div><small>Адрес вымышленный. SKILLAZ_TOKEN обозначает переменную окружения. В демо ничего вводить или устанавливать не нужно.</small></details></div></section>'+
 '<section class="mystep"><span>2</span><div><h3>Проверьте подключение</h3><p>В приложении выберите сервер Skillaz. Здесь можно попробовать подключение без обращения к LMS.</p><div class="mycheck">'+btn('Подключить в демо','connect','btn primary')+'</div></div></section>'
}
function example(list){
 const examples=[
 ['get_my_learnings','Какие курсы мне нужно пройти?','До пятницы завершите курс «Обратная связь». На следующей неделе начнётся курс «Работа в команде».'],
 ['get_learning_summary','Сколько просроченных курсов у моей команды?','Семь просроченных курсов. Четыре ещё не начаты, три в процессе.'],
 ['get_my_certificates','Есть ли у меня действующие сертификаты?','У вас есть действующий сертификат по курсу «Основы коммуникации».'],
 ['find_drafts','Какие у меня есть черновики?','У вас есть черновик курса «Первые дни в команде».'],
 ['find_courses','Какие курсы есть в каталоге?','Вам доступны «Обратная связь» и «Основы управления командой».']
 ];
 return examples.find(([id])=>list.some(t=>t.id===id))||['','Какие действия мне доступны?',list.slice(0,3).map(t=>t.name).join(' · ')]
}
function connectedView(app){
 const list=connectionTools(role,app,saved);
 const [,ask,answer]=example(list);
 return '<div class="myformhead"><h2>'+app+'</h2>'+pill(ico('ok')+'Подключено','green')+'</div>'+
 (list.length?'<div class="myquestion"><h3>Первый вопрос</h3><blockquote>'+ask+'</blockquote>'+
 (question?'<div role="status" class="myreply"><small>Пример ответа · '+app+'</small>'+esc(answer)+'</div>':btn('Задать вопрос в демо','ask','btn primary'))+'</div>':
 empty('Нет доступных действий','Приложение не может получать данные LMS.'))+btn('Отключить '+app,'disconnect','dangerlink')
}

// The walkthrough runs the same renderers against an isolated, temporary snapshot.
const scenes=[
 ['Подключение в профиле','В «Управлении ролями» выберите роль «Сотрудник». На вкладке «Доступ к страницам» включите «Подключать ИИ в профиле».'],
 ['Управление MCP','Для роли «Администратор» отдельно включите «Управлять инструментами MCP» на вкладке «Права на действия».'],
 ['Ограничение для роли','В MCP автоматически появятся инструменты роли из LMS. Отключите «Мои сертификаты» для роли «Сотрудник» и сохраните.'],
 ['Профиль сотрудника','В профиле откройте «Подключение ИИ», выберите Codex и нажмите «Подключить в демо».'],
 ['Доступные действия','После сохранения «Мои сертификаты» исчезли из списка. Остались только разрешённые действия.'],
 ['Первый вопрос','Сотрудник может задать вопрос о своём обучении и отключить приложение в любой момент.']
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
 if(index>=4)saved.employee.apps=['Codex'];
 resetDraft();
 if(index===2)draft.off=['get_my_certificates'];
 if(index===4)showActions=true;
 if(index===5)question=true;
 render();
 const focus=['[data-act=profile]','[data-act=manage]','[data-act="toggle:get_my_certificates"]','[data-act=connect]','.mywork','[data-act=disconnect]'][index];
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
 if(el.id==='actionQuery'){profileQuery=el.value;$('actionList').innerHTML=actionsList()}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='codes'){showCodes=el.checked;renderResults()}
 if(['status','op','module'].includes(el.id)){filter[el.id]=el.value;folded.clear();renderResults();
 const control=document.querySelector('.small-filters');if(control)control.outerHTML=filtersButton()}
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
  case 'filters':compactFilters=!compactFilters;render(true);break;
  case 'reset':filter=freshFilter();folded.clear();render();$('q').focus();break;
  case 'fold':folded=new Set(modules.map(m=>m.id));render(true);break;
  case 'expand':folded.clear();render(true);break;
  case 'module':folded.has(id)?folded.delete(id):folded.add(id);render(true);break;
  case 'actions':showActions=!showActions;profileQuery='';render();if(innerWidth<=850&&showActions)document.querySelector('.mywork').scrollIntoView({block:'start'});break;
  case 'app':appIndex=Number(id);showActions=question=false;render(true);break;
  case 'connect':{
   const app=agentList[appIndex];
   if(route!=='connect'||!profileTools(role,saved).length||data().apps.includes(app))return;
   data().apps.push(app);persist();render();break
  }
  case 'ask':if(connectionTools(role,agentList[appIndex],saved).length){question=true;render(true)}break;
  case 'disconnect':box('Отключить '+agentList[appIndex]+'?', '<p>Приложение потеряет доступ к Skillaz. При необходимости его можно подключить снова.</p>',btn('Отмена','close')+btn('Отключить','confirm','btn red'));break;
  case 'confirm':$('dialog').close();data().apps=data().apps.filter(a=>a!==agentList[appIndex]);question=false;persist('Приложение отключено');render();break;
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
 $('dialog').close();question=false;render(true);
 if(conflict)toast('Настройки роли изменены в другой вкладке. Загружена актуальная версия.')
});
resetDraft();navigate(readRoute(),true);
