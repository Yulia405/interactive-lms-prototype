'use strict';
// Tablet and phone views share the desktop controller and in-memory demo data.
const adaptive = (()=>{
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
  const statuses=[['done','green'],['started','blue'],['fresh','gray'],['failed','neutral']];
  const parts=[['green',t.done],['blue',t.started,t.lateStarted],['gray',t.fresh,t.lateFresh],['neutral',t.failed]];
  return `<section aria-label="Сводка по назначениям" class="overview"><div class="metrics">${cards}</div>
    ${t.total?`<div class="distribution" role="img" aria-label="Всего ${t.total}. Пройдено ${t.done}. В процессе ${t.started}, просрочено ${t.lateStarted}. Не начато ${t.fresh}, просрочено ${t.lateFresh}. Завершено без зачёта ${t.failed}.">${parts.filter(([tone,n])=>n).map(([tone,n,late])=>`<span class="${tone}" style="flex:${n}">${late?`<i class="red" style="width:${100*late/n}%"></i>`:""}</span>`).join('')}</div>`:''}
    <div class="legend">${t.total?statuses.map(([key,tone])=>`<span><i class="dot ${tone}"></i>${statusLabels[key]} <b>${t[key]}</b></span>`).join(''):''}
    ${t.late?`<span class="overdue-key"><i class="dot red"></i>Из активных просрочено <b>${t.late}</b></span>`:''}
    <span class="legend-end">${taskText(t.total)} ${button('rules',icon('info'),'iconbtn',named('Как считаются показатели'))}</span></div></section>`;
}
const filterNames={team:'Сотрудники',period:'Дата назначения',status:'Статус',dept:'Департамент',kind:'Тип обучения',source:'Тип назначения',signal:'Показатель'};
function toolbar(){
  const selected=Object.entries(state.filters).filter(([k,v])=>v&&(k!=='period'||v!==month));
  if(state.signal)selected.push(['signal',signals[state.signal]]);
  const quick=(k,label)=>button('filter:'+k,label+chevron,'btn quick '+(state.filters[k]?'applied':''),`aria-haspopup="dialog"`);
  const inherited=state.structure?`<div class="inherited">${icon('sg-blocks')}<div><small>Отбор из «Структуры»</small><b>Продажи · ${peopleText(people.filter(p=>p.dept==='Продажи').length)}</b></div>${button('structure','Изменить','link')}</div>`:'';
  return `${inherited}<div class="toolbar">${searchField()}${button('filter:all',icon('adjustments-outlined')+'Фильтры'+(selected.length?` <b>${selected.length}</b>`:''),'btn filters-btn','aria-haspopup="dialog"')}
    ${quick('team',state.filters.team?'Сотрудники':'Все сотрудники')}${quick('period',state.filters.period===month?'Дата назначения · декабрь 2026':'Дата назначения')}${quick('status','Статус')}</div>
    ${state.filters.period===month?`<div class="compact-period">${button('filter:period',icon('calendar-outlined')+'Дата назначения · декабрь 2026'+chevron,'link')}</div>`:''}
    ${selected.length||state.filters.period===''?`<div class="tags">${state.structure?'<small>В «Обучении»</small>':''}${state.filters.period===''?button('filter:period','За всё время'+chevron,'tag blue'):''}${selected.map(([k,v])=>button('clear:'+k,`${k==='signal'?'':filterNames[k]+' · '}${esc(v)} ${closeIcon}`,'tag blue',named(`Убрать условие «${filterNames[k]}»`))).join('')}${button('filter:all',icon('sg-plus')+'Фильтр','link')}${button('reset','Сбросить','link')}</div>`:''}`;
}
function listTools(groups){
  const byPeople=state.tab==='people';
  return `<div class="list-tools"><div class="tabs" aria-label="Представление списка">${tab('Сотрудники','people',byPeople?groups.length:null)}${tab('Контент','content',!byPeople?groups.length:null)}</div>
    <div class="tools">${button('sort',icon('arrow-up-down-outlined')+`<span>${sortNames[state.sort]}</span>`,'btn sort',named('Сортировка · '+sortNames[state.sort]))}
    ${button('columns',icon('columns'),'btn columns',named('Настроить столбцы'))}</div></div>
    ${state.query?`<div class="tags local"><span>В списке</span>${state.query?button('clearQuery',esc(state.query)+closeIcon,'tag blue',named('Очистить поиск')):''}</div>`:''}`;
}
function courseLabel(c){
  const image=c.type==='Онлайн-курс'?courseImage(c):`<span class="cover ${c.type==='Программа'?'violet':'blue'}">${icon(c.type==='Программа'?'sg-blocks':'book-outlined')}</span>`;
  return `<span class="identity">${image}<span><b>${c.name}</b><small>${c.type}</small></span></span>`;
}
function expiry(a,withDay=false){
  if(!a)return '—';
  if(!a.due)return 'Без срока';
  const date=dateLabel(a.due);
  if(isLate(a))return `<span class="expired">${withDay?'Просрочено · ':''}${date}</span>`;
  return date;
}
function summaries(g){
  const {info,stats,rows}=g, peopleMode=state.tab==='people';
  const s=stats;
  const [avg,rating]=courseStats(rows);
  const passed=`${s.done} из ${s.total}`;
  const late=s.late?`<span class="tag red late">${icon('kit-clock-outlined')}${s.late}</span>`:s.total?'—':'0';
  const data={dept:info.dept,total:s.total,done:s.done,active:s.active,late,due:s.next?expiry(s.next):s.active?'Без срока':'—',avg,rating,passed};
  return columnDefs().map(([k,label])=>`<span class="cell kpi c-${k} ${!state.columns.includes(k)?'hidden-col':''}"><small>${label}</small>${data[k]}</span>`).join('');
}
function nestedItem(a,byPeople){
  const {shown,credit}=result(a);
  const text=credit?'Зачтено':statusLabels[a.status];
  const tone=credit?'green':a.status==='failed'?'neutral':isActive(a)&&a.status==='started'?'blue':'gray';
  const value=shown?.score!=null?`<b>${points(shown)}</b> · ${dateLabel(shown.date)}`:credit?dateLabel(credit.date):a.status==='started'?'Нет данных':'—';
  const label=byPeople?a.course.name:a.person.name;
  return `<div class="nested-row" data-id="${a.id}">
    <div class="inner-name">${eligible(a)&&canRemind?check('a'+a.id,'Выбрать назначение · '+label,state.selected.includes('a'+a.id),selectedPeople()):'<span class="check-space"></span>'}
    ${button('detail:'+a.id,`<span>${byPeople?courseLabel(a.course):personLabel(a.person)}${a.related?`<small class="assignment-date">${a.id===recent.id?'Новое назначение':'Прошлое назначение'} · ${dateLabel(a.assigned)}</small>`:''}</span>`,'row-link')}</div>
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
  const first=person&&!g.rows.length;
  const emptyRow=first?`<div class="first-course"><span>Пока нет назначений</span>${mayAssign&&preset!=='first-read'?button('firstCourse','Назначить первый курс','link'):'<small>Нет права назначать курсы</small>'}</div>`:'';
  const secondary=!person?`<div class="course-info">Средний балл за зачёт · ${avg} <span>Рейтинг · ${rating}</span>${button('rules',icon('info'),'iconbtn',named('Расчёт балла и рейтинга'))}</div>`:'';
  return `<article class="compact-row ${open?'opened':''} ${selected?'selected':''}">
    <div class="row grid" data-row="${id}">
    <div class="cell leading">${person&&canPick()?check('p'+id,'Выбрать · '+g.info.name,selected,selectedAssignments()):''}
    ${button('open:'+id,`${chevron}${person?personLabel(g.info):courseLabel(g.info)}`,'expand',`aria-expanded="${open}" aria-controls="group-${id}"`)}</div>
    ${first||g.stats.total?summaries(g):`<span class="cancelled">Отменено · ${g.rows.length}</span>`}</div>
    <div id="group-${id}" class="nested" ${open?'':'hidden'}>${open?emptyRow+secondary+g.rows.map(a=>nestedItem(a,person)).join(''):''}</div>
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
    <div class="thead grid"><div class="leading">${person&&canPick()?check('all','Выбрать всех сотрудников в списке',groups.every(g=>state.selected.includes('p'+g.info.id)),selectedAssignments()):''}
    ${title('name',person?'Сотрудник':'Название')}</div>
    ${cols.map(([k,label])=>`<span class="c-${k}">${['due','late','done','passed'].includes(k)?title(k==='late'?'count':k==='passed'?'done':k,label):label}</span>`).join('')}</div>
    ${groups.map(groupRow).join('')}</div>`;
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
  return top+overview(summary(all))+`<section id="results">${listTools(groups)}${state.tab==='content'&&groups.some(g=>g.info.type==='Программа')?`<div class="content-note">${icon('info')}<span>Курсы программы видны в её составе. В этот список курс попадает, только если его назначили ещё и отдельно.</span></div>`:''}${groups.length?list(groups):none}</section>`;
}
function detailView(){
  const a=detailAssignment();
  const back=detailBack(a,true);
  if(!a)return back+empty('Нет доступа к назначению','Проверьте, что сотрудник входит в вашу команду.','back','К списку');
  const {last,credit}=result(a);
  const materials=courseItems(a);
  const required=materials.filter(m=>!m.optional);
  const done=required.filter(m=>m.done).length;
  const attention=materials.filter(m=>m.bad||(!m.optional&&!m.done&&accountable(a)));
  const visible=state.attention?attention:materials;
  const groups=[...new Set(visible.map(m=>m.section))];
  const deadline=a.parent&&a.due?'Дедлайн программы '+titleForDate(a.due):a.due?(isLate(a)?tag('red',`Просрочено · ${dateLabel(a.due)}, 18:00`):`Срок до ${dateLabel(a.due)}, 18:00`):'Без срока';
  const materialList=groups.map(title=>`<section class="material-group">${title?`<h3>${title}</h3>`:''}${visible.filter(m=>m.section===title).map(m=>materialRow(m,materials.indexOf(m),a)).join('')}</section>`).join('');
  const other=a.related&&byId(a.related);
  const related=other?`<div class="assignment-switch"><div><b>Назначено ${dateLabel(a.assigned)}</b> ${tag(credit?'green':'blue',credit?'Зачтено':statusLabels[a.status])}</div>${button('detail:'+other.id,(a.id===recent.id?'Прошлое назначение':'Новое назначение')+' · '+dateLabel(other.assigned),'link')}</div>`:'';
  return `<div class="return-line">${back}${eligible(a)&&canRemind?button('nudge',icon('bell-outlined')+'Напомнить','btn'):''}</div>
    <div class="detail-title"><h1 tabindex="-1">${a.course.name}</h1>${tag('gray',a.course.type)}</div>${programContext(a)}
    <div class="who">${personLabel(a.person)}<div class="who-actions"><div class="due">${deadline}</div>${a.attempts.length&&!a.program?button('history',icon('kit-clock-rewind-outlined')+'История прохождений · '+a.attempts.length,'btn history-open','aria-haspopup="dialog"'):''}</div></div>
    ${related}${historyCards(a,done,required.length)}
    ${a.program&&a.course.id===2?`<p class="preserved">${icon('info')}<span>«Работа с возражениями» входит в эту программу.${assignments.some(x=>x.person===a.person&&x.course.id===0&&accountable(x))?' У сотрудника есть и отдельное назначение курса. '+button('detail:'+a.person.id+'-0','Открыть отдельное назначение','link'):''}</span></p>`:''}
    ${credit&&last!==credit?`<p class="preserved">${icon('info')}Зачёт от ${dateLabel(credit.date)} сохранён. Повторное прохождение ${dateLabel(last.date)} завершилось без зачёта.</p>`:''}
    <div class="materials-heading"><h2>${a.program?'Состав программы':'Материалы курса'}</h2><span>${last?'Прохождение от '+dateLabel(last.date):'Прохождение не начато'}</span></div>
    <div class="tabs material-tabs">${button('show:all',(a.program?'Все курсы':'Все материалы')+` <span>${materials.length}</span>`,!state.attention?'active':'',`aria-pressed="${!state.attention}"`)}
    ${button('show:attention',`Требуют внимания <span>${attention.length}</span>`,state.attention?'active':'',`aria-pressed="${state.attention}"`)}</div>
    ${visible.length?`<div class="materials${a.program?' program-courses':''}"><div class="material-grid material-thead"><span>Название и тип</span><span>Статус</span><span>Последний результат</span><span>${changedRules(a)?'Лучший сопоставимый':'Лучший за всё время'}</span><span>Попытки</span></div>${materialList}</div>`:
      empty('Всё в порядке','Материалов, требующих внимания, нет.','show:all','Показать все')}
    <p class="footnote">Прогресс учитывает завершённые обязательные ${a.program?'курсы':'материалы'}. ${changedRules(a)?'Лучший балл выбран среди попыток с одинаковыми правилами оценки. В истории сохранены баллы по обеим шкалам.':a.attempts.length>1?'Лучший балл и число попыток теста показаны за всё время.':'При одной попытке лучший балл отдельно не повторяется.'}</p>`;
}
function filtersPanel(el){
  const small=isSmall();
  const keys=innerWidth<=1024?Object.keys(filterNames):['dept','kind','source','signal'];
  const activeFilters={...state.filters,signal:signals[state.signal]||''};
  const conditions=keys.map(k=>button('filter:'+k,`<span>${filterNames[k]}${activeFilters[k]?`<small>${esc(activeFilters[k])}</small>`:''}</span>${chevron}`,'option condition')).join('');
  modal(small?'Фильтры':'Добавить фильтр',`${state.structure?'<p class="inherited-note">Из «Структуры» · Продажи<br><small>Сохранится после сброса</small></p>':''}${optionsSearch()}${conditions}${emptyOption}<p class="hint">Показатель и поиск уточняют список. Остальные фильтры меняют и сводку.</p>`,
    small?button('reset','Сбросить','link')+button('close','Показать · '+grouped(filtered()).length,'btn primary'):'',small?'filters':'pop popmenu',el);
}
function renderBar(){
  const count=state.selected.length;
  const peopleMode=selectedPeople();
  const allow=canRemind&&reminders().length>0;
  const all=peopleMode&&grouped(filtered()).length===count&&count>1;
  $('#bar').innerHTML=count&&canPick()&&!state.detail?`<section class="bulk" aria-label="Действия с выбранными">
    <b>Выбрано · ${count}</b>${button('unselect',closeIcon,'iconbtn',named('Снять выделение'))}
    <div class="bulk-buttons">${button('remind','Напомнить','btn primary',allow?'':'disabled title="Нет активных курсов"')}
    ${peopleMode?(mayAssign&&preset!=='first-read'?button('assign','Назначить','btn'):'')+button('award','Выдать награду','btn',all?'disabled title="Выберите отдельных сотрудников"':''):''}</div>
    ${!allow?'<small>Нет активных курсов для напоминания</small>':''}</section>`:'';
  document.body.classList.toggle('has-selection',!!$('#bar').firstChild);
  document.body.style.setProperty('--bar-height',`${$('#bar').offsetHeight}px`);
}
return {dashboard,detailView,filtersPanel,renderBar};
})();
