'use strict';

const modules = [
  {id:'learning', name:'Обучение', icon:'education'},
  {id:'people', name:'Сотрудники и структура', icon:'team'},
  {id:'onboarding', name:'Адаптация', icon:'rocket'},
  {id:'assessment', name:'Оценка', icon:'trophy'},
  {id:'development', name:'ИПР', icon:'career'},
  {id:'mentoring', name:'Наставничество', icon:'staff'},
  {id:'goals', name:'Цели и результаты', icon:'trend'},
  {id:'platform', name:'Платформа', icon:'settings'}
];

// Only the original 20 entries have idea=false. Dependencies model example workflows.
const tools = (() => {
  const list=[];
  function group(module, group, examples, rows) {
    for(const [id,name,desc,write=false,requires=[]] of rows){
      list.push({id,name,desc,module,group,write,idea:examples,requires});
    }
  }

  group('learning','Курсы и программы',false,[
    ['find_courses','Поиск курсов','Найти опубликованные курсы по названию и описанию'],
    ['find_programs','Поиск программ','Найти действующие программы обучения']
  ]);
  group('learning','Прохождения и отчёты',false,[
    ['get_learning_summary','Сводка по обучению','Посчитать просрочки и статусы по курсам или отделам'],
    ['find_learnings','Прохождение курсов','Посмотреть сроки, статусы и прогресс каждого сотрудника'],
    ['find_program_results','Прохождение программ','Получить результаты сотрудников по программам']
  ]);
  group('learning','Назначения и сроки',false,[
    ['check_assignment','Проверка назначения','Уточнить, кому можно назначить курс или программу'],
    ['assign_course','Назначение курса','Назначить опубликованный курс и уведомить получателей',true,['find_courses','find_employees','check_assignment']],
    ['assign_program','Назначение программы','Поставить назначение программы в очередь',true,['find_programs','find_employees','check_assignment']],
    ['change_learning_deadline','Перенос срока','Изменить срок активных прохождений курса',true,['find_learnings']]
  ]);
  group('learning','Просмотр черновиков',false,[
    ['find_drafts','Поиск черновиков','Найти свои неопубликованные курсы и программы'],
    ['get_draft','Просмотр черновика','Посмотреть структуру своего курса или программы'],
    ['get_draft_lesson','Содержание урока','Прочитать статью или вопросы теста в своём черновике']
  ]);
  group('learning','Редактор курсов',false,[
    ['save_course_draft','Черновик курса','Создать или изменить собственный черновик курса',true],
    ['save_course_article','Статья в черновике курса','Добавить статью или заменить её содержимое',true,['find_drafts','get_draft']],
    ['save_course_test','Тест в черновике курса','Создать тест или заменить все его вопросы',true,['find_drafts','get_draft','get_draft_lesson']]
  ]);
  group('learning','Редактор программ',false,[
    ['save_program_draft','Черновик программы','Создать или изменить собственный черновик программы',true],
    ['save_program_section','Раздел программы','Настроить условия раздела и список курсов',true,['find_drafts','get_draft','find_courses']]
  ]);
  group('people','Справочники',false,[
    ['find_departments','Поиск отделов','Найти отделы в доступной части оргструктуры'],
    ['find_employees','Поиск сотрудников','Найти сотрудников по имени, отделу или группе']
  ]);
  group('platform','Подключение',false,[
    ['get_context','Контекст подключения','Определить компанию, владельца подключения и доступные действия']
  ]);

  group('learning','Личный кабинет',true,[
    ['get_my_learnings','Моё обучение','Посмотреть свои курсы, прогресс и сроки'],
    ['get_my_certificates','Мои сертификаты','Найти выданные сертификаты и даты окончания их действия'],
    ['search_available_courses','Доступные мне курсы','Искать материалы в своём каталоге обучения'],
    ['bookmark_course','Избранные курсы','Сохранить курс в личном списке избранного',true,['search_available_courses']]
  ]);
  group('learning','Мероприятия',true,[
    ['find_sessions','Расписание занятий','Найти вебинары и тренинги с доступными местами'],
    ['get_session_attendance','Посещаемость занятий','Узнать, кто присутствовал на мероприятии'],
    ['register_for_session','Запись на занятие','Забронировать себе место в открытой группе',true,['find_sessions']],
    ['cancel_registration','Отмена записи','Отменить свою запись на предстоящее занятие',true,['find_sessions']]
  ]);
  group('learning','Заявки и бюджет',true,[
    ['find_training_requests','Заявки на обучение','Найти доступные заявки и этапы согласования'],
    ['get_training_budget','Бюджет на обучение','Узнать остаток бюджета своей команды'],
    ['create_training_request','Новая заявка','Подготовить черновик заявки на внешнее обучение',true],
    ['return_training_request','Возврат заявки','Вернуть заявку на доработку с комментарием',true,['find_training_requests']]
  ]);
  group('people','Команда',true,[
    ['get_my_team','Мои подчинённые','Получить список своих прямых подчинённых'],
    ['find_managers','Руководители отделов','Найти ответственного руководителя подразделения'],
    ['get_team_headcount','Численность команды','Посмотреть численность доступных подразделений']
  ]);
  group('people','Группы сотрудников',true,[
    ['find_employee_groups','Список групп','Найти группы и посмотреть правила отбора'],
    ['get_group_members','Состав группы','Получить список участников выбранной группы'],
    ['create_employee_group','Новая группа','Создать статическую группу для назначения обучения',true],
    ['add_group_members','Добавление в группу','Добавить сотрудников в доступную статическую группу',true,['find_employee_groups','find_employees']]
  ]);
  group('onboarding','Планы адаптации',true,[
    ['get_my_onboarding','Мой план адаптации','Посмотреть свои этапы и задачи на ближайшую неделю'],
    ['find_onboarding_templates','Шаблоны адаптации','Подобрать план для должности и отдела'],
    ['find_onboarding_plans','Назначенные планы','Найти планы адаптации сотрудников в своей команде'],
    ['assign_onboarding_plan','Назначение плана','Назначить сотруднику адаптацию по шаблону',true,['find_employees','find_onboarding_templates']],
    ['save_onboarding_template','Черновик плана','Сохранить этапы и наполнение нового плана',true]
  ]);
  group('onboarding','Задачи и встречи',true,[
    ['find_onboarding_tasks','Задачи новичков','Найти открытые и просроченные задачи новичков'],
    ['add_onboarding_task','Новая задача','Добавить задачу в план адаптации сотрудника',true,['find_onboarding_plans']],
    ['schedule_onboarding_meeting','Контрольная встреча','Запланировать встречу с новичком в рамках плана',true,['find_onboarding_plans']]
  ]);
  group('onboarding','Результаты адаптации',true,[
    ['get_onboarding_summary','Сводка по адаптации','Сопоставить сроки и статусы планов по отделам'],
    ['find_onboarding_reviews','Результаты на проверке','Найти результаты, ожидающие подтверждения'],
    ['return_onboarding_review','Доработка результата','Вернуть результат новичку с пояснением',true,['find_onboarding_reviews']]
  ]);
  group('assessment','Оценочные листы',true,[
    ['find_checklists','Шаблоны оценочных листов','Подобрать оценочный лист под рабочую задачу'],
    ['get_checklist','Критерии оценки','Посмотреть шкалу и критерии выбранного листа'],
    ['save_checklist_draft','Черновик оценочного листа','Подготовить критерии и шкалу для нового листа',true],
    ['find_observations','Сессии наблюдений','Найти запланированные сессии оценки'],
    ['schedule_observation','Наблюдение за сотрудником','Подготовить сессию с выбранным оценочным листом',true,['find_checklists','find_employees']]
  ]);
  group('assessment','Оценка 360°',true,[
    ['get_my_assessment_report','Мои результаты 360°','Посмотреть доступные итоги своей оценки'],
    ['find_assessment_cycles','Циклы оценки','Найти действующие циклы и сроки этапов'],
    ['get_assessment_progress','Статусы заполнения','Узнать долю заполненных анкет без ответов респондентов'],
    ['prepare_assessment_cycle','Новый цикл оценки','Подготовить черновик цикла и расписание этапов',true]
  ]);
  group('assessment','Компетенции',true,[
    ['find_competencies','Поиск компетенций','Найти компетенции и поведенческие индикаторы'],
    ['find_job_profiles','Профили должностей','Сравнить целевые уровни компетенций по должностям'],
    ['save_competency_profile','Черновик профиля','Составить перечень компетенций для должности',true,['find_competencies']]
  ]);
  group('development','Планы развития',true,[
    ['get_my_idp','Мой ИПР','Посмотреть свои цели развития и ближайшие сроки'],
    ['find_team_idps','ИПР команды','Найти действующие планы развития подчинённых'],
    ['get_idp_summary','Сводка по ИПР','Сравнить выполнение планов по подразделениям'],
    ['save_idp_draft','Черновик ИПР','Подготовить собственный индивидуальный план развития',true],
    ['submit_idp','Согласование ИПР','Отправить свой план на рассмотрение руководителю',true,['get_my_idp']]
  ]);
  group('development','Задачи развития',true,[
    ['find_development_actions','Методы развития','Найти практику для выбранного навыка в справочнике'],
    ['add_idp_action','Новое мероприятие','Добавить развивающее мероприятие в свой ИПР',true,['get_my_idp']],
    ['record_idp_result','Результат мероприятия','Внести результат по задаче своего плана',true,['get_my_idp']],
    ['return_idp','Комментарии к ИПР','Вернуть подчинённому план с комментариями',true,['find_team_idps']]
  ]);
  group('mentoring','Подбор наставника',true,[
    ['find_mentors','Поиск наставников','Найти наставников по опыту и направлению'],
    ['get_mentor_capacity','Загрузка наставника','Проверить количество свободных мест'],
    ['find_mentor_candidates','Кандидаты в наставники','Посмотреть заявки, ожидающие рассмотрения'],
    ['request_mentor','Запрос наставника','Отправить выбранному наставнику запрос от своего имени',true,['find_mentors']]
  ]);
  group('mentoring','Работа с подопечными',true,[
    ['find_mentees','Мои подопечные','Посмотреть список своих активных подопечных'],
    ['get_mentoring_summary','Сводка по наставничеству','Сравнить нагрузку и результаты наставников'],
    ['get_mentoring_schedule','Встречи с наставником','Найти даты запланированных консультаций'],
    ['save_mentor_feedback','Обратная связь подопечному','Подготовить комментарий по результатам практики',true,['find_mentees']],
    ['assign_mentor','Назначение наставника','Связать наставника с выбранным подопечным',true,['find_mentors','find_employees','get_mentor_capacity']]
  ]);
  group('goals','Постановка целей',true,[
    ['get_my_goals','Мои цели','Посмотреть собственные цели на период'],
    ['find_team_goals','Цели команды','Найти доступные цели подчинённых'],
    ['get_goal_summary','Сводка по целям','Сравнить выполнение целей подразделений'],
    ['save_goal_draft','Черновик цели','Подготовить цель и критерии её выполнения',true],
    ['update_goal_progress','Прогресс по цели','Обновить свой результат за период',true,['get_my_goals']]
  ]);
  group('goals','Оценка результатов',true,[
    ['find_review_periods','Периоды оценки','Найти открытые периоды и сроки подведения итогов'],
    ['get_review_status','Статус самооценки','Проверить этапы своей оценки результатов'],
    ['save_self_review','Черновик самооценки','Сохранить собственные достижения за период',true,['find_review_periods']],
    ['request_goal_revision','Уточнение цели','Вернуть цель сотруднику с предложением доработки',true,['find_team_goals']]
  ]);
  group('platform','Уведомления',true,[
    ['get_my_notifications','Мои уведомления','Найти свои непрочитанные уведомления из LMS'],
    ['find_notification_templates','Шаблоны уведомлений','Найти шаблон по событию и каналу доставки'],
    ['save_notification_draft','Текст уведомления','Подготовить новую редакцию шаблона без отправки',true,['find_notification_templates']]
  ]);
  group('platform','Помощь по системе',true,[
    ['search_help','Поиск инструкций','Найти руководство по настройке объекта в базе знаний'],
    ['find_reports','Доступные отчёты','Найти отчёт по модулю и типу данных'],
    ['find_translations','Поиск переводов','Найти текст интерфейса по ключу или фразе']
  ]);
  return modules.flatMap(m=>list.filter(t=>t.module===m.id));
})();

