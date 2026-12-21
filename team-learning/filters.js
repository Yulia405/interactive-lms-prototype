'use strict';
// Ключи и подписи разделены. В демонстрации у каждого сотрудника один департамент.
const departments = [
  {id:'company',label:'Группа компаний',children:[
    {id:'commerce',label:'Коммерческий блок',children:[
      {id:'sales',label:'Продажи'}, {id:'retail',label:'Розничная сеть'}, {id:'service',label:'Клиентский сервис'}
    ]},
    {id:'education',label:'Обучение'}
  ]},
  {id:'none',label:'Без подразделения'}
];
const withChildren = n=>[n,...(n.children||[]).flatMap(withChildren)];
const allDepartments=departments.flatMap(withChildren);
const isCompactFilter=()=>innerWidth<1200;
let pendingDepartments,expandedDepartments;
function openDepartments(el,demo=false){
  pendingDepartments=new Set(demo?['Продажи']:state.departments);
  expandedDepartments=new Set(['company','commerce']);
  const search='<div class="search">'+icon('magnifier-outlined')+'<input id="dep-query" type="search" placeholder="Поиск" aria-label="Поиск по подразделениям"></div>';
  modal('Подразделения',search+'<div id="department-list" role="group" aria-label="Подразделения"></div><p class="muted dep-tip">Дочерние подразделения выбираются отдельно от родительского</p>',
    button('dep-reset','Сбросить','link dep-reset')+button('close','Отменить','dep-cancel')+button('dep-submit','Выбрать','btn primary'),
    'dep-dialog',el);
  $('.dep-dialog .modal-head').insertAdjacentHTML('afterbegin',button('filter:all',icon('chevron-down-outlined'),'iconbtn dep-back',named('К фильтрам')));
  $('#dep-query').addEventListener('input',renderTree);
  renderTree();
}
function renderTree(){
  const q=$('#dep-query').value.toLocaleLowerCase('ru').trim();
  const matches=d=>d.label.toLocaleLowerCase('ru').includes(q);
  const row=(d,level=0,displayAll=false)=>{
    if(!displayAll&&q&&!withChildren(d).some(matches))return '';
    const unfolded=expandedDepartments.has(d.id)||!!q;
    const toggle=d.children?button('branch:'+d.id,chevron,'dep-arrow','aria-label="'+(unfolded?'Свернуть ':'Раскрыть ')+esc(d.label)+'" aria-expanded="'+unfolded+'"'+(q?' disabled':'')):'<span class="dep-stub"></span>';
    return '<div class="dep-row" style="--level:'+level+'">'+toggle+'<label><input type="checkbox" data-dept="'+d.id+'"><span>'+esc(d.label)+'</span></label>'+(d.children&&!isCompactFilter()?button('branch-all:'+d.id,'Выбрать все','link choose-all'):'')+'</div>'+
      (d.children&&unfolded?d.children.map(dep=>row(dep,level+1,displayAll||matches(d))).join(''):'');
  };
  $('#department-list').innerHTML=departments.map(d=>row(d)).join('')||'<p class="muted" role="status">Ничего не найдено</p>';
  updateTree();
}
function updateTree(){
  for(const input of dialog.querySelectorAll('[data-dept]')){
    const d=allDepartments.find(x=>x.id===input.dataset.dept);
    if(isCompactFilter()){
      const branch=withChildren(d);
      const count=branch.filter(n=>pendingDepartments.has(n.label)).length;
      input.checked=count===branch.length;
      input.indeterminate=count>0 && count<branch.length;
    }else{
      input.checked=pendingDepartments.has(d.label);
      input.indeterminate=false;
    }
    const all=input.closest('.dep-row').querySelector('.choose-all');
    if(all)all.textContent=withChildren(d).every(x=>pendingDepartments.has(x.label))?'Снять все':'Выбрать все';
    input.setAttribute('aria-checked',input.indeterminate?'mixed':String(input.checked));
  }
  const count=pendingDepartments.size;
  $('.dep-reset').hidden=!count;
  $('.dep-dialog [data-action="dep-submit"]').innerHTML=(isCompactFilter()?'Применить':'Выбрать')+(count?' <span>'+count+'</span>':'');
}
dialog.addEventListener('change',e=>{
  if(!e.target.dataset.dept)return;
  const item=allDepartments.find(d=>d.id===e.target.dataset.dept);
  if(isCompactFilter()){
  const branch=withChildren(item);
  const clear=branch.some(n=>pendingDepartments.has(n.label));
  for(const node of branch)clear?pendingDepartments.delete(node.label):pendingDepartments.add(node.label);
  for(const root of allDepartments.filter(n=>n.children).reverse()){
    if(!root.children.every(d=>pendingDepartments.has(d.label)))pendingDepartments.delete(root.label);
  }
  }else if(e.target.checked)pendingDepartments.add(item.label);
  else pendingDepartments.delete(item.label);
  updateTree();
});
dialog.addEventListener('click',e=>{
  const [action,value]=(e.target.closest('button')?.dataset.action||'').split(':');
  if(action==='branch-all'){
    const branch=withChildren(allDepartments.find(d=>d.id===value));
    const erase=branch.every(n=>pendingDepartments.has(n.label));
    for(const n of branch)erase?pendingDepartments.delete(n.label):pendingDepartments.add(n.label);
    expandedDepartments.add(value);renderTree();$(actionSel('branch-all:'+value))?.focus();
  }
  if(action==='branch'){
    if(expandedDepartments.has(value))expandedDepartments.delete(value);
    else expandedDepartments.add(value);
    renderTree();
    $(actionSel('branch:'+value))?.focus({preventScroll:true});
  }
  if(action==='dep-reset'){pendingDepartments.clear();$('#dep-query').value='';renderTree();$('#dep-query').focus()}
  if(action==='dep-submit'){
    state.departments=allDepartments.filter(n=>pendingDepartments.has(n.label)).map(n=>n.label);
    const total=state.departments.length;
    selectFilter('dept',total?state.departments[0]+(total>1?' +'+(total-1):''):'');
    if(innerWidth<=1024)filtersPanel();else closeModal();
  }
  if(action==='calendar')showCalendar(Number(value));
});

