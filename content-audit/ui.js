'use strict';
const $=q=>document.querySelector(q);
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const assets={help:'443c26c7a72eef86',new:'72ba1c5979634849',close:'b17462a8f05fff3a',compass:'b906f8a0500e9c2a',down:'4138f416e33f78b1',find:'b02eeb9ee649fdc3',up:'869cba3fff30ef12',learn:'f03904b699de3f28',send:'51d1134232fd3b74',audit:'d6f833954c53eb30',text:'7ad32de28576f257',right:'e6fa53c45bd380d1',copy:'432b5b9e6361918c',like:'6e11b78cc4bac454',dislike:'1862a26720ab9fde',bell:'0ac0a79b88981a62',ai:'c0ee132904bd635e',smallDown:'1f8bac659257aaee',search:'ccdecf5339794bcb',slim:'762f1972a128ec87',people:'bdd39aec7d7e17f0',company:'46a5e52466954512',chart:'a153bbead0cae5f7',career:'6f2400f9987e69b9',mentor:'33583604ebfd30ee',trophy:'c6c35de37be4b3a2',folder:'58117891420f0ded',external:'d2a97d7fa12a6c2b',support:'443c26c7a72eef86',star:'b701c9a4993bedd3'};
// При открытии HTML с диска Chrome блокирует внешние SVG-маски.
const icon=(name,size='')=>location.protocol==='file:'
 ?`<img alt="" class="ico ${size}" src="assets/${assets[name]||name}.svg">`
 :`<i aria-hidden="true" class="ico ${size}" style="--mask:url('assets/${assets[name]||name}.svg')"></i>`;
