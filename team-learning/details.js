'use strict';
function scorecard(name,value,description,tone=''){
  return `<div class="scorecard"><small>${name}</small><div class="score ${tone}">${value}</div><span>${description}</span></div>`;
}
function historyCards(a,done,total){
  const {credit,last,best}=result(a);
  const repeated=a.attempts.length>1;
  const cards=[];
  const lastStatus=last?.status==='failed'?'Без зачёта':last?.status==='done'?'Зачтено':statusLabels[a.status];
  if(repeated)cards.push(scorecard('Зачтённый результат',scoreText(credit.score),`${dateLabel(credit.date)} · Зачтено`,'positive'));
  if(last?.status==='started'){
    cards.push(scorecard('Последнее прохождение','В процессе',dateLabel(last.date)+' · Зачёта пока нет'));
  }else if(last){
    cards.push(scorecard(credit&&!repeated?'Зачтённый результат':'Последнее прохождение',
      last.score==null?lastStatus:scoreText(last.score),[dateLabel(last.date),last.score!==null?lastStatus:''].filter(Boolean).join(' · '),
      last.status==='failed'?'expired':last.status==='done'?'positive':''));
  }else cards.push(scorecard('Статус',statusLabels[a.status],'Попыток пока нет'));
  if(repeated&&best)cards.push(scorecard('Лучший результат',scoreText(best.score),dateLabel(best.date)+' · За всё время'));
  cards.push(scorecard(a.program?'Прогресс по курсам':'Прогресс по материалам',`${done} из ${total}`,`<span class="meter"><span style="width:${100*done/total}%"></span></span>`));
  return `<section class="scores ${repeated?'repeated':''}" aria-label="Результаты прохождения">${cards.join('')}</section>`;
}
function materialRow(m,index,a){
  const tone=m.bad?'red':m.done?'green':m.status==='В работе'?'blue':'gray';
  const symbols={'Видео':'ds-play','Файл':'attachment','Тест':'task','Задание':'task','SCORM':'sg-blocks','Анонимный опрос':'task','Курс':'book-outlined'};
  const details=[
    m.time?`Время изучения · ${m.time}`:'',
    m.date?`Последняя активность · ${dateLabel(m.date)}`:'',
    m.date&&m.done?`Завершено · ${dateLabel(m.date)}`:'',
    m.type==='Задание'&&m.count?`Попыток за это прохождение · ${m.count}`:'',
    m.note||''
  ].filter(Boolean);
  const open=state.material===index;
  const showBest=m.best&&m.count>1;
  const latest=m.score==='—'?'—':m.score;
  const attempts=m.count==null?'—':m.count;
  const name=`<span class="material-name">${icon(symbols[m.type]||'book-outlined')}<span><b>${m.name}</b><small>${m.type}${m.optional?' · По желанию':''}</small></span></span>`;
  return `<article class="material-item ${m.bad?'problem':''}">
    <div class="material-grid">
      ${details.length?button('material:'+index,name,'material-toggle',`aria-expanded="${open}"`):name}
      <div class="status-block">${tag(tone,m.status)}${m.reason?`<small>${m.reason}</small>`:''}</div>
      <div class="last-score"><small>Последний результат</small><span class="${m.bad?'expired':''}">${latest}</span>${m.bad&&m.date?`<span class="sub">${dateLabel(m.date)}</span>`:''}</div>
      <div class="best-score ${!showBest?'desktop-only':''}"><small>Лучший за всё время</small>${showBest?`<b>${m.best}</b><span class="sub">${dateLabel(m.dateOfBest)}</span>`:'—'}</div>
      <div class="tries ${!m.count?'desktop-only':''}"><small>Попытки</small>${attempts}</div>
      ${details.length?button('material:'+index,chevron,'iconbtn fold '+(open?'up':''),named((open?'Скрыть сведения · ':'Сведения · ')+m.name)+` aria-expanded="${open}"`):''}
    </div>
    ${open?`<div class="extra">${details.map(s=>`<span>${s}</span>`).join('')}</div>`:''}</article>`;
}
function detailView(){
  const a=assignments.find(item=>item.id===state.detail);
  const back=button('back',icon('sg-arrow-left')+'Обучение команды','back link');
  if(!a)return back+empty('Нет доступа к назначению','Проверьте, что сотрудник входит в вашу команду.','back','К списку');
  const {last,credit}=result(a);
  const materials=courseItems(a);
  const required=materials.filter(m=>!m.optional);
  const done=required.filter(m=>m.done).length;
  const attention=materials.filter(m=>m.bad||(!m.optional&&!m.done&&accountable(a)));
  const visible=state.attention?attention:materials;
  const groups=[...new Set(visible.map(m=>m.section))];
  const deadline=a.due?(isLate(a)?tag('red',`Просрочено · ${dateLabel(a.due)}, 18:00`):`Срок до ${dateLabel(a.due)}, 18:00`):'Без срока';
  const materialList=groups.map(title=>`<section class="material-group"><h3>${title}</h3>${visible.filter(m=>m.section===title).map(m=>materialRow(m,materials.indexOf(m),a)).join('')}</section>`).join('');
  return `<div class="return-line">${back}${eligible(a)?button('nudge',icon('bell-outlined')+'Напомнить','btn'):''}</div>
    <div class="detail-title"><h1 tabindex="-1">${a.course.name}</h1>${tag('gray',a.course.type)}</div>
    <div class="who">${personLabel(a.person)}<div class="who-actions"><div class="due">${deadline}</div>${a.attempts.length&&!a.program?button('history',icon('kit-clock-rewind-outlined')+'История прохождений · '+a.attempts.length,'btn history-open','aria-haspopup="dialog"'):''}</div></div>
    ${historyCards(a,done,required.length)}
    ${credit&&last!==credit?`<p class="preserved">${icon('info')}Зачёт от ${dateLabel(credit.date)} сохранён. Повторное прохождение ${dateLabel(last.date)} завершилось без зачёта.</p>`:''}
    <div class="materials-heading"><h2>${a.program?'Состав программы':'Материалы курса'}</h2><span>${last?'Прохождение от '+dateLabel(last.date):'Прохождение не начато'}</span></div>
    <div class="tabs material-tabs">${button('show:all',(a.program?'Все курсы':'Все материалы')+` <span>${materials.length}</span>`,!state.attention?'active':'',`aria-pressed="${!state.attention}"`)}
    ${button('show:attention',`Требуют внимания <span>${attention.length}</span>`,state.attention?'active':'',`aria-pressed="${state.attention}"`)}</div>
    ${visible.length?`<div class="materials"><div class="material-grid material-thead"><span>Название и тип</span><span>Статус</span><span>Последний результат</span><span>Лучший за всё время</span><span>Попытки</span></div>${materialList}</div>`:
      empty('Всё в порядке','Материалов, требующих внимания, нет.','show:all','Показать все')}
    <p class="footnote">Прогресс учитывает завершённые обязательные ${a.program?'курсы':'материалы'}. ${a.attempts.length>1?'Лучший балл и число попыток теста показаны за всё время.':'При одной попытке лучший балл отдельно не повторяется.'}</p>`;
}
