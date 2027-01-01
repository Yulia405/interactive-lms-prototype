'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ico=name=>'<i aria-hidden="true" class="i i-'+name+'"></i>';
const key='skillaz-mcp-roles-v2.1';
const byTool=Object.fromEntries(tools.map(t=>[t.id,t]));
const byRole=Object.fromEntries(roles.map(r=>[r.id,r]));
const clone=x=>JSON.parse(JSON.stringify(x));
const uniq=a=>[...new Set(a)];
const norm=v=>v.toLowerCase().replace(/ё/g,'е').trim();
const matches=(q,s)=>norm(q).split(/\s+/).every(w=>norm(s).includes(w));
const groups=['Отдел продаж','Розничная сеть','Клиентский сервис','Учебный центр','Финансовый отдел','Пилот','Центральный офис'];
const names=['Алексей Орлов','Анна Орлова','Виктория Миронова','Игорь Белов','Алина Котова','Дарья Светлова','Максим Власов','Михаил Быков','Ольга Синицына','Елена Верова','Ирина Уварова','Павел Крылов','Татьяна Демина','Марина Носова','Никита Волков','Артур Егоров','Вера Ильина','Дарья Грачёва','Нина Сергеева','Роман Петров','Ирина Кириллова','Владимир Новиков','Антон Крюков','Юрий Жданов','Лариса Королёва','Андрей Плотников','Сергей Белов','Ольга Карпова','Денис Матвеев','Ксения Павлова','Степан Медведев','Мария Соколова','Илья Серов','Вероника Васильева','Дмитрий Моисеев','Софья Лукина','Виктор Ларин','Кристина Егорова','Вадим Смирнов','Александр Исаев','Екатерина Ларионова','Пётр Макаров','Надежда Леонова','Юлия Петрова','Семён Фомин','Евгений Ветров','Артём Лебедев','Варвара Титова'];
const people=names.map((name,i)=>({name,id:String(i),groups:[i%5,...([3,6,9,10,11].includes(i)?[5]:[]),...(i%2===0?[6]:[])],roles:uniq(['employee',roles[4+i%(roles.length-4)].id,roles[4+(i*3+9)%(roles.length-4)].id,...(i<24&&i%3===0?['manager']:[]),...([1,3,7,9,16,24,32,40].includes(i)?['admin']:[]),...(i%5===0||i===2?['editor']:[])])}));
const forRole=id=>people.filter(p=>p.roles.includes(id));
const member=(p,g)=>p.roles.includes(g.role)&&(g.type==='all'||(g.type==='groups'?g.ids.some(id=>p.groups.includes(+id)):g.ids.includes(p.id)));
const members=g=>people.filter(p=>member(p,g));
const recipientIds=(arr,role)=>uniq(arr.filter(g=>!role||g.role===role).flatMap(g=>members(g).map(p=>p.id)));
const who=g=>g.type==='all'?'Все с этой ролью':g.type==='groups'?g.ids.map(k=>groups[k]).join(', '):g.ids.map(k=>people[k].name).join(', ');
const seed=()=>({sets:Object.fromEntries([['company',tools.map(t=>t.id)],...roles.map(r=>[r.id,r.initial.slice()])]),settings:settingsUI.defaults(),grants:[{id:'m1',role:'manager',type:'groups',ids:['0']},{id:'a1',role:'admin',type:'users',ids:['1']},{id:'e1',role:'editor',type:'groups',ids:['2']}],history:[]});
let saved=seed();
try{const tmp=JSON.parse(localStorage.getItem(key));if(tmp?.settings&&tmp?.grants&&tmp?.sets?.company&&roles.every(r=>Array.isArray(tmp.sets[r.id])))saved=tmp}catch{}
let state=clone(saved),role='admin',tab='tools',modal=null,g=null,bannerTimer,customMenu=false;
let q='', codes=false, current=false, selected=[], queryAccess='', accessMode='rules',accessRole='', sideSearch='',expandedMenu='', compact=false;
const blankFilter=()=>({modules:[],op:'all',status:'all'});
let filters=blankFilter(),open=new Set(['learning']), folded=new Set(),pending=null;
const grantCount=(r=role)=>recipientIds(saved.grants,r).length;
const titles={tools:'Инструменты',access:'Доступы',settings:'Настройки',personal:'Подключения сотрудников',log:'История'};
const chosen=()=>byRole[role]||{id:'company',name:'Вся компания',rights:tools.map(t=>t.id)};
const diff=(a,b)=>a.filter(id=>!b.includes(id));
const changed=()=>Object.keys(state.sets).filter(k=>diff(state.sets[k],saved.sets[k]).length+diff(saved.sets[k],state.sets[k]).length);
const changedSettings=()=>JSON.stringify(state.settings)!==JSON.stringify(saved.settings);
const dirty=()=>!!changed().length||changedSettings();
const active=(t,id=role,s=state)=>s.sets[id].includes(t.id)&&s.sets.company.includes(t.id);
const reason=(t,id=role,s=state)=>t.id==='get_context'?'Обязательный инструмент':id!=='company'&&!byRole[id].rights.includes(t.id)?'Нет права в LMS':id!=='company'&&!s.sets.company.includes(t.id)?'Запрет компании':'';
const usable=(id,s=saved)=>tools.filter(t=>t.id!=='get_context'&&active(t,id,s));
const status=t=>t.id==='get_context'?'yes':reason(t)?'locked':active(t)?'yes':'no';
const visibleTools=()=>tools.filter(t=>(!current||!t.idea)&&(!filters.modules.length||filters.modules.includes(t.module))&&(filters.op==='all'||(t.write?'write':'read')===filters.op)&&(filters.status==='all'||(filters.status==='available'&&!reason(t))||status(t)===filters.status)&&matches(q,[t.name,t.desc,t.id,t.group,modules.find(m=>m.id===t.module).name].join(' ')));
const countFilters=()=>Number(filters.modules.length>0)+Number(filters.op!=='all')+Number(filters.status!=='all');
function remember(){
 try{localStorage.setItem(key,JSON.stringify(saved));return true}catch{return false}
}
function record(title,text){
 const event={title,text,time:new Date().toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})};
 saved.history=[event,...saved.history].slice(0,100);state.history=clone(saved.history);
 return remember();
}
function commitPersonal(){saved.settings.people=clone(state.settings.people);record('Подключения сотрудников','Отзыв личного подключения в демо')}
function toast(text){clearTimeout(bannerTimer);$('toast').hidden=false;$('toast').textContent=text;bannerTimer=setTimeout(()=>$('toast').hidden=true,3700)}
function button(text,a,id='',cls='btn'){return `<button class="${cls}" data-act="${a}" data-id="${esc(id)}">${text}</button>`}
const iconBtn=(label,a,id,ic)=>`<button class="ic" aria-label="${esc(label)}" title="${esc(label)}" data-act="${a}" data-id="${esc(id)}">${ico(ic)}</button>`;
function search(id,value,placeholder){
 return `<div class="search">${ico('search')}<input id="${id}" data-act="${id}" type="search" autocomplete="off" value="${esc(value)}" placeholder="${placeholder}" aria-label="${placeholder}">${value?iconBtn('Очистить поиск','clear-search',id,'close'):''}</div>`;
}
const pill=(v,c='')=>`<span class="pill ${c}">${v}</span>`;
const info=(v,kind='')=>`<div class="note ${kind}">${ico('info')}<div>${v}</div></div>`;
const avatar=p=>`<span class="initials tint${(+p.id%4)}">${p.name.split(' ').map(a=>a[0]).join('')}</span>`;
const pname=p=>`<span class="person">${avatar(p)}<span>${p.name}<small>${groups[p.groups[0]]}</small></span></span>`;
const empty=(msg,sub='')=>`<div class="empty"><b>${msg}</b><p>${sub}</p></div>`;
function toolChanges(ids,on){
 const existing=new Set(state.sets[role]),planned=new Set(existing);
 function enable(k){if(planned.has(k))return;const t=byTool[k];if(!t||reason(t))return;t.requires.forEach(enable);if(t.requires.every(d=>planned.has(d)))planned.add(k)}
 if(on)ids.forEach(enable);
 else{
  ids.forEach(id=>{if(id!=='get_context'&&!reason(byTool[id]))planned.delete(id)});
  let n;do{n=planned.size;for(const id of planned)if(byTool[id].requires.some(d=>!planned.has(d)))planned.delete(id)}while(n!==planned.size)
 }
 const delta=on?diff([...planned],[...existing]):diff([...existing],[...planned]);
 return {on,delta,extra:delta.filter(id=>!ids.includes(id)),next:[...planned]};
}
function applyTools(){
 if(!pending)return;
 state.sets[role]=pending.next;pending=null;selected=[];closeBox();repaint();
}
function setTools(ids,on,review=false){
 pending=toolChanges(ids,on);
 if(!pending.delta.length){toast('У выбранных инструментов уже стоит это значение');pending=null;return}
 if(review||pending.extra.length||role==='company'||(on&&pending.delta.some(id=>byTool[id].write)))showBox('tools');
 else applyTools()
}

function scopeHint(id){
 return {manager:'Руководитель видит данные своей команды в пределах прав LMS.',employee:'Сотрудник видит свои данные и доступные ему материалы.',editor:'Редактор работает со своими черновиками и доступными ему материалами.',admin:'Доступ ограничен объектами и сотрудниками, которых администратор видит в LMS.'}[id]||'Доступ ограничен правами пользователя в LMS.'
}