// Fictional company. "rights" models the LMS ceiling, "initial" the allowed subset.
const roles=(()=>{
  const byId=new Map(tools.map(t=>[t.id,t]));
  const all=tools.map(t=>t.id);
  const scope=(...ids)=>tools.filter(t=>ids.includes(t.module)).map(t=>t.id);
  const read=ids=>ids.filter(id=>!byId.get(id).write);
  const learning=scope('learning'), people=scope('people'), onboarding=scope('onboarding');
  const assessment=scope('assessment'), idp=scope('development'), mentoring=scope('mentoring'), goals=scope('goals');
  const directory=['find_departments','find_employees'];
  const summary=['get_learning_summary','get_onboarding_summary','get_idp_summary','get_goal_summary','get_assessment_progress','get_mentoring_summary'];
  const team=[...directory,'get_learning_summary','find_learnings','get_my_team','get_team_headcount','find_onboarding_plans','find_onboarding_tasks','find_team_goals','find_team_idps'];
  const learner=['get_my_learnings','get_my_certificates','search_available_courses','bookmark_course','find_sessions','register_for_session','cancel_registration','create_training_request'];
  const own=[...learner,'get_my_onboarding','get_my_assessment_report','get_my_idp','save_idp_draft','submit_idp','add_idp_action','record_idp_result','find_development_actions','find_mentors','request_mentor','get_mentoring_schedule','get_my_goals','save_goal_draft','update_goal_progress','get_review_status','find_review_periods','save_self_review','get_my_notifications','search_help'];
  const content=['find_courses','find_programs','find_drafts','get_draft','get_draft_lesson','save_course_draft','save_course_article','save_course_test','save_program_draft','save_program_section'];
  const assignment=[...directory,'find_courses','find_programs','find_learnings','get_learning_summary','find_program_results','check_assignment','assign_course','assign_program','change_learning_deadline'];
  const events=['find_sessions','get_session_attendance','find_employees','find_employee_groups','get_group_members'];
  const base=['find_employees','find_learnings','get_learning_summary'];
  const checks=['find_checklists','get_checklist','find_observations','schedule_observation'];
  const mine=['get_my_learnings','search_available_courses','get_my_onboarding','get_my_idp','get_my_goals','search_help'];
  const list=[];
  function add(id,name,grants,enabled,kind='custom'){
    const expand=ids=>{
      const result=new Set(['get_context']);
      const include=k=>{
        if(result.has(k))return;
        if(!byId.has(k))throw new Error('Unknown tool '+k);
        result.add(k);
        byId.get(k).requires.forEach(include);
      };
      ids.forEach(include);
      return all.filter(k=>result.has(k));
    };
    const rights=expand(grants);
    const initial=expand(enabled);
    if(initial.some(k=>!rights.includes(k)))throw new Error('Invalid role '+id);
    list.push({id,name,kind,rights,initial});
  }
  add('admin','Администратор',all,[...read(all).filter(id=>!['find_program_results','get_draft_lesson','get_team_headcount','get_my_assessment_report','get_assessment_progress','find_translations','get_my_notifications','get_my_idp','get_my_goals','get_my_onboarding'].includes(id)),'assign_course','save_course_draft','save_course_article','save_program_draft','save_idp_draft','save_goal_draft','create_training_request','save_onboarding_template','save_checklist_draft'],'system');
  add('manager','Руководитель',[...own,...team,...summary,'return_idp','request_goal_revision','get_training_budget','find_training_requests','find_onboarding_reviews','return_onboarding_review'],[...mine,...base,'get_my_team','find_team_idps','get_onboarding_summary','find_team_goals'],'system');
  add('employee','Сотрудник',own,mine,'system');
  add('editor','Редактор',[...content,'search_help','find_competencies','find_notification_templates'],[...read(content),'save_course_draft','search_help'],'system');
  add('learning-admin','Администратор обучения',[...learning,...people,'find_reports'],[...read(assignment),'assign_course','assign_program','find_reports','find_sessions','find_training_requests']);
  add('regional-admin','Администратор филиала',[...assignment,...events,'find_onboarding_plans','get_onboarding_summary'],[...base,'find_courses','find_onboarding_plans','get_onboarding_summary']);
  add('lnd','Менеджер по обучению',[...assignment,...events,'find_training_requests','return_training_request','get_training_budget','find_reports'],[...read(assignment),'find_sessions','get_session_attendance','find_training_requests']);
  add('training-coordinator','Координатор обучения',[...assignment,...events],[...base,'find_courses','check_assignment','find_sessions']);
  add('author','Автор курсов',[...content.slice(0,8),'search_help'],['find_courses','find_drafts','get_draft','save_course_draft']);
  add('program-curator','Куратор программ',[...assignment,'get_draft','find_drafts','save_program_draft','save_program_section'],['find_programs','find_program_results','get_learning_summary']);
  add('methodologist','Методолог',[...content,'find_competencies','find_job_profiles','find_checklists','get_checklist','save_checklist_draft'],[...read(content),'save_course_draft','find_competencies']);
  add('trainer','Бизнес-тренер',[...events,...base,'find_courses'],['find_sessions','get_session_attendance','get_learning_summary']);
  add('events','Организатор мероприятий',events,['find_sessions','find_employee_groups']);
  add('budget','Куратор бюджета обучения',['find_training_requests','get_training_budget','return_training_request','get_learning_summary','find_departments'],['find_training_requests','get_training_budget']);
  add('onboarding-admin','Администратор адаптации',[...onboarding,...directory,...base,'find_mentors'],[...read(onboarding),'find_employees','get_learning_summary']);
  add('buddy','Помощник по адаптации',['find_onboarding_plans','find_onboarding_tasks','add_onboarding_task','schedule_onboarding_meeting','find_mentees','search_help'],['find_onboarding_tasks','search_help']);
  add('mentor','Наставник',['find_mentees','save_mentor_feedback','get_mentoring_schedule','find_onboarding_tasks','find_development_actions'],['find_mentees','get_mentoring_schedule']);
  add('mentor-coordinator','Куратор наставничества',[...mentoring,...directory],['find_mentors','get_mentor_capacity','get_mentoring_summary']);
  add('assessor','Оценщик',checks,['find_checklists','get_checklist','find_observations']);
  add('assessment-admin','Администратор оценки',[...assessment,...directory,'find_reports'],[...read(assessment).filter(k=>k!=='get_my_assessment_report'),'find_employees']);
  add('competency-owner','Менеджер по компетенциям',['find_competencies','find_job_profiles','save_competency_profile','find_development_actions'],['find_competencies','find_job_profiles']);
  add('development-coordinator','Куратор ИПР',[...idp,'find_competencies','find_job_profiles',...directory],['find_team_idps','get_idp_summary','find_development_actions']);
  add('goal-admin','Администратор целеполагания',[...goals,...directory],['get_goal_summary','find_team_goals','find_review_periods']);
  add('hrbp','HR-бизнес-партнёр',[...team,...summary,'find_program_results','find_mentors','find_job_profiles','find_reports'],[...summary,'find_departments','find_reports']);
  add('analyst','HR-аналитик',[...summary,'find_reports','find_departments','get_team_headcount','get_training_budget'],[...summary,'find_reports']);
  add('director','Директор подразделения',[...team,...summary,'get_training_budget'],[...summary,'get_team_headcount']);
  add('line-manager','Начальник смены',[...team,...checks,'find_onboarding_reviews'],['get_learning_summary','get_my_team','find_onboarding_tasks','find_observations']);
  add('intern','Стажёр',[...learner,'get_my_onboarding','search_help'],['get_my_learnings','get_my_onboarding']);
  add('contractor','Внешний слушатель',['get_my_learnings','get_my_certificates','find_sessions'],[]);
  add('org-admin','Администратор оргструктуры',people,[...directory,'find_employee_groups','find_managers']);
  add('comms','Редактор уведомлений',['find_notification_templates','save_notification_draft','find_translations','search_help'],['find_notification_templates','search_help']);
  add('support','Специалист поддержки',[...directory,'find_translations','search_help','find_notification_templates','find_reports'],['search_help','find_translations']);
  return list;
})();
