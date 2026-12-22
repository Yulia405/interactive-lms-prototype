'use strict';
const v6 = new URLSearchParams(location.search);
const canRemind = !v6.has('noRemind');
const canAward = !v6.has('noAward');
const canPick = () => canRemind || canAward || (mayAssign && preset!=='first-read');
let panel = !!v6.get('signal') || ['applied','structure','failed','filters','empty','tree','dept','dates','calendar','range-error','reminder','partial','retried','calendar-end','period','dates-empty','sales','sales-status','applied-period','dept-closed'].includes(v6.get('state'))||v6.has('pick');
const titleForDate = iso => dateLabel(iso)+' '+iso.slice(0,4);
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
function vPagedList(groups,renderList=list){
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
  return renderList(groups,groups.slice(start,start+vPageSize))+vPagination(count);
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
    deskActions.itemCheck(a,person)+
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

// All breakpoints use the same permission checks, selection model and transitions.
function selectionActions(){
  const acts=[],staff=selectedPeople();
  if(canRemind)acts.push(['remind','bell-outlined','Напомнить',reminders().length?'':'Нет активных курсов для напоминания']);
  if(staff&&mayAssign&&preset!=='first-read')acts.push(['assign','sg-plus','Назначить курс']);
  if(staff&&canAward)acts.push(['award','sg-trophy','Выдать награду',state.pickAll?'Чтобы выдать награду, выберите сотрудников по отдельности':'']);
  return acts;
}
function selectionButton([action,symbol,label,why],inMenu=false){
  const help=why?'aria-disabled="true" data-reason="'+esc(why)+'"':'aria-haspopup="dialog"';
  const content=inMenu?'<span>'+label+(why?'<small>'+esc(why)+'</small>':'')+'</span>':label;
  return button(action,icon(symbol)+content,inMenu?'option action-option':'bar-act',help);
}
function selectionMenu(el){
  const actions=selectionActions();
  if(!state.selected.length||!isSmall()||actions.length<2)return;
  modal(selectedPeople()?peopleText(state.selected.length):taskText(state.selected.length),actions.map(a=>selectionButton(a,true)).join(''),'','action-menu',el);
}
function vBar(){
  const count=state.selected.length;
  const acts=count&&!state.detail?selectionActions():[];
  const label=selectedPeople()?peopleText(count):taskText(count);
  const menu=isSmall()&&acts.length>1;
  const commands=menu?button('actions','Действие'+chevron,'bar-act action-trigger','aria-haspopup="dialog"'):acts.map(a=>selectionButton(a)).join('');
  const total='<b class="bulk-count">'+label+'</b>';
  const clear=button('unselect',closeIcon,'iconbtn',named('Снять выделение'));
  const root=$('#bar');
  root.innerHTML=acts.length?'<section class="bulk" aria-label="Действия с выбранными">'+total+commands+clear+'</section>':'';
  document.body.classList.toggle('has-selection',!!acts.length);
  sizeSelection();
}
function sizeSelection(){
  const bar=$('#bar'),bottom=bar.firstChild?Math.ceil(innerHeight-bar.getBoundingClientRect().top):0;
  document.documentElement.style.setProperty('--bar-height',Math.max(0,bottom)+'px');
}
