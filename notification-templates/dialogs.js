let focusReturn,menuEl,closeExtra=null,toastID,dialogState='',testing=false,returnUrl='',connectCh=E,returnY=0;
function toast(text,negative=/^(Не удалось|Список изменился|Память|Копирование)/.test(text)){
 if(writeFailed&&!negative){writeFailed=false;text='Не удалось записать данные в браузер. Изменения доступны до закрытия страницы.';negative=true}
 const n=$('.snack');
 n.innerHTML=ic(negative?'snackbar-negative':'snackbar-positive',negative?'bad':'ok')+'<span>'+esc(text)+'</span>'+icon('dismiss','cross-outlined','Закрыть уведомление');
 n.hidden=false;clearTimeout(toastID);toastID=setTimeout(()=>n.hidden=true,5000)
}
function closePop(){if($('#pop').innerHTML){$('#pop').innerHTML='';menuEl?.setAttribute('aria-expanded','false');menuEl?.focus({preventScroll:true});menuEl=null}}
function menu(anchor,items){
 closePop();if(!anchor)return;
 const p=$('#pop');menuEl=anchor;anchor.setAttribute('aria-expanded','true');
 const isFilter=!!anchor.closest('#strip,#pickerfilters,.list-tools');
 p.innerHTML='<div class="menu '+(isFilter?'filter-drop':'')+'">'+(Array.isArray(items)?items.map(([a,l])=>act(a,esc(l),'option')).join(''):items)+'</div>';
 positionMenu();
 p.querySelector('button,input')?.focus({preventScroll:true})
}
function positionMenu(){
 const m=$('.menu'),a=menuEl;
 if(!m||!a)return;
 if(!a.isConnected)return closePop();
 const r=(a.closest('.ftrigger')||a).getBoundingClientRect();
 if((r.bottom<64&&!a.closest('header'))||r.top>innerHeight)return closePop();
 const below=innerHeight-r.bottom-12,above=r.top-12;
 const drop=below>=Math.min(m.scrollHeight,230)||below>=above;
 m.style.maxHeight=Math.min(m.classList.contains('filter-drop')?336:480,Math.max(100,drop?below:above))+'px';
 const left=a.closest('#strip,.attrs,.searchrow')?r.left:r.right-m.offsetWidth;
 m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-12,left))+'px';
 m.style.top=(drop?r.bottom+4:Math.max(8,r.top-m.offsetHeight-4))+'px'
}
window.addEventListener('resize',positionMenu);
window.addEventListener('scroll',()=>{if(menuEl)positionMenu()});
document.addEventListener('focusin',e=>{
 if(menuEl&&e.target!==menuEl&&!e.target.closest('#pop')){
  menuEl.setAttribute('aria-expanded','false');menuEl=null;$('#pop').innerHTML=''
 }
});
function modal(title,body,actions='',drawer=false,wide=false){
 let d=$('dialog');$('.snack').hidden=true;if(!d.open){focusReturn=document.activeElement;closePop();d.showModal()}
 d.className=drawer?'drawer':wide?'wide':'';d.innerHTML=`<div class="dh between"><h2 id="dt">${esc(title)}</h2>${icon('close','cross-outlined','Закрыть')}</div><div class="dbody stack">${body}</div>${actions?'<div class="df">'+actions+'</div>':''}`;d.querySelector('button')?.focus({preventScroll:true});dialogState=title}
