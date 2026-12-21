'use strict';
const isSmall=()=>innerWidth<768;
const dialog=$('#modal');
let anchor;
function modal(title,body,footer='',cls='',trigger){
  if(!dialog.open)anchor=trigger?.dataset.action;
  dialog.className=cls;
  dialog.innerHTML=`<div class="modal-head"><h2 id="modalTitle">${title}</h2>${button('close',closeIcon,'iconbtn',named('Закрыть'))}</div>
    <div class="modal-body">${body}</div>${footer?`<div class="modal-foot">${footer}</div>`:''}`;
  dialog.style.removeProperty('top');
  dialog.style.removeProperty('left');
  if(!dialog.open)dialog.showModal();
  if(cls.includes('pop')&&innerWidth>=768){
    const target=anchor&&$(actionSel(anchor));
    if(target){
      const r=target.getBoundingClientRect();
      const top=Math.max(12,Math.min(innerHeight-dialog.offsetHeight-12,r.bottom+8));
      dialog.style.top=top+'px';
      dialog.style.left=Math.min(innerWidth-dialog.offsetWidth-12,Math.max(12,r.left))+'px';
    }
  }
  const focus=dialog.querySelector('input[type="search"],textarea,.option');
  if(focus&&!isSmall())focus.focus({preventScroll:true});
  else {const h=dialog.querySelector('.modal-head h2');h.tabIndex=-1;h.focus({preventScroll:true})}
}
function closeModal(){
  dialog.close();
  if(anchor)$(actionSel(anchor))?.focus({preventScroll:true});
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
const optionsSearch=()=>`<div class="search">${icon('magnifier-outlined')}<input type="search" id="option-search" aria-label="Поиск по списку" placeholder="Поиск"></div>`;
const emptyOption='<p class="muted" id="opt-empty" hidden>Ничего не найдено</p>';
function sources(){
  if(state.filters.kind==='Программа')return state.tab==='content'?['Самостоятельно','Администратором']:kinds;
  return ['Обязательное',...kinds];
}
function options(){
  return {
    team:['Прямые подчинённые','В подчинённых командах',...people.filter(p=>!state.structure||p.dept==='Продажи').map(p=>p.name)],
    status:Object.values(statusLabels),
    period:[month,'Ноябрь 2026','Последние 7 дней'],
    kind:[...new Set(courses.map(c=>c.type))],
    signal:Object.values(signals),source:sources()
  };
}
function structurePicker(el){
 const option=(id,label,active)=>button('scope:'+id,esc(label)+(active?icon('check-outlined'):''),'option');
 modal('Отбор из «Структуры»',`<p class="muted">Выберите, чьё обучение смотреть. Этот отбор сохранится при сбросе фильтров в «Обучении».</p>
 ${option('all','Вся команда',!state.structure)}${option('sales','Продажи',state.structure)}`,'','',el);
}
function filtersPanel(el){return desktopLayout.matches?vFilterOptions(el):adaptive.filtersPanel(el)}
function openFilter(k,el){
  if(k==='status'&&desktopLayout.matches)return statusPicker(el);
  if(k==='all'){filtersPanel(el);return}
  if(k==='dept'){openDepartments(el);return}
  const opts=options()[k];
  const activeFilters={...state.filters,signal:signals[state.signal]||''};
  const title=filterNames[k];
  const values=['',...opts];
  if(desktopLayout.matches&&activeFilters[k]&&k!=='period')values.sort((a,b)=>Number(b===activeFilters[k])-Number(a===activeFilters[k]));
  const items=values.map(v=>button('pick:'+k,`<span>${esc(v||({team:'Все сотрудники',period:'За всё время',status:'Все статусы'}[k]||'Все'))}</span>${v===activeFilters[k]?icon('check-outlined'):''}`,'option',`data-value="${esc(v)}"`)).join('');
  const range=k==='period'?button('range',icon('calendar-outlined')+'Произвольный период','link range'):'';
  modal(title,(opts.length>3?optionsSearch():'')+items+emptyOption+range,isSmall()?button('filter:all','К фильтрам','link'):'',isSmall()?'filters':'pop',el);
}
function sortMenu(el){
  modal('Сортировка',Object.entries(sortNames).map(([k,label])=>button('sort:'+k,label+(state.sort===k?icon('check-outlined'):''),'option')).join(''),'','pop',el);
}
function columnMenu(el){
  const list=columnDefs().map(([k,label])=>`<label class="col">${label}<input type="checkbox" data-col="${k}" ${state.columns.includes(k)?'checked':''} ${['late','due'].includes(k)?'disabled':''}></label>`).join('');
  modal('Столбцы таблицы',list,button('close','Отменить','btn')+button('applyColumns','Применить','btn primary'),'',el);
}
function rules(el){
  const t=summary(filtered());
  modal('Как считаются показатели',`<div class="explanation">
    <p>Данные на 13 декабря 2026 года, 12:00 МСК. В сводке учтены назначения по выбранным условиям. Отменённые назначения и записи со статусом „Избранное“ исключены из расчёта.</p>
    <p><b>Завершено без зачёта</b> входит в общее число назначений, но не в «Пройдено». На полосе это тёмный сегмент.</p>
    ${desktopLayout.matches ? `<p><b>Просрочено</b> — часть активных назначений. ${t.late ? `Среди просроченных в процессе — ${t.lateStarted}, ещё не начато — ${t.lateFresh}.` : "Просроченных назначений нет."} Каждое назначение учитывается один раз.</p>` : `<p><b>Просрочено</b> — часть активных назначений. Красная отметка показывает просрочку внутри статусов «В процессе» (${t.lateStarted}) и «Не начато» (${t.lateFresh}). Каждое назначение учитывается один раз.</p>`}
    <p class="total-rule">Всего ${t.total} = ${t.done} пройдено + ${t.started} в процессе + ${t.fresh} не начато + ${t.failed} без зачёта.</p>
    <p><b>Срок в ближайшие 7 дней</b> — сегодня и ещё шесть календарных дней, до конца последнего дня по МСК. В демо это ${deadlineRange}. Интервал сдвигается каждый день. Назначения без срока в эти две группы не попадают.</p>
    <p><b>Не начато</b> — статус. У такого назначения тоже может истечь срок. Складывать показатели нельзя.</p>
    <p><b>Пройдено</b> — доля зачтённых назначений. Зачёт сохраняется при неудачной пересдаче.</p>
    <p>В «Контенте» средний балл учитывает последние зачёты с оценкой по шкале 0–100%. Рейтинг — средняя оценка курса по пятибалльной шкале среди ответивших.</p>
    <p>Поиск и выбор показателя сужают только список.</p></div>`,button('close','Понятно','btn primary'),'',el);
}
function trend(el,cut='feb'){
  const rows=filtered().filter(accountable);
  const blocks=[[1,4],[5,8],[9,13]].map(([start,end])=>{
    const group=rows.filter(a=>a.assigned>=day(start)&&a.assigned<=day(end));
    const s=summary(group);
    return `<div class="trendline"><b>${start}–${end} дек</b><div class="meter"><span style="width:${s.total?100*s.done/s.total:0}%"></span></div><span>${s.done} из ${s.total}</span></div>`;
  });
  const feb=cut==='feb';
  const dateButton=(v,label)=>button('trendCut:'+v,label,v===cut?'active':'',`aria-pressed="${v===cut}"`);
  modal('Динамика обучения',`<p>Интервалы показывают <b>дату назначения</b>. Результат — <b>состояние на дату среза</b>.</p>
    <div class="trend-heading"><b>Дата назначения</b><span>Пройдено на 13 декабря</span></div>${rows.length?blocks.join(''):'Нет данных'}
    <p class="hint">Срез на 13 декабря 2026, 12:00 МСК. Средний балл за зачёт · ${courseStats(rows)[0]}.</p>
    <section class="cohort"><h3>Пример расчёта</h3>
    <p>Курс «Работа с возражениями» назначен 22 января, зачтён 7 февраля.</p>
    <div class="tabs">${dateButton('jan','Срез на 31 января')}${dateButton('feb','Срез на 28 февраля')}</div>
    <div class="cohort-result"><b>Назначено в январе</b><b>${feb?'9':'8'} из 12 пройдено</b></div>
    <div class="meter"><span style="width:${100*(feb?9:8)/12}%"></span></div>
    <p aria-live="polite">${feb?'В январской группе стало на один зачёт больше. В февральскую группу курс не переходит.':'На 31 января курс ещё в процессе. Он уже входит в 12 январских назначений.'}</p></section>`,button('close','Закрыть','btn'),'',el);
  if(el?.dataset.action?.startsWith('trendCut'))$(actionSel('trendCut:'+cut))?.focus({preventScroll:true});
}
function reminders(){
  if(desktopLayout.matches)return deskActions.rowsForReminder();
  if(state.detail)return assignments.filter(a=>a.id===state.detail&&eligible(a));
  const selected=state.selected;
  return grouped(filtered()).flatMap(g=>g.rows).filter(a=>eligible(a)&&(selected.includes('a'+a.id)||selected.includes('p'+a.person.id)));
}
function actionModal(type,el){
  if(desktopLayout.matches)return deskActions.open(type,el);
  const remind=['remind','nudge'].includes(type);
  const rows=reminders();
  const targets=people.filter(p=>state.selected.includes('p'+p.id));
  const titles={assign:'Назначить курс',award:'Выдать награду',remind:'Напомнить об обучении',nudge:'Напомнить об обучении'};
  const recipients=remind?[...new Set(rows.map(a=>a.person.name))]:targets.map(p=>p.name);
  const options=type==='award'?['За интерес к обучению','Знаток продукта']:courses.filter(c=>c.type==='Онлайн-курс').map(c=>c.name);
  const choices=`<label class="field">${type==='award'?'Награда':'Курс'}<select id="demoChoice">${options.map(s=>`<option>${s}</option>`).join('')}</select></label>`;
  const reminder=`<div class="recipients">${rows.map(a=>`<div><b>${a.person.name}</b><small>${a.course.name} · ${expiry(a,true)}</small></div>`).join('')}</div>
    <label class="field">Сообщение<textarea maxlength="500" rows="3" id="message">Пожалуйста, завершите обучение. Если нужна помощь, напишите мне.</textarea></label><p class="expired" id="msgError" role="alert"></p>`;
  const title=remind?`${peopleText(recipients.length)} · ${taskText(rows.length)}`:recipients.join(', ');
  modal(titles[type],`<p>${title}</p>${remind?reminder:choices}<p class="hint">Деморежим. ${remind?'Уведомления не отправляются.':'Изменения видны только в этом примере.'}</p>`,
    button('close','Отменить','btn')+button('confirm:'+type,remind?'Напомнить':type==='assign'?'Назначить':'Выдать','btn primary'),'',el);
}
function confirmAction(type){
  if(desktopLayout.matches)return deskActions.confirm(type);
  if($('#message')&&!$('#message').value.trim()){
    $('#msgError').textContent='Введите сообщение';
    $('#message').focus();return;
  }
  if(type==='remind'||type==='nudge'){
    if(!canRemind)return;
    const rows=reminders();
    if(!rows.length)return;
    dispatchRows=rows.map((item,i)=>({item,status:rows.length>=4&&i===2?'skip':rows.length>=4&&i===3?'error':'accepted'}));
    for(const {item,status} of dispatchRows)if(status==='skip'){
      item.status='done';item.attempts.push({date:day(13),status:'done',score:90});
    }
    state.selected=[];refresh();showDispatch();return;
  }
  if(type==='assign'){
    if(!mayAssign||preset==='first-read')return;
    const course=courses.find(c=>c.name===$('#demoChoice').value);
    const targets=people.filter(p=>state.selected.includes('p'+p.id));
    if(!course||!targets.length)return;
    for(const person of targets){
      assignments.push({id:'local-'+assignments.length,person,course,status:'fresh',assigned:day(13),due:null,until:null,attempts:[],program:false,kind:'Мной',mandatory:true,rating:null});
    }
    closeModal();state.selected=[];state.open=targets.length===1?targets[0].id:null;refresh();
    toast('Курс назначен · '+course.name);return;
  }
  const note=$('#demoChoice')?`Демо · ${$('#demoChoice').value} · ${peopleText(state.selected.length)}`:`Демо · Напоминание подтверждено · ${taskText(reminders().length)}`;
  closeModal();
  if(!state.detail)state.selected=[];
  refresh();toast(note);
}

var dispatchRows;
function showDispatch(){
 const n=k=>dispatchRows.filter(x=>x.status===k).length;
 const count=n('accepted');
 const desc=[numWord(count,'принято','приняты','принято')+' к отправке',n('skip')?n('skip')+' пропущено':'',n('error')?n('error')+' с ошибкой':'',n('pending')?'Повторная отправка…':''].filter(Boolean).join(' · ');
 const labels={accepted:['green','Принято к отправке'],skip:['gray','Пропущено'],error:['red','Ошибка'],pending:['blue','Отправка…']};
 const lines=dispatchRows.map(({item:a,status:k},i)=>`<div class="dispatch-row">
   <div><b>${a.person.name}</b><small>${a.course.name}</small></div>
   <div>${tag(...labels[k])}${k==='skip'?'<small>Курс уже завершён</small>':k==='error'?'<small>Сервис недоступен</small>'+button('repeatOne:'+i,'Повторить отправку','link'):''}</div></div>`);
 modal('Результат отправки',`<p role="status"><b>${desc}</b></p><div class="dispatch-list">${lines.join('')}</div>
 <p class="hint">Деморежим. Приём в очередь не подтверждает доставку.</p>`,button('close','Готово','btn primary'),'dispatch');
}
function repeatOne(index,instant=false){
 const entry=dispatchRows?.[Number(index)];
 if(entry?.status!=='error')return;
 entry.status='pending';showDispatch();
 const finish=()=>{entry.status='accepted';if(dialog.open&&dialog.classList.contains('dispatch')&&dispatchRows.includes(entry))showDispatch()};
 if(instant)finish();else setTimeout(finish,650)
}
function attemptMaterials(a,t){
  if(t.missing)return `<div class="no-history">${icon('info')}<div><b>История материалов недоступна</b><small>Сохранились только дата и статус прохождения.</small></div></div>`;

  const list=courseItems({...a,attempts:[t],status:t.status==='done'?'done':'started'});
  return (t.max?`<p class="grade-rule">Баллы · ${points(t)}. Для зачёта нужно ${t.pass} из ${t.max}.</p>`:'')+[...new Set(list.map(m=>m.section))].map(group=>(group?`<h3>${group}</h3>`:'')+
    list.filter(m=>m.section===group).map(m=>{
      const score=m.type==='Тест'||m.type==='Задание'&&m.done?` · ${materialScore(m,'score','history-test-'+a.attempts.indexOf(t)+'-'+list.indexOf(m))}`:'';
      const status=m.type==='SCORM'?'Завершено · Нет данных о балле':m.status+score;
      return `<div class="history-material"><span>${m.name}<small>${m.type}</small></span><span class="${m.bad?'expired':m.done&&m.type==='Тест'?'positive':''}">${status}</span></div>`;
    }).join('')).join('');
}
function openHistory(el,expanded=0){
  const a=detailAssignment();
  if(!a||a.program)return;
  const {last,credit,best}=result(a);
  const items=a.attempts.map((t,i)=>{
    const number=i+1,done=t.status==='done',failed=t.status==='failed';
    const note=[t===last?'Последнее прохождение':'',t===credit?'Зачёт в списке':'',t.rule==='previous'&&!t.missing?'Прежние правила':'',t===best&&a.attempts.length>1&&a.attempts.some(x=>x.score!==t.score)&&a.attempts.filter(x=>x.score!=null).length>1?(changedRules(a)?'Лучшая среди сопоставимых':'Лучший балл'):''].filter(Boolean).join(' · ');
    const date=`${dateLabel(t.date)} 2026`;
    const open=number===expanded;
    const label=`${desktopLayout.matches?chevron:""}<span class="history-date"><b>№ ${number} · ${date}</b>${note?`<small>${note}</small>`:''}</span>${tag(done?'green':failed?'red':'blue',done?'Зачтено':failed?'Без зачёта':'В процессе')}<b class="history-grade">${t.status==='started'||t.score==null?'—':points(t)}</b>${desktopLayout.matches?"":chevron}`;
    return `<article class="history-item">${button('attempt:'+number,label,'history-row',`aria-controls="attempt-${number}" aria-expanded="${open}"`)}
      <div class="attempt-panel" id="attempt-${number}" ${open?'':'hidden'}>${attemptMaterials(a,t)}</div></article>`;
  }).reverse().join('');
  modal('История прохождений',`<div class="history-context"><b>${a.course.name}</b>${programContext(a)}${personLabel(a.person)}</div>
  ${changedRules(a)?`<p class="grade-rule">С 8 декабря оценка по 100-балльной шкале. Лучшую попытку выбираем только среди прохождений по одинаковым правилам.</p>`:''}
  <div class="history-summary"><b>${a.attempts.length?'Прохождения · '+a.attempts.length:'Прохождений пока нет'}</b>${a.attempts.length?'<span>Сначала новые</span>':''}</div>${items}`,'','history-layer',el);
  if(expanded)dialog.querySelector('[aria-expanded="true"]')?.scrollIntoView({block:'nearest'});
}
function toggleAttempt(el){
  const expand=el.getAttribute('aria-expanded')!=='true';
  for(const entry of dialog.querySelectorAll('.history-row')){
    const visible=expand&&entry===el;
    entry.setAttribute('aria-expanded',String(visible));
    document.getElementById(entry.getAttribute('aria-controls')).hidden=!visible;
  }
  if(expand){
    const scroller=dialog.querySelector('.modal-body'),entry=el.closest('article');
    const box=entry.getBoundingClientRect(),area=scroller.getBoundingClientRect();
    if(box.bottom>area.bottom||box.top<area.top)scroller.scrollTop+=box.top-area.top;
  }
  el.focus({preventScroll:true});
}

