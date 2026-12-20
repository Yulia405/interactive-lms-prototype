let focusReturn,menuEl,closeExtra=null,toastID,dialogState='',testing=false,returnUrl='',connectCh=E,returnY=0;
function toast(text,negative=/^(Не удалось|Список изменился|Память|Копирование)/.test(text)){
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
 if(r.bottom<64||r.top>innerHeight)return closePop();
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
  if(z.id===t.id||!active(z)||trigger(t.ref)!==trigger(z.ref)||!z.roles.some(a=>t.roles.includes(a))||!z.channels.some(c=>t.channels.includes(c))||!sharesTime(t,z))continue;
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
function startTest(t){
 if(testing||read||!ch||locked(t)||t.ref===383||company==='app'&&ch===J)return;
 const c=ch, locale=lang, draft=copy(t);
 const error=issue(draft,c)||contentIssues(draft,c,true,locale)[0];
 if(error)return fail(error,issue(draft,c)?'':/заголовок/.test(error)?'text:title':'text:body');
 const test={recipient:'current_admin',channel:c,language:locale,sample:messageFor(draft,c,locale,true)};
 testing=true;
 $('#head').innerHTML=heading(t);
 setTimeout(()=>{
   testing=false;
   if(page==='card'&&!rename)$('#head').innerHTML=heading(work);
   if(demo==='error-test')return toast('Не удалось отправить тест. Повторите попытку.');
   saveHistory(draft,'Тест себе · '+short[test.channel],true);
   save();
   toast('Тест · '+short[test.channel]+' · '+adminName+'. Демо без отправки.');
 },450);
}
function confirmUpdate(title,copy,action){
 modal(title,copy,btn('close','Отмена','ghost')+btn(action,'Сохранить','primary'));
 $('dialog').classList.add('save-confirm');
}
function conflictDialog(){modal('Шаблон изменился','В другом окне сохранены изменения. Ваш текст остаётся в форме.',btn('close','Продолжить редактирование')+btn('fresh','Загрузить сохранённую версию'))}
function priority(t){return conflicts(t).some(r=>!r.existing&&(!r.special||!t.resolve))}