const sideItems=[
 ['people','Моя компания','company'],['onboarding','Адаптация','compass'],['learning','Обучение','education'],['assessment','Оценка','trophy'],['goals','Целеполагание','target'],['development','Карьера','rocket'],['mentoring','Наставничество','staff'],['platform','Настройки','settings'],['system','Система','system']
];
function renderRail(){
 $('rail').innerHTML=`<div class="brand"></div><div class="navsearch">${search('menu-search',sideSearch,'Поиск по меню')}${iconBtn(compact?'Открыть меню':'Свернуть меню','menu','','collapse')}</div>
 <div class="navlist">${sideItems.filter(([id,text])=>matches(sideSearch,text+' '+(id==='platform'?'mcp интеграции инструменты доступы':'')+' '+(id==='system'?'История подключения сотрудников':''))).map(([id,text,ic])=>{
 const on=expandedMenu===id;
 const items=id==='platform'?[['MCP','nav','tools'],['Доступы','nav','access'],['Параметры MCP','nav','settings']]:id==='system'?[['Подключения сотрудников','nav','personal'],['История','nav','log']]:[['Инструменты MCP','module',id]];
 return `<button class="navrow ${on?'isopen':''}" data-act="side" data-id="${id}" title="${text}" aria-expanded="${on}">${ico(ic)}<span>${text}</span>${ico('chevron')}</button>${on?items.map(([t,a,k])=>button(t,a,k,'sidechild '+(k===tab?'active':''))).join(''):''}`;
 }).join('')||empty('Нет разделов')}</div>
 <div class="railend">${button(ico('question')+'<span>О подключении MCP</span>','how','','navrow')}${button(ico('support')+'<span>Поддержка</span>','help','','navrow')}</div>`;
}
function renderHeader(){
 if(tab==='home')return '';
 return `<div class="crumb">${button(ico('back')+'Назад','home','','plain')}<span class="grow"></span><div class="viewmodes">${button('Я администратор','as-admin','','currentmode')}${button('Я сотрудник','as-employee','','')}</div></div>
 <div class="row lead"><div><h1>MCP</h1><p>Подключение ИИ-приложений к Skillaz</p></div>
 <div class="row leadbuttons">${button('<span class="playshape"></span>Смотреть демо','watch','','btn watchlink')}${button(ico('plus')+'Выдать доступ','grant','','btn primary')}</div></div>
 <nav id="tabs">${Object.entries(titles).map(([k,t])=>`<button data-act="nav" data-id="${k}" aria-pressed="${tab===k}">${t}${k==='tools'?'<span>'+(current?20:tools.length)+'</span>':k==='access'?'<span>'+saved.grants.length+'</span>':''}</button>`).join('')}</nav>
 ${(!saved.settings.connected||!saved.settings.agents.length)&&tab!=='settings'?info('Новые подключения недоступны. Проверьте настройки приложений. '+button('Перейти в настройки','nav','settings','link'),'warm'):''}`
}
function homeView(){
 return `<div class="homeview"><h1>Настройки платформы</h1><h2>Интеграции</h2>${[['tools','MCP','Настроить инструменты для ролей LMS'],['access','Доступы','Выбрать получателей и пригласить их по почте'],['personal','Подключения сотрудников','Управлять личными подключениями'],['settings','Настройки MCP','Выбрать приложения и срок подключения']].map(([id,title,sub])=>button('<b>'+title+'</b><small>'+sub+'</small>','nav',id,'homecard')).join('')}</div>`
}
function toolview(){
 const n=grantCount(),company=role==='company';
 return `<section class="toolview"><div class="roleline">
 ${button(ico(company?'company':'team')+'<strong>'+chosen().name+'</strong>'+ico('chevron'),'roles','','btn rolepick')}
 <span class="accessnote">${company?'Общий предел для всех ролей':(n?button('Получатели · '+n,'role-access','','link'):'Доступ пока не выдан')}</span>
 <span class="grow"></span>${company?'':button(ico('copy')+'Скопировать права','copyrole','','plain')}
 </div>
 <div class="hint">${company?'Отключённые здесь инструменты недоступны для всех ролей.':scopeHint(role)+' После настройки пригласите сотрудников через «Выдать доступ».'}</div>
 <div class="toolbar">${search('q',q,'Поиск по названию или коду')}${button(ico('filter')+'Фильтры'+(countFilters()?pill(countFilters(),'blue'):''),'filters','','btn '+(countFilters()?'marked':''))}
 <label class="inline"><input type="checkbox" data-act="codes" ${codes?'checked':''}>Коды MCP</label><span class="grow"></span>
 ${button((current?ico('ok'):'')+'Только текущие · 20','current','','btn '+(current?'marked':''))}</div>
 <div id="results"></div></section>`
}
const mid=t=>t.module+'~'+t.group;
function selectBox(key,list,label){
 const opts=list.filter(t=>!reason(t));const n=opts.filter(t=>selected.includes(t.id)).length;
 return `<input type="checkbox" aria-label="${esc(label)}" data-act="select" data-id="${esc(key)}" ${opts.length&&n===opts.length?'checked':''} ${!opts.length?'disabled':''} ${n&&n<opts.length?'data-partial':''}>`
}
function toolrow(t){
 const lock=reason(t);
 return `<div class="tool ${selected.includes(t.id)?'selected':''}">
 ${selectBox('id:'+t.id,[t],'Выбрать '+t.name)}
 <div class="toolinfo"><div class="toolname">${t.name} ${t.idea?pill('Пример','idea'):''}</div><div class="desc">${t.desc}</div>${codes?'<code>'+t.id+'</code>':''}</div>
 <span class="op ${t.write?'write':''}">${t.write?'Запись':'Чтение'}</span>
 <span class="status">${lock?'<span class="locktxt">'+ico('lock')+lock+'</span>':''}
 <button class="toggle" role="switch" aria-label="${t.name}" aria-checked="${active(t)}" data-act="toggle" data-id="${t.id}" ${lock?'disabled':''}></button></span>
 </div>`
}
function groupRows(list){
 const shared=uniq(list.map(t=>t.group));
 return shared.map(k=>{
 const part=list.filter(t=>t.group===k),id=mid(part[0]),closed=folded.has(id);
 return `<div class="subgroup">${selectBox('g:'+id,part,'Выбрать группу '+k)}<button data-act="fold" data-id="${esc(id)}" aria-expanded="${!closed}">${k}<span class="muted">${part.length}</span>${ico('chevron')}</button></div>${closed?'':part.map(toolrow).join('')}`;
 }).join('')
}
function counts(){
 const res=$('results');if(!res)return;
 const list=visibleTools(),shown=modules.filter(m=>list.some(t=>t.module===m.id)),allOpen=shown.every(m=>open.has(m.id))&&!folded.size;
 selected=selected.filter(id=>list.some(t=>t.id===id&&!reason(t)));
 res.innerHTML=`<div class="summary">${selectBox('all',list,'Выбрать все найденные')}<span>Найдено ${list.length}<span class="sep">·</span>Включено ${list.filter(t=>active(t)&&t.id!=='get_context').length}${list.some(t=>t.id==='get_context')?' <span class="sysnote">+ 1 системный</span>':''}</span>
 ${q||countFilters()?button('Сбросить','reset-filters','','link'):''}<span class="grow"></span>${list.length?button(allOpen?'Свернуть все':'Развернуть все','expand',allOpen?'none':'all','link'):''}</div>
 ${shown.map(m=>{
 const part=list.filter(t=>t.module===m.id),opened=open.has(m.id);
 return `<section class="module"><div class="modhead">${selectBox('m:'+m.id,part,'Выбрать модуль '+m.name)}<button data-act="expand-module" data-id="${m.id}" aria-expanded="${opened}">${ico(m.icon)}<b>${m.name}</b><span class="muted">${part.filter(t=>active(t)).length} из ${part.length}</span><span class="grow"></span>${ico('chevron')}</button></div>${opened?groupRows(part):''}</section>`
 }).join('')||empty('Инструменты не найдены','Измените запрос или сбросьте фильтры.')}
 <p class="hint legend">«Пример» обозначает возможные инструменты для демонстрации большого каталога. Сейчас в LMS есть 20 инструментов.</p>`;
 document.querySelectorAll('[data-partial]').forEach(x=>x.indeterminate=true);
}
function bottom(){
 const b=$('bottom'),n=changed().length;
 b.className=selected.length&&tab==='tools'?'mass':'';
 b.hidden=!dirty()&&tab!=='tools'&&tab!=='settings';
 if(selected.length&&tab==='tools'){b.innerHTML=`<strong>Выбрано · ${selected.length}</strong>${button('Включить','bulk','on','plain')}${button('Выключить','bulk','off','plain')}<span class="grow"></span>${iconBtn('Снять выделение','deselect','','close')}`;return}
 b.innerHTML=`<span class="footnote">${dirty()?'Есть несохранённые изменения':tab==='tools'?'Настройка инструментов · '+chosen().name:'Демонастройки'}</span>
 <span class="grow"></span>${dirty()?button('Отменить','discard','','btn'):''}
 <button class="btn primary" data-act="save" ${dirty()?'':'disabled'}>Сохранить</button>`
}
function accesses(){
 return `<section class="access"><div class="row sectionline"><h2>Доступ к ИИ-инструментам</h2><span class="grow"></span>${pill(saved.settings.connected&&saved.settings.agents.length?'Приглашения включены':'Приглашения выключены',saved.settings.connected&&saved.settings.agents.length?'green':'warm')}</div>
 <p class="hint">Администратор назначает права. По ссылке из письма сотрудник входит в Skillaz и сам подключает выбранное приложение.</p>
 <div class="toolbar"><div class="segments">${button('Правила · '+saved.grants.length,'mode','rules',accessMode==='rules'?'on':'')}${button('Сотрудники · '+grantCountAll(),'mode','people',accessMode==='people'?'on':'')}</div>
 ${search('qaccess',queryAccess,'Поиск по имени, роли, группе')}
 ${button((byRole[accessRole]?.name||'Все роли')+ico('chevron'),'access-filter','','btn')}</div>
 <div id="accessrows"></div></section>`
}
function grantCountAll(){return recipientIds(saved.grants).length}
const labelType={all:'Вся роль',users:'Выбранные сотрудники',groups:'Группы'};
function accessrows(){
 const node=$('accessrows');if(!node)return;
 const all=saved.grants.filter(g=>!accessRole||g.role===accessRole);
 const rules=all.filter(g=>matches(queryAccess,[byRole[g.role].name,who(g),...members(g).map(p=>p.name)].join(' ')));
 const activePeople=people.filter(p=>all.some(g=>member(p,g)&&matches(queryAccess,[byRole[g.role].name,who(g),p.name,...p.groups.map(i=>groups[i])].join(' '))));
 if(accessMode==='people'){
 node.innerHTML=activePeople.map(p=>employeeAccessRow(p,all.filter(x=>member(p,x)))).join('')||empty('Нет сотрудников','Проверьте фильтр или выдайте доступ.');return
 }
 node.innerHTML=`<div class="accessrow headings"><span>Роль LMS</span><span>Кому выдан доступ</span><span>Получатели</span><span>Действия</span></div>`+(rules.map(z=>`<div class="accessrow">
 <div>${button(byRole[z.role].name,'pick',z.role,'link')}<small>${!grantTools(z).length?'Нет доступных инструментов':z.pilot?'Только сводка':'Инструменты · '+grantTools(z).length}</small></div>
 <div>${labelType[z.type]}<small>${who(z)}</small></div>
 ${button(members(z).length+' чел.','members',z.id,'link')}
 <span class="row">${(saved.settings.connected&&saved.settings.agents.length&&members(z).length&&grantTools(z).length?button('Приглашение','instructions',z.id,'link'):'')+button('Отозвать','revoke',z.id,'dangerlink')}</span></div>`).join('')||empty('Нет подходящих правил','Выберите другую роль или нажмите «Выдать доступ».'))
}
function logs(){
 return '<div class="row sectionline"><h2>История изменений</h2><span class="grow"></span>'+button('Начать демо заново','reset-demo','','btn')+'</div><p class="hint">Действия администратора в демоверсии на этом устройстве.</p>'+ (saved.history.map(ev=>'<div class="event"><span>'+esc(ev.time)+'</span><div><b>'+esc(ev.title)+'</b><p>'+esc(ev.text)+'</p></div></div>').join('')||empty('Пока нет изменений','Здесь появятся сохранённые настройки, выдачи и отзывы доступа.'))
}
function repaint(){
 const f=document.activeElement,k=f?.id,pos=f?.selectionStart,op=f?.dataset?.act,id=f?.dataset?.id,sy=$('page').scrollTop;
 $('page').innerHTML=renderHeader()+(tab==='tools'?toolview():tab==='home'?homeView():tab==='access'?accesses():tab==='log'?logs():settingsUI.render(tab,state.settings));
 counts();accessrows();bottom();
 $('page').scrollTop=sy;
 const dest=k?$(k):op?[...$('page').querySelectorAll('[data-act]')].find(x=>x.dataset.act===op&&x.dataset.id===id):null;
 if(dest){dest.focus({preventScroll:true});if(pos!=null&&dest.setSelectionRange)dest.setSelectionRange(pos,pos)}
}
function gotoTab(id){
 selected=[];tab=id;expandedMenu='';document.body.classList.remove('menuopen');renderRail();repaint();$('page').scrollTop=0;
}

