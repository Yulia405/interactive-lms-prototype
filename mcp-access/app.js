'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ico=name=>'<i aria-hidden="true" class="i i-'+name+'"></i>';
const key='skillaz-mcp-roles-v2.2';
const byTool=Object.fromEntries(tools.map(t=>[t.id,t]));
const byRole=Object.fromEntries(roles.map(r=>[r.id,r]));
const clone=x=>JSON.parse(JSON.stringify(x));
const uniq=a=>[...new Set(a)];
const norm=v=>v.toLowerCase().replace(/ё/g,'е').trim();
const matches=(q,s)=>norm(q).split(/\s+/).every(w=>norm(s).includes(w));
const groups=['Отдел продаж','Розничная сеть','Клиентский сервис','Учебный центр','Финансовый отдел','Пилот','Центральный офис','Новые сотрудники','Школа руководителей'];
const names=['Алексей Орлов','Анна Орлова','Виктория Миронова','Игорь Белов','Алина Котова','Дарья Светлова','Максим Власов','Михаил Быков','Ольга Синицына','Елена Верова','Ирина Уварова','Павел Крылов','Татьяна Демина','Марина Носова','Никита Волков','Артур Егоров','Вера Ильина','Дарья Грачёва','Нина Сергеева','Роман Петров','Ирина Кириллова','Владимир Новиков','Антон Крюков','Юрий Жданов','Лариса Королёва','Андрей Плотников','Сергей Белов','Ольга Карпова','Денис Матвеев','Ксения Павлова','Степан Медведев','Мария Соколова','Илья Серов','Вероника Васильева','Дмитрий Моисеев','Софья Лукина','Виктор Ларин','Кристина Егорова','Вадим Смирнов','Александр Исаев','Екатерина Ларионова','Пётр Макаров','Надежда Леонова','Юлия Петрова','Семён Фомин','Евгений Ветров','Артём Лебедев','Варвара Титова'];
const originalRoles=i=>uniq(['employee',roles[4+i%(roles.length-4)].id,roles[4+(i*3+9)%(roles.length-4)].id,...(i<24&&i%3===0?['manager']:[]),...([1,3,7,9,16,24,32,40].includes(i)?['admin']:[]),...(i%5===0||i===2?['editor']:[])]);
const seed=()=>({sets:Object.fromEntries([['company',tools.map(t=>t.id)],...roles.map(r=>[r.id,r.initial.slice()])]),settings:settingsUI.defaults(),grants:[{id:'m1',role:'manager',type:'groups',ids:['0']},{id:'a1',role:'admin',type:'users',ids:['1']},{id:'e1',role:'editor',type:'groups',ids:['2']}],history:[]});
let saved=seed();
try{const tmp=JSON.parse(localStorage.getItem(key));if(tmp?.settings&&tmp?.grants&&tmp?.sets?.company&&roles.every(r=>Array.isArray(tmp.sets[r.id])))saved=tmp}catch{}
let state=clone(saved),role='admin',tab='tools',modal=null,g=null,bannerTimer;
let q='', codes=false, current=false, selected=[], queryAccess='', accessMode='rules',accessRole='', sideSearch='',expandedMenu='', compact=false;
const blankFilter=()=>({modules:[],op:'all',status:'all'});
let filterPanel=false, filters=blankFilter(),open=new Set(['learning']), folded=new Set(),pending=null;
const grantCount=(r=role)=>recipientIds(saved.grants,r).length;
const titles={tools:'Инструменты',access:'Доступы',settings:'Настройки',personal:'Подключения сотрудников',log:'История'};
const chosen=()=>byRole[role]||{id:'company',name:'Вся компания',rights:tools.map(t=>t.id)};
const diff=(a,b)=>a.filter(id=>!b.includes(id));
const changed=()=>Object.keys(state.sets).filter(k=>diff(state.sets[k],saved.sets[k]).length+diff(saved.sets[k],state.sets[k]).length);
const changedSettings=()=>JSON.stringify(state.settings)!==JSON.stringify(saved.settings);
const dirty=()=>!!changed().length||changedSettings();
const active=(t,id=role,s=state)=>s.sets[id].includes(t.id)&&s.sets.company.includes(t.id);
const reason=(t,id=role,s=state)=>t.id==='get_context'?'Обязательный инструмент':id!=='company'&&!byRole[id].rights.includes(t.id)?'Нет права в LMS':id!=='company'&&!s.sets.company.includes(t.id)?'Запрет компании':'';
const usable=(id,s=saved)=>tools.filter(t=>t.id!=='get_context'&&byRole[id]?.rights.includes(t.id)&&active(t,id,s));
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
function toast(text){
 clearTimeout(bannerTimer);
 const t=$('toast');t.hidden=false;
 t.innerHTML='<span>'+esc(text)+'</span>'+iconBtn('Закрыть уведомление','hide-toast','','close');
 bannerTimer=setTimeout(()=>t.hidden=true,3700)
}
function button(text,a,id='',cls='btn'){return `<button class="${cls}" data-act="${a}" data-id="${esc(id)}">${text}</button>`}
const iconBtn=(label,a,id,ic)=>`<button class="ic" aria-label="${esc(label)}" title="${esc(label)}" data-act="${a}" data-id="${esc(id)}">${ico(ic)}</button>`;
function search(id,value,placeholder){
 return `<div class="search">${ico('search')}<input id="${id}" data-act="${id}" type="search" autocomplete="off" value="${esc(value)}" placeholder="${placeholder}" aria-label="${placeholder}">${value?iconBtn('Очистить поиск','clear-search',id,'close'):''}</div>`;
}
const pill=(v,c='')=>`<span class="pill ${c}">${v}</span>`;
const info=(v,kind='')=>`<div class="note ${kind}">${ico('info')}<div>${v}</div></div>`;
const avatar=p=>`<span class="initials tint${(+p.id%4)}">${p.name.split(' ').slice(0,2).map(a=>a[0]).join('')}</span>`;
const pname=p=>`<span class="person">${avatar(p)}<span>${p.name}<small>${esc(p.dept)} · ${p.number}</small></span></span>`;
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

// Fabricated directory. In production these facets and counts come from the LMS,
// after applying the selected role and the administrator's visibility scope.
const orgUnits=[
 ['Коммерческий блок','Отдел продаж','Региональные продажи','Развитие бизнеса'],
 ['Розничная сеть','Магазины','Склад','Логистика'],
 ['Сервис','Клиентский сервис','Контроль качества','Поддержка'],
 ['Персонал','Учебный центр','Подбор персонала','Кадровое сопровождение'],
 ['Финансы','Финансовый отдел','Бухгалтерия','Планирование'],
 ['Технологии','Разработка','Аналитика','Тестирование']
];
const towns=['Москва','Санкт-Петербург','Казань','Екатеринбург','Новосибирск','Самара','Нижний Новгород','Воронеж'];
const directoryJobs=[
 ['Менеджер по продажам','Специалист по продажам','Менеджер по развитию'],
 ['Консультант','Кладовщик','Логист'],
 ['Специалист по работе с клиентами','Специалист по качеству','Специалист поддержки'],
 ['Менеджер по обучению','Рекрутер','Специалист по кадрам'],
 ['Финансист','Бухгалтер','Экономист'],
 ['Разработчик','Аналитик','Тестировщик']
];
const people=(()=>{
 const pool=['Александр Андрей Артём Сергей Алексей Павел Михаил Леонид Роман Илья Виктор Григорий Олег Николай Борис Матвей Дмитрий Семён Кирилл Максим Иван Константин Даниил Денис Антон Евгений Владимир Фёдор Степан Валерий','Анастасия Александра Виктория Елена Ирина Дарья Софья Юлия Ксения Марина Наталья Анна Вера Надежда Ольга Валерия Полина Таисия Оксана Екатерина Алёна Лариса Мария Татьяна Ия Алина Диана Инна Яна Кристина'].map(s=>s.split(' '));
 const last='Богданов Ильин Комаров Жуков Морозов Кузнецов Тихонов Степанов Баранов Чернов Гусев Сидоров Ковалёв Данилов Шаров Зайцев Воронов Беляев Зуев Лазарев Широков Нестеров Виноградов Фролов Терехов Романов Соловьёв Васильев Давыдов Колесников Кудрявцев Лукичёв Денисов Воробьёв Антонов Чернышёв Павлов Вишняков Куликов Бобров Николаев Галкин Рябов Миронов Смирнов Большаков Абрамов Фомин Орехов Волков Соколов Медведев Захаров Чижов Громов Яковлев Алексеев Фёдоров Королёв Кузьмин'.split(' ');
 const middle='Александров Андреев Дмитриев Сергеев Алексеев Иванов Олегов Николаев'.split(' ');
 let seed=1710;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 return Array.from({length:10000},(_,i)=>{
 const f=i%2,n=Math.floor(i/2),base=i<names.length;
 const name=names[i]||[last[n%last.length]+(f?'а':''),pool[f][Math.floor(n/last.length)%30],middle[Math.floor(n/(30*last.length))]+(f?'на':'ич')].join(' ');
 const d=base?i%5:rand(orgUnits.length),u=base?0:rand(3),city=towns[base?i%3:rand(towns.length)];
 const assigned=base?originalRoles(i):['employee',roles[4+rand(roles.length-4)].id,...(rand(10)===0?['manager']:[]),...(rand(140)===0?['admin']:[]),...(rand(24)===0?['editor']:[])];
 const gs=base?[i%5,...([3,6,9,10,11].includes(i)?[5]:[]),...(i%2===0?[6]:[])]:[...(d<5?[d]:[]),...(city==='Москва'?[6]:[]),...(rand(3)===0?[7]:[]),...(assigned.includes('manager')?[8]:[])];
 const job=assigned.includes('manager')?'Руководитель отдела':assigned.includes('admin')?'Администратор LMS':directoryJobs[d][u];
 const id=String(i),number=String(100001+i),email='user'+number+'@example.org',dept=orgUnits[d][1+u],branch=orgUnits[d][0];
 return {id,name,job,city,email,number,dept,branch,groups:gs,roles:assigned,
  match:norm([name,number,email].join(' '))};
 });
})();
const roleIndex=new Map(roles.map(r=>[r.id,people.filter(p=>p.roles.includes(r.id))]));
const forRole=id=>roleIndex.get(id)||[];
const savedSets=new WeakMap();
function asSet(ids){
 let cache=savedSets.get(ids);
 if(!cache){cache=new Set(ids);savedSets.set(ids,cache)}
 return cache;
}
const member=(p,z)=>p.roles.includes(z.role)&&(z.type==='all'||(z.type==='groups'?z.ids.some(id=>p.groups.includes(+id)):asSet(z.ids).has(p.id)));
const members=z=>z.type==='users'?uniq(z.ids).map(id=>people[id]).filter(p=>p&&p.roles.includes(z.role)):z.type==='all'?forRole(z.role):forRole(z.role).filter(p=>member(p,z));
const recipientIds=(arr,role)=>uniq(arr.filter(g=>!role||g.role===role).flatMap(g=>members(g).map(p=>p.id)));
const who=z=>z.type==='all'?'Все с этой ролью':z.type==='groups'?z.ids.map(k=>groups[k]).join(', '):z.ids.slice(0,2).map(k=>people[k].name).join(', ')+(z.ids.length>2?' и ещё '+fmt(z.ids.length-2):'');
const fmt=n=>n.toLocaleString('ru-RU');
const filterPeople=(arr,q)=>{const terms=norm(q).split(/\s+/).filter(Boolean);return terms.length?arr.filter(p=>terms.every(t=>p.match.includes(t))):arr};

