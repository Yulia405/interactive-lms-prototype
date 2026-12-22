'use strict';
function scorecard(name,value,description,tone=''){
  return `<div class="scorecard"><small>${name}</small><div class="score ${tone}">${value}</div><span>${description}</span></div>`;
}
function historyCards(a,done,total){
  const {credit,last,best}=result(a);
  const repeated=a.attempts.length>1;
  const cards=[];
  const lastStatus=last?.status==='failed'?'Без зачёта':last?.status==='done'?'Зачтено':statusLabels[a.status];
  if(repeated&&credit)cards.push(scorecard('Зачтённый результат',points(credit),`${dateLabel(credit.date)} · Зачтено`,'positive'));
  if(last?.status==='started'){
    cards.push(scorecard('Последнее прохождение','В процессе',dateLabel(last.date)+(credit?' · Зачёт сохранён':' · Зачёта пока нет')));
  }else if(last){
    cards.push(scorecard(credit&&!repeated?'Зачтённый результат':'Последнее прохождение',
      last.score==null?lastStatus:points(last),[dateLabel(last.date),last.score!==null?lastStatus:''].filter(Boolean).join(' · '),
      last.status==='failed'?'muted':last.status==='done'?'positive':''));
  }else cards.push(scorecard('Статус',statusLabels[a.status],'Попыток пока нет'));
  if(repeated&&best)cards.push(scorecard('Лучший результат',points(best),dateLabel(best.date)+(changedRules(a)?' · По текущим правилам':' · За всё время')));
  cards.push(scorecard(a.program?'Прогресс по курсам':'Прогресс по материалам',`${done} из ${total}`,`<span class="meter"><span style="width:${total?100*done/total:0}%"></span></span>`));
  return `<section data-cards="${cards.length}" class="scores ${repeated?'repeated':''}" aria-label="Результаты прохождения">${cards.join('')}</section>`;
}
function programContext(a){
  return a.parent?`<small class="program-context">В программе «${esc(a.parent.course.name)}»</small>`:'';
}
function detailBack(a,compact=false){
  const toProgram=a?.parent||(state.programCourseId!==null&&byId(state.detail)?.program);
  const title=toProgram?'К программе':compact?'Обучение команды':'Назад';
  return button('back',icon('sg-arrow-left')+title,compact?'back link':'back');
}
// Баллы относятся только к попытке теста. Результат курса и просмотр видео остаются без подсказки.
function materialScore(m,field,id){
  if(!desktopLayout.matches||m.type!=='Тест')return m[field];
  const test=field==='best'?m.bestTest:m.lastTest;
  if(!test||!Number.isFinite(test.percent))return m[field];
  const label=scoreText(test.percent);
  if(!test.pointsMode||!Number.isFinite(test.earned)||!Number.isFinite(test.maximum)||test.maximum<=0)return label;
  const tip='Набрано '+test.earned.toLocaleString('ru-RU')+' из '+test.maximum.toLocaleString('ru-RU')+' баллов';
  return `<span class="test-result"><button type="button" class="test-percent" aria-describedby="${id}">${label}${icon('help')}</button><span class="test-hint" id="${id}" role="tooltip" hidden><span>${tip}</span></span></span>`;
}
function showTestHint(trigger){
  const tip=trigger.nextElementSibling;
  for(const other of document.querySelectorAll('.test-hint:not([hidden])')){
    if(other!==tip)other.hidden=true;
  }
  const rect=trigger.getBoundingClientRect();
  const panel=trigger.closest('.modal-body');
  const bounds=panel?.getBoundingClientRect();
  tip.hidden=false;
  const edge=Math.min(innerHeight,bounds?.bottom??innerHeight);
  const dateBelow=trigger.closest('.last-score,.best-score')?.querySelector('.sub');
  const roomAbove=rect.top-(bounds?.top??0)>=tip.offsetHeight;
  tip.classList.toggle('above',roomAbove&&(dateBelow||edge-rect.bottom<tip.offsetHeight));
  const center=rect.left+rect.width/2, half=tip.offsetWidth/2;
  const limit=Math.min(innerWidth,bounds?.right??innerWidth)-8;
  tip.style.setProperty('--shift',Math.min(0,limit-center-half)+'px');
}
for(const name of ['focusin','pointerover','click']){
  document.addEventListener(name,e=>{
    const trigger=e.target.closest('.test-percent');
    if(trigger)showTestHint(trigger);
  });
}
for(const name of ['focusout','pointerout']){
  document.addEventListener(name,e=>{
    const wrap=e.target.closest('.test-result');
    if(!wrap||wrap.contains(e.relatedTarget))return;
    if(name==='pointerout'&&wrap.querySelector(':focus-visible'))return;
    wrap.querySelector('.test-hint').hidden=true;
  });
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const hints=document.querySelectorAll('.test-hint:not([hidden])');
  if(!hints.length)return;
  e.preventDefault();
  hints.forEach(tip=>tip.hidden=true);
});
function materialRow(m,index,a){
  const tone=m.status==='В процессе'?'blue':m.status==='Не начато'?'gray':m.bad?(a.status==='failed'?'neutral':'red'):m.done?'green':m.status==='В работе'?'blue':'gray';
  const symbols={'Видео':'ds-play','Файл':'attachment','Тест':'task','Задание':'task','SCORM':'sg-blocks','Анонимный опрос':'task'};
  const details=[
    m.time?`Время изучения · ${m.time}`:'',
    m.date?`Последняя активность · ${dateLabel(m.date)}`:'',
    m.date&&m.done?`Завершено · ${dateLabel(m.date)}`:'',
    m.type==='Задание'&&m.count!=null?`Попыток за это прохождение · ${m.count}`:'',
    m.note||''
  ].filter(Boolean);
  const open=state.material===index;
  const showBest=m.best&&m.count>1;
  const latest=materialScore(m,'score','last-test-'+index);
  const attempts=m.count==null?'—':m.count;
  const image=a.program?courseImage({id:m.courseId}):icon(symbols[m.type]||'book-outlined');
  const name=`<span class="material-name${a.program?' identity':''}">${image}<span><b>${m.name}</b><small>${m.type}${m.optional?' · По желанию':''}</small></span></span>`;
  return `<article class="material-item ${m.bad?'problem':''}">
    <div class="material-grid">
      ${details.length?button('material:'+index,name,'material-toggle',`aria-expanded="${open}"`):name}
      <div class="status-block">${tag(tone,m.status)}${m.reason?`<small>${m.reason}</small>`:''}</div>
      <div class="last-score"><small>Последний результат</small><span class="${m.bad&&m.status!=='Не начато'&&a.status!=='failed'?'expired':''}">${latest}</span>${(m.bad||m.status==='В процессе')&&m.date?`<span class="sub">${dateLabel(m.date)}</span>`:''}</div>
      <div class="best-score ${!showBest?'desktop-only':''}"><small>${changedRules(a)?'Лучший сопоставимый':'Лучший за всё время'}</small>${showBest?`<b>${materialScore(m,'best','best-test-'+index)}</b><span class="sub">${dateLabel(m.dateOfBest)}</span>`:'—'}</div>
      <div class="tries ${!m.count?'desktop-only':''}"><small>Попытки</small>${attempts}</div>
      ${a.program?button('programCourse:'+m.courseId,'Подробнее','link detail-link program-course-link',named('Подробнее · '+m.name)):''}
      ${details.length?button('material:'+index,chevron,'iconbtn fold '+(open?'up':''),named((open?'Скрыть сведения · ':'Сведения · ')+m.name)+` aria-expanded="${open}"`):''}
    </div>
    ${open?`<div class="extra">${details.map(s=>`<span>${s}</span>`).join('')}</div>`:''}</article>`;
}
function detailView(){
  const a=detailAssignment();
  const back=detailBack(a);
  if(!a)return '<div class="return-line">'+back+'</div>'+vEmpty('access');
  const {last,credit}=result(a);
  const materials=courseItems(a).map(m=>a.testInProgress&&m.type==='Тест'?{...m,status:'В процессе',reason:'Пока нет результата',count:a.testInProgress.count,time:null,bad:false}:m);
  const required=materials.filter(m=>!m.optional);
  const done=required.filter(m=>m.done).length;
  const attention=materials.filter(m=>m.bad||(!m.optional&&!m.done&&accountable(a)));
  const visible=state.attention?attention:materials;
  const groups=[...new Set(visible.map(m=>m.section))];
  const deadline=a.parent&&a.due?'Дедлайн программы '+titleForDate(a.due):vDeadline(a);
  const reminder=eligible(a)&&canRemind?button('nudge',icon('bell-outlined')+'Напомнить','btn '+(isLate(a)?'primary':'secondary')):'';
  const attempts=!a.program?button('history',icon('kit-clock-rewind-outlined')+'История прохождений <span class="postfix">'+a.attempts.length+'</span>','btn history-open','aria-haspopup="dialog"'):'';
  const type='<div class="type-info">'+icon(a.program?'sg-blocks':'graduation-hat')+a.course.type+'</div>';
  const target=a.parent?new URLSearchParams({assignment:a.parent.id,course:a.course.id}):new URLSearchParams({id:a.course.id});
  const training=(a.parent||a.program||a.course.id<10)&&!params.has('noCourse')?'<a class="link training-link" target="_blank" rel="noopener" href="course.html?'+esc(target)+'" title="Открыть в новой вкладке">'+(a.program?'Открыть программу':'Открыть обучение')+icon('arrow-square-outlined')+'</a>':'';
  const heading='<div class="detail-title"><h1 tabindex="-1">'+a.course.name+'</h1></div><div class="type-line">'+type+training+programContext(a)+'</div>';
  const materialList=groups.map(title=>`<section class="material-group">${title?`<h3>${title}</h3>`:''}${visible.filter(m=>m.section===title).map(m=>materialRow(m,materials.indexOf(m),a)).join('')}</section>`).join('');
  const other=a.related&&byId(a.related);
  const related=other?`<div class="assignment-switch"><div><b>Назначено ${dateLabel(a.assigned)}</b> ${tag(credit?'green':'blue',credit?'Зачтено':statusLabels[a.status])}</div>${button('detail:'+other.id,(a.id===recent.id?'Прошлое назначение':'Новое назначение')+' · '+dateLabel(other.assigned),'link')}</div>`:'';
  const normal='<div class="return-line">'+back+reminder+'</div>'+heading+'<div class="who">'+personLabel(a.person)+'<div class="who-actions"><div class="due">'+deadline+'</div>'+attempts+'</div></div>';

  const start=normal;
  const notices=programNotice(a);
  return `${start}${related}${historyCards(a,done,required.length)}
    ${notices}
    ${credit&&last?.status==='failed'&&credit.date&&last.date?`<p class="preserved">${icon('info')}Зачёт от ${dateLabel(credit.date)} сохранён. Повторное прохождение ${dateLabel(last.date)} завершилось без зачёта.</p>`:''}
    <div class="materials-heading"><h2>${a.program?'Состав программы':'Материалы курса'}</h2><span>${last?'Прохождение от '+dateLabel(last.date):'Прохождение не начато'}</span></div>
    <div class="tabs material-tabs">${button('show:all',(a.program?'Все курсы':'Все материалы')+` <span>${materials.length}</span>`,!state.attention?'active':'',`aria-pressed="${!state.attention}"`)}
    ${button('show:attention',`Требуют внимания <span>${attention.length}</span>`,state.attention?'active':'',`aria-pressed="${state.attention}"`)}</div>
    ${visible.length?`<div class="materials${a.program?' program-courses':''}"><div class="material-grid material-thead"><span>Название и тип</span><span>Статус</span><span>Последний результат</span><span>${changedRules(a)?'Лучший сопоставимый':'Лучший за всё время'}</span><span>Попытки</span></div>${materialList}</div>`:
      empty('Всё в порядке',a.program?'Курсов, требующих внимания, нет.':'Материалов, требующих внимания, нет.','show:all','Показать все')}
    <p class="footnote">Прогресс учитывает завершённые обязательные ${a.program?'курсы':'материалы'}. ${changedRules(a)?'Лучший балл выбран среди попыток с одинаковыми правилами оценки. В истории сохранены баллы по обеим шкалам.':a.attempts.length>1?'Лучший балл и число попыток теста показаны за всё время.':'При одной попытке лучший балл отдельно не повторяется.'}</p>`;
}

function programNotice(a){
  // A match by title or user alone is not evidence of a separate assignment.
  return a.program?a.course.parts.map(part=>{
    const ref=a.separateAssignments?.[part.id];
    if(!ref||ref.length!==1)return '';
    const linked=byId(ref[0]);
    if(!linked||linked===a||linked.person.id!==a.person.id||linked.course.id!==part.id||
       linked.parent||linked.program||linked.archived||linked.readable!==true||!accountable(linked))return '';
    return `<p class="preserved standalone">${icon('info')}<span>У сотрудника два назначения курса «${esc(part.name)}» — в программе и отдельно. ${button('detail:'+linked.id,'Открыть отдельное назначение','link')}</span></p>`;
  }).join(''):'';
}
