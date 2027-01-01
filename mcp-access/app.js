'use strict';
const byId=id=>document.getElementById(id);
const copy=o=>JSON.parse(JSON.stringify(o));
const icon=name=>'<i aria-hidden="true" class="i i-'+name+'"></i>';
const pill=(text,cls='')=>'<span class="pill '+cls+'">'+text+'</span>';
const key='skillaz-mcp-concept/04';
let saved=defaults(), data, log=[], tab=0, role=1, codes=false, expanded=false, scenario=6, outcome='', messageTimer;
try{
 const content=JSON.parse(localStorage.getItem(key));
 if(content?.company&&content.profiles?.length===roles.length) saved=content;
}catch{}
data=copy(saved);
const r=()=>roles[role];
const profile=(i=role)=>data.profiles[i];
const dirty=()=>JSON.stringify(saved)!==JSON.stringify(data);
const available=n=>n===0||(n===20?data.personalDemo:data.company.includes(n));
const canUse=(n,i=role)=>data.enabled&&profile(i).on&&(n===0||(available(n)&&roles[i].allow.includes(n)&&profile(i).list.includes(n)));
const scope=()=>role===1?(data.direct?'Прямые подчинённые':'Своя команда в LMS'):r().scope;
const switcher=(op,label,on,disabled=false,id='')=>`<button role="switch" class="switch" data-do="${op}" data-id="${id}" aria-checked="${on}" aria-label="${label}" ${disabled?'disabled':''}></button>`;
const note=(text,iconName='info')=>`<div class="note">${icon(iconName)}<span>${text}</span></div>`;
const titleLine=(title,body,control)=>`<div class="line between setting"><div><h3>${title}</h3><div class="sub">${body}</div></div>${control}</div>`;
function toast(text){
 const node=byId('toast');clearTimeout(messageTimer);node.textContent=text;node.hidden=false;messageTimer=setTimeout(()=>node.hidden=true,3200);
}
function picker(){
 return `<div class="roles" role="group" aria-label="Роль в LMS">${roles.map((item,i)=>{
 const active=data.enabled&&profile(i).on;
 return `<button class="role" data-do="role" data-id="${i}" aria-pressed="${role===i}">
 <span class="roleicon">${icon(item.icon)}</span><span class="rlabel"><strong>${item.name}</strong><small>${active?(i===1&&data.direct?'Прямые подчинённые':item.scope):'Доступ отключён'}</small></span><i class="radio"></i></button>`}).join('')}</div>`;
}
function toolRow(n,place='role'){
 const t=tools[n], corp=place==='company', lock=place==='locked';
 const blockedEdge=!corp&&!available(n), blockedRole=!corp&&!profile().on;
 const muted=lock||blockedEdge||blockedRole||!data.enabled;
 const text=lock?'Нет соответствующих прав в примере LMS':blockedEdge?(n===20?'Демо новой команды выключено':'Отключено в настройках компании'):t.desc;
 const detail=`<span class="tname">${t.name} ${t.idea?pill('Концепт','idea'):''}</span><small>${text}</small>${codes?'<code>'+t.id+'</code>':''}`;
 const control=lock||n===0?icon('lock'):switcher(corp?'company':'tool',t.name,corp?available(n):canUse(n),muted,n);
 return `<div class="tool ${muted?'muted':''}">
 ${corp||lock?'<div class="ttext">'+detail+'</div>':'<button class="sample ttext" data-do="case" data-id="'+n+'" aria-label="Пример в чате — '+t.name+'">'+detail+'</button>'}
 ${!corp&&!lock?'<button class="try" data-do="case" data-id="'+n+'" aria-label="Проверить — '+t.name+'" aria-pressed="'+(scenario===n)+'">'+icon('chat')+'</button>':''}
 ${control}</div>`;
}
function group(label,ids,place='role'){
 if(!ids.length) return '';
 const amount=ids.filter(n=>place==='company'?available(n):canUse(n)).length;
 return `<div class="group"><div class="gtitle">${label}<span>${amount} из ${ids.length}</span></div>${ids.map(id=>toolRow(id,place)).join('')}</div>`;
}
const codeCheckbox=()=>`<label class="codes"><input type="checkbox" data-do="codes" ${codes?'checked':''}>Коды MCP</label>`;
function left(){
 const ac=r().allow, excluded=tools.filter(t=>!t.idea&&t.n!==0&&!ac.includes(t.n));
 return `<section class="permissions">
 <div class="line between"><h2>Доступ для роли</h2>${switcher('permission','Доступ для роли '+r().name,profile().on,!data.enabled)}</div>
 <div class="sub">Чат учитывает действующие права пользователя в LMS.</div>
 <button class="link mobileJump" data-do="jump">Проверить ответ в чате ↓</button>
 ${role===1?`<div class="area"><label for="scope">Кого видит руководитель</label><select id="scope" ${!data.enabled||!profile().on?'disabled':''}><option value="all">Вся моя команда</option><option value="direct" ${data.direct?'selected':''}>Только прямые подчинённые</option></select></div>`:''}
 ${!profile().on?note('Роль отключена для этого чата. Выбранные инструменты сохранятся на случай повторного включения.','lock'):''}
 ${group('Просмотр данных',ac.filter(n=>!tools[n].write))}
 ${group('Изменения с подтверждением',ac.filter(n=>tools[n].write))}
 ${role===0?note('«Моё обучение» — предложение для разработки. Сейчас просмотр прохождений доступен руководителям и администраторам. В примере сотрудник может запросить только свои курсы.'):''}
 <div class="line between toolfoot"><button class="more" data-do="expand" aria-expanded="${expanded}">${icon('lock')}<span>${expanded?'Скрыть':'Недоступно в LMS'} · ${excluded.length}</span>${icon('chevron')}</button>${codeCheckbox()}</div>
 ${expanded?'<div class="extra"><p>Для примера взяли типовые права роли. Изменить их можно в самой LMS.</p>'+excluded.map(t=>toolRow(t.n,'locked')).join('')+'</div>':''}
 <div class="smallhint">${icon('info')}<span>При подключении всегда доступен контекст с данными о роли и правах${codes?' <code>get_context</code>':''}. Выберите название инструмента, чтобы увидеть пример.</span></div>
 </section>`;
}
const samplePeople=()=>data.mask?['Сотрудник 481','Сотрудник 124','Сотрудник 316']:['Виктория Миронова','Максим Власов','Анна Волкова'];
function summary(){
 const count=role===1&&data.direct?2:3;
 if(!canUse(5))return 'В вашей команде '+(count===2?'5':'6')+' просроченных назначений. Доступна только общая статистика.';
 return `<div>В вашей команде <b>${count===2?'5 просроченных назначений у 2 сотрудников':'6 просроченных назначений у 3 сотрудников'}</b>.</div>
 <div class="minitable"><div><span>Сотрудник</span><span>Просрочено</span></div>
 ${samplePeople().slice(0,count).map((name,i)=>`<div><span>${name}</span><b>${3-i}</b></div>`).join('')}</div>`;
}
function evaluate(){
 const named=typeof scenario==='string', special=named?blocked[scenario]:null;
 const n=named?special[2]:scenario, tool=tools[n], q=special?special[1]:tool.q;
 function deny(why,text='Я не могу показать эти данные с вашими правами доступа.'){
  return {ok:false,why,text,n,q,kind:'Нет доступа'};
 }
 if(!data.enabled) return deny('Администратор выключил корпоративное подключение.','Подключение к LMS приостановлено.');
 if(scenario==='unlinked') return deny(special[3],'Войдите через учётную запись компании. Если доступ не появится, обратитесь к администратору.');
 if(!profile().on) return deny('Администратор отключил доступ этой роли к корпоративному чату.','Для вашей роли доступ к LMS через чат отключён.');
 if(scenario==='publish') return deny(special[3],'Опубликовать курс можно в редакторе LMS.');
 if(!available(n)) return deny(n===20?'В исходной реализации нет инструмента личных назначений. В настройках прототипа можно включить его пример.':'Компания запретила этот инструмент для всех ролей.','Это действие недоступно в корпоративном чате.');
 if(!r().allow.includes(n)) return deny(special?special[3]:'В этом примере у пользователя нет нужного права в LMS.');
 if(!profile().list.includes(n)) return deny('Инструмент «'+tool.name+'» выключен для роли «'+r().name+'».','Ваша роль не может выполнить это действие через чат.');
 if(special) return deny(special[3]);
 if(n===6&&!canUse(5)) return {n,q,text:summary(),ok:true,kind:'Только сводка',why:'Для списка сотрудников нужен инструмент «Прохождение курсов». Сейчас он отключён.'};
 const prereqs={8:[2,3],12:[2,3,8],13:[2,4,8],14:[5],16:[9,10],17:[9,10,11],19:[9,10,3]};
 const missing=(prereqs[n]||[]).filter(k=>!canUse(k));
 if(missing.length) return deny('Для этого примера нужно включить '+missing.map(k=>'«'+tools[k].name+'»').join(', ')+'.','Я не могу проверить все данные для этого действия. Изменений нет.');
 if(tool.write){
  if(outcome==='cancel')return {n,q,text:'Действие отменено. Данные не изменены.',why:'Пользователь не подтвердил операцию.',kind:'Отменено',ok:false};
  if(outcome==='ok')return {n,q,text:'Подтверждение принято в демо. Изменений в реальной LMS нет.',why:'Перед выполнением сервер должен повторно проверить пользователя, права и состав изменений.',kind:'Подтверждено',ok:true};
  return {n,q,ok:true,waiting:true,text:tool.answer,why:'Изменение требует явного согласия пользователя на эту конкретную операцию.',kind:'Подтвердите действие'};
 }
 let text=tool.answer;
 if(n===6) text=summary();
 if(n===2) text='В доступной части отдела найдены '+(role===1&&data.direct?'2 сотрудника':'3 сотрудника')+' — '+samplePeople().slice(0,role===1&&data.direct?2:3).join(', ')+'.';
 if(n===5) text='Вводный курс ещё проходят '+samplePeople().slice(0,2).join(' и ')+'. Прогресс — 60% и 40% соответственно.';
 const masked=[2,5,6].includes(n)&&data.mask;
 return {n,q,text,ok:true,kind:tool.idea?'Разрешено в концепте':'Разрешено',why:(tool.idea?'Новый инструмент вернёт только назначения владельца учётной записи.':scope()+'.')+(masked?' Имена и контакты скрыты.':'')};
}
function recipients(count){
 const names=['Алексей Волков','Марина Ковалева','Александр Морозов','Вера Фролова','Любовь Лапина','Анна Ершова','Игорь Краснов','Павел Широков','Инга Крылова','Вадим Петров','Ирина Платова','Алёна Сидорова','Роман Плотников','Екатерина Гусева'];
 return '<details class="recipients"><summary>Кому назначить · '+count+'</summary><div>'+names.slice(0,count).map((name,i)=>'<span>'+(data.mask?'Сотрудник '+(510+i):name)+'</span>').join('')+'</div></details>';
}
function preview(){
 const v=evaluate(), list=[...r().cases], u=r();
 const result=pill(icon(v.waiting?'info':v.ok?'ok':'lock')+v.kind,v.waiting?'wait':v.ok?'good':'deny');
 const actions=v.n===6&&v.ok&&canUse(5)?[6,5]:v.n!==null?[v.n]:[];
 if(!list.includes(scenario))list.push(scenario);
 return `<aside class="preview" id="preview">
 <div class="line between"><h2>Проверка доступа</h2>${result}</div>
 <div class="person"><span class="avatar pic-${u.pic}"></span><span><strong>${scenario==='unlinked'?'Пользователь не определён':u.user}</strong><small>${scenario==='unlinked'?'Нет связи с учётной записью LMS':u.name+' · '+scope()}</small></span></div>
 <div class="chips" role="group" aria-label="Примеры запросов">${list.map(k=>`<button class="chip" data-do="case" data-id="${k}" aria-pressed="${scenario===k}">${typeof k==='number'?tools[k].short:blocked[k][0]}</button>`).join('')}</div>
 <div class="chat" aria-live="polite">
 <div class="bubble">${v.q}</div>
 <div class="agent">${icon('spark')}Корпоративный ИИ-чат</div>
 <div class="response">${v.text}</div>
 ${v.waiting&&(v.n===12||v.n===13)?recipients(v.n===12?12:14):''}
 ${v.waiting?'<div class="confirm"><button class="btn primary" data-do="confirm">Подтвердить в демо</button><button class="btn" data-do="reject">Отмена</button></div>':''}
 </div>
 <div class="decision" aria-live="polite">${codes?'<div class="line">'+actions.map(k=>'<code>'+tools[k].id+'</code>').join('')+'</div>':''}
 <p>${v.why}</p></div>
 <button class="link mobileJump" data-do="jumpBack">К настройкам роли ↑</button>
 </aside>`;
}
function company(){
 return `<div class="company-grid">
 <section>
 <div class="line between"><h2>Инструменты компании</h2>${codeCheckbox()}</div>
 <p class="sub">Общий список для всех ролей. Запрет действует сразу во всех примерах.</p>
 ${group('Чтение',companyReads,'company')}
 ${group('Запись',companyWrites,'company')}
 </section>
 <aside class="policy"><h2>Правила подключения</h2>
 ${titleLine('Корпоративный ИИ-чат','Приостановить или возобновить доступ для всех ролей.',switcher('enabled','Корпоративный ИИ-чат',data.enabled))}
 ${titleLine('Скрывать имена и контакты','Вместо имени чат получит обозначение «Сотрудник 481». Названия курсов, программ и отделов сохранятся.',switcher('mask','Скрывать имена и контакты',data.mask))}
 ${titleLine('Подтверждать изменения','До записи сотрудник увидит, что именно изменится. В этом прототипе подтверждение обязательно.',icon('lock'))}
 ${note('В примере часть действий включена для демонстрации. У новых подключений запись стоит выключать до решения администратора.')}
 <div class="proposal">${pill('Концепт','idea')}${titleLine('Показать «Моё обучение»','Предлагаемый инструмент для сотрудника. В число 20 доступных инструментов не входит.',switcher('personalDemo','Показать «Моё обучение»',data.personalDemo))}</div>
 <button class="btn" data-do="tab" data-id="0">Проверить по ролям</button>
 </aside></div>`;
}
function connect(){
 const steps=[
  ['Подключить корпоративный чат','Администратор добавляет Skillaz в каталог интеграций чата. Чат должен поддерживать MCP и авторизацию от имени каждого пользователя.','Адрес сервера в примере','https://lms.example.org/api/mcp'],
  ['Связать учётные записи','При первом обращении сотрудник входит через корпоративную учётную запись. LMS проверяет, кто обратился и в какую компанию. Повторный вход зависит от настроек SSO.','Источник учётной записи','Корпоративный SSO · OAuth'],
  ['Настроить права и проверить ответ','Выберите доступные инструменты для каждой роли. Если у человека несколько ролей, у каждого действия сохраняется своя область данных. Выдавать общий ключ администратора нельзя.','','']
 ];
 return `<div class="company-grid">
 <section class="setup"><div class="line between"><h2>Корпоративный чат</h2>${switcher('enabled','Корпоративный ИИ-чат',data.enabled)}</div>
 <p class="sub">Предлагаемая схема для всей компании. В примере подключение уже настроено.</p>
 ${steps.map(([t,d,l,v],i)=>`<div class="step"><span>${i+1}</span><div><h3>${t}</h3><p>${d}</p>${i===2?'<button class="btn primary" data-do="tab" data-id="0">Перейти к ролям</button>':'<div class="value"><small>'+l+'</small><code>'+v+'</code></div>'}</div></div>`).join('')}
 </section>
 <aside class="policy"><h2>Проверить вход</h2><p class="sub">Выберите пример запроса от сотрудника.</p>
 <div class="stepsbtn"><button class="btn" data-do="testid" data-id="20">Учётная запись найдена</button><button class="btn" data-do="testid" data-id="unlinked">Пользователь не определён</button></div>
 ${note('Если чат не передаёт подтверждённую личность, доступ к данным LMS закрыт. Имя и роль из текста сообщения для входа не используются.','lock')}
 <div class="proposal"><h3>Личное подключение</h3><p>Уже есть в исходной реализации. Сотрудник с правом MCP_CONNECT выбирает Claude Code, Codex или OpenCode, выпускает свой токен и вставляет команду в агент.</p>
 <p>Личный доступ можно оставить отдельным для тех, кому нужен свой инструмент. Ограничения компании должны действовать в обоих вариантах.</p></div>
 </aside></div>`;
}
function addLog(reason){
 const v=evaluate();
 log.unshift({role:scenario==='unlinked'?'Не определён':r().name,tool:v.n===null?'—':(v.n===6&&v.ok&&canUse(5)?'get_learning_summary + find_learnings':tools[v.n].id),kind:v.kind,why:v.why,ok:v.ok,waiting:v.waiting,time:new Date().toLocaleTimeString('ru-RU'),reason});
 log.length=Math.min(100,log.length);
}
function events(){
 return `<section class="journal"><div class="line between"><h2>Лог событий</h2>${log.length?'<button class="link" data-do="clear">Очистить демо</button>':''}</div>
 <p class="sub">Проверки в этом окне. Тексты запросов и ответов в журнал не попадают.</p>
 ${log.length?'<div class="logrow loghead"><span>Время</span><span>Роль</span><span>Инструмент</span><span>Результат</span><span>Причина</span></div>'+ log.map(e=>`<div class="logrow"><span>${e.time}</span><span>${e.role}</span><code>${e.tool}</code>${pill(e.kind,e.waiting?'wait':e.ok?'good':'deny')}<span>${e.why}</span></div>`).join(''):'<div class="empty">'+icon('chat')+'<h3>Пока нет проверок</h3><p>Выберите роль и нажмите на пример запроса в чате.</p><button class="btn" data-do="tab" data-id="0">К проверке доступа</button></div>'}
 </section>`;
}
function brief(){
 return `<article class="brief">${byId('memo').innerHTML}</article>`;
}
const screens=['Доступ по ролям','Настройки компании','Подключение','Лог событий','Для разработки'];
function draw(){
 const focus=document.activeElement, ident=focus?.dataset.do, focusId=focus?.dataset.id, focusLabel=focus?.getAttribute('aria-label');
 byId('status').innerHTML=pill('<i></i>'+(data.enabled?'Чат подключён':'Доступ приостановлен'),data.enabled?'good':'wait');
 byId('actions').innerHTML=(dirty()?'<button class="link" data-do="discard">Отменить</button>':'')+'<button class="btn primary" data-do="save">Сохранить</button>';
 byId('tabs').innerHTML=screens.map((s,i)=>`<button data-do="tab" data-id="${i}" aria-pressed="${tab===i}">${i===4?icon('info'):''}${s}</button>`).join('');
 const suspended=!data.enabled&&tab===0?'<div class="pause">Доступ для всех ролей приостановлен. <button class="link" data-do="tab" data-id="1">Открыть настройки</button></div>':'';
 byId('view').innerHTML=suspended+(tab===0?picker()+'<div class="two">'+left()+preview()+'</div>':[null,company,connect,events,brief][tab]());
 if(ident){
 const dest=[...document.querySelectorAll('[data-do]')].find(x=>x.dataset.do===ident&&x.dataset.id===focusId&&x.getAttribute('aria-label')===focusLabel);
 if(dest)dest.focus({preventScroll:true});
 }else if(focus.id==='scope'&&byId('scope')) byId('scope').focus({preventScroll:true});
}
function store(){
 saved=copy(data);
 try{localStorage.setItem(key,JSON.stringify(saved));toast('Настройки примера сохранены в браузере')}catch{toast('Память браузера недоступна. Настройки останутся до перезагрузки.')}
}
function flip(list,n){return list.includes(n)?list.filter(x=>x!==n):[...list,n].sort((a,b)=>a-b)}
document.addEventListener('change',e=>{
 if(e.target.id==='scope'){data.direct=e.target.value==='direct';outcome='';draw()}
 if(e.target.dataset.do==='codes'){codes=e.target.checked;draw()}
});
document.addEventListener('click',event=>{
 const b=event.target.closest('button[data-do]');
 if(!b||b.disabled)return;
 const op=b.dataset.do,id=b.dataset.id,n=Number(id);let scrollTop=false,goChat=false;
 if(!['confirm','reject','expand','save','clear','reset','cancel','jump','jumpBack'].includes(op))outcome='';
 switch(op){
 case 'tab':tab=n;scrollTop=true;break;
 case 'role':role=n;scenario=r().cases[0];expanded=false;addLog('role');break;
 case 'permission':profile().on=!profile().on;break;
 case 'tool':
 if(!r().allow.includes(n)||!available(n)||!profile().on||!data.enabled)return;
 profile().list=flip(profile().list,n);
 if(!((scenario===6&&n===5)||(typeof scenario==='string'&&blocked[scenario][2]===n)))scenario=n;
 addLog('tool');break;
 case 'company':
 if(n===0||n===20||!data.enabled)return;
 data.company=flip(data.company,n);break;
 case 'mask':case 'personalDemo':case 'enabled':data[op]=!data[op];break;
 case 'expand':expanded=!expanded;break;
 case 'jump':byId('preview').scrollIntoView({block:'start'});return;
 case 'jumpBack':byId('view').scrollIntoView({block:'start'});return;
 case 'testid':tab=0;role=0;expanded=false;scrollTop=true;
 case 'case':scenario=Number.isInteger(n)?n:id;addLog('sample');goChat=true;break;
 case 'confirm':case 'reject':
 if(!evaluate().waiting)return;
 outcome=op==='confirm'?'ok':'cancel';addLog('choice');break;
 case 'save':store();break;
 case 'discard':data=copy(saved);toast('Изменения отменены');break;
 case 'clear':log=[];break;
 case 'reset':byId('ask').showModal();return;
 case 'cancel':byId('ask').close();return;
 case 'restore':
 byId('ask').close();data=defaults();saved=copy(data);
 try{localStorage.removeItem(key)}catch{}
 tab=0;role=1;scenario=6;log=[];codes=false;expanded=false;scrollTop=true;toast('Исходные настройки восстановлены');break;
 }
 draw();
 if(scrollTop)window.scrollTo(0,0);
 if(goChat&&byId('preview')){
  const p=byId('preview'),rect=p.getBoundingClientRect();
  if(rect.top<0||rect.top>innerHeight*.53)p.scrollIntoView({block:'start'});
 }
});
draw();

// Named examples from the guide, always using fictional defaults. Saved choices stay intact.
function fromGuide(){
 const target=location.hash.slice(1);
 const examples={
   manager:[0,1,6],summary:[0,1,6],other:[0,1,'other'],
   employee:[0,0,'colleague'],editor:[0,2,15],someone:[0,2,'someone'],
   admin:[0,3,12],connection:[2,0,20],company:[1,1,6],tools:[4,1,6]
 };
 if(!Object.prototype.hasOwnProperty.call(examples,target)) return;
 [tab,role,scenario]=examples[target];
 data=defaults();outcome='';codes=false;expanded=false;
 if(target==='summary')profile().list=[6];
 if(tab===0)addLog('sample');
 history.replaceState(null,'',location.pathname+location.search);
 draw();
 if(dirty()) toast('Открыт пример из гайда. Ваши сохранённые настройки не изменились.');
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',fromGuide);
fromGuide();