function closeDialog(){let d=$('dialog');if(!d.open)return;let returnFocus=dialogState==='Предпросмотр'&&page==='card'&&cursor;d.close();d.innerHTML='';dialogState='';focusReturn?.focus?.({preventScroll:true});if(returnFocus)refocus();if(closeExtra){let f=closeExtra;closeExtra=null;f()}}
function confirmBox(title,body,a,label,c='primary'){modal(title,body,btn('close','Отмена')+btn(a,label,c))}
function allowedValues(t,field){
 const domain=(availableRules(t)[field]||[]).map(v=>Array.isArray(v)?v[0]:v);
 const filters=t.rules.filter(r=>r.field===field);
 return domain.filter(v=>filters.every(r=>r.values.includes(v)!==(r.op==='не входит в')))
}
function sharesTime(t,z){
 if(instant(t))return true;
 if(t.s.zone!==z.s.zone||![z.s.time,...z.s.more].some(v=>[t.s.time,...t.s.more].includes(v)))return false;
 if(t.s.weekly&&z.s.weekly&&!t.s.week.some(v=>z.s.week.includes(v)))return false;
 if(offset(trigger(t.ref))&&!t.s.days.some(v=>z.s.days.map(Number).includes(Number(v))))return false;
 return true
}
function conflicts(t){
 let found=[];
 for(let z of records()){
  if(z.id===t.id||!active(z)||trigger(t.ref)!==trigger(z.ref)||!z.roles.some(a=>t.roles.includes(a))||!z.channels.some(c=>t.channels.includes(c)))continue;
  const fields=uniq([...t.rules,...z.rules].map(r=>r.field));
  let narrower=false,broader=false,disjoint=false;
  for(let f of fields){
   let a=allowedValues(t,f),b=allowedValues(z,f);
   if(!a.some(v=>b.includes(v))){disjoint=true;break}
   if(a.some(v=>!b.includes(v)))broader=true;
   if(b.some(v=>!a.includes(v)))narrower=true
  }
  if(!disjoint)found.push({z,special:narrower&&!broader,existing:broader&&!narrower&&z.resolve})
 }
 return found
}
function confirmUpdate(title,copy,action){
 modal(title,copy,btn('close','Отмена','ghost')+btn(action,'Сохранить','primary'));
 $('dialog').classList.add('save-confirm');
}
function conflictDialog(){modal('Шаблон изменился','В другом окне сохранены изменения. Ваш текст остаётся в форме.',btn('close','Продолжить редактирование')+btn('fresh','Загрузить сохранённую версию'))}
function blockingMatch(matches){return matches.find(r=>!r.existing&&!r.special)}
function priority(t){
 const matches=conflicts(t)
 return !!blockingMatch(matches)||!t.resolve&&matches.some(r=>r.special)
}