function linkedRows(p,rules){
 return saved.settings.people.filter(x=>x.personId===p.id&&x.status==='active'&&rules.some(r=>r.id===x.ruleId));
}
function connectionStatus(p,rules){
 const live=rules.filter(z=>grantTools(z).length);
 if(!live.length)return 'none';
 if(linkedRows(p,live).length)return 'active';
 if(saved.settings.people.some(x=>x.personId===p.id&&live.some(z=>z.id===x.ruleId)))return 'offline';
 return live.some(z=>z.notify&&z.newIds&&asSet(z.newIds).has(p.id))?'invited':'given';
}
function expireConnections(){
 const now=new Date(); now.setHours(0,0,0,0);
 for(const x of saved.settings.people){
  if(x.status!=='active'||x.expires==='без ограничения')continue;
  const [day,month,year]=x.expires.split('.').map(Number);
  if(new Date(year,month-1,day)<now)x.status='expired';
 }
}
expireConnections();
state.settings.people=clone(saved.settings.people);

const sideItems=[
 ['people','Моя компания','company'],['onboarding','Адаптация','compass'],['learning','Обучение','education'],['assessment','Оценка','trophy'],['goals','Целеполагание','target'],['development','Карьера','rocket'],['mentoring','Наставничество','staff'],['platform','Настройки','settings'],['system','Система','system']
];
function renderRail(){
 $('rail').innerHTML=`<div class="brand"></div><div class="navsearch">${search('menu-search',sideSearch,'Поиск по меню')}${iconBtn(compact?'Открыть меню':'Свернуть меню','menu','','collapse')}</div>
 <div class="navlist">${sideItems.filter(([id,text])=>matches(sideSearch,text+' '+(id==='platform'?'mcp интеграции инструменты доступы':'')+' '+(id==='system'?'История подключения сотрудников':''))).map(([id,text,ic])=>{
 const on=expandedMenu===id||!!sideSearch.trim();
 const items=id==='platform'?[['MCP','nav','tools'],['Доступы','nav','access'],['Параметры MCP','nav','settings']]:id==='system'?[['Подключения сотрудников','nav','personal'],['История','nav','log']]:[['Инструменты MCP','module',id]];
 return `<button class="navrow ${on?'isopen':''}" data-act="side" data-id="${id}" title="${text}" aria-expanded="${on}">${ico(ic)}<span>${text}</span>${ico('chevron')}</button>${on?items.map(([t,a,k])=>button(t,a,k,'sidechild '+(k===tab?'active':''))).join(''):''}`;
 }).join('')||empty('Нет разделов')}</div>
 <div class="railend">${button(ico('question')+'<span>О подключении MCP</span>','how','','navrow')}${button(ico('support')+'<span>Поддержка</span>','help','','navrow')}</div>`;
}
function renderHeader(){
 if(tab==='home')return '';
 return `<div class="crumb">${button(ico('back')+'Назад','home','','plain')}<span class="grow"></span><div class="viewmodes"><button class="currentmode" aria-pressed="true" disabled>Я администратор</button>${button('Я сотрудник','as-employee','','')}</div></div>
 <div class="row lead"><div><h1>Подключение ИИ через MCP</h1></div>
 <div class="row leadbuttons">${button('<span class="playshape"></span>Смотреть демо','watch','','btn watchlink')}${button(ico('plus')+'Выдать доступ','grant','','btn primary')}</div></div>
 <nav id="tabs" aria-label="Разделы MCP">${Object.entries(titles).map(([k,t])=>`<button data-act="nav" data-id="${k}" aria-pressed="${tab===k}">${t}${k==='tools'?'<span>'+(current?20:tools.length)+'</span>':k==='access'?'<span>'+saved.grants.length+'</span>':''}</button>`).join('')}</nav>
 ${(!saved.settings.connected||!saved.settings.agents.length)&&tab!=='settings'?info('Новые подключения недоступны. Проверьте настройки приложений. '+button('Перейти в настройки','nav','settings','link'),'warm'):''}`
}
function homeView(){
 return `<div class="homeview"><h1>Настройки платформы</h1><h2>Интеграции</h2>${[['tools','MCP','Настроить инструменты для ролей LMS'],['access','Доступы','Выбрать получателей и пригласить их по почте'],['personal','Подключения сотрудников','Управлять личными подключениями'],['settings','Настройки MCP','Выбрать приложения и срок подключения']].map(([id,title,sub])=>button('<b>'+title+'</b><small>'+sub+'</small>','nav',id,'homecard')).join('')}</div>`
}
function toolFilters(){
 const select=(key,label,values)=>'<label class="rc-select"><select data-act="facet" data-id="'+key+'" aria-label="'+label+'">'+Object.entries(values).map(([v,t])=>'<option value="'+v+'" '+(filters[key]===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'+ico('chevron')+'</label>';
 return '<div class="toolfilters">'+select('op','Операция',{all:'Все операции',read:'Чтение',write:'Запись'})+
 select('status','Доступ',{all:'Любой доступ',available:'По правам роли',yes:'Включены',no:'Выключены',locked:'Недоступны'})+
 '<div class="mods">'+modules.map(m=>'<label class="inline"><input type="checkbox" data-act="fmodule" data-id="'+m.id+'" '+(filters.modules.includes(m.id)?'checked':'')+'>'+m.name+'</label>').join('')+'</div></div>';
}
function toolview(){
 const n=grantCount(),company=role==='company';
 return `<section class="toolview"><div class="roleline">
 ${button(ico(company?'company':'team')+'<strong>'+chosen().name+'</strong>'+ico('chevron'),'roles','','btn rolepick')}
 <span class="accessnote">${company?'Общий предел для всех ролей':(n?button('Получатели · '+fmt(n),'role-access','','link'):'Доступ пока не выдан')}</span>
 <span class="grow"></span>${company?'':button(ico('copy')+'Скопировать настройки','copyrole','','plain')}
 </div>
 <div class="hint">${company?'Отключённые здесь инструменты недоступны для всех ролей.':scopeHint(role)+''}</div>
 <div class="toolbar">${search('q',q,'Поиск по названию или коду')}${button(ico('filter')+'Фильтры'+(countFilters()?pill(countFilters(),'blue'):''),'filters','','btn '+(countFilters()?'marked':''))}
 <label class="inline"><input type="checkbox" data-act="codes" ${codes?'checked':''}>Коды MCP</label><span class="grow"></span>
 ${button((current?ico('ok'):'')+'Только текущие · 20','current','','btn '+(current?'marked':''))}</div>
 ${filterPanel?toolFilters():''}<div id="results"></div></section>`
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
 const prior=document.activeElement;
 const list=visibleTools(),shown=modules.filter(m=>list.some(t=>t.module===m.id)),allOpen=shown.every(m=>open.has(m.id))&&!folded.size;
 selected=selected.filter(id=>list.some(t=>t.id===id&&!reason(t)));
 res.innerHTML=`<div class="summary">${selectBox('all',list,'Выбрать все найденные')}<span>Найдено ${list.length}<span class="sep">·</span>Включено ${list.filter(t=>active(t)&&t.id!=='get_context').length}${list.some(t=>t.id==='get_context')?' <span class="sysnote">+ 1 системный</span>':''}</span>
 ${q||countFilters()?button('Сбросить','reset-filters','','link'):''}<span class="grow"></span>${list.length?button(allOpen?'Свернуть все':'Развернуть все','expand',allOpen?'none':'all','link'):''}</div>
 ${shown.map(m=>{
 const part=list.filter(t=>t.module===m.id),opened=open.has(m.id);
 return `<section class="module"><div class="modhead">${selectBox('m:'+m.id,part,'Выбрать модуль '+m.name)}<button data-act="expand-module" data-id="${m.id}" aria-expanded="${opened}">${ico(m.icon)}<b>${m.name}</b><span class="muted">${part.filter(t=>active(t)).length} из ${part.length}</span><span class="grow"></span>${ico('chevron')}</button></div>${opened?groupRows(part):''}</section>`
 }).join('')||empty('Инструменты не найдены','Измените запрос или сбросьте фильтры.')}
 <p class="hint legend">«Пример» обозначает возможные инструменты для демонстрации большого каталога. В базовый набор демо входят 20 инструментов.</p>`;
 if(prior?.dataset.act&&!prior.isConnected){
  [...res.querySelectorAll('[data-act]')].find(x=>x.dataset.act===prior.dataset.act&&x.dataset.id===prior.dataset.id)?.focus({preventScroll:true})
 }
 document.querySelectorAll('[data-partial]').forEach(x=>x.indeterminate=true);
}
function bottom(){
 const b=$('bottom'),n=changed().length;
 b.className=selected.length&&tab==='tools'?'mass':'';
 b.hidden=!dirty()&&!(selected.length&&tab==='tools');
 if(selected.length&&tab==='tools'){b.innerHTML=`<strong>Выбрано · ${selected.length}</strong>${button('Включить','bulk','on','plain')}${button('Выключить','bulk','off','plain')}<span class="grow"></span>${iconBtn('Снять выделение','deselect','','close')}`;return}
 b.innerHTML=`<span class="footnote">${dirty()?'Есть несохранённые изменения':tab==='tools'?'Настройка инструментов · '+chosen().name:'Демонастройки'}</span>
 <span class="grow"></span>${dirty()?button('Отменить','discard','','btn'):''}
 <button class="btn primary" data-act="save" ${dirty()?'':'disabled'}>Сохранить</button>`
}
function accesses(){
 return `<section class="access"><div class="row sectionline"><h2>Доступ к ИИ-инструментам</h2><span class="grow"></span>${pill(saved.settings.connected&&saved.settings.agents.length?'Новые подключения разрешены':'Новые подключения отключены',saved.settings.connected&&saved.settings.agents.length?'green':'warm')}</div>
 <p class="hint">Правило открывает инструменты в пределах роли LMS. Статус приложения смотрите в списке сотрудников.</p>
 <div class="toolbar"><div class="segments">${button('Правила · '+saved.grants.filter(z=>!accessRole||z.role===accessRole).length,'mode','rules',accessMode==='rules'?'on':'')}${button('Сотрудники · '+fmt(recipientIds(saved.grants,accessRole).length),'mode','people',accessMode==='people'?'on':'')}</div>
 ${accessMode==='rules'?search('qaccess',queryAccess,'ФИО, роль или группа'):'<span class="grow"></span>'}
 ${button((byRole[accessRole]?.name||'Все роли')+ico('chevron'),'access-filter','','btn')}</div>
 <div id="accessrows"></div></section>`
}
function grantCountAll(){return recipientIds(saved.grants).length}
const labelType={all:'Вся роль',users:'Выбранные сотрудники',groups:'Группы'};
function accessrows(){
 const node=$('accessrows');if(!node)return;
 const all=saved.grants.filter(g=>!accessRole||g.role===accessRole);
 if(accessMode==='people'){
  const grants=new Map();
  for(const z of all)for(const p of members(z)){
   if(!grants.has(p.id))grants.set(p.id,[]);
   grants.get(p.id).push(z)
  }
  const arr=[...grants.keys()].map(id=>people[id]);
  const status=p=>connectionStatus(p,grants.get(p.id));
  node.innerHTML=audienceUI.mount('granted',arr,{grants,status});audienceUI.sync('granted');return
 }
 const rules=all.filter(z=>!queryAccess||matches(queryAccess,byRole[z.role].name+' '+who(z))||filterPeople(members(z),queryAccess).length);
 node.innerHTML=`<div class="accessrow headings"><span>Роль LMS</span><span>Кому выдан доступ</span><span>Получатели</span><span>Действия</span></div>`+(rules.map(z=>`<div class="accessrow">
 <div>${button(byRole[z.role].name,'pick',z.role,'link')}<small>${!grantTools(z).length?'Нет доступных инструментов':z.pilot?'Только сводка':'Инструменты · '+grantTools(z).length}</small></div>
 <div>${labelType[z.type]}<small>${who(z)}</small></div>
 ${button(fmt(members(z).length)+' чел.','members',z.id,'link')}
 <span class="row">${(saved.settings.connected&&saved.settings.agents.length&&members(z).length&&grantTools(z).length?button('Инструкция','instructions',z.id,'link'):'')+button('Отозвать','revoke',z.id,'dangerlink')}</span></div>`).join('')||empty('Нет подходящих правил','Выберите другую роль или нажмите «Выдать доступ».'))
}
function logs(){
 return '<div class="row sectionline"><h2>История изменений</h2><span class="grow"></span>'+button('Начать демо заново','reset-demo','','btn')+'</div><p class="hint">Действия администратора и сотрудников в этом браузере.</p>'+ (saved.history.map(ev=>'<div class="event"><span>'+esc(ev.time)+'</span><div><b>'+esc(ev.title)+'</b><p>'+esc(ev.text)+'</p></div></div>').join('')||empty('Пока нет изменений','Здесь появятся сохранённые настройки, выдачи и отзывы доступа.'))
}
function repaint(){
 const f=document.activeElement,k=f?.id,pos=f?.selectionStart,op=f?.dataset?.act,id=f?.dataset?.id,sy=$('page').scrollTop;
 $('page').innerHTML=renderHeader()+(tab==='tools'?toolview():tab==='home'?homeView():tab==='access'?accesses():tab==='log'?logs():settingsUI.render(tab,state.settings));
 counts();accessrows();bottom();
 $('page').querySelectorAll('[data-act=mode]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.id===accessMode));
 $('page').querySelector('[data-act=filters]')?.setAttribute('aria-expanded',filterPanel);
 $('page').querySelector('[data-act=current]')?.setAttribute('aria-pressed',current);
 $('tabs')?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 $('page').scrollTop=sy;
 const dest=k?$(k):op?[...$('page').querySelectorAll('[data-act]')].find(x=>x.dataset.act===op&&x.dataset.id===id):null;
 if(dest){dest.focus({preventScroll:true});if(pos!=null&&dest.setSelectionRange)dest.setSelectionRange(pos,pos)}
}
function gotoTab(id,route=true){
 $('toast').hidden=true;
 if(route){
  const hash=id==='tools'?'':'#'+id;
  if(location.hash!==hash)history.pushState(null,'',location.href.split('#')[0]+hash);
 }
 selected=[];tab=id;expandedMenu='';if(document.body.classList.contains('menuopen'))mobileMenu(false);renderRail();repaint();$('page').scrollTop=0;
 const target=$('tabs')?.querySelector('[aria-pressed=true]');
 target?.scrollIntoView({block:'nearest',inline:'nearest'});
 if(route)(target||$('page')).focus({preventScroll:true});
}

const audienceUI=(()=>{
 const blank=()=>({q:'',dept:'',job:'',city:'',group:'',status:'',page:0,only:false,expanded:false});
 const states={picker:blank(),review:blank(),members:blank(),granted:blank()};
 const blocks={},limit=20;
 const reset=k=>{states[k]=blank()};
 const opt=(key,label,raw,f)=>'<label class="rc-select"><select aria-label="'+label+'" data-facet="'+key+'" class="'+(f[key]?'rc-set':'')+'"><option value="">'+label+'</option>'+raw.map(([v,t])=>'<option value="'+esc(v)+'" '+(f[key]===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'+ico('chevron')+'</label>';
 function departments(arr,f){
  const count=new Map();
  for(const p of arr)for(const x of [p.dept,p.branch])count.set(x,(count.get(x)||0)+1);
  const choice=(v,n)=>'<option value="'+esc(v)+'" '+(f.dept===v?'selected':'')+'>'+esc(n)+' · '+fmt(count.get(v))+'</option>';
  return '<label class="rc-select rc-struct"><select aria-label="Структура компании" data-facet="dept" class="'+(f.dept?'rc-set':'')+'"><option value="">Все подразделения</option>'+orgUnits.map(([d,...kids])=>count.has(d)?'<optgroup label="'+d+'">'+choice(d,d+' целиком')+kids.filter(u=>count.has(u)).map(u=>choice(u,u)).join('')+'</optgroup>':'').join('')+'</select>'+ico('chevron')+'</label>'
 }
 function facets(k){
  const f=states[k],a=blocks[k].list;
  const choices=id=>uniq(a.map(p=>p[id])).sort((x,y)=>x.localeCompare(y,'ru')).map(x=>[x,x]);
  return departments(a,f)+opt('job','Должность',choices('job'),f)+opt('city','Город',choices('city'),f)+opt('group','Группа',groups.map((x,i)=>[String(i),x]).filter(([i])=>a.some(p=>p.groups.includes(+i))),f)+opt('status',k==='granted'?'Статус':'Доступ',k==='granted'?[['active','Подключено'],['invited','Приглашён'],['given','Доступ выдан'],['offline','Отключено'],['none','Нет действий']]:[['new','Без доступа'],['old','Уже есть доступ']],f)
 }
 function mount(k,list,option={}){
  blocks[k]={list,...option};
  const f=states[k],pick=k==='picker',full=pick||k==='granted',large=list.length>6;
  return '<div class="rc-dir rc-'+k+'" id="rc-'+k+'" data-dir="'+k+'">'+
   (full||large?'<div class="rc-query"><label class="search">'+ico('search')+'<input autocomplete="off" type="search" value="'+esc(f.q)+'" aria-label="Поиск сотрудников" placeholder="ФИО, почта или табельный номер" data-facet="q"></label>'+
   (full?'<button class="btn" aria-expanded="'+f.expanded+'" aria-controls="facets-'+k+'" data-dirbtn="toggle">'+ico('filter')+'Фильтры<span class="filter-count"></span></button>':'')+
   (pick?'<label class="inline"><input type="checkbox" data-facet="only" '+(f.only?'checked':'')+'>Только выбранные</label>':'')+
   '<button class="link" data-dirbtn="reset">Сбросить</button></div>':'')+
   (full?'<div id="facets-'+k+'" class="rc-facets" '+(f.expanded?'':'hidden')+'>'+facets(k)+'</div><div class="applied"></div>':'')+
   '<div class="rc-out">'+content(k)+'</div></div>'
 }
 function filter(k){
  const f=states[k],b=blocks[k];
  return filterPeople(b.list,f.q).filter(p=>
   (!f.only||asSet(g.ids).has(p.id))&&(!f.dept||f.dept===p.dept||f.dept===p.branch)&&(!f.job||f.job===p.job)&&(!f.city||f.city===p.city)&&(!f.group||p.groups.includes(+f.group))&&(!f.status||b.status(p)===f.status));
 }
 function content(k){
  const f=states[k],b=blocks[k],all=filter(k);
  const pick=k==='picker',rev=k==='review',access=k==='granted';
  const n=all.length;
  f.page=Math.max(0,Math.min(f.page,Math.ceil(n/limit)-1));
  const start=f.page*limit,page=all.slice(start,start+limit);
  const checked=pick?asSet(g.ids):new Set();
  const found=pick?all.filter(p=>checked.has(p.id)).length:0;
  b.filtered=all;
  const last=Math.ceil(n/limit)-1;
  const pages=uniq([0,f.page-1,f.page,f.page+1,last]).filter(x=>x>=0&&x<=last);
  const numbers=pages.map((x,i)=>(i&&x>pages[i-1]+1?'…':'')+'<button class="ic" aria-label="Страница '+(x+1)+'" data-dirbtn="page" data-page="'+x+'" '+(x===f.page?'aria-current="page"':'')+'>'+(x+1)+'</button>').join('');
  const nav=n>limit?'<div class="rc-pager"><button aria-label="Предыдущая страница" data-dirbtn="prev" class="ic" '+(!start?'disabled':'')+'>'+ico('back')+'</button><div class="rc-numbers">'+numbers+'</div><span aria-live="polite">'+fmt(start+1)+'–'+fmt(start+page.length)+' из '+fmt(n)+'</span><button aria-label="Следующая страница" data-dirbtn="next" class="ic" '+(start+limit>=n?'disabled':'')+'>'+ico('back')+'</button></div>':'';
  const summary=pick||access||b.list.length>6?'<div class="rc-sum">'+
   (pick?'<label class="inline"><input aria-label="Выбрать всех найденных" data-facet="all" type="checkbox" '+(n&&n===found?'checked':'')+(n?'':' disabled')+'> '+(n&&found===n?'Снять выбор в списке':'Выбрать всех на всех страницах')+' · '+fmt(n)+'</label>':'<span>Найдено · '+fmt(n)+'</span>')+
   (pick&&g.ids.length?'<button class="link" data-dirbtn="clear">Очистить выбор</button>':'')+'<span class="grow"></span>'+nav+'</div>':'';
  return summary+'<div class="rc-scroll" role="region" aria-label="Список сотрудников">'+(page.map(p=>{
   if(access)return employeeAccessRow(p,b.grants.get(p.id));
   const checkedRow=pick&&checked.has(p.id);
   const covered=b.old?.has(p.id);
   return '<'+(pick?'label':'div')+' class="rc-entry'+(checkedRow?' rc-chosen':'')+'">'+
    (pick?'<input type="checkbox" data-facet="one" value="'+p.id+'" aria-label="Выбрать '+esc(p.name)+'" '+(checkedRow?'checked':'')+'>':'')+
    avatar(p)+'<div class="rc-main"><b>'+esc(p.name)+'</b><small>'+esc(p.job)+' · № '+p.number+'</small></div>'+
    '<div class="rc-meta">'+esc(p.dept)+'<small>'+esc(p.city)+'</small></div>'+
    ((pick||rev)?'<span class="rc-state">'+(covered?pill('Уже есть доступ'):rev?pill('Новый','blue'):'')+'</span>':'')+'</'+(pick?'label':'div')+'>'
  }).join('')||empty('Сотрудников не найдено',f.only?'Снимите отметку «Только выбранные» или измените фильтры.':'Измените запрос или сбросьте фильтры.'))+'</div>';
 }
 function sync(k){
  const el=$('rc-'+k);if(!el)return;
  const {filtered}=blocks[k],f=states[k];
  const reset=el.querySelector('[data-dirbtn="reset"]');
  if(reset)reset.hidden=![f.q,f.dept,f.job,f.city,f.group,f.status,f.only].some(Boolean);
  const selects=[...el.querySelectorAll('select[data-facet]')].filter(s=>s.value);
  const count=el.querySelector('.filter-count');
  if(count){
   count.innerHTML=selects.length?pill(selects.length,'blue'):'';
   el.querySelector('.applied').innerHTML=selects.map(s=>'<button class="chip on" data-dirbtn="remove" data-field="'+s.dataset.facet+'" aria-label="Убрать фильтр '+esc(s.getAttribute('aria-label'))+'">'+esc(s.selectedOptions[0].textContent)+ico('close')+'</button>').join('');
  }
  if(k!=='picker')return;
  const selected=asSet(g.ids),n=filtered.filter(p=>selected.has(p.id)).length;
  el.querySelector('[data-facet="all"]').indeterminate=!!n&&n!==filtered.length;
 }
 function redraw(k,keep=false){
  const el=$('rc-'+k),out=el.querySelector('.rc-out'),sy=keep?out.querySelector('.rc-scroll').scrollTop:0;
  out.innerHTML=content(k);out.querySelector('.rc-scroll').scrollTop=sy;sync(k);
  if(k==='picker')refreshGrant()
 }
 function update(ev){
  const el=ev.target,a=el.dataset.facet;if(!a||ev.type!==(a==='q'?'input':'change'))return;
  const parent=el.closest('[data-dir]'),k=parent.dataset.dir,f=states[k],b=blocks[k];
  if(a==='all'||a==='one'){
   const sel=new Set(g.ids);
   for(const id of a==='all'?b.filtered.map(p=>p.id):[el.value])el.checked?sel.add(id):sel.delete(id);
   g.ids=[...sel];
   redraw(k,true);
   const dest=parent.querySelector(a==='all'?'[data-facet="all"]':'[data-facet="one"][value="'+el.value+'"]');
   (dest||parent.querySelector('[data-facet=only]')).focus({preventScroll:true});return
  }
  f[a]=el.type==='checkbox'?el.checked:el.value;
  if(el.tagName==='SELECT')el.classList.toggle('rc-set',!!el.value);
  f.page=0;redraw(k);
 }
 document.addEventListener('change',update);
 document.addEventListener('input',update);
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-dirbtn]');if(!btn)return;
  const parent=btn.closest('[data-dir]'),k=parent.dataset.dir,a=btn.dataset.dirbtn;
  if(a==='toggle'){
   const f=states[k];f.expanded=!f.expanded;
   btn.setAttribute('aria-expanded',f.expanded);
   parent.querySelector('.rc-facets').hidden=!f.expanded;
   if(f.expanded)parent.querySelector('select[data-facet]').focus();
   return
  }
  if(a==='remove'){
   const select=parent.querySelector('[data-facet="'+btn.dataset.field+'"]');
   select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));
   parent.querySelector('[data-dirbtn="toggle"]').focus();return
  }
  if(a==='page')states[k].page=Number(btn.dataset.page);
  if(a==='prev'||a==='next')states[k].page+=a==='next'?1:-1;
  if(a==='clear'){g.ids=[];states[k].only=false;parent.querySelector('[data-facet="only"]').checked=false}
  if(a==='reset'){
   const expanded=states[k].expanded;reset(k);states[k].expanded=expanded;
   parent.querySelectorAll('.rc-facets select,.rc-query input').forEach(el=>{
    if(el.type==='checkbox')el.checked=false;
    else el.value='';
    el.classList.remove('rc-set')
   });
  }
  redraw(k);
  if(['page','prev','next'].includes(a)){
   const pager=parent.querySelector('.rc-pager');
   (pager.querySelector('[data-dirbtn="'+a+'"]:not(:disabled):not([data-page])')||pager.querySelector('[aria-current]')).focus({preventScroll:true});
   parent.querySelector('.rc-sum').scrollIntoView({block:'start'});
  }else parent.querySelector('[data-facet=q]')?.focus();
 });
 return {mount,reset,sync}
})();

