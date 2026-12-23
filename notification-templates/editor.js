const roleOpts=t=>uniq(group(t.ref).map(role)),who=t=>t.roles.includes(leader)||t.roles[0]==='Руководитель'?'Олег':t.roles.includes(helper)?'Ирина':'Анна';
function availableRules(t){
 let x=raw(t),fields={},p=()=>{fields['Тип плана']=allowedPlan(t).map(k=>[k,typeNames[k]])};
 if(allowedPlan(t).length)p();
 if(x.obj==='План'){fields['Есть руководитель']=['Да','Нет'];fields['Есть помощник']=['Да','Нет'];fields['Состояние плана']=['Создан','Начат','Завершён','Возвращён на доработку']}
 if(['Элемент этапа','Задача плана'].includes(x.obj)){if(x.obj!=='Задача плана')fields['Тип элемента']=['Задача','Курс','Программа','Опрос','Материал','Статья','Ссылка'];fields['Этап']=['Знакомство','Первые задачи','Итоги'];fields['Обязательный']=['Да','Нет'];fields['Срок']=['До даты','После даты']}
 if(x.obj==='Контрольная точка')fields['Ответственный']=['Указан','Не указан'];
 if(x.obj==='Курс'){fields['Курс']=['Основы переговоров','Работа с клиентами','Основы продаж'];fields['Форма обучения']=['Очно','Дистанционно'];fields['Обязательный']=['Да','Нет'];fields['Источник назначения']=['Администратор','Автоматически']}
 if(x.obj==='Мероприятие'){fields['Поток']=['Утренний','Вечерний'];fields['Автозапись']=['Да','Нет']}
 if(x.obj==='Оценка 360°')fields['Роль оценщика']=['Коллега','Руководитель'];if(x.obj==='Опрос')fields['Назначение']=['Прямое','В составе курса'];
 if(x.obj==='План развития')fields['Статус ИПР']=['Черновик','На проверке','В работе'];
 if(x.obj==='Раздел программы')fields['Срок']=['До даты','После даты'];
 const id=t.ref,k=trigger(id)
 if(x.obj==='План'){
  // Встроенные ограничения события исключаются до построения формы.
  if([131,134].includes(k))fields['Состояние плана']=k===131?['Создан','Начат']:['Создан','Начат','Возвращён на доработку'];
  else delete fields['Состояние плана'];
  if([115,125,127,132,134,136,139].includes(id))delete fields['Есть руководитель'];
  if([116,128,133,138,147,134,158].includes(id))delete fields['Есть помощник'];
 }
 if([118,170,171,172].includes(k))delete fields['Срок'];
 if([170,171,172].includes(id))return {'Тип плана':fields['Тип плана']};
 if([2333,2334,2335].includes(id))delete fields['Ответственный'];
 if(x.obj==='Оценка 360°')delete fields['Роль оценщика'];
 if(x.obj==='План развития'&&![153,152].includes(id))delete fields['Статус ИПР'];
 if([104,105,106,107].includes(id))delete fields['Срок'];
 if([91,92,93,94,185,186].includes(id))delete fields['Автозапись'];
 if(x.obj==='Курс'&&![38,37,42,43,78,102,103,150,151].includes(id))delete fields['Источник назначения'];
 if([66,150,151].includes(id))delete fields['Обязательный'];
 if([33,34,36,32,54].includes(id))delete fields['Обязательный'];
 return locked(t)||isPart(t)?{}:fields}
const lockedDays={173:'На 14-й и 70-й дни проверки',174:'Каждые 30 дней в черновике',175:'Через 90 дней с найма при отсутствии ИПР',176:'180 дней в работе',179:'За 7 дней до обсуждения',180:'За 7 дней до обсуждения',104:'В день окончания раздела',105:'За 1 день до окончания',106:'За 3 дня до окончания',107:'За 7 дней до окончания',77:'За 15–20 минут до конца тренинга',79:'Через два часа после конца без отметки',60:'За час до начала мероприятия',99:'За час до начала мероприятия'};
const offset=k=>[134,171,167,168,169,389].includes(k),instant=t=>kind(t.ref)==='По событию'&&!lockedDays[t.ref]&&![390,391].includes(t.ref);

