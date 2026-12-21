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
  ['soon','calendar-outlined','warning'],
  ['fresh','book-outlined','violet'],
  ['done','check-outlined','green']
];
function overview(t,title){
  const cards=metrics.map(([key,symbol,tone])=>{
    const labels={late:peopleText(t.peopleLate),soon:deadlineRange,fresh:'из '+t.total,done:`${t.done} из ${t.total}`};
    const value=key==='done'?`${Math.round(t.done/t.total*100)}%`:t[key];
    const active=state.signal===key;
    return button('metric:'+key,`<span class="metric-icon ${tone}">${icon(symbol)}</span><span class="metric-body">
      <span class="metric-name">${key==='soon'?'Ближайшие 7 дней':signals[key]}</span><span class="figure">${t.total?value:'Нет данных'}${t.total?`<small>${labels[key]}</small>`:''}</span></span>`,
      'metric '+(active?'active ':'')+(!t.total?'empty':''),`aria-pressed="${active}" ${!t.total?'disabled':''}`);
  }).join('');
  const statuses=[
    ['done','green',0], ['started','blue',t.lateStarted],
    ['fresh','gray',t.lateFresh], ['failed','neutral',0]
  ];
  const labels=statuses.map(([key,tone,late])=>statusLabels[key]+' '+t[key]+(late?' (просрочено '+late+')':''));
  const aria='Всего '+t.total+'. '+labels.join('. ')+'.';
  const segments=statuses.filter(([key])=>t[key]>0).map(([key,tone])=>
    '<span class="'+tone+'" style="flex:'+t[key]+'"></span>').join('');
  const legend=statuses.map(([key,tone],idx)=>
    '<span><i class="dot '+tone+'" aria-hidden="true"></i>'+labels[idx]+'</span>').join('');
  return '<section aria-label="Сводка по назначениям" class="overview"><div class="metrics">'+cards+'</div>'+
    '<div class="breakdown">'+title+(t.total?
    '<div class="distribution" role="img" aria-label="'+esc(aria)+'">'+segments+'</div>'+
    '<div class="legend" aria-hidden="true">'+legend+'</div>':'')+'</div></section>';
}
function searchField(){
  const hint=state.tab==='people'?'Поиск сотрудника':'Поиск курса или программы';
  return `<div class="search">${icon('magnifier-outlined')}<input type="search" id="query" placeholder="${hint}" aria-label="${hint}" value="${esc(state.query)}"></div>`;
}
const filterNames={team:'Сотрудники',period:'Дата назначения',status:'Статус',dept:'Подразделения',kind:'Тип обучения',source:'Тип назначения',signal:'Показатель'};
function tab(label,id,count){
  return button('tab:'+id,`${label}${count==null?'':` <span>${count}</span>`}`,state.tab===id?'active':'',`aria-pressed="${state.tab===id}"`);
}
const sortNames={roster:'По списку',name:'По алфавиту',due:'По сроку',late:'По просрочке',count:'По числу просрочек',done:'По числу зачётов'};
function personLabel(p){
  return `<span class="identity">${avatar(p)}<span><b>${p.name}</b><small>${p.job}<span class="dept"> · ${p.dept}</span></small></span></span>`;
}
// Use the same image in the content list, program and course preview.
const courseImages=['course.png','cover0.png','cover1.png','cover3.jpg'];
const coverIndex={20:1,21:3,22:3,23:1,24:0};
const coverFor=c=>courseImages[coverIndex[c.id]??(c.id%courseImages.length)];
const courseImage=c=>`<img class="cover" src="assets/${coverFor(c)}" alt="">`;
function courseLabel(c){
  return `<span class="identity">${courseImage(c)}<span><b>${c.name}</b><small>${c.type}</small></span></span>`;
}
function expiry(a,withDay=false){
  if(!a)return '—';
  if(!a.due)return 'Без срока';
  const date=dateLabel(a.due);
  if(isLate(a))return `<span class="expired">${withDay?'Просрочено · ':''}${date}</span>`;
  return isActive(a)&&a.until-firstDay<3*86400000?'<span class="warning">'+date+'</span>':date;
}
function courseStats(rows){
  const scores=rows.map(a=>peerScore(result(a).credit)).filter(x=>x!=null);
  const ratings=rows.map(a=>a.rating).filter(x=>x!=null);
  const avg=(arr,digits)=> (arr.reduce((s,n)=>s+n,0)/arr.length).toFixed(digits).replace('.',',');
  return [scores.length?avg(scores,0)+'%':'Нет данных',ratings.length?avg(ratings,1)+' из 5':'Нет данных'];
}
function summaries(g){
  const {info,stats,rows}=g, peopleMode=state.tab==='people';
  const s=stats;
  const [avg,rating]=courseStats(rows);
  const passed=`${s.done} из ${s.total}`;
  const late=s.late?`<span class="tag red late">${s.late}</span>`:s.total?'—':'<span class="tag gray">0</span>';
  const data={dept:info.dept,total:s.total,done:s.done,active:s.active,late,due:s.next?expiry(s.next):s.active?'Без срока':'—',avg,rating,passed};
  return columnDefs().map(([k,label])=>`<span class="cell kpi c-${k} ${!state.columns.includes(k)?'hidden-col':''}"><small>${label}</small>${data[k]}</span>`).join('');
}
function groupRow(g){
  const person=state.tab==='people';
  const id=g.info.id;
  const open=state.open===id;
  const selected=person?state.selected.includes('p'+id):g.rows.some(a=>state.selected.includes('a'+a.id));
  const [avg,rating]=courseStats(g.rows);
  const first=person&&!g.rows.length;
  const emptyRow=first?`<div class="first-course"><span>Пока нет назначений</span>${mayAssign&&preset!=='first-read'?button('firstCourse','Назначить первый курс','link'):''}</div>`:'';
  const secondary=!person?`<div class="course-info">Средний балл за зачёт · ${avg} <span>Рейтинг · ${rating}</span>${button('rules',icon('info'),'iconbtn',named('Расчёт балла и рейтинга'))}</div>`:'';
  return `<article class="compact-row ${open?'opened':''} ${selected?'selected':''}">
    <div class="row grid" data-row="${id}">
    <div class="cell leading">${person&&canPick()?check('p'+id,'Выбрать · '+g.info.name,selected,selectedAssignments()):!person?deskActions.courseCheck(g):''}
    ${button('open:'+id,`${chevron}${person?personLabel(g.info):courseLabel(g.info)}`,'expand',`aria-expanded="${open}" aria-controls="group-${id}"`)}</div>
    ${first||g.stats.total?summaries(g):`<span class="cancelled">Отменено · ${g.rows.length}</span>`}</div>
    <div id="group-${id}" class="nested" ${open?'':'hidden'}>${open?emptyRow+secondary+vNested(g,person):''}</div>
  </article>`;
}
function columnDefs(){
  return state.tab==='people'?[['dept','Подразделение'],['total','Назначено'],['done','Зачтено'],['active','Активно'],['late','Просрочено'],['due','Ближайший срок']]:
    [['passed','Зачтено'],['avg','Средний балл'],['rating','Рейтинг'],['late','Просрочено'],['due','Ближайший срок']];
}
function list(groups,visibleGroups=groups){
  const person=state.tab==='people';
  const cols=columnDefs().filter(([key])=>state.columns.includes(key));
  const sizes={dept:'1.9fr',total:'88px',done:'78px',active:'72px',late:'100px',due:'135px',avg:'128px',rating:'100px',passed:'100px'};
  const widths=cols.map(([key])=>sizes[key]).join(' ');
  const title=(key,label)=>button('sort:'+key,label+(['name','due','count','done'].includes(key)&&state.sort===key?icon('arrow-up-down-outlined'):''),'sort-label');
  return `<div class="table ${person?'employees':'content'} ${state.columns.includes('dept')?'with-dept':''}" style="--sizes:${widths};--compact-sizes:${cols.filter(([key])=>key!=='dept').map(([key])=>sizes[key]).join(' ')}">
    <div class="thead grid"><div class="leading">${person&&canPick()?check('all','Выбрать всех сотрудников в списке',groups.every(g=>state.selected.includes('p'+g.info.id)),selectedAssignments()):!person?deskActions.courseCheck(null,groups):''}
    ${title('name',person?'Сотрудник':'Название')}</div>
    ${cols.map(([k,label])=>`<span class="c-${k}">${['due','late','done','passed'].includes(k)?title(k==='late'?'count':k==='passed'?'done':k,label):label}</span>`).join('')}</div>
    ${visibleGroups.map(groupRow).join('')}</div>`;
}
function empty(title,message,action,label){
  return `<section class="empty-state"><h2>${title}</h2><p>${message}</p>${action?button(action,label,'btn primary'):''}</section>`;
}