function grantInfo(z,p){
 const prev=g;
 try{g=z;const info=mailInfo();return p?{...info,name:p.name}:info}
 finally{g=prev}
}
function listPeople(arr){audienceUI.reset('members');return audienceUI.mount('members',arr)}
function grantTools(z){return usable(z.role).filter(t=>!z.pilot||t.id==='get_learning_summary')}
function priorIds(z){
 return new Set(recipientIds(saved.grants.filter(y=>y.role===z.role&&grantTools(y).length)))
}
function coveredIds(z){
 const needed=grantTools(z);
 if(!needed.length)return new Set();
 const matches=saved.grants.filter(y=>y.role===z.role&&(!y.pilot||needed.every(t=>t.id==='get_learning_summary')));
 return new Set(recipientIds(matches))
}
function newRecipients(z){
 const current=members(z);
 if(z.newIds)return current.filter(p=>asSet(z.newIds).has(p.id));
 const existing=priorIds(z);
 return current.filter(p=>!existing.has(p.id))
}
function grantState(){
 const included=members(g),old=priorIds(g),fresh=included.filter(p=>!old.has(p.id));
 const covered=coveredIds(g);
 const duplicate=included.length>0&&(g.type==='users'?!fresh.length&&included.every(p=>covered.has(p.id)):
 saved.grants.some(y=>y.role===g.role&&(!y.pilot||g.pilot)&&(y.type==='all'||(y.type===g.type&&g.ids.every(id=>y.ids.includes(id))))));
 return {included,old,fresh,duplicate}
}
const inviteReady=(s=saved.settings)=>!!(s.connected&&s.agents?.length);
function issueLabel(n){return !n?'Сохранить правило':g.notify?'Выдать доступ и пригласить':'Выдать доступ'}
function noticeHint(n){
 if(!n)return 'Повторных писем не будет.';
 return g.notify?'Только новые получатели · '+fmt(n)+'. Демо без отправки писем.':'Сотрудники смогут открыть «Подключение ИИ» в своём профиле.'
}
function changeNotice(el){
 if(!g||modal?.type!=='review')return;
 g.notify=el.checked;
 const n=newRecipients(g).length;
 $('noticeHint').textContent=noticeHint(n);
 $('dialog').querySelector('[data-act="issue"]').textContent=issueLabel(n)
}
function grantPick(){
 const base=forRole(g.role);
 if(g.type==='all')return '<div class="rc-all">'+ico('team')+'<div><b>'+fmt(base.length)+' чел. с ролью «'+byRole[g.role].name+'»</b><small>Доступ получат и те, кому назначат эту роль позже.</small></div></div>';
 if(g.type==='users'){
  const old=priorIds(g);
  return audienceUI.mount('picker',base,{old,status:p=>old.has(p.id)?'old':'new'})
 }
 return groups.map((name,i)=>({id:String(i),name,n:base.filter(p=>p.groups.includes(i)).length})).filter(v=>v.n&&matches(layerSearch,v.name))
 .sort((a,b)=>Number(g.ids.includes(b.id))-Number(g.ids.includes(a.id))).map(v=>
 '<label class="choice"><input type="checkbox" data-act="audience" data-id="'+v.id+'" '+(g.ids.includes(v.id)?'checked':'')+'><span>'+v.name+'</span><small>'+fmt(v.n)+' чел.</small></label>'
 ).join('')||empty('Группы не найдены','Выберите другую роль или измените запрос.')
}
function refreshGrant(){
 if(!$('grantTotal'))return;
 const {included,fresh,duplicate}=grantState();
 $('grantTotal').innerHTML=duplicate?'Этот доступ уже выдан · '+button('К правилам','existing','','link'):'Выбрано · <b>'+fmt(included.length)+'</b>'+(fresh.length!==included.length?' · Новых '+fmt(fresh.length):'');
 $('dialog').querySelector('[data-act="review"]').disabled=duplicate||!included.length||!grantTools(g).length;
}
function actionSetSummary(ts){
 if(!ts.length)return info('Нет доступных инструментов. '+button('Настроить инструменты','edit-grant','','link'),'warm');
 const writes=ts.filter(t=>t.write).length;
 return '<details class="rc-tools"><summary>'+ico('list')+(g.pilot?'Сводка по обучению':'Инструменты · '+ts.length)+(writes?' · Запись '+writes:'')+ico('chevron')+'</summary><div>'+ts.map(t=>'<div>'+esc(t.name)+(t.idea?' '+pill('Пример','idea'):'')+(t.write?' '+pill('Запись','warm'):'')+'</div>').join('')+'</div></details>'
}
function grantStep(){
 const types={all:'Вся роль',groups:'Группы',users:'Сотрудники'},pilot=g.pilot;
 const roleName=byRole[g.role].name;
 const content='<div class="rc-role"><span>Роль в LMS</span>'+(pilot?'<b>'+roleName+'</b>':button(roleName+ico('chevron'),'pickgrant','','btn'))+'<span class="grow"></span>'+actionSetSummary(grantTools(g))+'</div>'+
 '<div class="segments" role="group" aria-label="Кому выдать доступ">'+Object.entries(types).map(([key,t])=>button(t,'audtype',key,key===g.type?'on':'')).join('')+'</div>'+
 (g.role==='manager'&&!pilot?'<p class="hint">Для действий администратора нужна уже назначенная роль «Администратор».</p>':'')+
 (g.type==='groups'?'<p class="hint">В группах учитываются только сотрудники с ролью «'+roleName+'». Состав обновляется автоматически.</p>'+search('layerq',layerSearch,'Найти группу'):
 g.type==='users'?'<p class="hint">Показаны только сотрудники с выбранной ролью.</p>':'')+
 '<div class="'+(g.type==='groups'?'choices gchoices':'')+'" id="choices">'+grantPick()+'</div>';
 box(pilot?'Пилот для руководителей':'Выдать доступ',content,
 '<div id="grantTotal" aria-live="polite"></div><span class="grow"></span>'+cancelBtn()+primary('Проверить список','review'),'Шаг 1 из 2 · Получатели');
 $('dialog').dataset.audience=g.type;
 if(g.type==='users')audienceUI.sync('picker');
 $('dialog').querySelectorAll('[data-act=audtype]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.id===g.type));
 refreshGrant()
}
function grantReview(){
 const {included,old,fresh,duplicate}=grantState(),ts=grantTools(g);
 if(!included.length||duplicate||!ts.length){showBox('grant');return}
 audienceUI.reset('review');
 const n=fresh.length,prev=included.length-n,complete=coveredIds(g);
 const scope=g.type==='users'?'Персональный доступ':g.type==='groups'?'Группы · '+who(g):'Вся роль';
 const note=g.type==='users'?'При снятии роли доступ по этому правилу закроется.':g.type==='groups'?'Состав обновляется вместе с группой. Доступ получают только участники с этой ролью.':'Доступ получат и те, кому назначат эту роль позже.';
 const label=byRole[g.role].name;
 const rows=audienceUI.mount('review',fresh.concat(included.filter(p=>old.has(p.id))),{old});
 box('Выдача доступа',
 '<div class="rc-reviewhead"><div><h3>'+label+'</h3><small>'+esc(scope)+'</small></div>'+actionSetSummary(ts)+'</div>'+
 '<div class="rc-result"><h3>Получатели · '+fmt(included.length)+'</h3></div>'+
 '<p class="rc-previous">Новых · <b>'+fmt(n)+'</b> &nbsp; Уже есть доступ · <b>'+fmt(prev)+'</b></p>'+
 (prev&&included.some(p=>old.has(p.id)&&!complete.has(p.id))?'<p class="rc-previous">Участники пилота получат полный набор действий роли без повторного приглашения.</p>':'')+
 (included.length>6?'<details class="recipient-list"><summary>Посмотреть список</summary>'+rows+'</details>':rows)+'<p class="rc-after">'+note+'</p>'+
 (n?'<label class="rc-notice"><input type="checkbox" data-act="notify" aria-describedby="noticeHint" '+(g.notify?'checked':'')+'><span>Уведомить новых по почте<small id="noticeHint">'+noticeHint(n)+'</small></span></label>':''),
 button('Изменить список','back-grant')+primary(issueLabel(n),'issue'),'Шаг 2 из 2 · Подтверждение');
 audienceUI.sync('review')
}

let layerSearch='',afterSave='';
const closeBox=()=>{modal=null;if($('dialog').open)$('dialog').close()};
const cancelBtn=()=>button('Отмена','dismiss');
const primary=(text,a,disabled=false)=>`<button class="btn primary" data-act="${a}" ${disabled?'disabled':''}>${text}</button>`;
function box(title,content,foot='',sub=''){
 $('toast').hidden=true;
 const el=$('dialog');
 el.innerHTML=`<div class="dhead"><div><h2 id="modalHead">${title}</h2>${sub?'<small>'+sub+'</small>':''}</div>${iconBtn('Закрыть','dismiss','','close')}</div><div class="dbody">${content}</div>${foot?'<div class="dfoot">'+foot+'</div>':''}`;
 el.dataset.view=modal.type;
 if(!el.open)el.showModal();
 if(!$('layerq')||innerWidth<=750){const title=$('modalHead');title.tabIndex=-1;title.focus({preventScroll:true})}
 if($('layerq')&&innerWidth>750)$('layerq').focus({preventScroll:true});
}
function showBox(type,id=''){
 modal={type,id};layerSearch='';
 
 drawBox()
}
function roleList(){
 let a=modal.type==='roles'?button(ico('company')+'<span><b>Вся компания</b><small>Общий список разрешённых инструментов</small></span>','pick','company','choice'):'';
 if(modal.type==='access-filter')a=button('Все роли','pick','','choice');
 const list=roles.filter(r=>matches(layerSearch,r.name)&&!(modal.type==='copyrole'&&r.id===role));
 return (matches(layerSearch,modal.type==='roles'?'Вся компания':'Все роли')?a:'')+['system','custom'].map(k=>{
  const rows=list.filter(r=>r.kind===k);
  return rows.length?'<div class="over">'+(k==='system'?'Основные':'Другие роли LMS')+'</div>'+rows.map(r=>button('<span>'+r.name+'<small>'+fmt(forRole(r.id).length)+' чел. · Инструменты · '+usable(r.id,state).length+'</small></span>'+((modal.type==='pickgrant'?g.role:modal.type==='access-filter'?accessRole:role)===r.id?ico('ok'):''),'pick',r.id,'choice')).join(''):''
 }).join('')||empty('Роль не найдена')
}
const rule=i=>saved.grants.find(z=>z.id===i);
const ruleNames=ids=>ids.map(id=>byTool[id].name).join(', ');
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
function invitation(){
 const {role,question}=mailInfo(),apps=saved.settings.agents;
 const app=apps.includes('OpenCode')?'OpenCode':apps[0];
 return [
  'Администратор разрешил вам подключить Skillaz по роли «'+role+'».',
  g.notify?'1. В письме нажмите «Перейти в Skillaz» и войдите под своей учётной записью LMS.':'1. Войдите в Skillaz под своей учётной записью LMS. В профиле откройте «Подключение ИИ».',
  '2. Посмотрите, какие действия разрешил администратор. Выбирать инструменты самостоятельно не нужно.',
  '3. Выберите '+(apps.length>1?'приложение, например '+app+',':'«'+app+'»')+' и подключите в нём Skillaz по инструкции на экране.',
  'Попробуйте спросить «'+question+'»'
 ].join('\n')
}
function beginGrant(pilot=false){
 if(dirty()){afterSave=pilot?'pilot':'grant';showBox('save');return}
 if(!inviteReady()){showBox('inactive');return}
 audienceUI.reset('picker');g={role:pilot||role==='company'?'manager':role,type:pilot?'groups':'users',ids:pilot?['5']:[],pilot,notify:true};showBox('grant')
}
function issue(){
 if(!inviteReady()){showBox('inactive');return}
 const {included,duplicate}=grantState();if(!included.length||duplicate||!grantTools(g).length)return;
 const newIds=newRecipients(g).map(p=>p.id);
 delete g.selections;
 const item={...g,id:Date.now().toString(),newIds,notify:g.notify&&newIds.length>0};
 g=item;
 state.grants.unshift(item);saved.grants=clone(state.grants);record('Доступ выдан · '+byRole[g.role].name,who(g)+' · '+included.length+' чел. · '+(item.notify?'Подготовлено приглашений в демо · '+newIds.length:'Без приглашения'));
 audienceUI.reset('granted');accessRole='';queryAccess='';accessMode='rules';gotoTab('access');showBox('done');
}
function drawBox(){
 const {type,id}=modal;
 if(['roles','copyrole','access-filter','pickgrant'].includes(type)){
  box(type==='copyrole'?'Скопировать настройки из роли':'Выберите роль',search('layerq',layerSearch,'Поиск по ролям')+'<div class="choices" id="choices">'+roleList()+'</div>',type==='pickgrant'?button('Назад','back-grant'):'','Ролей в LMS · '+roles.length);return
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
  box('Скопировать настройки?',`<p>Роль «${chosen().name}» получит совместимые настройки роли «${source.name}». Текущий набор будет заменён. Получатели останутся прежними.</p>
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
  const n=g.newIds?.length||0;
  if(type==='done'){
   box('Доступ выдан', '<div class="successrow">'+ico('ok')+'<b>'+byRole[g.role].name+' · '+fmt(members(g).length)+' чел.</b></div>'+
    '<p class="hint">'+(g.notify?'Приглашений подготовлено · '+fmt(n)+'. В демо письма не отправляются.':'Сотрудники могут настроить приложение в разделе «Подключение ИИ».')+'</p>'+
    '<p class="hint">Проверить статус можно в разделе «Доступы» → «Сотрудники».</p>',button('Открыть как сотрудник','open-grant',g.id)+primary('К доступам','dismiss'));return
  }
  box('Инструкция для сотрудников','<label class="flabel" for="instructions">Как подключить Skillaz</label><textarea readonly id="instructions" rows="8">'+esc(invitation())+'</textarea>'+button(ico('copy')+'Скопировать инструкцию','invitation','','plain'),primary('Готово','dismiss'));return
 }
 if(type==='save'){
  const names=changed().map(k=>k==='company'?'Вся компания':byRole[k].name);
  box(afterSave?'Сначала сохраните настройки':'Сохранить изменения?',`<p>Изменения применятся к действующим правилам. Новых получателей можно выбрать после сохранения.</p>
  ${changedSettings()?'<h3 class="spaced">Параметры подключения</h3><p class="hint">'+(inviteReady(state.settings)?'Новые подключения разрешены. Приложения — '+state.settings.agents.map(esc).join(', ')+'.':state.settings.connected?'Приложения не выбраны. Новые подключения недоступны.':'Новые подключения отключены.')+' Максимальный срок — '+(state.settings.days==='forever'?'бессрочно':state.settings.days+' дней')+'. Скрытие имён '+(state.settings.mask?'включено':'отключено')+'.</p>':''}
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
  box(disabled?'Новые подключения отключены':'Нет разрешённых приложений',
   info((disabled?'В настройках разрешите новые подключения к Skillaz. ':'')+(!saved.settings.agents?.length?'Выберите хотя бы одно приложение для сотрудников. ':'')+'Сохраните настройки и вернитесь к выдаче доступа.'),
   cancelBtn()+primary('Настройки','open-settings'));return
 }
 if(type==='how'||type==='help'){
 box('Как выдать доступ',`<div class="plan">
 <h3>1. Разрешите личные подключения</h3><p>Включите новые подключения и выберите приложения, которыми смогут пользоваться сотрудники. ${button('Параметры подключения','open-settings','','link')}</p>
 <h3>2. Настройте действия для роли</h3><p>В «Инструментах» выберите роль и сохраните разрешённые действия. Сотрудник получит готовый набор в пределах своих прав в LMS.</p>
 <h3>3. Пригласите сотрудников</h3><p>Нажмите «Выдать доступ», выберите всю роль, группы или отдельных сотрудников. Проверьте список и нажмите «Выдать доступ и пригласить». Уведомление можно отключить. В письме только ссылка на страницу Skillaz и инструкция. Токенов и паролей в нём нет.</p>
 <h3>4. Сотрудник подключит приложение</h3><p>Он нажмёт «Перейти в Skillaz», войдёт под своей учётной записью LMS и увидит разрешённые действия. Затем выберет доступное приложение, например OpenCode, и подключит в нём Skillaz по инструкции.</p></div>
 <a href="./guide/" target="_blank" rel="noopener noreferrer">Открыть подробный гайд ↗</a>`,button('Запустить пилот','pilot')+primary('Выдать доступ','grant'));return
 }
}

// Isolated walkthrough. No network, email, authentication or actual secrets.
function employeeAccessRow(p,grants){
 const available=grants.filter(z=>grantTools(z).length);
 const linked=linkedRows(p,available);
 const status=connectionStatus(p,grants);
 const invited=status==='invited';
 const badge={none:pill('Нет действий','warm'),active:pill('Подключено','green'),invited:pill('Приглашён','blue'),offline:pill('Отключено'),given:pill('Доступ выдан')}[status];
 const pick=available.find(z=>z.id===linked[0]?.ruleId)||available[0];
 return `<div class="accessrow personrow"><div>${pname(p)}</div><div>${uniq(grants.map(z=>byRole[z.role].name)).join(', ')}</div>
 <div>${badge}<small>${linked.length?uniq(linked.map(x=>esc(x.agent))).join(', '):invited?'Приглашение в демо':'Без подключения'}</small></div>
 <div class="accessLinks">${pick?button('Открыть профиль','experience',p.id+'|'+pick.id,'link'):''}${button('Источники доступа','sources',p.id,'link')}</div></div>`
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
  'Откройте ~/.codex/config.toml и добавьте секцию [mcp_servers.skillaz]. После перезапуска проверьте список командой codex mcp list.',
  'Добавьте skillaz в mcpServers файла .mcp.json в корне проекта. Подтвердите сервер при запуске Claude Code и проверьте его через /mcp.',
  'В OpenCode v2 добавьте skillaz в раздел mcp.servers файла opencode.jsonc. Проверьте список через opencode mcp list.',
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
 const steps=['Приложения','Набор действий','Получатели','Подтверждение','Доступ выдан','Личный кабинет','Инструкция','Первый запрос','Статусы'];
 const seconds=[7,8,8,8,9.5,9.5,12,10,8];
 const pointer=`<svg id="wPointer" viewBox="0 0 25 29" width="25" height="29" aria-hidden="true"><path d="M2 2L22 15L13 16L10 26Z" fill="#152749" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
 let step=0,auto=true,running=false,done=false,frameId=0,elapsed=0,prev=0,rate=1,info,apps,app,toolsFor,days,linkedRule,hasToken=false,seen=false,fromReview=false;
 function data(){
  return [
   ['Выбрать приложения','Администратор выбирает приложения и срок подключения в настройках Skillaz. Сотрудник сам решит, каким из них пользоваться.','Это общая настройка компании. Её достаточно сделать один раз.'],
   ['Что сможет делать ИИ','Для роли «Руководитель» включаем сводку по обучению. Для пилота достаточно одного действия.','До выбора получателей новое правило никому не выдано.'],
   ['Кому выдать доступ','Нажимаем «Выдать доступ», выбираем роль и группу «Пилот». В списке сразу видны три руководителя.','Для большой компании можно выбрать людей по подразделению, должности и городу.'],
   ['Как пригласить людей','Проверяем список и оставляем галочку «Уведомить новых по почте». После подтверждения у каждого будет своё приглашение.','У сотрудника появится право на подключение. Приложение он выберет сам.'],
   ['Доступ выдан','Для новых получателей подготовлены приглашения. Теперь можно открыть профиль сотрудника и проверить подключение.','В письме нет токена. Пересылка письма не передаёт права другому человеку.'],
   ['Как выбрать приложение','После входа в Skillaz сотрудник видит доступные действия. Можно выбрать любое разрешённое приложение, которым он уже пользуется.','Набор действий задан администратором. Подключать каждую функцию отдельно не нужно.'],
   ['Как подключить '+app,'Skillaz показывает инструкцию для выбранного приложения. Сотрудник один раз создаёт личный токен и добавляет подключение в '+app+'.','Токен хранится у владельца. Его нельзя отправлять в переписку или вставлять в запрос к ИИ.'],
   ['Первый вопрос в '+app,'Сотрудник пишет в своём приложении. Skillaz проверяет его доступ при запросе и возвращает разрешённые данные.',info.pilot?'В пилоте видна общая сводка. Запросить фамилии или изменить срок курса нельзя.':'Права приложения ограничены доступом сотрудника в LMS.'],
   ['Как понять, кто подключился','Администратор открывает список сотрудников в разделе «Доступы». Статус меняется после первого успешного обращения из приложения.','Отзыв правила закрывает выданные через него права. Другие правила продолжают действовать.']
  ][step]
 }
 function settingScreen(){
  return frame('Личные подключения',
   row(`<span class="wswitch" data-tick="1" data-cue="a"></span>Разрешить новые подключения к Skillaz`)+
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
   row(mark(2)+'<span>Пилот<small>3 руководителя</small></span>','wchoice','b')+
   row(mark(9)+'<span>Отдел продаж<small>Руководителей · '+fmt(forRole('manager').filter(p=>p.groups.includes(0)).length)+'</small></span>','wchoice')+
   bottom('<span data-reveal="2">Получат доступ · <b>3</b></span>'+gap+btnNext('Проверить список','c')))
 }
 function reviewScreen(){
  return card(row('<h3>Выдача доступа</h3>'+gap+stateText('Шаг 2 из 2'))+
   '<p>Руководитель · Пилот</p>'+stateText('Только сводка по обучению · 3 получателя')+
   [3,6,9].map(k=>row(avatar(people[k])+people[k].name+gap+pill('Новый','blue'),'wlite')).join('')+
   row(mark(0)+'<div>Уведомить новых по почте<small>Только новые получатели · 3</small></div>','wchoice','a')+
   bottom(onFlag('Приглашены · 3',2)+gap+btnNext('Выдать доступ и пригласить','b')))
 }
 function issuedScreen(){
  return card('<h3>Доступ выдан</h3>'+row(tick()+'Руководитель · 3 чел.','wchoice')+
   '<p>Приглашений подготовлено · 3. В демо письма не отправляются.</p>'+
   '<p>Проверить статус можно в разделе «Доступы» → «Сотрудники».</p>'+
   bottom(btnNext('Открыть как сотрудник','a')))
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
 function sampleAnswer(info){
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
   '<div data-reveal="1" class="wanswer">'+row('<span class="wsymbol"></span><b>Skillaz</b>')+sampleAnswer(info)+'</div>'+
   (info.pilot?'<div data-reveal="2" class="wdeny">'+ico('lock')+' Доступна общая сводка без фамилий и действий с курсами.</div>':'')+
   (!auto?bottom(ctl('Другое приложение','choose')+gap+ctl('Готово','close','btn primary')):''),'wresult')
 }
 function summaryScreen(){
  return frame('Доступы',row('<div class="wsegments"><span>Правила</span><b data-cue="a">Сотрудники</b></div>')+
   row(ico('filter')+'Группа · Пилот','wfield wsearch')+[3,6,9].map((k,i)=>row(avatar(people[k])+'<div>'+people[k].name+'<small>Руководитель</small></div>'+gap+(i?pill('Приглашён','blue'):'<span data-cue="b" id="wConnected">'+pill('Приглашён','blue')+'</span>'),'wstatus')).join('')+
   bottom(gap+ctl('Попробовать самому','manual','btn primary')))
 }
 const screens=[settingScreen,roleScreen,groupScreen,reviewScreen,issuedScreen,appStep,configScreen,resultScreen,summaryScreen];
 const cues=[
  [[1.7,'a'],[3.5,'b'],[5.4,'c']],[[3.2,'a'],[5.65,'b']],[[1,'a'],[2.7,'b'],[5.9,'c']],[[2.15,'a'],[5.3,'b']],[[8,'a']],[[3.45,'a'],[7.7,'b']],[[2,'a'],[6.15,'b'],[10,'c']],[[3,''],[6,'']],[[1,'a'],[2.7,'b']]
 ];

 let cueIndex=-1, dateMode='90', userStep=false;
 const elapsedView=()=> Math.round((seconds.slice(0,step).reduce((a,b)=>a+b,0)+elapsed));
 const duration=seconds.reduce((a,b)=>a+b,0);
 const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 function appStep(){
  const rules=linkedRule?grantTools(linkedRule):toolsFor;
  return card(row(logo+gap+personTag(),'whead')+'<h3>Подключение ИИ</h3>'+
   row(ico('lock')+'<div>'+esc(info.scope)+(rules.length>1?`<details><summary>Все действия · ${rules.length}</summary>${rules.map(t=>esc(t.name)).join(' · ')}</details>`:'')+'</div>','wrights')+
   '<h4>Выберите приложение</h4><div class="wapps">'+apps.map(a=>ctl(appLogo(a)+esc(a)+gap+'<span class="wradio"></span>','app-'+agentList.indexOf(a),'wapp',a===app?'data-appchoice data-cue="a"':'')).join('')+'</div>'+
   bottom('<label class="wdays">Срок <select aria-label="Срок подключения" id="wDays">'+['7','30','90','forever'].filter(d=>dateMode==='forever'||Number(d)<=Number(dateMode)).map(d=>'<option value="'+d+'" '+(days===d?'selected':'')+'>'+(d==='forever'?'Без ограничения':d+' дней')+'</option>').join('')+'</select></label>'+gap+btnNext('Создать токен','b')))
 }
 function loginScreen(){
  return card(row(logo+gap+pill('Демо'),'whead')+'<h3>Войдите в Skillaz</h3><p>Откройте приглашение под своей учётной записью LMS. Для примера выбрана учётная запись получателя.</p>'+row(avatar({id:3,name:info.name})+'<div><b>'+esc(info.name)+'</b><small>'+esc(info.role)+'</small></div>','wlogin')+bottom(btnNext('Продолжить как '+esc(info.name.split(' ')[0]))),'wloginbox')
 }
 const currentStatus=()=>step===4?'Доступы':step===7?app:step>=5&&step<=6?'Личный кабинет':'Настройки MCP';
 function draw(){
  cancelAnimationFrame(frameId);prev=0;elapsed=0;cueIndex=-1;done=false;
  const isEmp=step>=5&&step<=7;
  const [title,subtitle,hint]=data();
  const pos=auto?step+1:userStep?2:1;
  const stages=auto?steps:steps.slice(4,6);
  const trail=stages.map((s,i)=>ctl('<span><i></i></span>', 'jump-'+(auto?i:i+4),'wdot '+(i+1<pos?'past':i+1===pos?'here':''),'aria-label="'+s+'" title="'+s+'" '+(i+1===pos?'aria-current="step"':''))).join('');
  root.className=(isEmp?'wemployee ':'')+(auto?'auto':'manual');
  root.innerHTML=`<header class="wtop">
    <div class="wtabs">${ctl('Администратор','admin','', 'aria-pressed="'+!isEmp+'"')}${ctl('Сотрудник','employee','', 'aria-pressed="'+isEmp+'"')}</div>
    ${gap}<small>${auto?'Автодемо · без отправки писем':'Приглашение сотрудника'}</small>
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
    ${step<4?ctl('К сотруднику →','employee','link wskip'):''}
    ${ctl(ico('back'),'prev','btn warrow','aria-label="Предыдущий шаг" '+(!step?'disabled':''))}
    ${ctl(ico('back'),'next','btn warrow wnext','aria-label="Следующий шаг" '+(step===8?'disabled':''))}
    </div>`:`<div class="wbuttons">
    ${ctl(ico('back')+(step===4&&!userStep?'Закрыть':'Назад'),step===4&&!userStep?'close':'prev','plain')}
    ${gap}${step===7&&linkedRule&&seen?ctl('К статусам','statuses','btn'):ctl('<span class="playshape"></span>Смотреть всё','replay','link')}
    </div>`}</div>`;
  $('toast').hidden=true;
  if(!root.open)root.showModal();
  $w('#walkTitle').focus({preventScroll:true});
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
  if(clearRoute&&location.hash==='#demo')try{history.replaceState(null,'',location.href.split('#')[0]+(tab==='tools'?'':'#'+tab))}catch{}
 }
 function init(){
  info=demoUser();apps=agentList.slice(0,3);app='OpenCode';days=dateMode='90';
  rate=1;seen=hasToken=userStep=fromReview=false;toolsFor=[byTool.get_learning_summary];linkedRule=null
 }
 function start(n=0){init();auto=running=true;step=n;draw()}
 function setup(agent){const i=agentList.indexOf(agent);return {config:configs[i],doc:docs[i],file:files[i],how:how[i]}}
 function manualPilot(){close();closeBox();beginGrant(true)}
 function employee(){if(auto)move(5);else openEmployee()}
 function next(){
  if(auto){if(step<8)move(step+1);return}
  if(step===4&&!userStep){userStep=true;draw();$w('#walkTitle').textContent='Вход под своим именем';$w('.wcaption p').textContent='Skillaz сверяет рабочую учётную запись с получателем приглашения.';return}
  if(step===4&&userStep)openEmployee();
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
   case 'test':if(auto)next();return;
   case 'statuses':close();closeBox();accessMode='people';accessRole=queryAccess='';gotoTab('access');return;
  }
 });
 root.addEventListener('keydown',e=>{
  if(!auto||e.target.tagName==='SELECT')return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pause()}
  if(e.key==='ArrowRight'){e.preventDefault();next()}
  if(e.key==='ArrowLeft'){e.preventDefault();back()}
 });
 return {start,close,setup,appLogo,answer:sampleAnswer}
})();


