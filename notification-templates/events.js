// Display families for the directory only. Keep the delivery key, recipient and
// schedule of each variant in the editor. Dates that fire separately stay apart.
const eventVariants = [
 [117,115,116],[131,132,133],[135,136,137,138],[122,123],[126,127,128,129],
 [124,125],[134,158],[118,119,120],[2329,2330],[390,391],
 [179,180],[20,21],[33,36],[101,80],[99,60],[51,50],[169,167],[81,82,86],[1,2]
];
const familyByRef = new Map(eventVariants.flatMap(ids=>ids.map(id=>[id,ids[0]])));
const eventId = ref=>familyByRef.get(ref)??ref;
const eventLabels = {
 20:'ИПР отправлен на проверку руководителю',
 108:'Остались материалы за час до мероприятия',
 109:'Остались материалы за два дня до мероприятия'
};
const directoryName = ref=>eventLabels[eventId(ref)]||event(eventId(ref));
const directoryKeys = ['module','obj'];
const eventSortNames = {'':'По умолчанию',name:'По событию',module:'По модулю',obj:'По объекту',count:'По числу шаблонов'};
const isDirectory = ()=>tab===3;
const sortOptions = ()=>isDirectory()?eventSortNames:sortNames;
const filterKeys = ()=>isDirectory()?directoryKeys:Object.keys(filtersNames);

// Published events come from the static source. Changing/saving templates
// affects their counts, never the number of registered events.
function buildDirectory(){
 const entries=new Map();
 for(const x of source.templates){
  const id=isPart(originals[x.id])?41:eventId(x.id);
  if(!entries.has(id)){
   const {module,obj}=library[id];
   entries.set(id,{id,module,obj,name:directoryName(id),refs:[],parts:[]})
  }
  entries.get(id)[isPart(originals[x.id])?'parts':'refs'].push(x.id)
 }
 const weight=entry=>order.includes(entry.id)?order.indexOf(entry.id):order.length;
 const items=[...entries.values()].sort((a,b)=>weight(a)-weight(b)||a.module.localeCompare(b.module,'ru')||a.obj.localeCompare(b.obj,'ru')||a.name.localeCompare(b.name,'ru'));
 for(const item of items){
  item.search=norm([item.name,item.module,item.obj,...[...item.refs,...item.parts].flatMap(ref=>[library[ref].name,library[ref].key])].join(' '))
 }
 return items
}
const directory=buildDirectory();
function directoryChoices(key,f){
 const list=key==='obj'&&f.module?.length?directory.filter(x=>f.module.includes(x.module)):directory;
 return uniq(list.map(item=>item[key])).sort((a,b)=>a.localeCompare(b,'ru'))
}
function directoryRows(rs){
 const totals=new Map();
 for(const t of rs){
  if(isPart(t))continue;
  const id=eventId(t.ref);totals.set(id,(totals.get(id)||0)+1)
 }
 const words=norm(query).split(/\s+/);
 const items=directory.filter(item=>directoryKeys.every(k=>!filters[k]?.length||filters[k].includes(item[k]))&&words.every(w=>item.search.includes(w)))
  .map(item=>({...item,count:totals.get(item.id)||0}));
 if(sort)items.sort((a,b)=>(sort==='count'?b.count-a.count:a[sort].localeCompare(b[sort],'ru'))||a.name.localeCompare(b.name,'ru'));
 return items
}
const templateCount=n=>n+' '+(n%100>=11&&n%100<=14?'шаблонов':n%10===1?'шаблон':n%10>=2&&n%10<=4?'шаблона':'шаблонов');
function directoryGrid(rs){
 const grid=$('#grid');
 if(loadState==='loading')return grid.innerHTML='<div class="skeleton"></div>Загружаем события…';
 if(loadState==='error')return grid.innerHTML=empty('Не удалось загрузить события','Проверьте соединение.',btn('retry','Повторить'));
 if(!directory.length)return grid.innerHTML=empty('Событий пока нет','Здесь появятся события доступных модулей.');
 const found=directoryRows(rs),max=Math.max(1,Math.ceil(found.length/per));
 number=Math.min(max,Math.max(1,number));
 if(!found.length)return grid.innerHTML=empty('События не найдены','Измените запрос или выберите другой модуль или объект.',btn('reset','Очистить запрос и фильтры'));
 const th=html(['Событие','Модуль','Объект','Шаблоны'],label=>'<span role="columnheader">'+label+'</span>');
 const rows=html(found.slice((number-1)*per,number*per),x=>{
  const count=x.count?act('eventTemplates:'+x.id,templateCount(x.count),'link','aria-label="'+esc(templateCount(x.count)+' · '+x.name)+'"'):'Нет шаблонов';
  return '<div class="tr item" role="row" data-event="'+x.id+'"><div role="cell"><b>'+esc(x.name)+'</b></div><div role="cell">'+esc(x.module)+'</div><div role="cell">'+esc(x.obj)+'</div><div role="cell">'+count+'</div></div>'
 });
 grid.innerHTML='<div role="table" aria-label="События" class="table directory"><div class="tr th" role="row">'+th+'</div>'+rows+'</div>'+pagination(max)
}

// Directory and template filters have different meanings. Save each view
// independently, including its position and search text.
let directoryView=null, templateView=null;
function rememberTab(){
 const view={path:listPath(),tab,panel,y:scrollY};
 if(isDirectory())directoryView=view;else templateView=view
}
function changeListTab(next){
 if(isDirectory()||next===3){
  if(tab===next)return;
  rememberTab();
  const view=next===3?directoryView:templateView;
  const p=new URLSearchParams(view?.path.split('?')[1]||'');
  if(next)p.set('tab',next);else p.delete('tab');
  const sameStatus=next===3||next===templateView?.tab;
  if(!sameStatus)p.delete('page');
  panel=!!view?.panel;openedFilters=[];
  visit(base+(p.size?'?'+p:''));
  window.scrollTo(0,sameStatus?view?.y||0:0);return
 }
 const old=tab;tab=next;
 filterNotice=filters.channel?.length&&old!==tab?'Канал · '+(tab===2?'ищем сохранённые тексты':'ищем активные способы доставки'):'';
 refresh()
}
function showEventTemplates(id){
 const item=directory.find(x=>x.id===id);
 if(!item||!isDirectory())return;
 rememberTab();openedFilters=[];panel=true;
 visit(base+'?'+new URLSearchParams({event:item.name}))
}
