'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),copy=x=>JSON.parse(JSON.stringify(x)), uniq=a=>[...new Set(a.filter(Boolean))],norm=s=>String(s??'').toLowerCase().replaceAll('ё','е').replace(/[{}]/g,'').trim(), esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ic=(k,m='')=>`<i aria-hidden="true" class="i ${m}" style="--icon:url(assets/${k}.svg)"></i>`,down=ic('chevron-down-outlined','mini'),act=(a,label,c='link',props='')=>`<button type="button" class="${c}" data-a="${esc(a)}" ${props}>${label}</button>`,btn=(a,t,c='secondary',disabled=false)=>act(a,t,'btn '+c,disabled?'disabled':''),icon=(a,k,t)=>act(a,ic(k),'square',`title="${esc(t)}" aria-label="${esc(t)}"`),plus=ic('sg-plus','mini'),back=(s,a='back')=>act(a,ic('sg-arrow-left','mini')+s,'back');
const html=(a,fn)=>a.map(fn).join(''),opts=(arr,v)=>html(arr,x=>{let [k,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}" ${String(k)==String(v)?'selected':''}>${esc(t)}</option>`}),sel=(k,arr,v,title='',props='')=>`<span class="sel"><select data-k="${k}" aria-label="${esc(title||k)}" ${props}>${opts(arr,v)}</select>${down}</span>`,inp=(k,v='',ph='',type='text',attrs='')=>`<input type="${type}" data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(ph||k)}" ${attrs}>`,find=(k,v,ph)=>`<div class="find">${ic('magnifier-outlined','mini')}${inp(k,v,ph,'search')}</div>`,field=(t,node,h='')=>`<label class="field"><span>${t}</span>${node}${h?'<small>'+h+'</small>':''}</label>`;
const tag=(t,c='')=>`<span class="tag ${c}">${esc(t)}</span>`,check=(k,l,on,disable=false,c='')=>`<label class="choice ${disable?'muted':''}"><input type="checkbox" class="${c}" aria-label="${esc(l||(k.startsWith('channel:')?'Включить канал '+channel(k.split(':')[1]):k))}" data-k="${esc(k)}" ${on?'checked':''} ${disable?'disabled':''}>${l}</label>`,note=(txt,c='')=>`<div class="notice ${c}">${ic(c==='ok'?'check-outlined':'info')}<div>${txt}</div></div>`,line=(l,v)=>`<div class="pair"><span class="muted">${l}</span><div>${v}</div></div>`,row=(...a)=>'<div class="flex wrap">'+a.join('')+'</div>',fold=(t,b,open=false)=>`<details ${open?'open':''}><summary>${t}</summary><div class="stack">${b}</div></details>`;
const N='notification_center',E='email',P='push',S='sms',M='myteam',J='json_integration',allC=[N,E,P,M,J,S],short={[N]:'ЦУ',[E]:'Email',[P]:'Push',[S]:'SMS',[M]:'MyTeam',[J]:'JSON'},channel=c=>c===M?'MyTeam · бот':c===J?(company==='app'?'Приложение компании':'Корпоративный мессенджер')+' · JSON':source.channels[c];
const base='/settings/notification-templates',params=new URLSearchParams(location.search),company=['team','app'].includes(params.get('company'))?params.get('company'):'demoCompany',demo=params.get('demo')||'',read=demo==='read',denied=demo==='denied',manage=!read&&demo!=='restricted',cfgKey='sg-notifications-v5-demo-'+company+(params.has('qa')?'-test-'+params.get('qa'):'');
let db;try{db=params.get('qa')==='gallery'?null:JSON.parse(localStorage.getItem(cfgKey))}catch{}db=db||{live:{},history:{},tests:{},connections:{},titles:{}};
const save=()=>{if(params.get("qa")==="gallery")return;try{localStorage.setItem(cfgKey,JSON.stringify(db))}catch{toast('Память браузера заполнена. Изменения доступны до закрытия страницы.')}};
const library=Object.fromEntries(source.templates.map(x=>[x.id,x])),setting=id=>source.settings.find(v=>v.id==id),protectedIds=[30,31,63,64,73,74,75],isPart=t=>t.ref>=160&&t.ref<=166,locked=t=>protectedIds.includes(t.ref);
const branch=[[117,115,116],[131,132,133],[135,136,137,138],[122,123],[81,82],[179,180]],group=id=>branch.find(a=>a.includes(+id))||[+id],trigger=id=>group(id)[0];
const employee='Сотрудник плана',leader='Руководитель плана',helper='Помощники плана',roles={117:employee,115:leader,116:helper,131:employee,132:leader,133:helper,135:employee,136:leader,137:'Автор плана',138:helper,122:leader,123:helper,2332:employee,2333:'Ответственный',2334:'Текущий проверяющий',2335:'Ответственный',51:'Без записи на курс',77:'Участник потока',81:'Коллега',82:'Руководитель',154:'Руководитель',383:'Кандидат',5940:'Подписчик вакансии',391:'Назначивший план',170:leader,171:leader,172:leader,38:'Сотрудник',41:'Сотрудник',169:'Сотрудник',60:'Куратор курса',99:'Участник потока'};
function role(id){let x=library[id];return roles[id]||({'сотруднику':'Сотрудник','помощнику':helper,'руководителю':'Руководитель','проверяющему':'Проверяющий','куратору':'Куратор','автору':'Автор'}[x.name.split(' · ')[1]])||x.recipient_description?.split(/[.,(]/)[0]?.trim()||'Получатель события'}
const triggers={383:'Назначен план пребординга кандидату',121:'В плане остались незавершённые элементы',117:'План назначен',131:'План ещё не завершён',135:'Срок плана истёк',122:'Задача выполнена с отчётом',38:'Назначен курс',51:'Открыты новые потоки',2332:'Открыта контрольная точка',2335:'Сотрудник отправил ответы',169:'Наступает срок опроса',81:'Назначена оценка 360°'};
const event=id=>triggers[trigger(id)]||library[id].name.split(' · ')[0],kind=id=>[131,135,171,172,167,168,169,389,390,391,173,174,175,176,179,180,77,79,99,60,104,105,106,107].includes(trigger(id))?'Относительно даты':library[id].mode==='Без прямого задания'?'По событию':library[id].mode;
const clean=v=>String(v||'').replace(/<a\b[^>]*href="(\{{2,3}[\w]+\}{2,3})"[^>]*>([\s\S]*?)<\/a>/gi,'$2 $1').replace(/<\/(p|li|div)>|<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/ +\n/g,'\n').replace(/\n\s+/g,'\n').trim();
const typeNames={onboarding:'Адаптация',internship:'Стажировка',coaching:'Ввод в наставничество',preboarding:'Пребординг'},planTypes=Object.keys(typeNames);
const fragments=['Вернуться к обучению после 14 дней','Курс начнётся через 3 дня','Курс начинается сегодня','Курс закончится через 3 дня','Курс заканчивается сегодня','Пропущенные курсы','Новые комментарии'];
function schedule(id){let k=trigger(id),x=library[id],time=x.refs.map(r=>String(setting(r)?.val||'').match(/\d\d:\d\d/)?.[0]).find(Boolean)||'';
if([131,135].includes(k))time='';
if([170,171,172,2332,2333,41].includes(k))time='08:00';if([2334,167,168,169].includes(k))time='10:00';
return {time,zone:'',step:k===131?15:k===135?7:2,count:k===172?3:'',days:k===168?[7,15,30]:[167,169].includes(k)?[7,5,1]:[3,1],week:[1,2,3,4,5],own:false,repeat:true,first:true,more:[]}}
function build(x){
let t={ref:x.id,id:String(x.id),name:x.name,tags:x.tag_list.slice(),descr:'',roles:[role(x.id)],channels:x.enabled.slice(),on:!!x.enabled.length,s: schedule(x.id),rules:[],texts:{},legacy:[],target:x.id===5940?'Вакансия':'Без перехода',version:1};
for(let c of allC){let p=c===N?'':c+'_',saved=x.saved.includes(c),has=x[p+'text'],demoText=saved&&!has;
let body=clean(has)||(saved?(x.vars.includes('user_firstname')?'Здравствуйте, {{user_firstname}}!\n':'')+event(x.id)+'. '+(x.vars.includes('plan_name')?'Откройте план «{{plan_name}}» и проверьте сроки.':x.vars.includes('course_name')?'Перейдите к курсу «{{course_name}}».':'Подробности доступны в разделе «'+x.module+'».'):'');
if([P,M].includes(c)&&/<[a-z]/i.test(has||''))t.legacy.push(c);
if(c===P&&t.legacy.includes(c))body=has;
if(x.id===51&&c===P&&company!=='demoCompany'){body='Открыта запись на тренинг';t.legacy=t.legacy.filter(v=>v!==P)}
if(x.id===77&&c===M)body='Тренинг скоро закончится. Отметьте своё присутствие';
if(x.id===51&&[J,M].includes(c)&&company!=='demoCompany'){body='Выберите удобное время для курса «{{course_name}}»';t.legacy=t.legacy.filter(v=>v!==c)}
if([82,121].includes(x.id)&&[N,E].includes(c))body=x.id===82?'Пройдите оценку для каждого сотрудника.':'Проверьте незавершённые элементы этапа.';
if(x.id===383&&saved)body='Вам назначен план «{{preboarding_plan_name}}». {{candidate_url_preboarding}}';
if(locked(t)&&saved)body='Демонстрационное сообщение. Код доступа заменён примером.';
if(x.id===41&&[N,E].includes(c))body='Ваши новости обучения за сегодня';
let title=x.id===51&&c===J?'Открыта запись на тренинг':clean(x[p+'subject'])||((saved||x.id===41)&&![S,M].includes(c)?event(x.id):'');
if(c===E&&!locked(t)){body=has||body;title=x.email_subject||title}if(c===N&&x.id===67)body='';t.texts[c]={base:{title,body},ru:{},en:{},demo:demoText};
if(x.id===81&&[N,E].includes(c))t.texts[c].ru={title:'Вас пригласили оценить коллегу',body:'Откройте анкету и поделитесь обратной связью.'};
}
if(x.id===51&&company!=='demoCompany'){t.channels=[M,J];t.on=true}
if(x.id===41)t.blocks=fragments.map((name,i)=>({name,include:i===0,[N]:false,[E]:false,body:{[N]:name,[E]:name+'. Откройте раздел «Обучение».'}}));
if([82,121].includes(x.id))t.inner=x.id===82?'{{appraisable_name}} · {{role}} · до {{deadline}}':'{{name}}';
return t}
const originals=Object.fromEntries(source.templates.map(x=>[x.id,build(x)])), live=id=>db.live[id]||originals[id], get=id=>live(id),raw=t=>library[t.ref],active=t=>!!t.on&&t.channels.length>0,avail=c=>company!=='demoCompany'||[N,E,P].includes(c),supports=(t,c)=>t.ref===383?[E,S,J].includes(c):isPart(t)||t.ref===41?[N,E].includes(c):locked(t)?uniq([...raw(t).saved,...raw(t).enabled]).includes(c):true;
const issue=(t,c)=>!supports(t,c)?'Недоступен для этого события':!avail(c)?'Недоступен в компании':db.connections[c]===false||((demo==='offline'||demo==='restricted')&&c===J&&db.connections[c]!==true)?'Не подключён':'';
const order=[117,115,116,131,135,122,2334,38,51,41,5940,383,77,81,82,154,169,171,172,2332,2333,2335,132,133,67];
function records(){return uniq([...Object.keys(originals),...Object.keys(db.live)]).map(get).sort((a,b)=>(a.new?-1:order.includes(a.ref)?order.indexOf(a.ref):99)-(b.new?-1:order.includes(b.ref)?order.indexOf(b.ref):99)||a.name.localeCompare(b.name,'ru')||+a.id-+b.id)}
function related(t){return source.templates.filter(x=>x.id!==t.ref&&x.job&&x.job===raw(t).job)}
function when(t){
let k=trigger(t.ref),s=t.s;
return ({117:'При назначении',131:'Каждые '+s.step+' '+daysWord(s.step)+' от старта',135:'На следующий день и каждые '+s.step+' дн.',122:'После сдачи отчёта',51:'При открытии записи',38:'При назначении или к старту',41:'Ежедневно',171:'За '+s.days.join(', ')+' дн. до срока',172:'После срока, каждые '+s.step+' '+daysWord(s.step),167:'За '+s.days.join(', ')+' дн. до срока',168:'Через '+s.days.join(', ')+' дн. после срока',2334:'По будням в 10:00, один раз',2332:s.before>0?'За '+s.before+' дн. до встречи':'В день открытия',2333:s.before>0?'За '+s.before+' дн. до встречи':'При открытии опроса',77:'За 15–20 минут до конца',79:'Через 2 часа после конца',60:'За час до начала',99:'За час до начала',383:'При назначении',5940:'При совпадении с подпиской',169:'За '+s.days.join(', ')+' дн. до срока'})[k]||(kind(k)==='По событию'?'При наступлении события':kind(k))}
const effective=(t,c,f,lang='ru')=>{let o=t.texts[c],v=o[lang]?.[f];if(lang!=='base'&&v?.trim())return [v,'Используется перевод'];for(let k of (t.new?[c]:uniq([c,N,E]))){let s=t.texts[k].base[f];if(s?.trim())return [s,k===c?'Используется базовый текст':'Взят из '+short[k]]}return ['','Значение отсутствует']};
const route=()=>location.hash.slice(1).split('?')[0]||base,qp=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const saveHistory=(t,txt,test=false)=>{let l=test?db.tests:db.history;(l[t.id]??=[]).unshift({time:now(),title:txt,v:t.version,doc:test?null:copy(t)});l[t.id].length=Math.min(l[t.id].length,12)};

let page='',work=null,ch='',dirty=false,baseline='',lang='base',previewLang='ru',alt='',long=false,context='',htmlMode=false,showDigest=false,additions=[],originalMode={},rename=false,backState=null,cursor=null,autoTitle=true,attempted=false,backups={},pendingLeave=null,checkpoint='',selectionHint='',formError='',urlOrigin='',linkIndex=0;
const now=()=>new Date().toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}),stamp=()=>String(Date.now()),daysWord=n=>(+n%100>=11&&+n%100<=14)?'дней':+n%10===1?'день':[2,3,4].includes(+n%10)?'дня':'дней';
const saved=(t,c)=>Object.values(t.texts[c]||{}).some(v=>v?.body?.trim());
const planEvents=new Set([117,131,135,122,170,171,172,2332,2333,2334,2335,118,119,120,121]);
function allowedPlan(t){return t.ref===383?['preboarding']:planEvents.has(trigger(t.ref))?planTypes:[]}
const plan=t=>t.rules.some(r=>r.field==='Тип плана')?allowedValues(t,'Тип плана'):allowedPlan(t).length===1?allowedPlan(t):[];
const scope=t=>!allowedPlan(t).length?'':plan(t).length?plan(t).map(k=>typeNames[k]).join(', '):t.rules.some(r=>r.field==='Тип плана')?'Уточните тип':'Все подходящие типы';
const planMatch=(t,k)=>allowedPlan(t).includes(k)&&(!t.rules.some(r=>r.field==='Тип плана')||plan(t).includes(k));
const shortName=t=>t.ref===383?'Назначен план пребординга':t.customName?t.name:t.name.replace(/ · (сотруднику|помощник[ау]м?|руководителю|автору|кандидату|проверяющему|ответственному)$/i,'');
const readRole=t=>t.roles.map(r=>r===employee?'Сотрудник':r).join(', ');
function autoName(t){
 const area=plan(t).length===1?plan(t)[0]:'',who=({[leader]:'руководителю',[employee]:'сотруднику',[helper]:'помощникам'})[t.roles[0]];
 if(trigger(t.ref)===117&&who)return (({internship:'Назначена стажировка',onboarding:'Назначен план адаптации',coaching:'Назначен ввод в наставничество',preboarding:'Назначен план пребординга'})[area]||'Назначен план')+' · '+who;
 return (t.ref===383?'Назначен план пребординга · кандидату':event(t.ref)+(area?' · '+typeNames[area]:'')+(who?' · '+who:''))
}
function syncType(t){context=plan(t)[0]==='internship'?'Сотрудник стажировки':'Сотрудник адаптации';if(t.new&&autoTitle)t.name=autoName(t)}
function setPlan(t,v){
 t.rules=t.rules.filter(r=>r.field!=='Тип плана');
 if(v.length)t.rules.unshift({field:'Тип плана',op:'входит в',values:v.filter(x=>allowedPlan(t).includes(x))});
 t.resolve=false;syncType(t)
}
const inScope=(t,kindValue,c)=>planMatch(t,kindValue)&&!records().some(z=>z.id!==t.id&&active(z)&&z.resolve&&trigger(z.ref)===trigger(t.ref)&&z.roles.some(a=>t.roles.includes(a))&&z.channels.includes(c)&&plan(z).includes(kindValue)&&!plan(t).length);
const toggleIn=(arr,v,on)=>on?uniq([...arr,v]):arr.filter(x=>x!==v);
function commit(t,message){
 let z=copy(t),old=live(z.id);
 if(old)saveHistory(old,'До изменения');
 z.new=false;delete z.copyFrom;z.version=(old?.version||0)+1;z.modified=new Date().toISOString();db.live[z.id]=z;saveHistory(z,message);save();return z
}


const adminName='Анна Петрова';
function statusControl(t, inList=false){
 const on=inList?active(t):t.on;
 const fixed=read||locked(t)||isPart(t);
 const title=fixed?(read?'Только просмотр':isPart(t)?'Настраивается в сводке':'Системный шаблон'):inList?'Изменить статус':'Статус изменится после сохранения';
 const key=inList?'status:'+t.id:'enabled';
 const label=inList?'Отправка · '+t.name:'Отправка уведомлений';
 return '<label class="choice template-status" title="'+title+'"><input type="checkbox" class="sw" role="switch" aria-label="'+esc(label)+'" data-k="'+key+'" '+(on?'checked ':'')+(fixed?'disabled':'')+'>'+(inList?'':'<span>'+(on?'Включён':'Выключен')+'</span>')+'</label>';
}
