/* Справка работает поверх проверки. Задание, выбранные правки и открытый
   редактор сохраняются в собственном состоянии аудита. */
'use strict';
const systemHelp = (() => {
  const suggested = ['assign','plan','review','survey','idp','compass'];
  const topic = id => Object.hasOwn(helpTopics,id) ? helpTopics[id] : null;
  const titles = ids => ids.map(id=>helpTopics[id].title);
  const normalize = s => s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
  const isHelp = () => screen==='help';
  const choices = (prompt, ids) => ({prompt, ids});
  const direct = id => ({id});
  const planIds = ['plan','planIssue','stages','deadline','template'];
  const area = id => topic(id)?.area || (planIds.includes(id)?'Адаптация':'Обучение');
  const unavailable = id => !canAudit || demo==='helpLimited' || topic(id)?.restricted;
  const stepRequest = t => /^(а )?(покажи |давай |распиши |объясни )?(подробнее|по шагам|шаги|пошагово|инструкцию|детальнее)$/.test(t);
  const quickAction = t => /^(проверь|сверь|найди устаревшие|покажи историю проверок|проверить материалы|запусти проверку|открой историю проверок)/.test(t) || /хранени\S* заказа|устаревш|срок\S* хранен/.test(t);
  function resolve(q,last){
    const t=normalize(q);
    const exact=Object.keys(helpTopics).find(id=>normalize(helpTopics[id].title)===t);
    if(exact)return direct(exact);
    const course=/курс|обучени/.test(t), test=/тест|попыт|проходн|процент прохожд|пересда/.test(t);
    const plan=/адапт|план|нович|онборд|шаблон/.test(t);
    const issue=/не могу|нет кноп|пропал|отсутств|не дает|не получ|не вид|скрыт|не публику|неактив|ошиб|не работа|не доступ|недоступ|не назнач|нельзя|не открыв/.test(t);
    const assign=/назнач|выда(ть|ча)|выделить доступ/.test(t);
    const create=/созд(а|о)|добав|собра|новый|сдела|завести/.test(t);
    const terms=/срок|продл|дедлайн|дата|дату|перенес|перенос/.test(t);
    const contextPlan=!course&&!test&&planIds.includes(last?.id);
    if(last?.id && stepRequest(t))return {...direct(last.id),open:true};
    if(/^(?:пожалуйста |а )?(?:назначь|назначьте|запусти оценку|опубликуй|сделай (?:сам|за меня))/.test(t)){
      const id=/360|оценк/.test(t)?'review':plan?'plan':course?'assign':last?.id==='reviewLaunch'?'review':last?.id||'review';
      return {refusal:true,ids:[id]};
    }
    if(course&&/провери(ть|м)|проверку|аудит/.test(t)&&!test&&!assign)return direct('auditGuide');

    // Явная тема приоритетнее контекста предыдущего ответа.
    const launch=/запус|запущ|старт|начать/.test(t);
    const assigned=/уже|назначен|назначили|после назнач|отключ|выключ|убрать аноним|отменить аноним/.test(t);
    const previous=/предыдущ|прошл|заверш|старого|готового|скопир|на основе/.test(t);
    const missing=issue||/нет вклад|не вижу|не наш|не могу найти|не отображ|где вкладка|вкладк\S* нет|не появ/.test(t);
    if(/360|триста шестьдесят|оценк[уиаойе]* (сотрудник|коллег|персонал)|(?:назнач|запус)\S* оценк/.test(t))return direct(launch?'reviewLaunch':'review');
    if(/(?:^| )опрос|аноним|приватност/.test(t))return direct(assigned?'surveyAssigned':'survey');
    if(/ипр|индивидуальн\S* план|план\S* развития|план\S* индивидуального развития/.test(t))return direct(previous?'idpPrevious':'idp');
    if(/компас|компетенц|тул ?кит/.test(t))return direct(missing?'compassMissing':'compass');
    if(!course&&!test&&!/адапт|онборд|нович/.test(t)){
      if(area(last?.id)==='Оценка 360°'&&(launch||assign||/опубликов|самостоят/.test(t)))return direct(launch?'reviewLaunch':'review');
      if(area(last?.id)==='Опросы'&&(assigned||/пол[яе]|сохраня/.test(t)))return direct(assigned?'surveyAssigned':'survey');
      if(area(last?.id)==='ИПР'&&(previous||/несколько|второй|еще один/.test(t)))return direct(previous?'idpPrevious':'idp');
      if(area(last?.id)==='Карьера'&&(missing||/вкладк|доступ|модул/.test(t)))return direct('compassMissing');
    }
    if(last?.ids && /^(перв|втор|трет|[123]$)/.test(t)){
      const option=last.ids[/^(перв|1)/.test(t)?0:/^(втор|2)/.test(t)?1:2];
      if(option)return direct(option);
    }
    if(last?.ids && /^(курс(а|у|ом)?|обучение|шаблон|план( адаптации)?|тест|программ[ау]|адаптаци[яию])$/.test(t)){
      const id=last.ids.find(k=>plan ? planIds.includes(k) : test ? ['quiz','quizAdd'].includes(k) : t.startsWith('программ') ? k==='program' : ['create','schedule','assign','publish','assignIssue'].includes(k));
      if(id)return direct(id);
    }
    if(/парол|уведомлен|sso|тему оформ|цвет|логотип|бренди|оплат|авторизаци|рассыл|интеграц|сертификат|кабинет|вебинар|код подтвержд|язык интерфейс|выгруз|импорт|удали|архивир|архиваци/.test(t))return {};
    if(/программ/.test(t))return assign ? {} : direct('program');
    if(/кнопк\S* нет|а если нет|не вижу кнопку|нет кнопк|кнопк\S* пропал/.test(t)){
      if(contextPlan)return direct('planIssue');
      if(last?.id==='assign'||last?.id==='assignIssue')return direct('assignIssue');
    }
    if(/продли|продле|дедлайн/.test(t)&&!course)return direct('deadline');
    if(/^(как |где )?(проверить|посмотреть).*назнач/.test(t)&&course)return direct('check');
    if(/попыт|проходн|процент прохожд|пересда|порог|вопросов в попытке|лимит тест|повторн\S* прохожд/.test(t))return direct('quiz');
    if(/следующ\S* (урок|элемент)|последовательн|до сдачи|порядок урок|обязательн\S* (тест|scorm)/.test(t))return direct('sequence');
    if(/\bscorm\b|скорм/.test(t))return /обязател|прохожд/.test(t)?direct('sequence'):{};
    if(test){
      if(/добав|встав|подключ|прикреп|связа|в курс/.test(t))return direct('quizAdd');
      if(/настро|измен/.test(t))return direct('quiz');
      return choices('Что нужно сделать с тестом?', ['quiz','quizAdd','sequence']);
    }
    if(plan || (contextPlan && (terms||issue||/этап/.test(t)))){
      if(terms)return direct('deadline');
      if(/этап|чек лист|переход/.test(t))return direct('stages');
      if(issue)return direct('planIssue');
      if(/шаблон/.test(t)&&!assign)return direct('template');
      if(assign||/очеред|настро\S* план/.test(t))return direct('plan');
      return choices('Что вас интересует в адаптации?', ['template','plan','deadline']);
    }
    if(/вес[а-я]* (урок|элемент|курс|стат|матер)|равный вес|сумм\S* вес|оценк\S* за курс|распредел\S* вес/.test(t))return direct('weights');
    if(/публи[кч]|опубли|каталог|аудитори/.test(t))return direct(issue||/почему|невозмож/.test(t)?'weights':'publish');
    if(/кому назнач|уже назнач|список пользовател|проверить назнач|проверить.*выдан|статус назнач/.test(t))return direct('check');
    if(/кнопк\S* назнач|назначить не могу/.test(t)||(assign&&issue&&course))return direct('assignIssue');
    if((terms||/сразу|позже|будущ|дат[ыои]/.test(t))&&(course||/доступ/.test(t)||['assign','schedule'].includes(last?.id)))return direct('schedule');
    if(terms && /продл|менит|срок|перенес/.test(t))return choices('Срок какого действия нужно настроить?', ['deadline','schedule']);
    if(course&&create&&!assign)return direct('create');
    if(course&&assign)return direct('assign');
    if(assign)return choices('Что вы хотите назначить?', issue?['assignIssue','planIssue']:['assign','plan']);
    if(course && /настро|^курс$|помощ|редактор/.test(t))return choices('Что хотите настроить в курсе?', ['publish','weights','quizAdd']);
    if(/^(как |где )?(настройки|настроить|помощь|инструкции|помощь по системе|настройки системы|настройки лмс|настройки lms)$/.test(t))return choices('Выберите задачу или напишите свой вопрос.', suggested);
    return {};
  }
  function handle(q){
    if(!canAudit)return false;
    const t=normalize(q);
    if(/сумм\S* вес/.test(t))return true;
    if(quickAction(t)||(/^(да|нет|уточню позже)$/.test(t)&&!isHelp()&&job.state==='ready')||
       (!isHelp() && job.kind==='clarify' && /5|пять|пяти/.test(t) && !/^как /.test(t))){
      if(isHelp()){screen=context.from;context=null;shell()}
      return false;
    }
    if(!isHelp() && group!=='help' && /^(аудит|истори|срок хран|сверка|проверка|замени|поменяй)/.test(t))return false;
    return true;
  }
  function open(q='',id=''){
    if(!canAudit)return;
    if(!isHelp()){
      context={from:screen,position:pos(),draft:q?'':draft,turns:[],target:null};
      screen='help';
    }
    if(context.target){context.target=null;shell()}
    if(q){
      const turn={q,...(id?direct(id):resolve(q,context.turns.at(-1)))};
      context.examples=false;
      context.turns.push(turn);
      if(context.turns.length>15)context.turns.shift();
    }
    draft='';
    render(0,q?'':'#message');
    const box=$('.scroll');
    const msg=document.getElementById('turn-'+(context.turns.length-1));
    if(msg)box.scrollTop+=msg.getBoundingClientRect().top-box.getBoundingClientRect().top;
    save();
  }
  function close(){
    const prev=context;
    context=null;
    draft=prev.draft;
    shell();to(prev.from,prev.position);
  }
  function actions(k,arg){
    if(!canAudit)return;
    if(k==='open'||k==='fromReport')return open();
    if(!isHelp())return;
    if(k==='exit')return close();
    if(k==='fill'&&topic(arg)){context.examples=false;return input(topic(arg).title)}
    if(k==='examples'){context.examples=!context.examples;keep();$('#examples')?.scrollIntoView({block:'nearest'});return}
    if(k==='delegate')return open('Назначь сам');
    if(k==='ask'&&topic(arg))return open(topic(arg).follow||topic(arg).title,arg);
    if(k==='return'){const position=panelOpen?pos():scrollPos;context.target=null;panelOpen=true;shell();render(position);return}
    const turn=context.turns[Number(arg)];
    if(k==='retry'&&turn?.error){
      context.turns[arg]={q:turn.q,...resolve(turn.q,context.turns[Number(arg)-1])};
      keep();document.getElementById('turn-'+arg).scrollIntoView({block:'start'});return
    }
    if(!turn||!topic(turn.id))return;
    if(k==='steps'){
      turn.open=!turn.open;
      const row=document.getElementById('turn-'+arg);
      const oldTop=row.getBoundingClientRect().top;
      keep();
      const now=document.getElementById('turn-'+arg);
      $('.scroll').scrollTop+=now.getBoundingClientRect().top-oldTop;
      const el=now.querySelector('[data-act^="help:steps"]');
      el.focus({preventScroll:true});
      if(turn.open)now.querySelector('ol').scrollIntoView({block:'nearest'});
      else el.scrollIntoView({block:'nearest'});
      return;
    }
    if(k==='target'&&!unavailable(turn.id)){
      context.target=turn.id;shell();keep();
      if(window.matchMedia('(max-width:900px)').matches)action('close');
      else $('.canvas [data-act="help:return"]')?.focus({preventScroll:true});
      return;
    }
    if(k==='copy'){
      const d=topic(turn.id);
      const text=[d.title,d.answer,...(turn.open?d.steps:[])].join('\n');
      const status=document.getElementById('copied-'+arg);
      navigator.clipboard?.writeText(text).then(()=>status.textContent='Ответ скопирован').catch(()=>status.textContent='Не удалось скопировать ответ');
      return;
    }
    if(k==='like'||k==='dislike'){turn.feedback=turn.feedback===k?'':k;keep()}
  }
  function related(ids,fill=false,extra=''){
    return '<div class="chips">'+ids.map(id=>chip((fill?'help:fill:':'help:ask:')+id,esc(topic(id).follow||topic(id).title))).join('')+extra+'</div>';
  }
  function response(turn,n){
    const d=topic(turn.id);
    if(turn.error)return '<div class="stack" role="alert"><h3>Не удалось выполнить поиск</h3><p>Произошёл сбой при поиске инструкции. Попробуйте ещё раз.</p>'+button('help:retry:'+n,'Повторить','btn secondary small top')+'</div>';
    if(turn.refusal)return '<div class="stack"><p>Я не могу выполнить назначение или подтвердить действие за вас. Могу показать инструкцию. Получателя и сроки вы проверяете сами.</p>'+related(turn.ids)+'</div>';
    if(!d)return '<div class="stack"><h3>'+(turn.prompt||'Подходящей инструкции пока нет')+'</h3>'+
      (turn.prompt?'':'<p class="sub">Уточните действие и раздел LMS или выберите один из примеров.</p>')+
      related(turn.ids||suggested.slice(0,3),!turn.prompt)+'</div>';
    const path=area(turn.id);
    const visit=unavailable(turn.id)
      ?d.restricted?'<p class="sub note">Переход недоступен. Проверьте модуль и права роли.</p>':'<p class="sub note">У вашей роли нет доступа к разделу «'+d.section+'». Обратитесь к администратору LMS.</p>'
      :context.target===turn.id?link('help:return','Вернуться к исходной странице'):button('help:target:'+n,'Открыть раздел '+icon('right','s'),'btn secondary small');
    return '<div class="stack"><p>'+d.answer+'</p><div class="box stack">'+
      '<div class="row">'+visual('text')+'<div class="compact grow"><span class="sub">Инструкция · '+path+'</span><b>'+d.title+'</b></div></div>'+
      '<div class="help-path sub">'+d.section+icon('right','s')+d.field+'</div>'+
      button('help:steps:'+n,(turn.open?'Скрыть шаги':'Показать шаги')+icon(turn.open?'up':'down','s'),'link top','aria-expanded="'+!!turn.open+'" aria-controls="steps-'+n+'"')+
      '<div id="steps-'+n+'" class="stack" '+(turn.open?'':'hidden')+'><ol class="help-list stack">'+d.steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+(d.tip?'<p class="note">'+d.tip+'</p>':'')+'</div>'+visit+'</div>'+
      '<div class="row tiny-actions">'+tool('help:copy:'+n,'Копировать ответ','copy')+tool('help:like:'+n,'Полезно','like',turn.feedback==='like'?'blue':'')+tool('help:dislike:'+n,'Не помогло','dislike',turn.feedback==='dislike'?'blue':'')+'<span class="sub" id="copied-'+n+'" aria-live="polite">'+(turn.feedback?'Спасибо за отзыв':'')+'</span></div></div>';
  }
  function view(){
    const label=({welcome:'К командам',report:'В отчёт',history:'К истории',confirm:'К подтверждению',source:'К материалу'})[context.from]||'К проверке';
    const header='<div class="within between help-bar">'+back('help:exit',label)+'<span class="row sub">'+icon('support','s')+'Помощь по системе</span></div>';
    const turns=context.turns,last=topic(turns.at(-1)?.id);
    const body=turns.length?turns.map((t,i)=>'<div id="turn-'+i+'" class="help-turn sections">'+bubble(t.q)+response(t,i)+'</div>').join('')+
      (last?'<div class="stack follow"><b>По этой теме</b>'+related(last.related.slice(0,2),false,last===helpTopics.review?chip('help:delegate','Назначь сам'):'')+'</div>':'')
      :'<div class="stack"><h2>Какой у вас вопрос по LMS?</h2><p class="sub">Напишите свой вопрос или выберите пример. Перед отправкой его можно изменить.</p><b>Примеры по 6 темам</b>'+related(suggested,true)+'</div>';
    const more=turns.length?'<div class="stack">'+button('help:examples','Примеры по 6 темам '+icon(context.examples?'up':'down','s'),'link top','aria-expanded="'+!!context.examples+'"')+(context.examples?'<div id="examples">'+related(suggested,true)+'</div>':'')+'</div>':'';
    return [header,body+more,''];
  }
  function destination(){
    const id=context.target,d=topic(id);
    if(!d ||unavailable(id))return home?employeeHome():courseEditor();
    const path=area(id);
    const rows={
      assign:[['Курс',COURSE],['Статус','Опубликован'],['Доступ','Сразу после назначения'],['Получатели','Сотрудникам']],
      assignIssue:[['Курс',COURSE],['Публикация','Активна'],['Состояние','Опубликован']],
      publish:[['Курс',COURSE],['Публикация','Обычная публикация'],['Аудитория','Сотрудникам']],
      schedule:[['Курс',COURSE],['Дата начала','15 января'],['Открыть доступ','В дату начала курса']],
      check:[['Курс',COURSE],['Список пользователей','1 сотрудник'],['Статус','Не начат']],
      create:[['Тип','Онлайн-курс'],['Содержание','Добавить элемент'],['Материал','Статья']],
      weights:[['Проверка покупки','20 %'],['Оформление возврата','20 %'],['Возврат денежных средств','20 %'],['Итоговый тест','40 %'],['Сумма весов','100 %']],
      quiz:[['Тест','Итоговый тест'],['Ограничить число попыток до','2'],['Процент прохождения','80 %'],['Повторное прохождение через','Выключено']],
      sequence:[['Элемент','Итоговый тест'],['Обязательный','Да'],['Последовательное прохождение','Включено']],
      quizAdd:[['Тип элемента','Тест'],['Материал','Итоговый тест'],['Вопросы','5']],
      program:[['Этап 1','Основы'],['Порядок курсов','Последовательно'],['Этап 2','Практика']],
      plan:[['Ожидают назначения','1 сотрудник'],['Тип плана','Создать из шаблона'],['Шаблон','Первая неделя']],
      planIssue:[['Руководитель','Не указан'],['Этапы','2 этапа'],['Задачи','3 задачи']],
      template:[['Шаблон','Первая неделя'],['Длительность','7 дней'],['Статус','Черновик']],
      stages:[['Первый этап','Знакомство с командой'],['Условие перехода','Завершить все элементы'],['Следующий этап','Работа с клиентами']],
      deadline:[['Назначенный план','Первая неделя'],['Дата окончания','15 января'],['Новая дата','17 января']]
    };
    const preview=(d.rows||rows[id]).map(([label,value])=>'<div class="between wrap"><span class="sub">'+label+'</span><b>'+value+'</b></div>').join('<div class="line"></div>');
    return '<div class="course-content col">'+back('help:return',panelOpen?'К исходной странице':'Вернуться в чат')+
      '<div class="block"><span class="row sub">'+path+icon('right','s')+d.section+'</span><div class="row wrap"><h1>'+d.section+'</h1>'+tag('Предпросмотр')+'</div></div>'+
      '<div class="box stack"><div class="row">'+visual(d.area?'text':planIds.includes(id)?'compass':'learn')+'<div class="compact"><span class="sub">'+(path==='Обучение'&&editor&&['assign','publish','assignIssue','schedule','weights','sequence','quizAdd','check'].includes(id)?COURSE:path)+'</span><h2>'+d.field+'</h2></div></div>'+
      '<div class="line"></div>'+preview+'</div><p class="sub">Демонстрационный переход. Данные LMS не изменяются.</p></div>';
  }
  return {suggested,titles,handle,open,actions,view,destination,isHelp};
})();