const dateDialog=$('#calendar');
const formatLocal=iso=>iso?iso.split('-').reverse().join('.'):'';
const rangeLabel=r=>!r?'':r[0]&&r[1]?r.map(formatLocal).join(' — '):r[0]?'с '+formatLocal(r[0]):r[1]?'по '+formatLocal(r[1]):'';
const twoDigits=n=>String(n).padStart(2,'0');
function readLocal(value){
  const v=value.trim();
  if(!v)return '';
  const parts=v.match(/^(\d\d)\.(\d\d)\.(\d{4})$/);
  if(!parts)return null;
  const [_,d,m,y]=parts;
  const check=new Date(Date.UTC(+y,+m-1,+d));
  return check.getUTCFullYear()===+y&&check.getUTCMonth()===+m-1&&check.getUTCDate()===+d?[y,m,d].join('-'):null;
}
const rangeInputs=()=>[$('#since'),$('#until')];
const dateValues=()=>rangeInputs().map(input=>readLocal(input.value));
function customRange(el,example=false){
  const vals=example?[day(1),day(13)]:state.range||['',''];
  const fields=['Начало периода','Конец периода'].map((name,i)=>
    '<div class="date-field"><input type="text" inputmode="numeric" id="'+(i?'until':'since')+'" aria-label="'+name+'" autocomplete="off" placeholder="ДД.ММ.ГГГГ" maxlength="10" value="'+formatLocal(vals[i])+'">'+
    button('calendar:'+i,icon('calendar-outlined'),'iconbtn',named('Календарь · '+name.toLowerCase())+' aria-haspopup="dialog"')+'</div>');
  modal('Дата назначения','<div class="period-body"><p class="muted">Укажите диапазон</p><div class="sg-range">'+fields.join('<span aria-hidden="true">–</span>')+'</div><p role="alert" class="expired" id="datesError"></p>'+
    button('setRange','Применить','btn primary')+'</div>','',isCompactFilter()?'date-entry':'date-entry pop',el);
  $('.date-entry .modal-head').insertAdjacentHTML('afterbegin',button('filter:period',icon('chevron-down-outlined'),'iconbtn dep-back',named('К периодам')));
  for(const [i,input] of rangeInputs().entries()){
    input.addEventListener('keydown',e=>{if(e.key==='Enter')saveRange();if(e.key==='ArrowDown'&&e.altKey)showCalendar(i)});
    input.addEventListener('input',e=>{
      if(e.inputType!=='deleteContentBackward'&&/^\d+$/.test(input.value)&&input.value.length>=3){
        input.value=input.value.replace(/^(\d{2})(\d{1,2})(\d*)$/,'$1.$2.$3').replace(/\.$/,'');
      }
      if(e.inputType==='insertText'&&input.selectionStart===input.value.length){
        const digits=input.value.replace(/\D/g,'').slice(0,8);
        input.value=[digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('.');
      }
      $('#datesError').textContent='';input.removeAttribute('aria-invalid');
    });
  }
}
function saveRange(){
  const [a,b]=dateValues();
  const fail=(i,message)=>{
    $('#datesError').textContent=message;
    rangeInputs()[i].setAttribute('aria-invalid','true');
    rangeInputs()[i].focus();
  };
  if(a===null||b===null)return fail(a===null?0:1,'Введите существующую дату в формате ДД.ММ.ГГГГ.');
  if(a&&b&&a>b)return fail(b?1:0,a&&b?'Дата окончания раньше даты начала.':a?'Укажите дату окончания.':'Укажите дату начала.');
  state.range=a||b?[a,b]:null;
  modalFilter('period',rangeLabel(state.range));
}
const monthsRu=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const weekdayRow='<div class="weekdays" aria-hidden="true">'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>'<span>'+d+'</span>').join('')+'</div>';
let currentMonth,chosen,firstPick,fieldIndex;
const toMonth=iso=>Number(iso.slice(0,4))*12+Number(iso.slice(5,7))-1;
function showCalendar(index){
  fieldIndex=index;
  chosen=dateValues().map(d=>d||'');
  firstPick=null;
  currentMonth=toMonth(chosen[index]||chosen[1-index]||day(13));
  if(!isCompactFilter()&&index&&chosen[0]&&toMonth(chosen[0])===currentMonth-1)currentMonth--;
  drawCalendar();
  dateDialog.showModal();
  positionCalendar();
  dateDialog.focus({preventScroll:true});
}
function positionCalendar(){
  if(!dateDialog.open)return;
  if(isCompactFilter()){
    dateDialog.style.removeProperty('left');dateDialog.style.removeProperty('top');
    const active=$('#calendar .month[data-month="'+currentMonth+'"]');
    if(active)$('#cal-scroll').scrollTop=active.offsetTop;
    return;
  }
  const r=(dialog.classList.contains('desk-schedule')?rangeInputs()[fieldIndex].parentElement:$('.sg-range')).getBoundingClientRect();
  const h=dateDialog.offsetHeight;
  const y=r.bottom+h<innerHeight-8?r.bottom+4:r.top-h>8?r.top-h-4:Math.max(8,innerHeight-h-8);
  dateDialog.style.left=Math.max(8,Math.min(innerWidth-dateDialog.offsetWidth-8,r.left))+'px';
  dateDialog.style.top=y+'px';
}
function monthPanel(month,idx,compact){
  const y=Math.floor(month/12),m=month%12;
  const offset=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7;
  const end=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  const head=monthsRu[m]+' '+y;
  const direction=idx===0?'previous':'next';
  const arrow=compact?'':button(direction,chevron,'iconbtn '+direction,named(idx?'Следующий месяц':'Предыдущий месяц'));
  let days='';
  for(let n=1;n<=end;n++){
    const iso=y+'-'+twoDigits(m+1)+'-'+twoDigits(n);
    const weekend=(offset+n-1)%7>=5;
    const label=new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeZone:'UTC'}).format(new Date(iso));
    days+='<button type="button" class="day'+(weekend?' weekend':'')+(iso===day(13)?' today':'')+'" data-iso="'+iso+'" aria-label="'+label+'"'+(n===1?' style="grid-column:'+(offset+1)+'"':'')+'><span>'+n+'</span></button>';
  }
  return '<section class="month" data-month="'+month+'" aria-label="'+head+'"><div class="month-title">'+arrow+head+'</div>'+(compact?'':weekdayRow)+'<div class="dates">'+days+'</div></section>';
}
function paintCalendar(hover=''){
  let [from,to]=chosen;
  if(firstPick&&hover)[from,to]=[firstPick,hover].sort();
  for(const button of dateDialog.querySelectorAll('[data-iso]')){
    const d=button.dataset.iso;
    const edge=d===from||d===to;
    button.classList.toggle('edge',edge);
    button.classList.toggle('start',d===from);
    button.classList.toggle('end',d===to);
    button.classList.toggle('inside',!!from&&!!to&&from!==to&&from<=d&&d<=to);
    button.setAttribute('aria-pressed',String(chosen.includes(d)));
  }
}
function drawCalendar(){
  const compact=isCompactFilter();
  const start=compact?currentMonth-6:currentMonth;
  const panels=Array.from({length:compact?19:2},(_,i)=>monthPanel(start+i,i,compact)).join('');
  dateDialog.innerHTML=compact?'<div class="calendar-header"><h2>Выберите период</h2>'+button('calendar-close',closeIcon,'iconbtn',named('Закрыть календарь'))+'</div>'+weekdayRow+'<div id="cal-scroll">'+panels+'</div>':panels;
  paintCalendar();
  if(dialog.classList.contains('desk-schedule'))for(const btn of dateDialog.querySelectorAll('[data-iso]'))btn.disabled=btn.dataset.iso<day(13);
  const list=$('#cal-scroll');
  if(list)list.onscroll=()=>{
    if(list.scrollTop<30){
      const h=list.scrollHeight;
      const m=Number(list.firstElementChild.dataset.month);
      list.insertAdjacentHTML('afterbegin',Array.from({length:6},(_,i)=>monthPanel(m-6+i,i,true)).join(''));
      list.scrollTop+=list.scrollHeight-h;
      paintCalendar();
    }else if(list.scrollTop+list.clientHeight>list.scrollHeight-60){
      const m=Number(list.lastElementChild.dataset.month);
      list.insertAdjacentHTML('beforeend',Array.from({length:6},(_,i)=>monthPanel(m+i+1,i,true)).join(''));
      paintCalendar();
    }
  };
}
dateDialog.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn){
    if(e.target===dateDialog){const r=dateDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dateDialog.close()}
    return;
  }
  const action=btn.dataset.action;
  if(action==='calendar-close'){dateDialog.close();return}
  if(action==='previous'||action==='next'){
    currentMonth+=action==='next'?1:-1;drawCalendar();dateDialog.querySelector('.'+action)?.focus({preventScroll:true});return;
  }
  const d=btn.dataset.iso;
  if(!d)return;
  if(dialog.classList.contains('desk-schedule')){
    const field=rangeInputs()[fieldIndex];field.value=formatLocal(d);field.removeAttribute('aria-invalid');$('#datesError').textContent='';dateDialog.close();field.focus({preventScroll:true});return;
  }
  if(!firstPick&&!(fieldIndex===1&&chosen[0]&&!isCompactFilter())){
    firstPick=d;chosen=[d,''];
    if(!isCompactFilter()){ $('#since').value=formatLocal(d);$('#until').value=''; }
    paintCalendar();return;
  }
  chosen=[firstPick||chosen[0],d].sort();
  rangeInputs().forEach((input,i)=>{input.value=formatLocal(chosen[i]);input.removeAttribute('aria-invalid')});
  $('#datesError').textContent='';
  dateDialog.close();
  $(actionSel('setRange')).focus({preventScroll:true});
});
dateDialog.addEventListener('pointerover',e=>{
  const target=e.target.closest('[data-iso]');
  if(firstPick&&target&&e.pointerType==='mouse')paintCalendar(target.dataset.iso);
});
dateDialog.addEventListener('pointerleave',()=>{if(firstPick)paintCalendar()});
window.addEventListener('resize',()=>{
  if(dialog.open&&dialog.classList.contains('date-entry')){
    dialog.classList.toggle('pop',!isCompactFilter());
    dialog.style.removeProperty('left');dialog.style.removeProperty('top');
    if(!isCompactFilter()){
      const target=$(actionSel('filter:period'))?.getBoundingClientRect();
      if(target){dialog.style.left=Math.min(innerWidth-dialog.offsetWidth-12,target.left)+'px';dialog.style.top=Math.max(12,Math.min(innerHeight-dialog.offsetHeight-12,target.bottom+8))+'px'}
    }
  }
  if(dateDialog.open){if(!!$('#cal-scroll')!==isCompactFilter())drawCalendar();positionCalendar()}
  if(dialog.open&&dialog.classList.contains('dep-dialog'))updateTree();
});

