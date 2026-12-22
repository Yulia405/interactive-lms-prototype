'use strict';
const params=new URLSearchParams(location.search);
const preset=params.get('state');
const month='Декабрь 2026';
const mayAssign=!params.has('noAssign');
const firstStates=['first','first-read','first-dialog','first-result'];
const initialFilters=()=>({team:'',period:month,status:'',dept:'',kind:'',source:''});
const state={
  page:Number(params.get('page'))||1,
  tab:params.get('tab')==='content'?'content':'people',filters:initialFilters(),
  signal:Object.hasOwn(signals,params.get('signal'))?params.get('signal'):'',query:preset==='none'?'Бенедиктов':'',open:params.has('open')?Number(params.get('open')):null,
  mode:preset,sort:params.get('signal')==='late'?'late':params.get('signal')==='soon'?'due':'roster',selected:[],detail:null,
  columns:['dept','total','done','active','late','due','passed','avg','rating'],
  attention:false,material:null,departments:[],range:null,programCourseId:null,
  structure:['structure','reset'].includes(preset)||params.has('structure')
};
if(preset==='structure'){state.filters.period='Последние 7 дней';state.filters.status=statusLabels.started}
if(firstStates.includes(preset)){state.query=newcomer.name;state.open=newcomer.id;if(preset==='first-dialog'||preset==='first-result'||innerWidth<1200)state.selected=['p24']}
if(preset==='reassigned'){state.open=1;state.query='Илья Миронов'}
if(preset==='demo'&&canPick())state.selected=['p0','p1'];
if(preset==='mixed'){state.tab='content'}
if(preset==='failed')state.filters.status=statusLabels.failed;
if(preset==='empty')state.filters.period='Ноябрь 2026';
if(['selected','assign','award'].includes(preset))state.selected=['p0','p1'];
if(preset==='one')state.selected=['p0'];
if(['one','selected'].includes(preset)){state.signal='late';state.sort='late';panel=true}
if(preset==='branch'){
  state.departments=withChildren(allDepartments.find(d=>d.id==='commerce')).map(n=>n.label);
  state.filters.dept=state.departments[0]+' +'+(state.departments.length-1);panel=true;
}
if(preset==='in-progress'){state.filters.status=statusLabels.started;panel=true}
if(['sales','sales-status'].includes(preset)){state.filters.dept='Продажи';state.departments=['Продажи'];if(preset==='sales-status')state.filters.status=statusLabels.started;panel=true}
if(preset==='applied-period'){state.range=[day(1),day(13)];state.filters.period=rangeLabel(state.range)}
if(preset==='sales-open'){state.open=0;state.departments=['Продажи'];state.filters.dept='Продажи';panel=true}
if(preset==='late-person'){state.selected=['p0']}
if(preset==='open-course'){state.tab='content';state.open=0;if(canRemind)state.selected=['a0-0']}

