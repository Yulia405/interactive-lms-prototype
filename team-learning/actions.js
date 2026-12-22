
function statusPicker(el){
 const values=state.filters.status?state.filters.status.split(', '):[];
 const tones={fresh:'gray',started:'blue',done:'green',failed:'neutral',cancelled:'gray'};
 const items=['fresh','started','done','failed','cancelled'].map(k=>{
   const name=statusLabels[k];
   return `<label class="desk-item"><input type="checkbox" data-phase="${k}" ${values.includes(name)?'checked':''}>${tag(tones[k],name)}</label>`;
 }).join('');
 const confirm=button('applyPhases','Применить','btn primary','hidden');
 modal('Статус',items+confirm,'','pop phase-menu',el);
 function refreshButton(){
   const selected=[...dialog.querySelectorAll('[data-phase]:checked')].map(i=>statusLabels[i.dataset.phase]);
   const apply=$(actionSel('applyPhases'));apply.hidden=!selected.length&&!values.length;
   apply.disabled=selected.length===values.length&&values.every(v=>selected.includes(v));
   apply.onclick=()=>modalFilter('status',selected.join(', '));
 }
 for(const i of dialog.querySelectorAll('[data-phase]'))i.onchange=refreshButton;
 refreshButton();dialog.focus({preventScroll:true});
}