// The employee workspace deliberately never accepts or stores real credentials.
const employee=(()=>{
 const root=document.createElement('div');
 root.id='mySkillaz';
 root.hidden=true;
 document.body.append(root);
 const allowed=['Codex','Claude Code','OpenCode','Другой клиент MCP'];
 const btn=(title,act,cls='btn',attr='')=>'<button type="button" class="'+cls+'" data-self="'+esc(act)+'" '+attr+'>'+title+'</button>';
 const date=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit'})};
 const config=()=>walk.setup(app);
 let person,grant,available,description,apps,app,section,days,token,confirmId,answer,priorTitle,query;
 const activeRows=()=>saved.settings.people.filter(x=>x.status==='active'&&x.personId===person.id&&x.ruleId===grant.id);
 const connected=()=>activeRows().find(x=>x.agent===app);
 const canOpen=()=>person&&grant&&member(person,grant)&&rule(grant.id)&&grantTools(grant).length;
 function show(pid,ruleId){
  $('toast').hidden=true;
  if(root.hidden)priorTitle=document.title;
  document.title='Подключение ИИ · Мой профиль · Skillaz';
  grant=ruleId?rule(ruleId):null;
  person=pid!=null?people[+pid]:null;
  if(!ruleId&&pid==null){
   grant=saved.grants.find(z=>z.newIds&&grantTools(z).length&&members(z).length)||
     saved.grants.find(z=>z.id==='m1'&&grantTools(z).length);
   if(grant)person=newRecipients(grant)[0]||members(grant)[0];
  }else if(!person&&pid==null&&grant)person=members(grant)[0];
  else if(!ruleId&&person)grant=saved.grants.find(z=>member(person,z)&&grantTools(z).length);
  available=canOpen()?grantTools(grant):[];
  if(available.length)description=grantInfo(grant,person);
  apps=allowed.filter(a=>saved.settings.agents.includes(a));
  app=apps.find(a=>available.length&&activeRows().some(x=>x.agent===a))||apps[0];
  section='setup';query='';days=String(saved.settings.days);token=answer=confirmId=null;
  if(document.body.classList.contains('menuopen'))mobileMenu(false);
  document.body.classList.add('selfmode');root.hidden=false;
  render();root.querySelector('h1').tabIndex=-1;root.querySelector('h1').focus({preventScroll:true})
 }
 function exit(){
  if(!root.hidden&&priorTitle)document.title=priorTitle;
  root.hidden=true;root.replaceChildren();document.body.classList.remove('selfmode');
  token=answer=confirmId=null;
 }
 function render(){
  const tabs=[['setup','Подключение'],['scope','Действия'],['active','Мои подключения']];
  root.innerHTML=`
   <header class="mybar"><span class="mybrand" aria-label="Skillaz"></span><span class="grow"></span>
    <span class="mydemo">Демоданные</span><a class="help" href="./guide/" target="_blank" rel="noopener noreferrer">${ico('question')} Инструкция</a>
    ${person?'<div class="myname">'+avatar(person)+'<span>'+esc(person.name)+'</span></div>':''}
   </header>
   <main><div class="mybox">
    <div class="mytop"><span>Мой профиль <span class="myslash">/</span> Интеграции</span><div class="viewmodes">
     ${button('Я администратор','back-admin','','')}<button class="currentmode" aria-pressed="true" disabled>Я сотрудник</button>
    </div></div>
    <h1>Подключение ИИ</h1>
    ${available.length?`
     <p class="mysub"><span class="mobileRole">${esc(byRole[grant.role].name)} · </span>${esc(description.scope)}</p>
     <nav class="mynav" aria-label="Подключение приложений">${tabs.map(([k,label])=>btn(label+(k==='setup'?'':' <span>'+(k==='scope'?available.length:activeRows().length)+'</span>'),'tab:'+k,'','aria-pressed="'+(k===section)+'"')).join('')}</nav>
     ${section==='scope'?scope():section==='active'?connections():setup()}`
     :empty('Нет доступных действий','Обратитесь к администратору Skillaz, чтобы получить доступ к подключению.')}
   </div></main>`;
  root.querySelector('.mynav [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  root.querySelector('main').scrollTop=0;
 }
 function setup(){
  if(!inviteReady()||!apps.length)return '<div class="myoff">'+ico('lock')+'<div><h3>Новые подключения отключены</h3><p>Обратитесь к администратору. Существующими подключениями можно управлять во вкладке «Мои подключения».</p></div></div>';
  return `<div class="mygrid">
   <aside>
    <h3>Выберите приложение</h3>
    <div class="myapps">${apps.map((a,i)=>btn(walk.appLogo(a)+'<span>'+esc(a)+'</span>'+(activeRows().some(x=>x.agent===a)?'<span class="myonline" title="Подключено">'+ico('ok')+'</span>':'<i class="myradio"></i>'),'app:'+i,'myapp','aria-pressed="'+(a===app)+'"')).join('')}</div>
    <p class="myquiet">Здесь только приложения, разрешённые вашей компанией.</p>
    <div class="myrole">${ico('lock')}<div><b>${esc(byRole[grant.role].name)}</b><small>${grant.pilot?'Только сводка по своей команде. Имена сотрудников скрыты.':esc(scopeHint(grant.role))}</small>${btn('Что доступно','tab:scope','link')}</div></div>
   </aside>
   <section class="mywork">${connected()?success():form()}</section>
  </div>`
 }
 function form(){
  const {config:sample,doc,file,how}=config();
  const max=String(saved.settings.days);
  const title=app==='Другой клиент MCP'?'Подключение по MCP':'Подключение к '+esc(app);
  const opts=['7','30','90','forever'].filter(d=>max==='forever'||Number(d)<=Number(max));
  return `<div class="myformhead"><h2>${title}</h2>${doc?'<a target="_blank" rel="noopener noreferrer" href="'+esc(doc)+'">Справка '+esc(app)+' ↗</a>':''}</div>
   <section class="mystep ${token?'done':''}"><span>${token?ico('ok'):'1'}</span><div><h3>Создайте личный токен</h3>
    ${token?`<div class="mycopy"><code>SKILLAZ_DEMO_ONLY</code>${btn(ico('copy')+'Скопировать','token-copy','link')}</div>
    <small>Это пример на ${days==='forever'?'неограниченный срок':days+' дней'}. В рабочей версии сохраните токен в переменной окружения <code>SKILLAZ_TOKEN</code> на устройстве с приложением. Не вставляйте его в чат.</small>`:
    `<p>Приложение будет обращаться к Skillaz от вашего имени. Не передавайте токен другим людям.</p>
    <div class="mycreate"><label>Срок действия<select aria-label="Срок действия токена" id="myDays">${opts.map(d=>'<option value="'+d+'" '+(days===d?'selected':'')+'>'+(d==='forever'?'Бессрочно':d+' дней')+'</option>').join('')}</select></label>${btn('Создать токен','generate','btn primary')}</div>`}</div></section>
   <section class="mystep ${token?'':'waiting'}"><span>2</span><div><h3>Добавьте Skillaz в настройки приложения</h3>
    <p>${esc(how)}</p>
    ${token?`<div class="mycode"><div class="mycopy"><code>${esc(file)}</code>${btn(ico('copy')+'Скопировать настройки','config-copy','link')}</div><pre>${esc(sample)}</pre></div>
    <small>Адрес сервера и токен в примере вымышленные. Для настоящего подключения нужны данные из вашей LMS.</small>`:''}</div></section>
   <section class="mystep ${token?'':'waiting'}"><span>3</span><div><h3>Проверьте подключение</h3>
    <p>Перезапустите приложение, откройте список серверов MCP и убедитесь, что Skillaz подключён.</p>
    ${token?'<div class="mycheck">'+btn('Проверить в демо','check','btn primary')+'<small>Проверка пройдёт без обращения к LMS.</small></div>':''}</div></section>
    ${token?'':'<div class="myfoot">'+ico('info')+' Демо без реального токена и обращения к LMS.</div>'}`
 }
 function success(){
  const x=connected();
  return `<div class="myformhead"><h2>${esc(app)}</h2>${pill(ico('ok')+'Подключено','green')}</div>
   <p class="myquiet">${expiry(x)} · ${esc(byRole[grant.role].name)}</p>
   <section class="myquestion"><h3>Первый вопрос</h3><p>Скопируйте вопрос и задайте его в своём приложении.</p>
   <blockquote>${esc(description.question)}</blockquote><div class="mybuttons">${btn(ico('copy')+'Скопировать вопрос','question-copy','btn')}${answer?'':btn('Задать вопрос в демо','answer','btn primary')}</div>
   ${answer?'<div class="myreply"><small>Пример ответа · '+esc(app)+'</small>'+walk.answer(description)+'</div>':''}
   </section>
   ${disconnectUI(x)}`
 }
 function expiry(x){return x.expires==='без ограничения'?'Бессрочно':'До '+esc(x.expires)}
 function disconnectUI(x){
  if(confirmId===x.id)return `<section class="myconfirm"><h3>Отключить ${esc(x.agent)}?</h3><p>Приложение потеряет доступ к Skillaz по этому токену. Остальные подключения сохранятся.</p><div class="mybuttons">${btn('Отмена','cancel')}${btn('Отключить приложение','disconnect:'+x.id,'btn red')}</div></section>`;
  return btn('Отключить','ask:'+x.id,'dangerlink')
 }
 function connections(){
  const items=activeRows();
  return '<p class="myquiet">Личные подключения по роли «'+esc(byRole[grant.role].name)+'» для текущего набора действий.</p>'+
  (items.length?items.map(x=>`<section class="myconnection">${walk.appLogo(x.agent)}<div><h3>${esc(x.agent)}</h3><small>Создано ${esc(x.created)} · ${expiry(x)}</small></div>${pill('Подключено','green')}<span class="grow"></span>${disconnectUI(x)}</section>`).join(''):
  '<div class="mynone"><h3>Нет активных подключений</h3>'+btn('К подключению','tab:setup','btn')+'</div>')
 }
 function scope(){
  return `<div class="myformhead"><div><h3>Роль «${esc(byRole[grant.role].name)}»</h3><p class="myquiet">${esc(scopeHint(grant.role))} Разрешения определяет администратор.</p></div>
   <label class="search">${ico('search')}<input type="search" aria-label="Поиск действий" id="myQuery" placeholder="Поиск действий" value="${esc(query)}"></label></div>
   <div id="myTools">${list()}</div>`
 }
 function list(){
  return modules.map(m=>{
   const rows=available.filter(t=>t.module===m.id&&matches(query,m.name+' '+t.name+' '+t.desc+' '+t.id));
   return rows.length?'<h3 class="mymodule">'+ico(m.icon)+esc(m.name)+'</h3>'+rows.map(t=>'<div class="mytool"><div><b>'+esc(t.name)+(t.idea?pill('Пример','idea'):'')+'</b><small>'+esc(t.desc)+'</small></div>'+pill(t.write?'Изменение':'Чтение',t.write?'warm':'')+'</div>').join(''):''
  }).join('')||empty('Нет подходящих действий')
 }
 function connect(){
  if(!token||!canOpen()||!inviteReady()||!saved.settings.agents.includes(app)||connected())return;
  const x={id:'my'+Date.now(),personId:person.id,ruleId:grant.id,name:person.name,agent:app,title:'Личное подключение · '+byRole[grant.role].name,created:date(0),expires:days==='forever'?'без ограничения':date(Number(days)),last:date(0),status:'active'};
  saved.settings.people.unshift(x);state.settings.people.unshift(clone(x));
  record('Подключено в демо · '+app,person.name+' · '+byRole[grant.role].name)
  token=false;answer=false
 }
 function disconnect(id){
  const found=activeRows().find(x=>x.id===id);
  if(!found||confirmId!==id)return;
  found.status='revoked';
  const item=state.settings.people.find(x=>x.id===id);if(item)item.status='revoked';
  record('Личное подключение отключено · '+found.agent,person.name+' · '+byRole[grant.role].name)
  token=answer=confirmId=null;toast('Приложение отключено')
 }
 root.addEventListener('change',e=>{if(e.target.id==='myDays')days=e.target.value});
 root.addEventListener('input',e=>{if(e.target.id==='myQuery'){query=e.target.value;$('myTools').innerHTML=list()}});
 root.addEventListener('click',async e=>{
  const target=e.target.closest('button[data-self]');if(!target)return;
  const [action,id]=target.dataset.self.split(':');
  switch(action){
   case 'tab':section=id;confirmId=null;break;
   case 'app':if(app===apps[+id])return;app=apps[+id];token=answer=confirmId=null;break;
   case 'generate':if(!canOpen()||!inviteReady())return;token=true;break;
   case 'check':connect();break;
   case 'answer':answer=true;break;
   case 'ask':confirmId=id;break;
   case 'cancel':confirmId=null;break;
   case 'disconnect':disconnect(id);break;
   case 'config-copy':case 'question-copy':case 'token-copy':{
    const value=action==='config-copy'?config().config:action==='question-copy'?description.question:'SKILLAZ_DEMO_ONLY';
    try{await navigator.clipboard.writeText(value);toast('Скопировано')}catch{
     const node=root.querySelector(action==='config-copy'?'pre':action==='question-copy'?'blockquote':'.mycopy code');
     if(node)window.getSelection().selectAllChildren(node);toast('Скопируйте выделенный текст с клавиатуры')
    }
    return
   }
   default:return
  }
  render();
  const destination=({ask:'.myconfirm button',generate:'.mystep.done .link',check:'[data-self=answer]',answer:'.myreply',cancel:'[data-self^="ask"]',disconnect:'.mynav [aria-pressed=true]',tab:'.mynav [aria-pressed=true]',app:'.myapp[aria-pressed=true]'})[action];
  const next=destination&&root.querySelector(destination);
  if(action==='generate')root.querySelector('.mystep.done')?.scrollIntoView({block:'start'});
  if(next){if(!next.matches('button'))next.tabIndex=-1;next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'})}
 });
 function refresh(){
  if(!root.hidden)show(person?.id,grant?.id)
 }
 return {show,exit,refresh}
})();

function mobileMenu(opened){
 document.body.classList.toggle('menuopen',opened);
 const trigger=document.querySelector('#head .mobile');
 trigger.setAttribute('aria-expanded',opened);
 $('space').inert=opened;
 if(opened)$('menu-search')?.focus();else if(innerWidth<=1120)trigger.focus({preventScroll:true});
}
matchMedia('(max-width:1120px)').addEventListener('change',()=>mobileMenu(false));
function resetList(){selected=[];filters=blankFilter();q='';open=new Set(['learning']);folded.clear()}
function filterList(){selected=[];open=new Set(modules.map(m=>m.id));folded.clear()}
function selectRole(id,route=true){
 role=id;resetList();
 if(id==='employee'||id==='contractor'||id==='intern') {current=false;filters.status='available';filterList()}
 else if(id!=='company'&&id!=='admin'&&id!=='manager'&&id!=='editor'){filters.status='available';filterList()}
 gotoTab('tools',route)
}
function selectId(id){
 const type=modal?.type;
 closeBox();
 if(type==='pickgrant'){if(g.role!==id){audienceUI.reset('picker');g.role=id;g.ids=[];delete g.selections;}showBox('grant')}
 else if(type==='access-filter'){audienceUI.reset('granted');accessRole=id;repaint()}
 else if(type==='copyrole')showBox('copy-check',id);
 else selectRole(id)
}
function changeFilter(el){
 const id=el.dataset.id;
 if(el.dataset.act==='select'){
 const list=visibleTools().filter(t=>!reason(t)&&['all','g:'+mid(t),'id:'+t.id,'m:'+t.module].includes(id)).map(t=>t.id);
 selected=el.checked?uniq([...selected,...list]):diff(selected,list);counts();bottom()
 }else if(el.dataset.act==='codes'){codes=el.checked;counts()}
 else if(el.dataset.act==='fmodule'||el.dataset.act==='facet'){
  if(el.dataset.act==='fmodule')filters.modules=el.checked?[...filters.modules,id]:filters.modules.filter(x=>x!==id);
  else filters[id]=el.value;
  filterList();repaint();
 }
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
$('dialog').addEventListener('cancel',e=>{
 if(modal?.type==='pickgrant'){e.preventDefault();showBox('grant');return}
 modal=null
});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-act]');if(!b||b.disabled)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a.startsWith('s-')){settingsUI.click(a,id,b,state.settings);return}
 switch(a){
 case 'hide-toast':$('toast').hidden=true;return;
 case 'menu':if(innerWidth<=1120)mobileMenu(!document.body.classList.contains('menuopen'));else{compact=!compact;document.body.classList.toggle('compact',compact);renderRail()}return;
 case 'side':if(compact){compact=false;document.body.classList.remove('compact')}expandedMenu=expandedMenu===id?'':id;renderRail();return;
 case 'module':resetList();current=false;filters.modules=[id];open=new Set([id]);gotoTab('tools');return;
 case 'home':gotoTab('home');return;
 case 'watch':history.pushState(null,'','#demo');walk.start();return;
 case 'as-employee':openEmployee();return;
 case 'back-admin':returnAdmin();return;
 case 'open-grant':{
   const z=rule(id);if(!z)return;
   const p=newRecipients(z)[0]||members(z)[0];if(p)openEmployee(p.id,z.id);return
 }
 case 'as-admin':showBox('how');return;
 
 case 'experience':openEmployee(...id.split('|'));return;
 case 'nav':gotoTab(id);return;
 case 'clear-search':{const input=$(id);input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));$(id).focus();return}
 case 'existing':closeBox();accessRole=g.role;accessMode='rules';queryAccess='';gotoTab('access');return;
 case 'instructions':case 'reset-demo':case 'roles':case 'access-filter':case 'copyrole':case 'pickgrant':case 'help':case 'how':case 'sources':case 'members':case 'revoke':showBox(a,id);return;
 case 'confirm-reset':
 settingsUI.reset();
 saved=seed();state=clone(saved);remember();closeBox();accessRole='';queryAccess='';accessMode='rules';current=false;codes=false;sideSearch='';selectRole('admin');toast('Исходные демоданные восстановлены');return;
 case 'apply-copy':state.sets[role]=pending;selected=[];pending=null;closeBox();break;
 case 'dismiss':if(modal?.type==='pickgrant')showBox('grant');else closeBox();return;
 case 'pick':selectId(id);return;
 case 'filters':filterPanel=!filterPanel;break;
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
 case 'role-access':audienceUI.reset('granted');accessRole=role==='company'?'':role;queryAccess='';accessMode='rules';gotoTab('access');return;
 case 'mode':audienceUI.reset('granted');accessMode=id;queryAccess='';break;
 case 'open-settings':closeBox();gotoTab('settings');return;
 case 'pilot':case 'grant':closeBox();beginGrant(a==='pilot');return;
 case 'audtype':if(g.type!==id){
  g.selections??={};g.selections[g.type]=g.ids;g.type=id;g.ids=g.selections[id]||[];layerSearch='';drawBox();
  $('dialog').querySelector('[data-act=audtype][aria-pressed=true]')?.focus({preventScroll:true})
 }return;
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
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal&&document.body.classList.contains('menuopen'))mobileMenu(false)});
document.addEventListener('click',e=>{if(document.body.classList.contains('menuopen')&&!e.target.closest('#rail,[data-act="menu"]')){e.stopImmediatePropagation();e.preventDefault();mobileMenu(false)}},true);
function openEmployee(pid,ruleId){
 walk.close(false);closeBox();
 if(location.hash!=='#connect')history.pushState(null,'','#connect');
 employee.show(pid,ruleId)
}
function returnAdmin(){
 $('toast').hidden=true;
 employee.exit();closeBox();walk.close(false);
 history.replaceState(null,'',location.href.split('#')[0]+(tab==='tools'?'':'#'+tab));
 repaint();$('page').focus({preventScroll:true});
}
function start(){
 const id=location.hash.slice(1);
 if(id==='connect'||id==='mail'){
  if(!$('rail').children.length)gotoTab('tools',false);
  const link=id==='mail'&&saved.grants.find(z=>z.notify&&z.newIds?.length&&grantTools(z).length&&newRecipients(z).length);
  if(link)employee.show(newRecipients(link)[0].id,link.id);else employee.show();
  return
 }
 employee.exit();
 if(['employee','admin','editor','manager'].includes(id))selectRole(id,false);
 else gotoTab(['access','personal','settings','log','home'].includes(id)?id:'tools',false);
 if(id==='demo')walk.start();
 if(id==='grant'||id==='pilot'){
  role='manager';resetList();filterPanel=false;repaint();
  beginGrant(id==='pilot');try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 }
}
start();
window.addEventListener('hashchange',()=>{walk.close(false);closeBox();start()});

// Another demo tab can connect, disconnect or revoke access.
// Never overwrite a pending form or silently approve a changed audience.
window.addEventListener('storage',event=>{
 if(event.key!==key||!event.newValue)return;
 const incoming=JSON.parse(event.newValue);
 const editing=dirty();
 const draft=state,previous=saved;
 saved=incoming;expireConnections();state=clone(saved);
 if(editing){
  for(const id of Object.keys(draft.sets)){
   if(JSON.stringify(previous.sets[id])!==JSON.stringify(draft.sets[id]))state.sets[id]=draft.sets[id];
  }
  for(const id of ['connected','agents','days','mask']){
   if(JSON.stringify(previous.settings[id])!==JSON.stringify(draft.settings[id]))state.settings[id]=draft.settings[id];
  }
 }
 const checking=modal?.type==='grant'||modal?.type==='review';
 const wasOpen=!!modal||$('sxConfirm')?.open;
 if(wasOpen)closeBox();
 repaint();employee.refresh();
 if(checking&&inviteReady())showBox('grant');
 else if(wasOpen||editing)toast('Данные изменились в другой вкладке. Проверьте настройки.')
});