if(!canPick())state.selected=[];
const selectedPeople=()=>state.selected.some(x=>x.startsWith('p'));
const selectedAssignments=()=>state.selected.some(x=>x.startsWith('a'));
const personMatches=p=>{
  const f=state.filters;
  if(state.structure&&p.dept!=='Продажи')return false;
  if(f.dept&&!state.departments.includes(p.dept))return false;
  if(!f.team)return true;
  if(f.team==='Прямые подчинённые')return p.direct;
  if(f.team==='В подчинённых командах')return !p.direct;
  return f.team===p.name
};
const inPeriod=a=>{
  if(state.range)return (!state.range[0]||a.assigned>=state.range[0])&&(!state.range[1]||a.assigned<=state.range[1]);
  if(state.filters.period===month)return a.assigned.startsWith('2026-12');
  if(state.filters.period==='Ноябрь 2026')return a.assigned.startsWith('2026-11');
  if(state.filters.period==='Последние 7 дней')return a.assigned>=day(7)&&a.assigned<=day(13);
  return true;
};
function filtered(){
  const f=state.filters;
  return assignments.filter(a=>{
    if(!personMatches(a.person)||!inPeriod(a)||f.kind&&f.kind!==a.course.type)return false;
    if(f.status&&!f.status.split(', ').includes(statusLabels[a.status]))return false;
    if(f.source==='Обязательное')return a.mandatory;
    if(f.source==='Руководителем')return a.kind==='Мной'||a.kind===f.source;
    return !f.source||a.kind===f.source;
  });
}
function grouped(all,peopleView=state.tab==='people',query=state.query){
  const test={late:isLate,soon:isSoon,done:a=>a.status==='done',fresh:a=>a.status==='fresh'}[state.signal]||(()=>true);
  const groups=new Map();
  for(const a of all){
    const info=peopleView?a.person:a.course;
    if(!test(a)||!info.name.toLowerCase().includes(query.toLowerCase().trim()))continue;
    if(!groups.has(info.id))groups.set(info.id,{info,rows:[]});
    groups.get(info.id).rows.push(a);
  }
  if(peopleView&&!state.signal&&!state.filters.status&&!state.filters.source&&!state.filters.kind){
    for(const info of people)if(personMatches(info)&&!groups.has(info.id)&&info.name.toLowerCase().includes(query.toLowerCase().trim())&&!assignments.some(x=>x.person===info)&&!state.range&&(!state.filters.period||state.filters.period===month)){
      groups.set(info.id,{info,rows:[]});
    }
  }
  const result=Array.from(groups.values());
  const time=g=>g.stats.next?.until||Infinity;
  for(const g of result){
    g.stats=summary(g.rows);
    g.rows.sort((a,b)=>a.person.id-b.person.id||a.course.id-b.course.id||b.assigned.localeCompare(a.assigned));
    if(['due','late','count'].includes(state.sort))g.rows.sort((a,b)=>(isActive(a)&&a.until||Infinity)-(isActive(b)&&b.until||Infinity));
  }
  const compare={
    name:(a,b)=>a.info.name.localeCompare(b.info.name,'ru'),
    due:(a,b)=>time(a)-time(b), late:(a,b)=>Number(!a.stats.late)-Number(!b.stats.late)||time(a)-time(b),
    count:(a,b)=>b.stats.late-a.stats.late||time(a)-time(b),done:(a,b)=>b.stats.done-a.stats.done,
    roster:(a,b)=>{
     const rank=id=>peopleView?(id===24 ? 0.5 : id):id===2 ? 0.5 : id;
     return rank(a.info.id)-rank(b.info.id)
    }
  };
  return result.sort(compare[state.sort]);
}
const desktopLayout=matchMedia('(min-width:1200px)');
function dashboard(){ return desktopLayout.matches ? vDashboard() : adaptive.dashboard() }
function renderBar(){vBar()}
let lastChoice;
function fitSelection(initial=false){
  if(state.detail||!state.selected.length)return;
  const sel=id=>'[data-choice="'+CSS.escape(id)+'"]';
  const recent=lastChoice&&$(sel(lastChoice));
  const checked=[...document.querySelectorAll('#results [data-choice]:checked')].find(n=>n.closest('[data-row],.nested-row'));
  const box=recent?.closest('.nested-row,.row')||checked?.closest('.nested-row,.row')||$('#results');
  if(!box)return;
  const top=$('#header').getBoundingClientRect().bottom+12;
  const bottom=$('#bar').getBoundingClientRect().top-12;
  const r=box.getBoundingClientRect();
  if(initial&&$('#results')){
    const first=$('#results').getBoundingClientRect();
    const y=first.top-top;
    window.scrollBy(0,Math.max(0,Math.max(y,r.bottom-bottom)));
  }else if(r.top<top||r.bottom>bottom){
    window.scrollBy(0,r.top<top||r.height>bottom-top?r.top-top:r.bottom-bottom);
  }
}
function resizeSelection(){
  if(dialog.open&&dialog.classList.contains('action-menu')&&!isSmall())closeModal();
  renderBar();
  requestAnimationFrame(()=>fitSelection());
}
matchMedia('(max-width:767px)').addEventListener('change',resizeSelection);