const deskActions=(()=>{
 const audience=()=>people.filter(p=>state.selected.includes('p'+p.id));
 const allowed=a=>canRemind&&eligible(a)&&!a.program&&!a.archived;
 const keys=rows=>[...new Set(rows.filter(allowed).map(a=>'a'+a.id))];
 const groupKeys=(key,gs=grouped(filtered()))=>keys(gs.filter(g=>key==='courses'||'c'+g.info.id===key).flatMap(g=>g.rows));
 const courseCheck=(g,groups)=>{
   if(!canRemind)return '';
   const ids=keys(g?g.rows:groups.flatMap(x=>x.rows));
   const label=g?'Выбрать курс «'+g.info.name+'»':'Выбрать все курсы с активными назначениями';
   const why=g?.info.type==='Программа'?'Напоминание по программе недоступно':'Нет активных назначений';
   return '<span class="desk-choice"'+(ids.length?'':' tabindex="0" role="group" aria-label="'+label+'. '+why+'" data-reason="'+why+'"')+'>'+check(g?'c'+g.info.id:'courses',ids.length?label:label+'. '+why,!!ids.length&&ids.every(k=>state.selected.includes(k)),!ids.length)+'</span>';
 };
 function itemCheck(a,person){
   if(!canRemind)return '';
   if(!allowed(a)){
     if(person&&desktopLayout.matches)return '<span class="check-space"></span>';
     const reason=a.program?'По программе нельзя отправить напоминание':a.archived?'Курс в архиве':
       a.status==='cancelled'?'Назначение отменено':a.status==='done'?'Курс уже пройден':
       a.status==='failed'?'Обучение завершено без зачёта':'Нет активного назначения';
     return '<span class="desk-choice" tabindex="0" role="group" aria-label="'+esc(a.person.name+'. '+reason)+'" data-reason="'+esc(reason)+'">'+
       check('a'+a.id,'Напоминание недоступно. '+reason,false,true)+'</span>';
   }
   const hint=person?'Напомнить о курсе «'+a.course.name+'» для '+a.person.name:'Напомнить · '+a.person.name;
   const locked=person&&selectedPeople();
   return '<span class="desk-choice"'+(locked?' tabindex="0" role="group" aria-label="Снимите выбор сотрудников" data-reason="Выберите курсы в окне «Напомнить» или снимите выбор сотрудников"':'')+'>'+check('a'+a.id,hint,state.selected.includes('a'+a.id),locked)+'</span>';
 }
 function sync(){
   if(state.tab!=='content')return;
   const groups=grouped(filtered());
   for(const node of document.querySelectorAll('#results [data-choice^="c"]')){
     node.indeterminate=!node.checked&&groupKeys(node.dataset.choice,groups).some(k=>state.selected.includes(k));
   }
 }
 function toggle(key,checked){
   const set=new Set(state.selected);
   groupKeys(key).forEach(v=>checked?set.add(v):set.delete(v));
   state.selected=[...set];
 }
 function rowsForReminder(){
   if(!canRemind)return [];
   if(state.detail)return state.programCourseId===null?assignments.filter(a=>a.id===state.detail&&allowed(a)):[];
   const set=new Set(state.selected);
   return [...new Map(grouped(filtered()).flatMap(g=>g.rows)
     .filter(a=>allowed(a)&&(set.has('a'+a.id)||set.has('p'+a.person.id))).map(a=>[a.id,a])).values()];
 }
 const awards=[
   {id:0,name:'За интерес к обучению',description:'За инициативу в освоении новых навыков',picture:'sg-trophy'},
   {id:1,name:'Знаток продукта',description:'За глубокое знание продукта и его возможностей',picture:'sg-astrostar-outlined'},
   {id:2,name:'Наставник',description:'За помощь новым сотрудникам',picture:'graduation-hat'},
   {id:3,name:'Уверенный старт',description:'За успешное прохождение вводной программы',picture:'rocket'},
   {id:4,name:'Точно в цель',description:'За максимальный балл в проверке знаний',picture:'sg-target'},
   {id:5,name:'За обмен опытом',description:'За полезные материалы для команды',picture:'book-outlined'}
 ];
 const assignedAwards=new Set();
 const names=group=>group.map(t=>t.name).join(', ');
 const recipients=group=>group.length<=2?names(group):peopleText(group.length);
 const cancel=()=>button('close','Отменить','btn');
 const go=(action,label,off=false)=>button('desk:'+action,label,'btn primary',off?'disabled':'');
 const numPeople=items=>new Set(items.map(a=>a.person.id)).size;
 const uniqueCourses=items=>[...new Map(items.map(a=>[a.course.id,a.course])).values()];
 const courseRows=()=>flow.rows.filter(a=>flow.ids.has(a.course.id));
 const selectedRows=()=>courseRows().filter(a=>flow.targets.has(a.id));
 let flow;
 function open(type,el){
   const team=audience(),rows=rowsForReminder();
   if(type==='award'&&(!canAward||!team.length||state.pickAll))return;
   if(type==='assign'&&(!mayAssign||preset==='first-read'||!team.length))return;
   flow={type,el,team,rows,ids:new Set(),targets:new Set(),start:'',finish:'',from:'',to:'',only:false,query:'',
     message:'Пожалуйста, завершите обучение. Если нужна помощь, напишите мне.'};
   if(type==='assign')return dates();
   if(type==='award')return picker();
   if(!rows.length)return toast('Нет активных курсов для напоминания');
   flow.type='remind';
   if(state.detail||selectedAssignments()||uniqueCourses(rows).length===1||['partial','retried'].includes(preset)){
     flow.ids=new Set(rows.map(a=>a.course.id));flow.targets=new Set(rows.map(a=>a.id));
     return review();
   }
   picker();
 }
 function dates(){
   const field=(i,label)=>`<div class="schedule-line">
    <label for="${i?'until':'since'}">${label}</label>
    <div class="date-field">
      <input type="text" autocomplete="off" inputmode="numeric" id="${i?'until':'since'}" placeholder="ДД.ММ.ГГГГ" value="${esc(i?flow.finish:flow.start)}" maxlength="10">
      ${button('calendar:'+i,icon('calendar-outlined'),'iconbtn',named('Календарь · '+label.toLowerCase()))}
    </div>
    <div class="date-field clock-field"><input type="text" id="${i?'time-to':'time-from'}" inputmode="numeric" maxlength="5" aria-label="Время ${i?'окончания':'начала'}" placeholder="${i?'23:59':'00:00'}" value="${esc(i?flow.to:flow.from)}">${icon('kit-clock-outlined')}</div>
    </div>`;
   modal('Назначить курс',`<p class="desk-people" title="${esc(names(flow.team))}">${esc(recipients(flow.team))}</p>
     <div class="sg-range schedule">${field(0,'Начало обучения')}${field(1,'Окончание обучения')}</div>
     <p id="datesError" class="expired" role="alert"></p>
     <p class="desk-hint">Даты можно не указывать. Тогда действуют настройки курса.</p>`,cancel()+go('datesNext','Далее'),'desk-flow desk-schedule',flow.el);
   for(const f of dialog.querySelectorAll('.date-field input'))f.oninput=()=>{
     const time=f.id.startsWith('time'),s=f.value.replace(/\D/g,'').slice(0,time?4:8);
     if(f.selectionStart===f.value.length)f.value=[s.slice(0,2),s.slice(2,4),s.slice(4)].filter(Boolean).join(time?':':'.');
     f.removeAttribute('aria-invalid');$('#datesError').textContent='';
   };
 }
 function nextDates(){
   const inputs=rangeInputs(),times=[$('#time-from'),$('#time-to')];
   function error(n,text){n.setAttribute('aria-invalid','true');$('#datesError').textContent=text;n.focus()}
   const [start,end]=dateValues();
   for(let i=0;i<2;i++){
     const dt=[start,end][i],val=times[i].value;
     if(dt===null)return error(inputs[i],'Укажите дату в формате ДД.ММ.ГГГГ');
     if(dt&&dt<day(13))return error(inputs[i],'Дата не может быть раньше 13 декабря 2026 года');
     if(val&&!dt)return error(inputs[i],'Укажите дату для выбранного времени');
     if(val&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(val))return error(times[i],'Укажите время в формате ЧЧ:ММ');
   }
   if(end&&start&&(end<start||end===start&&(times[1].value||'23:59')<(times[0].value||'00:00')))return error(inputs[1],'Окончание не может быть раньше начала');
   Object.assign(flow,{start:inputs[0].value,finish:inputs[1].value,from:times[0].value,to:times[1].value});
   picker();
 }
 function optionsList(){
   return flow.type==='award'?awards:flow.type==='assign'?courses.filter(c=>c.type==='Онлайн-курс'):uniqueCourses(flow.rows);
 }
 const countLabel=()=>flow.type==='award'?'Выдать':flow.type==='assign'?'Назначить':'Далее';
 function picker(){
   const award=flow.type==='award',assign=flow.type==='assign';
   const title=assign?'Назначить курс':award?'Выдать награду':'Напомнить об обучении';
   const hint=assign||award?recipients(flow.team):'Выберите курсы для напоминания';
   const placeholder=award?'Поиск награды':'Поиск курса';
   const intro=`<div class="desk-context"><span title="${esc(names(flow.team))}">${esc(hint)}</span>${button('desk:chosen','Выбрано','link desk-chosen')}</div>`;
   const search=`<div class="search"><label class="sr" for="desk-query">${placeholder}</label>${icon('magnifier-outlined')}<input type="search" autocomplete="off" id="desk-query" placeholder="${placeholder}" value="${esc(flow.query)}"></div>`;
   modal(title, intro+search+'<div class="desk-options" id="desk-options"></div>',
     (assign?button('desk:backDates',icon('sg-arrow-left')+'Назад','btn desk-back'):'')+cancel()+go('applyChoice',countLabel(),true),'desk-flow desk-picker',flow.el);
   $('#desk-query').oninput=e=>{flow.query=e.target.value;drawOptions()};
   drawOptions();
 }
 function drawOptions(){
   const q=flow.query.trim().toLocaleLowerCase('ru');
   const all=optionsList().slice().sort((a,b)=>Number(flow.ids.has(b.id))-Number(flow.ids.has(a.id))).filter(v=>(v.name+' '+(v.description||'')).toLocaleLowerCase('ru').includes(q)&&(!flow.only||flow.ids.has(v.id)));
   const items=all.map(v=>{
     const image=v.picture?'<span class="award-thumb">'+icon(v.picture)+'</span>':courseImage(v);
     const extra=flow.type==='remind'?peopleText(numPeople(flow.rows.filter(a=>a.course.id===v.id))):v.description||'';
     return `<label class="desk-item"><input type="checkbox" data-unit="${v.id}" ${flow.ids.has(v.id)?'checked':''}>${image}<span>${esc(v.name)}${extra?'<small>'+esc(extra)+'</small>':''}</span></label>`;
   }).join('');
   const allChoice=flow.type==='remind'&&all.length>1&&!flow.only?`<label class="desk-item pick-all"><input type="checkbox" id="desk-all">Выбрать все <span class="muted">${all.length}</span></label>`:'';
   $('#desk-options').innerHTML=items?allChoice+items:'<p class="muted desk-empty" role="status">Ничего не найдено</p>';
   $('#desk-options').scrollTop=0;updatePick();
 }
 function updatePick(){
   const n=flow.ids.size,btn=$(actionSel('desk:applyChoice')),only=$('.desk-chosen');
   btn.textContent=countLabel()+(n&&flow.type!=='remind'?' '+n:'');btn.disabled=!n;
   only.hidden=!n;only.textContent=flow.only?'Показать все':'Выбрано '+n;only.setAttribute('aria-pressed',String(flow.only));
   const all=$('#desk-all');
   if(all){
     const rows=[...dialog.querySelectorAll('[data-unit]')];
     all.checked=rows.every(el=>el.checked);all.indeterminate=!all.checked&&rows.some(el=>el.checked);
   }
 }
 function review(){
   const rows=courseRows();
   const lines=rows.map(a=>`<label class="desk-item">
     <input type="checkbox" data-recipient="${esc(a.id)}" ${flow.targets.has(a.id)?'checked':''}>
     ${avatar(a.person)}<span>${esc(a.person.name)}<small>${esc(a.course.name)} · ${expiry(a,true)}</small></span></label>`).join('');
   modal('Напомнить об обучении',`<div class="desk-context"><b id="reminder-count" aria-live="polite"></b>${uniqueCourses(flow.rows).length>1?button('desk:revise','Изменить курсы','link'):''}</div>
     <div class="desk-options desk-recipients">${lines}</div>
     <label class="field" for="message">Сообщение<textarea maxlength="500" rows="3" id="message">${esc(flow.message)}</textarea></label>
     <p class="expired" id="msgError" role="alert"></p>
     <p class="desk-hint">Деморежим. Уведомления не отправляются.</p>`,
     cancel()+go('send','Напомнить'),'desk-flow desk-review',flow.el);
   $('#message').oninput=()=>{flow.message=$('#message').value;updateReview()};
   updateReview();
 }
 function updateReview(){
   const rows=selectedRows();
   $('#reminder-count').textContent=peopleText(numPeople(rows))+' · '+taskText(rows.length);
   $(actionSel('desk:send')).disabled=!rows.length||!flow.message.trim();
   $('#msgError').textContent=!flow.message.trim()?'Введите сообщение':'';
 }
 function applyChoice(){
   if(!flow.ids.size)return;
   if(flow.type==='remind'){
     const before=flow.previous||new Set();
     flow.targets=new Set(courseRows().filter(a=>!before.has(a.course.id)||flow.targets.has(a.id)).map(a=>a.id));return review();
   }
   const picks=optionsList().filter(c=>flow.ids.has(c.id));
   const team=audience().filter(p=>flow.team.includes(p));
   if(!team.length||!picks.length)return;
   let added=0;
   if(flow.type==='assign'&&mayAssign&&preset!=='first-read'){
     for(const person of team)for(const course of picks){
       if(assignments.some(a=>a.person===person&&a.course===course&&isActive(a)&&!a.archived))continue;
       const due=readLocal(flow.finish)||null;
       assignments.push({id:'local-'+assignments.length,person,course,status:'fresh',assigned:day(13),starts:readLocal(flow.start)||day(13),startTime:flow.from||null,due,until:due?Date.parse(due+'T'+(flow.to||'23:59')+':00+03:00'):null,attempts:[],program:false,kind:'Мной',mandatory:true,rating:null});added++;
     }
   }else if(flow.type==='award'&&canAward){
     for(const person of team)for(const reward of picks){
       const key=person.id+'-'+reward.id;
       if(!assignedAwards.has(key)){assignedAwards.add(key);added++}
     }
   }else return;
   closeModal();state.selected=[];state.pickAll=false;state.open=team.length===1?team[0].id:null;refresh();
   const skipped=team.length*picks.length-added;
   toast('Демо · '+(flow.type==='award'?'Выдано наград':'Назначено курсов')+' · '+added+(skipped?' · Уже есть у сотрудников · '+skipped:''));
 }
 function send(){
   if(!canRemind||!flow.message.trim())return;
   const selected=selectedRows(),scope=new Set(rowsForReminder());
   if(!selected.length||selected.some(a=>!scope.has(a))){
     $('#msgError').textContent='Список назначений изменился. Откройте напоминание заново.';return;
   }
   const demo=['partial','retried'].includes(preset);
   dispatchRows=selected.map((item,i)=>({item,status:demo&&i===2?'skip':demo&&i===3?'error':'accepted'}));
   if(!state.detail){state.selected=[];state.pickAll=false}
   refresh();showDispatch();
 }
 dialog.addEventListener('change',e=>{
   const el=e.target;if(!dialog.classList.contains('desk-flow'))return;
   if(el.id==='desk-all'){
     for(const i of dialog.querySelectorAll('[data-unit]')){i.checked=el.checked;flow.ids[el.checked?'add':'delete'](+i.dataset.unit)}updatePick();
   }else if(el.hasAttribute('data-unit')){
     flow.ids[el.checked?'add':'delete'](+el.dataset.unit);
     if(flow.only&&!el.checked){if(!flow.ids.size)flow.only=false;drawOptions()}else updatePick();
   }else if(el.hasAttribute('data-recipient')){
     flow.targets[el.checked?'add':'delete'](el.dataset.recipient);updateReview();
   }
 });
 function step(s){
   if(s==='backDates')dates();
   if(s==='datesNext')nextDates();
   if(s==='chosen'){flow.only=!flow.only;flow.query='';$('#desk-query').value='';drawOptions()}
   if(s==='applyChoice')applyChoice();
   if(s==='revise'){flow.previous=new Set(flow.ids);flow.only=false;flow.query='';picker()}
   if(s==='send')send();
 }
 function confirm(type){
   if(!flow)return;
   if(type==='assign'&&preset==='first-result'){flow.ids.add(courses.find(c=>c.type==='Онлайн-курс').id);applyChoice()}
   if(['partial','retried'].includes(preset))send();
 }
 return {open,confirm,step,sync,toggle,courseCheck,itemCheck,rowsForReminder};
})();
