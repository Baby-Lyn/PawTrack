/* =====================================================
   notes.js
   ===================================================== */

const Notes = {
  all(){ return Store.get(DB_KEYS.notes, []); },

  byId(id){ return this.all().find(n => n.id === id); },

  save(note){
    const list = this.all();
    const idx = list.findIndex(n => n.id === note.id);
    if(idx === -1) list.push(note);
    else list[idx] = note;
    Store.set(DB_KEYS.notes, list);
  },

  remove(id){
    Store.set(DB_KEYS.notes, this.all().filter(n => n.id !== id));
  }
};

let activeNoteFilter = '';

function renderNoteFilterChips(){
  const wrap = document.getElementById('noteSubjectChips');
  wrap.innerHTML = '';
  Subjects.all().forEach(s => {
    const chip = document.createElement('button');
    chip.className = 'chip chip-filter' + (activeNoteFilter === s.id ? ' is-active' : '');
    chip.textContent = s.name;
    chip.addEventListener('click', () => {
      activeNoteFilter = s.id;
      renderNoteFilterChips();
      Notes.render();
    });
    wrap.appendChild(chip);
  });

  document.querySelector('.chip[data-subject=""]').classList.toggle('is-active', activeNoteFilter === '');
}

Notes.render = function(){
  const grid = document.getElementById('notesGrid');
  const list = this.all().filter(n => !activeNoteFilter || n.subject === activeNoteFilter);
  grid.innerHTML = '';
  if(list.length === 0){
    grid.innerHTML = '<p class="empty-line">No notes here yet.</p>';
    return;
  }
  list.slice().reverse().forEach(n => {
    const subject = Subjects.byId(n.subject);
    const card = document.createElement('div');
    card.className = 'note-card';
    card.innerHTML = `
      <h3>${escapeHTML(n.title)}</h3>
      <p>${escapeHTML(n.body)}</p>
      ${subject ? `<span class="note-card-tag" style="background:${subject.color}22; color:${subject.color}">${escapeHTML(subject.name)}</span>` : ''}
    `;
    card.addEventListener('click', () => openNoteModal(n));
    grid.appendChild(card);
  });
};

function openNoteModal(note){
  document.getElementById('noteModalTitle').textContent = note ? 'Edit note' : 'New note';
  document.getElementById('noteId').value = note ? note.id : '';
  document.getElementById('noteTitle').value = note ? note.title : '';
  document.getElementById('noteSubject').value = note ? (note.subject || '') : '';
  document.getElementById('noteBody').value = note ? note.body : '';
  document.getElementById('deleteNoteBtn').style.display = note ? 'inline-flex' : 'none';
  document.getElementById('noteModalBackdrop').classList.add('is-open');
  document.getElementById('noteTitle').focus();
}
function closeNoteModal(){
  document.getElementById('noteModalBackdrop').classList.remove('is-open');
}

function initNotesUI(){
  document.getElementById('addNoteBtn').addEventListener('click', () => openNoteModal(null));
  document.getElementById('cancelNoteBtn').addEventListener('click', closeNoteModal);
  document.getElementById('noteModalBackdrop').addEventListener('click', e => {
    if(e.target.id === 'noteModalBackdrop') closeNoteModal();
  });
  document.querySelector('.chip[data-subject=""]').addEventListener('click', () => {
    activeNoteFilter = '';
    renderNoteFilterChips();
    Notes.render();
  });

  document.getElementById('noteForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('noteId').value || uid();
    const note = {
      id,
      title: document.getElementById('noteTitle').value.trim(),
      subject: document.getElementById('noteSubject').value,
      body: document.getElementById('noteBody').value.trim(),
      updatedAt: todayISO()
    };
    if(!note.title) return;
    Notes.save(note);
    closeNoteModal();
    refreshAll();
    showToast('Note saved');
  });

  document.getElementById('deleteNoteBtn').addEventListener('click', () => {
    const id = document.getElementById('noteId').value;
    if(!id) return;
    if(confirm('Delete this note?')){
      Notes.remove(id);
      closeNoteModal();
      refreshAll();
      showToast('Note deleted');
    }
  });
}