desktopLayout.addEventListener('change',()=>{
  const wasHistory=dialog.open && dialog.classList.contains('history-layer');
  const attempt=dialog.querySelector('[data-action^="attempt:"][aria-expanded="true"]');
  const wasFilters=dialog.open && dialog.classList.contains('filter-menu');
  const wasTree=dialog.open && dialog.classList.contains('dep-dialog');
  if (wasHistory || wasFilters)closeModal();
  refresh();
  requestAnimationFrame(()=>fitSelection());
  if(wasFilters)filtersPanel($('.filters-btn'));
  if(wasTree)renderTree();
  if(wasHistory && $(actionSel('history')))openHistory($(actionSel('history')),Number(attempt?.dataset.action.split(':')[1])||0);
});
function refresh(focusId){
  $('#main').innerHTML=state.detail?(desktopLayout.matches?detailView():adaptive.detailView()):dashboard();
  document.title=state.detail?'Детали прохождения · Skillaz LMS':'Обучение команды · Skillaz LMS';
  renderBar();
  if($('.loading'))$('.loading').inert=true;
  const bulk=$('[data-choice="all"]');
  deskActions.sync();
  if(bulk)bulk.indeterminate=selectedPeople()&&!bulk.checked;
  const toggle=$('[data-action="selectList"]'),input=$('.thead input[data-choice]');
  if(toggle&&input){
    toggle.disabled=input.disabled;
    if(input.checked)toggle.textContent='Снять выбор';
  }
  if(focusId)document.querySelector(focusId)?.focus({preventScroll:true});
}
const actionSel=key=>`[data-action="${CSS.escape(key)}"]`;
function reset(){
  panel=false;
  Object.assign(state,{query:'',filters:initialFilters(),departments:[],range:null,signal:'',sort:'roster',mode:null});
  resetRows();
}
function resetRows(){
  lastChoice=null;
  state.page=1;
  state.pickAll=false;
  state.open=null;
  state.selected=[];
}
function detailAssignment(){
  const assignment=byId(state.detail);
  return state.programCourseId===null?assignment:programCourse(assignment,state.programCourseId);
}
function route(){
  const target=new URLSearchParams(location.hash.slice(1));
  state.detail=target.get('assignment');
  state.programCourseId=target.get('course');
  state.material=target.get('item')!==null?Number(target.get('item')):null;
  state.attention=target.get('attention')==='1';
  const pos=history.state;
  const previous=pos?.programRow;
  const restore=previous&&previous.assignment===state.detail&&state.programCourseId===null;
  if(restore){
    state.material=previous.material;
    state.attention=previous.attention;
  }
  if($('#modal').open)$('#modal').close();
  refresh();
  if(state.detail&&target.has('history')&&$(actionSel('history')))openHistory($(actionSel('history')),Number(target.get('history'))||0);
  if(restore){
    window.scrollTo(0,previous.scroll);
    const link=$(actionSel(previous.action));
    link?.focus({preventScroll:true});
    link?.scrollIntoView({block:'nearest'});
  }else if(state.detail){
    window.scrollTo(0,0);
    $('#main h1')?.focus({preventScroll:true});
  }else{
    window.scrollTo(0,pos?.scroll||0);
    if(pos?.from)$(pos.from)?.focus({preventScroll:true});
  }
}
function toProgramCourse(id,el){
  if(state.programCourseId!==null||!programCourse(byId(state.detail),id))return;
  const programRow={assignment:state.detail,attention:state.attention,material:state.material,scroll:window.scrollY,action:el.dataset.action};
  history.replaceState({...history.state,programRow},'',location.href);
  const target=new URLSearchParams({assignment:state.detail,course:id});
  history.pushState({detail:true},'','#'+target);
  route();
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
  if(!desktopLayout.matches||!['team','period','status'].includes(key))panel=true;
  if(key==='signal'){
    state.signal=Object.keys(signals).find(id=>signals[id]===value)||'';
    state.sort=state.signal==='late'?'late':state.signal==='soon'?'due':'roster';
  }else state.filters[key]=value;
  if(key==='dept'&&!value)state.departments=[];
  if(key==='period'&&value!==rangeLabel(state.range))state.range=null;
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
  if(state.mode==='error'||state.mode==='loading')return;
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
  if(input.disabled)return;
  lastChoice=id;
  if(id==='all')state.pickAll=input.checked;
  if(id.startsWith('c'))deskActions.toggle(id,input.checked);
  else if(id==='all')state.selected=input.checked?grouped(filtered()).map(g=>'p'+g.info.id):[];
  else state.selected=input.checked?[...state.selected,id]:state.selected.filter(x=>x!==id);
  if(!state.selected.length)state.pickAll=false;
  refresh(`[data-choice="${id}"]`);
  if(state.selected.length){
    if(id==='all'||id==='courses')document.querySelector('.thead')?.scrollIntoView({block:'nearest'});
    else fitSelection();
  }
  $('#announce').textContent=`Выбрано · ${state.selected.length}`;
});
document.addEventListener('click',e=>{
  let el=e.target.closest('button');
  if(!el){
    const reason=e.target.closest('[data-reason]');
    if(reason){reason.focus({preventScroll:true});return}
    const row=e.target.closest('[data-row]');
    if(row&&!e.target.closest('label,input,[data-reason]'))row.querySelector('.expand').click();
    if(e.target===$('#modal')){
      const box=e.target.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)closeModal();
    }
    return;
  }
  if(el.getAttribute('aria-disabled')==='true'){
    if(el.dataset.reason&&!el.closest('dialog'))el.focus({preventScroll:true});
    return;
  }
  const key=el.dataset.action;
  if(!key)return;
  const [action,value]=key.split(':');
  switch(action){
    case 'selectList':$('.thead input[data-choice]:not(:disabled)')?.click();return;
    case 'actions':selectionMenu(el);return;
    case 'sidebar':
      if(innerWidth>=1200)document.body.classList.toggle('slim');
      else modal('Меню портала',menuItems(),'','filters',el);
      return;
    case 'home':reset();state.tab='people';break;
    case 'structure':case 'section':
      if(action==='structure'||value==='0'){structurePicker(el);return}
      toast('В прототипе доступно обучение команды');return;
    case 'more':modal('Моя команда',teamSections.map((n,i)=>button(i===1?'close':'section:'+i,n+(i===1?icon('check-outlined'):''),'option')).join(''),'','pop',el);return;
    case 'scope':
      state.structure=value==='sales';closeModal();reset();refresh();return;
    case 'trendCut':trend(el,value);return;
    case 'repeatOne':repeatOne(value);return;
    case 'firstCourse':
      if(!mayAssign||preset==='first-read')return;
      state.pickAll=false;state.selected=['p24'];renderBar();actionModal('assign',el);return;
    case 'tab':
      if(value===state.tab)return;
      state.tab=value;state.query='';resetRows();
      if(!sources().includes(state.filters.source))state.filters.source='';
      break;
    case 'page':
      if(Number(value)===state.page)return;
      state.page=Number(value);
      state.open=null;
      refresh('#results .expand');
      $('#results').scrollIntoView({block:'start'});
      $('#announce').textContent='Страница '+state.page;
      return;
    case 'desk':deskActions.step(value);return;
    case 'panel':panel=!panel;refresh(actionSel('panel'));if(panel&&desktopLayout.matches&&!planExtraFilters.some(planActive))vFilterOptions($('.add-filter'));return;
    case 'filter':
      if(value!=='all'&&$('#modal').open&&$('#modal').classList.contains('filter-menu')){
        closeModal();panel=true;refresh();el=$('.add-filter');
      }
      openFilter(value,el);return;
    case 'pick':modalFilter(value,el.dataset.value);return;
    case 'range':customRange(el);return;
    case 'setRange':saveRange();return;
    case 'removeExtra':selectFilter(value,'');vFilterOptions($('.add-filter'));return;
    case 'clear':selectFilter(value,value==='period'?month:'');if($('#modal').open)filtersPanel();else ($(actionSel('filter:'+value))||$(actionSel('filter:all')))?.focus({preventScroll:true});return;
    case 'clearQuery':state.query='';resetRows();break;
    case 'reset':reset();if($('#modal').open)closeModal();break;
    case 'close':closeModal();return;
    case 'history':openHistory(el);return;
    case 'attempt':toggleAttempt(el);return;
    case 'trend':trend(el);return;
    case 'rules':rules(el);return;
    case 'metric':
      state.signal=state.signal===value?'':value;panel=true;
      state.sort=state.signal==='late'?'late':state.signal==='soon'?'due':'roster';
      resetRows();refresh(actionSel(key));
      $('#announce').textContent=`В списке · ${grouped(filtered()).length}`;
      
      return;
    case 'sort':
      if(!value){sortMenu(el);return}
      state.sort=value;
      {
        state.page=1;
        if(state.open!==null&&grouped(filtered()).findIndex(g=>g.info.id===state.open)>=vPageSize)state.open=null;
      }
      if($('#modal').open){closeModal();refresh(actionSel('sort'));return}
      break;
    case 'columns':columnMenu(el);return;
    case 'applyColumns':
      state.columns=state.columns.filter(k=>!columnDefs().some(([id])=>id===k));
      state.columns.push(...Array.from(document.querySelectorAll('[data-col]:checked'),x=>x.dataset.col));
      closeModal();refresh(actionSel('columns'));return;
    case 'open':
      state.open=state.open===Number(value)?null:Number(value);
      refresh(actionSel(key));
      if(state.open!==null){
        const entry=$(`[data-row="${value}"]`);
        if(entry&&entry.getBoundingClientRect().bottom+130>innerHeight-$('#bar').offsetHeight)entry.scrollIntoView({block:'start'});
      }
      return;
    case 'detail':toDetail(value,el);return;
    case 'programCourse':toProgramCourse(value,el);return;
    case 'back':
      if(history.state?.detail)history.back();
      else if(state.programCourseId!==null&&byId(state.detail)?.program){
        history.replaceState(null,'','#assignment='+encodeURIComponent(state.detail));
        route();
      }
      else {
        history.replaceState(null,'',location.pathname+location.search);
        if(!desktopLayout.matches){reset();state.tab='people'}
        route();
      }
      return;
    case 'show':state.attention=value==='attention';state.material=null;break;
    case 'material':state.material=state.material===Number(value)?null:Number(value);break;
    case 'unselect':{
      const restore=lastChoice||state.selected[0];
      state.pickAll=false;state.selected=[];lastChoice=null;
      refresh('[data-choice="'+CSS.escape(restore||'all')+'"]');
      $('#announce').textContent='Выбор снят';return;
    }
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
window.addEventListener('resize',sizeSelection);
new ResizeObserver(sizeSelection).observe($('#bar'));
history.scrollRestoration='manual';
shell();
route();
if(['tree','dept','dept-closed','branch-picked'].includes(preset)){
 openDepartments($('.filters-btn'),preset==='tree');
 if(preset==='branch-picked'){pendingDepartments=new Set(withChildren(allDepartments.find(d=>d.id==='commerce')).map(n=>n.label));renderTree()}
 if(preset==='dept-closed'){expandedDepartments.delete('commerce');renderTree()}
}

if(preset==='sort')sortMenu($('.sort'));
if(preset==='columns')columnMenu($('.columns'));
if(Object.hasOwn(filterNames,params.get('pick')))openFilter(params.get('pick'),$('.add-filter'));
if(mayAssign&&preset==='choose-course'){state.selected=['p0','p1'];refresh();actionModal('assign',null);deskActions.step('datesNext')}
if(preset==='course-checks'&&canRemind){state.tab='content';state.open=0;state.selected=['a0-0'];refresh()}
if(desktopLayout.matches&&preset==='statuses')openFilter('status',$(actionSel('filter:status')));
if(['assign','award','late-person','open-course','nudge'].includes(preset))actionModal(['late-person','open-course'].includes(preset)?'remind':preset,null);
if(['dates','calendar','range-error'].includes(preset)){customRange($(actionSel('filter:period'))||$('.filters-btn'),true);if(preset==='calendar')showCalendar(0);if(preset==='range-error'){$('#since').value='31.11.2026';saveRange()}}
if(preset==='applied'){state.departments=['Продажи'];state.filters.dept='Продажи';state.range=[day(1),day(13)];state.filters.period=rangeLabel(state.range);refresh()}
if(preset==='filters')openFilter('all',$('.add-filter')||$('.filters-btn'));
if(['reminder','partial','retried'].includes(preset)&&!state.detail){
  state.signal='late';state.sort='late';
  state.selected=canPick()?['p0','p1']:[];refresh();actionModal('remind',$(actionSel('remind')));
}

if(!state.detail){
  if(preset==='rules')rules($(actionSel('rules')));
  if(preset==='trend'||preset==='january')trend($(actionSel('trend')),preset==='january'?'jan':'feb');
  if(['partial','retried'].includes(preset)&&canRemind&&dialog.open){confirmAction('remind');if(preset==='retried')repeatOne('3',true)}
  if(['first-dialog','first-result'].includes(preset)&&mayAssign){actionModal('assign',$(actionSel('assign')));if(preset==='first-result')confirmAction('assign')}
}
if(preset==='dates-empty')customRange($('.add-filter'),false);
if(preset==='calendar-end'){customRange($('.add-filter'),true);showCalendar(1)}
if(preset==='sent')modal('Подтверждение','<p>Действие подтверждено</p><p class="hint">Деморежим. Изменения видны только в этом примере.</p>',button('close','К списку','btn primary'));
if(desktopLayout.matches && ['deadline-tip','late-tip'].includes(preset)){
  requestAnimationFrame(()=>document.querySelector('.thead '+actionSel(preset==='deadline-tip'?'sort:due':'sort:count'))?.focus({preventScroll:true}));
}

if(['demo','course-checks','selected','one','demo-menu'].includes(preset)&&!state.detail){
  if(preset==='demo-menu'&&canPick()){state.selected=['p0','p1'];refresh()}
  const align=()=>{sizeSelection();fitSelection(true)};
  align();
  document.fonts.ready.then(()=>{if(!dialog.open)align()});
  if(preset==='demo-menu'&&isSmall())selectionMenu($(actionSel('actions')));
}
