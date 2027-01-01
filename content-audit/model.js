'use strict';
const COURSE='Возвраты в магазине', SALES='Выдача заказов', ARCHIVE='Выдача заказов 2025', DRAFT='Инструкции для пункта выдачи';
const courses=[SALES,COURSE,DRAFT,ARCHIVE], titles=['Срок хранения заказа','Что сказать клиенту'];
const QUESTION='Новый срок действует и для заказов по акции?', PREFIX='Найди устаревшие данные о ';
const QUERY=PREFIX+'сроке хранения заказа. Его сократили с 7 до 5 дней';
const rev='Заберите заказ в течение 5 дней';
const items=[
 {id:0,article:0,title:titles[0],section:'Хранение',before:'Срок хранения заказа составляет 7 дней',after:'Срок хранения заказа составляет 5 дней',reason:'В статье указан прежний срок хранения.',type:'CKEditor',shared:true},
 {id:1,article:1,title:titles[1],section:'Выдача заказа',before:'У клиента есть неделя, чтобы забрать заказ',after:'У клиента есть 5 дней, чтобы забрать заказ',reason:'В этом ответе клиенту «неделя» означает прежние 7 дней.',type:'Editor.js'},
 {id:2,article:1,title:titles[1],section:'Акции',before:'Заказы, оформленные по акции, хранятся 7 дней',after:'Заказы, оформленные по акции, хранятся 5 дней',reason:'Для акционных заказов может действовать отдельное правило.',type:'Editor.js',promo:true}
];
const findings=[
 {level:'Критично',tone:'error',title:'В тесте и уроке разные сроки',quote:'В течение 3 рабочих дней',test:'5 рабочих дней',why:'Вопрос № 4 засчитывает ответ, который противоречит уроку.',fix:'Сверьте срок с регламентом возвратов и исправьте урок или ключ теста.',links:['Оформление возврата','Итоговый тест · Вопрос № 4']},
 {level:'Важно',tone:'warn',title:'Неясно, какие дни считать',quote:'Сколько дней есть на возврат?',why:'В вопросе № 2 не указано, календарные это дни или рабочие.',fix:'Уточните единицу срока в вопросе и вариантах ответа.',links:['Итоговый тест · Вопрос № 2']},
 {level:'Рекомендация',tone:'',title:'Абзац повторяется в двух уроках',quote:'Сверьте номер заказа и дату покупки в электронном чеке.',why:'Один и тот же шаг описан в обоих уроках. При обновлении инструкции тексты могут разойтись.',fix:'Оставьте инструкцию в первом уроке, во втором дайте ссылку на неё.',links:['Проверка покупки','Оформление возврата']}
];
const scenarios={
 entry:'Методолог в редакторе',help:'Примеры вопросов по 6 темам',helpReview:'Оценка 360° · Назначение и запуск',helpSurvey:'Опросы · Анонимность до и после назначения',helpIdp:'ИПР · Несколько планов и выбор основы',helpCompass:'Компас развития · Вкладка и доступ',helpError:'Сбой поиска · Повторить запрос',helpReturn:'Из отчёта в помощь и обратно',helpAnswer:'Ответ о настройке теста',helpSteps:'Пошаговая инструкция',helpClarify:'Уточнение вопроса',helpEmpty:'Нет инструкции',helpLimited:'Ограниченный доступ',scope:'Область поиска',ready:'Вопрос об акциях',report:'Отчёт по фрагментам',confirm:'Подтверждение двух правок',done:'Итог применения',history:'История операций',undo:'Проверка перед отменой',partialUndo:'Частичная отмена',course:'Проверка курса',issues:'Три замечания',test:'Сверка теста с уроками',home:'Методолог на главной',employee:'Сотрудник без права аудита',noKey:'Нет доступа к ключам теста',off:'Модуль отключён',read:'Скрытые связи и архив',changed:'Версия статьи изменилась',links:'Изменились связи статьи',denied:'Пропало право изменения',lost:'Пропало право чтения',empty:'Совпадений нет',partial:'Частичная проверка',error:'Ошибка запуска',long:'30 предложений',allUndo:'Полная отмена'
};
const demo=new URLSearchParams(location.search).get('demo')||'entry';
const employee=demo==='employee', home=employee||demo==='home', keyAllowed=demo!=='noKey'&&!employee, off=demo==='off';
const canAudit=!employee&&!off, editor=!home;
const fmt=(n,one,two,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many);
const fixes=n=>fmt(n,'правку','правки','правок'),articles=n=>fmt(n,'статье','статьях','статьях');
const unique=a=>[...new Set(a)];
const time=t=>new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'long',hour:'2-digit',minute:'2-digit'});
const blankScope=()=>({archive:true,mode:'all',names:[]});
function fresh(kind='audit',q=QUERY){
 return {kind,q,scope:blankScope(),course:COURSE,started:0,items:[],answer:'',selected:[],excluded:[],edits:{},expanded:[],applied:[],skipped:[],undone:[],feedback:'',state:'draft',mode:'',when:0}
}
let job=fresh(),historyList=[],screen='welcome',panelOpen=!off,group=employee?'find':'audit',draft='',editId=null,editValue='',source=null,scopeForm,scopeQuery='',scrollPos=0,previous='chat',returnFromHistory=false,locked=false,context=null;
const storageKey='sg-material-review-v3-'+demo;
function save(){
 try{sessionStorage.setItem(storageKey,JSON.stringify({job,historyList,screen,panelOpen,group,draft,editId,editValue,source,scopeForm,scopeQuery,scrollPos,previous,returnFromHistory,context}))}catch{}
}
function restore(){
 let data;
 try{data=JSON.parse(sessionStorage.getItem(storageKey))}catch{}
 if(!data||off||location.hash==='#reset'||performance.getEntriesByType('navigation')[0]?.type==='navigate'&&location.search.includes('demo='))return false;
 ({job,historyList,screen,panelOpen,group,draft,editId,editValue,source,scopeForm,scopeQuery,scrollPos,previous,returnFromHistory,context}=data);
 if(job.started)job=historyList.find(j=>j.started===job.started)||job;
 return true
}
function included(scope){
 return courses.filter(c=>(scope.archive||c!==ARCHIVE)&&(scope.mode==='all'||scope.names.includes(c)===(scope.mode==='only')))
}
function describe(s){
 const title=s.mode==='all'?'Все доступные статьи':s.mode==='only'?s.names.join(', '):'Все статьи, кроме курсов «'+s.names.join('», «')+'»';
 return title+' · '+(s.archive?'С архивом':'Без архива')
}
function prepareItems(j){
 const inc=included(j.scope),inSales=inc.includes(SALES),inArchive=inc.includes(ARCHIVE);
 if(j.mode==='long'){
  j.edits={0:rev,1:'Храните заказ 5 дней с момента поступления',2:'Срок выдачи заказа — 5 дней'};j.excluded=[3,4];
  return Array.from({length:30},(_,i)=>({...items[1],id:i,article:10+i,title:['Хранение заказов в пункте выдачи','Работа с клиентами интернет-магазина в период повышенной нагрузки и в праздничные дни','Сроки выдачи и возврата заказов'][i%3]+' · '+(i+1),section:'Памятка '+(i+1)}))
 }
 if(j.mode==='empty'||!inSales&&!inArchive)return [];
 let rows=structuredClone(items).filter(x=>inSales||x.shared);
 if(j.mode==='restricted')rows=rows.filter(x=>x.id!==0);
 if(j.mode==='cannotEdit'&&rows[0])rows[0].readonly='Нет права на изменение';
 if(j.mode==='read'){
  rows[0].hidden=true;rows[0].readonly='Только просмотр. Не все места использования доступны';
  rows.push(...['Статья в архиве','Статья только в архивном курсе','Нет права на изменение'].map((why,i)=>({...items[0],shared:false,id:i+3,article:i+3,readonly:why,title:['Условия выдачи','Выдача в прошлом сезоне','Памятка кассира'][i],use:i===1?ARCHIVE:SALES})))
 }
 return rows
}
function run(j,instant=false){
 j.started=Math.max(Date.now()-(instant?9000:0),(historyList[0]?.started||0)+1);
 j.state=instant?'ready':'queued';j.items=j.kind==='audit'?prepareItems(j):[];
 historyList.unshift(j);returnFromHistory=false
}
function tick(j){
 const before=j.state;
 if(['queued','running'].includes(before))j.state=Date.now()-j.started<1050?'queued':Date.now()-j.started<3300?'running':'ready';
 return j.state!==before
}
const selection=()=>job.items.filter(x=>job.selected.includes(x.id)&&allowed(x));
const excluded=x=>job.excluded.includes(x.id)||x.promo&&job.answer==='no';
const allowed=x=>!excluded(x)&&!x.readonly&&(!x.promo||job.answer==='yes');
const manual=x=>x.promo||x.shared;
const bulk=()=>job.items.filter(x=>allowed(x)&&!manual(x));
const replacement=x=>job.edits[x.id]??x.after;
const uses=x=>x.hidden?[]:x.shared?[SALES,ARCHIVE]:[x.use||SALES];
const byId=id=>job.items.find(x=>x.id===Number(id));
const conflicts={changed:'Коллега изменил текст статьи.',links:'Изменились места использования статьи.',denied:'Больше нет права на изменение.',lost:'Доступ на чтение закрыт.'};
function applyChanges(){
 if(job.state!=='ready'||!selection().length)return;
 const chosen=selection(),bad=!!conflicts[job.mode];
 job.skipped=chosen.filter(x=>bad&&x.article===0).map(x=>x.id);
 job.applied=chosen.filter(x=>!job.skipped.includes(x.id)).map(x=>x.id);
 if(job.mode==='lost'&&job.skipped.length){
  job.items=job.items.filter(x=>!job.skipped.includes(x.id));job.selected=[...job.applied];for(const k of job.skipped)delete job.edits[k]
 }
 job.when=Date.now();job.state='applied'
}
function rollbackPlan(){
 const all=unique(job.applied.map(id=>byId(id).article));
 const blocked=all.length>1&&job.mode!=='allUndo'?[all[0]]:[];
 return {all,blocked,available:all.filter(x=>!blocked.includes(x))}
}
function rollback(){
 if(job.state!=='applied')return;
 const {available}=rollbackPlan();if(!available.length)return;
 job.undone=available;job.undoTime=Date.now();job.state='undone'
}
function preset(){
 if(['entry','employee','home','off'].includes(demo))return;
 if(demo.startsWith('help')&&demo!=='helpReturn'){
  group='help';
  const examples={
   helpReview:{q:'Как назначить оценку 360°?',id:'review'},
   helpSurvey:{q:'Как сделать опрос анонимным?',id:'survey'},
   helpIdp:{q:'Как разрешить несколько ИПР?',id:'idp'},
   helpCompass:{q:'Где редактировать Компас развития?',id:'compass'},
   helpError:{q:'Как сделать опрос анонимным?',error:true},
   helpAnswer:{q:'Где настроить количество попыток теста?',id:'quiz'},
   helpSteps:{q:'Как назначить план адаптации?',id:'plan',open:true},
   helpClarify:{q:'Как назначить?',prompt:'Что вы хотите назначить?',ids:['assign','plan']},
   helpEmpty:{q:'Как изменить логотип компании?'},
   helpLimited:{q:'Как назначить план адаптации?',id:'plan'}
  };
  if(Object.hasOwn(examples,demo)){screen='help';context={from:'welcome',position:0,draft:'',turns:[examples[demo]],target:null}}
  return
 }
 screen='chat';job.scope.archive=demo==='scope'||demo==='read';job.mode=demo;
 if(['course','issues','test','noKey'].includes(demo)){job=fresh(demo==='test'?'test':'course',demo==='test'?'Сверь тест с уроками':'Проверь этот курс');if(demo==='course')return}
 if(demo==='scope'||demo==='error')return;
 run(job,true);
 if(['report','read','long','issues','test','noKey'].includes(demo)){screen='report';job.expanded=[0];return}
 if(['ready','empty','partial'].includes(demo))return;
 job.answer='no';job.selected=[0,1];job.edits[1]=rev;screen='confirm';
 if(demo==='helpReturn'){screen='report';return}
 if(demo==='confirm'||conflicts[demo])return;
 applyChanges();screen='result';
 if(demo==='history')screen='history';
 if(['undo','partialUndo','allUndo'].includes(demo)){screen='undo';returnFromHistory=true}
 if(demo==='partialUndo'){rollback();screen='rolled'}
}
if(document.getElementById('panel')&&!restore())preset();
if(location.hash==='#reset')history.replaceState(null,'',location.pathname+location.search);
