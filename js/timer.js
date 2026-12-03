/* =====================================================
   timer.js
   Pomodoro-style focus timer with session logging and
   a daily streak counter.
   ===================================================== */

const RING_CIRCUMFERENCE = 2 * Math.PI * 90; // r=90

const TimerState = {
  mode: 'focus',            // 'focus' | 'short' | 'long'
  totalSeconds: 25 * 60,
  remaining: 25 * 60,
  running: false,
  intervalId: null
};

function durationsFromInputs(){
  return {
    focus: (parseInt(document.getElementById('setFocus').value, 10) || 25) * 60,
    short: (parseInt(document.getElementById('setShort').value, 10) || 5) * 60,
    long: (parseInt(document.getElementById('setLong').value, 10) || 15) * 60
  };
}

function setMode(mode, {resetOnly}={}){
  TimerState.mode = mode;
  const durations = durationsFromInputs();
  TimerState.totalSeconds = durations[mode];
  TimerState.remaining = durations[mode];
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === mode));
  renderTimerFace();
}

function renderTimerFace(){
  const m = Math.floor(TimerState.remaining / 60).toString().padStart(2,'0');
  const s = Math.floor(TimerState.remaining % 60).toString().padStart(2,'0');
  document.getElementById('timerDisplay').textContent = `${m}:${s}`;

  const progressRatio = 1 - (TimerState.remaining / TimerState.totalSeconds);
  const offset = RING_CIRCUMFERENCE * (1 - progressRatio);
  document.getElementById('ringProgress').style.strokeDashoffset = offset;

  document.title = TimerState.running
    ? `${m}:${s} — Kitsune`
    : 'Kitsune — Study & Task Tracker';
}

function startTimer(){
  if(TimerState.running) return;
  TimerState.running = true;
  document.getElementById('timerStart').textContent = 'Pause';
  TimerState.intervalId = setInterval(tick, 1000);
}

function pauseTimer(){
  TimerState.running = false;
  document.getElementById('timerStart').textContent = 'Resume';
  clearInterval(TimerState.intervalId);
}

function resetTimer(){
  pauseTimer();
  document.getElementById('timerStart').textContent = 'Start';
  setMode(TimerState.mode);
}

function tick(){
  TimerState.remaining--;
  if(TimerState.remaining <= 0){
    completeSession();
    return;
  }
  renderTimerFace();
}

function completeSession(){
  pauseTimer();
  logSession();
  playChime();
  showToast(TimerState.mode === 'focus' ? 'Focus session complete — nice work!' : 'Break complete. Back to it!');

  // auto-advance: focus -> short break -> focus ... every 4th is a long break
  if(TimerState.mode === 'focus'){
    const sessionsToday = Store.get(DB_KEYS.sessions, []).filter(s => s.type==='focus' && isSameDay(s.date, new Date())).length;
    setMode(sessionsToday % 4 === 0 ? 'long' : 'short');
  } else {
    setMode('focus');
  }
  document.getElementById('timerStart').textContent = 'Start';
  renderTimerFace();
}

function skipTimer(){
  pauseTimer();
  if(TimerState.mode === 'focus') setMode('short');
  else setMode('focus');
  document.getElementById('timerStart').textContent = 'Start';
}

function logSession(){
  const sessions = Store.get(DB_KEYS.sessions, []);
  sessions.push({
    id: uid(),
    date: todayISO(),
    subject: TimerState.mode === 'focus' ? document.getElementById('timerSubject').value : '',
    minutes: Math.round(TimerState.totalSeconds / 60),
    type: TimerState.mode === 'focus' ? 'focus' : 'break'
  });
  Store.set(DB_KEYS.sessions, sessions);

  if(TimerState.mode === 'focus') updateStreak();
  renderSessions();
  Dashboard.render();
}

function updateStreak(){
  const streak = Store.get(DB_KEYS.streak, { count:0, lastDate:null });
  const today = todayISO();
  if(streak.lastDate === today){
    // already counted today
  } else {
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
    const yISO = yesterday.toISOString().slice(0,10);
    streak.count = (streak.lastDate === yISO) ? streak.count + 1 : 1;
    streak.lastDate = today;
  }
  Store.set(DB_KEYS.streak, streak);
  document.getElementById('streakNum').textContent = streak.count;
}

function playChime(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(880, ctx.currentTime);
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    o.start();
    o.stop(ctx.currentTime + 0.9);
  }catch(e){ /* audio not available, ignore */ }
}

function renderSessions(){
  const sessions = Store.get(DB_KEYS.sessions, []);
  const todaySessions = sessions
    .filter(s => isSameDay(s.date, new Date()))
    .reverse();

  const list = document.getElementById('sessionList');
  list.innerHTML = '';
  if(todaySessions.length === 0){
    list.innerHTML = '<li class="empty-line">No sessions yet today — start the timer to log one.</li>';
  } else {
    todaySessions.forEach(s => {
      const subject = Subjects.byId(s.subject);
      const li = document.createElement('li');
      li.className = 'session-item';
      li.innerHTML = `
        <span>${s.type === 'focus' ? '🎯 Focus' : '☕ Break'}${subject ? ' · ' + escapeHTML(subject.name) : ''}</span>
        <span class="session-tag">${s.minutes} min</span>
      `;
      list.appendChild(li);
    });
  }

  const totalFocusMin = sessions
    .filter(s => s.type==='focus' && isSameDay(s.date, new Date()))
    .reduce((sum,s) => sum + s.minutes, 0);
  document.getElementById('todayFocusTotal').textContent = `${totalFocusMin} min focused today`;
}

function initTimerUI(){
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if(TimerState.running) pauseTimer();
      document.getElementById('timerStart').textContent = 'Start';
      setMode(btn.dataset.mode);
    });
  });

  document.getElementById('timerStart').addEventListener('click', () => {
    TimerState.running ? pauseTimer() : startTimer();
  });
  document.getElementById('timerReset').addEventListener('click', resetTimer);
  document.getElementById('timerSkip').addEventListener('click', skipTimer);

  ['setFocus','setShort','setLong'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      if(!TimerState.running) setMode(TimerState.mode);
    });
  });

  const streak = Store.get(DB_KEYS.streak, { count:0, lastDate:null });
  document.getElementById('streakNum').textContent = streak.count;

  setMode('focus');
  renderSessions();
}
