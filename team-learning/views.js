'use strict';
const $ = sel=>document.querySelector(sel);
const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name,cls='')=>`<i class="icon ${cls}" aria-hidden="true" style="--symbol:url('assets/${name}.svg')"></i>`;
const chevron=icon('chevron-down-outlined','chev');
const closeIcon=icon('cross-outlined');
const button=(action,label,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-action="${esc(action)}" ${attrs}>${label}</button>`;
const named=(name)=>`aria-label="${esc(name)}" title="${esc(name)}"`;
const numWord=(n,one,two,many)=>`${n} ${n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many}`;
const peopleText=n=>numWord(n,'сотрудник','сотрудника','сотрудников');
const taskText=n=>numWord(n,'назначение','назначения','назначений');
const avatar=p=>p.photo?`<img class="avatar" alt="" src="assets/avatar-${p.photo}.jpg">`:`<span aria-hidden="true" class="avatar">${p.name.split(' ').map(s=>s[0]).join('')}</span>`;
const tag=(tone,label)=>`<span class="tag ${tone}">${label}</span>`;
const check=(id,label,checked,disabled=false)=>`<label class="check"><input type="checkbox" data-choice="${id}" aria-label="${esc(label)}" ${checked?'checked':''} ${disabled?'disabled':''}></label>`;
const navItems=[['briefcase-outlined','Моя компания'],['ds-compass','Адаптация'],['graduation-hat','Обучение'],['sg-trophy','Оценка'],['sg-target','Целеполагание'],['rocket','Карьера'],['sg-folder-outlined','Другое'],['gear','Система']];
const teamSections=['Структура','Обучение','Адаптация','Задачи','Оценка','Назначения опросов','Планы развития сотрудников','Отчеты'];
function menuItems(){
  return navItems.map(([ic,label])=>`<div class="navitem"><span>${icon(ic)}${label}</span>${chevron}</div>`).join('');
}
function shell(){
  $('#sidebar').innerHTML=`<img class="brand" src="assets/skillaz-logo.svg" alt="Skillaz">
    <div class="navsearch">${icon('magnifier-outlined')}<span>Поиск по меню</span>${button('sidebar',icon('sg-layout-left'),'iconbtn',named('Свернуть меню'))}</div>
    ${menuItems()}<div class="stores">${['Google Play','App Store','RuStore','Huawei AppGallery'].map((name,i)=>`<div><img src="assets/store-${i}.svg" alt="">${name}</div>`).join('')}<div>${icon('help')}Поддержка</div></div>`;
  $('#header').innerHTML=`<div class="header-left">${button('sidebar',icon('menu'),'iconbtn mobile-menu',named('Меню портала'))}
    <img class="brand" src="assets/skillaz-logo.svg" alt="Skillaz"><span class="product">Портал ${chevron}</span></div>
    <div class="account"><span class="vacancy">${icon('briefcase-outlined')} Вакансии</span><strong><img src="assets/sg-astrostar-outlined.svg" alt="">Skillaz AI</strong>
    ${icon('bell-outlined')}${icon('ref-174713-img24Chat','chat')}<span class="avatar">АК</span><span class="username">Анна Крылова ${chevron}</span></div>`;
}
function navigation(){
  const items=teamSections.map((label,i)=>button(i===1?'home':`section:${i}`,label,i===1?'current':'',i===1?'aria-current="page"':'')).join('');
  return `<nav class="navtabs" aria-label="Моя команда">${items}${button('more',`Ещё ${chevron}`,'more')}</nav>
    ${button('more','Моя команда '+chevron,'team-menu')}`;
}
const metrics=[
  ['late','kit-clock-outlined','red'],
  ['soon','calendar-outlined','blue'],
  ['fresh','book-outlined','violet'],
  ['done','check-outlined','green']
];
function overview(t){
  const cards=metrics.map(([key,symbol,tone])=>{
    const labels={late:peopleText(t.peopleLate),soon:deadlineRange,fresh:'из '+t.total,done:`${t.done} из ${t.total}`};
    const value=key==='done'?`${Math.round(t.done/t.total*100)}%`:t[key];
    const active=state.signal===key;
    return button('metric:'+key,`<span class="metric-icon ${tone}">${icon(symbol)}</span><span class="metric-body">
      <span class="metric-name">${signals[key]}</span><span class="figure">${t.total?value:'Нет данных'}${t.total?`<small>${labels[key]}</small>`:''}</span></span>`,
      'metric '+(active?'active ':'')+(!t.total?'empty':''),`aria-pressed="${active}" ${!t.total?'disabled':''}`);
  }).join('');
  const statuses=[['done','green'],['started','blue'],['fresh','gray']];
  return `<section aria-label="Сводка по назначениям" class="overview"><div class="metrics">${cards}</div>
    ${t.total?`<div class="distribution" aria-hidden="true">${statuses.filter(([key])=>t[key]).map(([key,tone])=>`<span class="${tone}" style="flex:${t[key]}"></span>`).join('')}</div>`:''}
    <div class="legend">${t.total?statuses.map(([key,tone])=>`<span><i class="dot ${tone}"></i>${statusLabels[key]} <b>${t[key]}</b></span>`).join(''):''}
    <span class="legend-end">${taskText(t.total)} ${button('rules',icon('info'),'iconbtn',named('Как считаются показатели'))}</span></div></section>`;
}
function searchField(){
  const hint=state.tab==='people'?'Поиск сотрудника':'Поиск курса';
  return `<div class="search">${icon('magnifier-outlined')}<input type="search" id="query" placeholder="${hint}" aria-label="${hint}" value="${esc(state.query)}"></div>`;
}
const filterNames={team:'Сотрудники',period:'Дата назначения',status:'Статус',dept:'Департамент',kind:'Тип обучения',source:'Тип назначения',signal:'Показатель'};
function toolbar(){
  const selected=Object.entries(state.filters).filter(([,v])=>v);
  if(state.signal)selected.push(['signal',signals[state.signal]]);
  const quick=(k,label)=>button('filter:'+k,label+chevron,'btn quick '+(state.filters[k]?'applied':''),`aria-haspopup="dialog"`);
  return `<div class="toolbar">${searchField()}${button('filter:all',icon('adjustments-outlined')+'Фильтры'+(selected.length?` <b>${selected.length}</b>`:''),'btn filters-btn','aria-haspopup="dialog"')}
    ${quick('team',state.filters.team?'Сотрудники':'Все сотрудники')}${quick('period','Дата назначения')}${quick('status','Статус')}</div>
    ${selected.length?`<div class="tags">${selected.map(([k,v])=>button('clear:'+k,`${k==='signal'?'':filterNames[k]+' · '}${esc(v)} ${closeIcon}`,'tag blue',named(`Убрать условие «${filterNames[k]}»`))).join('')}${button('filter:all',icon('sg-plus')+'Фильтр','link')}${button('reset','Сбросить','link')}</div>`:''}`;
}
function tab(label,id,count){
  return button('tab:'+id,`${label}${count==null?'':` <span>${count}</span>`}`,state.tab===id?'active':'',`aria-pressed="${state.tab===id}"`);
}
const sortNames={roster:'По списку',name:'По алфавиту',due:'По сроку',late:'По просрочке',count:'По числу просрочек',done:'По числу зачётов'};
function listTools(groups){
  const byPeople=state.tab==='people';
  return `<div class="list-tools"><div class="tabs" aria-label="Представление списка">${tab('Сотрудники','people',byPeople?groups.length:null)}${tab('Контент','content',!byPeople?groups.length:null)}</div>
    <div class="tools">${button('sort',icon('arrow-up-down-outlined')+`<span>${sortNames[state.sort]}</span>`,'btn sort',named('Сортировка · '+sortNames[state.sort]))}
    ${button('columns',icon('columns'),'btn columns',named('Настроить столбцы'))}</div></div>
    ${state.query?`<div class="tags local"><span>В списке</span>${state.query?button('clearQuery',esc(state.query)+closeIcon,'tag blue',named('Очистить поиск')):''}</div>`:''}`;
}
function personLabel(p){
  return `<span class="identity">${avatar(p)}<span><b>${p.name}</b><small>${p.job}<span class="dept"> · ${p.dept}</span></small></span></span>`;
}
function courseLabel(c){
  return `<span class="identity"><span class="cover ${c.type==='Программа'?'violet':'blue'}">${icon(c.type==='Программа'?'sg-blocks':'book-outlined')}</span><span><b>${c.name}</b><small>${c.type}</small></span></span>`;
}
function expiry(a,withDay=false){
  if(!a)return '—';
  if(!a.due)return 'Без срока';
  const date=dateLabel(a.due);
  if(isLate(a))return `<span class="expired">${withDay?'Просрочено · ':''}${date}</span>`;
  return date;
}
function courseStats(rows){
  const scores=rows.map(a=>result(a).credit?.score).filter(x=>x!=null);
  const ratings=rows.map(a=>a.rating).filter(x=>x!=null);
  const avg=(arr,digits)=> (arr.reduce((s,n)=>s+n,0)/arr.length).toFixed(digits).replace('.',',');
  return [scores.length?avg(scores,0)+'%':'Нет данных',ratings.length?avg(ratings,1)+' из 5':'Нет данных'];
}
function summaries(g){
  const {info,stats,rows}=g, peopleMode=state.tab==='people';
  const s=stats;
  const [avg,rating]=courseStats(rows);
  const passed=`${s.done} из ${s.total}`;
  const late=s.late?`<span class="tag red late">${icon('kit-clock-outlined')}${s.late}</span>`:'—';
  const data={dept:info.dept,total:s.total,done:s.done,active:s.active,late,due:s.next?expiry(s.next):s.active?'Без срока':'—',avg,rating,passed};
  return columnDefs().map(([k,label])=>`<span class="cell kpi c-${k} ${!state.columns.includes(k)?'hidden-col':''}"><small>${label}</small>${data[k]}</span>`).join('');
}
function nestedItem(a,byPeople){
  const {shown,credit}=result(a);
  const text=credit?'Зачтено':statusLabels[a.status];
  const tone=credit?'green':isActive(a)&&a.status==='started'?'blue':'gray';
  const value=shown?.score!=null?`<b>${scoreText(shown.score)}</b> · ${dateLabel(shown.date)}`:credit?dateLabel(credit.date):a.status==='started'?'Нет данных':'—';
  const label=byPeople?a.course.name:a.person.name;
  return `<div class="nested-row" data-id="${a.id}">
    <div class="inner-name">${eligible(a)?check('a'+a.id,'Выбрать назначение · '+label,state.selected.includes('a'+a.id),selectedPeople()):'<span class="check-space"></span>'}
    ${button('detail:'+a.id,byPeople?courseLabel(a.course):personLabel(a.person),'row-link')}</div>
    <div class="status-pair">${tag(tone,text)}<span>${expiry(a,true)}</span></div>
    <span class="result-value"><small>${credit?'Зачёт':shown?.score!=null?'Последний тест':'Результат'}</small>${value}</span>
    ${button('detail:'+a.id,'Подробнее','link detail-link',named('Подробнее · '+label))}</div>`;
}
function groupRow(g){
  const person=state.tab==='people';
  const id=g.info.id;
  const open=state.open===id;
  const selected=state.selected.includes('p'+id);
  const [avg,rating]=courseStats(g.rows);
  const secondary=!person?`<div class="course-info">Средний балл за зачёт · ${avg} <span>Рейтинг · ${rating}</span>${button('rules',icon('info'),'iconbtn',named('Расчёт балла и рейтинга'))}</div>`:'';
  return `<article class="compact-row ${open?'opened':''} ${selected?'selected':''}">
    <div class="row grid" data-row="${id}">
    <div class="cell leading">${person?check('p'+id,'Выбрать · '+g.info.name,selected,selectedAssignments()):''}
    ${button('open:'+id,`${chevron}${person?personLabel(g.info):courseLabel(g.info)}`,'expand',`aria-expanded="${open}" aria-controls="group-${id}"`)}</div>
    ${g.stats.total?summaries(g):`<span class="cancelled">Отменено · ${g.rows.length}</span>`}</div>
    <div id="group-${id}" class="nested" ${open?'':'hidden'}>${open?secondary+g.rows.map(a=>nestedItem(a,person)).join(''):''}</div>
  </article>`;
}
function columnDefs(){
  return state.tab==='people'?[['dept','Департамент'],['total','Назначено'],['done','Зачтено'],['active','Активно'],['late','Просрочено'],['due','Ближайший срок']]:
    [['passed','Зачтено'],['avg','Средний балл'],['rating','Рейтинг'],['late','Просрочено'],['due','Ближайший срок']];
}
function list(groups){
  const person=state.tab==='people';
  const cols=columnDefs().filter(([key])=>state.columns.includes(key));
  const sizes={dept:'1.4fr',total:'100px',done:'88px',active:'88px',late:'116px',due:'140px',avg:'128px',rating:'100px',passed:'100px'};
  const widths=cols.map(([key])=>sizes[key]).join(' ');
  const title=(key,label)=>button('sort:'+key,label+(['name','due','count','done'].includes(key)&&state.sort===key?icon('arrow-up-down-outlined'):''),'sort-label');
  return `<div class="table ${person?'employees':'content'} ${state.columns.includes('dept')?'with-dept':''}" style="--sizes:${widths};--compact-sizes:${cols.filter(([key])=>key!=='dept').map(([key])=>sizes[key]).join(' ')}">
    <div class="thead grid"><div class="leading">${person?check('all','Выбрать всех сотрудников в списке',groups.every(g=>state.selected.includes('p'+g.info.id)),selectedAssignments()):''}
    ${title('name',person?'Сотрудник':'Название')}</div>
    ${cols.map(([k,label])=>`<span class="c-${k}">${['due','late','done','passed'].includes(k)?title(k==='late'?'count':k==='passed'?'done':k,label):label}</span>`).join('')}</div>
    ${groups.map(groupRow).join('')}</div>`;
}
function empty(title,message,action,label){
  return `<section class="empty-state"><h2>${title}</h2><p>${message}</p>${action?button(action,label,'btn primary'):''}</section>`;
}
function dashboard(){
  const all=filtered();
  const groups=grouped(all);
  const loading=state.mode==='loading';
  const error=state.mode==='error';
  const top=`${navigation()}<div class="title-line"><h1 tabindex="-1">Обучение команды</h1>
    ${button('trend',icon('kit-clock-rewind-outlined','history')+'Динамика','btn trend',named('Динамика обучения'))}</div>${toolbar()}`;
  if(loading)return top+`<section class="empty-state" aria-busy="true"><h2>Загружаем данные команды</h2>${'<div class="skeleton"></div>'.repeat(4)}</section>`;
  if(error)return top+empty('Не удалось загрузить обучение','Проверьте соединение и попробуйте ещё раз.','retry','Повторить');
  const noPeriod=!assignments.some(inPeriod);
  const none=noPeriod?empty('Нет назначений за период','Выберите другие даты назначения.','filter:period','Изменить период'):
    empty('Ничего не найдено','Измените запрос или условия фильтрации.','reset','Сбросить фильтры');
  return top+overview(summary(all))+`<section id="results">${listTools(groups)}${groups.length?list(groups):none}</section>`;
}
