/* =====================================================
   app.js
   App bootstrap: navigation, shared UI helpers, init order.
   ===================================================== */

const FOX_LOGO_SVG = `
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <path d="M22 14 L48 46 L18 50 Z" fill="#E8823C"/>
  <path d="M98 14 L72 46 L102 50 Z" fill="#E8823C"/>
  <path d="M27 24 L44 44 L25 45 Z" fill="#202535"/>
  <path d="M93 24 L76 44 L95 45 Z" fill="#202535"/>
  <path d="M60 30 C86 30 100 50 100 70 C100 94 82 106 60 106 C38 106 20 94 20 70 C20 50 34 30 60 30 Z" fill="#E8823C"/>
  <path d="M60 58 C76 58 86 70 82 86 C79 98 68 104 60 104 C52 104 41 98 38 86 C34 70 44 58 60 58 Z" fill="#F6E9DD"/>
  <g stroke="#C96A2E" stroke-width="1.6" fill="none" stroke-linecap="round">
    <path d="M30 66 h6 M36 66 v6"/>
    <circle cx="30" cy="66" r="1.6" fill="#C96A2E" stroke="none"/>
    <circle cx="36" cy="72" r="1.6" fill="#C96A2E" stroke="none"/>
    <path d="M90 66 h-6 M84 66 v6"/>
    <circle cx="90" cy="66" r="1.6" fill="#C96A2E" stroke="none"/>
    <circle cx="84" cy="72" r="1.6" fill="#C96A2E" stroke="none"/>
  </g>
  <g fill="none" stroke="#202535" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M36 60 l-6 6 6 6"/>
    <path d="M84 60 l6 6 -6 6"/>
    <path d="M46 66 h28"/>
  </g>
  <circle cx="48" cy="66" r="3.4" fill="#202535"/>
  <circle cx="72" cy="66" r="3.4" fill="#202535"/>
  <path d="M60 82 l-6 6 h12 Z" fill="#202535"/>
  <path d="M52 90 Q60 96 68 90" stroke="#202535" stroke-width="2.4" fill="none" stroke-linecap="round"/>
</svg>`;

function switchSection(name){
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('is-active', b.dataset.section === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
}

function initNav(){
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });
}

let toastTimeout;
function showToast(message){
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

/* Re-render everything that depends on shared data (subjects list
   feeds dropdowns everywhere, so this is called after any edit). */
function refreshAll(){
  Subjects.populateSelects();
  Subjects.render();
  Tasks.render();
  Notes.render();
  renderNoteFilterChips();
  Dashboard.render();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('foxMark').innerHTML = FOX_LOGO_SVG;

  seedIfEmpty();

  initNav();
  initSubjectsUI();
  initTasksUI();
  initTimerUI();
  initNotesUI();

  refreshAll();

  if(!STORAGE_AVAILABLE){
    setTimeout(() => {
      showToast('Heads up: your browser blocked local storage — open this via Live Server so your data saves.');
    }, 600);
  }
});
