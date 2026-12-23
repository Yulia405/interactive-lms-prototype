const listPath=()=>base+'?'+new URLSearchParams(Object.entries({q:query,tab:tab||'',sort,page:number>1?number:'',size:per!==20?per:'',...Object.fromEntries(Object.entries(filters).filter(([k,a])=>a.length).map(([k,a])=>[k,a.join('|')]))}).filter(([k,v])=>v!==''));
function initList(){let p=qp();query=p.get('q')||'';tab=+p.get('tab')||0;sort=Object.hasOwn(sortOptions(),p.get('sort'))?p.get('sort'):'';number=Math.floor(+p.get('page'))||1;per=+p.get('size')||20;filters={};for(let k of filterKeys())if(p.get(k))filters[k]=p.get(k).split('|');checked.clear();filterNotice=''}
const switchTabs=(labels,v,k='tab')=>`<div class="tabs">${html(labels,(l,i)=>act(k+':'+i,l,i===v?'current':''))}</div>`;
const empty=(h,p,b='')=>`<div class="empty"><h2>${h}</h2><p class="muted">${p}</p>${b}</div>`;

let filters={},tab=0,sort='',number=1,per=20,query='',checked=new Set(),highlight='',scrollPlace=0,from='',openedFilters=[],panel=false,noSuggest=false,filterNotice='',pickerQ='',pickerFilters={},extraRows=new Set(),hiddenNew='',loadState=demo;
const tabs=['Все','Включены','Выключены','События'];
const filtersNames={module:'Модуль',plan:'Тип плана',obj:'Объект',event:'Событие',to:'Получатель',channel:'Канал',when:'Когда отправлять',language:'Переводы',elt:'Тип элемента'};
const ftitle=k=>k==='channel'&&tab===2?'Есть текст для':filtersNames[k],labelVal=(k,v)=>k==='channel'?short[v]:k==='plan'?typeNames[v]:v;
function match(t,k,values,f=filters){
 const x=raw(t);
 return values.some(v=>({
 module:()=>v===x.module,obj:()=>v===x.obj,plan:()=>planMatch(t,v),event:()=>directoryName(t.ref)===v,to:()=>t.roles.includes(v),
 channel:()=>t.ref===159?tab===0&&v===E:tab===2?saved(t,v):active(t)&&t.channels.includes(v)&&(f.plan?.length?f.plan:[null]).some(p=>inScope(t,p,v,f)),
 when:()=>kind(t.ref)===v,language:()=>v===(x.lang.length?'Есть':'Нет'),elt:()=>allowedValues(t,'Тип элемента').includes(v)
 }[k]?.()??true))
}
const fits=(t,f)=>Object.entries(f).every(([k,v])=>!v.length||match(t,k,v,f));
function filtersFor(k,f=filters){
 if(page==='list'&&isDirectory())return directoryChoices(k,f);
 let tests=['module','plan','obj','event'],n=tests.indexOf(k);
 let rs=records().filter(t=>tests.slice(0,n<0?4:n).every(p=>!f[p]?.length||match(t,p,f[p])));
 let props={module:()=>rs.map(t=>raw(t).module),plan:()=>planTypes.filter(p=>rs.some(t=>planMatch(t,p))),obj:()=>rs.map(t=>raw(t).obj),event:()=>rs.map(t=>directoryName(t.ref)),to:()=>rs.flatMap(t=>t.roles),channel:()=>allC,when:()=>rs.map(t=>kind(t.ref)),language:()=>['Есть','Нет'],elt:()=>rs.flatMap(t=>availableRules(t)['Тип элемента']||[])};
 let list=uniq(props[k]());return ['channel','plan'].includes(k)?list:list.sort((a,b)=>a.localeCompare(b,'ru'))
}
function filterRows(f=filters,q=query,tabNum=tab){
 let term=norm(q).replace(/^№\s*/,''),out=[];
 for(let t of records()){
  if((tabNum===2&&t.ref===159)||(tabNum===1&&!active(t))||(tabNum===2&&active(t))||!fits(t,f))continue;
  let x=raw(t),rank=0;
  if(term&&term!==String(t.ref)&&!norm(t.name+' '+shortName(t)).includes(term)){
    if(/^\d+$/.test(term))continue;
    rank=1;let words=[x.module,x.obj,x.key,event(t.ref),directoryName(t.ref),scope(t),...t.roles,...x.vars,...x.vars.map(key=>nameVar(key,t))].join(' ');
    if(!norm(words).includes(term)){rank=2;if(!allC.some(c=>Object.values(t.texts[c]).some(z=>z&&norm(clean((z.title||'')+' '+(z.body||''))).includes(term))))continue}
  }
  out.push({t,rank})
 }
 return out.sort((a,b)=>f.plan?.includes('preboarding')&&(a.t.ref===383||b.t.ref===383)?+(b.t.ref===383)-+(a.t.ref===383):sort==='event'?event(a.t.ref).localeCompare(event(b.t.ref),'ru'):sort==='name'?a.t.name.localeCompare(b.t.name,'ru'):sort==='on'?+active(b.t)-+active(a.t):sort==='modified'?(b.t.modified||'').localeCompare(a.t.modified||''):a.rank-b.rank)
}
const sortNames={'':'По умолчанию',name:'По названию',event:'По событию',on:'По статусу',modified:'По дате изменения'};
const filterCount=()=>openedFilters.filter(k=>filters[k]?.length).length;
function triggerBtn(k,label,value='',open=false,hint=''){
 const top=k==='toggleFilters',field=k.split(':')[1];
 const postfix=value?'<span class="postfix">'+esc(value)+'</span>':'';
 const main=act(k,(top?ic('filter','mini'):'')+esc(label)+postfix,'fmain','title="'+esc(hint||label)+'" aria-expanded="'+open+'"');
 const reset=top&&!value?'':icon(top?'clearAll':'remove:'+field,'cross-outlined',top?'Сбросить все фильтры':'Убрать фильтр «'+label+'»');
 return '<div class="ftrigger '+(value?'applied':'')+'">'+main+reset+'</div>'
}
function drawFilters(){
 $('#ft').innerHTML=triggerBtn('toggleFilters','Фильтры',filterCount(),panel);
 $('#sorter').innerHTML=act('sortMenu',ic('arrow-up-down-outlined','mini')+esc(sortOptions()[sort])+down,'sort-choice','aria-label="Сортировка · '+esc(sortOptions()[sort])+'" aria-expanded="false"');
 $('#strip').innerHTML=(panel?row(...openedFilters.map(k=>{
  const values=(filters[k]||[]).map(v=>labelVal(k,v)),l=values[0]||'';
  const display=(l.length>30?l.slice(0,27)+'...':l)+(values.length>1?' и ещё '+(values.length-1):'');
  return triggerBtn('filter:'+k,ftitle(k),display,false,ftitle(k)+' '+values.join(', '))
 }),act('fields',plus+'Фильтр','link add-filter','aria-expanded="false"')):'')+(filterNotice?'<small role="status">'+esc(filterNotice)+'</small>':'')
}
function fieldMenuAnchor(k){return $('[data-a="filter:'+k+'"]')}
function fieldsMenu(){
 const field=k=>act('pickFilter:'+k,esc(ftitle(k))+(openedFilters.includes(k)?ic('check-outlined','mini'):''),'option between','aria-pressed="'+openedFilters.includes(k)+'"');
 const available=filterKeys().filter(k=>!openedFilters.includes(k)&&filtersFor(k).length);
 const secondary=['language','elt'];
 const group=(title,keys)=>keys.length?(title?'<small>'+title+'</small>':'')+html(keys,field):'';
 menu($('[data-a="fields"]'),group('Выбранные',openedFilters)+group(openedFilters.length?'Другие фильтры':'',available.filter(k=>!secondary.includes(k)))+group('Дополнительно',available.filter(k=>secondary.includes(k))))
}
let valuesOrder=[];
function valuesMenu(k){
 const selected=filters[k]||[];
 valuesOrder=uniq([...selected,...filtersFor(k)]);
 menu(fieldMenuAnchor(k),(valuesOrder.length>9?find('fquery:'+k,'','Поиск'):'')+'<div class="stack choices">'+valueOptions(k,'')+'</div>');
}
function valueOptions(k,needle){
 const a=filters[k]||[];
 return valuesOrder.filter(v=>norm(labelVal(k,v)).includes(norm(needle))).map(v=>check('fv:'+k+':'+encodeURIComponent(v),esc(labelVal(k,v)),a.includes(v))).join('')||'<small>Ничего не найдено</small>'
}
function removeFilter(k){
 delete filters[k];openedFilters=openedFilters.filter(v=>v!==k);
 if(k==='plan')noSuggest=true;
 if(k==='module'){
  if(!filters.plan?.length)openedFilters=openedFilters.filter(v=>v!=='plan');
  noSuggest=false;
 }
 filterNotice='';refresh();
 if(panel&&!openedFilters.length)fieldsMenu();else $('[data-a=fields]')?.focus({preventScroll:true})
}
function setFilter(k,v,on){
 filters[k]=toggleIn(filters[k]||[],v,on);filterNotice='';
 if(!filters[k].length){closePop();return removeFilter(k)}
 if(k==='module'&&!filters.module.includes('Адаптация'))noSuggest=false;
 for(let p of isDirectory()?['obj']:['plan','obj','event','elt']){
  if(p===k)continue;
  const allowed=filtersFor(p);
  const a=filters[p]||[],rest=a.filter(v=>allowed.includes(v));
  if(rest.length!==a.length){
   filterNotice+='Сняты несовместимые значения фильтра «'+ftitle(p)+'». ';
   if(rest.length)filters[p]=rest;else delete filters[p]
  }
  if(!allowed.length||a.length&&!rest.length)openedFilters=openedFilters.filter(v=>v!==p)
 }
 if(!isDirectory()&&filters.module?.includes('Адаптация')&&!noSuggest&&!openedFilters.includes('plan'))openedFilters.push('plan');
 // Keep the open list and its focus, order, scroll position and search input.
 refresh();menuEl=fieldMenuAnchor(k);
 menuEl.setAttribute('aria-expanded','true');positionMenu()
}
function listHTML(){
 return back('Настройки платформы','home')+'<div class="between heading"><h1>Шаблоны уведомлений</h1>'+(read?'':btn('create',plus+'Создать шаблон','primary'))+'</div><div id="tabrow"></div><div class="searchrow list-tools">'+find('query',query,isDirectory()?'Найти событие, модуль или объект':'Найти по названию, событию или тексту')+'<div id="sorter"></div><div id="ft"></div></div><div id="strip"></div><div id="grid"></div>'
}
function pills(t){
 let on=active(t)||t.ref===159,arr=t.ref===159?[E]:on?t.channels:allC.filter(c=>saved(t,c)&&supports(t,c)),moreCount=arr.length-3;
 return row(!on&&arr.length?'<small>Тексты</small>':'',...arr.slice(0,extraRows.has(t.id)?6:3).map(c=>act('doc:'+t.id+':'+c,short[c],'chan '+(on?'on':''),'aria-label="'+esc((on?'Открыть ':'Открыть текст · ')+short[c]+' · '+t.name)+'" title="'+esc(channel(c))+'"')),moreCount>0?act('moreCh:'+t.id,extraRows.has(t.id)?'Свернуть':'ещё '+moreCount):'',!arr.length?'—':'')
}
function pagination(max){
 if(max<=1)return '';
 const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
 const first=number<=4,last=number>=max-3;
 const pages=max<=9?range(1,max):first?[1,2,3,4,5,null,max]:last?[1,null,...range(max-4,max)]:[1,null,...range(number-2,number+2),null,max];
 const arrow=forward=>act('page:'+(number+(forward?1:-1)),ic('chevron-down-outlined','mini '+(forward?'right':'left')),'page-item','aria-label="'+(forward?'Следующая страница':'Предыдущая страница')+'"');
 return '<nav class="pager" aria-label="Страницы '+(isDirectory()?'событий':'шаблонов')+'">'+(number>1?arrow(false):'')+
  html(pages,v=>v?act('page:'+v,v,'page-item','aria-label="Страница '+v+'" '+(number===v?'aria-current="page"':'')):'<span class="page-item" aria-hidden="true">...</span>')+
  (number<max?arrow(true):'')+'</nav>'
}
function grid(){
 for(const id of checked)if(!get(id)||!active(get(id))||!canSwitch(get(id)))checked.delete(id);
 const rs=records(),on=rs.filter(active).length;
 $('#tabrow').innerHTML=switchTabs(tabs.map((x,i)=>x+' <span>'+[rs.length,on,rs.filter(t=>!active(t)&&t.ref!==159).length,directory.length][i]+'</span>'),tab);
 const total=$('#tabrow [data-a="tab:0"]')
 total.title='В общее число входит одно служебное письмо'
 total.setAttribute('aria-description',total.title)
 drawFilters();
 if(isDirectory())return directoryGrid(rs);
 const found=filterRows(),n=found.length,max=Math.max(1,Math.ceil(n/per));
 number=Math.min(max,Math.max(1,number));
 const part=found.slice((number-1)*per,number*per);
 const hint=hiddenNew&&!part.some(r=>r.t.id===hiddenNew)?note('Новый шаблон вне текущей выборки. '+act('doc:'+hiddenNew,'Открыть созданный шаблон')):'';
 if(['loading','error'].includes(loadState))return $('#grid').innerHTML=loadState==='loading'?''+loadingRows(false)+'':empty('Не удалось загрузить шаблоны','Проверьте соединение',btn('retry','Повторить'));
 if(!n)return $('#grid').innerHTML=hint+empty('Ничего не найдено','Измените запрос или условия поиска.',row(tab?btn('tab:0','Показать во всех статусах'):'',btn('reset','Очистить запрос и фильтры')));
 const selectable=t=>canSwitch(t)&&active(t),available=part.filter(({t})=>selectable(t));
 const showSelection=!read&&available.length>0;
 const all=available.length>0&&available.every(({t})=>checked.has(t.id));
 const bulk=checked.size?'<div class="bulk">'+row('Выбрано '+checked.size,'<label class="choice"><input class="sw" type="checkbox" role="switch" checked data-k="bulkStatus">Отправка для выбранных</label>',act('uncheck','Снять выбор'))+'</div>':'';
 const th='<div class="tr th">'+(!showSelection?'':check('all','',all,!available.length))+'<span>Шаблон</span><span>Кому</span><span>Когда</span><span>Каналы</span><span>Статус</span><span></span></div>';
 $('#grid').innerHTML=hint+bulk+'<div class="table '+(showSelection?'':'readonly')+'">'+th+html(part,({t})=>{
  const x=raw(t),meta=uniq([x.module,x.obj,audience(t)]).join(' · ');
  const exceptions=active(t)?conflicts(t).filter(r=>r.existing).map(r=>r.z):[];
  const select=!showSelection?'':t.ref===159?'<span></span>':check('row:'+t.id,'',checked.has(t.id),!selectable(t));
  const title=act('doc:'+t.id,esc(shortName(t)),'namebtn','title="'+esc(t.name)+'"');
  const desc='<small>'+esc(isPart(t)?'Часть сводки · '+meta:meta)+'</small>';
  const special=html(exceptions,z=>{
   const channel=t.channels.find(c=>z.channels.includes(c)&&(!filters.channel?.length||filters.channel.includes(c)))
   if(!channel||filters.plan?.length&&!filters.plan.some(p=>planMatch(z,p)))return ''
   const split=internshipSplit(z)
   const hint=split&&channel===E&&inScope(t,'internship',E)?
    'Стажёрам '+split.subset+' — отдельное письмо':
    short[channel]+' отдельно · '+audience(z)
   const details=split&&channel===E&&inScope(t,'internship',E)?'<small>Это письмо — стажёрам '+split.rest+'.</small>':''
   return details+act('doc:'+z.id+':'+channel,esc(hint))
  });
  const summary=when(t)+(adjustable(t)&&t.s.time?' · '+t.s.time:'');
  return '<div class="tr item '+(highlight===t.id||checked.has(t.id)?'selected':'')+'" data-row="'+t.id+'">'+select+
   '<div>'+title+desc+special+'</div><div>'+esc(readRole(t))+'</div><div>'+esc(summary)+'</div><div>'+pills(t)+'</div>'+
   statusControl(t,true)+icon('peek:'+t.id,'eye-outlined','Быстрый просмотр · '+t.name)+'</div>'
 })+'</div>'+pagination(max);
 if(showSelection){
  $$('input[data-k^="row:"]').forEach(n=>{
   const t=get(n.dataset.k.split(':')[1]);
   n.setAttribute('aria-label','Выбрать · '+t.name);
   if(!selectable(t))n.closest('label').title='Можно выбрать только активные редактируемые шаблоны'
  });
  const selectAll=$('input[data-k="all"]');
  selectAll.setAttribute('aria-label','Выбрать доступные активные шаблоны на странице');
  selectAll.indeterminate=!all&&available.some(({t})=>checked.has(t.id))
 }
}
function refresh(reset=true){
 if(reset){number=1;checked.clear()}
 grid();history.replaceState(null,'','#'+listPath())
}
function picker(){
 return back('Шаблоны уведомлений')+'<h1>Выберите событие</h1><div class="searchrow event-tools">'+find('pickerQ',pickerQ,'Что произошло?')+'<div id="pickerfilters" class="flex"></div></div><div id="events"></div>'
}
function eventRows(){
 $('#pickerfilters').innerHTML=['module','plan','obj'].map(k=>{
  const choices=filtersFor(k,pickerFilters);
  const selected=pickerFilters[k]||[];
  const label=selected.map(v=>labelVal(k,v)).join(', ');
  return act('pickField:'+k,'<span>'+esc(label||filtersNames[k])+'</span>'+down,'sort-choice','aria-expanded="false" aria-label="'+esc(filtersNames[k]+(label?' · '+label:''))+'" '+(choices.length?'':'disabled'))
 }).join('');
 let hints={118:'После срока. Получатель — сотрудник, руководитель или помощники плана.',134:'Напомнить руководителю или помощникам до завершения плана.',117:'Сразу после назначения. Можно уведомить сотрудника, руководителя или помощников плана.',131:'Напоминать по интервалу от даты начала, пока план не выполнен и срок не истёк.',383:'Кандидат получит персональную ссылку для входа в план.',38:'Сообщить сотруднику о назначении курса. Для отложенного назначения учитывается дата старта.'};
 let list=uniq(records().map(t=>trigger(t.ref))).filter(i=>{let t=originals[i];return i!==159&&!isPart(t)&&!locked(t)&&fits(t,pickerFilters)&&norm([i,event(i),hints[i],...group(i).flatMap(j=>[j,library[j].name,role(j)]),raw(t).module,raw(t).obj,t.name].join(' ')).includes(norm(pickerQ))});
 if(pickerFilters.plan?.includes('preboarding'))list.sort((a,b)=>+(b===383)-+(a===383));
 $('#events').innerHTML=html(list,i=>{let t=originals[i],n=records().filter(z=>trigger(z.ref)===i).length;
 const duplicated=source.templates.some(x=>trigger(x.id)!==i&&event(x.id)===event(i))
 const label=duplicated?event(i)+' · '+(group(i).length>1?roleOpts(t).join(' или '):t.name.split(' · ')[1]||readRole(t)):event(i);
 return '<div class="between evrow">'+act('choose:'+i,'<b>'+esc(label)+'</b><small>'+esc(hints[i]||[raw(t).module,raw(t).obj,when(t),...(duplicated?['№'+i]:[])].join(' · '))+'</small>','evpick','aria-label="'+esc(label)+'"')+act('related:'+i,n+' '+(n===1?'шаблон':n<5?'шаблона':'шаблонов'))+'</div>'})||empty('Событие не найдено','Попробуйте другой запрос.',btn('resetPicker','Сбросить'))
}

