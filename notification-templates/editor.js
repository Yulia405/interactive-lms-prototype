const roleOpts=t=>uniq(group(t.ref).map(role)),who=t=>t.roles.includes(leader)||t.roles[0]==='Руководитель'?'Олег':t.roles.includes(helper)?'Ирина':'Анна';
function availableRules(t){
 let x=raw(t),fields={},p=()=>{fields['Тип плана']=allowedPlan(t).map(k=>[k,typeNames[k]])};
 if(x.module==='Адаптация'&&['План','Задача плана','Элемент этапа','Контрольная точка'].includes(x.obj))p();
 if(x.obj==='План'){fields['Есть руководитель']=['Да','Нет'];fields['Есть помощник']=['Да','Нет'];fields['Состояние плана']=['Создан','Начат','Завершён','Возвращён на доработку']}
 if(['Элемент этапа','Задача плана'].includes(x.obj)){if(x.obj!=='Задача плана')fields['Тип элемента']=['Задача','Курс','Программа','Опрос','Материал','Статья','Ссылка'];fields['Этап']=['Знакомство','Первые задачи','Итоги'];fields['Обязательный']=['Да','Нет'];fields['Срок']=['До даты','После даты']}
 if(x.obj==='Контрольная точка')fields['Ответственный']=['Указан','Не указан'];
 if(x.obj==='Курс'){fields['Курс']=['Основы переговоров','Работа с клиентами','Основы продаж'];fields['Форма обучения']=['Очно','Дистанционно'];fields['Обязательный']=['Да','Нет'];fields['Источник назначения']=['Администратор','Автоматически']}
 if(x.obj==='Мероприятие'){fields['Поток']=['Утренний','Вечерний'];fields['Автозапись']=['Да','Нет']}
 if(x.obj==='Оценка 360°')fields['Роль оценщика']=['Коллега','Руководитель'];if(x.obj==='Опрос')fields['Назначение']=['Прямое','В составе курса'];
 if(x.obj==='План развития')fields['Статус ИПР']=['Черновик','На проверке','В работе'];
 if(x.obj==='Раздел программы')fields['Срок']=['До даты','После даты'];
 return locked(t)?{}:fields}
const lockedDays={173:'На 14-й и 70-й дни проверки. Уточните роль получателя.',174:'Каждые 30 дней в черновике',175:'Через 90 дней с найма при отсутствии ИПР',176:'180 дней в работе',179:'За 7 дней до обсуждения',180:'За 7 дней до обсуждения',389:'За 3 и 1 день до срока постановки целей',104:'В день окончания раздела',105:'За 1 день до окончания',106:'За 3 дня до окончания',107:'За 7 дней до окончания',77:'За 15–20 минут до конца тренинга',79:'Через два часа после конца без отметки',60:'За час до начала мероприятия',99:'За час до начала мероприятия'};
const offset=k=>[171,167,168,169].includes(k),instant=t=>kind(t.ref)==='По событию'&&!lockedDays[t.ref]&&![390,391].includes(t.ref);