let layerSearch='',filterTemp,afterSave='',jumpTarget='';
const closeBox=()=>{modal=null;if($('dialog').open)$('dialog').close()};
const cancelBtn=()=>button('Отмена','dismiss');
const primary=(text,a,disabled=false)=>`<button class="btn primary" data-act="${a}" ${disabled?'disabled':''}>${text}</button>`;
function box(title,content,foot='',sub=''){
 const el=$('dialog');
 el.innerHTML=`<div class="dhead"><div><h2 id="modalHead">${title}</h2>${sub?'<small>'+sub+'</small>':''}</div>${iconBtn('Закрыть','dismiss','','close')}</div><div class="dbody">${content}</div>${foot?'<div class="dfoot">'+foot+'</div>':''}`;
 el.dataset.view=modal.type;
 if(!el.open)el.showModal();
 if($('layerq')&&innerWidth>750)$('layerq').focus({preventScroll:true});
}
function showBox(type,id=''){
 modal={type,id};layerSearch='';
 if(type==='filters')filterTemp=clone(filters);
 drawBox()
}
function roleList(){
 let a=modal.type==='roles'?button(ico('company')+'<span><b>Вся компания</b><small>Общий список разрешённых инструментов</small></span>','pick','company','choice'):'';
 if(modal.type==='access-filter')a=button('Все роли','pick','','choice');
 const list=roles.filter(r=>matches(layerSearch,r.name)&&!(modal.type==='copyrole'&&r.id===role));
 return (!layerSearch?a:'')+['system','custom'].map(k=>{
  const rows=list.filter(r=>r.kind===k);
  return rows.length?'<div class="over">'+(k==='system'?'Основные':'Другие роли LMS')+'</div>'+rows.map(r=>button('<span>'+r.name+'<small>'+forRole(r.id).length+' чел. с ролью · '+usable(r.id,state).length+' инстр.</small></span>'+((modal.type==='pickgrant'?g.role:modal.type==='access-filter'?accessRole:role)===r.id?ico('ok'):''),'pick',r.id,'choice')).join(''):''
 }).join('')||empty('Роль не найдена')
}
function chips(field,labels){
 return `<div class="chips">${Object.entries(labels).map(([v,t])=>button(t,'filter',field+':'+v,'chip '+(filterTemp[field]===v?'on':''))).join('')}</div>`
}
const rule=i=>saved.grants.find(z=>z.id===i);
const ruleNames=ids=>ids.map(id=>byTool[id].name).join(', ');
function listPeople(arr){return '<div class="ppl">'+arr.map(p=>pname(p)).join('')+'</div>'}
function audience(){
 const base=forRole(g.role);
 if(g.type==='all')return base;
 return g.type==='groups'?people.filter(p=>g.ids.some(i=>p.groups.includes(+i))):people.filter(p=>g.ids.includes(p.id));
}
function grantPick(){
 const base=forRole(g.role);
 if(g.type==='all')return info('Доступ будут получать все действующие и будущие пользователи с этой ролью. При снятии роли правило перестанет действовать.');
 const isGroup=g.type==='groups';
 const list=isGroup?groups.map((name,i)=>({id:String(i),name})):base;
 list.sort((a,b)=>Number(g.ids.includes(b.id))-Number(g.ids.includes(a.id)));
 return list.filter(p=>matches(layerSearch,p.name+(isGroup?'':' '+groups[p.groups[0]]))).map(p=>{
 const n=isGroup?base.filter(t=>t.groups.includes(+p.id)).length:1;
 return `<label class="choice"><input type="checkbox" data-act="audience" data-id="${p.id}" ${g.ids.includes(p.id)?'checked':''} ${!n?'disabled':''}>${isGroup?'<span>'+p.name+'<small>С ролью · '+n+' из '+people.filter(t=>t.groups.includes(+p.id)).length+'</small></span>':pname(p)}</label>`
 }).join('')||empty('Ничего не найдено')
}
function grantTools(z){return usable(z.role).filter(t=>!z.pilot||t.id==='get_learning_summary')}
const examplesNote=ts=>ts.some(t=>t.idea)?'<p class="hint">Примеров в наборе · '+ts.filter(t=>t.idea).length+'. Фильтры каталога не влияют на выдачу.</p>':'';
function alreadyGranted(z){
 const needed=grantTools(z).map(t=>t.id);
 return members(z).filter(p=>{
 const prev=saved.grants.filter(y=>y.role===z.role&&member(p,y));
 const covered=new Set(prev.flatMap(y=>grantTools(y).map(t=>t.id)));
 return needed.length>0&&needed.every(id=>covered.has(id));
 });
}
function newRecipients(z){
 const current=members(z);
 if(z.newIds)return current.filter(p=>z.newIds.includes(p.id));
 const existing=new Set(alreadyGranted(z).map(p=>p.id));
 return current.filter(p=>!existing.has(p.id));
}
const inviteReady=(s=saved.settings)=>!!(s.connected&&s.agents?.length);
const issueLabel=n=>g.notify&&n?'Выдать доступ и пригласить':'Выдать доступ';
function changeNotice(el){
 if(!g||modal?.type!=='review')return;
 g.notify=el.checked;
 const n=newRecipients(g).length,hint=$('noticeHint'),submit=$('dialog').querySelector('[data-act="issue"]');
 if(hint)hint.textContent=noticeHint(n);
 if(submit)submit.textContent=issueLabel(n);
}
function noticeHint(n){
 if(!n)return 'Все получатели уже имеют этот набор прав. Повторных писем не будет.';
 return 'Новых получателей · '+n+'. '+(g.notify?'В письме — ссылка для входа в Skillaz. Пароли и токены не передаются.':'Письма не будет. После выдачи можно скопировать инструкцию.');
}
function noticeBlock(){
 const n=newRecipients(g).length;
 return `<div class="spaced">
 <label class="inline"><input type="checkbox" data-act="notify" aria-describedby="noticeHint" ${n&&g.notify?'checked':''} ${n?'':'disabled'}>Уведомить по рабочей почте</label>
 <p id="noticeHint" class="hint" aria-live="polite">${noticeHint(n)}</p>
 ${n?button('Предпросмотр письма','preview-mail','','link'):''}
 </div>`;
}
function mailInfo(){
 const first=newRecipients(g)[0]||members(g)[0];
 const ts=grantTools(g), can=id=>ts.some(t=>t.id===id);
 const sample=[
  ['get_learning_summary','Вам доступна сводка об обучении вашей команды.','Сколько просроченных курсов у моей команды?'],
  ['find_learnings','Вы можете посмотреть прогресс сотрудников в пределах своих прав в LMS.','Кто ещё не закончил вводный курс?'],
  ['find_drafts','Вы можете найти свои черновики курсов и программ.','Какие у меня есть черновики?'],
  ['find_courses','Вы можете искать опубликованные курсы.','Какие курсы есть по управлению командой?'],
  ['get_my_learnings','Вы можете узнать сроки и прогресс по своим курсам.','Какие курсы мне нужно пройти?'],
  ['find_mentees','Вы можете посмотреть список своих подопечных.','Кто сейчас у меня на наставничестве?'],
  ['get_my_onboarding','Вы можете посмотреть задачи своего плана адаптации.','Что в моём плане адаптации на эту неделю?'],
  ['get_my_idp','Вы можете уточнить сроки по своему плану развития.','Какие ближайшие задачи в моём ИПР?'],
  ['find_sessions','Вам доступно расписание тренингов и вебинаров.','На какие занятия ещё есть места?'],
  ['search_help','Вы можете найти инструкцию по работе с LMS.','Как настроить уведомления?']
 ].find(([k])=>can(k)&&!(k==='get_learning_summary'&&g.role!=='manager'));
 const scope=g.pilot?'Вам доступна только сводка об обучении вашей команды.':sample?.[1]||(ts.length?'Вам доступен инструмент «'+ts[0].name+'».':'Инструменты для этой роли отключены.');
 return {name:first?.name||'',role:byRole[g.role].name,scope,question:sample?.[2]||'Какие действия в Skillaz мне доступны?',pilot:!!g.pilot};
}
function grantState(){
 const included=members(g),excluded=audience().filter(p=>!member(p,g)),overlap=alreadyGranted(g);
 const duplicate=included.length>0&&saved.grants.some(y=>y.role===g.role&&(!y.pilot||g.pilot)&&(y.type==='all'||(y.type===g.type&&g.ids.length>0&&g.ids.every(id=>y.ids.includes(id)))));
 return {included,excluded,overlap,duplicate}
}
function refreshGrant(){
 if(!$('grantTotal'))return;
 const {included,excluded,duplicate}=grantState();
 $('grantTotal').innerHTML=duplicate?'Такое правило уже действует':`Получат доступ · <b>${included.length}</b>${excluded.length?' · Без роли '+excluded.length:''}`;
 const btn=$('dialog').querySelector('[data-act="review"]');
 btn.disabled=duplicate||!included.length||!grantTools(g).length;
}
function grantStep(){
 const pilot=g.pilot;
 const types={all:'Вся роль',groups:'Группы',users:'Сотрудники'};
 const actionSet=grantTools(g);
 box(pilot?'Пилот для руководителей':'Выдать доступ',
 `<label class="flabel">Роль в LMS</label>${pilot?'<div class="rolefixed">Руководитель</div>':button(byRole[g.role].name+ico('chevron'),'pickgrant','','btn wide')}
 ${!actionSet.length?info('У этой роли нет включённых инструментов для выбранного сценария. '+button('Настроить инструменты','edit-grant','','link'),'warm'):pilot?info('Только сводка об обучении своей команды. По этому правилу нельзя посмотреть список сотрудников или изменить данные.'): '<details class="toolsummary"><summary>Разрешённые инструменты · '+actionSet.length+'</summary>'+actionSet.map(t=>t.name+(t.idea?' (пример)':'')).join(' · ')+'</details>'+examplesNote(actionSet)}
 <div class="flabel">Кому открыть доступ</div><div class="segments">${Object.entries(types).map(([key,t])=>button(t,'audtype',key,key===g.type?'on':'')).join('')}</div>
 ${g.type==='all'?'':'<p class="hint">'+(g.type==='groups'?'Доступ получат только участники с выбранной ролью. Состав обновляется автоматически.':'В списке только сотрудники, у которых уже есть эта роль.')+'</p>'+search('layerq',layerSearch,g.type==='groups'?'Найти группу':'Найти сотрудника')}
 <div class="choices gchoices" id="choices">${grantPick()}</div>`,
 '<div id="grantTotal"></div><span class="grow"></span>'+cancelBtn()+primary('Проверить список','review'),'Шаг 1 из 2 · Кому разрешить личное подключение');
 refreshGrant()
}
function grantReview(){
 const {included,excluded,overlap}=grantState(),ts=grantTools(g),writes=ts.filter(t=>t.write);
 const wider=included.filter(p=>saved.grants.some(y=>member(p,y)&&grantTools(y).some(t=>!ts.some(k=>k.id===t.id))));
 box('Проверьте получателей',`<h3>${byRole[g.role].name} · ${g.type==='all'?'вся роль':g.type==='groups'?who(g):'поимённо'}</h3>
 <p class="hint">${g.type==='users'?'Доступ действует, пока у сотрудников есть эта роль.':'Новые участники с этой ролью автоматически получат право на подключение.'} ${scopeHint(g.role)}</p>
 <p class="hint">После входа в Skillaz сотрудник увидит разрешённые действия и выберет приложение из списка — ${saved.settings.agents.map(esc).join(', ')}.</p>
 <details class="toolsummary"><summary>${g.pilot?'Только сводка по обучению':'Инструменты · '+ts.length+' · На запись '+writes.length}</summary>${ts.map(t=>t.name+(t.idea?' (пример)':'')).join(' · ')}</details>${examplesNote(ts)}
 ${writes.length?info('В наборе есть действия с изменением данных. Перед их выполнением потребуется подтверждение.','warm'):''}
 ${noticeBlock()}
 <h3 class="spaced">Получатели · ${included.length}</h3>
 ${overlap.length?'<p class="hint">Уже есть доступ по этой роли · '+overlap.length+'. Повторных назначений не будет.</p>':''}
 ${listPeople(included)}
 ${excluded.length?'<details class="toolsummary"><summary>Нет нужной роли · '+excluded.length+'</summary>'+listPeople(excluded)+'</details>':''}
 ${wider.length?info('У '+wider.length+' чел. сохранятся дополнительные права по другим правилам. Посмотреть их можно в «Доступах».','warm'):''}
 <p class="hint">Это демо. Роли в LMS не изменятся, письма не отправятся.</p>`,
 button('Назад','back-grant')+primary(issueLabel(newRecipients(g).length),'issue'),'Шаг 2 из 2 · Доступ и приглашения')
}
function invitation(){
 const {role,question}=mailInfo(),apps=saved.settings.agents;
 const app=apps.includes('OpenCode')?'OpenCode':apps[0];
 return [
  'Администратор разрешил вам подключить Skillaz по роли «'+role+'».',
  g.notify?'1. В письме нажмите «Перейти в Skillaz» и войдите под своей учётной записью LMS.':'1. Войдите в Skillaz под своей учётной записью LMS. В профиле откройте «Подключение агентов».',
  '2. Посмотрите, какие действия разрешил администратор. Выбирать инструменты самостоятельно не нужно.',
  '3. Выберите '+(apps.length>1?'приложение, например '+app+',':'«'+app+'»')+' и подключите в нём Skillaz по инструкции на экране.',
  'Попробуйте спросить «'+question+'»'
 ].join('\n')
}
function beginGrant(pilot=false){
 if(dirty()){afterSave=pilot?'pilot':'grant';showBox('save');return}
 if(!inviteReady()){showBox('inactive');return}
 g={role:pilot||role==='company'?'manager':role,type:'groups',ids:pilot?['5']:[],pilot,notify:true};showBox('grant')
}
function issue(){
 if(!inviteReady()){showBox('inactive');return}
 const {included,duplicate}=grantState();if(!included.length||duplicate||!grantTools(g).length)return;
 const newIds=newRecipients(g).map(p=>p.id);
 const item={...g,id:Date.now().toString(),newIds,notify:g.notify&&newIds.length>0};
 g=item;
 state.grants.unshift(item);saved.grants=clone(state.grants);record('Доступ выдан · '+byRole[g.role].name,who(g)+' · '+included.length+' чел. · '+(item.notify?'Подготовлено приглашений в демо · '+newIds.length:'Без приглашения'));
 accessRole='';queryAccess='';accessMode='rules';gotoTab('access');showBox('done');
}
function drawBox(){
 const {type,id}=modal;
 if(['roles','copyrole','access-filter','pickgrant'].includes(type)){
  box(type==='copyrole'?'Скопировать права из роли':'Выберите роль',search('layerq',layerSearch,'Поиск по ролям')+'<div class="choices" id="choices">'+roleList()+'</div>',type==='pickgrant'?button('Назад','back-grant'):'',roles.length+' роли в LMS');return
 }
 if(type==='filters'){
  box('Фильтры','<h3>Операция</h3>'+chips('op',{all:'Все',read:'Чтение',write:'Запись'})+'<h3>Доступ</h3>'+chips('status',{all:'Все',available:'По правам роли',yes:'Включены',no:'Выключены',locked:'Недоступны'})+'<h3>Модули</h3><div class="fcheck">'+modules.map(m=>`<label class="inline"><input type="checkbox" data-act="fmodule" data-id="${m.id}" ${filterTemp.modules.includes(m.id)?'checked':''}>${m.name}</label>`).join('')+'</div>',button('Сбросить','freset','','link')+'<span class="grow"></span>'+cancelBtn()+primary('Применить','apply'));return
 }
 if(type==='tools'){
  box((pending.on?'Включить':'Выключить')+' инструменты?',`<p>${chosen().name} · ${pending.delta.length} изм.</p>
  ${role==='company'?info('Изменится доступ для всех ролей, в которых используются эти инструменты. Назначенные права роли сохранятся.','warm'):''}
  ${pending.extra.length?info(pending.on?'Для работы выбранных инструментов понадобятся и другие разрешения.':'Зависимые инструменты тоже отключатся.','warm'):''}
  <ul>${pending.delta.map(k=>'<li>'+byTool[k].name+(pending.extra.includes(k)?' · связано с выбором':'')+(byTool[k].write?' · запись':'')+'</li>').join('')}</ul>`,cancelBtn()+primary(pending.on?'Включить':'Выключить','apply-tools'));return
 }
 if(type==='copy-check'){
  const source=byRole[id];const list=state.sets[id].filter(k=>chosen().rights.includes(k)&&state.sets.company.includes(k));
  pending=list;
  box('Скопировать права?',`<p>Роль «${chosen().name}» получит совместимые настройки роли «${source.name}». Текущий набор будет заменён. Получатели останутся прежними.</p>
  <div class="spaced">Включатся · ${diff(list,state.sets[role]).length}</div><p class="hint">${ruleNames(diff(list,state.sets[role]))}</p>
  <div class="spaced">Отключатся · ${diff(state.sets[role],list).length}</div><p class="hint">${ruleNames(diff(state.sets[role],list))}</p>
  <p class="spaced">Не подходят по правам · ${diff(state.sets[id],list).length}</p>`,cancelBtn()+primary('Скопировать','apply-copy'));return
 }
 if(type==='grant'){grantStep();return}
 if(type==='review'){grantReview();return}
 if(type==='reset-demo'){
  box('Начать демо заново?', '<p>В этом браузере восстановятся исходные роли, подключения и правила. История и ваши изменения в демоверсии будут удалены.</p>',cancelBtn()+button('Начать заново','confirm-reset','','btn red'));return
 }
 if(type==='done'||type==='instructions'){
  if(type==='instructions')g=rule(id);
  if(!inviteReady()){showBox('inactive');return}
  const notice=g.notify?'Приглашений подготовлено в демо · '+g.newIds.length+'. Письма не отправлялись.':g.newIds?.length===0?'У всех участников уже был этот набор прав. Повторных приглашений нет.':'Без приглашения по почте. Передайте сотрудникам инструкцию.';
  box(type==='done'?'Доступ выдан в демо':'Инструкция для сотрудников',`<div class="successrow">${ico('ok')}<b>${byRole[g.role].name} · ${members(g).length} чел.</b></div>
  <p class="hint">${notice}</p>
  ${button(g.notify?ico('mail')+' Открыть письмо как сотрудник':'Открыть профиль сотрудника','preview-mail','','btn')}
  ${type==='done'?'<p class="hint spaced">Чтобы вернуться к инструкции, откройте «Доступы» и нажмите «Приглашение» в строке правила.</p>':''}
  <label class="flabel" for="instructions">Как подключить Skillaz</label>
  <textarea readonly id="instructions" rows="8">${esc(invitation())}</textarea>
  ${button(ico('copy')+'Скопировать инструкцию','invitation','','plain')}
  `,primary('К доступам','dismiss'));return
 }
 if(type==='save'){
  const names=changed().map(k=>k==='company'?'Вся компания':byRole[k].name);
  box(afterSave?'Сначала сохраните настройки':'Сохранить изменения?',`<p>Изменения применятся к действующим правилам. Чтобы подключить людей вне этих правил, нажмите «Выдать доступ».</p>
  ${changedSettings()?'<h3 class="spaced">Параметры подключения</h3><p class="hint">'+(inviteReady(state.settings)?'Личные подключения по приглашению разрешены. Приложения — '+state.settings.agents.map(esc).join(', ')+'.':state.settings.connected?'Приложения не выбраны. Новые подключения недоступны.':'Личные подключения по приглашению отключены.')+' Скрытие имён '+(state.settings.mask?'включено':'отключено')+'.</p>':''}
  ${changed().map((k,i)=>'<h3 class="spaced">'+names[i]+' · '+(k==='company'?grantCountAll():grantCount(k))+' чел.</h3>'+[['Включить',diff(state.sets[k],saved.sets[k])],['Выключить',diff(saved.sets[k],state.sets[k])]].map(([t,ids])=>ids.length?'<p class="hint"><b>'+t+' · '+ids.length+'</b><br>'+ruleNames(ids)+'</p>':'').join('')).join('')}
  ${info('Изменения сохраняются только в этом браузере.')}`,cancelBtn()+primary(afterSave?'Сохранить и продолжить':'Сохранить','commit'));return
 }
 if(type==='members'||type==='revoke'){
  const z=rule(id),arr=members(z),other=arr.filter(p=>saved.grants.some(x=>x.id!==id&&member(p,x)));
  box(type==='members'?'Получатели · '+arr.length:'Отозвать правило доступа?',`<h3>${byRole[z.role].name} · ${labelType[z.type]}</h3><p class="hint">${who(z)}</p>
  <details class="toolsummary"><summary>Инструменты · ${grantTools(z).length}</summary>${ruleNames(grantTools(z).map(t=>t.id))||'Действия по роли отключены'}</details>
  ${type==='revoke'?info('Потеряют доступ по этому правилу · '+arr.length+'. Другие правила останутся у '+other.length+' чел.','warm'):''}
  ${listPeople(arr)}`,type==='revoke'?cancelBtn()+button('Отозвать','confirm-revoke',id,'btn red'):button('Закрыть','dismiss')+(inviteReady()&&grantTools(z).length&&arr.length?button('Инструкция для сотрудников','instructions',id,'btn primary'):''));return
 }
 if(type==='sources'){
  const p=people[+id];box('Источники доступа',pname(p)+saved.grants.filter(z=>member(p,z)).map(z=>'<div class="source"><b>'+byRole[z.role].name+' · '+labelType[z.type]+'</b><p>'+who(z)+'</p><p class="hint">'+(ruleNames(grantTools(z).map(t=>t.id))||'Все действия отключены')+'</p></div>').join(''),button('Закрыть','dismiss'));return
 }
 if(type==='inactive'){
  const disabled=!saved.settings.connected;
  box(disabled?'Подключения по приглашению отключены':'Нет разрешённых приложений',
   info((disabled?'В настройках разрешите личные подключения по приглашению из LMS. ':'')+(!saved.settings.agents?.length?'Выберите хотя бы одно приложение для сотрудников. ':'')+'Сохраните настройки и вернитесь к выдаче доступа.'),
   cancelBtn()+primary('Настройки','open-settings'));return
 }
 if(type==='how'||type==='help'){
 box('Как выдать доступ',`<div class="plan">
 <h3>1. Разрешите личные подключения</h3><p>Включите подключение по приглашению и выберите приложения, которыми смогут пользоваться сотрудники. ${button('Параметры подключения','open-settings','','link')}</p>
 <h3>2. Настройте действия для роли</h3><p>В «Инструментах» выберите роль и сохраните разрешённые действия. Сотрудник получит готовый набор в пределах своих прав в LMS.</p>
 <h3>3. Пригласите сотрудников</h3><p>Нажмите «Выдать доступ», выберите всю роль, группы или отдельных сотрудников. Проверьте письмо и нажмите «Выдать доступ и пригласить». В письме только ссылка на страницу Skillaz и инструкция. Токенов и паролей в нём нет.</p>
 <h3>4. Сотрудник подключит приложение</h3><p>Он нажмёт «Перейти в Skillaz», войдёт под своей учётной записью LMS и увидит разрешённые действия. Затем выберет доступное приложение, например OpenCode, и подключит в нём Skillaz по инструкции.</p></div>
 <a href="./guide/" target="_blank" rel="noopener noreferrer">Открыть подробный гайд ↗</a>`,button('Запустить пилот','pilot')+primary('Выдать доступ','grant'));return
 }
}

