'use strict';
const choices = [...document.querySelectorAll('button[data-view]')];
for (const button of choices) {
 button.addEventListener('click', () => {
  for (const other of choices) {
   other.setAttribute('aria-pressed',String(other === button));
   document.getElementById(other.dataset.view).hidden=other !== button;
  }
 });
}
