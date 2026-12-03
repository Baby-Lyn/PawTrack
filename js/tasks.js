/* =====================================================
   tasks.js
   ===================================================== */

const Tasks = {
  all(){ return Store.get(DB_KEYS.tasks, []); },

  byId(id){ return this.all().find(t => t.id === id); },

  save(task){
    const list = this.all();
    const idx = list.findIndex(t => t.id === task.id);
    if(idx === -1) list.push(task);
    else list[idx] = task;
    Store.set(DB_KEYS.tasks, list);
  },

  remove(id){
    Store.set(DB_KEYS.tasks, this.all().filter(t => t.id !== id));
  },

  setStatus(id, status){
    const list = this.all();
    const t = list.find(x => x.id === id);
    if(t){ t.status = status; Store.set(DB_KEYS.tasks, list); }
  },

  filtered(){
    const subjectVal = document.getElementById('filterSubject').value;
    const priorityVal = document.getElementById('filterPriority').value;
    const searchVal = document.getElementById('filterSearch').value.trim().toLowerCase();
    return this.all().filter(t => {
      if(subjectVal && t.subject !== subjectVal) return false;
      if(priorityVal && t.priority !== priorityVal) return false;
      if(searchVal && !t.title.toLowerCase().includes(searchVal)) return false;
      return true;
    });
  },

  render(){
    const list = this.filtered();
    const cols = { todo: [], doing: [], done: [] };
    list.forEach(t => cols[t.status]?.push(t));

    Object.keys(cols).forEach(status => {
      cols[status].sort((a,b) => {
        if(!a.due) return 1;
        if(!b.due) return -1;
        return a.due.localeCompare(b.due);
      });
    });

    document.getElementById('countTodo').textContent = cols.todo.length;
    document.getElementById('countDoing').textContent = cols.doing.length;
    document.getElementById('countDone').textContent = cols.done.length;

    ['todo','doing','done'].forEach(status => {
      const body = document.getElementById('col-' + status);
      body.innerHTML = '';
      if(cols[status].length === 0){
        body.innerHTML = '<p class="empty-line">Nothing here.</p>';
        return;
      }
      cols[status].forEach(t => body.appendChild(renderTaskCard(t)));
    });
  }
};

function renderTaskCard(task){
  const subject = Subjects.byId(task.subject);
  const card = document.createElement('div');
  card.className = 'task-card';
  card.dataset.priority = task.priority;

  const dueInfo = formatDue(task.due, task.status);

  card.innerHTML = `
    <div class="task-card-title">${escapeHTML(task.title)}</div>
    <div class="task-card-meta">
      ${subject ? `<span class="task-subject-chip" style="background:${subject.color}22; color:${subject.color}">${escapeHTML(subject.name)}</span>` : '<span></span>'}
      <span class="task-due ${dueInfo.overdue ? 'is-overdue' : ''}">${dueInfo.label}</span>
    </div>
    <div class="status-quickbar">
      <button data-status="todo" class="${task.status==='todo' ? 'is-current' : ''}">To do</button>
      <button data-status="doing" class="${task.status==='doing' ? 'is-current' : ''}">Doing</button>
      <button data-status="done" class="${task.status==='done' ? 'is-current' : ''}">Done</button>
    </div>
  `;

  card.addEventListener('click', (e) => {
    if(e.target.closest('.status-quickbar')) return;
    openTaskModal(task);
  });

  card.querySelectorAll('.status-quickbar button').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      Tasks.setStatus(task.id, btn.dataset.status);
      refreshAll();
    });
  });

  return card;
}

function formatDue(due, status){
  if(!due) return { label: 'No due date', overdue:false };
  const diff = daysBetween(due);
  const dateStr = new Date(due + 'T00:00:00').toLocaleDateString(undefined, { month:'short', day:'numeric' });
  if(status === 'done') return { label: dateStr, overdue:false };
  if(diff < 0) return { label: `${dateStr} · overdue`, overdue:true };
  if(diff === 0) return { label: `${dateStr} · today`, overdue:false };
  if(diff === 1) return { label: `${dateStr} · tomorrow`, overdue:false };
  return { label: `${dateStr} · ${diff}d left`, overdue:false };
}

/* ---------- Modal wiring ---------- */
function openTaskModal(task){
  document.getElementById('taskModalTitle').textContent = task ? 'Edit assignment' : 'New assignment';
  document.getElementById('taskId').value = task ? task.id : '';
  document.getElementById('taskTitle').value = task ? task.title : '';
  document.getElementById('taskSubject').value = task ? (task.subject || '') : '';
  document.getElementById('taskPriority').value = task ? task.priority : 'medium';
  document.getElementById('taskDue').value = task ? (task.due || '') : '';
  document.getElementById('taskStatus').value = task ? task.status : 'todo';
  document.getElementById('taskNotes').value = task ? (task.notes || '') : '';
  document.getElementById('deleteTaskBtn').style.display = task ? 'inline-flex' : 'none';
  document.getElementById('taskModalBackdrop').classList.add('is-open');
  document.getElementById('taskTitle').focus();
}
function closeTaskModal(){
  document.getElementById('taskModalBackdrop').classList.remove('is-open');
}

function initTasksUI(){
  document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal(null));
  document.getElementById('quickAddBtn').addEventListener('click', () => openTaskModal(null));
  document.getElementById('cancelTaskBtn').addEventListener('click', closeTaskModal);
  document.getElementById('taskModalBackdrop').addEventListener('click', e => {
    if(e.target.id === 'taskModalBackdrop') closeTaskModal();
  });

  document.getElementById('taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('taskId').value || uid();
    const task = {
      id,
      title: document.getElementById('taskTitle').value.trim(),
      subject: document.getElementById('taskSubject').value,
      priority: document.getElementById('taskPriority').value,
      due: document.getElementById('taskDue').value,
      status: document.getElementById('taskStatus').value,
      notes: document.getElementById('taskNotes').value.trim(),
      createdAt: todayISO()
    };
    if(!task.title) return;
    Tasks.save(task);
    closeTaskModal();
    refreshAll();
    showToast('Assignment saved');
  });

  document.getElementById('deleteTaskBtn').addEventListener('click', () => {
    const id = document.getElementById('taskId').value;
    if(!id) return;
    if(confirm('Delete this assignment?')){
      Tasks.remove(id);
      closeTaskModal();
      refreshAll();
      showToast('Assignment deleted');
    }
  });

  ['filterSubject','filterPriority','filterSearch'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => Tasks.render());
  });
}
