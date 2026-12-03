/* =====================================================
   dashboard.js
   ===================================================== */

const Dashboard = {
  render(){
    const tasks = Tasks.all();
    const today = new Date();

    const dueToday = tasks.filter(t => t.status !== 'done' && isSameDay(t.due, today)).length;
    const overdue = tasks.filter(t => t.status !== 'done' && t.due && daysBetween(t.due) < 0).length;

    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const doneThisWeek = tasks.filter(t => t.status === 'done').length; // simple count of all done (createdAt not a completion date in this model)

    const sessions = Store.get(DB_KEYS.sessions, []);
    const totalFocusMinutes = sessions.filter(s => s.type === 'focus').reduce((sum,s) => sum + s.minutes, 0);
    const hours = (totalFocusMinutes / 60);
    const hoursLabel = hours >= 10 ? `${Math.round(hours)}h` : `${hours.toFixed(1)}h`;

    document.getElementById('statDueToday').textContent = dueToday;
    document.getElementById('statOverdue').textContent = overdue;
    document.getElementById('statDoneWeek').textContent = doneThisWeek;
    document.getElementById('statFocusHours').textContent = hoursLabel;

    this.renderGreeting();
    this.renderUpcoming(tasks);
    this.renderSubjectLoad(tasks);
  },

  renderGreeting(){
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';
    document.getElementById('greeting').textContent = greeting;
    document.getElementById('dateLine').textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long', month: 'long', day: 'numeric'
    });
  },

  renderUpcoming(tasks){
    const list = document.getElementById('upcomingList');
    const upcoming = tasks
      .filter(t => t.status !== 'done' && t.due)
      .sort((a,b) => a.due.localeCompare(b.due))
      .slice(0, 6);

    list.innerHTML = '';
    if(upcoming.length === 0){
      list.innerHTML = '<li class="empty-line">Nothing on the horizon. Add an assignment to get started.</li>';
      return;
    }
    upcoming.forEach(t => {
      const subject = Subjects.byId(t.subject);
      const dueInfo = formatDue(t.due, t.status);
      const li = document.createElement('li');
      li.className = 'deadline-item';
      li.innerHTML = `
        <span class="deadline-dot" style="background:${subject ? subject.color : '#6C7492'}"></span>
        <span class="deadline-title">${escapeHTML(t.title)}</span>
        <span class="deadline-meta ${dueInfo.overdue ? 'is-overdue' : ''}">${dueInfo.label}</span>
      `;
      li.addEventListener('click', () => {
        switchSection('tasks');
        setTimeout(() => openTaskModal(t), 50);
      });
      li.style.cursor = 'pointer';
      list.appendChild(li);
    });
  },

  renderSubjectLoad(tasks){
    const wrap = document.getElementById('subjectLoad');
    const subjects = Subjects.all();
    wrap.innerHTML = '';
    if(subjects.length === 0){
      wrap.innerHTML = '<p class="empty-line">Add a subject to see your workload breakdown.</p>';
      return;
    }
    const maxCount = Math.max(1, ...subjects.map(s => tasks.filter(t => t.subject === s.id && t.status !== 'done').length));
    subjects.forEach(s => {
      const count = tasks.filter(t => t.subject === s.id && t.status !== 'done').length;
      const row = document.createElement('div');
      row.className = 'load-row';
      row.innerHTML = `
        <div class="load-top">
          <span class="load-name">${escapeHTML(s.name)}</span>
          <span class="load-count">${count} open</span>
        </div>
        <div class="load-bar-track">
          <div class="load-bar-fill" style="width:${(count/maxCount)*100}%; background:${s.color}"></div>
        </div>
      `;
      wrap.appendChild(row);
    });
  }
};
