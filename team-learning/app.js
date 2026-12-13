'use strict';
const params=new URLSearchParams(location.search);
const preset=params.get('state');
const initialFilters=()=>({team:'',period:'',status:'',dept:'',kind:'',source:''});
const state={
  tab:params.get('tab')==='content'?'content':'people',filters:initialFilters(),
  signal:Object.hasOwn(signals,params.get('signal'))?params.get('signal'):'',query:preset==='none'?'Бенедиктов':'',open:params.has('open')?Number(params.get('open')):null,
  mode:preset,sort:params.get('signal')==='late'?'late':params.get('signal')==='soon'?'due':'roster',selected:[],detail:null,
  columns:['dept','total','done','active','late','due','passed','avg','rating'],
  attention:false,material:null,range:null
};
if(preset==='empty')state.filters.period='Ноябрь 2026';
if(preset==='selected')state.selected=['p0','p1'];
const selectedPeople=()=>state.selected.some(x=>x.startsWith('p'));
const selectedAssignments=()=>state.selected.some(x=>x.startsWith('a'));
const inPeriod=a=>{
  if(state.range)return a.assigned>=state.range[0]&&a.assigned<=state.range[1];
  if(state.filters.period==='Ноябрь 2026')return a.assigned.startsWith('2026-11');
  if(state.filters.period==='Последние 7 дней')return a.assigned>=day(7)&&a.assigned<=day(13);
  return true;
};
function filtered(){
  const f=state.filters;
  return assignments.filter(a=>{
    if(!inPeriod(a)||f.kind&&f.kind!==a.course.type||f.dept&&f.dept!==a.person.dept)return false;
    if(f.team==='Прямые подчинённые'&&!a.person.direct)return false;
    if(f.team==='В подчинённых командах'&&a.person.direct)return false;
    if(f.team&&people.some(p=>p.name===f.team)&&a.person.name!==f.team)return false;
    if(f.status&&statusLabels[a.status]!==f.status)return false;
    if(f.source==='Обязательное')return a.mandatory;
    if(f.source==='Руководителем')return a.kind==='Мной'||a.kind===f.source;
    return !f.source||a.kind===f.source;
  });
}
function grouped(all){
  const peopleView=state.tab==='people';
  const test={late:isLate,soon:isSoon,done:a=>a.status==='done',fresh:a=>a.status==='fresh'}[state.signal]||(()=>true);
  const groups=new Map();
  for(const a of all){
    const info=peopleView?a.person:a.course;
    if(!test(a)||!info.name.toLowerCase().includes(state.query.toLowerCase().trim()))continue;
    if(!groups.has(info.id))groups.set(info.id,{info,rows:[]});
    groups.get(info.id).rows.push(a);
  }
  const result=Array.from(groups.values());
  const time=g=>g.stats.next?.until||Infinity;
  for(const g of result){
    g.stats=summary(g.rows);
    g.rows.sort((a,b)=>a.person.id-b.person.id||a.course.id-b.course.id);
    if(['due','late','count'].includes(state.sort))g.rows.sort((a,b)=>(isActive(a)&&a.until||Infinity)-(isActive(b)&&b.until||Infinity));
  }
  const compare={
    name:(a,b)=>a.info.name.localeCompare(b.info.name,'ru'),
    due:(a,b)=>time(a)-time(b), late:(a,b)=>Number(!a.stats.late)-Number(!b.stats.late)||time(a)-time(b),
    count:(a,b)=>b.stats.late-a.stats.late||time(a)-time(b),done:(a,b)=>b.stats.done-a.stats.done,
    roster:(a,b)=>a.info.id-b.info.id
  };
  return result.sort(compare[state.sort]);
}
function renderBar(){
  const count=state.selected.length;
  const peopleMode=selectedPeople();
  const allow=reminders().length>0;
  const all=peopleMode&&grouped(filtered()).length===count;
  $('#bar').innerHTML=count&&!state.detail?`<section class="bulk" aria-label="Действия с выбранными">
    <b>Выбрано · ${count}</b>${button('unselect',closeIcon,'iconbtn',named('Снять выделение'))}
    <div class="bulk-buttons">${button('remind','Напомнить','btn primary',allow?'':'disabled title="Нет активных курсов"')}
    ${peopleMode?button('assign','Назначить','btn')+button('award','Выдать награду','btn',all?'disabled title="Выберите отдельных сотрудников"':''):''}</div>
    ${!allow?'<small>Нет активных курсов для напоминания</small>':''}</section>`:'';
  document.body.classList.toggle('has-selection',!!$('#bar').firstChild);
  document.body.style.setProperty('--bar-height',`${$('#bar').offsetHeight}px`);
}
function refresh(focusId){
  $('#main').innerHTML=state.detail?detailView():dashboard();
  document.title=state.detail?'Детали прохождения · Skillaz LMS':'Обучение команды · Skillaz LMS';
  renderBar();
  const bulk=$('[data-choice="all"]');
  if(bulk)bulk.indeterminate=selectedPeople()&&!bulk.checked;
  if(focusId)document.querySelector(focusId)?.focus({preventScroll:true});
}
const actionSel=key=>`[data-action="${CSS.escape(key)}"]`;
function reset(){
  Object.assign(state,{query:'',filters:initialFilters(),range:null,signal:'',sort:'roster',mode:null,open:null,selected:[]});
}
function resetRows(){
  state.open=null;
  state.selected=[];
}
function route(){
  const target=new URLSearchParams(location.hash.slice(1));
  state.detail=target.get('assignment');
  state.material=target.get('item')!==null?Number(target.get('item')):null;
  state.attention=target.get('attention')==='1';
  if($('#modal').open)$('#modal').close();
  refresh();
  const pos=history.state;
  if(state.detail&&target.has('history')&&$(actionSel('history')))openHistory($(actionSel('history')),Number(target.get('history'))||0);
  if(state.detail){
    window.scrollTo(0,0);
    $('#main h1')?.focus({preventScroll:true});
  }else{
    window.scrollTo(0,pos?.scroll||0);
    if(pos?.from)$(pos.from)?.focus({preventScroll:true});
  }
}
function toDetail(id,el){
  const from=`[data-id="${id}"] .${el.classList.contains('row-link')?'row-link':'detail-link'}`;
  history.replaceState({scroll:window.scrollY,from},'',location.href);
  history.pushState({detail:true},'','#assignment='+id);
  route();
}
function toast(message){
  clearTimeout(toast.timer);
  $('#toast').textContent=message;
  toast.timer=setTimeout(()=>$('#toast').textContent='',3500);
}
function selectFilter(key,value){
  if(key==='signal'){
    state.signal=Object.keys(signals).find(id=>signals[id]===value)||'';
    state.sort=state.signal==='late'?'late':state.signal==='soon'?'due':'roster';
  }else state.filters[key]=value;
  if(key==='period'&&!value.includes(' — '))state.range=null;
  if(key==='kind'&&!sources().includes(state.filters.source))state.filters.source='';
  resetRows();
  refresh();
  $('#announce').textContent=taskText(summary(filtered()).total);
}
function modalFilter(key,value){
  selectFilter(key,value);
  if(isSmall())filtersPanel();
  else closeModal();
}
function updateList(){
  const groups=grouped(filtered());
  const replace=document.createElement('template');
  replace.innerHTML=dashboard();
  $('#results').replaceWith(replace.content.querySelector('#results'));
  renderBar();
  $('#announce').textContent=`Результатов · ${groups.length}`;
}
document.addEventListener('input',e=>{
  if(e.target.id==='query'){
    state.query=e.target.value;
    resetRows();
    updateList();
  }
  if(e.target.id==='option-search'){
    const q=e.target.value.trim().toLowerCase();
    const items=Array.from(document.querySelectorAll('.option'));
    for(const x of items)x.hidden=!x.textContent.toLowerCase().includes(q);
    $('#opt-empty').hidden=items.some(x=>!x.hidden);
  }
});
document.addEventListener('change',e=>{
  const input=e.target;
  const id=input.dataset.choice;
  if(!id)return;
  if(id==='all')state.selected=input.checked?grouped(filtered()).map(g=>'p'+g.info.id):[];
  else state.selected=input.checked?[...state.selected,id]:state.selected.filter(x=>x!==id);
  refresh(`[data-choice="${id}"]`);
  const active=document.activeElement;
  if(active?.dataset.choice&&state.selected.length){
    const box=active.closest('.row,.nested-row')||active;
    if(box.getBoundingClientRect().bottom>$('#bar').getBoundingClientRect().top-8){
      box.scrollIntoView({block:'nearest'});
    }
  }
  $('#announce').textContent=`Выбрано · ${state.selected.length}`;
});
document.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(!el){
    const row=e.target.closest('[data-row]');
    if(row&&!e.target.closest('label,input'))row.querySelector('.expand').click();
    if(e.target===$('#modal')){
      const box=e.target.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)closeModal();
    }
    return;
  }
  const key=el.dataset.action;
  if(!key)return;
  const [action,value]=key.split(':');
  switch(action){
    case 'sidebar':
      if(innerWidth>=1200)document.body.classList.toggle('slim');
      else modal('Меню портала',menuItems(),'','filters',el);
      return;
    case 'home':reset();state.tab='people';break;
    case 'section':toast('В прототипе доступно обучение команды');return;
    case 'more':modal('Моя команда',teamSections.map((n,i)=>button(i===1?'close':'section:'+i,n+(i===1?icon('check-outlined'):''),'option')).join(''),'','pop',el);return;
    case 'tab':
      if(value===state.tab)return;
      state.tab=value;state.query='';resetRows();
      if(!sources().includes(state.filters.source))state.filters.source='';
      break;
    case 'filter':openFilter(value,el);return;
    case 'pick':modalFilter(value,el.dataset.value);return;
    case 'range':customRange();return;
    case 'setRange':saveRange();return;
    case 'clear':selectFilter(value,'');if($('#modal').open)filtersPanel();else $(actionSel('filter:all'))?.focus({preventScroll:true});return;
    case 'clearQuery':state.query='';resetRows();break;
    case 'reset':reset();if($('#modal').open)closeModal();break;
    case 'close':closeModal();return;
    case 'history':openHistory(el);return;
    case 'attempt':toggleAttempt(el);return;
    case 'trend':trend(el);return;
    case 'rules':rules(el);return;
    case 'metric':
      state.signal=state.signal===value?'':value;
      state.sort=state.signal==='late'?'late':state.signal==='soon'?'due':'roster';
      resetRows();refresh(actionSel(key));
      $('#announce').textContent=`В списке · ${grouped(filtered()).length}`;
      if(state.signal&&$('.tags').getBoundingClientRect().top<80)$('.tags').scrollIntoView({block:'start'});
      return;
    case 'sort':
      if(!value){sortMenu(el);return}
      state.sort=value;
      if($('#modal').open){closeModal();refresh(actionSel('sort'));return}
      break;
    case 'columns':columnMenu(el);return;
    case 'applyColumns':
      state.columns=state.columns.filter(k=>!columnDefs().some(([id])=>id===k));
      state.columns.push(...Array.from(document.querySelectorAll('[data-col]:checked'),x=>x.dataset.col));
      closeModal();refresh(actionSel('columns'));return;
    case 'open':
      state.open=state.open===Number(value)?null:Number(value);
      if(selectedAssignments())state.selected=[];
      refresh(actionSel(key));
      if(state.open!==null){
        const entry=$(`[data-row="${value}"]`);
        if(entry.getBoundingClientRect().bottom+130>innerHeight)entry.scrollIntoView({block:'start'});
      }
      return;
    case 'detail':toDetail(value,el);return;
    case 'back':
      if(history.state?.detail)history.back();
      else {history.replaceState(null,'',location.pathname);reset();state.tab='people';route()}
      return;
    case 'show':state.attention=value==='attention';state.material=null;break;
    case 'material':state.material=state.material===Number(value)?null:Number(value);break;
    case 'unselect':state.selected=[];break;
    case 'remind':case 'nudge':case 'assign':case 'award':actionModal(action,el);return;
    case 'confirm':confirmAction(value);return;
    case 'retry':
      state.mode='loading';refresh();
      setTimeout(()=>{state.mode=null;refresh('h1')},500);
      return;
    default:return;
  }
  refresh(actionSel(key));
});
window.addEventListener('popstate',route);
window.addEventListener('resize',()=>{document.body.style.setProperty('--bar-height',`${$('#bar').offsetHeight}px`)});
history.scrollRestoration='manual';
shell();
route();
if(preset==='filters')openFilter('all',$('.filters-btn'));
if(preset==='reminder'){
  state.selected=['p0','p1'];refresh();actionModal('remind',$(actionSel('remind')));
}
