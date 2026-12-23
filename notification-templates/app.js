const renderShell=()=>{
 $('aside').innerHTML=`<div class="navlogo"><img alt="Skillaz" class="brand" src="assets/skillaz-logo.svg"></div><div class="navsearch">${ic('magnifier-outlined','mini')}<input id="sidefind" class="hide-sm" placeholder="Поиск по меню" aria-label="Поиск по меню">${icon('compact','sg-layout-left','Свернуть меню')}</div>${act('home',ic('gear')+'<span class="hide-sm">Настройки</span>','nav active','aria-label="Настройки"')}<div id="sideitems"></div>${act('help',ic('help')+'<span class="hide-sm">Поддержка</span>','nav foot')}`;
 $('header').innerHTML=act('product','Портал'+down,'portal')+row('<small>Демо · v7.2</small>',icon('bell','bell-outlined','Личные уведомления'),act('profile','<img class="avatar" alt="" src="assets/avatar-3.jpg">' + adminName + ' '+down,'user'))};
function home(){
 let i=0;return '<div class="catalog"><h1>Настройки платформы</h1>'+html(catalog,([title,arr])=>'<section class="category"><h2>'+title+'</h2><div class="tiles">'+html(arr,([n,d])=>act(n==='Шаблоны уведомлений'?'list':n==='Каналы отправки'?'connect:email':'other:'+n,`<span class="pic" aria-hidden="true" style="background-position:-${i++*40}px 0"></span><span><span class="entry-title">${n}</span><small>${d}</small></span>`,'entry'))+'</div></section>')+'</div>'}
function connections(){let c=connectCh;return back(returnUrl?'Вернуться к шаблону':'Настройки платформы','returnConnect')+'<h1>Каналы отправки</h1>'+switchTabs(['Почта','MyTeam','JSON','SMS'],[E,M,J,S].indexOf(c),'connection')+`<section class="stack narrow"><h2>${channel(c)}</h2>${note('Демонстрационное подключение. Данные не передаются за пределы браузера.')}${manage?check('connected','Подключение активно',!issue(originals[117],c),false,'sw'):'Обратитесь к администратору подключений.'}
 ${c===E?line('Способ отправки','SMTP')+line('Имя отправителя','Команда обучения')+line('Адрес','n•••@example.invalid'):c===M?line('Бот','Бот обучения')+line('Адресация','По почте из профиля')+line('Действия','Кнопки добавляет система для подходящих событий'):c===J?line('Профиль',company==='app'?'Клиентский формат':'Стандартный JSON')+line('Адресация',company==='app'?'По логину':'Внешний ID пользователя')+line('Результат','Принято системой клиента'):line('Номер','Из профиля пользователя')}${manage?row(btn('tryConnect','Проверить подключение'),btn('saveConnect','Сохранить','primary')):''}</section>`}

