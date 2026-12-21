(() => {
  const main = document.getElementById('main');
  const desktop = matchMedia('(min-width:1200px)');
  const selector = '.thead button:is([data-action="sort:count"],[data-action="sort:due"])';
  const descriptions = {
    employees: {
      count: 'Сколько активных назначений сотрудника уже просрочено. Учитываются статусы «Не начато» и «В процессе».',
      due: 'Самый ранний срок среди активных назначений сотрудника, включая просроченные.'
    },
    content: {
      count: 'Сколько назначений этого материала просрочено у сотрудников. Учитываются только статусы «Не начато» и «В процессе».',
      due: 'Самый ранний срок среди активных назначений этого материала у сотрудников, включая просроченные.'
    }
  };
  let current;

  function hide() {
    if (current) current.tip.hidden = true;
    current = null;
  }

  function position() {
    if (!current) return;
    const {button, tip} = current;
    if (!desktop.matches || !button.isConnected || tip.hidden) return hide();
    const rect = button.getBoundingClientRect();
    const top = document.getElementById('header').getBoundingClientRect().bottom;
    const bottom = document.documentElement.clientHeight - 8;
    if (rect.bottom <= top || rect.top >= bottom || !rect.width) return hide();
    const center = rect.left + rect.width / 2;
    const half = tip.offsetWidth / 2;
    const x = Math.max(8 + half, Math.min(center, document.documentElement.clientWidth - 8 - half));
    const h = tip.offsetHeight;
    const above = bottom - rect.bottom < h && rect.top - top > bottom - rect.bottom;
    tip.classList.toggle('above', above);
    tip.style.top = Math.max(top, Math.min(above ? rect.top - h : rect.bottom, bottom - h)) + 'px';
    tip.style.left = x + 'px';
    tip.style.setProperty('--shift', (x - center) + 'px');
  }

  function attach() {
    if (current && !current.button.isConnected) hide();
    if (!desktop.matches) return;
    for (const button of main.querySelectorAll(selector)) {
      if (button.hasAttribute('aria-describedby')) continue;
      const key = button.dataset.action.split(':')[1];
      const mode = button.closest('.table.employees') ? 'employees' : 'content';
      const tip = document.createElement('span');
      tip.className = 'test-hint column-tip';
      tip.id = 'column-tip-' + key;
      tip.setAttribute('role', 'tooltip');
      tip.hidden = true;
      tip.appendChild(document.createElement('span')).textContent = descriptions[mode][key];
      button.after(tip);
      button.setAttribute('aria-describedby', tip.id);
      function show() {
        hide();
        current = {button, tip};
        tip.hidden = false;
        position();
      }
      button.addEventListener('focus', show);
      button.addEventListener('blur', () => {
        if (current?.button === button) hide();
      });
      button.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'touch') show();
      });
      button.parentElement.addEventListener('pointerleave', () => {
        if (current?.button === button && !button.matches(':focus-visible')) hide();
      });
      // Sorting replaces the header and restores focus before this observer runs.
      if (button.matches(':hover,:focus-visible')) show();
    }
  }

  // Both the full dashboard and the filtered results can be replaced independently.
  new MutationObserver(attach).observe(main, {childList:true, subtree:true});
  new ResizeObserver(position).observe(main);
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, {passive:true});
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hide();
  });
  attach();
})();

(() => {
  const hint = document.createElement('span');
  hint.id = 'action-help';
  hint.className = 'test-hint reason-tip';
  hint.hidden = true;
  hint.setAttribute('role','tooltip');
  const label = hint.appendChild(document.createElement('span'));
  document.body.append(hint);
  let owner;
  function close(){
    owner?.removeAttribute('aria-describedby');
    owner = null;
    hint.hidden = true;
  }
  function show(e){
    const target = e.target.closest('[data-reason]');
    if (!target || target===owner) return;
    close();
    owner=target;
    owner.setAttribute('aria-describedby',hint.id);
    label.textContent=owner.dataset.reason;
    const r=owner.getBoundingClientRect();
    hint.hidden=false;
    const up=r.bottom+hint.offsetHeight>innerHeight-8;
    hint.classList.toggle('above',up);
    const mid=r.left+r.width/2, half=hint.offsetWidth/2;
    const x=Math.min(innerWidth-half-8,Math.max(mid,half+8));
    hint.style.setProperty('--shift',(x-mid)+'px');
    hint.style.left=x+'px';
    hint.style.bottom='auto';
    hint.style.top=(up?r.top-hint.offsetHeight:r.bottom)+'px';
  }
  function leave(e){
    if(owner?.contains(e.target)&&!owner.contains(e.relatedTarget))close();
  }
  document.addEventListener('pointerover',show);
  document.addEventListener('focusin',show);
  document.addEventListener('focusout',leave);
  document.addEventListener('pointerout',leave);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  document.addEventListener('scroll',close,true);
  window.addEventListener('resize',close);
  new MutationObserver(()=>{if(owner&&!owner.isConnected)close()}).observe(document.body,{subtree:true,childList:true});
})();
