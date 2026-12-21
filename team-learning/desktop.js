'use strict';
const v6 = new URLSearchParams(location.search);
const canRemind = !v6.has('noRemind');
const canAward = !v6.has('noAward');
const canPick = () => canRemind || canAward || (mayAssign && preset!=='first-read');
let panel = !!v6.get('signal') || ['applied','structure','failed','filters','empty','tree','dept','dates','calendar','range-error','reminder','partial','retried','calendar-end','period','dates-empty','sales','sales-status','applied-period','dept-closed'].includes(v6.get('state'))||v6.has('pick');
const titleForDate = iso => dateLabel(iso)+' '+iso.slice(0,4);
function vToolbar(){
  const active = ['period','team','dept','status','kind','source'].filter(k=>state.filters[k]).map(k=>[k,state.filters[k]]);
  if(!state.filters.period)active.unshift(['period','За всё время']);
  if(state.signal)active.push(['signal',signals[state.signal]]);
  const changed=active.filter(([k,v])=>v!==month).length;
  const trigger=(k,v)=>{
    const defaultPeriod=k==='period'&&v===month;
    return '<div class="filter-trigger '+(defaultPeriod?'':'applied')+'">'+
      button('filter:'+k,'<span>'+esc(v)+'</span>','value-trigger',named(filterNames[k]+' · '+v)+' aria-haspopup="dialog"')+
      (defaultPeriod?button('filter:period',chevron,'end-trigger',named('Выбрать период')):button('clear:'+k,closeIcon,'end-trigger',named('Убрать условие «'+filterNames[k]+'»')))+'</div>';
  };
  const context=state.structure?'<div class="inherited">'+icon('sg-blocks')+'<div><small>Отбор из «Структуры»</small><b>Продажи · '+peopleText(people.filter(p=>p.dept==='Продажи').length)+'</b></div>'+button('structure','Изменить','link')+'</div>':'';
  return context+'<div class="toolbar">'+
    button('sort',icon('arrow-up-down-outlined')+sortNames[state.sort]+chevron,'btn sort',named('Сортировка · '+sortNames[state.sort]))+
    '<div class="filter-trigger main-filter '+(panel?'focused':'')+'">'+
      button('panel',icon('adjustments-outlined')+'Фильтры'+(changed?'<span class="filter-value">'+changed+'</span>':''),'filters-btn value-trigger','aria-expanded="'+panel+'"')+
      (!panel&&changed?button('reset',closeIcon,'end-trigger',named('Сбросить фильтры')):'')+'</div>'+
    (!panel?button('filter:period',icon('calendar-outlined')+esc(state.filters.period||'За всё время')+chevron,'btn sort',named('Дата назначения')):'')+
    '<div class="fill"></div>'+searchField()+button('columns',icon('columns')+'Столбцы','btn columns',named('Настроить столбцы'))+'</div>'+
    (panel?'<div class="filter-row">'+active.map(([k,v])=>trigger(k,v)).join('')+button('filter:all',icon('sg-plus')+'Фильтр','link add-filter','aria-haspopup="dialog"')+(changed?button('reset','Сбросить','link clear-all'):'')+'</div>':'');
}
function vFilterOptions(el){
  const values={...state.filters,signal:signals[state.signal]||''};
  const keys=Object.keys(filterNames).sort((a,b)=>Number(!!values[b])-Number(!!values[a]));
  const item=k=>button('filter:'+k,'<span>'+filterNames[k]+(values[k]?' · '+esc(values[k]):'')+'</span>'+chevron,'option condition'+(values[k]?' active':''),'aria-haspopup="dialog"');
  modal('Добавить фильтр',optionsSearch()+keys.map(item).join('')+emptyOption+'<p class="hint">Показатель и поиск уточняют список. Остальные условия меняют и сводку.</p>','','filter-menu',el);
}
function vOverview(t){
  const title='<div class="dist-heading"><div><b>Распределение назначений</b><span>'+t.total+'</span>'+button('rules',icon('info'),'iconbtn',named('Как считаются показатели'))+'</div>'+button('trend',icon('kit-clock-rewind-outlined')+'Динамика','link')+'</div>';
  return overview(t,title);
}
function vListTools(groups){
  const peopleMode=state.tab==='people';
  const otherCount=grouped(filtered(),!peopleMode,'').length;
  return '<div class="list-tools"><div class="tabs" aria-label="Представление списка">'+tab('Сотрудники','people',peopleMode?groups.length:otherCount)+tab('Контент','content',peopleMode?otherCount:groups.length)+'</div></div>';
}
function vEmpty(kind){
  const content={
    error:['error.svg','Не удалось получить данные','Обновите страницу или повторите попытку позже','retry',icon('refresh')+'Обновить'],
    empty:['empty-filter.svg','Ничего не нашлось','Попробуйте изменить параметры или сбросить фильтры','reset','Сбросить'],
    access:['access.png','Ограничения доступа','У вас нет доступа к этому назначению']
  }[kind];
  const [img,title,hint,act,label]=content;
  return '<section class="empty-state '+kind+'"><div class="illustration"><img src="assets/'+img+'" alt=""></div><h2>'+title+'</h2><p>'+hint+'</p>'+(act?button(act,label,'btn primary'):'')+'</section>';
}
function vLoading(){
  const block='<div class="skeleton"></div>';
  return '<section class="loading" aria-busy="true" aria-label="Загружаем данные команды"><div class="metrics">'+block.repeat(4)+'</div>'+block+vToolbar()+
    '<div class="list-tools"><div class="tabs" aria-label="Представление списка">'+tab('Сотрудники','people',null)+tab('Контент','content',null)+'</div></div><div class="table employees" style="--sizes:1.55fr 88px 78px 72px 100px 135px"><div class="thead grid"><span>Сотрудник</span>'+columnDefs().map(c=>'<span>'+c[1]+'</span>').join('')+'</div>'+
    ('<div class="row grid">'+block.repeat(7)+'</div>').repeat(10)+'</div></section>';
}
const vPageSize=20;
function vPagination(count){
  if(count<=1)return '';
  const current=state.page;
  const arrow=(step,label)=>button('page:'+(current+step),chevron,'page-item '+(step<0?'prev':'next'),named(label));
  const numbers=Array.from({length:count},(_,i)=>{
    const n=i+1;
    return button('page:'+n,n,'page-item','aria-label="Страница '+n+'"'+(n===current?' aria-current="page"':''));
  }).join('');
  return '<nav class="pagination" aria-label="Страницы списка">'+
    (current>1?arrow(-1,'Назад'):'')+numbers+
    (current<count?arrow(1,'Далее'):'')+'</nav>';
}
function vPagedList(groups){
  // Группировка, сортировка, счётчики и «Выбрать всех» относятся ко всей выборке.
  const count=Math.ceil(groups.length/vPageSize);
  const opened=state.open===null?-1:groups.findIndex(g=>g.info.id===state.open);
  if(opened>=0)state.page=Math.floor(opened/vPageSize)+1;
  else state.open=null;
  state.page=Number.isSafeInteger(state.page)?Math.max(1,Math.min(state.page,count)):1;
  const url=new URL(location.href);
  const put=(key,value)=>value==null?url.searchParams.delete(key):url.searchParams.set(key,value);
  put('page',state.page>1?state.page:null);
  put('open',state.open);
  put('tab',state.tab==='content'?state.tab:null);
  if(url.href!==location.href){
    try {history.replaceState(history.state,'',url)}
    catch(error){
      // При открытии HTML с диска некоторые браузеры запрещают менять query.
      if(url.protocol!=='file:'||error.name!=='SecurityError')throw error;
    }
  }
  if(!count)return vEmpty('empty');
  const start=(state.page-1)*vPageSize;
  return list(groups,groups.slice(start,start+vPageSize))+vPagination(count);
}
function vDashboard(){
  const all=filtered(), groups=grouped(all);
  const title=navigation()+'<h1 class="sr" tabindex="-1">Обучение команды</h1>';
  if(state.mode==='loading')return title+vLoading();
  const content=state.tab==='content'&&groups.some(g=>g.info.type==='Программа')?'<div class="content-note">'+icon('info')+'<span>Курсы программы показаны в её составе. Отдельно видны только самостоятельные назначения.</span></div>':'';
  const result=state.mode==='error'?vEmpty('error'):vListTools(groups)+content+vPagedList(groups);
  return title+vOverview(summary(all))+vToolbar()+'<section id="results">'+result+'</section>';
}
function vItem(a,person){
  const {shown,credit}=result(a);
  const tone=credit?'green':a.status==='started'?'blue':a.status==='failed'?'neutral':'gray';
  const score=shown?.score!=null?points(shown):credit?'Зачёт '+dateLabel(credit.date):a.status==='started'?'Нет данных':'—';
  const caption=a.related?(a===recent?'Новое · ':'Прошлое · '):'';
  return '<div class="nested-row" data-id="'+a.id+'"><div class="inner-name">'+
    (!person&&canRemind?(eligible(a)?check('a'+a.id,'Напомнить · '+a.person.name,state.selected.includes('a'+a.id)):'<span class="check-space"></span>'):'')+
    button('detail:'+a.id,person?courseLabel(a.course):personLabel(a.person),'row-link')+'</div>'+
    '<span>'+caption+dateLabel(a.assigned)+'</span><span>'+tag(tone,credit?'Зачтено':statusLabels[a.status])+'</span>'+
    '<span>'+expiry(a)+'</span><span>'+score+'</span>'+button('detail:'+a.id,'Подробнее','link detail-link',named('Подробнее · '+(person?a.course.name:a.person.name)))+'</div>';
}
function vNested(g,person){
  if(!g.rows.length)return '';
  return '<div class="nested-head"><span>'+(person?'Обучение':'Сотрудник')+'</span><span>Назначено</span><span>Статус</span><span>Дедлайн</span><span>Результат</span><span></span></div>'+g.rows.map(a=>vItem(a,person)).join('');
}
function vDeadline(a){
  if(!a.due)return 'Без срока';
  if(!isActive(a))return 'Дедлайн '+titleForDate(a.due);
  const left=Math.round((Date.parse(a.due+'T00:00:00+03:00')-firstDay)/86400000);
  return '<span class="'+(isLate(a)?'expired':left<3?'warning':'')+'">Дедлайн '+titleForDate(a.due)+' ('+(left===0?'сегодня':String(left).replace('-','−')+' дн.')+')</span>';
}
function vBar(){
  const n=state.selected.length;
  const isPeople=selectedPeople(),allow=reminders().length>0;
  const all=isPeople&&n>1&&n===grouped(filtered()).length;
  const tools=[
   canRemind?button('remind',icon('bell-outlined')+'Напомнить','bar-act',allow?'':'disabled title="Нет активных курсов"'):'',
   isPeople&&mayAssign&&preset!=='first-read'?button('assign',icon('sg-plus')+'Назначить курс','bar-act'):'',
   isPeople&&canAward?button('award',icon('sg-trophy')+'Выдать награду','bar-act',all?'disabled title="Выберите отдельных сотрудников"':''):''
  ].join('');
  $('#bar').innerHTML=n&&!state.detail&&tools?'<section class="bulk" aria-label="Действия с выбранными"><b>Выбрано: '+n+'</b>'+tools+button('unselect',closeIcon,'iconbtn',named('Снять выделение'))+'</section>':'';
  document.body.classList.toggle('has-selection',!!$('#bar').firstChild);
  document.body.style.setProperty('--bar-height',$('#bar').offsetHeight+'px');
}