let restoring=false,hiddenQA=false,desired='',savedCursor={},views={},prevFocus=null;
const updateHash=(path,replace=true)=>{if(path!==location.hash.slice(1))history[replace?'replaceState':'pushState'](null,'','#'+path)};
const docURL=()=>base+'/'+work.id+'?'+new URLSearchParams({channel:ch,...htmlMode&&{mode:'html'},...lang!=='base'&&{lang}});
function render(){
 let content;
 if(page==='home')content=home();
 else if(page==='connect')content=connections();
 else if(page==='denied')content=empty('Нет доступа к шаблонам уведомлений','Обратитесь к администратору платформы.',btn('home','Настройки платформы'));
 else if(page==='list')content=listHTML();
 else if(page==='picker')content=picker();
 else content=cardHTML(work);
 $('#app').innerHTML=content;
 if(page==='list')grid();else if(page==='picker')eventRows();
 else if(page==='card'){localIssues();refreshVariables();if(!work.new)updateHash(docURL())}
 document.title=($('h1')?.textContent||'Настройки платформы')+' · Skillaz · v7.2'
}
function visit(path,replace=false){
 closeDialog();closePop();updateHash(path,replace);boot();window.scrollTo(0,0)
}
function rememberList(){if(page==='list'){from=listPath();scrollPlace=window.scrollY;highlight='';try{sessionStorage.setItem(cfgKey+'-list',JSON.stringify({from,scrollPlace,panel}))}catch{}}}
function setup(t,c){
 work=copy(t);
 if(['push-rejected','push-check'].includes(demo)&&t.id==='117'&&!t.new&&t.version===1){
  work.texts[P].base={title:'План назначен',body:demo==='push-rejected'?'Откройте план в {{project_name}}':'Пётр Сидоров назначил вам курс'}
  work.legacy=work.legacy.filter(c=>c!==P)
 }
 baseline=JSON.stringify(work);autoTitle=!work.customName;dirty=attempted=htmlMode=rename=showDigest=false;
 if(['push-rejected','push-check'].includes(demo)&&t.id==='117'&&t.version===1&&!read&&c===P){
  work.channels=uniq([...work.channels,P]);dirty=JSON.stringify(work)!==baseline
 }
 varSearch='';groupState=new Map();panelHidden=false;additions=[];lang='base';previewLang='ru';alt='';cursor=null;savedCursor={};originalMode={};views={};syncType(work);
 ch=allC.includes(c)&&supports(t,c)?c:t.channels.find(v=>supports(t,v)&&avail(v))||allC.find(v=>supports(t,v)&&avail(v)&&saved(t,v))||(t.new?'':allowedChannels(t)[0]||'');
 page='card';if(ch)backups[mailKey()]=work.texts[ch].base.body
}
function boot(){
 let path=route(),p=qp(),k=path.split('/').pop();
 if(path==='/settings')page='home';
 else if(denied)page='denied';
 else if(path==='/settings/mail')page='connect';
 else if((path===base+'/new'||path===base+'/help')&&read)page='denied';
 else if(path===base+'/new'||path===base+'/help'){
  page='picker';pickerQ=p.get('q')||'';pickerFilters={};for(let key of ['module','obj','plan'])if(p.has(key))pickerFilters[key]=p.get(key).split('|')
 }else if(path===base||!get(k)){
   page='list';initList();if(![0,1,2,3].includes(tab))tab=0;
   if(![20,25,50,100].includes(per))per=20;
   openedFilters=uniq([...openedFilters.filter(k=>filters[k]),...Object.keys(filters).filter(k=>filtersNames[k])]);
   if(!isDirectory()&&filters.module?.includes('Адаптация')&&!noSuggest&&!openedFilters.includes('plan'))openedFilters.push('plan');
   panel=filterCount()>0&&!restoring||panel;restoring=false;
 }else{
   let t=get(k);setup(isPart(t)?get(41):t,p.get('channel'));
   showDigest=isPart(t)||p.has('blocks');htmlMode=ch===E&&p.get('mode')==='html';if(['en','ru'].includes(p.get('lang')))lang=p.get('lang')
 }
 render();
 if(page==='list'&&loadState==='loading')setTimeout(()=>{if(page==='list'){loadState='';grid()}},1200)
}
function openDoc(k,c=''){
 if(!get(k))return;
 hiddenNew='';rememberList();highlight=String(k);visit(base+'/'+k+(c?'?channel='+c:''))
}
function backToList(){
 if(backState)return resumeEditor();
 restoring=true;visit(from||base);window.scrollTo(0,scrollPlace);
 let el=$('[data-row="'+highlight+'"] .namebtn');el?.focus({preventScroll:true})
}
function leave(fn){
 if(dirty&&page==='card'){pendingLeave=fn;return modal('Выйти без сохранения?','Внесённые изменения будут потеряны.',btn('close','Продолжить редактирование')+btn('discard','Выйти без сохранения','danger'))}
 fn()
}
function holdEditor(fn){
 backState={varSearch,groupState,panelHidden,work,baseline,dirty,showDigest,lang,ch,htmlMode,autoTitle,additions,originalMode,views,backups,cursor,savedCursor,y:scrollY,path:location.hash.slice(1),context,alt,previewLang};
 fn()
}
function resumeEditor(){
 if(!backState)return backToList();
 let s=backState;backState=null;({varSearch,groupState,panelHidden,work,baseline,dirty,showDigest,lang,ch,htmlMode,autoTitle,additions,originalMode,views,backups,cursor,savedCursor,context,alt,previewLang}=s);
 page='card';updateHash(s.path);render();window.scrollTo(0,s.y);if(cursor)refocus()
}
function create(k,plans=[],parent=null,c=''){
 if(read||+k===159||!originals[k]||locked(originals[k])||isPart(originals[k]))return;
 rememberList();closeDialog();let t=copy(originals[k]);
 t.new=true;t.on=false;t.id=stamp();t.parent=parent?.id||'';t.name='';t.tags=[];t.version=0;t.rules=copy(parent?.rules||[]);t.channels=c?[c]:[];t.legacy=[];t.s=copy(parent?.s||t.s);
 for(let v of allC)t.texts[v]=v===c&&parent?copy(parent.texts[c]):{base:{title:'',body:''},ru:{},en:{},demo:false};
 if(c&&parent){t.copyFrom=c;t.roles=copy(parent.roles);t.legacy=parent.legacy.filter(v=>v===c)}
 setup(t,c);if(plans.length&&allowedPlan(work).length>1)setPlan(work,plans);baseline=JSON.stringify(work);
 updateHash(base+'/new?event='+k,false);render();window.scrollTo(0,0)
}
function changed(){
 dirty=JSON.stringify(work)!==baseline;let h=$('#head');if(h&&!rename)h.innerHTML=heading(work);else if(h&&rename&&$('[data-a=save]'))$('[data-a=save]').disabled=!dirty&&!work.new;if($('#problems'))$('#problems').innerHTML='';localIssues()
}
function changeChannel(c,adding=false){
 if(!supports(work,c))return;
 if(ch){views[ch]={lang,htmlMode};if(cursor)savedCursor[mailKey()]=cursor}
 if(avail(c)&&(adding||(!ch&&work.new))){additions=uniq([...additions,c]);work.channels=toggleIn(work.channels,c,true);work.resolve=false}
 varSearch='';groupState.clear();ch=c;htmlMode=views[ch]?.htmlMode||false;lang=views[ch]?.lang||'base';cursor=savedCursor[mailKey()]||null;backups[mailKey()]??=work.texts[c][lang].body||'';
 dirty=JSON.stringify(work)!==baseline;render();if(cursor)refocus()
}
function fail(msg,key='',c=''){
 if(c&&c!==ch)changeChannel(c);
 if(key==='rename')rename=true;
 render();let el=key?$('[data-k="'+key+'"]'):null;
 let slot=$('#problems');
 if(el){let holder=el.closest('.timing')||el.closest('.field,.richbox')||el;holder.after(slot)}
 else $('#head').after(slot);
 const warning=$('#fieldIssues');if(warning&&warning.innerText.trim().startsWith(msg))warning.innerHTML='';
 if(el?.closest('details'))el.closest('details').open=true;
 slot.innerHTML=note(esc(msg),msg===nameWarning?'warning':'bad');(el||slot).scrollIntoView({block:'center'});el?.focus({preventScroll:true})
}
function submit(confirmed=false){
 const t=work,on=t.on;
 attempted=true;
 if(read||(!dirty&&!t.new))return;
 if(!t.new&&live(t.id).version!==t.version)return conflictDialog();
 if(!t.name.trim())return fail('Введите название шаблона','rename');
 const invalid=ruleProblem(t);if(invalid)return fail(invalid);
 if(!t.roles.length||!t.roles.every(r=>roleOpts(t).includes(r)))return fail('Уточните получателя');
 if(t.new&&!allC.some(c=>Object.values(t.texts[c]).some(x=>x?.body&&clean(x.body).trim())))return fail('Добавьте содержимое сообщения','text:body');
 if(t.rules.some(r=>!r.values.length))return fail('Выберите значения условий');
 const problem=scheduleIssue(t,on);
 if(problem)return fail(problem.message,problem.key);
 if(on){
  if(!t.channels.length)return fail('Укажите хотя бы один канал отправки.');
  if(blockingMatch(conflicts(t))){
   render();$('#duplicate')?.scrollIntoView({block:'center'});$('#duplicate button')?.focus({preventScroll:true});return
  }
  if(priority(t))return fail('Подтвердите замену общего сообщения для выбранных условий');

 }
 for(let c of allC){
  const modified=JSON.stringify(t.texts[c])!==JSON.stringify(live(t.id)?.texts[c]);
  if(!modified&&!(on&&t.channels.includes(c))&&!(t.ref===159&&c===E))continue;
  if(on&&t.channels.includes(c)&&issue(t,c))return fail(issue(t,c),'',c);
  if(!saved(t,c)&&!t.texts[c].base.title&&!t.channels.includes(c)&&!(t.ref===159&&c===E))continue;
  for(let o of ['base','ru','en']){let err=formatIssue(t.texts[c][o].body||'')||formatIssue(t.texts[c][o].title||'');if(err){if(ch!==c)changeChannel(c);lang=o;return fail(err,formatIssue(t.texts[c][o].body||'')?'text:body':'text:title',c)}}
  if(t.ref===159&&c===E||(on&&t.channels.includes(c))||(unsafeC(c)&&modified)){
   if(c===P){const p=pushProblem(t,true);if(p)return focusPush(p)}
   let msg=contentIssues(t,c)[0];if(msg){
    let target=/заголовок/.test(msg)?'text:title':'text:body';
    const invalid=msg.startsWith('Неизвестная переменная · ')?msg.split(' · ')[1]:msg==='Для события «План назначен» нет названия курса'?'course_name':'';
    if(invalid)for(const locale of ['base','ru','en']){
     const match=['title','body'].find(f=>[...String(t.texts[c][locale][f]||'').matchAll(codeRE)].some(x=>x[1].replace(/^[#^/]/,'')===invalid));
     if(match){if(ch!==c)changeChannel(c);lang=locale;target='text:'+match;break}
    }
    return fail(msg,target,c)
   }
  }
 }
 if(!confirmed)return confirmUpdate(t.new?'Сохранить шаблон?':'Сохранить изменения?',saveCopy(t),'confirmSave');
 if(demo==='error-save'&&!hiddenQA){hiddenQA=true;return fail('Не удалось сохранить. Данные остались в форме. Повторите сохранение.')}
 const fresh=t.new,z=commit(t,'Сохранено');
 if(fresh){highlight=hiddenNew=z.id;from=from||base}
 work=copy(z);dirty=rename=false;baseline=JSON.stringify(work);updateHash(docURL());render();toast(fresh?'Шаблон создан':'Изменения сохранены')
}
function scheduleIssue(t,on){
 const error=dateError(t);
 if(!error)return null;
 const key=error.includes('время')?'time':offset(trigger(t.ref))?'days':[2332,2333].includes(trigger(t.ref))?'before':'step';
 const existing=live(t.id);
 if(key==='time'&&existing&&active(existing)&&!existing.s.time&&!t.s.own)return null;
 if(!on&&(key==='time'||!t.s.own))return null;
 return {message:error,key:'s:'+key}
}
function saveCopy(t,batch=[]){
 if(t.ref===159)return '<p>Следующее обращение поступит в поддержку по обновлённому шаблону.</p>';
 const previous=live(t.id),enabled=previous&&active(previous);
 let text=t.on?(enabled?'Новые уведомления будут отправляться по обновлённому шаблону. Уже отправленные сообщения не изменятся.':'Уведомления начнут отправляться по этому шаблону. Каналы — '+t.channels.map(c=>short[c]).join(', ')+'.')
 :enabled?'Уведомления по этому шаблону перестанут отправляться. Тексты и настройки сохранятся.':'Шаблон сохранится. Отправка останется выключенной.';
 return '<p>'+esc(text)+'</p>'+switchImpact(t,batch)
}
function canSwitch(t){return !read&&!locked(t)&&!isPart(t)&&t.ref!==159}
let pendingStatus=[];
function requestStatus(ids,on){
 pendingStatus=ids.map(get).filter(t=>t&&canSwitch(t)&&active(t)!==on).map(t=>({...copy(t),on}));
 if(!pendingStatus.length)return;
 const t=pendingStatus[0];
 if(on){
  const invalid=ruleProblem(t)||!t.channels.length||dateError(t)||priority(t)||t.channels.some(c=>issue(t,c)||contentIssues(t,c).length);
  if(invalid){
   openDoc(t.id);work.on=true;changed();render();
   if(t.channels.length)submit();
   return;
  }
 }
 const single=pendingStatus.length===1;
 confirmUpdate(single?'Сохранить изменение статуса?':'Сохранить изменения?',
  single?'<b>'+esc(t.name)+'</b>'+saveCopy(t):'<p>Отправка уведомлений прекратится для выбранных шаблонов ('+pendingStatus.length+'). Тексты и настройки сохранятся.</p>'+uniq(pendingStatus.map(v=>switchImpact(v,pendingStatus))).join(''),'confirmStatus')
}
function confirmStatus(){
 closeDialog();
 if(page!=='list'||!pendingStatus.length||read)return;
 if(pendingStatus.some(t=>live(t.id)?.version!==t.version||!canSwitch(t))){
  grid();return toast('Список изменился. Проверьте статус ещё раз.')
 }
 if(demo==='error-save'&&!hiddenQA){hiddenQA=true;return toast('Не удалось сохранить. Повторите попытку.')}
 for(let t of pendingStatus)commit(t,'Статус изменён');
 pendingStatus=[];checked.clear();refresh(false);toast('Изменения сохранены')
}
function peek(k,c){
 let rows=filterRows().map(r=>r.t),i=rows.findIndex(t=>t.id===k),t=get(k);
 const available=uniq([...t.channels,...allC.filter(v=>saved(t,v)&&supports(t,v))]);
 c=c||available[0]||allowedChannels(t)[0];syncType(t);
 const nav=available.length>1?'<div class="tabs">'+html(available,v=>act('peek:'+k+':'+v,short[v],v===c?'current':''))+'</div>':'';
 const details=t.ref===159?'<p>'+esc(t.descr)+'</p>':line('Кому',esc(readRole(t)))+line('Когда',esc(dateLine(t)))+(adjustable(t)?line('Время запуска',esc(t.s.time||'Не указано')):'')+line('Отправка',active(t)?'Включена':'Выключена');
 const content=c&&available.length?(nav||'<b>'+esc(channel(c))+'</b>')+messageFor(t,c):'Текст пока не добавлен';
 modal(t.name,details+content,(rows.length>1?btn('peek:'+rows[(i+1)%rows.length].id,'Следующий'):'')+btn('doc:'+k+':'+(c||''),isPart(t)?'Открыть сводку':'Открыть шаблон','primary'),true)
}
function menuPlans(el){
 let t=work,a=plan(t);
 menu(el,check('plan:all','Все подходящие типы',!a.length)+html(allowedPlan(t),p=>check('plan:'+p,typeNames[p],a.includes(p))))
}
function handleAction(value,el){
 let [a,k,l]=value.split(':'),t=work,i=+k;
 if(menuEl===el){closePop();return}
 if($('#pop').firstChild)closePop();
 switch(a){
 case 'dismiss':$('.snack').hidden=true;return;
 case 'close':return closeDialog();
 case 'compact':return document.body.classList.toggle('compact');
 case 'other':return toast('В этом прототипе доступны шаблоны и каналы отправки');
 case 'help':return modal('Поддержка','Вопрос по настройкам можно передать администратору платформы.',btn('close','Закрыть'));
 case 'product':return menu(el,[['home','Настройки платформы']]);
 case 'profile':return menu(el,[['home','Настройки']]);
 case 'bell':return modal('Личные уведомления','Новых уведомлений нет',btn('close','Готово'));
 case 'home':return leave(()=>{backState=null;visit('/settings')});
 case 'discard':closeDialog();dirty=false;return pendingLeave?.();
 case 'list':return leave(()=>{from=base;scrollPlace=0;backState=null;visit(base)});
 case 'back':return leave(backToList);
 case 'returnEditor':return leave(resumeEditor);
 case 'visit':return holdEditor(()=>openDoc(k,l));
 case 'doc':closeDialog();return openDoc(k,l);
 case 'create':{
  rememberList();let p=new URLSearchParams();for(let key of ['module','obj','plan'])if(filters[key]?.length)p.set(key,filters[key].join('|'));return visit(base+'/new'+(p.size?'?'+p:''))}
 case 'choose':if(read)return;return create(i,(pickerFilters.plan||[]).filter(p=>planMatch(originals[i],p)));
 case 'related':return modal(event(i),html(records().filter(t=>trigger(t.ref)===i),t=>act('doc:'+t.id,esc(t.name)+'<small>'+esc(readRole(t))+'</small>','option')));
 case 'pickField':return eventChoices(k,el);
 case 'pickValue':return pickEventValue(k,decodeURIComponent(l));
 case 'resetPicker':pickerFilters={};pickerQ='';return render();
 case 'peek':return peek(k,l);
 case 'tab':return changeListTab(i);
 case 'eventTemplates':return showEventTemplates(i);
 case 'retry':loadState='';return grid();
 case 'sortMenu':return menu(el,Object.entries(sortOptions()).map(([v,label])=>act('sort:'+v,label+(sort===v?ic('check-outlined','mini'):''),'option between')).join(''));
 case 'sort':sort=k;return refresh();
 case 'page':number=i;checked.clear();refresh(false);return window.scrollTo(0,0);
 case 'moreCh':extraRows.has(k)?extraRows.delete(k):extraRows.add(k);return grid();
 case 'toggleFilters':panel=!panel;drawFilters();if(panel&&!openedFilters.length)fieldsMenu();return;
 case 'fields':return fieldsMenu();
 case 'pickFilter':if(openedFilters.includes(k))return removeFilter(k);openedFilters.push(k);drawFilters();return valuesMenu(k);
 case 'filter':return valuesMenu(k);
 case 'remove':return removeFilter(k);
 case 'reset':query='';$('[data-k=query]').value='';
 case 'clearAll':filters={};filterNotice='';openedFilters=[];noSuggest=false;panel=false;return refresh();
 case 'uncheck':checked.clear();return grid();
 case 'fresh':closeDialog();return openDoc(t.id,ch);
 case 'rename':rename=true;$('#head').innerHTML=heading(t);return $('[data-k="rename"]').select();
 case 'plans':return menuPlans(el);
 case 'roles':return menu(el,roleOpts(t).map((r,i)=>['role:'+i,r]));
 case 'role':varSearch='';groupState.clear();t.ref=group(t.ref)[i];t.roles=[role(t.ref)];let excluded=t.rules.filter(r=>!ruleAllowed(t,r));if(excluded.length){t.rules=t.rules.filter(r=>!excluded.includes(r));toast('Убраны несовместимые условия · '+excluded.map(r=>r.field).join(', '))}t.resolve=false;syncType(t);changed();return render();
 case 'about':return modal(event(t.ref),line('Модуль',esc(raw(t).module))+line('Объект',esc(raw(t).obj))+note(esc(dateLine(t)))+html(group(t.ref).filter(j=>j!==t.ref),j=>act('visit:'+j,esc(role(j)))),btn('close','Готово'));
 case 'openRelations':closeDialog();case 'relations':if(t.ref===154)showRelations(t);return;
 case 'useRelations':if(read||t.ref!==154)return;
 t.selectedRelations=relationLabels.filter(([k])=>!unavailableRelation(k)&&$('[data-k="relation:'+k+'"]').checked).map(([k])=>k);closeDialog();changed();render();return;
 case 'who':if(t.ref===154)return showRelations(t);
 return modal('Как определяется получатель',note(esc(readRole(t)))+'<p>Если нужная роль не назначена или у человека нет доступа, сообщение пропускается. </p>'+html(group(t.ref).filter(j=>j!==t.ref),j=>act('visit:'+j,esc(role(j)))),btn('close','Готово'));
 case 'extra':return conditionsDialog(t);
 case 'applyExtras':return applyConditions(t);
 case 'resetExtras':for(const el of $$('dialog [data-k^="extra:"]'))el.value='';syncReset();return;
 case 'ch':return changeChannel(k);
 case 'otherChannels':return menu(el,allC.filter(c=>!avail(c)&&supports(t,c)&&(saved(t,c)||t.ref===383)).map(c=>['ch:'+c,channel(c)]));
 case 'addChannel':return menu(el,allowedChannels(t).filter(c=>c!==ch&&!saved(t,c)&&!t.channels.includes(c)&&!additions.includes(c)&&!(c===N&&[41,67].includes(t.ref))).map(c=>['add:'+c,channel(c)]));
 case 'add':return changeChannel(k,true);
 case 'preview':return preview();
 case 'test':return startTest(t);
 case 'sendDemo':return sendDemo(t);
 case 'changeTestUser':return chooseTestUser();
 case 'testUser':return selectTestUser(i);
 case 'clearImpossible':t.rules=t.rules.filter(r=>ruleAllowed(t,r)&&allowedValues(t,r.field).length);t.resolve=false;closeDialog();changed();return render();
 case 'ru':cursor=null;lang='ru';return render();
 case 'copyText':t.texts[ch]=copy(originals[t.ref].texts[ch]);t.copyFrom=ch;changed();return render();
 case 'sampleMail':t.texts[E].base={title:'Вам назначена стажировка',body:'<p>Здравствуйте, {{user_firstname}}! Откройте план <a href="{{{assigned_plan_link}}}">„{{plan_name}}“</a> и выполните задания до {{{plan_finish_at}}}.</p>'};changed();return render();
 case 'safePush':return replacePush(t,k);
 case 'editPush':{
  const cause=pushProblem(t,true);closeDialog();if(cause)focusPush(cause);return
 }
 case 'fix':t.texts[P].base={title:trigger(t.ref)===117?'Вам назначен план':'Есть обновление',body:trigger(t.ref)===117?'Откройте план в приложении':'Откройте приложение'};if(trigger(t.ref)===117)t.target='План сотрудника';t.legacy=t.legacy.filter(c=>c!==P);changed();return render();
 case 'convert':t.legacy=t.legacy.filter(c=>c!==M);changed();return render();
 case 'own':originalMode[mailKey()+k]=true;t.texts[ch][lang][k]=ch===E?effective(t,ch,k,lang)[0]:clean(effective(t,ch,k,lang)[0]);changed();return render();
 case 'restore':t.texts[ch][lang].body=backups[mailKey()];changed();return render();
 case 'showVars':case 'hideVars':return toggleVariables(a==='showVars');
 case 'clearVars':{const input=$('[data-k=varSearch]');varSearch=input.value='';refreshVariables(true);input.focus({preventScroll:true});return}
 case 'inject':return insert(k);
 case 'data':return modal('Данные запроса',note('Только просмотр. Адрес получателя заменён примером.')+'<pre>'+esc(JSON.stringify(payload(t,substitute(effective(t,J,'title')[0],t),substitute(effective(t,J,'body')[0],t)),null,2))+'</pre>',btn('close','Закрыть'));
 case 'saveOff':
  if(read||!canSwitch(t)||!blockingMatch(conflicts(t)))return
  t.on=false;t.resolve=false;changed();render();return submit()
 case 'save':return submit();
 case 'confirmSave':closeDialog();return submit(true);
 case 'confirmStatus':return confirmStatus();
 case 'connect':if(denied)return visit('/settings/mail');connectCh=k;returnUrl=page==='card'?docURL():'';returnY=scrollY;page='connect';updateHash('/settings/mail',false);render();return window.scrollTo(0,0);
 case 'connection':connectCh=[E,M,J,S][i];return render();
 case 'tryConnect':return toast('Демонстрационная проверка завершена');
 case 'saveConnect':if(!manage)return;db.connections[connectCh]=$('[data-k=connected]').checked;save();toast('Демонстрационное подключение сохранено');
 case 'returnConnect':if(!returnUrl)return visit('/settings');page='card';updateHash(returnUrl);render();return window.scrollTo(0,returnY);
 default:return
 }
}


document.addEventListener('pointerdown',e=>{
 if(e.target.closest('.ftrigger')&&!e.target.closest('button')){e.preventDefault();e.target.closest('.ftrigger').querySelector('.fmain').click();return}
 if(!e.target.closest('#pop')&&$('#pop').firstChild&&e.target.closest('[data-a]')!==menuEl)closePop();
 if(e.target.closest('[data-a^="format:"],[data-a^="inject:"],[data-a="link"]'))e.preventDefault()
});
document.addEventListener('click',e=>{
 const groupHeading=e.target.closest('#variables summary');
 if(groupHeading&&!norm(varSearch)){
  const section=groupHeading.parentElement;
  groupState.set(section.dataset.group,!section.open)
 }
 let button=e.target.closest('button[data-a],[role=button][data-a]');
 if(button){if(!button.disabled)handleAction(button.dataset.a,button);return}
 let entry=e.target.closest('.item[data-event]');if(entry&&entry.querySelector('button'))return showEventTemplates(+entry.dataset.event);
 let tr=e.target.closest('.item[data-row]');if(tr&&!e.target.closest('label,input,a,button'))openDoc(tr.dataset.row)
});
document.addEventListener('toggle',e=>{
 if(e.target.matches?.('.writing details'))refreshVariables();

},true);
document.addEventListener('selectionchange',()=>{
 const field=document.activeElement;
 if(field?.matches('[data-k^="text:"]'))remember(field);
});
document.addEventListener('keydown',e=>{
 if(e.target.closest('#variablePanel')&&!e.isComposing){
  const input=$('[data-k=varSearch]'),items=$$('#variables details[open] .variable');
  if(e.key==='Escape'){
   e.preventDefault();
   if(varSearch){input.value=varSearch='';refreshVariables(true);input.focus({preventScroll:true})}
   else if(variableField())refocus();
   return
  }
  if(e.target===input&&e.key==='Enter'){e.preventDefault();items[0]?.click();return}
  if((e.target===input||items.includes(e.target))&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();const step=e.key==='ArrowDown'?1:-1;
   (items[items.indexOf(e.target)+step]||input).focus();return;
  }
 }

 if($('#pop').firstChild&&e.key==='Escape'){e.preventDefault();closePop();return}
 if($('#pop').firstChild&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();
  const opts=document.querySelectorAll('.menu button:not(:disabled),.menu input:not(:disabled)');
  const i=Array.from(opts).indexOf(document.activeElement);
  opts[(i+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();return
 }
 if(e.target.dataset.k==='rename'&&['Enter','Escape'].includes(e.key)){e.preventDefault();e.target.blur()}
 if(e.key==='Enter'&&e.target.matches('[role=button][data-a]')){e.preventDefault();e.target.click()}
});
$('dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
document.addEventListener('focusout',e=>{
 let el=e.target;remember(el);
 if(el.dataset.k==='rename'&&rename){
  rename=false;const group=el.closest('.titlegroup');
  if(group){const view=document.createElement('div');view.innerHTML=heading(work);group.replaceWith(view.querySelector('.titlegroup'))}
 }
});
for(let evt of ['focusin','keyup','mouseup'])document.addEventListener(evt,e=>{if(e.target.matches('[data-k^="text:"]'))remember(e.target)});
document.addEventListener('paste',e=>{
 if(e.target.isContentEditable){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
});
document.addEventListener('drop',e=>{if(e.target.closest('[contenteditable]'))e.preventDefault()});
document.addEventListener('input',e=>{
 let n=e.target,v=n.value,t=work,[a,k]=n.dataset.k?.split(':')||[];
 if(n.id==='sidefind')return $('#sideitems').innerHTML=v?html(['Шаблоны уведомлений','Каналы отправки'].filter(x=>norm(x).includes(norm(v))),s=>act(s.startsWith('Ш')?'list':'connect:email',s,'option')):'';
 switch(a){
 case 'testSearch':return showTestUsers(v);
 case 'description':t.descr=v;return changed();
 case 'rename':autoTitle=false;t.customName=true;t.name=v;return changed();
 case 'query':query=v;return refresh();
 case 'pickerQ':pickerQ=v;return eventRows();
 case 'fquery':$('.menu .choices').innerHTML=valueOptions(k,v);positionMenu();return;
 case 'varSearch':varSearch=v;return refreshVariables(true);
 case 'text':{
 let o=t.texts[ch][lang],old=o[k]||'';
 if(k==='body'&&old&&!formatIssue(old))backups[mailKey()]=old;
 o[k]=v;
 if(k==='body'&&o.body.trim()&&ch===M)t.legacy=t.legacy.filter(v=>v!==M);
 remember(n);return changed()}
 case 'partText':t.blocks[+k].body[ch]=v;return changed();
 case 's':t.s[k]=k==='days'?v.split(',').map(x=>x.trim()):v;t.s.own=true;changed();return;
 }
});
document.addEventListener('change',e=>{
 let n=e.target,[a,k,l]=n.dataset.k?.split(':')||[],on=n.checked,v=n.value,t=work;
 switch(a){
 case 'testChannel':case 'testLocale':case 'testExample':return testSummary();
 case 'enabled':
  if(canSwitch(t)){t.on=on;changed();render();$('[data-k=enabled]')?.focus({preventScroll:true})}
  return;
 case 'status':n.checked=!on;return requestStatus([k],on);
 case 'bulkStatus':n.checked=true;return requestStatus([...checked],false);
 case 'row':on?checked.add(k):checked.delete(k);return grid();
 case 'fv':return setFilter(k,decodeURIComponent(l),on);
 case 'all':$$('[data-k^="row:"]:not(:disabled)').forEach(el=>{let id=el.dataset.k.split(':')[1];on?checked.add(id):checked.delete(id)});return grid();
 case 'per':per=Number(v);return refresh();

 case 'relation':return;
 case 'plan':{let arr=k==='all'?[]:toggleIn(plan(t),k,on);setPlan(t,arr);closePop();changed();render();$('[data-a=plans]')?.focus({preventScroll:true});return}
 case 'extra':return syncReset();
 case 'element':{
 let key='Тип элемента';t.rules=t.rules.filter(r=>r.field!==key);if(v)t.rules.push({field:key,op:'равно',values:[v]});t.resolve=false;break}
 case 'use':if(read||t.ref===159||!avail(ch))return;t.channels=toggleIn(t.channels,ch,on);if(!on)additions=uniq([...additions,ch]);if(!on&&ch===E)t.resolve=false;break;
 case 'resolve':t.resolve=on;break;
 case 'target':t.target=v;break;
 case 'lang':lang=v;cursor=null;backups[mailKey()]=t.texts[ch][lang].body||'';return render();
 case 'alt':alt=v;return preview();
 case 'previewLang':previewLang=v;return preview();
 case 'block':t.blocks[+k].include=on;showDigest=true;break;
 case 'part':t.blocks[+k][l]=on;showDigest=true;break;
 case 's':return;
 default:return
 }
 changed();render()
});
window.addEventListener('storage',e=>{if(e.key!==cfgKey||!e.newValue)return;db=JSON.parse(e.newValue);if(page==='card'&&!work.new&&live(work.id).version!==work.version)conflictDialog();else if(page==='list')grid()});
window.addEventListener('popstate',()=>{
 if(page==='card'&&dirty){let dest=location.hash.slice(1)||base;updateHash(work.new?base+'/new?event='+work.ref:docURL());return leave(()=>visit(dest,true))}
 if(page==='connect'&&returnUrl){page='card';return render()}
 closeDialog();closePop();boot();if(page==='list')window.scrollTo(0,scrollPlace)
});
window.addEventListener('beforeunload',e=>{if(dirty&&page==='card'&&!params.has('qa')){e.preventDefault();e.returnValue=''}});
if(get(route().split('/').pop())){try{const last=JSON.parse(sessionStorage.getItem(cfgKey+'-list'));if(last?.from?.startsWith(base+'?')){from=last.from;scrollPlace=last.scrollPlace;panel=last.panel}}catch{}}
renderShell();boot()