const adjustable=t=>t.ref===41||raw(t).mode==='По расписанию'&&![77,79,99,60,108].includes(t.ref);
function dateLine(t){
 const s=t.s,k=trigger(t.ref);
 return ({117:'Сразу после назначения',383:'Сразу после назначения кандидату',131:'Каждые '+s.step+' '+daysWord(s.step)+' от начала плана, пока он не завершён и срок не истёк',135:'На следующий день после срока, затем каждый '+s.step+'-й день от срока',172:'Со следующего дня после срока, затем каждые '+s.step+' '+daysWord(s.step),38:'При назначении курса или в дату отложенного старта',2334:'По будням в '+s.time+', один раз для текущего проверяющего',41:'Один выпуск в день, если в блоках есть данные',2332:'За '+(s.before||0)+' дн. до встречи',2333:'За '+(s.before||0)+' дн. до встречи'})[k]||lockedDays[k]||(offset(k)?(k===168?'Через ':'За ')+s.days.join(', ')+(k===168?' дн. после старта':' дн. до срока'):when(t))
}
function dateError(t){
 let k=trigger(t.ref),s=t.s;
 if(!adjustable(t))return '';
 if([118,131,135,172].includes(k)&&(!Number.isInteger(+s.step)||s.step<1||s.step>3650))return 'Укажите целое число дней от 1 до 3650';
 if(offset(k)&&(!s.days.length||s.days.some(a=>a===''||!Number.isInteger(+a)||a<0||a>365000)||new Set(s.days.map(Number)).size!==s.days.length))return 'Укажите разные целые смещения в днях';
 if([2332,2333].includes(k)&&s.before!==undefined&&(s.before===''||!Number.isInteger(+s.before)||s.before<0))return 'Укажите целое число дней от нуля';
 if(!s.time)return 'Укажите время запуска';
 return ''
}
function timing(t){
 const s=t.s,k=trigger(t.ref),disabled=read?'disabled':'';
 const info=(title,value)=>'<div class="attr schedule-info"><small>'+title+'</small><div>'+esc(value)+'</div></div>';
 if(!adjustable(t))return '<div class="timing">'+info('Когда',dateLine(t))+'</div>';
 const descriptions={
  2334:'По будням, один раз для текущего проверяющего',389:'До срока постановки целей',118:'После срока незавершённых элементов этапа',134:'До даты завершения плана',121:'Пока в активном этапе есть незавершённые элементы',168:'После начала опроса',131:'После начала плана, пока он не завершён и срок не истёк',
  135:'На следующий день после срока, затем с заданным интервалом от даты окончания',
  172:'Со следующего дня после срока ввода задач',
  41:'Ежедневно, если в сводке есть данные',
  2332:'Перед встречей по контрольной точке',2333:'Перед встречей по контрольной точке'
 };
 const nfield=(key,name,value,min)=>field(name,inp('s:'+key,value,name,'number','min="'+min+'" step="1" '+disabled));
 const daysLabel=k===168?'Дней после старта':'Дней до срока';
 let interval=[118,131,135,172].includes(k)?nfield('step','Интервал в днях',s.step,1)
  :offset(k)?field(daysLabel,inp('s:days',s.days.join(', '),daysLabel,'text',disabled))
  :[2332,2333].includes(k)?nfield('before','Дней до встречи',s.before??0,0):'';
 return '<div class="timing">'+info('Когда',descriptions[k]||lockedDays[k]||(offset(k)?'Относительно срока':when(t)))+
  interval+field('Время запуска',inp('s:time',s.time,'Время запуска','time',disabled))+'</div>';
}
const extraFields=t=>Object.entries(availableRules(t)).filter(([k])=>k!=='Тип плана'&&k!=='Тип элемента');
const extraRules=t=>t.rules.filter(r=>!['Тип плана','Тип элемента'].includes(r.field));
const ruleLabel=r=>r.field+' '+(r.op==='равно'?'—':r.op)+' '+r.values.join(', ');
function conditionsDialog(t){
 const fields=extraFields(t), editable=new Set();
 const controls=html(fields,([key,values],i)=>{
  const prior=t.rules.filter(r=>r.field===key);
  // Only a single, recognised condition can be represented by this select.
  if(prior.length&&(prior.length!==1||prior[0].op!=='равно'||prior[0].values.length!==1||!values.includes(prior[0].values[0])))return '';
  editable.add(key);
  return field(key,sel ('extra:'+i,[['','Любое значение'],...values],prior[0]?.values[0]||'',key,read?'disabled':''));
 });
 const old=extraRules(t) .filter(r=>!editable.has(r.field));
 const footer=read||!controls?btn('close','Закрыть','ghost'):
  act('resetExtras','Сбросить')+btn('close','Отмена','ghost')+btn('applyExtras','Применить','primary');
 modal('Дополнительные условия',(ruleProblem(t)&&!read?note('Есть несовместимые условия. '+act('clearImpossible','Убрать их'),'warning'):'')+controls+html(old,r=>note(esc(ruleLabel(r))+' · Только просмотр')),footer);
 $('dialog').classList.add('save-confirm','conditions');
 syncReset();
}
function syncReset(){
 const reset=$('[data-a="resetExtras"]');
 if(reset)reset.disabled=!$$('dialog [data-k^="extra:"]').some(el=>el.value);
}
function applyConditions(t){
 if(read||!$('dialog.conditions[open]'))return;
 const fields=extraFields(t),rules=copy(t.rules);
 for(const el of $$('dialog [data-k^="extra:"]')){
  const key=fields[Number(el.dataset.k.split(':')[1])][0];
  const i=rules.findIndex(r=>r.field===key);
  if(i>=0&&!el.value)rules.splice(i,1);
  else if(i>=0)rules[i].values=[el.value];
  else if(el.value)rules.push({field:key,op:'равно',values:[el.value]});
 }
 closeDialog();
 if(JSON.stringify(rules)===JSON.stringify(t.rules))return;
 t.rules=rules;if(t.resolve) t.resolve=false;changed();render();
 $('[data-a="extra"]')?.focus({preventScroll:true});
}
function ruleArea(t){
 let x=raw(t),hasPlan=allowedPlan(t).length,els=availableRules(t)['Тип элемента'],ex=extraFields(t),r=t.rules.find(a=>a.field==='Тип элемента');
 let val=(label,v)=>'<div class="attr"><small>'+label+'</small>'+v+'</div>';
 let triggerPart=val('Событие',act('about',esc(event(t.ref)),'value')+'<small>'+esc(x.module+' · '+x.obj)+'</small>');
 let kindPart=hasPlan?val('Тип плана',hasPlan===1||read?esc(scope(t)):act('plans',esc(scope(t))+down,'fieldpick','aria-label="Тип плана · '+esc(scope(t))+'"')):'';
 let rolesPart=val('Кому',t.new&&group(t.ref).length>1?act('roles',esc(t.roles.join(', '))+down,'fieldpick'):act('who',esc(t.roles.join(', ')),'value'));
 let hint=trigger(t.ref)===117&&plan(t).includes('preboarding')?note('Для кандидата с персональной ссылкой есть отдельное письмо. '+act('visit:383','Открыть письмо кандидату')):'';
 if(t.ref===154){const selected=t.selectedRelations||[];rolesPart+=val('Связи с сотрудником',act('relations',(selected.length?'Выбрано · '+selected.length:'Все доступные связи')+down,'fieldpick','aria-haspopup="dialog"'));
 if(selected.length&&selected.every(k=>unavailableRelation(k)))hint+=note('Для выбранных связей получатели отчёта не определяются. Проверьте выбор перед сохранением.')}
 const extra=extraRules(t);
 const action=ex.length||extra.length?act('extra',extra.length?'Условия ('+extra.length+')':'Ещё условия','link','aria-haspopup="dialog"'):'';
 const summary=extra.length?'<div class="flex wrap rule-summary">'+html(extra,r=>tag(ruleLabel(r)))+'</div>':'';
 return '<div class="rulearea"><div class="attrs">'+triggerPart+kindPart+rolesPart+(els?val('Тип элемента',sel('element',[['','Все элементы'],...els],r?.values[0],'Тип элемента',read?'disabled':'')):'')+action+'</div>'+summary+hint+timing(t)+'</div>'
}
function replacements(t){
 const matches=conflicts(t),block=blockingMatch(matches)
 const intern=plan(t).length===1&&plan(t)[0]==='internship'
 const shared=z=>t.channels.filter(c=>z.channels.includes(c))
 if(block){
  const z=block.z,c=shared(z).includes(E)?E:shared(z)[0],email=c===E
  const msg=intern&&email&&t.roles.includes(employee)&&!extraRules(t).length&&!extraRules(z).length?
   'Для стажёров уже настроено письмо сотруднику по этому событию. Откройте его или уточните условия.':
   'Условия пересекаются с шаблоном «'+esc(z.name)+'» · '+esc(short[c])+'. Откройте его или уточните условия.'
  const actions=row(act('visit:'+z.id+':'+c,email?'Открыть письмо':'Открыть шаблон','link'),
   !read&&(t.new||dirty||t.on)?act('saveOff','Сохранить выключенным','link'):'')
  return '<div id="duplicate">'+note(msg+actions,'warning')+'</div>'
 }
 const narrower=matches.filter(r=>r.special),existing=matches.filter(r=>r.existing)
 const childNotes=html(existing,({z})=>{
  const split=internshipSplit(z)
  const detail=split&&shared(z).includes(E)&&inScope(t,'internship',E)?
   ' Стажёрам '+split.rest+' по-прежнему подходит этот шаблон. ':' '
  return note(esc(audience(z))+' · '+shared(z).map(c=>short[c]).join(', ')+' по отдельному шаблону.'+detail+act('visit:'+z.id+':'+shared(z)[0],'Открыть вариант'))
 })
 if(!narrower.length)return childNotes
 const split=internshipSplit(t)
 const channels=uniq(narrower.flatMap(({z})=>shared(z))).map(c=>short[c]).join(', ')
 const activeRule=t.resolve&&!t.new&&active(live(t.id))&&live(t.id).resolve
 const descriptions=html(narrower,({z})=>{
  const common='«'+esc(z.name)+'»',overlap=shared(z).map(c=>short[c]).join(', ')
  let rest=''
  if(split&&shared(z).includes(E)&&allowedValues(z,'Есть руководитель').length===2&&!narrower.some(r=>r.z.id!==z.id&&r.z.channels.includes(E)&&plan(r.z).includes('internship')&&!plan(z).length)){
   const other=conflicts(z).find(r=>r.existing&&r.z.id!==t.id&&r.z.channels.includes(E)&&internshipSplit(r.z)?.subset===split.rest)
   const source=other?.z||z
   rest=' Стажёры '+split.rest+' получают письмо по шаблону '+act('visit:'+source.id+':'+E,'«'+esc(source.name)+'»','link')+'.'
  }
  return '<div>'+esc(audience(t)||'Выбранные условия')+' · '+overlap+' · '+(activeRule?'заменяет ':'заменит ')+common+'.'+rest+'</div>'
 })
 if(activeRule)return childNotes+note(descriptions)
 const label=intern&&channels==='Email'&&!extraRules(t).length?'Заменить общее письмо только для стажировки':'Подтвердить замену для выбранных условий · '+channels
 return childNotes+'<div class="replacement">'+descriptions+check('resolve',label,!!t.resolve,read)+(!t.resolve?'<small>Для включения подтвердите замену.</small>':'')+'</div>'
}
function digest(t){
 return fold('Блоки сводки',html(t.blocks,(b,i)=>'<div class="digest">'+check('block:'+i,b.name,b.include,read)+row(...[E,N].map(c=>check('part:'+i+':'+c,short[c],b[c],read||!b.include)))+(b.include?field('Текст · '+short[ch],inp('partText:'+i,b.body[ch],'Текст блока','text',read?'disabled':'')):'')+'</div>'),showDigest)
}
function heading(t){
 const title=rename?inp('rename',t.name,'Название шаблона'):read?'<h1>'+esc(t.name)+'</h1>':'<h1>'+act('rename',esc(t.name||'Укажите название'),'rename','title="Переименовать"')+'</h1>';
 const testable=ch&&!read&&!locked(t)&&![159,383].includes(t.ref);
 const test=testable?act('test',testing?'Отправляем…':'Отправить тест','btn secondary','aria-haspopup="dialog" '+(testing?'disabled':'')):'';
 const actions=read?'':row(test,btn('save','Сохранить','primary',!dirty&&!t.new));
 return '<div class="between headtop">'+back('Шаблоны уведомлений')+(backState?act('returnEditor','Вернуться к редактированию'):'')+'</div><div class="between titleline"><div class="titlegroup">'+title+statusControl(t)+'</div>'+actions+'</div>';
}
function cardHTML(t){
 if(t.ref===159)return '<div id="head">'+heading(t)+'</div>'+field('Описание',inp('description',t.descr,'Описание','text',read?'readonly':''))+'<div class="stack formbody">'+compose(t,E)+'</div><div id="problems" role="alert"></div>';
 const noChannel=t.on&&!t.channels.length;
 return '<div id="head">'+heading(t)+'</div>'+(read?note('Только просмотр'):'')+ruleArea(t)+(t.ref===41&&ch?digest(t):'')+
  (noChannel?note('Выберите канал и отметьте его для отправки.','warning'):'')+channelsHTML(t)+'<div id="problems" role="alert"></div>';
}

