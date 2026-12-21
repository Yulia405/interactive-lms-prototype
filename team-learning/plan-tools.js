'use strict';
// Первые три условия всегда остаются в панели. Добавлять можно только остальные.
const planExtraFilters = ['dept', 'kind', 'source', 'signal'];
const planValue = k => k === 'signal' ? signals[state.signal] || '' : state.filters[k];
const planActive = k => k === 'period' ? planValue(k) !== month : Boolean(planValue(k));

function planPeriodLabel() {
  const [from, to] = state.range || [];
  if (!from || !to) return state.filters.period || 'За всё время';
  if (from.slice(0, 7) === to.slice(0, 7)) {
    return (from === to ? '' : Number(from.slice(-2)) + '–') + titleForDate(to);
  }
  if (from.slice(0, 4) === to.slice(0, 4)) return dateLabel(from) + ' – ' + titleForDate(to);
  return state.filters.period;
}

function planQuick(k, fallback) {
  const period = k === 'period';
  const full = planValue(k) || fallback;
  const label = period ? planPeriodLabel() : k==='status'&&full.includes(', ')?full.split(', ')[0]+' и ещё '+(full.split(', ').length-1):full;
  const prefix = period ? icon('calendar-outlined') : '';
  const content = prefix + '<span>' + esc(label) + '</span>' + chevron;
  const quick = button('filter:' + k, content, 'btn plan-quick plan-' + k + (planActive(k) ? ' has-value' : ''),
    named(filterNames[k] + ' · ' + full) + ' title="' + esc(full) + '" aria-haspopup="dialog"');
  return planActive(k)?'<div class="phase-control">'+quick+button('clear:'+k,closeIcon,'iconbtn',named('Сбросить · '+filterNames[k]))+'</div>':quick;
}

function planChip(k) {
  const label = filterNames[k] + ' · ' + planValue(k);
  return '<div class="filter-trigger applied">' +
    button('filter:' + k, '<span>' + esc(label) + '</span>', 'value-trigger', named(label) + ' aria-haspopup="dialog"') +
    button('clear:' + k, closeIcon, 'end-trigger', named('Убрать условие «' + filterNames[k] + '»')) + '</div>';
}

function vToolbar() {
  const active = planExtraFilters.filter(planActive);
  const changed = active.length + ['team', 'status', 'period'].filter(planActive).length;
  const context = state.structure ? '<div class="inherited">' + icon('sg-blocks') +
    '<div><small>Отбор из «Структуры»</small><b>Продажи · ' + peopleText(people.filter(p => p.dept === 'Продажи').length) +
    '</b></div>' + button('structure', 'Изменить', 'link') + '</div>' : '';
  const count = changed ? '<span class="filter-value">' + changed + '</span>' : '';
  const toggle = button('panel', icon('adjustments-outlined') + 'Фильтры' + count,
    'btn filters-btn main-filter' + (panel ? ' focused' : ''), 'aria-expanded="' + panel + '" aria-controls="plan-extra"');
  const main=!panel&&changed?'<div class="phase-control closed-filters">'+toggle+button('reset',closeIcon,'iconbtn',named('Сбросить фильтры'))+'</div>':toggle;
  const sort = button('sort', icon('arrow-up-down-outlined') + '<span>' + esc(sortNames[state.sort]) + '</span>' + chevron,
    'btn sort', named('Сортировка · ' + sortNames[state.sort]) + ' aria-haspopup="dialog"');
  const columns = button('columns', icon('columns') + '<span>Столбцы</span>', 'btn columns', named('Настроить столбцы') + ' aria-haspopup="dialog"');
  const add = 
    button('filter:all', icon('sg-plus') + 'Фильтр', 'link add-filter', 'aria-haspopup="dialog"');
  const extra = active.map(planChip).join('') + add + (changed ? button('reset', 'Сбросить', 'link clear-all') : '');
  return context + '<div class="plan-tools"><div class="toolbar">' + searchField() + main +
    planQuick('team', 'Все сотрудники') + planQuick('status', 'Статус') + planQuick('period', 'За всё время') +
    sort + columns + '</div><div class="filter-row" id="plan-extra"' + (panel ? '' : ' hidden') + '>' + extra + '</div></div>';
}

function vFilterOptions(el) {
  const keys = planExtraFilters.slice().sort((a,b)=>Number(planActive(b))-Number(planActive(a)));
  if (!keys.length) return;
  const items = keys.map(k => planActive(k)?button('removeExtra:'+k, '<span>'+esc(filterNames[k])+'</span>'+icon('check-outlined'),'option condition',named('Снять фильтр «'+filterNames[k]+'»')):button('filter:' + k, '<span>' + esc(filterNames[k]) + '</span>',
    'option condition', 'aria-haspopup="dialog"')).join('');
  modal('Добавить фильтр', optionsSearch() + items + emptyOption, '', 'pop filter-menu plan-options', el || $('.add-filter'));
}

// Первый клик по открытой панели закрывает её, даже когда подложка диалога перехватывает указатель.
dialog.addEventListener('click', event => {
  if (event.target !== dialog || !dialog.classList.contains('plan-options')) return;
  const control = $('.plan-tools .filters-btn');
  if (!control) return;
  const r = control.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) return;
  event.stopPropagation();
  closeModal();
  panel = false;
  refresh(actionSel('panel'));
});

// Сохраняем существующие ввод, проверку дат и календарь. Для прямого открытия
// диапазона из демонстрационного состояния используем тот же якорь, что для меню.
const planRangeEntry = customRange;
customRange = function(el, example = false) {
  if (!desktopLayout.matches) return planRangeEntry(el, example);
  const period = $('.plan-tools .plan-period');
  if (period) anchor = period.dataset.action;
  planRangeEntry(period || el, example);
  $('#since')?.focus({preventScroll:true});
};

// При смене ширины сохраняем полное доступное имя поиска.
(() => {
  const size = new ResizeObserver(entries=>{
    for(const entry of entries){
      const input=entry.target;
      const name=input.getAttribute('aria-label');
      if(!input.isConnected||!name)continue;
      input.placeholder=entry.contentRect.width < (name.includes('сотрудника')?142:216) ? 'Поиск' : name;
    }
  });
  let current;
  new MutationObserver(()=>{
    const input=document.querySelector('.plan-tools #query');
    if(current===input)return;
    size.disconnect();
    current=input;
    if(input)size.observe(input);
  }).observe(document.getElementById('main'),{childList:true});
})();