const adjustable=t=>[131,135,171,172,167,168,169,170,41,2332,2333,390,391].includes(trigger(t.ref));
function dateLine(t){
 const s=t.s,k=trigger(t.ref);
 return ({117:'Сразу после назначения',383:'Сразу после назначения кандидату',131:'Каждые '+s.step+' '+daysWord(s.step)+' от начала плана, пока он не завершён и срок не истёк',135:'На следующий день после срока, затем каждый '+s.step+'-й день от срока',172:'Со следующего дня после срока, затем каждые '+s.step+' '+daysWord(s.step),38:'При назначении курса или в дату отложенного старта',2334:'По будням в 10:00, один раз для текущего проверяющего',41:'Один выпуск в день, если в блоках есть данные',2332:'За '+(s.before||0)+' дн. до встречи',2333:'За '+(s.before||0)+' дн. до встречи'})[k]||lockedDays[k]||(offset(k)?'За '+s.days.join(', ')+(k===168?' дн. после срока':' дн. до срока'):when(t))
}
function dateError(t){
 let k=trigger(t.ref),s=t.s;
 if(!adjustable(t))return '';
 if([131,135,172].includes(k)&&(!Number.isInteger(+s.step)||s.step<1||s.step>3650))return 'Укажите целое число дней от 1 до 3650';
 if(offset(k)&&(!s.days.length||s.days.some(a=>a===''||!Number.isInteger(+a)||a<0||a>365000)||uniq(s.days.map(String)).length!==s.days.length))return 'Укажите разные целые смещения в днях';
 if([2332,2333].includes(k)&&s.before!==undefined&&(s.before===''||!Number.isInteger(+s.before)||s.before<0))return 'Укажите целое число дней от нуля';
 if(!s.time)return 'Укажите время запуска';
 return ''
}
function timing(t){
 const s=t.s,k=trigger(t.ref),disabled=read?'disabled':'';
 const info=(title,value)=>'<div class="attr schedule-info"><small>'+title+'</small><div>'+esc(value)+'</div></div>';
 if(k===2334)return '<div class="timing">'+info('Когда','По будням, один раз для текущего проверяющего')+info('Время запуска','10:00')+'</div>';
 if(!adjustable(t))return '<div class="timing">'+info('Когда',dateLine(t))+'</div>';
 const descriptions={
  131:'После начала плана, пока он не завершён и срок не истёк',
  135:'На следующий день после срока, затем с заданным интервалом от даты окончания',
  172:'Со следующего дня после срока ввода задач',
  41:'Ежедневно, если в сводке есть данные',
  2332:'Перед встречей по контрольной точке',2333:'Перед встречей по контрольной точке'
 };
 const nfield=(key,name,value,min)=>field(name,inp('s:'+key,value,name,'number','min="'+min+'" step="1" '+disabled));
 const daysLabel=k===168?'Дней после срока':'Дней до срока';
 let interval=[131,135,172].includes(k)?nfield('step','Интервал в днях',s.step,1)
  :offset(k)?field(daysLabel,inp('s:days',s.days.join(', '),daysLabel,'text',disabled))
  :[2332,2333].includes(k)?nfield('before','Дней до встречи',s.before??0,0):'';
 return '<div class="timing">'+info('Когда',descriptions[k]||(offset(k)?'Относительно срока':'По расписанию'))+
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
  return field(key,sel('extra:'+i,[['','Любое значение'],...values],prior[0]?.values[0]||'',key,read?'disabled':''));
 });
 const old=extraRules(t).filter(r=>!editable.has(r.field));
 const footer=read||!controls?btn('close','Закрыть','ghost'):
  act('resetExtras','Сбросить')+btn('close','Отмена','ghost')+btn('applyExtras','Применить','primary');
 modal('Дополнительные условия',controls+html(old,r=>note(esc(ruleLabel(r))+' · Только просмотр')),footer);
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
 t.rules=rules;if(t.resolve)t.resolve=false;changed();render();
 $('[data-a="extra"]')?.focus({preventScroll:true});
}
function ruleArea(t){
 let x=raw(t),hasPlan=allowedPlan(t).length,els=availableRules(t)['Тип элемента'],ex=extraFields(t),r=t.rules.find(a=>a.field==='Тип элемента');
 let val=(label,v)=>'<div class="attr"><small>'+label+'</small>'+v+'</div>';
 let triggerPart=val('Событие',act('about',esc(event(t.ref)),'value')+'<small>'+esc(x.module+' · '+x.obj)+'</small>');
 let kindPart=hasPlan?val('Тип плана',hasPlan===1||read?esc(scope(t)):act('plans',esc(scope(t))+down,'fieldpick','aria-label="Тип плана · '+esc(scope(t))+'"')):'';
 let rolesPart=val('Кому',t.new&&group(t.ref).length>1?act('roles',esc(t.roles.join(', '))+down,'fieldpick'):act('who',esc(t.roles.join(', ')),'value'));
 let hint=trigger(t.ref)===117&&plan(t).includes('preboarding')?note('Для кандидата с персональной ссылкой есть отдельное письмо. '+act('visit:383','Открыть письмо кандидату')):'';
 const extra=extraRules(t);
 const action=ex.length||extra.length?act('extra',extra.length?'Условия ('+extra.length+')':'Ещё условия','link','aria-haspopup="dialog"'):'';
 const summary=extra.length?'<div class="flex wrap rule-summary">'+html(extra,r=>tag(ruleLabel(r)))+'</div>':'';
 return '<div class="rulearea"><div class="attrs">'+triggerPart+kindPart+rolesPart+(els?val('Тип элемента',sel('element',[['','Все элементы'],...els],r?.values[0],'Тип элемента',read?'disabled':'')):'')+action+'</div>'+summary+hint+timing(t)+'</div>'
}
function replacements(t){
 const matches=conflicts(t);
 return matches.map(({z,special,existing})=>{
 const email=z.channels.includes(E)&&t.channels.includes(E),intern=plan(t).length===1&&plan(t)[0]==='internship',overlap=t.channels.filter(c=>z.channels.includes(c)).map(c=>short[c]).join(', ');
 if(existing)return note('Для «'+esc(scope(z))+'» действует отдельное правило · '+overlap+'. '+act('visit:'+z.id,'Открыть вариант'));
 if(!special)return note((intern&&email?'Для стажировки уже есть письмо. ':'По тем же условиям действует «'+esc(z.name)+'» · '+overlap+'. ') +act('visit:'+z.id+':'+(email?E:''),email?'Открыть письмо':'Открыть шаблон')+' Уточните условия или сохраните шаблон выключенным.','warning');
 if(t.resolve&&!t.new&&active(live(t.id))&&live(t.id).resolve)return note('Для типа «'+esc(scope(t))+'» заменяет «'+esc(z.name)+'» · '+overlap);
 let only=intern&&email&&overlap==='Email';
 return '<div class="replacement">'+(only?'Сейчас стажёры получают общее письмо о назначении плана. '+(z.channels.includes(N)?'Уведомление на платформе останется прежним.':''):'Для этих получателей уже действует «'+esc(z.name)+'» · '+overlap)+check('resolve',only?'Заменить общее письмо только для стажировки':'Использовать этот вариант для выбранных условий · '+overlap,!!t.resolve,read)+(!t.resolve?'<small>Для включения подтвердите замену.</small>':'')+'</div>'
 }).join('')
}
function digest(t){
 return fold('Блоки сводки',html(t.blocks,(b,i)=>'<div class="digest">'+check('block:'+i,b.name,b.include,read)+row(...[E,N].map(c=>check('part:'+i+':'+c,short[c],b[c],read||!b.include)))+(b.include?field('Текст · '+short[ch],inp('partText:'+i,b.body[ch],'Текст блока','text',read?'disabled':'')):'')+'</div>'),showDigest)
}
function heading(t){
 const title=rename?inp('rename',t.name,'Название шаблона'):read?'<h1>'+esc(t.name)+'</h1>':'<h1>'+act('rename',esc(t.name||'Укажите название'),'rename','title="Переименовать"')+'</h1>';
 const testable=ch&&!read&&!locked(t)&&t.ref!==383&&avail(ch)&&!(company==='app'&&ch===J);
 const test=testable?act('test',testing?'Отправляем…':'Отправить тест себе','btn secondary','title="Отправить себе · '+esc(channel(ch))+'" '+(testing?'disabled':'')):'';
 const actions=read?'':row(test,btn('save','Сохранить','primary',!dirty&&!t.new));
 return '<div class="between headtop">'+back('Шаблоны уведомлений')+(backState?act('returnEditor','Вернуться к редактированию'):'')+'</div><div class="between titleline"><div class="titlegroup">'+title+statusControl(t)+'</div>'+actions+'</div>';
}
function cardHTML(t){
 const noChannel=t.on&&!t.channels.length;
 return '<div id="head">'+heading(t)+'</div>'+(read?note('Только просмотр'):'')+ruleArea(t)+(t.ref===41?digest(t):'')+
  (noChannel?note('Выберите канал и отметьте его для отправки.','warning'):'')+channelsHTML(t)+'<div id="problems" role="alert"></div>';
}