// Isolated walkthrough. No network, email, authentication or actual secrets.
function employeeAccessRow(p,grants){
 const available=grants.filter(z=>grantTools(z).length);
 const linked=saved.settings.people.filter(z=>z.name===p.name&&z.status==='active');
 const invited=available.some(z=>z.notify&&z.newIds?.includes(p.id));
 const badge=!available.length?pill('Нет действий','warm'):linked.length?pill('Подключено','green'):invited?pill('Приглашён','blue'):pill('Доступ выдан');
 const pick=available[0];
 return `<div class="accessrow personrow"><div>${pname(p)}</div><div>${uniq(grants.map(z=>byRole[z.role].name)).join(', ')}</div>
 <div>${badge}<small>${linked.length?uniq(linked.map(x=>esc(x.agent))).join(', '):invited?'Письмо на рабочую почту':'Без подключения'}</small></div>
 <div class="accessLinks">${pick&&saved.settings.connected&&saved.settings.agents.length?button('Путь сотрудника','experience',p.id+'|'+pick.id,'link'):''}${button('Источники доступа','sources',p.id,'link')}</div></div>`
}
const walk=(()=>{
 const root=$('walk');
 const $w=x=>root.querySelector(x);
 const demoUser=()=>({name:'Игорь Белов',role:'Руководитель',scope:'Вам доступна только сводка об обучении вашей команды.',question:'Сколько просроченных курсов у моей команды?',pilot:true});
 const agentList=['Codex','Claude Code','OpenCode','Другой клиент MCP'];
 const docs=['https://developers.openai.com/codex/mcp/','https://code.claude.com/docs/en/mcp','https://opencode.ai/docs/mcp-servers/'];
 const files=['~/.codex/config.toml','.mcp.json','opencode.jsonc','Настройки MCP'];
 const configs=[
 '[mcp_servers.skillaz]\nurl = "https://lms.example.org/api/mcp"\nbearer_token_env_var = "SKILLAZ_TOKEN"',
 '{\n  "mcpServers": {\n    "skillaz": {\n      "type": "http",\n      "url": "https://lms.example.org/api/mcp",\n      "headers": {"Authorization": "Bearer '+ '$' +'{SKILLAZ_TOKEN}"}\n    }\n  }\n}',
 '{\n  "mcp": {\n    "servers": {\n      "skillaz": {\n        "type": "remote", "oauth": false,\n        "url": "https://lms.example.org/api/mcp",\n        "headers": {"Authorization": "Bearer {env:SKILLAZ_TOKEN}"}\n      }\n    }\n  }\n}',
 'Streamable HTTP · https://lms.example.org/api/mcp\nAuthorization · Bearer <личный токен>'
 ];
 const how=[
  'Откройте настройки MCP в Codex и перейдите к config.toml. Добавьте секцию Skillaz.',
  'Добавьте сервер Skillaz в настройки MCP проекта Claude Code. Подтвердите доверенный сервер при запуске.',
  'Откройте конфигурацию OpenCode и добавьте сервер Skillaz в раздел mcp.servers.',
  'Найдите добавление удалённого MCP-сервера в приложении. Проверьте поддержку HTTP и авторизации Bearer.'
 ];
 const ctl=(label,id,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-w="${id}" ${attrs}>${label}</button>`;
 const mark=(n=1)=>`<span class="wcheck" data-tick="${n}">${ico('ok')}</span>`;
 const card=(s,cls='')=>`<section class="wcard ${cls}">${s}</section>`;
 const row=(s,cls='',cue='')=>`<div class="wrow ${cls}" ${cue?'data-cue="'+cue+'"':''}>${s}</div>`;
 const gap='<span class="grow"></span>';
 const tick=()=>'<span class="wgreen">'+ico('ok')+'</span>';
 const logo='<span class="wlogo" aria-label="Skillaz"></span>';
 const personTag=()=>`<span class="wprofile">${esc(info.name)} · ${esc(info.role)}</span>`;
 const frame=(title,body)=>card(row(logo+gap+'<span>Настройки · MCP</span>','whead')+'<h3>'+title+'</h3>'+body);
 const bottom=(s)=>row(s,'wfoot');
 const btnNext=(s,at='')=>ctl(s,'next','btn primary',at?'data-cue="'+at+'"':'');
 const stateText=(s)=>'<span class="wsmall">'+s+'</span>';
 const onFlag=(text,at=1)=>`<span class="won" data-reveal="${at}">${tick()}${text}</span>`;
 const steps=['Приложения','Набор действий','Получатели','Приглашение','Письмо','Личный кабинет','Инструкция','Первый запрос','Статусы'];
 const seconds=[7,8,8,8,9.5,9.5,12,10,8];
 const pointer=`<svg id="wPointer" viewBox="0 0 25 29" width="25" height="29" aria-hidden="true"><path d="M2 2L22 15L13 16L10 26Z" fill="#152749" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
 let step=0,auto=true,running=false,done=false,frameId=0,elapsed=0,prev=0,rate=1,info,apps,app,toolsFor,days,linkedRule,hasToken=false,seen=false,fromReview=false;
 function data(){
  return [
   ['Выбрать приложения','Администратор выбирает приложения и срок подключения в настройках Skillaz. Сотрудник сам решит, каким из них пользоваться.','Это общая настройка компании. Её достаточно сделать один раз.'],
   ['Что сможет делать ИИ','Для роли «Руководитель» включаем сводку по обучению. Для пилота достаточно одного действия.','До выбора получателей новое правило никому не выдано.'],
   ['Кому выдать доступ','Нажимаем «Выдать доступ», выбираем роль и группу «Пилот». У трёх из пяти человек есть нужная роль.','Остальные двое не получат ни доступа, ни письма.'],
   ['Как пригласить людей','Проверяем список и оставляем галочку «Уведомить по рабочей почте». После подтверждения у каждого будет своё приглашение.','У сотрудника появится право на подключение. Приложение он выберет сам.'],
   ['Что приходит на почту',info.name+' получает письмо. Кнопка ведёт на личную страницу Skillaz. Для входа нужен свой рабочий аккаунт.','В письме нет токена. Пересылка письма не передаёт права другому человеку.'],
   ['Как выбрать приложение','После входа в Skillaz сотрудник видит доступные действия. Можно выбрать любое разрешённое приложение, которым он уже пользуется.','Набор действий задан администратором. Подключать каждую функцию отдельно не нужно.'],
   ['Как подключить '+app,'Skillaz показывает инструкцию для выбранного приложения. Сотрудник один раз создаёт личный токен и добавляет подключение в '+app+'.','Токен хранится у владельца. Его нельзя отправлять в переписку или вставлять в запрос к ИИ.'],
   ['Первый вопрос в '+app,'Сотрудник пишет в своём приложении. Skillaz проверяет его доступ при запросе и возвращает разрешённые данные.',info.pilot?'В пилоте видна общая сводка. Запросить фамилии или изменить срок курса нельзя.':'Права приложения ограничены доступом сотрудника в LMS.'],
   ['Как понять, кто подключился','Администратор открывает список сотрудников в разделе «Доступы». Статус меняется после первого успешного обращения из приложения.','Отзыв правила закрывает выданные через него права. Другие правила продолжают действовать.']
  ][step]
 }
 function settingScreen(){
  return frame('Подключение по приглашению',
   row(`<span class="wswitch" data-tick="1" data-cue="a"></span>Разрешить личные подключения из LMS`)+
   '<h4>Разрешённые приложения</h4>'+row(agentList.slice(0,3).map((a,i)=>`<span class="woption" ${i===2?'data-cue="b"':''}>${mark(i===2?2:0)}${a}</span>`).join(''),'wspread')+
   '<h4>Максимальный срок подключения</h4>'+row('<span>7 дней</span><span>30 дней</span><b class="wtag">90 дней</b>','wspread')+
   bottom(onFlag('Сохранено',3)+gap+btnNext('Сохранить','c')))
 }
 function roleScreen(){
  return frame('Инструменты',row(ico('team')+'Руководитель'+gap+ico('chevron'),'wfield')+
   row(ico('search')+'<span id="wType"></span>','wfield wsearch')+
   '<div class="wgroup"><b>Обучение · Прохождения и отчёты</b>'+row('<div>Сводка по обучению<small>Только по своей команде</small></div>'+gap+pill('Чтение')+'<span class="wswitch" data-tick="1" data-cue="a"></span>')+'</div>'+
   bottom(onFlag('Набор сохранён',2)+gap+btnNext('Сохранить','b')))
 }
 function groupScreen(){
  return card(row('<h3>Выдать доступ</h3>'+gap+stateText('Шаг 1 из 2'))+
   '<h4>Роль в LMS</h4>'+row(ico('team')+'Руководитель'+gap+ico('chevron'),'wfield')+
   '<h4>Кому открыть доступ</h4><div class="wsegments"><span>Вся роль</span><b data-cue="a">Группы</b><span>Сотрудники</span></div>'+
   row(mark(2)+'<span>Пилот<small>С ролью · 3 из 5</small></span>','wchoice','b')+
   row(mark(9)+'<span>Отдел продаж<small>С ролью · 2 из 10</small></span>','wchoice')+
   bottom('<span data-reveal="2">Получат доступ · <b>3</b></span>'+gap+btnNext('Проверить список','c')))
 }
 function reviewScreen(){
  return card(row('<h3>Проверьте получателей</h3>'+gap+stateText('Шаг 2 из 2'))+
   '<p>Руководитель · Пилот</p>'+stateText('Только сводка по обучению · 3 получателя')+
   [3,6,9].map(k=>row(avatar(people[k])+people[k].name+gap+tick(),'wlite')).join('')+
   row(mark(0)+'<div>Уведомить по рабочей почте<small>Три письма со ссылкой на Skillaz</small></div>','wchoice','a')+
   bottom(onFlag('Приглашены · 3',2)+gap+btnNext('Выдать доступ и пригласить','b')))
 }
 function mailScreen(){
  return card(row('<span class="wmailmark">'+ico('mail')+'</span> <b>Рабочая почта</b>'+gap+stateText('Входящие'),'whead')+
   '<h3>Вам открыли доступ к Skillaz из ИИ-приложения</h3>'+
   row('<span class="wsymbol"></span><div><b>Skillaz</b><small>Кому · '+esc(info.name)+'</small></div>','wsender')+
   '<p>'+esc(info.name.split(' ')[0])+', здравствуйте! '+esc(info.scope)+'</p>'+
   '<p>Войдите в Skillaz, выберите приложение и подключите его по инструкции. Затем задайте первый вопрос.</p>'+
   '<div class="wexample">«'+esc(info.question)+'»</div>'+
   row(btnNext('Перейти в Skillaz','a')+stateText('Нужен вход в LMS'),'wmailgo'),'wmail')
 }
 function appLogo(a){
  const n=agentList.indexOf(a);
  return `<span class="wappicon wapp${n}" aria-hidden="true">${['⌘','✳','▣','+'][n]||'+'}</span>`;
 }
 function configScreen(){
  const k=agentList.indexOf(app);
  const validity=days==='forever'?'Без ограничения срока':days+' дней';
  return card(row(appLogo(app)+'<h3>'+esc(app)+'</h3>'+gap+stateText(validity),'whead')+
   '<div class="wline"><b>1. Создайте личный токен в Skillaz</b><small>Сохраните его в переменной окружения SKILLAZ_TOKEN на своём устройстве.</small></div>'+
   row(ctl(hasToken?'Токен создан · демо':'Создать токен','token','btn', 'data-cue="a" id="wToken"')+'<code id="wMask" hidden>•••• •••• DEMO</code>','wtokenbar')+
   '<div class="wline"><b>2. Добавьте настройки в '+esc(app)+'</b><small>'+how[k]+'</small></div>'+
   (auto?row(ico('copy')+esc(files[k])+gap+onFlag('Добавлено в демо',2),'wconfig','b'):
    `<details class="wcode"><summary>Пример · ${esc(files[k])}</summary><pre>${esc(configs[k])}</pre><small>В примере вымышленный адрес. Реальные настройки выдаст ваша LMS.</small>${docs[k]?'<a href="'+docs[k]+'" target="_blank" rel="noopener noreferrer">Инструкция '+esc(app)+' ↗</a>':''}</details>`)+
   '<div class="wline"><b>3. Перезапустите приложение</b><small>В списке серверов MCP найдите Skillaz и проверьте соединение.</small></div>'+
   bottom(stateText('Пример без выдачи ключа')+gap+ctl('Проверить в демо','test','btn primary','id="wTest" data-cue="c" '+(hasToken?'':'disabled'))))
 }
 function sampleAnswer(){
  if(info.question.includes('просроченных'))return '<b>У вашей команды 7 просроченных курсов.</b><div class="wstats"><span><strong>4</strong> ещё не начали</span><span><strong>3</strong> в процессе</span></div>';
  if(info.question.includes('нужно пройти'))return 'На этой неделе у вас два курса. До среды пройдите «Работа в команде», до пятницы — «Обратная связь».';
  if(info.question.includes('черновики'))return 'В ваших черновиках два курса — «Первые дни в команде» и «Как вести переговоры».';
  if(info.question.includes('управлению'))return 'В каталоге доступен курс «Основы управления командой».';
  if(info.question.includes('не закончил'))return 'Вводный курс ещё не завершили «Сотрудник 15» и «Сотрудник 26».';
  if(info.question.includes('на наставничестве'))return 'У вас два подопечных — «Сотрудник 17» и «Сотрудник 23».';
  if(info.question.includes('адаптации'))return 'На этой неделе запланировано знакомство с руководителем и вводный курс.';
  if(info.question.includes('ИПР'))return 'Ближайшая задача — до пятницы обсудить итоги практики с наставником.';
  if(info.question.includes('занятия'))return 'Остались места на вебинар «Развивающая обратная связь».';
  if(info.question.includes('уведомления'))return 'Откройте справку LMS и выберите раздел «Уведомления».';
  return esc(info.scope)
 }
 function resultScreen(){
  return card(row(appLogo(app)+'<b>'+esc(app)+'</b>'+gap+pill('Skillaz подключён','green'),'whead')+
   '<small>Пример диалога в приложении сотрудника</small><div class="wquery"><span id="wType"></span></div>'+
   '<div data-reveal="1" class="wanswer">'+row('<span class="wsymbol"></span><b>Skillaz</b>')+sampleAnswer()+'</div>'+
   (info.pilot?'<div data-reveal="2" class="wdeny">'+ico('lock')+' Доступна общая сводка без фамилий и действий с курсами.</div>':'')+
   (!auto?bottom(ctl('Другое приложение','choose')+gap+ctl('Готово','close','btn primary')):''),'wresult')
 }
 function summaryScreen(){
  return frame('Доступы',row('<div class="wsegments"><span>Правила</span><b data-cue="a">Сотрудники</b></div>')+
   row(ico('search')+'Пилот','wfield wsearch')+[3,6,9].map((k,i)=>row(avatar(people[k])+'<div>'+people[k].name+'<small>Руководитель</small></div>'+gap+(i?pill('Приглашён','blue'):'<span data-cue="b" id="wConnected">'+pill('Приглашён','blue')+'</span>'),'wstatus')).join('')+
   bottom(gap+ctl('Попробовать самому','manual','btn primary')))
 }
 const screens=[settingScreen,roleScreen,groupScreen,reviewScreen,mailScreen,appStep,configScreen,resultScreen,summaryScreen];
 const cues=[
  [[1.7,'a'],[3.5,'b'],[5.4,'c']],[[3.2,'a'],[5.65,'b']],[[1,'a'],[2.7,'b'],[5.9,'c']],[[2.15,'a'],[5.3,'b']],[[8,'a']],[[3.45,'a'],[7.7,'b']],[[2,'a'],[6.15,'b'],[10,'c']],[[3,''],[6,'']],[[1,'a'],[2.7,'b']]
 ];

 let cueIndex=-1, dateMode='90', userStep=false;
 const elapsedView=()=> Math.round((seconds.slice(0,step).reduce((a,b)=>a+b,0)+elapsed));
 const duration=seconds.reduce((a,b)=>a+b,0);
 const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 function appStep(){
  const rules=linkedRule?grantTools(linkedRule):toolsFor;
  return card(row(logo+gap+personTag(),'whead')+'<h3>Подключение ИИ-приложения</h3>'+
   row(ico('lock')+'<div>'+esc(info.scope)+(rules.length>1?`<details><summary>Все действия · ${rules.length}</summary>${rules.map(t=>esc(t.name)).join(' · ')}</details>`:'')+'</div>','wrights')+
   '<h4>Выберите приложение</h4><div class="wapps">'+apps.map(a=>ctl(appLogo(a)+esc(a)+gap+'<span class="wradio"></span>','app-'+agentList.indexOf(a),'wapp',a===app?'data-appchoice data-cue="a"':'')).join('')+'</div>'+
   bottom('<label class="wdays">Срок <select aria-label="Срок подключения" id="wDays">'+['7','30','90','forever'].filter(d=>dateMode==='forever'||Number(d)<=Number(dateMode)).map(d=>'<option value="'+d+'" '+(days===d?'selected':'')+'>'+(d==='forever'?'Без ограничения':d+' дней')+'</option>').join('')+'</select></label>'+gap+btnNext('К инструкции','b')))
 }
 function loginScreen(){
  return card(row(logo+gap+pill('Демо'),'whead')+'<h3>Войдите в Skillaz</h3><p>Откройте приглашение под своей учётной записью LMS. Для примера выбрана учётная запись получателя.</p>'+row(avatar({id:3,name:info.name})+'<div><b>'+esc(info.name)+'</b><small>'+esc(info.role)+'</small></div>','wlogin')+bottom(btnNext('Продолжить как '+esc(info.name.split(' ')[0]))),'wloginbox')
 }
 const currentStatus=()=>step===4?'Рабочая почта':step===7?app:step>=5&&step<=6?'Личный кабинет':'Настройки MCP';
 function draw(){
  cancelAnimationFrame(frameId);prev=0;elapsed=0;cueIndex=-1;done=false;
  const isEmp=step>=4&&step<=7;
  const [title,subtitle,hint]=data();
  const pos=auto?step+1:step-3;
  const stages=auto?steps:steps.slice(4,8);
  const trail=stages.map((s,i)=>ctl('<span><i></i></span>', 'jump-'+(auto?i:i+4),'wdot '+(i+1<pos?'past':i+1===pos?'here':''),'aria-label="'+s+'" title="'+s+'" '+(i+1===pos?'aria-current="step"':''))).join('');
  root.className=(isEmp?'wemployee ':'')+(auto?'auto':'manual');
  root.innerHTML=`<header class="wtop">
    <div class="wtabs">${ctl('Администратор','admin','', 'aria-pressed="'+!isEmp+'"')}${ctl('Сотрудник','employee','', 'aria-pressed="'+isEmp+'"')}</div>
    ${gap}<small>${auto?'Автодемо · без отправки писем':fromReview?'Предпросмотр приглашения':'Демонстрация подключения'}</small>
    ${ctl(ico('close'),'close','ic','aria-label="Закрыть показ"')}
    </header>
    <div class="wbody"><section class="wcaption" aria-live="polite">
    <div class="wstep">${pos} из ${stages.length} <span>·</span> ${currentStatus()}</div>
    <h2 id="walkTitle" tabindex="-1">${title}</h2><p>${subtitle}</p>
    <div class="wcall">${ico(isEmp?'lock':'info')}<span>${hint}</span></div>
    </section>
    <div class="wstage">${userStep?loginScreen():screens[step]()}${auto?pointer:''}</div></div>
    <div class="wcontrols">${auto?`<div class="wtrack">${trail}</div>
    <div class="wbuttons">
    ${ctl('','pause','btn wplay','id="wPlay"')}
    ${ctl('1×','speed','wspeed','aria-label="Скорость воспроизведения"')}
    <span id="wTime"></span>${gap}
    ${step<4?ctl('Сразу к письму →','employee','link wskip'):''}
    ${ctl(ico('back'),'prev','btn warrow','aria-label="Предыдущий шаг" '+(!step?'disabled':''))}
    ${ctl(ico('back'),'next','btn warrow wnext','aria-label="Следующий шаг" '+(step===8?'disabled':''))}
    </div>`:`<div class="wbuttons">
    ${ctl(ico('back')+(step===4&&!userStep?'Закрыть':'Назад'),step===4&&!userStep?'close':'prev','plain')}
    ${gap}${step===7&&linkedRule&&seen?ctl('К статусам','statuses','btn'):ctl('<span class="playshape"></span>Смотреть всё','replay','link')}
    </div>`}</div>`;
  if(!root.open){root.showModal();$w("#walkTitle").focus({preventScroll:true})}
  $w('.wbody').scrollTop=0;
  if(auto){
   $w('[data-w="speed"]').textContent=String(rate).replace('.',',')+'×';
   if(!running)elapsed=seconds[step]-.75;
   updatePlay();paint();if(running)frameId=requestAnimationFrame(loop)
  }else{
   flag(9);if(step===7)$w('#wType').textContent=info.question;
  }
 }
 function updatePlay(){
  const el=$w('#wPlay');if(!el)return;
  el.innerHTML=(running?'<span class="pauseshape"></span>':'<span class="playshape"></span>')+(done?'Повторить':running?'Пауза':'Продолжить');
 }
 function flag(n){
  root.querySelectorAll('[data-tick]').forEach(x=>x.classList.toggle('on',+x.dataset.tick<=n));
  root.querySelectorAll('[data-reveal]').forEach(x=>x.classList.toggle('shown',+x.dataset.reveal<=n));
  $w('[data-appchoice]')?.classList.toggle('chosen',n>=1);
  if(auto&&step===6&&n>=1)revealToken();
  if(auto&&step===5&&n===0&&$w('.wprofile'))$w('.wprofile').textContent='Вход выполнен · '+info.name;
  if(step===8&&n>=2)$w('#wConnected').innerHTML=pill('Подключено · '+app,'green');
 }
 function revealToken(){
  $w('#wMask').hidden=false;
  const key=$w('#wToken');key.textContent='Токен создан · демо';key.disabled=true;
  $w('#wTest').disabled=false
 }
 function paint(){
  const fraction=Math.min(elapsed/seconds[step],1);
  $w('.wdot.here i').style.transform='scaleX('+fraction+')';
  $w('#wTime').textContent=clock(elapsedView())+' / '+clock(duration);
  const seq=cues[step];
  const n=seq.filter(a=>elapsed>=a[0]).length;
  if(n!==cueIndex){
   cueIndex=n;flag(n);
   const item=seq[n-1];
   if(item?.[1]){
    const target=$w('[data-cue="'+item[1]+'"]');
    if(target&&elapsed-item[0]<.35) {
     target.classList.remove('wcued');target.classList.add('wcued')
    }
   }
  }
  const input=$w('#wType');
  if(input){
   const text=step===1?'Сводка':info.question;
   const letters=text.slice(0,Math.max(0,Math.ceil(text.length*(elapsed-.35)/(step===1?1.5:2.25))));
   if(input.textContent!==letters)input.textContent=letters;
  }
  const cursor=$w('#wPointer');
  const j=seq.findIndex(a=>a[0]+.5>=elapsed);
  if(j<0||!seq[j][1]||matchMedia('(prefers-reduced-motion: reduce)').matches){cursor.hidden=true;return}
  const stage=$w('.wstage'),sr=stage.getBoundingClientRect();
  const point=key=>{
   const el=$w('[data-cue="'+key+'"]');
   if(!el)return [sr.width*.75,sr.height*.8];
   const r=el.getBoundingClientRect();
   return [r.left-sr.left+Math.min(r.width*.54,82),r.top-sr.top+r.height*.54];
  };
  const [targetTime,target]=seq[j],to=point(target),from=j?point(seq[j-1][1]):[sr.width*.82,sr.height*.66];
  const d=targetTime-elapsed;
  cursor.hidden=d>1.3;
  const part=Math.max(0,Math.min(1,1-d/1.26)),ease=part*part*(3-2*part);
  const [x,y]=to.map((v,i)=>from[i]+(v-from[i])*ease);
  cursor.style.transform='translate('+x+'px,'+y+'px) scale('+(Math.abs(d)<.12?.78:1)+')';
 }
 function loop(now){
  if(!running||!auto||!root.open)return;
  if(!document.hidden&&prev)elapsed+=Math.min(.2,(now-prev)/1000)*rate;
  prev=now;
  if(elapsed>=seconds[step]){
   if(step<8){step++;draw();return}
   elapsed=seconds[step];done=true;running=false;updatePlay();
  }
  paint();if(running)frameId=requestAnimationFrame(loop)
 }
 function pause(){
  if(done){start();return}
  running=!running;prev=0;cancelAnimationFrame(frameId);updatePlay();
  if(running)frameId=requestAnimationFrame(loop)
 }
 function move(n){
  if(n<0||n>8)return;
  userStep=false;step=n;hasToken=false;
  if(!auto&&n===4)seen=false;
  if(done)running=true;
  draw()
 }
 function close(clearRoute=true){
  running=false;cancelAnimationFrame(frameId);
  if(root.open)root.close();
  root.innerHTML='';
  if(clearRoute&&['#demo','#mail'].includes(location.hash))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 }
 function init(){
  info=demoUser();apps=agentList.slice(0,3);app='OpenCode';days=dateMode='90';
  rate=1;seen=hasToken=userStep=fromReview=false;toolsFor=[byTool.get_learning_summary];linkedRule=null
 }
 function start(n=0){init();auto=running=true;step=n;draw()}
 function mail(){init();auto=running=false;step=4;draw()}
 function preview(z=g,p=null){
  init();auto=running=false;
  const prior=g;g=z;
  info=mailInfo();g=prior;if(p)info.name=p.name;
  toolsFor=grantTools(z);
  apps=agentList.filter(a=>saved.settings.agents.includes(a));
  if(!apps.length||!saved.settings.connected||!toolsFor.length){showBox('inactive');return}
  dateMode=days=String(saved.settings.days);app=apps.includes('OpenCode')?'OpenCode':apps[0];
  fromReview=modal?.type==='review';
  linkedRule=fromReview?null:rule(z.id)||null;
  step=linkedRule&&!z.notify?5:4;
  draw()
 }
 function latest(){
  const z=saved.grants.find(z=>z.newIds?.length&&grantTools(z).length&&members(z).length);
  if(z&&inviteReady())preview(z);else mail()
 }
 function person(id){
  const [pid,rid]=id.split('|'),z=rule(rid),p=people[Number(pid)];
  if(p&&z&&member(p,z))preview(z,p)
 }
 function connect(){
  if(auto||!hasToken)return;
  if(linkedRule){
   const p=members(linkedRule).find(v=>v.name===info.name);
   if(!p||!inviteReady(saved.settings)||!saved.settings.agents.includes(app)||!grantTools(linkedRule).length)return;
   const today=new Date(),date=n=>{const d=new Date(today);d.setDate(d.getDate()+n);return d.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})};
   const existing=saved.settings.people.find(z=>z.name===info.name&&z.agent===app&&z.status==='active'&&z.ruleId===linkedRule.id);
   if(!existing){
    const row={id:'try'+Date.now(),ruleId:linkedRule.id,name:info.name,agent:app,title:'Личное подключение · '+info.role,created:date(0),expires:days==='forever'?'без ограничения':date(Number(days)),last:date(0),status:'active'};
    saved.settings.people.unshift(row);state.settings.people.unshift(clone(row));record('Подключено в демо · '+app,info.name+' · '+info.role);accessrows();
   }
   seen=true
  }
  move(7)
 }
 function manualPilot(){close();closeBox();beginGrant(true)}
 function employee(){if(auto){move(4)}else if(fromReview||linkedRule){move(4)}else mail()}
 function next(){
  if(auto){if(step<8)move(step+1);return}
  if(step===4&&!userStep){userStep=true;draw();$w('#walkTitle').textContent='Вход под своим именем';$w('.wcaption p').textContent='Skillaz сверяет рабочую учётную запись с получателем приглашения.';return}
  if(step===4||step===5)move(step+1);
 }
 function back(){
  if(userStep){userStep=false;draw();return}
  if(step===0||(!auto&&step===4))return;
  move(step-1)
 }
 root.addEventListener('cancel',e=>{e.preventDefault();close()});
 root.addEventListener('change',e=>{if(e.target.id==='wDays')days=e.target.value});
 root.addEventListener('click',e=>{
  const target=e.target.closest('button[data-w]');if(!target)return;
  const id=target.dataset.w;
  if(id.startsWith('app-')){
   app=agentList[+id.split('-')[1]];if(auto){elapsed=4;prev=0}
   root.querySelectorAll('.wapp').forEach(x=>{x.classList.toggle('chosen',x===target);x.toggleAttribute('data-appchoice',x===target);if(x===target)x.dataset.cue='a';else delete x.dataset.cue});return
  }
  if(id.startsWith('jump-')){move(+id.split('-')[1]);return}
  switch(id){
   case 'close':close();return;
   case 'admin':if(auto)move(0);else close();return;
   case 'employee':employee();return;
   case 'replay':start();return;
   case 'pause':pause();return;
   case 'speed':rate=rate===1?1.5:rate===1.5?2:rate===2?.75:1;target.textContent=String(rate).replace('.',',')+'×';return;
   case 'prev':back();return;
   case 'next':next();return;
   case 'manual':manualPilot();return;
   case 'choose':move(5);return;
   case 'token':hasToken=true;revealToken();return;
   case 'test':if(auto)next();else connect();return;
   case 'statuses':close();closeBox();accessMode='people';accessRole=queryAccess='';gotoTab('access');return;
  }
 });
 root.addEventListener('keydown',e=>{
  if(!auto||e.target.tagName==='SELECT')return;
  if(e.code==='Space'){e.preventDefault();pause()}
  if(e.key==='ArrowRight'){e.preventDefault();next()}
  if(e.key==='ArrowLeft'){e.preventDefault();back()}
 });
 return {start,close,preview,person,mail,latest}
})();