function ruleAllowed(t,r){
 const domain=availableRules(t)[r.field]?.map(x=>Array.isArray(x)?x[0]:x)
 return !!domain&&['входит в','равно','не входит в'].includes(r.op)&&r.values.length>0&&r.values.every(v=>domain.includes(v))
}
function ruleProblem(t){
 if(t.ref===154&&t.selectedRelations?.some(k=>!relationLabels.some(([v])=>v===k)||unavailableRelation(k)))return 'Выберите доступные связи с сотрудником'
 if(t.ref===159&&(t.on||t.channels.length||t.new))return 'Доступно только редактирование служебного письма'
 let bad=t.rules.find(r=>!ruleAllowed(t,r)||!allowedValues(t,r.field).length)
 return bad?'Условие «'+bad.field+'» несовместимо с событием или получателем. Уберите его в дополнительных условиях.':''
}
function switchImpact(t,batch){
 if(t.new||t.on||!live(t.id)||!active(live(t.id)))return ''
 t=live(t.id)
 const disabled=new Set(batch.map(x=>x.id)),over=conflicts(t).filter(a=>!disabled.has(a.z.id))
 let lines=[]
 for(const c of t.channels){
  let current=over.filter(a=>a.z.channels.includes(c))
  let extra=current.filter(a=>a.existing).map(a=>'«'+a.z.name+'» ('+(audience(a.z)||'по условиям')+')')
  if(extra.length)lines.push(short[c]+' · Продолжат работать '+extra.join(', ')+'.')
  if(t.resolve){
   let common=current.find(a=>a.special)
   lines.push(short[c]+' · '+(common?'Возобновится отправка по шаблону «'+common.z.name+'».':'Общий шаблон не действует. Отправка прекратится.'))
  }
 }
 return html(lines,s=>'<p>'+esc(s)+'</p>')
}
const testLabel=c=>c===N?'Центр уведомлений':short[c]
const testPeople=[adminName,'Олег Волков','Ирина Соколова','Мария Смирнова','Иван Иванов']
let testPerson=0
function chooseTestUser(){
 $('#testUser').innerHTML=find('testSearch','','Найти сотрудника')+'<div id="testChoices"></div>'
 showTestUsers('');$('[data-k=testSearch]').focus();testSummary()
}
function showTestUsers(v){
 $('#testChoices').innerHTML=html(testPeople,(s,i)=>norm(s).includes(norm(v))?act('testUser:'+i,esc(s),'option'):'')||'<small>Сотрудник не найден</small>'
}
function selectTestUser(i){
 testPerson=i;$('#testUser').innerHTML=act('changeTestUser',esc(testPeople[i])+down,'sort-choice');testSummary()
}
function testChannels(){return $$('dialog [data-k^="testChannel:"]:checked').map(n=>n.dataset.k.split(':')[1])}
function testSummary(){
 if(!$('#testHint'))return
 let selected=testChannels()
 const cause=selected.includes(P)&&pushProblem(work)
 $('[data-a=sendDemo]').disabled=!selected.length||!!$('#testChoices')||!!cause
 if(cause)return showPushTestProblem(cause)
 $('#testHint').textContent=!selected.length?$('dialog [data-k^="testChannel:"]')?'Выберите хотя бы один канал.':'Нет доступных каналов. Проверьте подключения.':'Используем демоданные. Уведомления не будут отправлены.'
}
function startTest(t){
 if(read||!ch||locked(t)||[159,383].includes(t.ref))return
 const channels=allowedChannels(t).filter(c=>!issue(t,c)&&(c===ch||saved(t,c)||t.channels.includes(c)||additions.includes(c)))
 const translated=raw(t).lang.length||channels.some(c=>['ru','en'].some(l=>t.texts[c][l].title||t.texts[c][l].body))
 modal('Отправить тест','<div class="stack"><small>Получатель</small><div id="testUser"></div></div>'+
 '<div class="stack"><small>Каналы</small>'+row(...channels.map(c=>check('testChannel:'+c,testLabel(c),c===ch,!!issue(t,c))))+'</div>'+
 (translated?field('Язык',sel('testLocale',[['base','Основной текст'],['ru','Русский'],['en','Английский']],lang,'Язык теста')):'')+
 field('Данные для подстановки',sel('testExample',['Анна','Олег'],who(t),'Данные для подстановки'))+'<small id="testHint" role="status"></small>',
 btn('close','Отмена')+btn('sendDemo','Отправить тест','primary'))
 selectTestUser(0)
}
function showPushTestProblem(p){
 const hint=$('#testHint')
 hint.innerHTML=note('Push · '+pushLabel(p.field)+'. '+esc(p.message)+' '+act('editPush','Исправить поле','link'),p.message===nameWarning?'warning':'bad')
 $('[data-a=sendDemo]').disabled=true
}
function sendDemo(t){
 if(read||locked(t)||[159,383].includes(t.ref)||!$('#testHint')||$('#testChoices'))return
 let selected=testChannels(),locale=$('[data-k=testLocale]')?.value||'base',before=alt
 if(!selected.length)return
 if(selected.includes(P)){const p=pushProblem(t,true);if(p)return showPushTestProblem(p)}
 alt=$('[data-k=testExample]').value
 const results=selected.map(c=>{
  const rawBody=['title','body'].map(f=>effective(t,c,f,locale)[0]).join(' ')
  let error=issue(t,c)||(/\{\{[^}]*(password|token|secret|candidate_url|login_link|auth_code|one_time|user_code|personal_link)/i.test(rawBody)?'Тест с персональными ссылками и кодами недоступен':'')||contentIssues(t,c,true,locale)[0]
  if(!error&&demo==='error-test')error='Имитация ошибки доставки'
  return line(testLabel(c),error?'<span role="alert">'+esc(error)+'</span>':fold('Тест выполнен',messageFor(t,c,locale,true)))
 })
 alt=before
 modal('Результат теста','<p>'+esc(testPeople[testPerson])+' · Демо без отправки</p>'+results.join(''),btn('close','Готово','primary'))
}