const button=(act,txt,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-act="${act}" ${attrs}>${txt}</button>`;
const tool=(act,label,img,cls='')=>button(act,icon(img,'s'),'square '+cls,`title="${label}" aria-label="${label}"`);
const chip=(act,txt,sel=false)=>button(act,txt,'chip',sel?'aria-pressed="true"':'');
const link=(act,txt)=>button(act,txt,'link');
const tag=(txt,cls='')=>`<span class="tag ${cls}">${txt}</span>`;
const pick=(act,txt,selected,label=txt)=>`<label class="pick"><input aria-label="${esc(label)}" data-pick="${act}" type="checkbox" ${selected?'checked':''}>${txt?`<span>${txt}</span>`:''}</label>`;
const back=(act,label)=>button(act,icon('arrow-left','s')+label,'back');
const heading=(name,action='chat',label='В переписку',detail='')=>`<div class="within block">${back(action,label)}<h2>${name}</h2>${detail}</div>`;
const bubble=t=>`<div class="bubble">${esc(t)}</div>`;
const foot=html=>`<div class="bottom">${html}</div>`;
const visual=i=>`<span class="visual">${icon(i)}</span>`;
const docLink=(id,name)=>button('source:'+id,esc(name),'source');
const shellMenus=[['people','Моя команда'],['company','Моя компания'],['audit','Заявки и запросы'],['chart','Эффективность'],['learn','Обучение'],['career','Карьера'],['mentor','Наставничество'],['trophy','Оценка'],['folder','Другое'],['external','Внешние ссылки']];
function shell(){
 const target=context?.target&&helpTopics[context.target];
 const menus=context?.target&&['plan','planIssue','stages','deadline','template'].includes(context.target)?[['people','Пользователи'],['company','Организация'],['learn','Обучение'],['compass','Адаптация'],['folder','Курсы'],['trophy','Тесты'],['chart','Отчёты']]:home?shellMenus:[['people','Пользователи'],['company','Организация'],['learn','Обучение'],['folder','Курсы'],['audit','Статьи'],['trophy','Тесты'],['chart','Отчёты'],['external','Внешние ссылки']];
 if(target?.area&&!home)menus[3]=['folder',target.area];
 $('#shell').innerHTML=`<div class="sidebar">
 <div class="logo"><img alt="" src="assets/af6348a1deb73e0f.svg"><img alt="Skillaz" src="assets/a3e17deef60b0375.svg"></div>
 <div class="navsearch row between"><span>${icon('search','s')}Поиск по меню</span>${icon('slim')}</div>
 ${menus.map(([i,t],j)=>`<div class="navitem ${(!home||context?.target)&&j===(context?.target==='quiz'?5:3)?'nested active':!home&&[3,4,5].includes(j)?'nested':''}">${icon(i)}${t}${!home&&j>=3&&j<=5||home&&!j?'':icon(!home&&j===2?'up':'smallDown','s')}</div>`).join('')}
 <div class="support"><div class="navitem">${icon('support')}Поддержка</div></div></div>
 <header class="apphead">${off?'':button('toggle',icon('ai','s')+'Skillaz AI','tap special','aria-controls="panel"')}<span class="square bell sub">${icon('bell','s')}</span>
 <div class="row profile">${icon('people')}${employee?'Сотрудник':'Администратор'} ${icon('smallDown','s soft')}</div></header>
 <div class="canvas">${context?.target?systemHelp.destination():home?employeeHome():courseEditor()}</div>`;
}
function employeeHome(){
 const tiles=[['compass','План адаптации','Пройти тест на знание регламента информационной безопасности'],['learn','Курс','Корпоративная культура. Как её не испортить и построить'],['star','Оценка','Пульс команды. Квартальная оценка']];
 return `<div class="col home"><h1>Добрый день!</h1><div class="today col"><div class="compact"><h2 class="row">Собрали важное для вас ${icon('ai','special')}</h2><p class="sub">Сначала показываем то, что требует вашего действия раньше</p></div>
 <div class="chips">${['Что мне сделать сегодня 3','Какие курсы мне назначены 11','Что у меня по ИПР 1','Что важного по адаптации 2','Что мне нужно пройти по оценке 3','Какие ещё задания у меня есть 7'].map(t=>`<span class="chip">${t}</span>`).join('')}</div>
 <div class="tiles">${tiles.map(([i,t,n],j)=>`<div class="tile col"><span class="row soft">${icon(i)}${t}</span><h3>${n}</h3>${tag(j===2?'Не начата':'В процессе',j===2?'':'blue')}<span class="error">до 18 дек</span></div>`).join('')}</div></div>
 <div class="col" style="gap:16px"><h2>Продолжите обучение</h2><div class="tiles">${['671a1e97224f2939','42fad4f71fcfb98b','37164c96f8c56579'].map((f,i)=>`<div class="group"><div class="content-cover"><img class="cover" src="assets/${f}.png" alt="">${tag(i?'Рекомендовано':'Обязательное',i?'blue':'special')}<span class="progress">${i?'1 из 10':'3 из 5'}</span><div class="track" style="width:${i?10:75}%"></div></div><h3 class="pad">${tiles[i][2]}</h3></div>`).join('')}</div></div></div>`
}
function courseEditor(){
 const lessons=[['Проверка покупки','Статья',2,'text'],['Оформление возврата','Статья',0,'text'],['Возврат денежных средств','Статья',3,'text'],['Итоговый тест','Тест',1,'audit']];
 return `<div class="col course-content"><div class="compact"><span class="back">${icon('arrow-left','s')}К списку курсов</span><div class="row wrap"><h1>${COURSE}</h1>${tag('Опубликован','ok')}</div></div>
 <div class="row">${['Информация','Содержание','Настройки'].map((v,i)=>`<span class="tab ${i===1?'active':''}">${v}</span>`).join('')}</div>
 <div class="stack"><div class="between"><h2>Материалы курса</h2><span class="sub">3 урока и 1 тест</span></div>
 <div class="group">${lessons.map(([t,k,id,i],j)=>button('lesson:'+id,`${visual(i)}<span class="compact grow"><span class="sub">${j===3?'Тест · 5 вопросов':'Урок '+(j+1)+' · '+k}</span><h3>${t}</h3></span>${icon('right')}`,'lesson row full')).join('')}</div></div></div>`
}
const groups={
 help:['Помощь по системе',systemHelp.titles(systemHelp.suggested)],
 audit:['Проверить материалы',['Найди устаревшие данные',editor?'Проверь этот курс':'Проверь курс','Сверь тест с уроками','Покажи историю проверок']],
 compass:['Разобраться с адаптацией',['Покажи мой план адаптации','Что мне сделать сегодня?']],
 find:['Найти материалы',['Найди материал по описанию','Найди инструкцию','Найди обучение','Собери материалы по теме']],
 learn:['Помочь с обучением и развитием',['Какие курсы мне назначены?','Подбери обучение по теме']]
};
function welcome(){
 const names=['compass','find','learn'];if(canAudit)editor?names.unshift('audit','help'):names.push('audit','help');
 return `<div class="col welcome-wrap"><div class="block intro"><img src="assets/60f27b7434d831b3.svg" alt=""><h2>Чем помочь?</h2><p class="sub">Напишите свой вопрос или выберите <br>действие ниже</p></div><div class="stack">${names.map(k=>{
 const [title,list]=groups[k],open=group===k;
 return `<div class="group prompt">${button('toggleGroup:'+k,`${icon(k)}<span class="grow">${title}</span>${icon(open?'up':'down')}`,'fold row',`aria-expanded="${open}"`)}${open?`<div class="chips">${k==='help'?'<span class="sub full">Примеры по 6 темам</span>':''}${list.map((v,i)=>chip('command:'+k+':'+i,v)).join('')}</div>`:''}</div>`
 }).join('')}</div></div>`
}
function composer(){
 const hint=systemHelp.isHelp()||screen==='welcome'&&group==='help'?'Задайте вопрос о работе в LMS':'Написать сообщение';
 return `<div class="composer"><div class="row message"><textarea id="message" rows="1" maxlength="2000" placeholder="${hint}" aria-label="Написать сообщение">${esc(draft)}</textarea>${button('send',icon('send','s'),'btn small','aria-label="Отправить" '+(draft.trim()?'':'hidden'))}</div></div>`
}
const yesno=()=>`<div class="block"><p>${QUESTION}</p><div class="chips">${[['yes','Да'],['no','Нет'],['later','Уточню позже']].map(([k,t])=>chip('answer:'+k,t,job.answer===k)).join('')}</div>${job.answer?`<p class="sub">${({no:'Исключение. Для заказов по акции останется 7 дней.',yes:'Предложу 5 дней и для акций. Выберите правку вручную.',later:'Оставлю вопрос открытым. Остальные правки можно применить.'})[job.answer]}</p>`:''}</div>`;
const status=j=>({queued:'В очереди',running:'Идёт проверка',ready:j.mode==='partial'?'Проверено частично':'Готово',applied:j.applied.length?'Правки применены':'Нет изменений',undone:j.undone.length===rollbackCount(j)?'Отменено':'Отменено частично'}[j.state]);
const rollbackCount=j=>unique(j.items.filter(x=>j.applied.includes(x.id)).map(x=>x.article)).length;
const scopeText=j=>j.kind==='audit'?describe(j.scope):j.course+' · '+(j.kind==='test'?'Тест и связанные уроки':'Уроки и связанные тесты');
const activity=()=>`<div class="row tiny-actions">${tool('copy','Копировать ответ','copy')}${tool('like','Полезно','like',job.feedback==='like'?'blue':'')}${tool('dislike','Не помогло','dislike',job.feedback==='dislike'?'blue':'')}<span id="feedback" aria-live="polite"></span></div>`;
function scopeView(){
 if(job.mode==='error')return `<div class="stack">${tag('Ошибка запуска','error')}<b>Не удалось начать проверку</b><p>Связь с сервисом прервалась. Статьи не проверены, область поиска сохранена.</p><p class="sub">${describe(job.scope)}</p>${button('retry','Повторить запуск','btn top')}</div>`;
 if(job.mode==='other')return '<div class="stack"><b>'+job.course+'</b><p>Для этого курса в примере нет уроков и тестов. Можно выбрать «Возвраты в магазине».</p>'+link('choose','Выбрать другой курс')+'</div>';
 if(job.kind!=='audit')return `<div class="block"><div class="box stack"><div class="row">${visual('learn')}<div class="compact grow"><b>${job.course}</b><span class="sub">${job.kind==='test'?'Итоговый тест и связанные уроки':'3 урока и 1 связанный тест'}</span></div>${!editor?link('choose','Изменить'):''}</div><div class="line"></div><div class="compact"><b>Уроки</b><p>Проверка покупки</p><p>Оформление возврата</p><p>Возврат денежных средств</p></div><div class="compact"><b>Связанный тест</b><p>Итоговый тест · 5 вопросов</p></div><p class="sub">${keyAllowed?'Сверю вопросы с уроками и покажу замечания. Правок в курсе не будет.':'Без доступа к ключам проверю только доступные материалы.'}</p>${button('start','Начать проверку')}</div></div>`;
 return `<div class="stack"><p>Проверю и прямые упоминания, и формулировки вроде «забрать в течение недели». Сначала покажу предложения.</p>
 <div class="box stack"><div class="between"><h3>Область поиска</h3>${link('filters','Изменить')}</div><div class="row start">${visual('text')}<div class="compact grow"><b>${describe(job.scope).split(' · ')[0]}</b><span class="sub">${job.scope.mode==='only'?'Только выбранные курсы':'Включая черновики и статьи без курса'}. ${job.scope.archive?'Архив включён':'Без архива'}.</span></div></div>${editor?link('current','Только этот курс'):''}${button('start','Начать проверку')}</div></div>`
}
function chat(){
 const j=job;
 if(j.kind==='info')return bubble(j.q)+`<p>${esc(j.reply)}</p>`;
 if(j.kind==='clarify')return bubble(j.q)+`<div class="stack"><p>Какое правило действует теперь? Укажите прежний и новый сроки хранения заказа. По дате статьи нельзя определить, устарел ли текст.</p>${chip('example','Срок сократили с 7 до 5 дней')}</div>`;
 if(j.state==='draft')return bubble(j.q)+scopeView();
 if(['applied','undone'].includes(j.state))return bubble(j.q)+`<div class="stack">${tag(status(j),'ok')}${button('result','Открыть итог','btn top')}</div>`;
 const busy=j.state!=='ready';
 let result='';
 if(busy)result=`<div class="box stack"><div class="row">${icon('clock','s blue')}<h3>${status(j)}</h3></div><p>Можно закрыть панель. Результат сохранится в истории проверок.</p></div>`;
 else if(j.kind!=='audit')result=`<div class="stack"><h3>${keyAllowed?'Готово. '+(j.kind==='test'?'2 замечания':'3 замечания'):'Проверено частично'}</h3>${!keyAllowed?'<p>Проверены 3 урока. Ключи теста недоступны. Найден повтор абзаца.</p>':''}${button('report','Открыть отчёт','btn top')}</div>`;
 else if(!j.items.length)result=`<div class="stack">${tag('Готово','ok')}<h3>Ничего не найдено</h3><p>В доступных статьях выбранной области нет упоминаний прежнего срока. ${j.scope.archive?'Пропусков нет.':'Архив исключён.'}</p>${link('filters','Изменить область поиска')}</div>`;
 else result=`<div class="stack">${tag(status(j),j.mode==='partial'?'warn':'ok')}${j.mode==='partial'?'<p>Проверены две статьи. Импорт Tilda и вопросы теста требуют ручной сверки.</p>':''}<p>${j.items.length===3?'Нашёл 3 фрагмента в 2 статьях.'+(j.answer==='no'||j.answer==='yes'?'':' По одному нужно уточнение.'):'Найдено фрагментов — '+j.items.length+'.'}</p>${j.items.some(x=>x.promo)?yesno():''}${button('report','Открыть отчёт','btn top')}${activity()}</div>`;
 return bubble(j.q)+`<div class="stack"><div class="row start sub">${icon(j.kind==='audit'?'find':'learn')}<span class="grow">${scopeText(j)}</span></div>${result}</div>`
}
function filters(){
 return `<div class="stack"><p class="sub">Выбор курсов ограничит поиск. Правка общей статьи затронет все места, где она используется.</p>
 <div class="chips">${[['all','Все статьи'],['only','Выбрать курсы'],['except','Исключить курсы']].map(([v,n])=>chip('mode:'+v,n,scopeForm.mode===v)).join('')}</div>
 ${pick('archive','Искать в архиве',scopeForm.archive)}
 ${scopeForm.mode==='all'?'<div class="note">Включены доступные статьи компании, в том числе черновики и статьи без курса.</div>':courseSearch(false)}
 </div>`
}
function courseSearch(choose){
 return `<label class="row field">${icon('search','sub s')}<input id="search" value="${esc(scopeQuery)}" placeholder="Найти курс по названию" aria-label="Найти курс по названию"></label>
 <div id="options" class="stack">${courseOptions(choose)}</div>`
}
function courseOptions(choose){
 const list=courses.filter(c=>c.toLowerCase().includes(scopeQuery.toLowerCase())&&(choose?c!==ARCHIVE:scopeForm.archive||c!==ARCHIVE));
 return list.map(c=>{let i=courses.indexOf(c),title=`<span class="compact">${c}<span class="sub">${c===ARCHIVE?'В архиве':c===DRAFT?'Черновик':'Опубликован'}</span></span>`;
 return choose?button('course:'+i,title+icon('right','soft'),'between box pad full'):pick('course:'+i,title,scopeForm.names.includes(c),c)
 }).join('')||'<p class="sub">Курс не найден. Попробуйте другое название.</p>'
}

function usage(x){
 if(x.hidden)return '';
 return `<div class="compact"><b>Где используется</b>${uses(x).map(c=>`<p>${c} <span class="sub">· ${c===ARCHIVE?'В архиве':'Опубликован'}${included(job.scope).includes(c)?'':', вне поиска'}</span></p>`).join('')}</div>`
}
const warning='<p class="warn">Изменится общая статья в обоих курсах. Архивный курс останется в архиве.</p>';
function fragment(x){
 const expanded=job.expanded.includes(x.id),can=allowed(x),out=excluded(x),checked=job.selected.includes(x.id),editing=editId===x.id,manualOnly=manual(x);
 const detail=`<div class="block details"><p>${x.promo&&job.answer==='yes'?'Вы подтвердили срок 5 дней и для заказов по акции.':x.reason}</p>${usage(x)}${x.shared&&can?'<p class="sub">Чтобы сохранить прежний срок в архиве, пропустите эту статью.</p>':''}</div>`;
 return `<article class="box stack fragment" data-id="${x.id}">
 <div class="row start">${can?pick('select:'+x.id,'',checked,'Выбрать «'+x.title+'» · '+x.section):''}
 <div class="grow compact">${docLink(x.id,x.title)}<span class="sub">${x.section} · ${x.type}${can&&manualOnly?' · Выбрать вручную':''}</span></div>
 ${tool('expand:'+x.id,expanded?'Свернуть подробности':'Показать подробности',expanded?'up':'down','soft')}</div>
 ${x.readonly?`<span class="sub">${x.readonly}</span>`:''}
 ${out?tag(x.promo&&job.answer==='no'?'Исключение · Оставить 7 дней':'Исключено'):''}
 <div class="diff"><span class="old">Было</span><p>${x.before}</p></div>
 ${can?`<div class="${editing?'compact':'diff'}"><span class="new">Станет</span>
 ${editing?`<textarea class="edit" id="edit" aria-label="Станет">${esc(editValue)}</textarea><span class="error" id="editError"></span><div class="row">${button('save','Сохранить','btn small')}${link('cancelEdit','Отмена')}</div>`:`<span class="compact"><span>${esc(replacement(x))}</span>${x.id in job.edits?tag('Изменено вручную','blue'):''}</span>`}</div>`:''}
 ${x.shared&&can?warning:''}${!out&&x.promo&&job.answer!=='yes'?yesno():''}
 
 ${expanded?detail:''}
 <div class="between wrap">${link('expand:'+x.id,expanded?'Свернуть':'Подробнее')}<div class="row">
 ${!x.readonly&&!editing?(out?link('restore:'+x.id,'Вернуть'):((can?link('edit:'+x.id,'Изменить'):'')+link('exclude:'+x.id,'Исключить'))):''}</div></div></article>`
}
function report(){
 const parts=[
  ['Можно заменить',job.items.filter(allowed)],
  ['Нужно уточнить',job.items.filter(x=>x.promo&&job.answer!=='yes'&&!excluded(x))],
  ['Только просмотр',job.items.filter(x=>x.readonly)],
  ['Исключено',job.items.filter(excluded)]
 ];
 const all=bulk(),count=selection().length,allOn=all.length>0&&all.every(x=>job.selected.includes(x.id));
 if(job.mode==='read')parts.unshift(parts.splice(2,1)[0]);
 const extra=job.mode==='partial'?`<section class="stack"><h3>Только просмотр</h3><div class="box stack"><p>Автозамена недоступна. Сверьте эти материалы вручную.</p>${docLink('tilda','Памятка о выдаче · Tilda')}${docLink('test','Итоговый тест · Вопрос № 4')}</div></section>`:'';
 let info=`<div class="block"><div class="compact"><span class="sub">${scopeText(job)}</span><p>${job.mode==='long'?'30 предложений. Изменено вручную — '+Object.keys(job.edits).length+', исключено — '+job.excluded.length+'.':'Проверено статей — '+unique(job.items.map(x=>x.article)).length+'. '+(job.mode==='partial'?'Пропущены Tilda и тест.':'Пропусков нет.')}</p></div>
 ${link('help:fromReport','Помощь по системе')}${all.length?pick('all','Выбрать все доступные',allOn):''}</div>`;
 let body=`<div class="sections">${info}${parts.map(([t,rows])=>rows.length?`<section class="stack"><div class="between"><h3>${t}</h3><span class="sub">${rows.length}</span></div>${rows.map(fragment).join('')}</section>`:'').join('')}${extra}</div>`;
 return [heading(job.mode==='long'?'Предложения по замене':'Срок хранения заказа'),body,foot(`<div class="row"><b aria-live="polite">Выбрано ${count} из ${job.items.length}</b>${button('confirm','К подтверждению','btn',count&&editId===null?'':'disabled')}</div>`)]
}
function issues(){
 const indices=!keyAllowed?[2]:job.kind==='test'?[0,1]:[0,1,2];
 return `<div class="stack"><p class="sub">${job.course} · ${fmt(indices.length,'замечание','замечания','замечаний')}</p>${!keyAllowed?'<div class="note">Ключи теста недоступны. Проверены только уроки.</div>':''}
 ${indices.map(i=>{const x=findings[i];return `<article class="box stack">${tag(x.level,x.tone)}<h3>${x.title}</h3><div class="compact">${docLink('issue-'+i+'-0',x.links[0])}<p>«${x.quote}»</p></div>
 ${x.links[1]?`<div class="compact">${docLink('issue-'+i+'-1',x.links[1])}${x.test?`<p>Правильным отмечен ответ «${x.test}»</p>`:''}</div>`:''}<p class="sub">${x.why}</p><div class="note">${x.fix}</div></article>`}).join('')}</div>`
}
function confirmation(){
 const list=selection(),docs=unique(list.map(x=>x.article)),places=unique(list.flatMap(uses));
 return ['<div class="within"><h2>Применить '+fixes(list.length)+' в '+articles(docs.length)+'?</h2></div>',`<div class="stack">
 <div class="block"><b>Затронутые курсы</b>${places.map(c=>`<div class="between">${c}${tag(c===ARCHIVE?'В архиве':'Опубликован',c===ARCHIVE?'':'ok')}</div>`).join('')}</div>
 ${list.some(x=>x.shared)?warning:''}
 ${list.map(x=>`<div class="box pad block"><b>${x.title} · ${x.section}</b><div class="diff"><span class="sub">Было</span><p>${x.before}</p><span class="new">Станет</span><p>${esc(replacement(x))}</p></div></div>`).join('')}
 ${job.items.some(x=>x.promo&&!list.includes(x))?'<p class="sub">Текст об акционных заказах останется без изменений.</p>':''}</div>`,foot(`<div class="row">${button('report','Назад','btn secondary')}${button('apply','Применить '+fixes(list.length))}</div>`)]
}
function result(){
 const done=job.applied.map(byId),skip=job.skipped.length!==0;
 return [heading(skip?'Применение завершено':'Изменения применены','history','История проверок'),`<div class="stack">${tag(skip?'Есть пропуски':'Готово',skip?'warn':'ok')}
 <h3>${done.length?'Применили '+fixes(done.length)+' в '+articles(rollbackCount(job)):'Изменений нет'}</h3>
 ${done.map(x=>`<div class="box pad block">${docLink(x.id,x.title)}<p>${esc(replacement(x))}</p>${x.shared?'<span class="sub">Оба курса обновлены. Статус архива сохранён.</span>':''}</div>`).join('')}
 ${skip?`<div class="box stack"><b>Пропущена статья${job.mode==='lost'?'':' «'+titles[0]+'»'}</b><p>${conflicts[job.mode]} Ни одна правка в этой статье не применена.</p>${link('again','Проверить заново')}</div>`:''}<span class="sub">${time(job.when)} · Изменения сохранены в истории</span></div>`,done.length?foot(button('undo','Отменить изменения','btn secondary full')):'']
}
function undoView(finished){
 const {all,available,blocked}=rollbackPlan(),label=id=>job.items.find(x=>x.article===id).title;
 const caption=finished?(blocked.length?'Отменено частично':'Изменения отменены'):'Отменить изменения?';
 return [heading(caption,'history','История проверок'),`<div class="stack">${tag(finished?'Готово':'Проверка завершена','ok')}
 <p>${finished?'Вернули':'Можно вернуть'} ${available.length} из ${all.length}${all.length===1?' статьи':' статей'}.</p>
 ${blocked.map(id=>`<div class="box stack">${tag(finished?'Пропущено':'Не получится вернуть','warn')}<b>${label(id)}</b><p>Коллега изменил статью после применения правок. ${finished?'Его изменения сохранены.':'Его изменения сохранятся.'}</p></div>`).join('')}
 ${available.map(id=>`<div class="box block"><b>${label(id)}</b><span class="sub">${finished?'Восстановлен прежний текст':'Вернётся прежний текст'}</span>${job.applied.map(byId).filter(x=>x.article===id).map(x=>`<p>${x.before}</p>${x.shared?'<span class="warn">В обоих курсах, включая архивный.</span>':''}`).join('')}</div>`).join('')}
 ${finished?`<p class="sub">${time(job.undoTime)} · Отмена записана в историю</p>`:''}</div>`,foot(finished?button('history','К истории проверок','btn full'):`<div class="row">${button('result','Назад','btn secondary')}${button('rollback','Вернуть '+fmt(available.length,'статью','статьи','статей'),'btn',available.length?'':'disabled')}</div>`)]
}
function journal(){
 return historyList.length?`<div class="stack">${historyList.map((j,i)=>button('resume:'+i,`<div class="between wrap">${tag(status(j),['running','queued'].includes(j.state)?'blue':'')}<span class="sub">${time(j.started)}</span></div>
 <div class="row"><b class="grow">${esc(j.q)}</b>${icon('right','soft')}</div><span class="sub">${scopeText(j)}</span>
 ${j.state==='ready'?`<span>${j.kind==='audit'?fmt(j.items.length,'фрагмент','фрагмента','фрагментов'):fmt(keyAllowed?j.kind==='test'?2:3:1,'замечание','замечания','замечаний')}</span>`:''}
 ${j.when?`<span>Вы · ${time(j.when)} · Применено правок — ${j.applied.length}</span>`:''}
 ${j.undoTime?`<span>Вы · ${time(j.undoTime)} · Возвращено статей — ${j.undone.length}</span>`:''}`,'box entry stack full')).join('')}</div>`:`<div class="stack"><p>Здесь появятся ваши проверки и изменения.</p>${button('new','Начать новую проверку','btn top')}</div>`
}
function sourceView(){
 let title,caption,quote,detail='';
 const id=source.id;
 if(id.startsWith('issue-')){
 const [,i,k]=id.split('-'),x=findings[i];
 title=x.links[k];caption=job.course;quote=k==='1'&&x.test?'Правильным отмечен ответ «'+x.test+'»':x.quote;
 if(i==='0'&&k==='0')detail='Срок возврата денежных средств отсчитывается с момента оформления заявления.'
 }else if(id==='tilda'||id==='test'){title=id==='test'?'Итоговый тест · Вопрос № 4':'Памятка о выдаче';caption=id==='test'?COURSE:'Импорт из Tilda';quote=id==='test'?'В какой срок клиент получит деньги?':'Срок хранения уточняйте в пункте выдачи.'}
 else if(id.startsWith('lesson')){
 const k=+id.slice(-1);title=['Оформление возврата','Итоговый тест','Проверка покупки','Возврат денежных средств'][k];caption=COURSE;
 quote=['Возврат оформляется в течение 3 рабочих дней.','В какой срок клиент получит деньги?',findings[2].quote,'Сообщите клиенту срок зачисления средств.'][k];
 if(k===1&&keyAllowed)detail='Вопрос № 4. Правильным отмечен ответ «5 рабочих дней».';
 }else{
 const x=byId(id);title=x.title;caption=x.type+' · '+x.section;quote=job.applied.includes(x.id)&&!job.undone.includes(x.article)?replacement(x):x.before;detail=x.hidden?x.readonly:uses(x).join(' · ')
 }
 return [heading(esc(title),'backSource',source.from==='report'?'В отчёт':'Назад'),`<div class="stack"><p class="sub">${esc(caption)}</p><div class="note">${esc(quote)}</div><p>${esc(detail)}</p></div>`,'']
}
function view(){
 switch(screen){
 case 'help':return systemHelp.view();
 case 'welcome':return ['',welcome(),''];
 case 'history':return [heading('История проверок','exitHistory','Назад'),journal(),''];
 case 'choose':return [heading('Выберите курс','new','Назад'),`<div class="stack">${courseSearch(true)}</div>`,''];
 case 'filters':return [heading('Область поиска','chat','Назад'),filters(),foot(button('filterSave','Сохранить','btn full',scopeForm.mode==='only'&&!scopeForm.names.length?'disabled':''))];
 case 'report':return job.kind==='audit'?report():[heading('Замечания по курсу'),issues(),''];
 case 'confirm':return confirmation();
 case 'result':return result();
 case 'undo':case 'rolled':return undoView(screen==='rolled');
 case 'source':return sourceView();
 default:return [returnFromHistory?`<div class="within">${back('history','История проверок')}</div>`:'',chat(),'']
 }
}
function resizeInput(){
 const el=$('#message');if(!el)return;
 el.style.height='20px';el.style.height=Math.min(el.scrollHeight,100)+'px';$('[data-act="send"]').hidden=!el.value.trim()
}
function render(pos=0,focus=''){
 const panel=$('#panel');panel.hidden=!panelOpen;$('#shell [data-act="toggle"]')?.setAttribute('aria-expanded',String(panelOpen));if(!panelOpen){panel.innerHTML='';save();return}
 const [before,body,after]=view();
 panel.innerHTML=`<div class="head"><h3>Skillaz AI</h3>${canAudit&&screen!=='welcome'&&!systemHelp.isHelp()&&!context?tool('help:open','Помощь по системе','support'):''}${tool('new','Новый чат','new')}${tool('close','Закрыть','close')}</div>
 ${before}<div class="scroll ${screen==='welcome'?'welcome':''}"><div class="${screen==='welcome'?'col welcome-wrap':'sections'}">${body}</div></div>
 ${after}${composer()}`;
 resizeInput();const box=$('.scroll');box.scrollTop=pos;
 if(focus){const el=$(focus);if(el){el.focus({preventScroll:true});el.setSelectionRange?.(el.value.length,el.value.length);el.scrollIntoView({block:'nearest'})}}
 scrollPos=box.scrollTop;save()
}
