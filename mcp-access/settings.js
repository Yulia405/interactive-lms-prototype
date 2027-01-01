'use strict';

window.settingsUI = (() => {
  const endpoint = 'https://lms.example.org/api/mcp';
  const agents = ['Claude Code', 'Codex', 'OpenCode', 'Другой клиент MCP'];
  const date = delta => {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    return d.toLocaleDateString('ru-RU', {day:'2-digit', month:'2-digit', year:'numeric'});
  };
  const defaults = () => ({
    connected:true, mask:true, agents:agents.slice(0,3), days:'90',
    people:[
      ['Алина Котова',1,'Редактор курсов',1,30,0],
      ['Никита Волков',2,'Аналитика команды',2,90,0],
      ['Дарья Светлова',0,'Рабочий ноутбук',3,30,null],
      ['Алексей Орлов',1,'Проверка материалов',5,7,1],
      ['Мария Соколова',2,'Программы обучения',6,90,2],
      ['Илья Серов',0,'Рабочий профиль',7,30,3],
      ['Алина Котова',2,'Отчёты отдела',11,30,2],
      ['Юлия Петрова',1,'Назначения обучения',15,90,1],
      ['Вера Ильина',0,'Черновики тестов',16,7,11,'expired'],
      ['Владимир Новиков',2,'Материалы курса',24,90,21,'revoked'],
      ['Никита Волков',1,'Старое подключение',42,30,20,'expired']
    ].map(([name,a,title,age,days,used,status='active'],i)=>({
      id:String(i+1),name,agent:agents[a],title,created:date(-age),expires:date(days-age),
      last:used===null?'Ещё не использовали':date(-used),status
    }))
  });
  const selected=new Set();
  let query='',inactive=false,pending=null;
  const css=`<style>
  .sx{--sx-line:#dce3eb;--sx-muted:#768694;--sx-blue:#0070ff;container-type:inline-size;min-width:0;font:inherit;font-size:14px;color:#101419}
  .sx h2,.sxDialog h2{margin:0;font-size:18px;font-weight:600;line-height:26px;letter-spacing:-.25px}
  .sx p,.sxDialog p{max-width:820px;margin:6px 0 0;color:#768694;font-size:15px;line-height:22px}
  .sxsection+.sxsection{margin-top:32px}
  .sxline,.sxfields,.sxcheck,.sxsearch,.sxactions,.sxchecklist,.sxhead,.sxlabel{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .sxhead{gap:10px}.sxfields,.sxchecklist{margin-top:16px}
  .sxchecklist{gap:14px 26px}.sxvertical{display:grid;justify-items:start;gap:13px}
  .sxcheck{cursor:pointer;gap:9px;min-height:22px;line-height:20px;flex-wrap:nowrap;font-size:14px}
  .sx input[type=checkbox],.sx input[type=radio]{display:block;flex:none;appearance:none;width:17px;height:17px;margin:0;padding:0;cursor:pointer;position:relative;border:1.5px solid #c5d2df;background:#fff;border-radius:4px}
  .sx input[type=radio]{border-radius:50%}
  .sx input[type=radio]:checked{border:5px solid var(--sx-blue)}
  .sx input[type=checkbox]:checked,.sx input[type=checkbox].sxmixed{background:var(--sx-blue);border-color:var(--sx-blue)}
  .sx input[type=checkbox]:checked:after{content:'';position:absolute;left:5px;top:1px;width:4px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}
  .sx input[type=checkbox].sxmixed:after{content:'';position:absolute;left:3px;right:3px;top:6px;height:2px;background:#fff;border-radius:2px}
  .sx input[type=checkbox].sxswitch{width:36px;height:22px;border-width:0;border-radius:18px;background:#c1cedc}
  .sx input[type=checkbox].sxswitch:after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;box-shadow:0 1px 3px #16283a1a;background:white;border-radius:50%;border:0;transform:none;transition:left .15s}
  .sx input[type=checkbox].sxswitch:checked:after{left:17px}
  .sx input:disabled{opacity:.5;cursor:default}
  .sx input:focus-visible,.sx button:focus-visible,.sxDialog button:focus-visible{outline:2px solid #85baff;outline-offset:3px}
  .sxstatus{background:#e8f9ec;color:#10703d;border-radius:6px;display:inline-flex;align-items:center;gap:6px;padding:3px 8px;line-height:17px;font-size:12px}
  .sxstatus.sxoff{color:#5d7087;background:#f1f4f9}
  .sxendpoint{display:flex;align-items:center;justify-content:space-between;width:355px;max-width:100%;border:1px solid var(--sx-line);padding:0 6px 0 12px;gap:6px;min-height:40px;border-radius:12px;background:#f7f9fc}
  .sxendpoint input{min-width:0;width:100%;border:0;padding:0;outline:none!important;font:inherit;background:transparent;color:inherit}
  .sxendpoint:focus-within,.sxsearch:focus-within{box-shadow:inset 0 0 0 1px var(--sx-blue);border-color:var(--sx-blue)}
  .sxicon{width:30px;height:30px;flex:none;display:inline-grid;place-items:center;border:0;background:transparent;color:var(--sx-muted);border-radius:8px;cursor:pointer;padding:0}
  .sxicon:hover{color:var(--sx-blue);background:#e8eef6}
  .sxtech{max-width:760px;margin-top:16px}
  .sxtech summary{width:fit-content;cursor:pointer;color:#52677b;font-size:14px;line-height:20px}
  .sxtech summary:hover{color:var(--sx-blue)}
  .sxtech .sxendpoint{margin-top:10px}
  .sxtech p{font-size:13px;line-height:19px}
  .sx .sxwarning{font-size:13px;color:#975506;line-height:19px}
  .sxlink{font:inherit;font-weight:500;cursor:pointer;padding:0;border:0;background:none;color:var(--sx-blue)}
  .sxlink:hover{text-decoration:underline}
  .sxsmall{font-size:13px;color:#64788b;font-weight:400}
  .sxsearch{flex-wrap:nowrap;gap:8px;width:320px;max-width:100%;height:40px;border-radius:12px;padding:0 10px 0 12px;border:1px solid var(--sx-line);color:#8193a6;background:#fff}
  .sxsearch input{padding:0;outline:0!important;flex:1;min-width:0;border:none;background:transparent;color:#101419;font:inherit}
  .sxsearch input::placeholder{color:#8193a6}
  .sxsearch input::-webkit-search-cancel-button{appearance:none}
  .sxsearch>*:not(input){flex:none}
  .sxtable{border-collapse:collapse;width:100%;margin-top:12px;table-layout:fixed}
  .sxtable th,.sxtable td{height:48px;line-height:20px;border-bottom:1px solid var(--sx-line);vertical-align:middle;text-align:left;padding:11px 8px;font-size:14px;overflow-wrap:anywhere;color:inherit}
  .sxtable th{font-weight:400;color:var(--sx-muted)}
  .sxtable th:first-child,.sxtable td:first-child{width:29px;padding-left:1px}
  .sxtable th:nth-child(4),.sxtable th:nth-child(5){width:18%}
  .sxtable th:last-child,.sxtable td:last-child{width:100px;text-align:right;padding-right:2px}
  .sxtable tbody tr:hover{background:#f8fafd}
  .sxtable .sxchosen{background:#f0f7ff}
  .sxtable small{color:#64788b;display:block;font-size:12px;line-height:17px;margin-top:2px}
  .sxbulk{display:flex;align-items:center;gap:18px;flex-wrap:wrap;position:sticky;bottom:12px;padding:13px 20px;margin-top:14px;color:#fff;background:#0070ff;border-radius:12px;box-shadow:0 3px 12px #20304122}
  .sxbulk .sxlink,.sxbulk .sxicon{color:white}
  .sxbulk .sxicon{margin-left:auto;background:transparent}
  .sxempty{text-align:center;padding:35px 0;color:#64788b}
  .sxempty .sxlink{display:block;margin:10px auto}
  .sxDialog{font-family:inherit;max-width:calc(100vw - 32px);width:455px;border:0;border-radius:16px;padding:24px;color:#111;box-shadow:0 8px 40px #223a5e22}
  .sxDialog::backdrop{background:rgb(18 32 51 / 33%)}
  .sxDialog p{margin:12px 0;color:#566b83;font-size:14px;line-height:21px}
  .sxDialog ul{list-style:none;padding:0;margin:0;max-height:32vh;overflow:auto}
  .sxDialog li{border-top:1px solid #e0e7f2;padding:8px 0;font-size:14px;line-height:20px}
  .sxDialog small{display:block;color:#667789;font-size:12px}
  .sxactions{justify-content:flex-end;margin-top:20px;gap:8px}
  .sxDialog .sxred{background:#dd352d;border-color:#dd352d;color:white}
  @container(max-width:735px){
    .sxchecklist{gap:14px}
    .sxsearch{width:100%}
    .sx .sxtable,.sx .sxtable tbody,.sx .sxtable thead{display:block;width:100%}
    .sxtable tr{display:grid;grid-template-columns:24px minmax(0,1fr) minmax(0,1fr);gap:10px 8px;align-items:start;border-bottom:1px solid var(--sx-line);padding:14px 0}
    .sxtable thead tr{display:flex;align-items:center}
    .sxtable th,.sxtable td,.sxtable td:first-child,.sxtable td:last-child,.sxtable th:first-child{height:auto;text-align:left;padding:0;border:0;font-size:13px;width:auto}
    .sxtable th:first-child{display:flex;gap:12px;align-items:center;padding:0}
    .sxtable th:first-child:after{content:'Выбрать все действующие'}
    .sxtable th:not(:first-child){display:none}
    .sxtable td:nth-child(4){grid-column:2}
    .sxtable td:last-child{grid-column:2/-1}
    .sxtable td:nth-child(5):before{content:'Последний запрос';display:block;color:var(--sx-muted);font-size:12px}
  }
  @container(max-width:430px){.sxbulk{gap:8px;padding:9px}.sxbulk .sxlink{font-size:13px}.sx .sxsearch input{font-size:16px}.sx .sxfields{align-items:flex-start}}
  </style>`;

  const flag = v=>v?' checked':'';
  const box=(action,id,label,on,asSwitch=false)=>
    `<label class="sxcheck"><input type="checkbox" data-act="s-${action}" data-id="${esc(id)}"${flag(on)}${asSwitch?' class="sxswitch" role="switch"':''}>${esc(label)}</label>`;
  function options(s){
    return `<section class="sxsection">
     <h2>Подключение по приглашению</h2>
     <div class="sxfields">${box('connection','','Разрешить личные подключения по приглашению из LMS',s.connected,true)}</div>
     <p>Во вкладке «Доступы» выдайте сотруднику право на подключение и отправьте приглашение. По ссылке из письма сотрудник войдёт в свой профиль Skillaz, выберет приложение и откроет инструкцию по подключению.</p>
     ${!s.connected?'<p class="sxwarning">После сохранения сотрудники не смогут создавать новые подключения. Действующие подключения сохранятся.</p>':''}
     <details class="sxtech"><summary>Адрес сервера MCP для ИТ</summary>
       <p>Технический адрес для настройки приложения. В приглашении сотрудник получит ссылку на личную страницу Skillaz.</p>
       <div class="sxendpoint"><input readonly id="sxAddress" aria-label="Демонстрационный адрес сервера MCP" value="${endpoint}"><button type="button" class="sxicon" data-act="s-copy" aria-label="Скопировать адрес сервера MCP" title="Скопировать адрес сервера MCP">${ico('copy')}</button></div>
     </details>
    </section>
    <section class="sxsection"><h2>Разрешённые приложения</h2>
      <p>Выберите приложения, которые сотрудники смогут подключить к Skillaz в своём профиле.</p>
      <div class="sxchecklist">${agents.map(a=>box('agent',a,a,s.agents.includes(a))).join('')}</div>
      ${!s.agents.length?'<p class="sxwarning">Новые личные подключения будут недоступны. Уже выданные подключения можно отозвать отдельно.</p>':''}
    </section>
    <section class="sxsection"><h2>Максимальный срок подключения</h2>
      <p>Ограничение применяется к новым личным подключениям. Срок действующих не изменится.</p>
      <div class="sxchecklist sxvertical" role="radiogroup" aria-label="Максимальный срок подключения">${['7','30','90','forever'].map(d=>`<label class="sxcheck"><input type="radio" name="sxLifetime" data-act="s-days" data-id="${d}" value="${d}"${flag(d===String(s.days))}>${d==='forever'?'Бессрочно':d+' дней'}</label>`).join('')}</div>
    </section>
    <section class="sxsection"><h2>Персональные данные</h2>
      <div class="sxfields">${box('mask','','Скрывать имена и контакты сотрудников',s.mask,true)}</div>
      ${s.mask?'<p>Вместо имени агент увидит «Сотрудник 481». Названия курсов, программ и отделов останутся видны.</p>':'<p class="sxwarning">Агенты смогут получать имена и контакты сотрудников в пределах прав пользователя.</p>'}
    </section>`;
  }

  const normalize=v=>v.trim().toLowerCase().replace(/ё/g,'е');
  const visible=s=>s.people.filter(p=>(inactive||p.status==='active')&&normalize([p.name,p.agent,p.title].join(' ')).includes(normalize(query)));
  const activeRows=s=>visible(s).filter(p=>p.status==='active');
  const picked=s=>activeRows(s).filter(p=>selected.has(p.id));
  function personal(s){
    const rows=visible(s), n=picked(s).length, total=activeRows(s).length;
    return `<section class="sxsection">
      <div class="sxhead"><h2>Подключения сотрудников</h2><span class="sxsmall" aria-live="polite">${rows.length}</span></div>
      <p>Если отозвать подключение, у сотрудника останется право создать новое. Управлять правами можно во вкладке <button type="button" class="sxlink" data-act="nav" data-id="access">«Доступы»</button>.</p>
      <div class="sxfields">
        <div class="sxsearch">${ico('search')}<input type="search" id="sxQuery" data-act="s-query" autocomplete="off" placeholder="Сотрудник или название" aria-label="Сотрудник или название" value="${esc(query)}">${query?'<button class="sxicon" data-act="s-clear" aria-label="Очистить поиск">'+ico('close')+'</button>':''}</div>
        ${box('inactive','','Показать истёкшие и отозванные',inactive)}
      </div>
      ${rows.length?`<table class="sxtable">
        <thead><tr><th><input type="checkbox" data-act="s-all" aria-label="Выбрать все действующие подключения в списке"${total?'':' disabled'}${flag(n&&n===total)}${n&&n<total?' class="sxmixed" aria-checked="mixed"':''}></th>
        <th>Сотрудник</th><th>Подключение</th><th>Срок</th><th>Использование</th><th>Действия</th></tr></thead>
        <tbody>${rows.map(p=>`<tr class="${selected.has(p.id)?'sxchosen':''}">
          <td><input type="checkbox" data-act="s-row" data-id="${esc(p.id)}" aria-label="Выбрать ${esc(p.name)} · ${esc(p.title)}"${p.status!=='active'?' disabled':''}${flag(selected.has(p.id))}></td>
          <td>${esc(p.name)}</td><td>${esc(p.title)}<small>${esc(p.agent)}</small></td>
          <td>до ${esc(p.expires)}<small>с ${esc(p.created)}</small></td><td>${esc(p.last)}</td>
          <td>${p.status==='active'?`<button class="sxlink" data-act="s-revoke" data-id="${esc(p.id)}" aria-label="Отозвать · ${esc(p.name)} · ${esc(p.title)}">Отозвать</button>`:`<span class="sxstatus sxoff">${p.status==='revoked'?'Отозвано':'Истекло'}</span>`}</td>
        </tr>`).join('')}</tbody>
      </table>`:`<div class="sxempty">Подключения не найдены${query?'<button class="sxlink" data-act="s-clear">Очистить поиск</button>':!inactive?'<button class="sxlink" data-act="s-show">Показать истёкшие и отозванные</button>':''}</div>`}
      ${n?`<div class="sxbulk"><b>Выбрано · ${n}</b><button class="sxlink" data-act="s-bulk">Отозвать выбранные</button><button class="sxicon" data-act="s-none" aria-label="Снять выделение">${ico('close')}</button></div>`:''}
    </section>`;
  }
  function dialog(kind,rows=[]){
    const d=document.getElementById('sxConfirm');
    pending={kind,ids:rows.map(p=>p.id)};
    const revoke=kind==='revoke';
    d.innerHTML=`<h2 id="sxQuestion">${revoke?(rows.length===1?'Отозвать подключение?':'Отозвать выбранные подключения?'):'Разрешить передачу имён и контактов?'}</h2>
    <p>${revoke?(rows.length===1?'Подключение сразу перестанет работать. Права сотрудника и другие подключения сохранятся.':'Выбранные подключения сразу перестанут работать. Права сотрудников и другие подключения сохранятся.'):'После сохранения приложения смогут получать имена и контакты сотрудников из LMS. Проверьте, что политика компании это разрешает.'}</p>
    ${revoke?'<ul>'+rows.map(p=>'<li>'+esc(p.name)+'<small>'+esc(p.agent)+' · '+esc(p.title)+'</small></li>').join('')+'</ul>':''}
    <div class="sxactions"><button type="button" class="btn" data-act="s-cancel" autofocus>Отмена</button><button type="button" class="btn primary ${revoke?'sxred':''}" data-act="s-confirm">${revoke?'Отозвать'+(rows.length>1?' · '+rows.length:''):'Разрешить'}</button></div>`;
    d.showModal();
  }
  function render(tab,s){
    return css+'<div class="sx">'+(tab==='personal'?personal(s):options(s))+'<dialog class="sxDialog" id="sxConfirm" aria-labelledby="sxQuestion"></dialog></div>';
  }
  function click(action,id,el,s){
    switch(action){
      case 's-copy': {
        const manual=()=>{const field=document.getElementById('sxAddress'); if(field){field.focus();field.select();toast('Адрес выделен. Скопируйте его с клавиатуры.')}};
        if(navigator.clipboard?.writeText)navigator.clipboard.writeText(endpoint).then(()=>toast('Адрес скопирован'),manual);
        else manual();
        return;
      }
      case 's-clear': query='';selected.clear();repaint();document.getElementById('sxQuery')?.focus();return;
      case 's-none':selected.clear();break;
      case 's-show':inactive=true;break;
      case 's-revoke':
      case 's-bulk': {
        const rows=action==='s-bulk'?picked(s):activeRows(s).filter(p=>p.id===id);
        if(rows.length)dialog('revoke',rows);
        return;
      }
      case 's-cancel': pending=null;document.getElementById('sxConfirm').close();return;
      case 's-confirm': {
        if(!pending)return;
        const {kind,ids}=pending;pending=null;
        document.getElementById('sxConfirm').close();
        if(kind==='mask'){s.mask=false;break}
        const rows=s.people.filter(p=>p.status==='active'&&ids.includes(p.id));
        if(rows.length!==ids.length){toast('Список изменился. Повторите выбор.');return}
        rows.forEach(p=>{p.status='revoked';selected.delete(p.id)});
        commitPersonal();repaint();toast(rows.length===1?'Подключение отозвано':'Отозвано подключений — '+rows.length);return;
      }
      default:return;
    }
    repaint();
  }
  function change(action,id,el,s){
    const on=el.checked;
    switch(action){
      case 's-agent': s.agents=agents.filter(a=>a===id?on:s.agents.includes(a));break;
      case 's-mask': if(!on){el.checked=true;dialog('mask');return} s.mask=true;break;
      case 's-connection':s.connected=on;break;
      case 's-days':if(on)s.days=id;break;
      case 's-inactive':inactive=on;selected.clear();break;
      case 's-all':selected.clear();if(on)activeRows(s).forEach(p=>selected.add(p.id));break;
      case 's-row':if(on)selected.add(id);else selected.delete(id);break;
      default:return;
    }
    repaint();
  }
  function input(action,id,el,s){
    if(action==='s-query'){query=el.value;selected.clear();repaint()}
  }
  return {defaults,render,click,change,input};
})();
