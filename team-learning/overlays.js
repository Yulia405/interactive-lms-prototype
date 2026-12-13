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
  else dialog.querySelector('.modal-head button').focus({preventScroll:true});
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
    team:['Прямые подчинённые','В подчинённых командах',...people.map(p=>p.name)],
    status:Object.values(statusLabels),
    period:['Декабрь 2026','Ноябрь 2026','Последние 7 дней'],
    dept:[...new Set(people.map(p=>p.dept))],
    kind:[...new Set(courses.map(c=>c.type))],
    signal:Object.values(signals),source:sources()
  };
}
function filtersPanel(el){
  const small=isSmall();
  const keys=innerWidth<=1024?Object.keys(filterNames):['dept','kind','source','signal'];
  const activeFilters={...state.filters,signal:signals[state.signal]||''};
  const conditions=keys.map(k=>button('filter:'+k,`<span>${filterNames[k]}${activeFilters[k]?`<small>${esc(activeFilters[k])}</small>`:''}</span>${chevron}`,'option condition')).join('');
  modal(small?'Фильтры':'Добавить фильтр',`${optionsSearch()}${conditions}${emptyOption}<p class="hint">Показатель и поиск уточняют список. Остальные фильтры меняют и сводку.</p>`,
    small?button('reset','Сбросить','link')+button('close','Показать · '+grouped(filtered()).length,'btn primary'):'',small?'filters':'pop popmenu',el);
}
function openFilter(k,el){
  if(k==='all'){filtersPanel(el);return}
  const opts=options()[k];
  const activeFilters={...state.filters,signal:signals[state.signal]||''};
  const title=filterNames[k];
  const items=['',...opts].map(v=>button('pick:'+k,`<span>${esc(v||({team:'Все сотрудники',period:'За всё время',status:'Все статусы'}[k]||'Все'))}</span>${v===activeFilters[k]?icon('check-outlined'):''}`,'option',`data-value="${esc(v)}"`)).join('');
  const range=k==='period'?button('range',icon('calendar-outlined')+'Выбрать даты','link range'):'';
  modal(title,(opts.length>3?optionsSearch():'')+items+emptyOption+range,isSmall()?button('filter:all','К фильтрам','link'):'',isSmall()?'filters':'pop',el);
}
function customRange(){
  modal('Дата назначения',`<div class="fields"><label>С <input type="date" id="since" value="${state.range?.[0]||day(1)}"></label><label>По <input type="date" id="until" value="${state.range?.[1]||day(13)}"></label></div><p role="alert" class="expired" id="datesError"></p>`,button('setRange','Применить','btn primary'),'range');
}
function saveRange(){
  const a=$('#since').value,b=$('#until').value;
  if(!a||!b||b<a){$('#datesError').textContent='Укажите обе даты по порядку.';return}
  state.range=[a,b];
  modalFilter('period',state.range.map(d=>d.split('-').reverse().join('.')).join(' — '));
}
function sortMenu(el){
  modal('Сортировка',Object.entries(sortNames).map(([k,label])=>button('sort:'+k,label+(state.sort===k?icon('check-outlined'):''),'option')).join(''),'','pop',el);
}
function columnMenu(el){
  const list=columnDefs().map(([k,label])=>`<label class="col">${label}<input type="checkbox" data-col="${k}" ${state.columns.includes(k)?'checked':''} ${['late','due'].includes(k)?'disabled':''}></label>`).join('');
  modal('Столбцы таблицы',list,button('close','Отмена','btn')+button('applyColumns','Применить','btn primary'),'',el);
}
function rules(el){
  modal('Как считаются показатели',`<div class="explanation">
    <p>Данные на 13 декабря 2026 года, 12:00 МСК. В сводке учитываются все назначения по выбранным условиям, кроме отменённых.</p>
    <p><b>Просрочено</b> — срок активного назначения уже прошёл. Под числом указаны уникальные сотрудники.</p>
    <p><b>Срок в ближайшие 7 дней</b> — сегодня и ещё шесть календарных дней, до конца последнего дня по МСК. В демо это ${deadlineRange}. Интервал сдвигается каждый день. Назначения без срока в эти две группы не попадают.</p>
    <p><b>Не начато</b> — статус. У такого назначения тоже может истечь срок. Складывать показатели нельзя.</p>
    <p><b>Пройдено</b> — доля зачтённых назначений. Зачёт сохраняется при неудачной пересдаче.</p>
    <p>В «Контенте» средний балл учитывает последние зачёты с оценкой по шкале 0–100%. Рейтинг — средняя оценка курса по пятибалльной шкале среди ответивших.</p>
    <p>Поиск и выбор показателя сужают только список.</p></div>`,button('close','Понятно','btn primary'),'',el);
}
function trend(el){
  const rows=filtered().filter(accountable);
  const blocks=[[1,4],[5,8],[9,13]].map(([start,end])=>{
    const group=rows.filter(a=>a.assigned>=day(start)&&a.assigned<=day(end));
    const s=summary(group);
    return `<div class="trendline"><b>${start}–${end} дек.</b><div class="meter"><span style="width:${rows.length?100*s.total/rows.length:0}%"><i style="width:${s.total?100*s.done/s.total:0}%"></i></span></div><span>${s.done} из ${s.total}</span></div>`;
  });
  modal('Динамика обучения',`<p>Пройдено из назначенного по дате назначения, декабрь 2026</p>
    <div class="legend"><span><i class="dot green"></i>Пройдено</span><span><i class="dot blue"></i>Активно</span></div>${rows.length?blocks.join(''):'Нет данных'}
    <p class="hint">На 13 декабря, 12:00 МСК. Отменённые исключены. Средний балл за зачёт по шкале 0–100% · ${courseStats(rows)[0]}.</p>`,button('close','Закрыть','btn'),'',el);
}
function reminders(){
  if(state.detail)return assignments.filter(a=>a.id===state.detail&&eligible(a));
  const selected=state.selected;
  return grouped(filtered()).flatMap(g=>g.rows).filter(a=>eligible(a)&&(selected.includes('a'+a.id)||selected.includes('p'+a.person.id)));
}
function actionModal(type,el){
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
    button('close','Отмена','btn')+button('confirm:'+type,remind?'Напомнить':type==='assign'?'Назначить':'Выдать','btn primary'),'',el);
}
function confirmAction(type){
  if($('#message')&&!$('#message').value.trim()){
    $('#msgError').textContent='Введите сообщение';
    $('#message').focus();return;
  }
  const note=$('#demoChoice')?`Демо · ${$('#demoChoice').value} · ${peopleText(state.selected.length)}`:`Демо · Напоминание подтверждено · ${taskText(reminders().length)}`;
  closeModal();
  if(!state.detail)state.selected=[];
  refresh();toast(note);
}

