'use strict';
function to(next,position=0,focus=''){
 screen=next;render(position,focus)
}
function pos(){return $('.scroll')?.scrollTop||0}
function keep(focus=''){render(pos(),focus)}
function toggle(list,id,value){return value?unique([...list,id]):list.filter(x=>x!==id)}
function conversation(){
 context=null;shell();draft='';group=canAudit?'audit':'';job=fresh();editId=null;editValue='';returnFromHistory=false;source=null;to('welcome')
}
function input(t){draft=t;render(pos(),'#message')}
function journalOpen(){previous=screen==='history'||screen==='source'?'welcome':screen;to('history')}
function course(kind){
 job=fresh(kind,kind==='test'?'Сверь тест с уроками':editor?'Проверь этот курс':'Проверь курс');scopeQuery='';returnFromHistory=false;to(editor?'chat':'choose')
}
function setAnswer(value){
 if(job.answer===value)return;
 job.answer=value;job.selected=job.selected.filter(id=>id!==2);job.excluded=job.excluded.filter(id=>id!==2);if(editId===2)editId=null;
 if(screen==='report')render();else keep()
}
function inform(q,reply){job={...fresh('info',q),reply};to('chat')}
function send(){
 const q=draft.trim();if(!q)return;
 if(systemHelp.handle(q))return systemHelp.open(q);
 draft='';returnFromHistory=false;
 const t=q.toLowerCase(),auditQuery=/аудит|прове[рь]|истори|устар|срок|правильн|ключ|отчёт|сверь|ответы/.test(t);
 if(!canAudit)return inform(q,auditQuery?'Проверка материалов, история операций и ответы к тестам доступны только с соответствующими правами в редакторе.':'Для поиска материалов выберите «Найти материалы» в новом чате.');
 if(/истори/.test(t))return journalOpen();
 if(/^(да|нет|уточню позже)[.!]?$/.test(t)&&job.state==='ready'&&job.items.some(x=>x.promo))return setAnswer(t.startsWith('да')?'yes':t.startsWith('нет')?'no':'later');
 if(/сверь тест|проверь тест/.test(t))return course('test');
 if(/проверь (этот )?курс/.test(t))return course('course');
 if(!auditQuery&&job.kind!=='clarify'&&!/7|семи|пяти/.test(t))return inform(q,'В этой демонстрации можно найти устаревшие данные о сроке хранения заказа или проверить курс «Возвраты в магазине».');
 if(!/(\b5\b|пяти|пять)/.test(t)){
  job=fresh('clarify',q);return to('chat')
 }
 const request=job.kind==='clarify'?job.q+'\n'+q:q;
 if(!/хран|заказ/i.test(request))return inform(request,'Уточните, что изменилось. В этом примере можно проверить срок хранения заказа.');
 job=fresh('audit',request);editId=null;to('chat')
}
function pickChange(el){
 if(!canAudit)return;
 const [key,id]=el.dataset.pick.split(':'),v=el.checked;
 if(key==='archive'){scopeForm.archive=v;if(!v)scopeForm.names=scopeForm.names.filter(n=>n!==ARCHIVE)}
 if(key==='course')scopeForm.names=toggle(scopeForm.names,courses[+id],v);
 if(key==='all'){const ids=bulk().map(x=>x.id);job.selected=v?unique([...job.selected,...ids]):job.selected.filter(x=>!ids.includes(x))}
 if(key==='select'&&allowed(byId(id)))job.selected=toggle(job.selected,+id,v);
 keep()
}
async function commit(undo){
 if(locked||!canAudit||screen!==(undo?'undo':'confirm'))return;
 locked=true;
 const token=job;
 const c=$('.bottom .btn:last-child');c.textContent=undo?'Возвращаем…':'Применяем…';
 $('#panel').querySelectorAll('button,input,textarea').forEach(b=>b.disabled=true);
 await new Promise(resolve=>setTimeout(resolve,450));
 if(job===token){if(undo)rollback();else applyChanges();to(undo?'rolled':'result')}
 locked=false
}
function action(raw){
 if(locked)return;
 const [a,k,arg]=raw.split(':'),id=Number(k);
 const position=pos();
 if(['close','toggle'].includes(a)){
  if(off)return;
  if(panelOpen){scrollPos=position;panelOpen=false;render();$('[data-act="toggle"]')?.focus({preventScroll:true})}
  else {panelOpen=true;render(scrollPos)}
  return
 }
 if(a==='new')return conversation();
 if(a==='help')return systemHelp.actions(k,arg);
 if(a==='toggleGroup'){if(['audit','help'].includes(k)&&!canAudit)return;group=group===k?'':k;render();$('.prompt [aria-expanded="true"]')?.parentNode.scrollIntoView({block:'nearest'});return}
 if(a==='command'&&k==='help')return canAudit&&input(groups.help[1][+arg]);
 if(a==='command'&&k!=='audit')return input(k==='find'&&arg==='0'?'Найди материал по ':groups[k][1][+arg]+' ');
 if(a==='send')return send();
 if(a==='lesson'){if(off)return;if(systemHelp.isHelp())systemHelp.actions('exit');panelOpen=true;source={id:'lesson'+k,from:screen==='source'?'welcome':screen,pos:position};return to('source')}
 if(a==='backSource')return to(source.from,source.pos);
 if(!canAudit)return;
 switch(a){
 case 'command':
  if(arg==='0')return input(PREFIX);
  if(arg==='3')return journalOpen();
  return course(arg==='1'?'course':'test');
 case 'choose':scopeQuery='';return to('choose');
 case 'course':job.course=courses[id];job.q=(job.kind==='test'?'Сверь тест с уроками курса':'Проверь курс')+' «'+job.course+'»';if(id!==1)job.mode='other';else job.mode='';return to('chat');
 case 'example':return input('Срок сократили с 7 до 5 дней');
 case 'current':case 'filters':
  if(job.started){const old=job;job=fresh(old.kind,old.q);job.scope=structuredClone(old.scope)}
  scopeForm=a==='current'?{archive:false,mode:'only',names:[COURSE]}:structuredClone(job.scope);scopeQuery='';return to('filters');
 case 'mode':scopeForm.mode=k;scopeForm.names=[];scopeQuery='';return to('filters');
 case 'filterSave':
  if(scopeForm.mode==='only'&&!scopeForm.names.length)return;
  if(scopeForm.mode==='except'&&!scopeForm.names.length)scopeForm.mode='all';
  job.scope=scopeForm;return to('chat');
 case 'retry':job.mode='';
 case 'start':if(job.started)return;run(job);return to('chat');
 case 'answer':return setAnswer(k);
 case 'report':if(job.state!=='ready')return;return to('report',job.reportPos||0);
 case 'confirm':
  if(!selection().length||editId!==null||job.state!=='ready')return;
  job.reportPos=position;return to('confirm');
 case 'apply':return commit(false);
 case 'rollback':return commit(true);
 case 'undo':if(job.state==='applied')to('undo');return;
 case 'again':{
  const prev=job;job=fresh('audit',prev.q);job.scope=structuredClone(prev.scope);job.mode=prev.mode==='lost'?'restricted':prev.mode==='denied'?'cannotEdit':'';run(job);return to('chat')}
 case 'result':return to(job.state==='undone'?'rolled':'result');
 case 'expand':job.expanded=toggle(job.expanded,id,!job.expanded.includes(id));return keep();
 case 'edit':
  if(editId!==null&&editId!==id){$('#edit')?.focus();return}
  editId=id;editValue=replacement(byId(id));return keep('#edit');
 case 'cancelEdit':editId=null;editValue='';return keep();
 case 'save':{
  const x=byId(editId);
  if(!editValue.trim()||editValue.trim()===x.before){$('#editError').textContent='Введите новый текст, который отличается от исходного.';return}
  if(editValue.trim()===x.after)delete job.edits[editId];else job.edits[editId]=editValue.trim();editId=null;editValue='';return keep()}
 case 'exclude':job.excluded=toggle(job.excluded,id,true);job.selected=toggle(job.selected,id,false);return keep();
 case 'restore':if(byId(id).promo&&job.answer==='no')job.answer='';job.excluded=toggle(job.excluded,id,false);return keep();
 case 'source':source={id:k,from:screen,pos:position};return to('source');
 case 'chat':if(screen==='report')job.reportPos=position;return to('chat');
 case 'history':return journalOpen();
 case 'exitHistory':return to(previous==='history'?'welcome':previous);
 case 'resume':
  job=historyList[id];returnFromHistory=true;editId=null;previous='welcome';return to(job.state==='applied'?'result':job.state==='undone'?'rolled':'chat');
 case 'copy':{const msg=$('#feedback');const txt=$('.scroll .sections>.stack')?.innerText||'';navigator.clipboard?.writeText(txt).then(()=>msg.textContent='Ответ скопирован').catch(()=>msg.textContent='Копирование недоступно');return}
 case 'like':case 'dislike':job.feedback=job.feedback===a?'':a;keep();$('#feedback').textContent=job.feedback?'Спасибо за отзыв':'';return
 }
}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-act]');if(btn&&!btn.disabled)action(btn.dataset.act)});
document.addEventListener('change',e=>{if(e.target.dataset.pick)pickChange(e.target)});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='message'){draft=el.value;resizeInput()}
 if(el.id==='edit'){editValue=el.value;$('#editError').textContent=''}
 if(el.id==='search'){scopeQuery=el.value;$('#options').innerHTML=courseOptions(screen==='choose')}
 save()
});
document.addEventListener('keydown',e=>{
 if(e.target.id==='message'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}
 if(e.key==='Escape'&&panelOpen){if(editId!==null&&screen==='report')action('cancelEdit');else if(systemHelp.isHelp())action('help:exit');else action('close')}
});
window.addEventListener('pagehide',()=>{if(panelOpen)scrollPos=pos();save()});
setInterval(()=>{
 let changed=false;
 for(const j of historyList)if(tick(j))changed=true;
 if(changed){if(panelOpen&&(screen==='history'||screen==='chat')&&!locked)keep(document.activeElement.id==='message'?'#message':'');else save()}
},160);
shell();render(scrollPos);

window.addEventListener('hashchange',()=>{if(location.hash==='#reset')location.reload()});