function eventChoices(k,anchor){
 const choices=filtersFor(k,pickerFilters);
 const selected=pickerFilters[k]||[];
 const option=(value,label)=>act('pickValue:'+k+':'+encodeURIComponent(value),esc(label)+((value?selected.includes(value):!selected.length)?ic('check-outlined','mini'):''),'option between');
 menu(anchor,option('','Все · '+filtersNames[k].toLowerCase())+html(choices,v=>option(v,labelVal(k,v))))
}
function pickEventValue(k,v){
 if(v)pickerFilters[k]=[v];else delete pickerFilters[k];
 for(const p of ['plan','obj']){
  const valid=filtersFor(p,pickerFilters);
  if(pickerFilters[p])pickerFilters[p]=pickerFilters[p].filter(x=>valid.includes(x))
 }
 eventRows();
 $('[data-a="pickField:'+k+'"]')?.focus({preventScroll:true});
}

function loadingRows(dir){return '<div role="status" aria-label="'+(dir?'Загружаем события':'Загружаем шаблоны')+'" class="table '+(dir?'directory':'readonly')+'">'+Array.from({length:8},(_,j)=>'<div aria-hidden="true" class="tr item">'+Array.from({length:dir?4:6},(_,k)=>'<div class="skeleton"></div>').join('')+'</div>').join('')+'</div>'}