const unavailableRelation=k=>['demoRelation5','demoRelation6'].includes(k)
const relationLabels=[["demoRelation1", "Прямой руководитель (первый уровень подчинения)"], ["demoRelation2", "Прямой руководитель (вся иерархия вниз)"], ["demoRelation3", "Руководитель департамента (первый уровень подчинения)"], ["demoRelation4", "Руководитель департамента (вся иерархия вниз)"], ["demoRelation5", "Руководитель функции (первый уровень подчинения)"], ["demoRelation6", "Руководитель функции (вся иерархия вниз)"], ["demoRelation7", "HRBP"], ["demoRelation8", "PEL"], ["demoRelation9", "Куратор группы"], ["demoRelation10", "Оценивающий в роли «Руководитель»"], ["demoRelation11", "Оценивающий в роли «Матричный руководитель»"], ["demoRelation12", "Согласующий список респондентов"], ["demoRelation13", "Верифицирующий результаты оценки"]];

function showRelations(t){
 const list=t.selectedRelations||[];
 const cells=html(relationLabels,([k,label])=>check('relation:'+k,label,list.includes(k),read||unavailableRelation(k))+(unavailableRelation(k)?'<small>Пока недоступно</small>':''));
 modal('Связи с сотрудником',note('Если ничего не выбрано, используются все доступные связи. Руководители функции пока недоступны.')+cells,read?btn('close','Закрыть'):btn('close','Отмена')+btn('useRelations','Применить','primary'),false,true)
}
