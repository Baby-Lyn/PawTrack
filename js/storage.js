/* =====================================================
   storage.js
   Thin wrapper around localStorage so the rest of the app
   never touches JSON.parse/stringify directly.
   ===================================================== */

const DB_KEYS = {
  subjects: 'kitsune_subjects',
  tasks: 'kitsune_tasks',
  notes: 'kitsune_notes',
  sessions: 'kitsune_sessions',
  streak: 'kitsune_streak'
};

/* Detect once whether real localStorage is usable. Opening this file
   directly by double-click (file:// URL) makes some browsers treat the
   page as an "opaque origin" and block storage entirely. When that
   happens we fall back to an in-memory store so the app still works
   for the current tab session, and we warn the user once so they know
   their data won't survive a refresh. */
const STORAGE_AVAILABLE = (() => {
  try{
    const testKey = '__kitsune_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  }catch(e){
    return false;
  }
})();

const memoryFallback = {};

const Store = {
  get(key, fallback){
    if(!STORAGE_AVAILABLE){
      return Object.prototype.hasOwnProperty.call(memoryFallback, key)
        ? JSON.parse(JSON.stringify(memoryFallback[key]))
        : fallback;
    }
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }catch(e){
      console.error('Store.get failed for', key, e);
      return fallback;
    }
  },
  set(key, value){
    if(!STORAGE_AVAILABLE){
      memoryFallback[key] = value;
      return;
    }
    try{
      localStorage.setItem(key, JSON.stringify(value));
    }catch(e){
      console.error('Store.set failed for', key, e);
    }
  }
};

function uid(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function todayISO(){
  const d = new Date();
  d.setHours(0,0,0,0);
  return d.toISOString().slice(0,10);
}

function isSameDay(iso, dateObj){
  if(!iso) return false;
  const a = new Date(iso + 'T00:00:00');
  return a.getFullYear() === dateObj.getFullYear() &&
         a.getMonth() === dateObj.getMonth() &&
         a.getDate() === dateObj.getDate();
}

function daysBetween(iso){
  if(!iso) return null;
  const due = new Date(iso + 'T00:00:00');
  const today = new Date(); today.setHours(0,0,0,0);
  return Math.round((due - today) / 86400000);
}

/* ---------- Seed data on first run ---------- */
function seedIfEmpty(){
  if(Store.get(DB_KEYS.subjects, null) === null){
    const seedSubjects = [
      { id: uid(), name: 'Data Structures & Algorithms', color: '#E8823C' },
      { id: uid(), name: 'Web Development', color: '#5FCFA0' },
      { id: uid(), name: 'Database Systems', color: '#8FA6E8' }
    ];
    Store.set(DB_KEYS.subjects, seedSubjects);

    const t = todayISO();
    const inDays = n => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
    Store.set(DB_KEYS.tasks, [
      { id: uid(), title: 'Implement a binary search tree in Python', subject: seedSubjects[0].id, due: inDays(2), priority:'high', status:'todo', notes:'Cover insert, delete, traversal.', createdAt: t },
      { id: uid(), title: 'Style the landing page with Flexbox', subject: seedSubjects[1].id, due: inDays(5), priority:'medium', status:'doing', notes:'', createdAt: t },
      { id: uid(), title: 'Draft ER diagram for library system', subject: seedSubjects[2].id, due: inDays(-1), priority:'high', status:'todo', notes:'Check with groupmates on entities.', createdAt: t }
    ]);
    Store.set(DB_KEYS.notes, []);
    Store.set(DB_KEYS.sessions, []);
    Store.set(DB_KEYS.streak, { count: 0, lastDate: null });
  }
}
