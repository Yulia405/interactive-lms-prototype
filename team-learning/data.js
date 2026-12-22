'use strict';
const now = Date.parse('2026-12-13T12:00:00+03:00');
const mskDate=new Date(now+3*3600000);
const firstDay=Date.UTC(mskDate.getUTCFullYear(),mskDate.getUTCMonth(),mskDate.getUTCDate())-3*3600000;
const endOfWeek=firstDay+7*86400000;
const deadlineRange=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'}).formatRange(new Date(firstDay),new Date(endOfWeek-1)).replace(/\s*[–—]\s*/,'–');
const day = n => `2026-12-${String(n).padStart(2,'0')}`;
const dateLabel = iso => iso ? new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'short', timeZone:'Europe/Moscow'}).format(new Date(iso)).replaceAll(".", "") : 'Без срока';
const roster = [
  ['Марина Котова','Менеджер по продажам','Продажи',3],
  ['Илья Миронов','Ведущий менеджер по продажам','Продажи',4],
  ['Елена Орлова','Специалист по сопровождению','Клиентский сервис',6],
  ['Антон Соколов','Руководитель группы','Продажи',1],
  ['Алиса Белова','Менеджер по работе с клиентами','Клиентский сервис',7],
  ['Денис Егоров','Старший консультант','Розничная сеть',5],
  ['Михаил Громов','Эксперт по продукту','Обучение',2],
  ['Никита Волков','Региональный менеджер','Розничная сеть',8],
  ['Инна Карпова','Специалист по обучению','Обучение'],
  ['Борис Сазонов','Консультант','Розничная сеть'],
  ['Яна Ильина','Координатор','Обучение'],
  ['Сергей Крылов','Тренер','Обучение'],
  ['Алина Козлова','Менеджер','Продажи'],
  ['Пётр Ким','Аналитик','Продажи'],
  ['Ольга Семёнова','Эксперт по качеству','Клиентский сервис'],
  ['Павел Юдин','Консультант','Розничная сеть'],
  ['Дарья Морозова','Методист','Обучение'],
  ['Нина Тихомирова','Старший специалист по обслуживанию корпоративных клиентов','Клиентский сервис'],
  ['Владислав Давыдов','Эксперт по продукту','Розничная сеть'],
  ['Вера Фомина','Консультант','Розничная сеть'],
  ['Лев Одинцов','Менеджер','Продажи'],
  ['Ксения Баранова','Менеджер','Продажи'],
  ['Роман Фролов','Специалист','Клиентский сервис'],
  ['Наталья Светлова','Тренер','Обучение']
];
const people = roster.map(([name,job,dept,photo],id)=>({id,name,job,dept,photo,direct:id<14}));
const courses = [
  ['Работа с возражениями','Онлайн-курс','Как услышать клиента','Аргументы и решения'],
  ['Техника активного слушания','Онлайн-курс','Открытые вопросы','Уточнение запроса'],
  ['Сервис для корпоративных клиентов','Программа','Знакомство с клиентом','Этапы сопровождения'],
  ['Стандарты обслуживания','Онлайн-курс','Первый контакт','Итоги встречи'],
  ['Переговоры о цене','Тест','Разговор о стоимости','Ценность продукта'],
  ['Правила работы в CRM','Онлайн-курс','Карточка клиента','Воронка продаж'],
  ['Развитие навыков продаж','Программа','Анализ потребностей','Закрытие сделки'],
  ['Деловая переписка','Онлайн-курс','Структура письма','Тон общения'],
  ['Защита персональных данных','Онлайн-курс','Работа с документами','Хранение данных'],
  ['Управление конфликтами','Онлайн-курс','Поиск причины','Выбор решения'],
  ['Стратегия развития филиалов','Конференция'],
  ['Обмен опытом с коллегами','Meet-up'],
  ['Что важно клиентам','Аудио'],
  ['Мастерство презентации','Тренинг'],
  ['Знакомство с продуктом','Видео'],
  ['Разбор сложных обращений','Вебинар'],
  ['Клиентский путь','Лонгрид'],
  ['База знаний консультанта','Подборка материалов'],
  ['Пять шагов к цели','Марафон'],
  ['Обратная связь в команде','Статья']
].map(([name,type,intro,practice],id)=>({name,type,intro,practice,id}));
const kinds=['Руководителем','Администратором','Самостоятельно','Мной'];
const statusLabels={done:'Пройдено',started:'В процессе',fresh:'Не начато',failed:'Завершено без зачёта',cancelled:'Отменено'};
const signals={late:'Просрочено',soon:'Срок в ближайшие 7 дней',fresh:'Не начато',done:'Пройдено'};
const isActive = a => a.status==='started'||a.status==='fresh';
const isLate = a => isActive(a) && !!a.until && a.until<now;
const isSoon = a => isActive(a) && a.until>=now && a.until<endOfWeek;
const accountable = a => a.status!=='cancelled';
const eligible = a => !a.parent && isActive(a) && a.course.type!=='Программа';
const assignments=[];
let activeIndex=0;
for(const person of people){
  const i=person.id;
  const ids=i<4?[[0,1,2,3],[0,3,5,7],[0,7,8,1],[0,3,6,9]][i]:[i%3===0?0:1+(i%3),4+i%3,7+i%3,1+(i+1)%3];
  if(i>=9&&i<=18)ids[0]=i+1;
  for(const [slot,cid] of ids.entries()){
    const course=courses[cid];
    const late=i<8 && (i===1||i===2 ? slot===1||slot===2 : slot===0||i<4&&slot===1);
    const soon=i<9&&slot===3;
    const active=late||soon||i>=9&&i<22&&slot===2;
    const status=active ? (++activeIndex<=32 && activeIndex%2===0 ? 'fresh' : 'started') : 'done';
    const repeated=cid===0&&(i===1||i===2);
    const due=late?day(i===0&&slot===0?5:6+(i+slot)%7):soon?day(13+i%7):active?i%2?day(20+i%9):null:day(14+i%12);
    const until=due?Date.parse(due+'T18:00:00+03:00'):null;
    const complete=day(6+(i+slot)%7);
    const lastPossible=late?4:status==='fresh'?13:active?11:Number(complete.slice(-2));
    const assigned=day(cid===0&&i<3?1:1+(i*7+slot*3)%lastPossible);
    const program=course.type==='Программа';
    const score=program||cid>=10?null:status==='done'?80+5*((i+slot)%5):status==='started'?i===0?40:i===3?0:50:null;
    const attempts=i===21&&cid===0
      ? [40,100,60,85,40].map((score,index)=>({date:day(4+index*2),status:score>=80?'done':'failed',score}))
      : repeated
      ? [{date:day(2),status:'done',score:100},{date:day(8),status:i===1?'failed':'done',score:i===1?40:85}]
      : status==='fresh'?[]:[{date:status==='done'?complete:day(11),status,score}];
    assignments.push({id:`${i}-${cid}`,person,course,status,due,until,assigned,attempts,program,
      kind:program?kinds[1+i%2]:kinds[(i+slot)%4],mandatory:!program&&(i+slot)%3!==2,
      rating:program||status!=='done'?null:4+(i+slot)%2});
  }
  if(i%6===0){
    const course=courses.find(c=>!ids.includes(c.id)&&c.type==='Онлайн-курс');
    assignments.push({id:`${i}-${course.id}`,person,course,status:'cancelled',due:day(10),until:Date.parse(day(10)+'T18:00:00+03:00'),assigned:day(4),attempts:[],kind:kinds[1]});
  }
}
// В демо нагрузка различается. Переносится целое назначение со всеми его результатами.
for(const [from,to,course] of [[22,0,8],[23,2,6],[19,8,5],[21,2,4]]){
  const record=assignments.find(a=>a.person.id===from&&a.course.id===course&&a.status==='done');
  if(record&&!assignments.some(a=>a.person.id===to&&a.course.id===course)){
    record.person=people[to];
    record.id=to+'-'+course;
  }
}
// Новый сотрудник не имеет назначений. В составе программы нет самостоятельных записей.
const newcomer={id:24,name:'Софья Лебедева',job:'Стажёр',dept:'Продажи',direct:true};
people.push(newcomer);
const byId=id=>assignments.find(a=>a.id===id);
courses[1].flat=true;
// Content belongs to its program. It does not create extra assignments or dashboard rows.
const programPart=(id,name,intro,practice)=>({id,name,intro,practice,type:'Онлайн-курс'});
courses[2].parts=[
  courses[0],
  programPart(20,'Знакомство с клиентом','Первая встреча','Вопросы для знакомства'),
  programPart(21,'Этапы сопровождения','От первой встречи до продления','План сопровождения клиента')
];
courses[6].parts=[
  programPart(22,'Анализ потребностей','Цели клиента','Выявление потребностей'),
  programPart(23,'Закрытие сделки','Согласование условий','Фиксация договорённостей'),
  programPart(24,'Итоговая проверка','Этапы продажи','Разбор переговоров')
];

