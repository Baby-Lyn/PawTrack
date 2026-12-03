/* =====================================================
   subjects.js
   ===================================================== */

const SUBJECT_COLORS = ['#E8823C','#5FCFA0','#8FA6E8','#EFC75E','#E8636B','#C792E8','#6ECFE8'];

const Subjects = {
  all(){ return Store.get(DB_KEYS.subjects, []); },

  byId(id){ return this.all().find(s => s.id === id); },

  save(subject){
    const list = this.all();
    const idx = list.findIndex(s => s.id === subject.id);
    if(idx === -1) list.push(subject);
    else list[idx] = subject;
    Store.set(DB_KEYS.subjects, list);
  },

  remove(id){
    Store.set(DB_KEYS.subjects, this.all().filter(s => s.id !== id));
    // detach subject from tasks/notes rather than deleting them
    const tasks = Tasks.all().map(t => t.subject === id ? {...t, subject:''} : t);
    Store.set(DB_KEYS.tasks, tasks);
    const notes = Notes.all().map(n => n.subject === id ? {...n, subject:''} : n);
    Store.set(DB_KEYS.notes, notes);
  },

  taskCount(id){
    return Tasks.all().filter(t => t.subject === id && t.status !== 'done').length;
  },

  /* Fill every <select> that should list subjects */
  populateSelects(){
    const subjects = this.all();
    const targets = [
      { el: document.getElementById('taskSubject'), placeholder: 'Unsorted' },
      { el: document.getElementById('filterSubject'), placeholder: 'All subjects', keepFirst:true },
      { el: document.getElementById('timerSubject'), placeholder: 'General focus' },
      { el: document.getElementById('noteSubject'), placeholder: 'Unsorted' }
    ];
    targets.forEach(({el, placeholder, keepFirst}) => {
      if(!el) return;
      const currentVal = el.value;
      el.innerHTML = '';
      if(keepFirst){
        const opt = document.createElement('option');
        opt.value = ''; opt.textContent = placeholder;
        el.appendChild(opt);
      } else {
        const opt = document.createElement('option');
        opt.value = ''; opt.textContent = placeholder;
        el.appendChild(opt);
      }
      subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        el.appendChild(opt);
      });
      if([...el.options].some(o => o.value === currentVal)) el.value = currentVal;
    });
  },

  renderColorPicker(selectedColor){
    const wrap = document.getElementById('colorPicker');
    wrap.innerHTML = '';
    SUBJECT_COLORS.forEach(color => {
      const sw = document.createElement('div');
      sw.className = 'color-swatch' + (color === selectedColor ? ' is-selected' : '');
      sw.style.background = color;
      sw.dataset.color = color;
      sw.addEventListener('click', () => {
        wrap.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('is-selected'));
        sw.classList.add('is-selected');
      });
      wrap.appendChild(sw);
    });
    if(!wrap.querySelector('.is-selected') && wrap.firstChild){
      wrap.firstChild.classList.add('is-selected');
    }
  },

  getPickedColor(){
    const sel = document.querySelector('#colorPicker .is-selected');
    return sel ? sel.dataset.color : SUBJECT_COLORS[0];
  },

  render(){
    const grid = document.getElementById('subjectGrid');
    const subjects = this.all();
    grid.innerHTML = '';
    if(subjects.length === 0){
      grid.innerHTML = '<p class="empty-line">No subjects yet — add your first course to get organized.</p>';
      return;
    }
    subjects.forEach(s => {
      const openCount = this.taskCount(s.id);
      const card = document.createElement('div');
      card.className = 'subject-card';
      card.style.borderTopColor = s.color;
      card.innerHTML = `
        <h3>${escapeHTML(s.name)}</h3>
        <div class="subject-stats">
          <span>${openCount} open task${openCount === 1 ? '' : 's'}</span>
        </div>
      `;
      card.addEventListener('click', () => openSubjectModal(s));
      grid.appendChild(card);
    });
  }
};

function escapeHTML(str){
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

/* ---------- Modal wiring ---------- */
function openSubjectModal(subject){
  document.getElementById('subjectId').value = subject ? subject.id : '';
  document.getElementById('subjectName').value = subject ? subject.name : '';
  Subjects.renderColorPicker(subject ? subject.color : SUBJECT_COLORS[0]);
  document.getElementById('deleteSubjectBtn').style.display = subject ? 'inline-flex' : 'none';
  document.getElementById('subjectModalBackdrop').classList.add('is-open');
}
function closeSubjectModal(){
  document.getElementById('subjectModalBackdrop').classList.remove('is-open');
}

function initSubjectsUI(){
  document.getElementById('addSubjectBtn').addEventListener('click', () => openSubjectModal(null));
  document.getElementById('cancelSubjectBtn').addEventListener('click', closeSubjectModal);
  document.getElementById('subjectModalBackdrop').addEventListener('click', e => {
    if(e.target.id === 'subjectModalBackdrop') closeSubjectModal();
  });

  document.getElementById('subjectForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('subjectId').value || uid();
    const subject = {
      id,
      name: document.getElementById('subjectName').value.trim(),
      color: Subjects.getPickedColor()
    };
    if(!subject.name) return;
    Subjects.save(subject);
    closeSubjectModal();
    refreshAll();
    showToast('Subject saved');
  });

  document.getElementById('deleteSubjectBtn').addEventListener('click', () => {
    const id = document.getElementById('subjectId').value;
    if(!id) return;
    if(confirm('Delete this subject? Assignments and notes will move to "Unsorted".')){
      Subjects.remove(id);
      closeSubjectModal();
      refreshAll();
      showToast('Subject deleted');
    }
  });
}