function attemptMaterials(a,t){
  const list=courseItems({...a,attempts:[t],status:t.status==='done'?'done':'started'});
  return [...new Set(list.map(m=>m.section))].map(group=>`<h3>${group}</h3>`+
    list.filter(m=>m.section===group).map(m=>{
      const score=m.type==='Тест'||m.type==='Задание'&&m.done?` · ${m.score}`:'';
      const status=m.type==='SCORM'?'Завершено · Нет данных о балле':m.status+score;
      return `<div class="history-material"><span>${m.name}<small>${m.type}</small></span><span class="${m.bad?'expired':m.done&&m.type==='Тест'?'positive':''}">${status}</span></div>`;
    }).join('')).join('');
}
function openHistory(el,expanded=0){
  const a=assignments.find(s=>s.id===state.detail);
  if(!a?.attempts.length||a.program)return;
  const {last,credit,best}=result(a);
  const items=a.attempts.map((t,i)=>{
    const number=i+1,done=t.status==='done',failed=t.status==='failed';
    const note=[t===last?'Последнее прохождение':'',t===credit?'Зачёт в списке':'',t===best&&a.attempts.length>1&&a.attempts.some(x=>x.score!==t.score)&&a.attempts.filter(x=>x.score!=null).length>1?'Лучший балл':''].filter(Boolean).join(' · ');
    const date=`${dateLabel(t.date)} 2026`;
    const open=number===expanded;
    const label=`<span class="history-date"><b>№ ${number} · ${date}</b>${note?`<small>${note}</small>`:''}</span>${tag(done?'green':failed?'red':'blue',done?'Зачтено':failed?'Без зачёта':'В процессе')}<b class="history-grade">${t.status==='started'||t.score==null?'—':scoreText(t.score)}</b>${chevron}`;
    return `<article class="history-item">${button('attempt:'+number,label,'history-row',`aria-controls="attempt-${number}" aria-expanded="${open}"`)}
      <div class="attempt-panel" id="attempt-${number}" ${open?'':'hidden'}>${attemptMaterials(a,t)}</div></article>`;
  }).reverse().join('');
  modal('История прохождений',`<div class="history-context"><b>${a.course.name}</b>${personLabel(a.person)}</div>
  <div class="history-summary"><b>Прохождения · ${a.attempts.length}</b><span>Сначала новые</span></div>${items}`,'','history-layer',el);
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