function resetList(){selected=[];filters=blankFilter();q='';open=new Set(['learning']);folded.clear()}
function filterList(){selected=[];open=new Set(modules.map(m=>m.id));folded.clear()}
function selectRole(id){
 role=id;resetList();
 if(id==='employee'||id==='contractor'||id==='intern') {current=false;filters.status='available';filterList()}
 else if(id!=='company'&&id!=='admin'&&id!=='manager'&&id!=='editor'){filters.status='available';filterList()}
 gotoTab('tools')
}
function selectId(id){
 const type=modal?.type;
 closeBox();
 if(type==='pickgrant'){g.role=id;g.ids=[];showBox('grant')}
 else if(type==='access-filter'){accessRole=id;repaint()}
 else if(type==='copyrole')showBox('copy-check',id);
 else selectRole(id)
}
function changeFilter(el){
 const id=el.dataset.id;
 if(el.dataset.act==='select'){
 const list=visibleTools().filter(t=>!reason(t)&&['all','g:'+mid(t),'id:'+t.id,'m:'+t.module].includes(id)).map(t=>t.id);
 selected=el.checked?uniq([...selected,...list]):diff(selected,list);counts();bottom()
 }else if(el.dataset.act==='codes'){codes=el.checked;counts()}
 else if(el.dataset.act==='fmodule'){filterTemp.modules=el.checked?[...filterTemp.modules,id]:filterTemp.modules.filter(x=>x!==id)}
 else if(el.dataset.act==='audience'){g.ids=el.checked?[...g.ids,id]:g.ids.filter(x=>x!==id);refreshGrant()}
}
document.addEventListener('change',ev=>{
 const el=ev.target,a=el.dataset.act;
 if(!a)return;
 if(a==='notify')return changeNotice(el);
 if(a.startsWith('s-'))settingsUI.change(a,el.dataset.id,el,state.settings);
 else changeFilter(el)
});
document.addEventListener('input',ev=>{
 const el=ev.target,a=el.dataset.act;
 if(!a)return;
 if(a.startsWith('s-')){settingsUI.input(a,el.dataset.id,el,state.settings);return}
 const val=el.value;
 if(a==='q'){q=val;filterList();counts();bottom()}
 else if(a==='menu-search'){
 sideSearch=val;const pos=el.selectionStart;renderRail();const inp=$('menu-search');inp.focus();inp.setSelectionRange(pos,pos);return
 }
 else if(a==='layerq'){layerSearch=val;$('choices').innerHTML=modal.type==='grant'?grantPick():roleList()}
 else if(a==='qaccess'){queryAccess=val;accessrows()}
 else return;
 const row=el.parentElement;const clear=row.querySelector('button');
 if(!val)clear?.remove();else if(!clear)row.insertAdjacentHTML('beforeend',iconBtn('Очистить поиск','clear-search',el.id,'close'))
});
$('dialog').addEventListener('cancel',()=>{modal=null});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-act]');if(!b||b.disabled)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a.startsWith('s-')){settingsUI.click(a,id,b,state.settings);return}
 switch(a){
 case 'menu':if(innerWidth<=1120)document.body.classList.toggle('menuopen');else{compact=!compact;document.body.classList.toggle('compact',compact);renderRail()}return;
 case 'side':if(compact){compact=false;document.body.classList.remove('compact')}expandedMenu=expandedMenu===id?'':id;renderRail();return;
 case 'module':resetList();current=false;filters.modules=[id];open=new Set([id]);gotoTab('tools');return;
 case 'home':gotoTab('home');return;
 case 'watch':walk.start();return;
 case 'as-employee':walk.latest();return;
 case 'as-admin':showBox('how');return;
 case 'preview-mail':walk.preview();return;
 case 'experience':walk.person(id);return;
 case 'nav':gotoTab(id);return;
 case 'clear-search':{const input=$(id);input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));$(id).focus();return}
 case 'instructions':case 'reset-demo':case 'filters':case 'roles':case 'access-filter':case 'copyrole':case 'pickgrant':case 'help':case 'how':case 'sources':case 'members':case 'revoke':showBox(a,id);return;
 case 'confirm-reset':
 saved=seed();state=clone(saved);remember();closeBox();accessRole='';queryAccess='';accessMode='rules';current=false;codes=false;sideSearch='';selectRole('admin');toast('Исходные демоданные восстановлены');return;
 case 'apply-copy':state.sets[role]=pending;selected=[];pending=null;closeBox();break;
 case 'dismiss':closeBox();return;
 case 'pick':selectId(id);return;
 case 'filter':{const [key,x]=id.split(':');filterTemp[key]=x;drawBox();return}
 case 'freset':filterTemp=blankFilter();drawBox();return;
 case 'apply':filters=filterTemp;filterList();closeBox();break;
 case 'reset-filters':resetList();break;
 case 'current':current=!current;resetList();break;
 case 'expand':open=id==='none'?new Set():new Set(modules.map(m=>m.id));folded.clear();counts();return;
 case 'expand-module':open.has(id)?open.delete(id):open.add(id);counts();return;
 case 'fold':folded.has(id)?folded.delete(id):folded.add(id);counts();return;
 case 'toggle':setTools([id],!active(byTool[id]));return;
 case 'bulk':setTools(selected,id==='on',true);return;
 case 'apply-tools':applyTools();return;
 case 'deselect':selected=[];break;
 case 'discard':state=clone(saved);selected=[];toast('Изменения отменены');break;
 case 'save':afterSave='';showBox('save');return;
 case 'commit':{
 const affected=changed().map(k=>k==='company'?'Вся компания':byRole[k].name);
 saved=clone(state);const success=record('Сохранены настройки',affected.join(', ')||'Параметры подключения');closeBox();repaint();
 if(!success)toast('Настройки действуют только до закрытия страницы');
 else if(!afterSave)toast('Настройки сохранены в демо');
 if(afterSave){const next=afterSave;afterSave='';beginGrant(next==='pilot')}return}
 case 'role-access':accessRole=role==='company'?'':role;queryAccess='';accessMode='rules';gotoTab('access');return;
 case 'mode':accessMode=id;queryAccess='';break;
 case 'open-settings':closeBox();gotoTab('settings');return;
 case 'pilot':case 'grant':closeBox();beginGrant(a==='pilot');return;
 case 'audtype':if(g.type!==id){g.type=id;g.ids=[];layerSearch='';drawBox()}return;
 case 'review':showBox('review');return;
 case 'back-grant':showBox('grant');return;
 case 'edit-grant':closeBox();selectRole(g.role);filters=blankFilter();if(g.pilot)q='Сводка по обучению';filterList();repaint();return;
 case 'issue':issue();return;
 case 'invitation':try{await navigator.clipboard.writeText(invitation());b.textContent='Инструкция скопирована'}catch{$('instructions').focus();$('instructions').select();b.textContent='Текст выделен. Скопируйте с клавиатуры'}return;
 case 'confirm-revoke':{
 const z=rule(id);state.grants=state.grants.filter(x=>x.id!==id);saved.grants=clone(state.grants);
 for(const collection of [state.settings.people,saved.settings.people])for(const x of collection)if(x.ruleId===id)x.status='revoked';
 record('Отозвано правило · '+byRole[z.role].name,who(z));closeBox();toast('Правило отозвано в демо');break}
 default:return
 }
 repaint();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal)document.body.classList.remove('menuopen')});
document.addEventListener('click',e=>{if(document.body.classList.contains('menuopen')&&!e.target.closest('#rail,[data-act="menu"]')){e.stopImmediatePropagation();e.preventDefault();document.body.classList.remove('menuopen')}},true);
function start(){
 const id=location.hash.slice(1);
 if(['employee','admin','editor','manager'].includes(id))selectRole(id);
 else gotoTab(['access','personal','settings','log'].includes(id)?id:'tools');
 if(id==='demo')walk.start();else if(id==='mail')walk.mail();
 if(id==='grant'||id==='pilot'){
  if(id==='grant')selectRole('manager');
  beginGrant(id==='pilot');try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 }
}
start();
window.addEventListener('hashchange',()=>{if(!location.hash)return;walk.close(false);closeBox();start()});
