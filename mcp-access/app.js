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
 return `<div class="crumb">${button(ico('back')+'Назад','home','','plain')}<span class="grow"></span>${button('Как выдать доступ','how','','link')}</div>
 <div class="row lead"><div><h1>MCP</h1><p>Доступ к LMS из корпоративного ИИ-чата и личных агентов</p></div>
 <div class="row leadbuttons">${button('Запустить пилот','pilot','','btn')}${button(ico('plus')+'Выдать доступ','grant','','btn primary')}</div></div>
 <nav id="tabs">${Object.entries(titles).map(([k,t])=>`<button data-act="nav" data-id="${k}" aria-pressed="${tab===k}">${t}${k==='tools'?'<span>'+(current?20:tools.length)+'</span>':k==='access'?'<span>'+saved.grants.length+'</span>':''}</button>`).join('')}</nav>
 ${!saved.settings.connected&&tab!=='settings'?info('Корпоративный чат отключён. Правила сохранены. '+button('Перейти в настройки','nav','settings','link'),'warm'):''}`
}
function homeView(){
 return `<div class="homeview"><h1>Настройки платформы</h1><h2>Интеграции</h2>${[['tools','MCP','Настроить инструменты для ролей LMS'],['access','Доступы','Выдать доступ к LMS через корпоративный чат'],['personal','Подключения сотрудников','Управлять личными подключениями'],['settings','Настройки MCP','Подключить корпоративный чат']].map(([id,title,sub])=>button('<b>'+title+'</b><small>'+sub+'</small>','nav',id,'homecard')).join('')}</div>`
}
function toolview(){
 const n=grantCount(),company=role==='company';
 return `<section class="toolview"><div class="roleline">
 ${button(ico(company?'company':'team')+'<strong>'+chosen().name+'</strong>'+ico('chevron'),'roles','','btn rolepick')}
 <span class="accessnote">${company?'Общий предел для всех ролей':(n?button('Получатели · '+n,'role-access','','link'):'Доступ пока не выдан')}</span>
 <span class="grow"></span>${company?'':button(ico('copy')+'Скопировать права','copyrole','','plain')}
 </div>
 <div class="hint">${company?'Отключённые здесь инструменты недоступны для всех ролей.':scopeHint(role)+' Получателей выбирают через «Выдать доступ».'}</div>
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
 return `<section class="access"><div class="row sectionline"><h2>Доступ к LMS через корпоративный чат</h2><span class="grow"></span>${pill(saved.settings.connected?'Чат подключён':'Приостановлен',saved.settings.connected?'green':'warm')}</div>
 <p class="hint">Пользователь входит в корпоративный чат компании. LMS проверяет его роль при каждом запросе.</p>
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
 node.innerHTML=activePeople.map(p=>`<div class="accessrow personrow">${pname(p)}<div>${uniq(all.filter(g=>member(p,g)).map(g=>byRole[g.role].name)).join(', ')}</div>${button('Источники доступа','sources',p.id,'link')}</div>`).join('')||empty('Нет сотрудников','Проверьте фильтр или выдайте доступ.');return
 }
 node.innerHTML=`<div class="accessrow headings"><span>Роль LMS</span><span>Кому выдан доступ</span><span>Получатели</span><span>Действия</span></div>`+(rules.map(z=>`<div class="accessrow">
 <div>${button(byRole[z.role].name,'pick',z.role,'link')}<small>${!grantTools(z).length?'Нет доступных инструментов':z.pilot?'Только сводка':'Инструменты · '+grantTools(z).length}</small></div>
 <div>${labelType[z.type]}<small>${who(z)}</small></div>
 ${button(members(z).length+' чел.','members',z.id,'link')}
 <span class="row">${(saved.settings.connected&&members(z).length&&grantTools(z).length?button('Инструкция','instructions',z.id,'link'):'')+button('Отозвать','revoke',z.id,'dangerlink')}</span></div>`).join('')||empty('Нет подходящих правил','Выберите другую роль или нажмите «Выдать доступ».'))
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
 return prev.some(y=>!y.pilot||z.pilot)&&needed.length>0;
 });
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
 '<div id="grantTotal"></div><span class="grow"></span>'+cancelBtn()+primary('Проверить список','review'),'Шаг 1 из 2 · Корпоративный ИИ-чат');
 refreshGrant()
}
function grantReview(){
 const {included,excluded,overlap}=grantState(),ts=grantTools(g),writes=ts.filter(t=>t.write);
 const wider=included.filter(p=>saved.grants.some(y=>member(p,y)&&grantTools(y).some(t=>!ts.some(k=>k.id===t.id))));
 box('Проверьте получателей',`<h3>${byRole[g.role].name} · ${g.type==='all'?'вся роль':g.type==='groups'?who(g):'поимённо'}</h3>
 <p class="hint">${g.type==='users'?'Доступ действует, пока у сотрудников есть эта роль.':'Новые участники с этой ролью подключатся автоматически.'} ${scopeHint(g.role)}</p>
 <details class="toolsummary"><summary>${g.pilot?'Только сводка по обучению':'Инструменты · '+ts.length+' · На запись '+writes.length}</summary>${ts.map(t=>t.name+(t.idea?' (пример)':'')).join(' · ')}</details>${examplesNote(ts)}
 ${writes.length?info('В наборе есть действия с изменением данных. Перед их выполнением потребуется подтверждение.','warm'):''}
 <h3 class="spaced">Получатели · ${included.length}</h3>
 ${overlap.length?'<p class="hint">Уже есть доступ по этой роли · '+overlap.length+'. Повторных назначений не будет.</p>':''}
 ${listPeople(included)}
 ${excluded.length?'<details class="toolsummary"><summary>Нет нужной роли · '+excluded.length+'</summary>'+listPeople(excluded)+'</details>':''}
 ${wider.length?info('У '+wider.length+' чел. сохранятся дополнительные права по другим правилам. Посмотреть их можно в «Доступах».','warm'):''}
 <p class="hint">Демо на вымышленных данных. Роли в LMS не изменятся, сообщения отправлены не будут.</p>`,
 button('Назад','back-grant')+primary('Подтвердить выдачу','issue'),'Шаг 2 из 2 · Корпоративный ИИ-чат')
}
function invitation(){
 const ids=grantTools(g).map(t=>t.id);
 const sample=g.role==='manager'&&ids.includes('get_learning_summary')?'Сколько просроченных курсов у моей команды?':ids.includes('get_my_learnings')?'Какие курсы мне нужно пройти?':ids.includes('find_drafts')?'Какие у меня есть черновики курсов?':ids.includes('find_courses')?'Какие курсы есть по управлению командой?':'Какие действия в Skillaz мне доступны?';
 return 'Коллеги, вам открыт доступ к Skillaz в корпоративном ИИ-чате. Откройте привычное приложение или чат на портале компании, выберите подключение Skillaz, если это нужно, и войдите под рабочей учётной записью. Попробуйте спросить «'+sample+'» Если в чате нет Skillaz, обратитесь к администратору чата.'
}
function beginGrant(pilot=false){
 if(dirty()){afterSave=pilot?'pilot':'grant';showBox('save');return}
 if(!saved.settings.connected){showBox('inactive');return}
 g={role:pilot||role==='company'?'manager':role,type:'groups',ids:pilot?['5']:[],pilot};showBox('grant')
}
function issue(){
 const {included,duplicate}=grantState();if(!included.length||duplicate||!saved.settings.connected||!grantTools(g).length)return;
 const item={...g,id:Date.now().toString()};
 state.grants.unshift(item);saved.grants=clone(state.grants);record('Доступ выдан · '+byRole[g.role].name,who(g)+' · '+included.length+' чел.');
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
  box(type==='done'?'Доступ выдан в демо':'Инструкция для сотрудников',`<div class="successrow">${ico('ok')}<b>${byRole[g.role].name} · ${members(g).length} чел.</b></div>
  <h3 class="spaced">Что дальше</h3><p class="hint">Правило сохранено в «Доступах». Сотрудники смогут работать во внешнем чате компании, если ИТ уже подключил Skillaz и дал им доступ к самому чату.</p>
  <div class="flabel">Инструкция для участников</div>
  <textarea readonly id="instructions">${esc(invitation())}</textarea>
  ${button(ico('copy')+'Скопировать инструкцию','invitation','','plain')}
  <p class="hint">Скопируйте текст и передайте его участникам. Демо само ничего не отправляет.</p>`,primary('К доступам','dismiss'));return
 }
 if(type==='save'){
  const names=changed().map(k=>k==='company'?'Вся компания':byRole[k].name);
  box(afterSave?'Сначала сохраните настройки':'Сохранить изменения?',`<p>Изменения применятся к действующим правилам. Чтобы подключить людей вне этих правил, нажмите «Выдать доступ».</p>
  ${changedSettings()?'<h3 class="spaced">Параметры подключения</h3><p class="hint">Корпоративный чат '+(state.settings.connected?'включён':'отключён')+'. Скрытие имён '+(state.settings.mask?'включено':'отключено')+'.</p>':''}
  ${changed().map((k,i)=>'<h3 class="spaced">'+names[i]+' · '+(k==='company'?grantCountAll():grantCount(k))+' чел.</h3>'+[['Включить',diff(state.sets[k],saved.sets[k])],['Выключить',diff(saved.sets[k],state.sets[k])]].map(([t,ids])=>ids.length?'<p class="hint"><b>'+t+' · '+ids.length+'</b><br>'+ruleNames(ids)+'</p>':'').join('')).join('')}
  ${info('Изменения сохраняются только в этом браузере.')}`,cancelBtn()+primary(afterSave?'Сохранить и продолжить':'Сохранить','commit'));return
 }
 if(type==='members'||type==='revoke'){
  const z=rule(id),arr=members(z),other=arr.filter(p=>saved.grants.some(x=>x.id!==id&&member(p,x)));
  box(type==='members'?'Получатели · '+arr.length:'Отозвать правило доступа?',`<h3>${byRole[z.role].name} · ${labelType[z.type]}</h3><p class="hint">${who(z)}</p>
  <details class="toolsummary"><summary>Инструменты · ${grantTools(z).length}</summary>${ruleNames(grantTools(z).map(t=>t.id))||'Действия по роли отключены'}</details>
  ${type==='revoke'?info('Потеряют доступ по этому правилу · '+arr.length+'. Другие правила останутся у '+other.length+' чел.','warm'):''}
  ${listPeople(arr)}`,type==='revoke'?cancelBtn()+button('Отозвать','confirm-revoke',id,'btn red'):button('Закрыть','dismiss')+(saved.settings.connected&&grantTools(z).length&&arr.length?button('Инструкция для сотрудников','instructions',id,'btn primary'):''));return
 }
 if(type==='sources'){
  const p=people[+id];box('Источники доступа',pname(p)+saved.grants.filter(z=>member(p,z)).map(z=>'<div class="source"><b>'+byRole[z.role].name+' · '+labelType[z.type]+'</b><p>'+who(z)+'</p><p class="hint">'+(ruleNames(grantTools(z).map(t=>t.id))||'Все действия отключены')+'</p></div>').join(''),button('Закрыть','dismiss'));return
 }
 if(type==='inactive'){box('Подключите корпоративный чат',info('ИТ-специалист подключает Skillaz во внешнем чате с подтверждением личности. Включите интеграцию и сохраните настройки перед выдачей.'),cancelBtn()+primary('Настройки','open-settings'));return}
 if(type==='how'||type==='help'){
 box('Как выдать доступ',`<div class="plan">
 <h3>1. ИТ подключает чат компании</h3><p>Это может быть чат на внутреннем портале или отдельное приложение. Для передачи прав пользователя нужны поддержка MCP и подтверждение личности. ${button('Параметры подключения','open-settings','','link')}</p>
 <h3>2. Администратор выбирает инструменты</h3><p>В «Инструментах» найдите роль и сохраните её набор. Новые люди пока не подключены.</p>
 <h3>3. Назначьте получателей</h3><p>Нажмите «Выдать доступ», выберите всю роль, группы или конкретных людей. Подтвердите список. Новая роль в LMS при этом не назначается.</p>
 <h3>4. Сотрудник открывает свой ИИ-чат</h3><p>При первом обращении он подтверждает рабочую учётную запись, если это нужно. В «Доступах» видно, какое правило для него действует.</p></div>
 <a href="./guide/" target="_blank" rel="noopener noreferrer">Открыть подробный гайд ↗</a>`,button('Запустить пилот','pilot')+primary('Выдать доступ','grant'));return
 }
}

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
 const z=rule(id);state.grants=state.grants.filter(x=>x.id!==id);saved.grants=clone(state.grants);record('Отозвано правило · '+byRole[z.role].name,who(z));closeBox();toast('Правило отозвано в демо');break}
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
 if(id==='grant'||id==='pilot'){
  if(id==='grant')selectRole('manager');
  beginGrant(id==='pilot');history.replaceState(null,'',location.pathname+location.search)
 }
}
start();