function programCourse(parent,id){
  if(!parent?.program||!accountable(parent))return;
  const index=parent.course.parts.findIndex(c=>String(c.id)===id);
  if(index<0)return;
  const course=parent.course.parts[index];
  const {last}=result(parent);
  const status=!last?'fresh':last.status==='done'||index===0?'done':index===1?'started':'fresh';
  const attempts=status==='fresh'?[]:[{date:last.date,status,score:null}];
  if(parent.id==='0-2'&&course.id===0&&attempts.length)attempts[0].test={percent:85,pointsMode:true,earned:17,maximum:20};
  return {parent,person:parent.person,course,status,attempts,due:parent.due,until:parent.until};
}
for(const id of ['4-5','5-9','7-5','8-3']){
 const a=byId(id);
 a.status='failed';a.rating=null;a.attempts=[{date:day(12),status:'failed',score:60}];
}
// Explicit demonstration of a distinct, readable standalone assignment.
byId('0-2').separateAssignments={0:['0-0']};
byId('0-0').readable=true;
const earlier=byId('1-0');
// Явные примеры результатов теста по попыткам. Не восстанавливаем баллы по проценту.
byId('0-0').attempts[0].test={percent:40,pointsMode:true,earned:8,maximum:20};
earlier.attempts[0].test={percent:100,pointsMode:true,earned:20,maximum:20};
earlier.attempts[1].test={percent:40,pointsMode:true,earned:8,maximum:20};
byId('2-0').attempts[0].test={percent:100,pointsMode:true,earned:20,maximum:20};
byId('2-0').attempts[1].test={percent:85,pointsMode:true,earned:17,maximum:20};
byId('6-4').attempts[0].test={percent:90,pointsMode:true,earned:45,maximum:50};
byId('3-3').attempts[0].test={percent:0,pointsMode:true,earned:0,maximum:20};
const recent={...earlier,id:'1-0-new',status:'started',assigned:day(11),due:day(24),until:Date.parse(day(24)+'T18:00:00+03:00'),attempts:[{date:day(12),status:'started',score:null}],rating:null,related:earlier.id};
recent.testInProgress={count:1};
earlier.related=recent.id;
assignments.push(recent);
// Один и тот же тест, две шкалы. Баллы сохранены в единицах попытки.
const changed=byId('21-0');
changed.attempts=[
  {date:day(4),status:'failed',score:null,missing:true,rule:'previous'},
  {date:day(6),status:'done',score:20,max:20,pass:15,rule:'previous'},
  {date:day(8),status:'failed',score:60,max:100,pass:80,rule:'current'},
  {date:day(10),status:'done',score:85,max:100,pass:80,rule:'current'},
  {date:day(12),status:'failed',score:40,max:100,pass:80,rule:'current'}
];
const changedRules=a=>a.attempts.some(t=>t.rule&&t.rule!==a.attempts.at(-1)?.rule);
const points=t=>t?.score==null?'—':t.max?`${t.score} из ${t.max}`:scoreText(t.score);
const peerScore=t=>t?.score==null?null:100*t.score/(t.max||100);
function result(a){
  const last=a.attempts.at(-1);
  const credit=a.attempts.findLast(x=>x.status==='done');
  const graded=a.attempts.filter(x=>x.score!=null&&x.rule===last?.rule&&x.max===last?.max&&x.pass===last?.pass);
  const best=graded.reduce((acc,x)=>!acc||x.score>acc.score?x:acc,null);
  return {last,credit,best,shown:credit||last};
}
function summary(rows){
  const counted=rows.filter(accountable);
  const late=counted.filter(isLate);
  const done=counted.filter(a=>a.status==='done').length;
  const fresh=counted.filter(a=>a.status==='fresh').length;
  const active=counted.filter(isActive);
  const byDeadline=active.filter(a=>a.until).sort((a,b)=>a.until-b.until);
  return {total:counted.length,done,failed:counted.filter(a=>a.status==='failed').length,
    lateStarted:late.filter(a=>a.status==='started').length,lateFresh:late.filter(a=>a.status==='fresh').length,active:active.length,started:active.length-fresh,fresh,late:late.length,
    peopleLate:new Set(late.map(a=>a.person.id)).size,soon:counted.filter(isSoon).length,
    next:byDeadline[0],cancelled:rows.length-counted.length};
}
const scoreText = score => score==null?'Нет данных':`${score}%`;
function materials(a){
  const {last,best}=result(a);
  const failed=last?.status==='failed';
  const complete=last?.status==='done';
  const empty=!last;
  const date=last?.date;
  const main=a.course.id===0;
  const test=main?'Тест по работе с возражениями':`Проверка знаний. ${a.course.name}`;
  const dateOfBest=best?.date;
  const scored={name:test,type:'Тест',status:complete?'Сдан':last?.score==null?'Не начато':'Не сдан',score:points(last),best:points(best),dateOfBest,
    lastTest:last?.test,bestTest:best?.test,
    count:a.attempts.length,done:complete,reason:complete?'':last?.pass?'Для зачёта нужно '+last.pass+' из '+last.max:'Проходной балл 80%',date,time:'6 мин',section:'Проверка знаний',bad:!complete};
  if(a.course.type==='Тест')return [{...scored,name:a.course.name}];
  if(!a.parent&&a.course.id>=10)return [{name:a.course.name,type:a.course.type,section:'Содержание',date,done:complete,status:'Завершено',score:'Не оценивается'}];
  if(a.program)return a.course.parts.map(course=>{
    const part=programCourse(a,String(course.id));
    const done=part.status==='done';
    return {name:course.name,courseId:course.id,type:'Курс',status:statusLabels[part.status],done,
      section:'Курсы программы',date:part.attempts.at(-1)?.date,score:last?'Нет данных':'—',
      reason:done?'':'Обязательный курс не завершён'};
  });
  const full=complete||failed;
  const list=[
    {name:main?'Как распознать возражение':a.course.intro,type:'Видео',status:'Изучено',score:'100% просмотрено',time:'8 мин 24 с',done:true,date,section:'Теория'},
    {name:main?'Памятка по работе с возражениями':`Памятка. ${a.course.practice}`,type:'Файл',status:'Просмотрено',score:'Не оценивается',done:true,date,section:'Теория'},
    {name:main?'Диалог с клиентом':`Практикум. ${a.course.intro}`,type:'SCORM',status:'Завершено',score:'Нет данных',note:'Пакет передал только статус завершения. Подробные результаты недоступны.',done:true,date,section:'Теория'},
    {name:main?'Подготовить ответ клиенту':`Задание. ${a.course.practice}`,type:'Задание',status:full?'Выполнено':'В работе',score:full?'10 из 10 баллов':'Ожидает сдачи',best:full?'10 из 10 баллов':null,dateOfBest:full?date:null,count:full?1:0,done:full,reason:full?'':'Обязательное задание не завершено',date,section:'Проверка знаний'},
    scored
  ];
  if(!main)list.push({name:'Обратная связь о курсе',type:'Анонимный опрос',status:'Нет данных',score:'Не оценивается',note:'Опрос анонимный. Индивидуальные ответы и факт участия скрыты.',optional:true,section:'Обратная связь'});
  return list;
}
function courseItems(a){
  const blank=!a.attempts.length;
  return materials(a).map(m=>{
    if(a.course.flat)m={...m,section:''};
    if(a.program||!blank||m.optional)return m;
    return {name:m.name,type:m.type,section:m.section,status:'Не начато',done:false,score:'—',reason:accountable(a)?'Обязательный материал не начат':''};
  });
}
